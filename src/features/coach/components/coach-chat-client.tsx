'use client';

import { useState, useRef, useEffect } from 'react';
import { useSession } from '@/hooks/use-session';
import { CustomIcons } from '@/components/custom-icons';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  Send,
  Bot,
  ShieldAlert,
  Sparkles,
  Calendar,
  Dumbbell,
  Play,
  X,
  Check,
  Flame,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Activity,
  Info,
  PlayCircle,
  Loader2,
  ArrowRight,
  Star
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';

interface ChatMessage {
  id: string;
  role: 'user' | 'coach';
  text: string;
  timestamp: string;
  coachId?: string;
  planData?: any; // generated plan data from the API
}

const COACHES = [
  {
    id: 'coach-sarah',
    name: 'Sarah Chen',
    Icon: CustomIcons.Coach,
    title: 'Meal Plan Coach',
    color: 'from-info via-indigo-500 to-primary'
  },
  {
    id: 'coach-james',
    name: 'James Wright',
    Icon: CustomIcons.Coach,
    title: 'Training Plan Coach',
    color: 'from-primary via-purple-500 to-pink-500'
  }
];

const QUICK_PROMPTS = [
  'How can I improve my energy levels?',
  'What should I eat post-workout?',
  'Help me stay consistent with my streak',
  'Can you review my progress this week?'
];

