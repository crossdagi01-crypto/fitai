'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import {
  IconSearch,
  IconLoader,
  IconWallet,
  IconTrendingUp,
  IconUsers,
  IconCash,
  IconKey,
  IconRefresh,
  IconPlus,
  IconTrash,
  IconShieldCheck,
  IconStarFilled,
  IconFileText
} from '@tabler/icons-react';

interface Trainer {
  id: string;
  name: string;
  email: string;
  image: string | null;
  walletBalance: number;
  commissionRate: number;
  clientCount: number;
  payoutMethod: string | null;
  payoutDetails: any | null;
  averageRating?: number;
  totalReviews?: number;
  monthlyPrice?: number;
}

export function AdminTrainersClient() {
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [activeTab, setActiveTab] = useState<'coaches' | 'applications'>('coaches');
  const [applications, setApplications] = useState<any[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Dialog Controls
  const [splitOpen, setSplitOpen] = useState(false);
  const [credentialsOpen, setCredentialsOpen] = useState(false);
  const [payoutOpen, setPayoutOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [activeTrainer, setActiveTrainer] = useState<Trainer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Trainer | null>(null);

  // Form states (Edits)
  const [commissionRate, setCommissionRate] = useState<number>(0.8);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('');

  // Form states (Create)
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newSplit, setNewSplit] = useState<number>(0.8);
  const [newMonthlyPrice, setNewMonthlyPrice] = useState<string>('1500');
  const [newPayoutMethod, setNewPayoutMethod] = useState('');
  const [newPayoutDetails, setNewPayoutDetails] = useState('');

  const fetchTrainers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/trainers');
      if (!res.ok) throw new Error('Failed to fetch trainers list');
      const data = await res.json();
      setTrainers(data.trainers ?? []);
    } catch (err: any) {
      toast.error(err.message || 'Error loading trainers data');
    } finally {
      setLoading(false);
    }
  };

  const fetchApplications = async () => {
    setLoadingApps(true);
    try {
      const res = await fetch('/api/admin/trainers/applications');
      if (!res.ok) throw new Error('Failed to fetch applications');
      const data = await res.json();
      setApplications(data.applications ?? []);
    } catch (err: any) {
      toast.error(err.message || 'Error loading applications');
    } finally {
      setLoadingApps(false);
    }
  };

  const handleApproveApp = async (coachId: string) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/trainers/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve', coachId })
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to approve coach application');
      }
      toast.success('Coach application approved successfully!');
      fetchApplications();
      fetchTrainers();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectApp = async (coachId: string) => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/trainers/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', coachId })
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to reject coach application');
      }
      toast.success('Coach application rejected.');
      fetchApplications();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    fetchTrainers();
    fetchApplications();
  }, []);

  const openSplitDialog = (trainer: Trainer) => {
    setActiveTrainer(trainer);
    setCommissionRate(trainer.commissionRate);
    setSplitOpen(true);
  };

  const openCredentialsDialog = (trainer: Trainer) => {
    setActiveTrainer(trainer);
    setEmail(trainer.email);
    setPassword('');
    setCredentialsOpen(true);
  };

  const openPayoutDialog = (trainer: Trainer) => {
    setActiveTrainer(trainer);
    setPayoutAmount(trainer.walletBalance.toString());
    setPayoutOpen(true);
  };

  const handleUpdateSplit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrainer) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/trainers/split', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coachId: activeTrainer.id,
          commissionRate
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update commission rate');
      }

      toast.success(
        `Updated ${activeTrainer.name}'s split to ${Math.round(commissionRate * 100)}%`
      );
      setSplitOpen(false);
      fetchTrainers();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrainer) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/users/credentials', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUserId: activeTrainer.id,
          email: email || undefined,
          password: password || undefined
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update credentials');
      }

      toast.success(`Successfully updated credentials for ${activeTrainer.name}`);
      setCredentialsOpen(false);
      fetchTrainers();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrainer) return;

    const amount = parseFloat(payoutAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Please specify a valid amount');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/trainers/payout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coachId: activeTrainer.id,
          amount
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to process payout');
      }

      toast.success(`Deducted ${amount} ETB from ${activeTrainer.name}'s balance.`);
      setPayoutOpen(false);
      fetchTrainers();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || !newPassword.trim()) {
      toast.error('Name, email, and password are required');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/trainers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim(),
          password: newPassword,
          commissionRate: newSplit,
          monthlyPrice: parseFloat(newMonthlyPrice) || 1500.0,
          payoutMethod: newPayoutMethod.trim() || undefined,
          payoutDetails: newPayoutDetails.trim() ? { details: newPayoutDetails.trim() } : undefined
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to create trainer account');
      }

      toast.success(`Trainer account created for ${newName}`);
      setCreateOpen(false);
      fetchTrainers();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/trainers?id=${deleteTarget.id}`, {
        method: 'DELETE'
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete trainer');
      }

      toast.success(`Trainer ${deleteTarget.name} deleted successfully`);
      setDeleteOpen(false);
      setDeleteTarget(null);
      fetchTrainers();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = trainers.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight text-foreground'>Coaches & Trainers</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Configure commission splits, process payout requests, register new trainers, manage
            credentials, and review applications.
          </p>
        </div>

        <div className='flex items-center gap-2'>
          <Button
            onClick={() => {
              setNewName('');
              setNewEmail('');
              setNewPassword('');
              setNewSplit(0.8);
              setNewPayoutMethod('');
              setNewPayoutDetails('');
              setCreateOpen(true);
            }}
            className='bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-lg shadow-indigo-950/20'
          >
            <IconPlus size={16} />
            Add Trainer
          </Button>
          <Button
            onClick={() => {
              fetchTrainers();
              fetchApplications();
            }}
            variant='outline'
            size='sm'
            className='gap-1.5 border-border'
          >
            <IconRefresh size={16} />
            Refresh List
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as any)} className='w-full'>
        <TabsList className='bg-muted/50 border border-border p-1'>
          <TabsTrigger value='coaches' className='px-4 py-2 text-xs font-semibold'>
            Active Coaches
          </TabsTrigger>
          <TabsTrigger value='applications' className='px-4 py-2 text-xs font-semibold relative'>
            Applications Queue
            {applications.length > 0 && (
              <Badge className='ml-1.5 bg-indigo-500 hover:bg-indigo-600 text-white text-[9px] px-1.5 py-0.5 shrink-0 rounded-full'>
                {applications.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value='coaches' className='space-y-6 focus-visible:outline-none pt-2'>
          {/* Stats Cards */}
          <div className='grid gap-4 md:grid-cols-3'>
            <Card className='border-border bg-card/60 backdrop-blur-sm shadow-sm'>
              <CardHeader className='flex flex-row items-center justify-between pb-2'>
                <CardTitle className='text-xs font-bold uppercase tracking-wider text-muted-foreground'>
                  Total Trainers
                </CardTitle>
                <IconUsers className='h-5 w-5 text-indigo-500' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-black text-foreground'>
                  {trainers.length} Registered
                </div>
              </CardContent>
            </Card>

            <Card className='border-border bg-card/60 backdrop-blur-sm shadow-sm'>
              <CardHeader className='flex flex-row items-center justify-between pb-2'>
                <CardTitle className='text-xs font-bold uppercase tracking-wider text-muted-foreground'>
                  Total Client Assocs
                </CardTitle>
                <IconTrendingUp className='h-5 w-5 text-emerald-500' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-black text-foreground'>
                  {trainers.reduce((acc, curr) => acc + curr.clientCount, 0)} Active
                </div>
              </CardContent>
            </Card>

            <Card className='border-border bg-card/60 backdrop-blur-sm shadow-sm'>
              <CardHeader className='flex flex-row items-center justify-between pb-2'>
                <CardTitle className='text-xs font-bold uppercase tracking-wider text-muted-foreground'>
                  Unpaid Coach Balances
                </CardTitle>
                <IconWallet className='h-5 w-5 text-primary' />
              </CardHeader>
              <CardContent>
                <div className='text-2xl font-black text-foreground'>
                  {trainers.reduce((acc, curr) => acc + curr.walletBalance, 0).toLocaleString()} ETB
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filter toolbar */}
          <div className='flex items-center space-x-2 bg-card border border-border p-3.5 rounded-xl shadow-sm'>
            <IconSearch className='h-5 w-5 text-muted-foreground' />
            <Input
              placeholder='Filter trainers by name or email address...'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className='border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 px-1 text-sm placeholder:text-muted-foreground'
            />
          </div>

          {/* Table view */}
          <Card className='border-border bg-card overflow-hidden shadow-sm'>
            {loading ? (
              <div className='flex flex-col items-center justify-center py-16 gap-3'>
                <IconLoader className='h-8 w-8 animate-spin text-indigo-500' />
                <p className='text-sm text-muted-foreground'>Loading trainers records...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className='text-center py-16'>
                <p className='text-muted-foreground text-sm font-medium'>
                  No coaches found in this registry.
                </p>
              </div>
            ) : (
              <div className='overflow-x-auto'>
                <Table>
                  <TableHeader className='bg-muted/30 border-b border-border'>
                    <TableRow className='hover:bg-transparent border-border'>
                      <TableHead className='font-semibold py-4 pl-6'>Trainer</TableHead>
                      <TableHead className='font-semibold'>Rating</TableHead>
                      <TableHead className='font-semibold'>Commission Split</TableHead>
                      <TableHead className='font-semibold'>Monthly Price</TableHead>
                      <TableHead className='font-semibold'>Client Count</TableHead>
                      <TableHead className='font-semibold'>Wallet Balance</TableHead>
                      <TableHead className='font-semibold'>Payout Config</TableHead>
                      <TableHead className='font-semibold text-right pr-6'>
                        Management Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((t) => (
                      <TableRow
                        key={t.id}
                        className='border-b border-border hover:bg-muted/10 transition-colors'
                      >
                        <TableCell className='py-4 pl-6 font-semibold text-foreground'>
                          <div className='flex items-center gap-3'>
                            <Avatar className='h-9 w-9'>
                              <AvatarImage src={t.image || undefined} />
                              <AvatarFallback className='bg-indigo-500/10 text-indigo-500 font-bold'>
                                {t.name.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className='text-xs font-bold text-foreground'>{t.name}</p>
                              <p className='text-[10px] text-muted-foreground font-normal'>
                                {t.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className='flex items-center gap-1 text-amber-500 text-xs font-bold'>
                            <IconStarFilled size={12} className='shrink-0' />
                            <span>
                              {t.averageRating !== undefined ? t.averageRating.toFixed(1) : '5.0'}
                            </span>
                            <span className='text-[10px] text-muted-foreground font-normal ml-0.5'>
                              ({t.totalReviews || 0})
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className='bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 text-xs font-semibold'>
                            {Math.round(t.commissionRate * 100)}% Coach
                          </Badge>
                          <span className='text-[10px] text-muted-foreground block mt-0.5'>
                            {100 - Math.round(t.commissionRate * 100)}% Platform
                          </span>
                        </TableCell>
                        <TableCell className='text-xs font-bold text-foreground'>
                          {t.monthlyPrice ? t.monthlyPrice.toLocaleString() : '1,500'} ETB
                        </TableCell>
                        <TableCell className='text-xs font-bold'>{t.clientCount} active</TableCell>
                        <TableCell className='text-xs font-black text-emerald-500'>
                          {t.walletBalance.toLocaleString()} ETB
                        </TableCell>
                        <TableCell className='text-xs text-muted-foreground font-normal'>
                          {t.payoutMethod ? (
                            <div>
                              <span className='font-semibold block text-[10px] uppercase text-zinc-400'>
                                {t.payoutMethod}
                              </span>
                              <span className='text-[9px] line-clamp-1'>
                                {JSON.stringify(t.payoutDetails)}
                              </span>
                            </div>
                          ) : (
                            <span className='italic text-[10px]'>Unconfigured</span>
                          )}
                        </TableCell>
                        <TableCell className='text-right pr-6'>
                          <div className='flex items-center justify-end gap-1.5'>
                            <Button
                              variant='outline'
                              size='sm'
                              onClick={() => openSplitDialog(t)}
                              className='h-8 border-border gap-1 text-xs'
                            >
                              <IconTrendingUp size={14} />
                              Split
                            </Button>
                            <Button
                              variant='outline'
                              size='sm'
                              onClick={() => openPayoutDialog(t)}
                              disabled={t.walletBalance <= 0}
                              className='h-8 border-border text-emerald-500 hover:text-emerald-400 gap-1 text-xs'
                            >
                              <IconCash size={14} />
                              Payout
                            </Button>
                            <Button
                              variant='outline'
                              size='sm'
                              onClick={() => openCredentialsDialog(t)}
                              className='h-8 border-border gap-1 text-xs'
                            >
                              <IconKey size={14} />
                              Credentials
                            </Button>
                            <Button
                              variant='ghost'
                              size='icon'
                              onClick={() => {
                                setDeleteTarget(t);
                                setDeleteOpen(true);
                              }}
                              className='h-8 w-8 hover:bg-red-500/10 text-red-500 hover:text-red-400'
                            >
                              <IconTrash size={15} />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value='applications' className='space-y-6 focus-visible:outline-none pt-2'>
          <Card className='border-border bg-card overflow-hidden shadow-sm'>
            {loadingApps ? (
              <div className='flex flex-col items-center justify-center py-16 gap-3'>
                <IconLoader className='h-8 w-8 animate-spin text-indigo-500' />
                <p className='text-sm text-muted-foreground'>Loading pending applications...</p>
              </div>
            ) : applications.length === 0 ? (
              <div className='text-center py-16'>
                <p className='text-muted-foreground text-sm font-medium'>
                  No pending coach applications at this time.
                </p>
              </div>
            ) : (
              <div className='overflow-x-auto'>
                <Table>
                  <TableHeader className='bg-muted/30 border-b border-border'>
                    <TableRow className='hover:bg-transparent border-border'>
                      <TableHead className='font-semibold py-4 pl-6'>Applicant</TableHead>
                      <TableHead className='font-semibold'>Experience & Specialties</TableHead>
                      <TableHead className='font-semibold'>Bio & Info</TableHead>
                      <TableHead className='font-semibold'>Credentials</TableHead>
                      <TableHead className='font-semibold text-right pr-6'>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {applications.map((app) => {
                      const applicantName = app.fullName || app.user?.name || 'Unknown';
                      const applicantEmail = app.email || app.user?.email || '';
                      const applicantImage = app.user?.image;
                      const coachId = app.userId;

                      return (
                        <TableRow
                          key={app.id}
                          className='border-b border-border hover:bg-muted/10 transition-colors'
                        >
                          <TableCell className='py-4 pl-6 font-semibold text-foreground align-top'>
                            <div className='flex items-center gap-3'>
                              <Avatar className='h-9 w-9'>
                                <AvatarImage src={applicantImage || undefined} />
                                <AvatarFallback className='bg-indigo-500/10 text-indigo-500 font-bold'>
                                  {applicantName.charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className='text-xs font-bold text-foreground'>{applicantName}</p>
                                <p className='text-[10px] text-muted-foreground font-normal'>
                                  {applicantEmail}
                                </p>
                                <span className='text-[9px] text-zinc-500 block mt-1'>
                                  Applied {new Date(app.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className='align-top'>
                            <div className='space-y-1.5'>
                              <div className='text-xs text-foreground font-semibold'>
                                {app.experienceYears !== null
                                  ? `${app.experienceYears} Years Experience`
                                  : 'No experience specified'}
                              </div>
                              <div className='flex flex-wrap gap-1'>
                                {app.specialties && app.specialties.length > 0 ? (
                                  app.specialties.map((spec: string, idx: number) => (
                                    <Badge
                                      key={idx}
                                      className='bg-zinc-800 text-zinc-300 border border-zinc-700 text-[9px] px-1.5 py-0.5'
                                    >
                                      {spec}
                                    </Badge>
                                  ))
                                ) : (
                                  <span className='text-[10px] text-muted-foreground italic'>
                                    None specified
                                  </span>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className='align-top max-w-xs'>
                            <div className='space-y-1'>
                              {app.bio && (
                                <p className='text-xs text-foreground line-clamp-2 italic'>
                                  "{app.bio}"
                                </p>
                              )}
                              {app.detailedInfo && (
                                <p className='text-[10px] text-muted-foreground line-clamp-3 bg-muted/20 p-1.5 rounded border border-border mt-1 font-mono'>
                                  {app.detailedInfo}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className='align-top'>
                            {app.documentUrl ? (
                              <a
                                href={app.documentUrl}
                                target='_blank'
                                rel='noopener noreferrer'
                                className='inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-medium underline'
                              >
                                <IconFileText size={14} />
                                <span>View CV / Cert</span>
                              </a>
                            ) : (
                              <span className='text-[10px] text-muted-foreground italic'>
                                No document uploaded
                              </span>
                            )}
                          </TableCell>
                          <TableCell className='text-right pr-6 align-top'>
                            <div className='flex items-center justify-end gap-2'>
                              <Button
                                size='sm'
                                disabled={submitting}
                                onClick={() => handleApproveApp(coachId)}
                                className='bg-emerald-600 hover:bg-emerald-500 text-white gap-1 text-xs'
                              >
                                <IconShieldCheck size={14} />
                                Approve
                              </Button>
                              <Button
                                size='sm'
                                variant='destructive'
                                disabled={submitting}
                                onClick={() => handleRejectApp(coachId)}
                                className='bg-red-600 hover:bg-red-500 text-white text-xs'
                              >
                                Reject
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* 1. Modify Commission Split Dialog */}
      <Dialog open={splitOpen} onOpenChange={setSplitOpen}>
        <DialogContent className='max-w-md bg-card border border-border text-foreground'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold text-indigo-500'>
              Modify Revenue Split
            </DialogTitle>
            <CardDescription className='text-muted-foreground text-sm mt-1'>
              Configure the percentage of customer subscription payments credited to{' '}
              {activeTrainer?.name}.
            </CardDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateSplit} className='space-y-4 pt-3'>
            <div className='space-y-2'>
              <div className='flex justify-between text-xs font-semibold'>
                <Label>Coach Split Percent</Label>
                <span>{Math.round(commissionRate * 100)}%</span>
              </div>
              <input
                type='range'
                min='0.1'
                max='0.95'
                step='0.05'
                value={commissionRate}
                onChange={(e) => setCommissionRate(parseFloat(e.target.value))}
                className='w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-indigo-500'
              />
              <div className='flex justify-between text-[10px] text-muted-foreground'>
                <span>10% (Min)</span>
                <span>{100 - Math.round(commissionRate * 100)}% Platform Fee</span>
                <span>95% (Max)</span>
              </div>
            </div>
            <DialogFooter className='pt-4'>
              <Button type='button' variant='outline' onClick={() => setSplitOpen(false)}>
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={submitting}
                className='bg-indigo-600 hover:bg-indigo-500 text-white'
              >
                {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
                Save Split Rate
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2. Process Payout Dialog */}
      <Dialog open={payoutOpen} onOpenChange={setPayoutOpen}>
        <DialogContent className='max-w-md bg-card border border-border text-foreground'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold text-emerald-500'>Process Payout</DialogTitle>
            <CardDescription className='text-muted-foreground text-sm mt-1'>
              Deduct payout details from {activeTrainer?.name}'s earnings wallet after manual
              transfer processing.
            </CardDescription>
          </DialogHeader>
          <form onSubmit={handlePayout} className='space-y-4 pt-3'>
            <div className='p-3 bg-muted/20 border border-border rounded-xl text-xs space-y-1'>
              <p className='text-muted-foreground'>Trainer payout preferences:</p>
              <p>
                Method: <strong>{activeTrainer?.payoutMethod || 'Not Configured'}</strong>
              </p>
              {activeTrainer?.payoutDetails && (
                <p className='font-mono text-[10px] bg-background p-1.5 rounded border border-border mt-1 font-normal text-muted-foreground'>
                  {JSON.stringify(activeTrainer.payoutDetails)}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='payout-amount'>Amount to Payout (ETB)</Label>
              <Input
                id='payout-amount'
                type='number'
                step='any'
                max={activeTrainer?.walletBalance || 0}
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                placeholder='e.g. 500'
                required
                className='bg-background border-border text-sm'
              />
              <span className='text-[10px] text-muted-foreground'>
                Max available: {activeTrainer?.walletBalance.toLocaleString()} ETB
              </span>
            </div>

            <DialogFooter className='pt-4'>
              <Button type='button' variant='outline' onClick={() => setPayoutOpen(false)}>
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={submitting}
                className='bg-emerald-600 hover:bg-emerald-500 text-white'
              >
                {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
                Deduct Balance & Payout
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 3. Credentials Dialog */}
      <Dialog open={credentialsOpen} onOpenChange={setCredentialsOpen}>
        <DialogContent className='max-w-md bg-card border border-border text-foreground'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold text-indigo-500'>
              Trainer Credentials Override
            </DialogTitle>
            <CardDescription className='text-muted-foreground text-sm mt-1'>
              Reset password or email details for {activeTrainer?.name}.
            </CardDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateCredentials} className='space-y-4 pt-3'>
            <div className='space-y-1.5'>
              <Label htmlFor='trainer-email'>Email Address</Label>
              <Input
                id='trainer-email'
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className='bg-background border-border text-sm'
              />
            </div>
            <div className='space-y-1.5'>
              <Label htmlFor='trainer-password'>New Password</Label>
              <Input
                id='trainer-password'
                type='password'
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder='Leave blank to keep current password'
                minLength={6}
                className='bg-background border-border text-sm'
              />
            </div>
            <DialogFooter className='pt-4'>
              <Button type='button' variant='outline' onClick={() => setCredentialsOpen(false)}>
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={submitting}
                className='bg-indigo-600 hover:bg-indigo-500 text-white'
              >
                {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
                Update Credentials
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 4. Add Trainer Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className='max-w-md bg-card border border-border text-foreground'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold text-indigo-500'>
              Add New Trainer / Coach
            </DialogTitle>
            <CardDescription className='text-muted-foreground text-sm mt-1'>
              Create a coach user account and setup split configurations.
            </CardDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTrainer} className='space-y-4 pt-3'>
            <div className='space-y-1.5'>
              <Label htmlFor='create-name'>Full Name *</Label>
              <Input
                id='create-name'
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder='e.g. Coach David'
                required
                className='bg-background border-border text-sm'
              />
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='create-email'>Email Address *</Label>
              <Input
                id='create-email'
                type='email'
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder='e.g. david@fitlife.ai'
                required
                className='bg-background border-border text-sm'
              />
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='create-password'>Initial Password *</Label>
              <Input
                id='create-password'
                type='password'
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder='Minimum 6 characters'
                required
                minLength={6}
                className='bg-background border-border text-sm'
              />
            </div>

            <div className='space-y-2'>
              <div className='flex justify-between text-xs font-semibold'>
                <Label>Commission Split Percent</Label>
                <span>{Math.round(newSplit * 100)}%</span>
              </div>
              <input
                type='range'
                min='0.1'
                max='0.95'
                step='0.05'
                value={newSplit}
                onChange={(e) => setNewSplit(parseFloat(e.target.value))}
                className='w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-indigo-500'
              />
              <div className='flex justify-between text-[10px] text-muted-foreground'>
                <span>10% (Min)</span>
                <span>{100 - Math.round(newSplit * 100)}% Platform Fee</span>
                <span>95% (Max)</span>
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='create-monthly-price'>Monthly Price (ETB) *</Label>
              <Input
                id='create-monthly-price'
                type='number'
                min='0'
                value={newMonthlyPrice}
                onChange={(e) => setNewMonthlyPrice(e.target.value)}
                placeholder='e.g. 1500'
                required
                className='bg-background border-border text-sm'
              />
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='create-payout-method'>Payout Method</Label>
              <Input
                id='create-payout-method'
                value={newPayoutMethod}
                onChange={(e) => setNewPayoutMethod(e.target.value)}
                placeholder='e.g. Telebirr or CBE Bank Account'
                className='bg-background border-border text-sm'
              />
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='create-payout-details'>Payout Details</Label>
              <Input
                id='create-payout-details'
                value={newPayoutDetails}
                onChange={(e) => setNewPayoutDetails(e.target.value)}
                placeholder='e.g. Account Number: 10002345...'
                className='bg-background border-border text-sm'
              />
            </div>

            <DialogFooter className='pt-4'>
              <Button type='button' variant='outline' onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={submitting}
                className='bg-indigo-600 hover:bg-indigo-500 text-white'
              >
                {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
                Create Trainer Account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 5. Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className='max-w-md bg-card border border-border text-foreground'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold text-red-500'>
              Delete Trainer Account
            </DialogTitle>
            <CardDescription className='text-muted-foreground text-sm mt-2'>
              Are you sure you want to delete{' '}
              <span className='text-foreground font-semibold'>"{deleteTarget?.name}"</span>? This
              will restrict their login and soft-delete their trainer profile from active
              registries.
            </CardDescription>
          </DialogHeader>
          <DialogFooter className='pt-4'>
            <Button type='button' variant='outline' onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              type='button'
              variant='destructive'
              onClick={handleDeleteConfirm}
              disabled={submitting}
              className='bg-red-600 hover:bg-red-500 text-white'
            >
              {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
              Delete Account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
