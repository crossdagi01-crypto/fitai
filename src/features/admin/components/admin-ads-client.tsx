'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { toast } from 'sonner';
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconEye,
  IconClick,
  IconChartBar,
  IconExternalLink,
  IconSearch,
  IconLoader
} from '@tabler/icons-react';
import { motion, AnimatePresence } from 'framer-motion';

interface AdCampaign {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  targetUrl: string;
  targetPlans: ('FREE' | 'ESSENTIAL' | 'PRO' | 'ELITE')[];
  status: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  views: number;
  clicks: number;
  createdAt: string;
}

export function AdminAdsClient() {
  const [campaigns, setCampaigns] = useState<AdCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Form States
  const [selectedCampaign, setSelectedCampaign] = useState<AdCampaign | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [targetPlans, setTargetPlans] = useState<('FREE' | 'ESSENTIAL' | 'PRO' | 'ELITE')[]>([
    'FREE'
  ]);
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [submitting, setSubmitting] = useState(false);

  const fetchCampaigns = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/ads');
      if (!res.ok) throw new Error('Failed to fetch ad campaigns');
      const data = await res.json();
      setCampaigns(data);
    } catch (err: any) {
      toast.error(err.message || 'Error fetching ad campaigns');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setImageUrl('');
    setTargetUrl('');
    setTargetPlans(['FREE']);
    setStatus('ACTIVE');
    setSelectedCampaign(null);
  };

  const openEdit = (campaign: AdCampaign) => {
    setSelectedCampaign(campaign);
    setTitle(campaign.title);
    setDescription(campaign.description || '');
    setImageUrl(campaign.imageUrl || '');
    setTargetUrl(campaign.targetUrl);
    setTargetPlans(campaign.targetPlans);
    setStatus(campaign.status);
    setEditOpen(true);
  };

  const openDelete = (campaign: AdCampaign) => {
    setSelectedCampaign(campaign);
    setDeleteOpen(true);
  };

  const handlePlanToggle = (plan: 'FREE' | 'ESSENTIAL' | 'PRO' | 'ELITE') => {
    setTargetPlans((prev) =>
      prev.includes(plan) ? prev.filter((p) => p !== plan) : [...prev, plan]
    );
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !targetUrl.trim()) {
      toast.error('Title and Target URL are required');
      return;
    }
    if (targetPlans.length === 0) {
      toast.error('At least one target plan must be selected');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description: description || null,
          imageUrl: imageUrl || null,
          targetUrl,
          targetPlans,
          status
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to create campaign');
      }

      toast.success('Ad campaign created successfully');
      setCreateOpen(false);
      resetForm();
      fetchCampaigns();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampaign) return;
    if (!title.trim() || !targetUrl.trim()) {
      toast.error('Title and Target URL are required');
      return;
    }
    if (targetPlans.length === 0) {
      toast.error('At least one target plan must be selected');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/ads/${selectedCampaign.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description: description || null,
          imageUrl: imageUrl || null,
          targetUrl,
          targetPlans,
          status
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to update campaign');
      }

      toast.success('Ad campaign updated successfully');
      setEditOpen(false);
      resetForm();
      fetchCampaigns();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCampaign = async () => {
    if (!selectedCampaign) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/ads/${selectedCampaign.id}`, {
        method: 'DELETE'
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to delete campaign');
      }

      toast.success('Ad campaign deleted successfully');
      setDeleteOpen(false);
      resetForm();
      fetchCampaigns();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCampaigns = campaigns.filter(
    (c) =>
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      (c.description && c.description.toLowerCase().includes(search.toLowerCase()))
  );

  // Aggregate Stats
  const totalViews = campaigns.reduce((acc, c) => acc + c.views, 0);
  const totalClicks = campaigns.reduce((acc, c) => acc + c.clicks, 0);
  const avgCtr = totalViews > 0 ? (totalClicks / totalViews) * 100 : 0;

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>Ads Manager</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Publish targeted promotional banners, track views, clicks, and conversion rates (CTR).
          </p>
        </div>

        <Dialog
          open={createOpen}
          onOpenChange={(open) => {
            setCreateOpen(open);
            if (!open) resetForm();
          }}
        >
          <DialogTrigger asChild>
            <Button className='bg-amber-600 hover:bg-amber-500 text-white gap-2 shadow-lg shadow-amber-950/20'>
              <IconPlus className='h-4.5 w-4.5' />
              New Campaign
            </Button>
          </DialogTrigger>
          <DialogContent className='max-w-lg bg-zinc-950 border border-zinc-800 text-zinc-100'>
            <DialogHeader>
              <DialogTitle className='text-lg font-bold text-amber-500'>
                Create Advertisement Campaign
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateCampaign} className='space-y-4 py-2'>
              <div className='space-y-2'>
                <Label htmlFor='title' className='text-sm font-medium'>
                  Campaign Title *
                </Label>
                <Input
                  id='title'
                  placeholder='e.g. Upgrade to Elite for 1-on-1 Coaching'
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className='bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-amber-500/50'
                  required
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='description' className='text-sm font-medium'>
                  Description (Optional)
                </Label>
                <Textarea
                  id='description'
                  placeholder='A short subtitle pitching the product or discount offer...'
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className='bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-amber-500/50 min-h-[80px]'
                />
              </div>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div className='space-y-2'>
                  <Label htmlFor='imageUrl' className='text-sm font-medium'>
                    Image URL (Optional)
                  </Label>
                  <Input
                    id='imageUrl'
                    placeholder='https://example.com/banner.png'
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className='bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-amber-500/50'
                  />
                </div>
                <div className='space-y-2'>
                  <Label htmlFor='targetUrl' className='text-sm font-medium'>
                    Target / Redirect URL *
                  </Label>
                  <Input
                    id='targetUrl'
                    placeholder='https://fitness.gnexuset.com/billing'
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    className='bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-amber-500/50'
                    required
                  />
                </div>
              </div>

              <div className='space-y-2'>
                <Label className='text-sm font-medium block'>Target Tiers *</Label>
                <div className='grid grid-cols-2 gap-2 mt-1'>
                  {(['FREE', 'ESSENTIAL', 'PRO', 'ELITE'] as const).map((plan) => (
                    <div
                      key={plan}
                      className='flex items-center space-x-2 bg-zinc-900/50 border border-zinc-800/80 p-2.5 rounded-lg'
                    >
                      <Checkbox
                        id={`plan-${plan}`}
                        checked={targetPlans.includes(plan)}
                        onCheckedChange={() => handlePlanToggle(plan)}
                      />
                      <label
                        htmlFor={`plan-${plan}`}
                        className='text-sm font-medium cursor-pointer select-none leading-none'
                      >
                        {plan}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='status' className='text-sm font-medium'>
                  Campaign Status
                </Label>
                <select
                  id='status'
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className='flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-amber-500/50'
                >
                  <option value='ACTIVE'>Active (Live)</option>
                  <option value='INACTIVE'>Inactive (Draft)</option>
                  <option value='ARCHIVED'>Archived</option>
                </select>
              </div>

              <DialogFooter className='pt-4'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setCreateOpen(false)}
                  className='border-zinc-800 hover:bg-zinc-900 hover:text-white'
                >
                  Cancel
                </Button>
                <Button
                  type='submit'
                  disabled={submitting}
                  className='bg-amber-600 hover:bg-amber-500 text-white'
                >
                  {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
                  Create Campaign
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Analytics Stats Grid */}
      <div className='grid gap-4 md:grid-cols-4'>
        <Card className='bg-gradient-to-br from-zinc-950 via-zinc-900/90 to-zinc-950 border-zinc-800 shadow-xl relative overflow-hidden'>
          <div className='absolute top-0 right-0 w-24 h-24 bg-radial-gradient from-zinc-800/10 to-transparent blur-xl pointer-events-none' />
          <CardHeader className='flex flex-row items-center justify-between pb-2 space-y-0'>
            <CardTitle className='text-sm font-medium text-zinc-400'>Total Campaigns</CardTitle>
            <IconChartBar className='h-4.5 w-4.5 text-amber-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-zinc-100'>{campaigns.length}</div>
            <p className='text-xs text-muted-foreground mt-0.5'>Active & draft promotions</p>
          </CardContent>
        </Card>

        <Card className='bg-gradient-to-br from-zinc-950 via-zinc-900/90 to-zinc-950 border-zinc-800 shadow-xl relative overflow-hidden'>
          <CardHeader className='flex flex-row items-center justify-between pb-2 space-y-0'>
            <CardTitle className='text-sm font-medium text-zinc-400'>
              Total Ad Impressions
            </CardTitle>
            <IconEye className='h-4.5 w-4.5 text-blue-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-zinc-100'>{totalViews.toLocaleString()}</div>
            <p className='text-xs text-muted-foreground mt-0.5'>Atomic database increments</p>
          </CardContent>
        </Card>

        <Card className='bg-gradient-to-br from-zinc-950 via-zinc-900/90 to-zinc-950 border-zinc-800 shadow-xl relative overflow-hidden'>
          <CardHeader className='flex flex-row items-center justify-between pb-2 space-y-0'>
            <CardTitle className='text-sm font-medium text-zinc-400'>Ad Click-Throughs</CardTitle>
            <IconClick className='h-4.5 w-4.5 text-green-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-zinc-100'>{totalClicks.toLocaleString()}</div>
            <p className='text-xs text-muted-foreground mt-0.5'>Redirect triggers</p>
          </CardContent>
        </Card>

        <Card className='bg-gradient-to-br from-zinc-950 via-zinc-900/90 to-amber-950/20 border-zinc-800/80 shadow-xl relative overflow-hidden'>
          <div className='absolute top-0 right-0 w-24 h-24 bg-radial-gradient from-amber-500/5 to-transparent blur-xl pointer-events-none' />
          <CardHeader className='flex flex-row items-center justify-between pb-2 space-y-0'>
            <CardTitle className='text-sm font-medium text-zinc-400'>Average Click CTR</CardTitle>
            <span className='text-amber-500 font-bold'>%</span>
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold text-amber-500'>{avgCtr.toFixed(2)}%</div>
            <p className='text-xs text-muted-foreground mt-0.5'>Impressions-to-clicks ratio</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Toolbar */}
      <div className='flex items-center space-x-2 bg-zinc-900/30 border border-zinc-800 p-3.5 rounded-xl'>
        <IconSearch className='h-5 w-5 text-zinc-500' />
        <Input
          placeholder='Filter campaigns by title or description...'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className='border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 px-1 text-sm placeholder:text-zinc-500 text-zinc-100'
        />
      </div>

      {/* Campaigns Data Table */}
      <Card className='border-zinc-800 bg-zinc-950/60 overflow-hidden shadow-2xl'>
        {loading ? (
          <div className='flex flex-col items-center justify-center py-16 gap-3'>
            <IconLoader className='h-8 w-8 animate-spin text-amber-500' />
            <p className='text-sm text-zinc-400'>Loading campaign registries...</p>
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <div className='text-center py-16'>
            <p className='text-zinc-400 text-sm font-medium'>No ad campaigns found.</p>
            <p className='text-xs text-zinc-600 mt-1'>
              Try refining your search terms or create a new campaign above.
            </p>
          </div>
        ) : (
          <div className='overflow-x-auto'>
            <Table>
              <TableHeader className='bg-zinc-900/60 border-b border-zinc-800'>
                <TableRow className='hover:bg-transparent border-zinc-800'>
                  <TableHead className='text-zinc-400 font-semibold py-4'>
                    Campaign Preview
                  </TableHead>
                  <TableHead className='text-zinc-400 font-semibold'>Tiers Target</TableHead>
                  <TableHead className='text-zinc-400 font-semibold text-center'>
                    Impressions
                  </TableHead>
                  <TableHead className='text-zinc-400 font-semibold text-center'>Clicks</TableHead>
                  <TableHead className='text-zinc-400 font-semibold text-center'>CTR</TableHead>
                  <TableHead className='text-zinc-400 font-semibold'>Status</TableHead>
                  <TableHead className='text-zinc-400 font-semibold text-right pr-6'>
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCampaigns.map((c) => {
                  const ctr = c.views > 0 ? (c.clicks / c.views) * 100 : 0;
                  return (
                    <TableRow
                      key={c.id}
                      className='border-b border-zinc-800/60 hover:bg-zinc-900/20 transition-colors'
                    >
                      <TableCell className='py-4'>
                        <div className='flex gap-4 items-center'>
                          {c.imageUrl ? (
                            <div className='relative h-10 w-16 rounded border border-zinc-800 bg-zinc-900 shrink-0 overflow-hidden'>
                              <Image
                                src={c.imageUrl}
                                alt={c.title}
                                fill
                                unoptimized
                                className='object-cover'
                              />
                            </div>
                          ) : (
                            <div className='h-10 w-16 bg-zinc-900 border border-zinc-800 rounded shrink-0 flex items-center justify-center text-zinc-700 text-xs'>
                              No image
                            </div>
                          )}
                          <div className='space-y-0.5'>
                            <div className='font-semibold text-zinc-200 flex items-center gap-1.5'>
                              {c.title}
                              <a
                                href={c.targetUrl}
                                target='_blank'
                                rel='noreferrer'
                                className='text-zinc-500 hover:text-zinc-300 transition-colors'
                              >
                                <IconExternalLink className='h-3.5 w-3.5' />
                              </a>
                            </div>
                            {c.description && (
                              <p className='text-xs text-zinc-400 max-w-sm line-clamp-1 leading-relaxed'>
                                {c.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className='flex flex-wrap gap-1'>
                          {c.targetPlans.map((plan) => (
                            <Badge
                              key={plan}
                              variant='secondary'
                              className='bg-zinc-800 text-zinc-300 border border-zinc-700/50 text-[10px] px-1.5 py-0'
                            >
                              {plan}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className='text-center font-medium text-zinc-300'>
                        {c.views.toLocaleString()}
                      </TableCell>
                      <TableCell className='text-center font-medium text-zinc-300'>
                        {c.clicks.toLocaleString()}
                      </TableCell>
                      <TableCell className='text-center font-bold text-amber-500/90'>
                        {ctr.toFixed(1)}%
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            c.status === 'ACTIVE'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : c.status === 'INACTIVE'
                                ? 'bg-zinc-500/10 text-zinc-400 border border-zinc-700/50'
                                : 'bg-red-500/10 text-red-400 border border-red-500/20'
                          }
                        >
                          {c.status}
                        </Badge>
                      </TableCell>
                      <TableCell className='text-right pr-6'>
                        <div className='flex items-center justify-end gap-1.5'>
                          <Button
                            variant='ghost'
                            size='icon'
                            onClick={() => openEdit(c)}
                            className='h-8 w-8 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 border border-transparent hover:border-zinc-800'
                          >
                            <IconEdit className='h-4 w-4' />
                          </Button>
                          <Button
                            variant='ghost'
                            size='icon'
                            onClick={() => openDelete(c)}
                            className='h-8 w-8 text-red-400 hover:text-red-300 hover:bg-red-950/20 border border-transparent hover:border-red-900/30'
                          >
                            <IconTrash className='h-4 w-4' />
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

      {/* Edit Dialog */}
      <Dialog
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className='max-w-lg bg-zinc-950 border border-zinc-800 text-zinc-100'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold text-amber-500'>
              Edit Advertisement Campaign
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdateCampaign} className='space-y-4 py-2'>
            <div className='space-y-2'>
              <Label htmlFor='edit-title' className='text-sm font-medium'>
                Campaign Title *
              </Label>
              <Input
                id='edit-title'
                placeholder='e.g. Upgrade to Elite for 1-on-1 Coaching'
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className='bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-amber-500/50'
                required
              />
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-description' className='text-sm font-medium'>
                Description (Optional)
              </Label>
              <Textarea
                id='edit-description'
                placeholder='A short subtitle pitching the product or discount offer...'
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className='bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-amber-500/50 min-h-[80px]'
              />
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <div className='space-y-2'>
                <Label htmlFor='edit-imageUrl' className='text-sm font-medium'>
                  Image URL (Optional)
                </Label>
                <Input
                  id='edit-imageUrl'
                  placeholder='https://example.com/banner.png'
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className='bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-amber-500/50'
                />
              </div>
              <div className='space-y-2'>
                <Label htmlFor='edit-targetUrl' className='text-sm font-medium'>
                  Target / Redirect URL *
                </Label>
                <Input
                  id='edit-targetUrl'
                  placeholder='https://fitness.gnexuset.com/billing'
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  className='bg-zinc-900 border-zinc-800 text-zinc-100 focus:border-amber-500/50'
                  required
                />
              </div>
            </div>

            <div className='space-y-2'>
              <Label className='text-sm font-medium block'>Target Tiers *</Label>
              <div className='grid grid-cols-2 gap-2 mt-1'>
                {(['FREE', 'ESSENTIAL', 'PRO', 'ELITE'] as const).map((plan) => (
                  <div
                    key={plan}
                    className='flex items-center space-x-2 bg-zinc-900/50 border border-zinc-800/80 p-2.5 rounded-lg'
                  >
                    <Checkbox
                      id={`edit-plan-${plan}`}
                      checked={targetPlans.includes(plan)}
                      onCheckedChange={() => handlePlanToggle(plan)}
                    />
                    <label
                      htmlFor={`edit-plan-${plan}`}
                      className='text-sm font-medium cursor-pointer select-none leading-none'
                    >
                      {plan}
                    </label>
                  </div>
                ))}
              </div>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='edit-status' className='text-sm font-medium'>
                Campaign Status
              </Label>
              <select
                id='edit-status'
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className='flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-1 focus:ring-amber-500/50'
              >
                <option value='ACTIVE'>Active (Live)</option>
                <option value='INACTIVE'>Inactive (Draft)</option>
                <option value='ARCHIVED'>Archived</option>
              </select>
            </div>

            <DialogFooter className='pt-4'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setEditOpen(false)}
                className='border-zinc-800 hover:bg-zinc-900 hover:text-white'
              >
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={submitting}
                className='bg-amber-600 hover:bg-amber-500 text-white'
              >
                {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className='max-w-md bg-zinc-950 border border-zinc-800 text-zinc-100'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold text-red-500'>Delete Ad Campaign</DialogTitle>
            <CardDescription className='text-zinc-400 text-sm mt-2'>
              Are you sure you want to delete the campaign{' '}
              <span className='text-zinc-200 font-semibold'>"{selectedCampaign?.title}"</span>? This
              action cannot be undone, and all historical impression/click tracking data will be
              removed.
            </CardDescription>
          </DialogHeader>
          <DialogFooter className='pt-4'>
            <Button
              type='button'
              variant='outline'
              onClick={() => setDeleteOpen(false)}
              className='border-zinc-800 hover:bg-zinc-900 hover:text-white'
            >
              Cancel
            </Button>
            <Button
              type='button'
              variant='destructive'
              onClick={handleDeleteCampaign}
              disabled={submitting}
              className='bg-red-600 hover:bg-red-500 text-white'
            >
              {submitting && <IconLoader className='mr-2 h-4 w-4 animate-spin' />}
              Delete Campaign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
