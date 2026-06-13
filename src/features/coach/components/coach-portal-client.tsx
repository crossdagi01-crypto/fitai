'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  IconUsers,
  IconWallet,
  IconMessage,
  IconSend,
  IconTrendingUp,
  IconSettings,
  IconChecks,
  IconBarbell,
  IconActivity,
  IconLoader
} from '@tabler/icons-react';

interface CoachPortalClientProps {
  initialClients: any[];
  coachProfile: any;
  walletBalance: number;
}

export default function CoachPortalClient({
  initialClients,
  coachProfile,
  walletBalance
}: CoachPortalClientProps) {
  const [clients, setClients] = useState(initialClients);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(
    initialClients.length > 0 ? initialClients[0].id : null
  );

  const activeClient = clients.find((c) => c.id === selectedClientId) || null;

  // Chat states
  const [messages, setMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Customization states
  const [aiOverride, setAiOverride] = useState('');
  const [mealNotes, setMealNotes] = useState('');
  const [trainingNotes, setTrainingNotes] = useState('');
  const [savingCustomization, setSavingCustomization] = useState(false);

  // Coach Settings states
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profile, setProfile] = useState(coachProfile);
  const [fullName, setFullName] = useState(profile.fullName || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [monthlyPrice, setMonthlyPrice] = useState<string>(String(profile.monthlyPrice ?? 1500.0));
  const [experienceYears, setExperienceYears] = useState<string>(
    String(profile.experienceYears ?? 1)
  );
  const [selectedSpecs, setSelectedSpecs] = useState<string[]>(profile.specialties || []);
  const [savingSettings, setSavingSettings] = useState(false);

  const SPECIALTIES_LIST = [
    'Weight Loss',
    'Muscle Gain',
    'Strength & Conditioning',
    'Nutrition & Dieting',
    'Yoga & Flexibility',
    'Athletic Performance',
    'Rehabilitation & Injury recovery',
    'Cardiovascular Health'
  ];

  const handleToggleSpec = (spec: string) => {
    setSelectedSpecs((prev) =>
      prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec]
    );
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !bio.trim()) {
      toast.error('Full name and bio are required');
      return;
    }
    const price = parseFloat(monthlyPrice);
    const years = parseInt(experienceYears);
    if (isNaN(price) || price < 0) {
      toast.error('Monthly price must be a positive number');
      return;
    }
    if (isNaN(years) || years < 0) {
      toast.error('Experience years must be a positive integer');
      return;
    }
    if (selectedSpecs.length === 0) {
      toast.error('Please select at least one specialty');
      return;
    }

    setSavingSettings(true);
    try {
      const res = await fetch('/api/coach/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          bio: bio.trim(),
          monthlyPrice: price,
          experienceYears: years,
          specialties: selectedSpecs
        })
      });
      const data = await res.json();
      if (data.success) {
        setProfile(data.profile);
        toast.success('🎉 Profile and pricing updated successfully!');
        setSettingsOpen(false);
      } else {
        toast.error(data.error || 'Failed to update profile');
      }
    } catch {
      toast.error('Network error. Failed to update profile');
    } finally {
      setSavingSettings(false);
    }
  };

  // Load client parameters when active client changes
  useEffect(() => {
    if (activeClient) {
      setAiOverride(activeClient.profile?.aiPreference?.systemPromptOverride || '');
      setMealNotes(''); // Will fall back to current notes or empty
      setTrainingNotes('');
    }
  }, [selectedClientId, activeClient]);

  // Direct chat polling for selected client
  useEffect(() => {
    if (!selectedClientId) return;

    const fetchMessages = async () => {
      try {
        const res = await fetch(`/api/coach/chat/messages?clientId=${selectedClientId}`);
        const data = await res.json();
        if (data.messages) {
          setMessages(data.messages);
        }
      } catch (err) {
        console.error('Error fetching coach-client messages:', err);
      }
    };

    fetchMessages();
    const interval = setInterval(fetchMessages, 4000);
    return () => clearInterval(interval);
  }, [selectedClientId]);

  // Auto-scroll chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendChat = async () => {
    if (!chatInput.trim() || !selectedClientId) return;

    const text = chatInput.trim();
    setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/coach/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiverId: selectedClientId, text })
      });
      const data = await res.json();
      if (data.success) {
        setMessages((prev) => [...prev, data.message]);
      } else {
        toast.error('Failed to send message.');
      }
    } catch {
      toast.error('Network error. Failed to send message.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleSaveCustomizations = async () => {
    if (!selectedClientId) return;
    setSavingCustomization(true);
    try {
      const res = await fetch('/api/coach/customize-plan', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: selectedClientId,
          systemPromptOverride: aiOverride,
          mealPlanNotes: mealNotes,
          trainingNotes: trainingNotes
        })
      });
      const data = await res.json();
      if (data.success) {
        toast.success('🎉 Client plan customizations saved successfully!');
      } else {
        toast.error(data.error || 'Failed to save customizations.');
      }
    } catch {
      toast.error('Network error.');
    } finally {
      setSavingCustomization(false);
    }
  };

  return (
    <div className='space-y-6 max-w-6xl mx-auto'>
      {/* Header Controls */}
      <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-card border border-border p-4 rounded-2xl shadow-sm'>
        <div>
          <h2 className='text-base font-bold text-foreground'>Trainer Management Portal</h2>
          <p className='text-xs text-muted-foreground mt-0.5'>
            Configure your personal profile details, set your monthly subscription fee, and manage
            client workouts.
          </p>
        </div>
        <Button
          onClick={() => {
            setFullName(profile.fullName || '');
            setBio(profile.bio || '');
            setMonthlyPrice(String(profile.monthlyPrice ?? 1500.0));
            setExperienceYears(String(profile.experienceYears ?? 1));
            setSelectedSpecs(profile.specialties || []);
            setSettingsOpen(true);
          }}
          className='bg-indigo-600 hover:bg-indigo-500 text-white gap-1.5 shadow-lg shadow-indigo-950/20 text-xs h-9 rounded-xl shrink-0'
        >
          <IconSettings size={15} />
          Profile Settings
        </Button>
      </div>

      {/* Earnings Overview Banner */}
      <div className='grid gap-4 md:grid-cols-3'>
        <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardTitle className='text-xs font-bold uppercase tracking-wider text-muted-foreground'>
              My Earnings Wallet
            </CardTitle>
            <IconWallet className='h-5 w-5 text-emerald-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-black text-foreground'>
              {walletBalance.toLocaleString()} ETB
            </div>
            <p className='text-[10px] text-muted-foreground mt-0.5'>
              Calculated using your custom profit split
            </p>
          </CardContent>
        </Card>

        <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardTitle className='text-xs font-bold uppercase tracking-wider text-muted-foreground'>
              Revenue Split Rate
            </CardTitle>
            <IconTrendingUp className='h-5 w-5 text-indigo-500' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-black text-foreground'>
              {Math.round(profile.commissionRate * 100)}% Trainer Share
            </div>
            <p className='text-[10px] text-muted-foreground mt-0.5'>
              {100 - Math.round(profile.commissionRate * 100)}% Platform Commission Fee
            </p>
          </CardContent>
        </Card>

        <Card className='border-border bg-card/60 backdrop-blur-sm shadow-md'>
          <CardHeader className='flex flex-row items-center justify-between pb-2'>
            <CardTitle className='text-xs font-bold uppercase tracking-wider text-muted-foreground'>
              My Clients Count
            </CardTitle>
            <IconUsers className='h-5 w-5 text-primary' />
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-black text-foreground'>{clients.length} Active</div>
            <p className='text-[10px] text-muted-foreground mt-0.5'>
              Assigned to you by Super Admin
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main client portal views */}
      <div className='grid gap-6 md:grid-cols-3'>
        {/* Sidebar - Client selection list */}
        <Card className='md:col-span-1 border-border bg-card/60 backdrop-blur-sm shadow-md flex flex-col h-[600px] overflow-hidden'>
          <CardHeader className='pb-3 border-b border-border/40'>
            <CardTitle className='text-sm font-bold flex items-center gap-1.5'>
              <IconUsers size={16} /> My Clients Directory
            </CardTitle>
          </CardHeader>
          <ScrollArea className='flex-1 p-3'>
            <div className='space-y-1'>
              {clients.map((c) => {
                const isSelected = c.id === selectedClientId;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedClientId(c.id)}
                    className={`w-full p-2.5 rounded-xl border flex items-center gap-3 transition-all duration-200 text-left ${
                      isSelected
                        ? 'bg-primary border-primary text-primary-foreground shadow-sm'
                        : 'border-transparent bg-transparent hover:bg-muted/30 text-foreground'
                    }`}
                  >
                    <Avatar className='h-9 w-9 border border-border/40 shrink-0'>
                      <AvatarImage src={c.image} />
                      <AvatarFallback
                        className={
                          isSelected
                            ? 'bg-white/20 text-white font-bold'
                            : 'bg-primary/10 text-primary font-bold'
                        }
                      >
                        {c.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className='min-w-0'>
                      <p className='text-xs font-bold truncate'>{c.name}</p>
                      <p
                        className={`text-[9px] truncate mt-0.5 ${isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}
                      >
                        {c.profile?.goal ? c.profile.goal.replace('_', ' ') : 'General Goals'}
                      </p>
                    </div>
                  </button>
                );
              })}
              {clients.length === 0 && (
                <p className='text-center py-20 text-xs text-muted-foreground'>
                  You do not have any assigned clients.
                </p>
              )}
            </div>
          </ScrollArea>
        </Card>

        {/* Detailed Client Portal view */}
        <Card className='md:col-span-2 border-border bg-card/60 backdrop-blur-sm shadow-md h-[600px] flex flex-col overflow-hidden'>
          {activeClient ? (
            <Tabs defaultValue='info' className='flex flex-col flex-1 h-full overflow-hidden'>
              <div className='px-4 py-3 border-b border-border/40 flex justify-between items-center shrink-0 flex-wrap gap-2'>
                <div className='flex items-center gap-2'>
                  <Avatar className='h-8 w-8'>
                    <AvatarImage src={activeClient.image} />
                    <AvatarFallback className='bg-primary/20 text-primary font-bold text-xs'>
                      {activeClient.name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <span className='font-bold text-sm text-foreground'>{activeClient.name}</span>
                </div>
                <TabsList className='bg-muted border border-border h-9'>
                  <TabsTrigger value='info' className='text-xs py-1'>
                    Info & Progress
                  </TabsTrigger>
                  <TabsTrigger value='chat' className='text-xs py-1 flex items-center gap-1'>
                    <IconMessage size={13} /> Direct Chat
                  </TabsTrigger>
                  <TabsTrigger value='customize' className='text-xs py-1 flex items-center gap-1'>
                    <IconSettings size={13} /> Customize Plan
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Tabs Content */}
              <div className='flex-1 overflow-hidden relative'>
                {/* 1. Client Info tab */}
                <TabsContent
                  value='info'
                  className='absolute inset-0 p-4 overflow-y-auto space-y-4 m-0 scrollbar-thin'
                >
                  <div className='grid gap-3 sm:grid-cols-2 text-xs bg-muted/20 border border-border p-3.5 rounded-2xl'>
                    <div className='space-y-1'>
                      <span className='text-muted-foreground block text-[9px] uppercase font-bold'>
                        Client Metadata
                      </span>
                      <p>
                        Age: <strong>{activeClient.profile?.age ?? 'N/A'}</strong>
                      </p>
                      <p>
                        Height:{' '}
                        <strong>
                          {activeClient.profile?.heightCm
                            ? `${activeClient.profile.heightCm} cm`
                            : 'N/A'}
                        </strong>
                      </p>
                      <p>
                        Activity Level:{' '}
                        <strong>
                          {activeClient.profile?.activityLevel
                            ? activeClient.profile.activityLevel.replace('_', ' ')
                            : 'N/A'}
                        </strong>
                      </p>
                    </div>
                    <div className='space-y-1'>
                      <span className='text-muted-foreground block text-[9px] uppercase font-bold'>
                        Weight Targets
                      </span>
                      <p>
                        Current:{' '}
                        <strong>
                          {activeClient.profile?.weightKg
                            ? `${activeClient.profile.weightKg} kg`
                            : 'N/A'}
                        </strong>
                      </p>
                      <p>
                        Goal:{' '}
                        <strong>
                          {activeClient.profile?.targetWeightKg
                            ? `${activeClient.profile.targetWeightKg} kg`
                            : 'N/A'}
                        </strong>
                      </p>
                      <p>
                        Streak: <strong>{activeClient.profile?.currentStreak ?? 0} Days</strong>
                      </p>
                    </div>
                  </div>

                  {/* Progress Logs list */}
                  <div className='space-y-2'>
                    <h4 className='text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1'>
                      <IconActivity size={14} /> Recent Progress logs
                    </h4>
                    <div className='space-y-2'>
                      {activeClient.recentLogs.map((log: any, idx: number) => (
                        <div
                          key={idx}
                          className='p-3 border border-border rounded-xl bg-card flex justify-between items-center text-xs'
                        >
                          <div className='space-y-0.5'>
                            <span className='text-[10px] text-muted-foreground'>
                              {new Date(log.loggedAt).toLocaleDateString()}
                            </span>
                            <div className='flex items-center gap-3'>
                              {log.weightKg && (
                                <span>
                                  Weight: <strong>{log.weightKg}kg</strong>
                                </span>
                              )}
                              {log.energyLevel && (
                                <span>
                                  Energy: <strong>{log.energyLevel}/5</strong>
                                </span>
                              )}
                              {log.steps && (
                                <span>
                                  Steps: <strong>{log.steps}</strong>
                                </span>
                              )}
                            </div>
                          </div>
                          {log.moodScore && (
                            <Badge variant='secondary' className='text-[10px]'>
                              Mood: {log.moodScore}/5
                            </Badge>
                          )}
                        </div>
                      ))}
                      {activeClient.recentLogs.length === 0 && (
                        <p className='text-xs text-muted-foreground'>
                          No progress logs recorded yet.
                        </p>
                      )}
                    </div>
                  </div>
                </TabsContent>

                {/* 2. Direct Human Chat tab */}
                <TabsContent
                  value='chat'
                  className='absolute inset-0 flex flex-col m-0 overflow-hidden'
                >
                  <div className='flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin bg-muted/5'>
                    {messages.map((msg: any) => {
                      const isMe = msg.senderId === profile.userId;
                      return (
                        <div
                          key={msg.id}
                          className={`flex items-end gap-2 ${isMe ? 'flex-row-reverse' : ''}`}
                        >
                          <Avatar className='h-7 w-7 border shrink-0'>
                            {isMe ? (
                              <AvatarFallback className='bg-indigo-500/10 text-indigo-500 font-bold text-[10px]'>
                                ME
                              </AvatarFallback>
                            ) : (
                              <>
                                <AvatarImage src={activeClient.image} />
                                <AvatarFallback className='bg-primary/20 text-primary font-bold text-[10px]'>
                                  {activeClient.name.charAt(0)}
                                </AvatarFallback>
                              </>
                            )}
                          </Avatar>
                          <div
                            className={`max-w-[80%] flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`p-2.5 rounded-2xl text-xs leading-relaxed ${isMe ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-muted border border-border/20 text-foreground rounded-bl-sm'}`}
                            >
                              {msg.text}
                            </div>
                            <span className='text-[8px] text-muted-foreground/60 mt-0.5 px-1 font-mono'>
                              {new Date(msg.createdAt).toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={chatBottomRef} />
                  </div>

                  <div className='p-3 border-t border-border/40 bg-background/50 flex items-center gap-2'>
                    <Input
                      placeholder={`Send direct message to ${activeClient.name.split(' ')[0]}...`}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSendChat();
                      }}
                      className='bg-background border-border text-xs h-9'
                    />
                    <Button
                      size='sm'
                      onClick={handleSendChat}
                      disabled={chatLoading}
                      className='h-9 px-4'
                    >
                      <IconSend size={14} />
                    </Button>
                  </div>
                </TabsContent>

                {/* 3. Customizations tab */}
                <TabsContent
                  value='customize'
                  className='absolute inset-0 p-4 overflow-y-auto space-y-4 m-0 scrollbar-thin'
                >
                  <div className='space-y-4'>
                    <div className='space-y-1.5'>
                      <div className='flex items-center justify-between'>
                        <label className='text-xs font-bold text-muted-foreground'>
                          AI Prompt Instructions (AI Coach Override)
                        </label>
                        <Badge variant='secondary' className='text-[9px] uppercase'>
                          Highly Effective
                        </Badge>
                      </div>
                      <Textarea
                        placeholder="Configure special constraints for the client's AI coaches (e.g. Focus on traditional Ethiopian recipes only, avoid high impact jumping, user has an active knee injury)."
                        value={aiOverride}
                        onChange={(e) => setAiOverride(e.target.value)}
                        className='min-h-24 bg-background/50 border-border text-xs leading-relaxed'
                      />
                      <p className='text-[10px] text-muted-foreground'>
                        The AI nutrition and training coaches will strictly follow these directives
                        when generating programs or answering questions.
                      </p>
                    </div>

                    <div className='space-y-1.5'>
                      <label className='text-xs font-bold text-muted-foreground'>
                        Custom Diet Plan Guidelines
                      </label>
                      <Input
                        placeholder='e.g. Avoid processed sugars, add 3 liters of water target daily, user prefers keto.'
                        value={mealNotes}
                        onChange={(e) => setMealNotes(e.target.value)}
                        className='bg-background/50 border-border text-xs'
                      />
                    </div>

                    <div className='space-y-1.5'>
                      <label className='text-xs font-bold text-muted-foreground'>
                        Custom Workout Program Guidelines
                      </label>
                      <Input
                        placeholder='e.g. Focus on progressive overload squats, increase rest times, limit shoulder press.'
                        value={trainingNotes}
                        onChange={(e) => setTrainingNotes(e.target.value)}
                        className='bg-background/50 border-border text-xs'
                      />
                    </div>

                    <div className='flex justify-end pt-2'>
                      <Button onClick={handleSaveCustomizations} disabled={savingCustomization}>
                        {savingCustomization && (
                          <IconLoader className='mr-1 h-4 w-4 animate-spin' />
                        )}
                        Apply Guidelines to Client
                      </Button>
                    </div>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          ) : (
            <div className='flex flex-col items-center justify-center h-full text-center p-6 text-muted-foreground'>
              <IconUsers size={48} className='stroke-[1.5] mb-2 opacity-50' />
              <p className='text-sm font-semibold'>No Client Selected</p>
              <p className='text-xs'>Choose a client from the directory to start managing them.</p>
            </div>
          )}
        </Card>
      </div>

      {/* 4. Profile Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className='max-w-md bg-card border border-border text-foreground overflow-y-auto max-h-[90vh] rounded-2xl'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold text-indigo-500 flex items-center gap-1.5'>
              <IconSettings className='h-5 w-5 animate-spin-slow text-indigo-500' />
              Coach Profile & Price Settings
            </DialogTitle>
            <CardDescription className='text-muted-foreground text-xs mt-1'>
              Configure your profile info, set your specialties, and define your own monthly
              subscription rate for clients.
            </CardDescription>
          </DialogHeader>
          <form onSubmit={handleSaveSettings} className='space-y-4 pt-3'>
            <div className='space-y-1.5'>
              <Label htmlFor='coach-fullName'>Full Name</Label>
              <Input
                id='coach-fullName'
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder='e.g. Dagmawi Amare'
                required
                className='bg-background border-border text-xs rounded-xl h-9'
              />
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='coach-monthlyPrice'>Monthly Subscription Price (ETB)</Label>
              <Input
                id='coach-monthlyPrice'
                type='number'
                min='0'
                step='any'
                value={monthlyPrice}
                onChange={(e) => setMonthlyPrice(e.target.value)}
                placeholder='e.g. 1500'
                required
                className='bg-background border-border text-xs rounded-xl h-9'
              />
              <span className='text-[9px] text-zinc-400'>
                Clients will pay this exact amount monthly to subscribe to your services.
              </span>
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='coach-experience'>Years of Experience</Label>
              <Input
                id='coach-experience'
                type='number'
                min='0'
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                placeholder='e.g. 5'
                required
                className='bg-background border-border text-xs rounded-xl h-9'
              />
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='coach-bio'>Professional Biography</Label>
              <Textarea
                id='coach-bio'
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder='Describe your training philosophy and credentials...'
                required
                className='bg-background border-border text-xs leading-relaxed rounded-xl'
              />
            </div>

            <div className='space-y-2'>
              <Label>Specialty Focus Areas</Label>
              <div className='flex flex-wrap gap-1.5 max-h-32 overflow-y-auto border border-border p-2 rounded-xl bg-background/50'>
                {SPECIALTIES_LIST.map((spec) => {
                  const active = selectedSpecs.includes(spec);
                  return (
                    <button
                      key={spec}
                      type='button'
                      onClick={() => handleToggleSpec(spec)}
                      className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-all duration-150 cursor-pointer ${
                        active
                          ? 'bg-indigo-600 border-indigo-500 text-white shadow-xs'
                          : 'bg-muted/40 hover:bg-muted border-border text-muted-foreground'
                      }`}
                    >
                      {spec}
                    </button>
                  );
                })}
              </div>
            </div>

            <DialogFooter className='pt-4 gap-2 flex-col-reverse sm:flex-row'>
              <Button
                type='button'
                variant='outline'
                onClick={() => setSettingsOpen(false)}
                className='text-xs h-9 rounded-xl'
              >
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={savingSettings}
                className='bg-indigo-600 hover:bg-indigo-500 text-white text-xs h-9 rounded-xl px-4 flex items-center justify-center gap-1.5'
              >
                {savingSettings ? <IconLoader className='h-4 w-4 animate-spin' /> : null}
                Save Settings
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
