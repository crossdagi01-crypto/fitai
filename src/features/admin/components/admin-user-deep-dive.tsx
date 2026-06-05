'use client';

/**
 * Admin User Deep-Dive Page
 * 360° view of a single client — profile, progress, plans, AI usage, credentials
 */

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import type { AdminUserDeepView } from '../api/types';
import {
  IconUser,
  IconBrain,
  IconChartLine,
  IconShield,
  IconPlayerPlay,
  IconLock,
  IconRefresh
} from '@tabler/icons-react';
import { CustomIcons } from '@/components/custom-icons';

interface AdminUserDeepDiveProps {
  userId: string;
}

export function AdminUserDeepDive({ userId }: AdminUserDeepDiveProps) {
  const [showCredentials, setShowCredentials] = useState(false);
  const [impersonateReason, setImpersonateReason] = useState('');

  const {
    data: user,
    isLoading,
    refetch
  } = useQuery<AdminUserDeepView>({
    queryKey: ['admin-user', userId, showCredentials],
    queryFn: async () => {
      const url = `/api/admin/users/${userId}${showCredentials ? '?sensitive=true' : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch user');
      return res.json();
    }
  });

  const impersonateMutation = useMutation({
    mutationFn: async (reason: string) => {
      const res = await fetch(`/api/admin/users/${userId}/impersonate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? 'Failed to create impersonation session');
      }
      return res.json();
    },
    onSuccess: (data) => {
      toast.success('Impersonation session created — redirecting...');
      setTimeout(() => {
        window.location.href = '/dashboard/overview';
      }, 1000);
    },
    onError: (err) => toast.error(err.message)
  });

  if (isLoading || !user) {
    return (
      <div className='flex items-center justify-center h-48 text-muted-foreground'>
        Loading client data...
      </div>
    );
  }

  const initials = user.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
    : user.email[0].toUpperCase();

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex items-start justify-between gap-4 flex-wrap'>
        <div className='flex items-center gap-4'>
          <Avatar className='h-16 w-16'>
            <AvatarImage src={user.image ?? undefined} />
            <AvatarFallback className='text-lg font-bold'>{initials}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className='text-2xl font-bold'>{user.name ?? 'No name'}</h2>
            <p className='text-muted-foreground'>{user.email}</p>
            <div className='flex gap-2 mt-1'>
              <Badge variant='outline'>{user.role}</Badge>
              <Badge
                className={
                  user.plan === 'ELITE'
                    ? 'bg-amber-500/20 text-amber-500'
                    : user.plan === 'PRO'
                      ? 'bg-purple-500/20 text-purple-500'
                      : user.plan === 'ESSENTIAL'
                        ? 'bg-blue-500/20 text-blue-500'
                        : 'bg-muted text-muted-foreground'
                }
              >
                {user.plan}
              </Badge>
              {user.profile?.onboardingComplete && (
                <Badge className='bg-green-500/20 text-green-500'>Onboarded</Badge>
              )}
            </div>
          </div>
        </div>

        <div className='flex gap-2 flex-wrap'>
          {/* Impersonate button */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant='outline' size='sm' className='gap-1'>
                <IconPlayerPlay className='h-4 w-4' />
                Login as User
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Impersonate User?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will create a 45-minute session as <strong>{user.email}</strong>. All actions
                  will be logged to the audit trail.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <div className='space-y-2 py-2'>
                <Label>Reason (required, min 10 chars)</Label>
                <Textarea
                  placeholder='e.g. Support ticket #1234 — investigating meal plan generation error'
                  value={impersonateReason}
                  onChange={(e) => setImpersonateReason(e.target.value)}
                  rows={3}
                />
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  disabled={impersonateReason.length < 10}
                  onClick={() => impersonateMutation.mutate(impersonateReason)}
                >
                  Start Session
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button variant='outline' size='sm' className='gap-1' onClick={() => refetch()}>
            <IconRefresh className='h-4 w-4' />
            Refresh
          </Button>
        </div>
      </div>

      {/* Key stats bar */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
        {[
          { label: 'Streak', value: `${user.profile?.currentStreak ?? 0} days` },
          { label: 'Total Workouts', value: user.profile?.totalWorkouts ?? 0 },
          { label: 'Meal Plans', value: user.mealPlans.length },
          { label: 'AI Cost', value: `$${user.aiUsageSummary.totalCost.toFixed(4)}` }
        ].map((stat) => (
          <Card key={stat.label} className='border-0 bg-muted/40'>
            <CardContent className='p-3'>
              <div className='text-xs text-muted-foreground'>{stat.label}</div>
              <div className='text-xl font-bold mt-0.5'>{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs defaultValue='profile'>
        <TabsList className='w-full justify-start'>
          <TabsTrigger value='profile' className='gap-1.5'>
            <IconUser className='h-4 w-4' />
            Profile
          </TabsTrigger>
          <TabsTrigger value='plans' className='gap-1.5'>
            <IconChartLine className='h-4 w-4' />
            Plans & Progress
          </TabsTrigger>
          <TabsTrigger value='ai' className='gap-1.5'>
            <IconBrain className='h-4 w-4' />
            AI Usage
          </TabsTrigger>
          <TabsTrigger value='credentials' className='gap-1.5'>
            <IconShield className='h-4 w-4' />
            Credentials
          </TabsTrigger>
        </TabsList>

        {/* ── Profile tab ── */}
        <TabsContent value='profile' className='space-y-4'>
          <div className='grid gap-4 sm:grid-cols-2'>
            <Card>
              <CardHeader className='pb-2'>
                <CardTitle className='text-sm'>Body Stats</CardTitle>
              </CardHeader>
              <CardContent className='space-y-2 text-sm'>
                {[
                  ['Goal', user.profile?.goal],
                  ['Age', user.profile?.age],
                  ['Sex', user.profile?.sex],
                  ['Height', user.profile?.heightCm ? `${user.profile.heightCm} cm` : null],
                  ['Weight', user.profile?.weightKg ? `${user.profile.weightKg} kg` : null],
                  [
                    'Target Weight',
                    user.profile?.targetWeightKg ? `${user.profile.targetWeightKg} kg` : null
                  ],
                  ['Body Fat', user.profile?.bodyFatPct ? `${user.profile.bodyFatPct}%` : null],
                  ['TDEE', user.profile?.tdee ? `${user.profile.tdee} kcal` : null],
                  ['Activity Level', user.profile?.activityLevel],
                  ['Experience', user.profile?.experience]
                ].map(([label, value]) => (
                  <div key={String(label)} className='flex justify-between'>
                    <span className='text-muted-foreground'>{label}</span>
                    <span className='font-medium'>{value ?? '—'}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className='pb-2'>
                <CardTitle className='text-sm'>Training Setup</CardTitle>
              </CardHeader>
              <CardContent className='space-y-2 text-sm'>
                {[
                  ['Days/Week', user.profile?.trainingDaysPerWeek],
                  ['Location', user.profile?.workoutLocation],
                  ['Equipment', user.profile?.equipment.join(', ') || '—'],
                  ['Injuries', user.profile?.injuries || '—'],
                  ['Longest Streak', `${user.profile?.longestStreak ?? 0} days`],
                  ['Total Workouts', user.profile?.totalWorkouts ?? 0],
                  [
                    'Last Workout',
                    user.profile?.lastWorkoutAt
                      ? new Date(user.profile.lastWorkoutAt).toLocaleDateString()
                      : '—'
                  ]
                ].map(([label, value]) => (
                  <div key={String(label)} className='flex justify-between'>
                    <span className='text-muted-foreground'>{label}</span>
                    <span className='font-medium'>{value ?? '—'}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Linked accounts */}
          {user.linkedAccounts.length > 0 && (
            <Card>
              <CardHeader className='pb-2'>
                <CardTitle className='text-sm'>OAuth Accounts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className='space-y-2'>
                  {user.linkedAccounts.map((acc, i) => (
                    <div key={i} className='flex items-center justify-between text-sm'>
                      <div className='font-medium capitalize'>{acc.provider}</div>
                      <code className='text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded'>
                        {acc.providerAccountId}
                      </code>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Referral */}
          {user.referral && (
            <Card>
              <CardHeader className='pb-2'>
                <CardTitle className='text-sm'>Referral</CardTitle>
              </CardHeader>
              <CardContent className='text-sm space-y-1'>
                <div className='flex justify-between'>
                  <span className='text-muted-foreground'>Referred by</span>
                  <span className='font-medium'>{user.referral.partnerName}</span>
                </div>
                <div className='flex justify-between'>
                  <span className='text-muted-foreground'>Status</span>
                  <Badge variant='outline'>{user.referral.status}</Badge>
                </div>
                <div className='flex justify-between'>
                  <span className='text-muted-foreground'>Since</span>
                  <span>{new Date(user.referral.createdAt).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ── Plans & Progress tab ── */}
        <TabsContent value='plans' className='space-y-4'>
          {/* Meal plans */}
          <Card>
            <CardHeader className='pb-2'>
              <CardTitle className='text-sm'>Meal Plan History</CardTitle>
              <CardDescription>{user.mealPlans.length} plans</CardDescription>
            </CardHeader>
            <CardContent>
              {user.mealPlans.length === 0 ? (
                <p className='text-sm text-muted-foreground'>No meal plans yet</p>
              ) : (
                <div className='space-y-2'>
                  {user.mealPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className='flex items-center justify-between text-sm py-2 border-b last:border-0'
                    >
                      <div>
                        <span className='font-medium'>Week {plan.weekNumber}</span>
                        <span className='text-muted-foreground ml-2'>
                          {plan.totalKcal ? `${plan.totalKcal} kcal/day` : '—'}
                        </span>
                      </div>
                      <div className='flex items-center gap-2'>
                        {plan.aiModel && (
                          <code className='text-xs bg-muted px-1.5 py-0.5 rounded'>
                            {plan.aiModel}
                          </code>
                        )}
                        <Badge
                          variant='outline'
                          className={
                            plan.status === 'APPROVED'
                              ? 'text-green-500 border-green-500/30'
                              : plan.status === 'FLAGGED'
                                ? 'text-red-500 border-red-500/30'
                                : 'text-amber-500 border-amber-500/30'
                          }
                        >
                          {plan.status}
                        </Badge>
                        <span className='text-muted-foreground text-xs'>
                          {new Date(plan.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Training programs */}
          <Card>
            <CardHeader className='pb-2'>
              <CardTitle className='text-sm'>Training Programs</CardTitle>
            </CardHeader>
            <CardContent>
              {user.trainingPrograms.length === 0 ? (
                <p className='text-sm text-muted-foreground'>No training programs yet</p>
              ) : (
                <div className='space-y-2'>
                  {user.trainingPrograms.map((prog) => (
                    <div
                      key={prog.id}
                      className='flex items-center justify-between text-sm py-2 border-b last:border-0'
                    >
                      <div>
                        <span className='font-medium'>{prog.name}</span>
                        <span className='text-muted-foreground ml-2'>{prog.goal}</span>
                      </div>
                      <div className='flex items-center gap-2'>
                        {prog.aiModel && (
                          <code className='text-xs bg-muted px-1.5 py-0.5 rounded'>
                            {prog.aiModel}
                          </code>
                        )}
                        <Badge variant='outline'>{prog.status}</Badge>
                        <span className='text-muted-foreground text-xs'>
                          {new Date(prog.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Progress logs */}
          <Card>
            <CardHeader className='pb-2'>
              <CardTitle className='text-sm'>
                Recent Progress Logs ({user.progressLogs.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {user.progressLogs.length === 0 ? (
                <p className='text-sm text-muted-foreground'>No progress logs</p>
              ) : (
                <div className='space-y-1 max-h-48 overflow-y-auto'>
                  {user.progressLogs.slice(0, 10).map((log) => (
                    <div
                      key={log.id}
                      className='flex items-center gap-4 text-xs py-1.5 border-b last:border-0'
                    >
                      <span className='text-muted-foreground w-20'>
                        {new Date(log.loggedAt).toLocaleDateString()}
                      </span>
                      {log.weightKg && <span>{log.weightKg}kg</span>}
                      {log.energyLevel && (
                        <span className='flex items-center gap-1'>
                          <CustomIcons.Lightning size={12} className='text-amber-500' />{' '}
                          {log.energyLevel}/10
                        </span>
                      )}
                      {log.sleepHours && (
                        <span className='flex items-center gap-1'>
                          <CustomIcons.Sleep size={12} className='text-violet-500' />{' '}
                          {log.sleepHours}h
                        </span>
                      )}
                      {log.steps && (
                        <span className='flex items-center gap-1'>
                          <CustomIcons.Steps size={12} className='text-blue-500' />{' '}
                          {log.steps.toLocaleString()}
                        </span>
                      )}
                      {log.moodScore && (
                        <span className='flex items-center gap-1'>
                          <CustomIcons.MoodGood size={12} className='text-yellow-500' />{' '}
                          {log.moodScore}/10
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── AI Usage tab ── */}
        <TabsContent value='ai' className='space-y-4'>
          <div className='grid gap-3 sm:grid-cols-3'>
            <Card className='border-0 bg-muted/40'>
              <CardContent className='p-3'>
                <div className='text-xs text-muted-foreground'>Total Cost</div>
                <div className='text-xl font-bold'>${user.aiUsageSummary.totalCost.toFixed(4)}</div>
              </CardContent>
            </Card>
            <Card className='border-0 bg-muted/40'>
              <CardContent className='p-3'>
                <div className='text-xs text-muted-foreground'>Total Tokens</div>
                <div className='text-xl font-bold'>
                  {user.aiUsageSummary.totalTokens.toLocaleString()}
                </div>
              </CardContent>
            </Card>
            <Card className='border-0 bg-muted/40'>
              <CardContent className='p-3'>
                <div className='text-xs text-muted-foreground'>Total Calls</div>
                <div className='text-xl font-bold'>{user.aiUsageSummary.totalCalls}</div>
              </CardContent>
            </Card>
          </div>

          {Object.keys(user.aiUsageSummary.byProvider).length > 0 && (
            <Card>
              <CardHeader className='pb-2'>
                <CardTitle className='text-sm'>By Provider</CardTitle>
              </CardHeader>
              <CardContent>
                <div className='space-y-3'>
                  {Object.entries(user.aiUsageSummary.byProvider).map(([provider, stats]) => (
                    <div key={provider} className='flex items-center justify-between text-sm'>
                      <div className='flex items-center gap-2'>
                        <div
                          className={`h-2 w-2 rounded-full ${
                            provider === 'GEMINI'
                              ? 'bg-blue-500'
                              : provider === 'OPENAI'
                                ? 'bg-green-500'
                                : provider === 'ANTHROPIC'
                                  ? 'bg-orange-500'
                                  : 'bg-gray-500'
                          }`}
                        />
                        <span className='font-medium'>{provider}</span>
                      </div>
                      <div className='flex gap-4 text-muted-foreground'>
                        <span>${stats.cost.toFixed(4)}</span>
                        <span>{stats.calls} calls</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* AI Preference override */}
          <Card>
            <CardHeader className='pb-2'>
              <CardTitle className='text-sm'>AI Provider Preference</CardTitle>
              <CardDescription>Override which AI provider this user uses</CardDescription>
            </CardHeader>
            <CardContent>
              {user.aiPreference ? (
                <div className='space-y-2 text-sm'>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>Primary</span>
                    <Badge variant='outline'>
                      {user.aiPreference.primaryProvider ?? 'Global default'}
                    </Badge>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>Fallback chain</span>
                    <span>{user.aiPreference.fallbackChain.join(' → ') || 'Global default'}</span>
                  </div>
                  {user.aiPreference.notes && (
                    <p className='text-muted-foreground text-xs mt-1'>{user.aiPreference.notes}</p>
                  )}
                </div>
              ) : (
                <p className='text-sm text-muted-foreground'>Using global defaults</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Credentials tab ── */}
        <TabsContent value='credentials' className='space-y-4'>
          <Card className='border-destructive/30'>
            <CardHeader className='pb-2'>
              <CardTitle className='text-sm flex items-center gap-2'>
                <IconShield className='h-4 w-4 text-destructive' />
                Sensitive Credential Data
              </CardTitle>
              <CardDescription>
                Viewing this section creates an audit log entry. Password hashes are bcrypt — not
                reversible.
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-4'>
              {!showCredentials ? (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant='destructive' size='sm' className='gap-1'>
                      <IconLock className='h-4 w-4' />
                      View Credential Data
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>View Sensitive Credentials?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action will be permanently recorded in the audit log. Only proceed for
                        legitimate support purposes.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className='bg-destructive hover:bg-destructive/90'
                        onClick={() => setShowCredentials(true)}
                      >
                        View and Log Access
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              ) : (
                <div className='space-y-3 text-sm'>
                  <div>
                    <Label className='text-xs text-muted-foreground'>Password Status</Label>
                    <code className='block mt-1 p-2 bg-muted rounded text-xs break-all'>
                      {user.hasPassword
                        ? `${user.passwordAlgorithm ?? 'bcrypt'} (active)`
                        : 'null (OAuth only — no password set)'}
                    </code>
                  </div>
                  <div>
                    <Label className='text-xs text-muted-foreground'>Linked OAuth Providers</Label>
                    <div className='mt-1 space-y-1'>
                      {user.linkedAccounts.map((acc, i) => (
                        <div key={i} className='flex gap-2 text-xs'>
                          <Badge variant='outline' className='capitalize'>
                            {acc.provider}
                          </Badge>
                          <code className='text-muted-foreground'>{acc.providerAccountId}</code>
                        </div>
                      ))}
                      {user.linkedAccounts.length === 0 && (
                        <p className='text-muted-foreground'>No OAuth accounts</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <Label className='text-xs text-muted-foreground'>Account Info</Label>
                    <div className='mt-1 space-y-1 text-xs'>
                      <div className='flex justify-between'>
                        <span className='text-muted-foreground'>User ID</span>
                        <code>{user.id}</code>
                      </div>
                      <div className='flex justify-between'>
                        <span className='text-muted-foreground'>Email Verified</span>
                        <span>
                          {user.emailVerified
                            ? new Date(user.emailVerified).toLocaleString()
                            : 'Not verified'}
                        </span>
                      </div>
                      <div className='flex justify-between'>
                        <span className='text-muted-foreground'>Created</span>
                        <span>{new Date(user.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