function TypingIndicator({ coachColor }: { coachColor: string }) {
  return (
    <div className='flex items-end gap-2'>
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br ${coachColor} text-sm text-white shrink-0`}
      >
        <Bot className='h-4 w-4 text-white' />
      </div>
      <div className='rounded-2xl rounded-bl-sm bg-muted/70 border border-border/30 px-4 py-2.5'>
        <div className='flex gap-1 items-center h-4'>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className='h-1.5 w-1.5 rounded-full bg-muted-foreground/75 animate-bounce'
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Compact Inline SVG Macro Ring
// ─────────────────────────────────────────────────────────
function MacroRingCompact({
  value,
  target,
  color,
  label
}: {
  value: number;
  target: number;
  color: string;
  label: string;
}) {
  const pct = target > 0 ? Math.min(1, value / target) : 0;
  const r = 16;
  const c = 2 * Math.PI * r;
  const dash = c * pct;
  return (
    <div className='flex flex-col items-center gap-1'>
      <div className='relative w-10 h-10 flex items-center justify-center'>
        <svg className='absolute inset-0 -rotate-90' width='40' height='40' viewBox='0 0 40 40'>
          <circle
            cx='20'
            cy='20'
            r={r}
            fill='none'
            stroke='currentColor'
            strokeWidth='3'
            className='text-muted/20'
          />
          <circle
            cx='20'
            cy='20'
            r={r}
            fill='none'
            stroke={color}
            strokeWidth='3'
            strokeDasharray={`${dash} ${c}`}
            strokeLinecap='round'
          />
        </svg>
        <span className='text-[9px] font-bold text-foreground'>{Math.round(value)}g</span>
      </div>
      <span className='text-[8px] text-muted-foreground uppercase font-bold tracking-tight'>
        {label}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// High-Fidelity Interactive Plan Visualizer
// ─────────────────────────────────────────────────────────
function InteractivePlanRenderer({ plan }: { plan: any }) {
  const isMeal = plan.planType === 'meal';
  const durationWeeks = parseInt(plan.durationWeeks || '1');
  const [activeWeek, setActiveWeek] = useState(1);
  const [activeDay, setActiveDay] = useState(1);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [ytVideoId, setYtVideoId] = useState<string | null>(null);

  const daysShort = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Map local activeDay (1-7) to day index in savedPlans
  const weekOffset = (activeWeek - 1) * 7;
  const targetDayNum = weekOffset + activeDay;

  // Find relevant meals or session for the current activeDay
  let dailyMeals: any[] = [];
  let dailyTrainingSession: any = null;

  if (isMeal) {
    // savedPlans[weekIdx].meals filtered by dayNumber
    const currentWeekPlan = plan.savedPlans?.[activeWeek - 1];
    if (currentWeekPlan?.meals) {
      dailyMeals = currentWeekPlan.meals.filter((m: any) => Number(m.dayNumber) === activeDay);
    }
  } else {
    // Look up session by weekNumber AND dayOfWeek
    if (Array.isArray(plan.savedProgram?.sessions)) {
      dailyTrainingSession = plan.savedProgram.sessions.find(
        (s: any) => Number(s.weekNumber) === activeWeek && Number(s.dayOfWeek) === activeDay
      );
    }
  }

  const handlePlayVideo = (name: string) => {
    const videoId = plan.youtubeMap?.[name];
    if (videoId) {
      setYtVideoId(videoId);
    } else {
      toast.info('Looking up instructional guide...');
      const searchQuery = isMeal ? `${name} recipe` : `${name} form technique`;
      fetch(`/api/${isMeal ? 'meals' : 'exercises'}/youtube?q=${encodeURIComponent(searchQuery)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.videoId) {
            setYtVideoId(data.videoId);
          } else {
            toast.error('Instructional video currently unavailable.');
          }
        })
        .catch(() => toast.error('Network error fetching video.'));
    }
  };

  return (
    <div className='w-full rounded-2xl border border-primary/20 bg-background/95 shadow-xl overflow-hidden mt-3 max-w-lg mx-auto'>
      {/* Visual Header */}
      <div className='p-4 bg-gradient-to-r from-primary/10 via-brand-600/5 to-transparent border-b border-border/40 flex items-center justify-between'>
        <div className='flex items-center gap-2'>
          <div
            className={`p-2 rounded-xl ${isMeal ? 'bg-emerald-500/10 text-emerald-500' : 'bg-primary/10 text-primary'}`}
          >
            {isMeal ? <Sparkles size={16} /> : <Dumbbell size={16} />}
          </div>
          <div>
            <h4 className='text-sm font-black tracking-tight text-foreground'>
              {isMeal
                ? '🥗 AI Meal Plan Loaded'
                : `🏋️ ${plan.programName || 'Training Plan Loaded'}`}
            </h4>
            <p className='text-[10px] text-muted-foreground font-bold uppercase tracking-wider mt-0.5'>
              Saved & Active · {durationWeeks} Week{durationWeeks > 1 ? 's' : ''} Program
            </p>
          </div>
        </div>
        <span className='text-[10px] bg-emerald-500/10 text-emerald-500 font-bold px-2 py-1 rounded-full border border-emerald-500/20'>
          Fully Synced
        </span>
      </div>

      {/* Week Selector Tab (Only if multi-week) */}
      {durationWeeks > 1 && (
        <div className='flex border-b border-border/30 bg-muted/20 px-2 py-1.5 gap-1 overflow-x-auto scrollbar-none'>
          {Array.from({ length: durationWeeks }).map((_, idx) => (
            <button
              key={idx}
              onClick={() => {
                setActiveWeek(idx + 1);
                setExpandedItem(null);
              }}
              className={`px-3.5 py-1 text-[11px] font-bold rounded-lg transition-all ${
                activeWeek === idx + 1
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'hover:bg-muted/70 text-muted-foreground'
              }`}
            >
              Week {idx + 1}
            </button>
          ))}
        </div>
      )}

      {/* Day Selector Strip */}
      <div className='grid grid-cols-7 gap-1 p-2.5 border-b border-border/30 bg-muted/10'>
        {daysShort.map((dayName, idx) => {
          const dayNum = idx + 1;
          const isSelected = activeDay === dayNum;
          return (
            <button
              key={dayName}
              onClick={() => {
                setActiveDay(dayNum);
                setExpandedItem(null);
              }}
              className={`py-1.5 text-center rounded-xl transition-all ${
                isSelected
                  ? 'bg-primary text-primary-foreground font-black scale-105 shadow-xs'
                  : 'hover:bg-muted/65 text-muted-foreground text-xs font-semibold'
              }`}
            >
              <span className='text-[10px] block uppercase tracking-wider'>{dayName}</span>
              <span className='text-[9px] font-bold opacity-80 mt-0.5 block'>D{dayNum}</span>
            </button>
          );
        })}
      </div>

      {/* Daily Content View */}
      <div className='p-4 space-y-4 max-h-[360px] overflow-y-auto scrollbar-thin'>
        {/* Dynamic Media Video Modal Overlay */}
        <AnimatePresence>
          {ytVideoId && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className='absolute inset-0 bg-black/95 z-50 flex flex-col justify-center items-center p-4 rounded-2xl'
            >
              <button
                onClick={() => setYtVideoId(null)}
                className='absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors'
              >
                <X size={18} />
              </button>
              <div className='w-full aspect-video rounded-xl overflow-hidden border border-white/10 shadow-2xl'>
                <iframe
                  className='w-full h-full'
                  src={`https://www.youtube.com/embed/${ytVideoId}?autoplay=1`}
                  title='YouTube video player'
                  frameBorder='0'
                  allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                  allowFullScreen
                />
              </div>
              <p className='text-xs text-white/70 font-semibold mt-4 flex items-center gap-1.5'>
                <Info size={12} className='text-primary' />
                Double tap back or click X to return to chat
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {isMeal ? (
          /* MEAL DAY LAYOUT */
          <>
            {/* Daily Macro Header */}
            <div className='flex justify-around items-center bg-muted/20 border border-border/30 rounded-2xl p-3'>
              <MacroRingCompact
                value={plan.savedPlans?.[activeWeek - 1]?.proteinG || 140}
                target={150}
                color='#3b82f6'
                label='Protein'
              />
              <MacroRingCompact
                value={plan.savedPlans?.[activeWeek - 1]?.carbsG || 180}
                target={200}
                color='#f59e0b'
                label='Carbs'
              />
              <MacroRingCompact
                value={plan.savedPlans?.[activeWeek - 1]?.fatG || 60}
                target={65}
                color='#ec4899'
                label='Fat'
              />
              <div className='text-center px-2'>
                <p className='text-sm font-black text-foreground tabular-nums'>
                  {plan.savedPlans?.[activeWeek - 1]?.totalKcal || 2000}
                </p>
                <span className='text-[8px] text-muted-foreground uppercase tracking-wider font-bold'>
                  Total Kcal
                </span>
              </div>
            </div>

            {/* Meal Cards */}
            <div className='space-y-2'>
              {dailyMeals.length > 0 ? (
                dailyMeals
                  .toSorted((a, b) => a.mealNumber - b.mealNumber)
                  .map((meal: any) => {
                    const isExpanded = expandedItem === meal.id;
                    return (
                      <div
                        key={meal.id}
                        className='border border-border/40 rounded-xl bg-muted/10 overflow-hidden transition-all duration-200'
                      >
                        <button
                          onClick={() => setExpandedItem(isExpanded ? null : meal.id)}
                          className='w-full text-left p-3 flex items-center justify-between gap-2 hover:bg-muted/25 transition-colors focus:outline-none'
                        >
                          <div className='min-w-0'>
                            <p className='text-[10px] text-primary font-bold uppercase tracking-wider'>
                              Meal {meal.mealNumber} · {meal.scheduledAt || '08:00'}
                            </p>
                            <h5 className='font-bold text-xs text-foreground truncate mt-0.5'>
                              {meal.mealName}
                            </h5>
                          </div>
                          <div className='flex items-center gap-2.5 shrink-0'>
                            <span className='text-xs font-black tabular-nums text-foreground'>
                              {meal.totalKcal} kcal
                            </span>
                            {isExpanded ? (
                              <ChevronUp size={14} className='text-muted-foreground' />
                            ) : (
                              <ChevronDown size={14} className='text-muted-foreground' />
                            )}
                          </div>
                        </button>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: 'auto' }}
                              exit={{ height: 0 }}
                              className='overflow-hidden bg-muted/5 border-t border-border/30'
                            >
                              <div className='p-3 space-y-2'>
                                <p className='text-[9px] uppercase font-black text-muted-foreground tracking-wider'>
                                  Ingredients
                                </p>
                                {meal.foods?.map((f: any, idx: number) => (
                                  <div
                                    key={idx}
                                    className='flex justify-between items-center text-[11px]'
                                  >
                                    <span className='text-foreground/80 font-medium'>
                                      {f.foodName}
                                    </span>
                                    <span className='text-muted-foreground tabular-nums'>
                                      {f.amountG}g · {f.calories}kcal
                                    </span>
                                  </div>
                                ))}

                                <div className='pt-2 border-t border-border/20 flex justify-end'>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handlePlayVideo(meal.mealName);
                                    }}
                                    className='flex items-center gap-1.5 px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-[10px] rounded-lg transition-colors shadow-2xs'
                                  >
                                    <PlayCircle size={11} className='stroke-[2.5]' />
                                    Watch Recipe Video
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })
              ) : (
                <div className='text-center py-6 border border-dashed border-border rounded-xl'>
                  <p className='text-xs text-muted-foreground font-medium'>
                    No meals planned for this day.
                  </p>
                </div>
              )}
            </div>
          </>
        ) : (
          /* TRAINING WORKOUT DAY LAYOUT */
          <>
            {dailyTrainingSession ? (
              <div className='space-y-4'>
                {/* Session Summary Card */}
                <div className='p-3 bg-muted/20 border border-border/30 rounded-xl flex items-center justify-between gap-3 text-xs'>
                  <div className='min-w-0'>
                    <span className='px-2 py-0.5 rounded-full bg-primary/15 text-primary text-[9px] font-bold'>
                      {dailyTrainingSession.sessionType}
                    </span>
                    <h5 className='font-black text-foreground mt-1.5'>
                      {dailyTrainingSession.durationMin} min Workout
                    </h5>
                  </div>
                  <div className='text-right'>
                    <p className='font-bold text-foreground flex items-center justify-end gap-1'>
                      <Flame size={12} className='text-orange-500' />
                      {dailyTrainingSession.estimatedKcalBurn} kcal
                    </p>
                    <span className='text-[9px] text-muted-foreground uppercase font-bold tracking-wider'>
                      Estimated Burn
                    </span>
                  </div>
                </div>

                {/* Warmup & Cooldown summary */}
                <div className='grid grid-cols-2 gap-2 text-[10px] text-muted-foreground'>
                  <div className='p-2 bg-muted/10 border border-border/20 rounded-lg'>
                    <span className='font-bold text-foreground'>🔥 Warmup</span>
                    <p className='mt-0.5 leading-relaxed'>{dailyTrainingSession.warmupNotes}</p>
                  </div>
                  <div className='p-2 bg-muted/10 border border-border/20 rounded-lg'>
                    <span className='font-bold text-foreground'>🧘 Cooldown</span>
                    <p className='mt-0.5 leading-relaxed'>{dailyTrainingSession.cooldownNotes}</p>
                  </div>
                </div>

                {/* Exercise Cards */}
                <div className='space-y-2'>
                  <p className='text-[9px] uppercase font-black text-muted-foreground tracking-wider'>
                    Exercise Routine
                  </p>
                  {dailyTrainingSession.exercises.map((ex: any) => {
                    const isExpanded = expandedItem === ex.id;
                    return (
                      <div
                        key={ex.id}
                        className='border border-border/40 rounded-xl bg-muted/10 overflow-hidden transition-all duration-200'
                      >
                        <button
                          onClick={() => setExpandedItem(isExpanded ? null : ex.id)}
                          className='w-full text-left p-3 flex items-center justify-between gap-2 hover:bg-muted/25 transition-colors focus:outline-none'
                        >
                          <div className='min-w-0'>
                            <h5 className='font-bold text-xs text-foreground truncate'>
                              {ex.exerciseName}
                            </h5>
                            <span className='text-[9px] text-muted-foreground font-semibold mt-0.5 block'>
                              {ex.sets} Sets × {ex.repsTarget} reps · Rest: {ex.restSeconds}s
                            </span>
                          </div>
                          {isExpanded ? (
                            <ChevronUp size={14} className='text-muted-foreground' />
                          ) : (
                            <ChevronDown size={14} className='text-muted-foreground' />
                          )}
                        </button>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: 'auto' }}
                              exit={{ height: 0 }}
                              className='overflow-hidden bg-muted/5 border-t border-border/30'
                            >
                              <div className='p-3 space-y-2'>
                                {ex.tempo && (
                                  <p className='text-[10px] text-foreground'>
                                    <span className='font-bold text-muted-foreground'>Tempo:</span>{' '}
                                    {ex.tempo}
                                  </p>
                                )}
                                {ex.notes && (
                                  <p className='text-[10px] text-foreground leading-relaxed'>
                                    <span className='font-bold text-muted-foreground font-medium'>
                                      Coach Cues:
                                    </span>{' '}
                                    {ex.notes}
                                  </p>
                                )}

                                <div className='pt-2 border-t border-border/20 flex justify-end'>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handlePlayVideo(ex.exerciseName);
                                    }}
                                    className='flex items-center gap-1.5 px-3 py-1 bg-primary hover:bg-primary/95 text-white font-bold text-[10px] rounded-lg transition-colors shadow-2xs'
                                  >
                                    <PlayCircle size={11} className='stroke-[2.5]' />
                                    Watch Exercise Form
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className='text-center py-10 border border-dashed border-border rounded-xl'>
                <Info size={24} className='text-muted-foreground mx-auto mb-2 opacity-50' />
                <p className='text-xs text-muted-foreground font-medium'>
                  Active recovery / Deload Rest Day.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────
// Glassmorphic Modal with Multi-Stage Progress Loader
// ─────────────────────────────────────────────────────────
function PlanGeneratorModal({
  isOpen,
  onClose,
  onGenerated
}: {
  isOpen: boolean;
  onClose: () => void;
  onGenerated: (plan: any) => void;
}) {
  const [planType, setPlanType] = useState<'meal' | 'training'>('meal');
  const [durationWeeks, setDurationWeeks] = useState(1);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);

  const stages = [
    'Analyzing Physical Profile & Onboarding Preferences...',
    'Querying Database Recipes & Verified Exercise Catalogs...',
    'Synthesizing customized day-by-day routines with Gemini 3.5...',
    'Retrieving instructional YouTube video tutorials for every item...',
    'Committing custom program details securely to database...'
  ];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      setStage(0);
      interval = setInterval(() => {
        setStage((prev) => {
          if (prev < stages.length - 1) return prev + 1;
          return prev;
        });
      }, 5500); // cycle stages roughly mirroring long-running AI response times
    }
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const handleGenerate = async () => {
    setLoading(true);
    setStage(0);
    try {
      const res = await fetch('/api/coach/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planType,
          durationWeeks: Number(durationWeeks) // ensure number type
        })
      });

      let errorMsg = `Server error (${res.status})`;
      if (!res.ok) {
        try {
          const errData = await res.json();
          errorMsg = errData.error || errorMsg;
        } catch {
          errorMsg = await res.text().catch(() => errorMsg);
        }
        throw new Error(errorMsg);
      }

      const data = await res.json();
      toast.success('🎉 AI Fitness Plan generated and saved!');
      onGenerated(data);
      onClose();
    } catch (err: any) {
      console.error('[PlanGenerator]', err);
      toast.error(err.message || 'Plan generation failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4'>
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className='w-full max-w-md bg-card/95 border border-border/40 rounded-3xl shadow-2xl overflow-hidden p-6 relative'
      >
        {!loading ? (
          <>
            <button
              onClick={onClose}
              className='absolute top-4 right-4 p-2 bg-muted hover:bg-muted/80 rounded-full transition-colors'
            >
              <X size={16} className='text-foreground' />
            </button>

            <div className='flex items-center gap-2 mb-4'>
              <Sparkles className='text-primary h-5 w-5' />
              <h3 className='text-base font-black text-foreground'>
                ⚡ Super AI Program Generator
              </h3>
            </div>

            <p className='text-xs text-muted-foreground mb-6'>
              Launch our elite Gemini engine to design a personalized plan, fully persistence-saved
              and mapped with YouTube guide videos.
            </p>

            <div className='space-y-4'>
              {/* Type Select */}
              <div>
                <label className='text-[10px] uppercase font-bold text-muted-foreground tracking-wider'>
                  Select Program Type
                </label>
                <div className='grid grid-cols-2 gap-2 mt-1.5'>
                  <button
                    onClick={() => setPlanType('meal')}
                    className={`py-3 rounded-2xl border font-bold text-xs flex flex-col items-center gap-1.5 transition-all ${
                      planType === 'meal'
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border/40 hover:bg-muted/40 text-foreground'
                    }`}
                  >
                    <span>🥗</span>
                    <span>Meal Plan</span>
                  </button>
                  <button
                    onClick={() => setPlanType('training')}
                    className={`py-3 rounded-2xl border font-bold text-xs flex flex-col items-center gap-1.5 transition-all ${
                      planType === 'training'
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border/40 hover:bg-muted/40 text-foreground'
                    }`}
                  >
                    <span>🏋️</span>
                    <span>Training Program</span>
                  </button>
                </div>
              </div>

              {/* Duration Select */}
              <div>
                <label className='text-[10px] uppercase font-bold text-muted-foreground tracking-wider'>
                  Select Duration
                </label>
                <div className='grid grid-cols-4 gap-1.5 mt-1.5'>
                  {[
                    { val: 1, lbl: '7 Days' },
                    { val: 2, lbl: '2 Weeks' },
                    { val: 3, lbl: '3 Weeks' },
                    { val: 4, lbl: '1 Month' }
                  ].map((d) => (
                    <button
                      key={d.val}
                      onClick={() => setDurationWeeks(d.val)}
                      className={`py-2 rounded-xl border font-bold text-[10px] transition-all ${
                        durationWeeks === d.val
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border/30 hover:bg-muted/40 text-foreground'
                      }`}
                    >
                      {d.lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Launch Button */}
              <button
                onClick={handleGenerate}
                className='w-full mt-6 py-3.5 bg-primary hover:bg-primary/95 text-primary-foreground font-black rounded-2xl transition-all shadow-md flex items-center justify-center gap-2 text-xs'
              >
                <Sparkles size={14} />
                Launch AI Engine
              </button>
            </div>
          </>
        ) : (
          /* STAGED PROGRESS LOADER */
          <div className='py-8 flex flex-col items-center text-center justify-center'>
            <Loader2 className='h-10 w-10 text-primary animate-spin mb-4' />
            <h4 className='text-sm font-black text-foreground mb-1'>
              Synthesizing Customized Plan...
            </h4>
            <p className='text-xs text-muted-foreground max-w-xs mx-auto mb-6'>
              Takes ~15-20 seconds. Sourcing instructional guides and establishing persistence.
            </p>

            {/* Stages visualization list */}
            <div className='w-full text-left space-y-3.5 mt-4 max-w-xs'>
              {stages.map((txt, idx) => {
                const isActive = stage === idx;
                const isCompleted = stage > idx;
                return (
                  <div key={idx} className='flex items-start gap-2.5 text-[11px] leading-relaxed'>
                    <div className='shrink-0 mt-0.5'>
                      {isCompleted ? (
                        <div className='h-4.5 w-4.5 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/35'>
                          <Check size={9} className='stroke-[3]' />
                        </div>
                      ) : isActive ? (
                        <Loader2 className='h-4.5 w-4.5 text-primary animate-spin' />
                      ) : (
                        <div className='h-4.5 w-4.5 rounded-full bg-muted border border-border/30 flex items-center justify-center text-[8px] font-bold text-muted-foreground'>
                          {idx + 1}
                        </div>
                      )}
                    </div>
                    <span
                      className={`font-semibold ${isActive ? 'text-primary' : isCompleted ? 'text-emerald-500/90' : 'text-muted-foreground/70'}`}
                    >
                      {txt}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export function CoachChatClient({
  assignedCoachId,
  hasActiveProgram = true
}: {
  assignedCoachId: string;
  hasActiveProgram?: boolean;
}) {
  const { data: session } = useSession();
  const router = useRouter();
  const [selectedCoach, setSelectedCoach] = useState(assignedCoachId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');

  // Rating states
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [coachRating, setCoachRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [coachComment, setCoachComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  async function handleSubmitCoachRating(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingRating(true);
    try {
      const actualCoachId = selectedCoach.replace('human-', '');
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: coachRating,
          comment: coachComment.trim() || undefined,
          coachId: actualCoachId
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit rating');

      toast.success('🎉 Coach rated successfully!');
      setRateModalOpen(false);
      setCoachComment('');

      // Refresh list
      const listRes = await fetch('/api/coach/list');
      const listData = await listRes.json();
      if (listData.coaches) {
        setHumanCoaches(listData.coaches);
        const assigned = listData.coaches.find((c: any) => c.id === assignedCoachId);
        if (assigned) {
          setAssignedHumanCoach(assigned);
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Error rating coach');
    } finally {
      setSubmittingRating(false);
    }
  }
  const [loading, setLoading] = useState(false);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const [humanCoaches, setHumanCoaches] = useState<any[]>([]);
  const [assignedHumanCoach, setAssignedHumanCoach] = useState<any | null>(null);

  // Load human coaches and assignment status
  useEffect(() => {
    fetch('/api/coach/list')
      .then((res) => res.json())
      .then((data) => {
        if (data.coaches) {
          setHumanCoaches(data.coaches);
          const assigned = data.coaches.find((c: any) => c.id === assignedCoachId);
          if (assigned) {
            setAssignedHumanCoach(assigned);
            if (selectedCoach === assignedCoachId) {
              setSelectedCoach(`human-${assigned.id}`);
            }
          }
        }
      })
      .catch((err) => console.error('Error fetching coaches:', err));
  }, [assignedCoachId, selectedCoach]);

  const isHumanChatSelected =
    selectedCoach.startsWith('human-') && selectedCoach !== 'human-direct';

  const coach = isHumanChatSelected
    ? {
        id: selectedCoach,
        name: assignedHumanCoach ? assignedHumanCoach.name : 'Direct Coach',
        Icon: CustomIcons.Coach,
        title: 'Personal Trainer & Coach',
        color: 'from-emerald-500 via-teal-500 to-indigo-500'
      }
    : selectedCoach === 'human-direct'
      ? {
          id: 'human-direct',
          name: 'Direct Coach',
          Icon: CustomIcons.Coach,
          title: 'Personal Trainer & Coach',
          color: 'from-emerald-500 via-teal-500 to-indigo-500'
        }
      : (COACHES.find((c) => c.id === selectedCoach) ?? COACHES[0]);

  // AI coach greeting loader
  useEffect(() => {
    const isHuman = selectedCoach !== 'coach-sarah' && selectedCoach !== 'coach-james';
    if (isHuman) return;

    let greetingText = `Hi ${session?.user?.name?.split(' ')[0] ?? 'there'}! 👋 I'm ${coach.name}, your ${coach.title.toLowerCase()}. What can I help you with today?`;

    if (!hasActiveProgram) {
      if (selectedCoach === 'coach-james') {
        greetingText = `Hey ${session?.user?.name?.split(' ')[0] ?? 'there'}! 👋 I notice you don't have an active training program yet. As your training coach, I highly recommend generating a customized program so we can start smashing your goals! Shall we generate one now?`;
      } else {
        greetingText = `Hi ${session?.user?.name?.split(' ')[0] ?? 'there'}! 👋 I'm ${coach.name}. I see you don't have an active training program set up yet. While I handle nutrition, having a solid training plan is key to maximizing your progress! You can get one set up under the Training tab. What nutrition goals are we working on today?`;
      }
    }

    const greeting: ChatMessage = {
      id: 'greeting',
      role: 'coach',
      coachId: selectedCoach,
      text: greetingText,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
    setMessages([greeting]);
  }, [selectedCoach, hasActiveProgram, coach.name, coach.title, session?.user?.name]);

  // Fetch human direct messages & poll
  useEffect(() => {
    if (!isHumanChatSelected) return;

    const fetchMessages = async () => {
      try {
        const res = await fetch(`/api/coach/chat/messages?clientId=${selectedCoach}`);
        const data = await res.json();
        if (data.messages) {
          const formatted = data.messages.map((m: any) => ({
            id: m.id,
            role: m.senderId === session?.user?.id ? 'user' : 'coach',
            text: m.text,
            timestamp: new Date(m.createdAt).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit'
            })
          }));
          setMessages(formatted);
        }
      } catch (err) {
        console.error('Error fetching direct messages:', err);
      }
    };

    fetchMessages();
    const interval = setInterval(fetchMessages, 4000);
    return () => clearInterval(interval);
  }, [selectedCoach, isHumanChatSelected, session?.user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function handleSend(text?: string) {
    const msg = text ?? input.trim();
    if (!msg || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: msg,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      if (isHumanChatSelected) {
        const actualCoachId = selectedCoach.replace('human-', '');
        const res = await fetch('/api/coach/chat/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ receiverId: actualCoachId, text: msg })
        });
        if (!res.ok) throw new Error('Send failed');
      } else {
        const res = await fetch('/api/coach/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: msg, coachId: selectedCoach })
        });
        const data = await res.json();

        const coachMsg: ChatMessage = {
          id: `c-${Date.now()}`,
          role: 'coach',
          coachId: selectedCoach,
          text: data.reply ?? "I'm having trouble right now. Please try again!",
          timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        };
        setMessages((prev) => [...prev, coachMsg]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'coach',
          text: "Sorry, I couldn't connect. Please try again.",
          timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  async function handleAssignCoach(coachId: string) {
    setLoading(true);
    try {
      const res = await fetch('/api/coach/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coachId })
      });
      const data = await res.json();
      if (data.success) {
        const assigned = humanCoaches.find((c) => c.id === coachId);
        setAssignedHumanCoach(assigned);
        setSelectedCoach(`human-${coachId}`);
        toast.success(`🎉 Subscribed to Coach ${assigned.name}!`);
      } else {
        toast.error('Failed to subscribe.');
      }
    } catch {
      toast.error('Failed to assign coach.');
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const handlePlanGenerated = (plan: any) => {
    const summaryText =
      plan.planType === 'meal'
        ? `🥗 Excellent news! I've loaded and saved your custom ${plan.durationWeeks}-week Meal Plan. It covers Traditional Ethiopian dishes, Carb Cycling targets, and macro counts optimized just for your goals. Check it out and click the YouTube links below to watch video recipe tutorials!`
        : `🏋️ Done! I've programmed and saved your progressive overload ${plan.durationWeeks}-week Training Plan ("${plan.programName}"). I structured custom splits targeting your experience level. Expand each day below to watch form technique videos!`;

    const systemMsg: ChatMessage = {
      id: `p-${Date.now()}`,
      role: 'coach',
      coachId: selectedCoach,
      text: summaryText,
      planData: plan,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
    setMessages((prev) => [...prev, systemMsg]);
  };

  const tabCoaches = [
    ...COACHES,
    {
      id: assignedHumanCoach ? `human-${assignedHumanCoach.id}` : 'human-direct',
      name: assignedHumanCoach ? `Coach ${assignedHumanCoach.name.split(' ')[0]}` : 'Direct Coach',
      Icon: CustomIcons.Coach || Bot,
      color: 'from-emerald-500 via-teal-500 to-indigo-500'
    }
  ];

  return (
    <div className='flex h-[calc(100dvh-5.5rem)] flex-col gap-3 px-4 pb-4 md:px-6 w-full'>
      <div className='flex gap-2 items-center overflow-x-auto pb-1.5 pt-1.5 shrink-0 scrollbar-none justify-between'>
        <div className='flex gap-2'>
          {tabCoaches.map((c, index) => (
            <button
              key={`${c.id}-${c.name}-${index}`}
              onClick={() => setSelectedCoach(c.id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap ${
                selectedCoach === c.id
                  ? 'bg-primary text-primary-foreground shadow-xs shadow-primary/20 scale-[1.02]'
                  : 'bg-muted hover:bg-muted/80 text-foreground'
              }`}
            >
              <span>
                <c.Icon size={14} />
              </span>
              <span>{c.name}</span>
            </button>
          ))}
        </div>

        <button
          onClick={() => setIsGeneratorOpen(true)}
          className='flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-black shadow-md shadow-orange-500/10 transition-all duration-200 shrink-0 scale-[1.02] active:scale-[0.98]'
        >
          <Sparkles size={13} className='fill-black stroke-black' />
          <span>⚡ AI Plan Generator</span>
        </button>
      </div>

      <div className='flex flex-1 flex-col overflow-hidden p-0 min-h-0 border border-border/40 bg-card/60 backdrop-blur-sm rounded-2xl shadow-xs w-full relative'>
        <div
          className={`flex items-center gap-3 border-b border-border/10 bg-gradient-to-r ${coach.color} bg-opacity-5 dark:bg-opacity-10 px-4 py-3 shrink-0`}
        >
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${coach.color} text-xl text-white shadow-xs`}
          >
            <coach.Icon size={20} className='text-white' />
          </div>
          <div className='flex-1 min-w-0'>
            <p className='font-bold text-sm text-foreground'>{coach.name}</p>
            <div className='flex items-center gap-1.5'>
              <span className='h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500' />
              <p className='text-[10px] font-semibold text-muted-foreground/80'>
                {coach.title || 'Personal Trainer & Coach'} · Online
              </p>
            </div>
          </div>
          {isHumanChatSelected && (
            <Button
              size='sm'
              variant='outline'
              onClick={() => {
                const actualCoachId = selectedCoach.replace('human-', '');
                const current = humanCoaches.find((hc) => hc.id === actualCoachId);
                setCoachRating(current?.averageRating ? Math.round(current.averageRating) : 5);
                setRateModalOpen(true);
              }}
              className='text-xs h-8 rounded-xl border-border gap-1 bg-background/50 hover:bg-background/80 ml-auto flex items-center'
            >
              <Star className='h-3 w-3 fill-amber-500 text-amber-500 shrink-0' />
              <span>Rate Coach</span>
            </Button>
          )}
        </div>

        {!hasActiveProgram && !isHumanChatSelected && selectedCoach !== 'human-direct' && (
          <div className='bg-amber-500/10 border-b border-amber-500/20 px-4 py-3 shrink-0 flex items-center justify-between gap-3 text-xs'>
            <div className='flex items-center gap-2'>
              <Bot className='h-4 w-4 text-amber-500 shrink-0' />
              <div>
                <p className='font-bold text-foreground'>No Active Training Program</p>
                <p className='text-muted-foreground mt-0.5'>
                  Let&apos;s harness our AI engine to generate your personalized plan.
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsGeneratorOpen(true)}
              className='px-3 py-1.5 bg-amber-500 hover:bg-amber-500/90 text-black font-black rounded-lg transition-colors text-[10px] tracking-tight shrink-0 shadow-xs'
            >
              Generate Now
            </button>
          </div>
        )}

        {selectedCoach === 'human-direct' ? (
          <div className='flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center text-center gap-6'>
            <div className='max-w-md space-y-2'>
              <h3 className='text-lg font-bold'>Subscribe to a Certified Coach</h3>
              <p className='text-xs text-muted-foreground'>
                Get personalized monthly coaching from one of our professional trainers. They will
                design workout programs, review check-ins, and chat directly with you.
              </p>
            </div>
            <div className='grid gap-4 sm:grid-cols-2 max-w-2xl w-full'>
              {humanCoaches.map((c) => (
                <div
                  key={c.id}
                  className='p-4 rounded-2xl border border-border bg-card/45 flex flex-col justify-between gap-4 text-left'
                >
                  <div className='flex items-center gap-3'>
                    <Avatar className='h-10 w-10'>
                      <AvatarImage src={c.image} />
                      <AvatarFallback className='bg-primary/20 text-primary font-bold'>
                        {c.name?.charAt(0)?.toUpperCase() ?? 'C'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className='font-bold text-sm'>{c.name}</h4>
                      <p className='text-[10px] text-muted-foreground'>{c.email}</p>
                      <div className='flex items-center gap-1 mt-1 text-amber-500 text-[10px] font-bold'>
                        <Star className='h-3 w-3 fill-amber-500 text-amber-500 shrink-0' />
                        <span>
                          {c.averageRating ?? '5.0'} ({c.totalReviews ?? 0})
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className='pt-2 border-t border-border/40 flex items-center justify-between'>
                    <span className='text-xs font-bold text-emerald-500'>
                      {c.monthlyPrice ? c.monthlyPrice.toLocaleString() : '1,500'} ETB / month
                    </span>
                    <Button
                      size='sm'
                      onClick={() => handleAssignCoach(c.id)}
                      disabled={loading}
                      className='text-xs h-8'
                    >
                      Hire Trainer
                    </Button>
                  </div>
                </div>
              ))}
              {humanCoaches.length === 0 && (
                <p className='col-span-2 text-xs text-muted-foreground py-10'>
                  No coaches currently available. Check back soon!
                </p>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className='flex-1 overflow-y-auto p-4 space-y-4 min-h-0 scrollbar-thin'>
              <AnimatePresence initial={false}>
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex items-end gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                  >
                    {msg.role === 'coach' && (
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br ${coach.color} text-sm text-white shrink-0`}
                      >
                        <coach.Icon size={16} className='text-white' />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] space-y-1 ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col w-full`}
                    >
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                          msg.role === 'user'
                            ? 'rounded-br-sm bg-primary text-primary-foreground shadow-2xs font-medium'
                            : 'rounded-bl-sm bg-muted/80 border border-border/20 text-foreground'
                        }`}
                      >
                        {msg.text}
                      </div>

                      {msg.planData && <InteractivePlanRenderer plan={msg.planData} />}

                      <p className='text-[9px] font-semibold text-muted-foreground/70 px-1 tabular-nums'>
                        {msg.timestamp}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {loading && <TypingIndicator coachColor={coach.color} />}
              <div ref={bottomRef} />
            </div>

            {messages.length <= 1 && !isHumanChatSelected && (
              <div className='flex gap-2 flex-wrap px-4 pb-3.5 shrink-0'>
                <button
                  onClick={() => setIsGeneratorOpen(true)}
                  className='rounded-full border border-orange-500/40 bg-orange-500/5 hover:bg-orange-500/10 text-orange-500 px-3.5 py-1.5 text-[11px] font-black tracking-tight transition-colors duration-200 flex items-center gap-1 shadow-2xs'
                >
                  <Sparkles size={11} className='fill-orange-500 stroke-orange-500' />
                  <span>⚡ Generate Personalized Plan</span>
                </button>

                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => handleSend(prompt)}
                    className='rounded-full border border-border/60 bg-background/50 hover:bg-muted/80 text-foreground px-3.5 py-1.5 text-[11px] font-semibold tracking-tight transition-colors duration-200'
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            <div className='border-t border-border/10 p-3 shrink-0 bg-background/40'>
              <div className='flex items-end gap-2 rounded-xl border border-border/50 bg-background px-3 py-2 focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary/50 transition-all duration-200'>
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`Message ${coach.name.split(' ')[0]}...`}
                  className='flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground/60 max-h-32 text-foreground'
                  style={{ height: 'auto' }}
                  onInput={(e) => {
                    const t = e.target as HTMLTextAreaElement;
                    t.style.height = 'auto';
                    t.style.height = `${t.scrollHeight}px`;
                  }}
                />
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSend()}
                  disabled={!input.trim() || loading}
                  className='flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground disabled:opacity-40 transition-all duration-200 shrink-0 shadow-2xs hover:bg-primary/95'
                >
                  <Send size={13} className='text-primary-foreground' />
                </motion.button>
              </div>
              {!isHumanChatSelected && (
                <div className='mt-2 flex items-center justify-center gap-1 text-[10px] text-muted-foreground/80 font-medium'>
                  <ShieldAlert size={11} className='text-muted-foreground/70' />
                  <span>AI coaches are not a substitute for medical advice</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <PlanGeneratorModal
        isOpen={isGeneratorOpen}
        onClose={() => setIsGeneratorOpen(false)}
        onGenerated={handlePlanGenerated}
      />

      <Dialog open={rateModalOpen} onOpenChange={setRateModalOpen}>
        <DialogContent className='max-w-md bg-card border border-border text-foreground'>
          <DialogHeader>
            <DialogTitle className='text-lg font-bold text-primary flex items-center gap-1.5'>
              <Star className='h-5 w-5 fill-amber-500 text-amber-500 shrink-0' />
              Rate Coach {coach.name}
            </DialogTitle>
            <DialogDescription className='text-xs text-muted-foreground mt-1'>
              Provide feedback and rate your personal trainer. Your rating helps maintain service
              quality.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitCoachRating} className='space-y-4 pt-3'>
            <div className='space-y-2'>
              <Label className='text-xs font-semibold'>Your Rating</Label>
              <div className='flex items-center gap-1.5'>
                {Array.from({ length: 5 }).map((_, i) => {
                  const starValue = i + 1;
                  const active =
                    hoverRating !== null ? starValue <= hoverRating : starValue <= coachRating;
                  return (
                    <button
                      key={i}
                      type='button'
                      onClick={() => setCoachRating(starValue)}
                      onMouseEnter={() => setHoverRating(starValue)}
                      onMouseLeave={() => setHoverRating(null)}
                      className='text-amber-500 transition-transform hover:scale-110 focus:outline-hidden cursor-pointer'
                    >
                      {active ? (
                        <Star className='h-7 w-7 fill-amber-500 text-amber-500' />
                      ) : (
                        <Star className='h-7 w-7 text-muted-foreground/30' />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='coach-comment' className='text-xs font-semibold'>
                Comments
              </Label>
              <Textarea
                id='coach-comment'
                rows={3}
                value={coachComment}
                onChange={(e) => setCoachComment(e.target.value)}
                placeholder='Share your experience working with this coach...'
                className='bg-background border-border text-xs rounded-xl'
              />
            </div>

            <DialogFooter className='pt-2'>
              <Button
                type='button'
                variant='ghost'
                onClick={() => setRateModalOpen(false)}
                className='text-xs rounded-xl h-8'
              >
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={submittingRating}
                className='bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs h-8 px-4'
              >
                {submittingRating ? 'Saving...' : 'Save Review'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
