'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Sparkles,
  Calendar,
  TrendingUp,
  Activity,
  Apple,
  CheckCircle2,
  AlertCircle,
  Zap,
  Target,
  Heart,
  BarChart3,
  RefreshCw,
  Plus
} from 'lucide-react';
import { UnifiedPlanBuilder } from './unified-plan-builder';
import { IntegratedFeedbackForm } from './integrated-feedback-form';

interface UnifiedPlansPageClientProps {
  trainingProgram: any;
  mealPlan: any;
  user: any;
  progressLogs: any[];
  hasBothPlans: boolean;
  areSynchronized: boolean;
}

export function UnifiedPlansPageClient({
  trainingProgram,
  mealPlan,
  user,
  progressLogs,
  hasBothPlans,
  areSynchronized
}: UnifiedPlansPageClientProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [showBuilder, setShowBuilder] = useState(!hasBothPlans);
  const [syncing, setSyncing] = useState(false);

  async function handleSyncPlans() {
    setSyncing(true);
    try {
      const res = await fetch('/api/plans/unified', {
        method: 'PUT'
      });
      const data = await res.json();
      if (data.success) {
        window.location.reload();
      }
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      setSyncing(false);
    }
  }

  function handlePlanGenerated() {
    setShowBuilder(false);
    window.location.reload();
  }

  // Calculate current week
  const currentWeek = trainingProgram
    ? Math.ceil(
        (Date.now() - new Date(trainingProgram.startDate).getTime()) / (7 * 24 * 60 * 60 * 1000)
      )
    : 1;

  return (
    <div className='space-y-6 p-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-3'>
          <div className='p-2 rounded-lg bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7]'>
            <Sparkles size={24} className='text-white' />
          </div>
          <div>
            <h1 className='text-3xl font-bold'>Unified Plans</h1>
            <p className='text-muted-foreground'>Your synchronized meal and training programs</p>
          </div>
        </div>

        {hasBothPlans && !areSynchronized && (
          <Button onClick={handleSyncPlans} disabled={syncing} variant='outline' className='gap-2'>
            {syncing ? (
              <>
                <RefreshCw size={16} className='animate-spin' />
                Syncing...
              </>
            ) : (
              <>
                <RefreshCw size={16} />
                Sync Plans
              </>
            )}
          </Button>
        )}

        {!hasBothPlans && (
          <Button
            onClick={() => setShowBuilder(true)}
            className='gap-2 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white'
          >
            <Plus size={16} />
            Create Unified Plan
          </Button>
        )}
      </div>

      {/* Status Banner */}
      {hasBothPlans && (
        <Card
          className={
            areSynchronized
              ? 'border-green-500/50 bg-green-500/5'
              : 'border-amber-500/50 bg-amber-500/5'
          }
        >
          <CardContent className='pt-6'>
            <div className='flex items-center gap-3'>
              <div
                className={`p-2 rounded-full ${areSynchronized ? 'bg-green-500/10' : 'bg-amber-500/10'}`}
              >
                {areSynchronized ? (
                  <CheckCircle2 size={24} className='text-green-500' />
                ) : (
                  <AlertCircle size={24} className='text-amber-500' />
                )}
              </div>
              <div className='flex-1'>
                <h3 className='font-semibold'>
                  {areSynchronized ? 'Plans Synchronized' : 'Plans Not Synchronized'}
                </h3>
                <p className='text-sm text-muted-foreground'>
                  {areSynchronized
                    ? 'Your meal and training plans are working together'
                    : 'Sync your plans for optimal results'}
                </p>
              </div>
              {!areSynchronized && (
                <Button onClick={handleSyncPlans} disabled={syncing} size='sm'>
                  Sync Now
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content */}
      <AnimatePresence mode='wait'>
        {showBuilder ? (
          <motion.div
            key='builder'
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <UnifiedPlanBuilder onPlanGenerated={handlePlanGenerated} />
          </motion.div>
        ) : (
          <motion.div
            key='dashboard'
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className='grid w-full grid-cols-4'>
                <TabsTrigger value='overview'>Overview</TabsTrigger>
                <TabsTrigger value='feedback'>Weekly Feedback</TabsTrigger>
                <TabsTrigger value='progress'>Progress</TabsTrigger>
                <TabsTrigger value='schedule'>Schedule</TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value='overview' className='space-y-4'>
                {/* Quick Stats */}
                <div className='grid gap-4 md:grid-cols-4'>
                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm font-medium flex items-center gap-2'>
                        <Calendar size={16} className='text-blue-500' />
                        Current Week
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='text-2xl font-bold'>Week {currentWeek}</div>
                      <p className='text-xs text-muted-foreground'>
                        of {trainingProgram?.totalWeeks || 4}
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm font-medium flex items-center gap-2'>
                        <Activity size={16} className='text-green-500' />
                        Training Days
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='text-2xl font-bold'>{trainingProgram?.daysPerWeek || 0}x</div>
                      <p className='text-xs text-muted-foreground'>per week</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm font-medium flex items-center gap-2'>
                        <Apple size={16} className='text-amber-500' />
                        Daily Calories
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='text-2xl font-bold'>{mealPlan?.totalKcal || 0}</div>
                      <p className='text-xs text-muted-foreground'>kcal target</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-sm font-medium flex items-center gap-2'>
                        <Target size={16} className='text-purple-500' />
                        Goal
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='text-2xl font-bold'>
                        {user?.profile?.goal?.replace('_', ' ') || 'Healthy'}
                      </div>
                      <p className='text-xs text-muted-foreground'>current focus</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Training & Meal Overview */}
                <div className='grid gap-4 md:grid-cols-2'>
                  {/* Training Program */}
                  <Card>
                    <CardHeader>
                      <CardTitle className='flex items-center gap-2'>
                        <Activity size={18} className='text-blue-500' />
                        Training Program
                      </CardTitle>
                      <CardDescription>
                        {trainingProgram?.name || 'No active program'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className='space-y-3'>
                      {trainingProgram ? (
                        <>
                          <div className='flex items-center justify-between text-sm'>
                            <span className='text-muted-foreground'>Duration</span>
                            <Badge variant='outline'>{trainingProgram.totalWeeks} weeks</Badge>
                          </div>
                          <div className='flex items-center justify-between text-sm'>
                            <span className='text-muted-foreground'>Frequency</span>
                            <Badge variant='outline'>{trainingProgram.daysPerWeek}x per week</Badge>
                          </div>
                          <div className='flex items-center justify-between text-sm'>
                            <span className='text-muted-foreground'>Status</span>
                            <Badge className='bg-green-500'>Active</Badge>
                          </div>
                          {trainingProgram.sessions?.length > 0 && (
                            <div className='border-t pt-3'>
                              <p className='text-xs text-muted-foreground mb-2'>
                                Upcoming Sessions
                              </p>
                              <div className='space-y-1'>
                                {trainingProgram.sessions.slice(0, 3).map((session: any) => (
                                  <div
                                    key={session.id}
                                    className='flex items-center justify-between text-xs'
                                  >
                                    <span>{session.sessionType}</span>
                                    <span className='text-muted-foreground'>
                                      {new Date(session.scheduledDate).toLocaleDateString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className='text-center py-6 text-muted-foreground'>
                          <Activity size={32} className='mx-auto mb-2 opacity-50' />
                          <p className='text-sm'>No training program yet</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Meal Plan */}
                  <Card>
                    <CardHeader>
                      <CardTitle className='flex items-center gap-2'>
                        <Apple size={18} className='text-amber-500' />
                        Meal Plan
                      </CardTitle>
                      <CardDescription>
                        Week {mealPlan?.weekNumber || 0} nutrition plan
                      </CardDescription>
                    </CardHeader>
                    <CardContent className='space-y-3'>
                      {mealPlan ? (
                        <>
                          <div className='flex items-center justify-between text-sm'>
                            <span className='text-muted-foreground'>Calories</span>
                            <Badge variant='outline'>{mealPlan.totalKcal} kcal</Badge>
                          </div>
                          <div className='flex items-center justify-between text-sm'>
                            <span className='text-muted-foreground'>Protein</span>
                            <Badge variant='outline'>{Math.round(mealPlan.proteinG)}g</Badge>
                          </div>
                          <div className='flex items-center justify-between text-sm'>
                            <span className='text-muted-foreground'>Carbs</span>
                            <Badge variant='outline'>{Math.round(mealPlan.carbsG)}g</Badge>
                          </div>
                          <div className='flex items-center justify-between text-sm'>
                            <span className='text-muted-foreground'>Fat</span>
                            <Badge variant='outline'>{Math.round(mealPlan.fatG)}g</Badge>
                          </div>
                          {mealPlan.notes?.includes('Carb cycling') && (
                            <div className='border-t pt-3'>
                              <Badge className='bg-amber-500'>
                                <Zap size={12} className='mr-1' />
                                Carb Cycling Active
                              </Badge>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className='text-center py-6 text-muted-foreground'>
                          <Apple size={32} className='mx-auto mb-2 opacity-50' />
                          <p className='text-sm'>No meal plan yet</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Synchronization Status */}
                {areSynchronized && (
                  <Card className='border-blue-500/50 bg-blue-500/5'>
                    <CardHeader>
                      <CardTitle className='flex items-center gap-2'>
                        <Zap size={18} className='text-blue-500' />
                        Synchronization Active
                      </CardTitle>
                      <CardDescription>
                        Your plans are working together for optimal results
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className='grid gap-3 md:grid-cols-3'>
                        <div className='rounded-lg bg-background/60 p-3 text-center'>
                          <div className='text-sm font-medium'>High Carb Days</div>
                          <div className='text-xs text-muted-foreground mt-1'>Training days</div>
                        </div>
                        <div className='rounded-lg bg-background/60 p-3 text-center'>
                          <div className='text-sm font-medium'>Low Carb Days</div>
                          <div className='text-xs text-muted-foreground mt-1'>Rest days</div>
                        </div>
                        <div className='rounded-lg bg-background/60 p-3 text-center'>
                          <div className='text-sm font-medium'>Adaptive</div>
                          <div className='text-xs text-muted-foreground mt-1'>
                            Weekly adjustments
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Feedback Tab */}
              <TabsContent value='feedback' className='space-y-4'>
                <IntegratedFeedbackForm
                  weekNumber={currentWeek}
                  onFeedbackSubmitted={() => {
                    setActiveTab('progress');
                  }}
                />
              </TabsContent>

              {/* Progress Tab */}
              <TabsContent value='progress' className='space-y-4'>
                <Card>
                  <CardHeader>
                    <CardTitle className='flex items-center gap-2'>
                      <BarChart3 size={18} />
                      Progress Tracking
                    </CardTitle>
                    <CardDescription>Your recent progress logs</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {progressLogs.length > 0 ? (
                      <div className='space-y-3'>
                        {progressLogs.map((log) => (
                          <div
                            key={log.id}
                            className='flex items-center justify-between rounded-lg border p-3'
                          >
                            <div>
                              <div className='font-medium'>
                                {new Date(log.loggedAt).toLocaleDateString()}
                              </div>
                              <div className='text-sm text-muted-foreground'>
                                Weight: {log.weightKg}kg
                                {log.bodyFatPct && ` • Body Fat: ${log.bodyFatPct}%`}
                              </div>
                            </div>
                            <div className='flex items-center gap-2'>
                              {log.energyLevel && (
                                <Badge variant='outline'>
                                  <Zap size={12} className='mr-1' />
                                  {log.energyLevel}/10
                                </Badge>
                              )}
                              {log.moodScore && (
                                <Badge variant='outline'>
                                  <Heart size={12} className='mr-1' />
                                  {log.moodScore}/10
                                </Badge>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className='text-center py-12 text-muted-foreground'>
                        <TrendingUp size={48} className='mx-auto mb-4 opacity-50' />
                        <p className='text-sm'>No progress logs yet</p>
                        <p className='text-xs mt-1'>
                          Submit weekly feedback to track your progress
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Schedule Tab */}
              <TabsContent value='schedule' className='space-y-4'>
                <Card>
                  <CardHeader>
                    <CardTitle className='flex items-center gap-2'>
                      <Calendar size={18} />
                      Weekly Schedule
                    </CardTitle>
                    <CardDescription>Your training and meal schedule</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-7 gap-2'>
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => {
                        const dayNum = i + 1;
                        const hasTraining = trainingProgram?.sessions?.some(
                          (s: any) => s.dayOfWeek === dayNum
                        );
                        return (
                          <div
                            key={day}
                            className={`rounded-lg border p-3 text-center ${
                              hasTraining ? 'bg-blue-500/10 border-blue-500/50' : ''
                            }`}
                          >
                            <div className='font-medium text-sm'>{day}</div>
                            <div className='text-xs text-muted-foreground mt-1'>
                              {hasTraining ? '💪 Training' : '😴 Rest'}
                            </div>
                            <div className='text-xs mt-1'>
                              {hasTraining ? '🍞 High Carb' : '🥗 Low Carb'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
