'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SetLogger } from './set-logger';
import { RestTimer } from './rest-timer';
import { MuscleMapPanel } from './muscle-map-panel';
import { aggregateSessionMuscles } from '@/lib/exercise-muscle-map';
import { useRouter } from 'next/navigation';
import { CustomIcons } from '@/components/custom-icons';
import { Icons } from '@/components/icons';
import { Brain, Flame, Info, CheckCircle2, ChevronRight, XCircle } from 'lucide-react';

export interface Exercise {
  exerciseName: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  sets: number;
  repsTarget: string;
  restSeconds: number;
  tempo: string;
  notes: string | null;
  lastSessionSets?: Array<{ setNumber: number; repsCompleted: number; weightKg: number | null }>;
}

export interface WorkoutSession {
  id: string;
  sessionType: string;
  durationMin: number;
  warmupNotes: string;
  cooldownNotes: string;
  exercises: Exercise[];
}

interface Props {
  session: WorkoutSession;
}

export default function TodayWorkoutScreen({ session }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<'warmup' | 'workout' | 'cooldown' | 'complete'>('warmup');
  const [currentExIdx, setCurrentExIdx] = useState(0);
  const [completedSets, setCompletedSets] = useState<Record<number, number>>({});
  const [showRestTimer, setShowRestTimer] = useState(false);
  const [restDuration, setRestDuration] = useState(90);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [rpe, setRpe] = useState(7);
  const [formQuality, setFormQuality] = useState(85);
  const [recoveryScore, setRecoveryScore] = useState(8);
  const [feedback, setFeedback] = useState('');
  const [adaptationResult, setAdaptationResult] = useState<any>(null);
  const timerRef = useRef<NodeJS.Timeout | undefined>(undefined);

  // Elapsed workout timer
  useEffect(() => {
    if (phase === 'workout') {
      timerRef.current = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [phase]);

  const currentEx = session.exercises[currentExIdx];
  const setsCompleted = completedSets[currentExIdx] ?? 0;
  const totalSetsCompleted = Object.values(completedSets).reduce((a, b) => a + b, 0);
  const totalSets = session.exercises.reduce((a, ex) => a + ex.sets, 0);

  const workedMuscles = aggregateSessionMuscles(
    session.exercises.slice(0, currentExIdx + 1).map((ex) => ex.exerciseName)
  );

  function formatTime(sec: number) {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function handleSetComplete(reps: number, weight: number | null, rpe: number | null) {
    const newCount = setsCompleted + 1;
    setCompletedSets((prev) => ({ ...prev, [currentExIdx]: newCount }));

    // Log set to API
    fetch('/api/training/log-set', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: session.id,
        exerciseName: currentEx.exerciseName,
        setNumber: newCount,
        repsCompleted: reps,
        weightKg: weight,
        durationSec: null,
        rpe
      })
    }).catch(console.error);

    // Show rest timer if not the last set of last exercise
    const isLastSet = newCount >= currentEx.sets;
    const isLastExercise = currentExIdx === session.exercises.length - 1;

    if (isLastSet && isLastExercise) {
      setPhase('cooldown');
    } else if (isLastSet) {
      setRestDuration(currentEx.restSeconds);
      setShowRestTimer(true);
      setCurrentExIdx((i) => i + 1);
    } else {
      setRestDuration(currentEx.restSeconds);
      setShowRestTimer(true);
    }
  }

  async function handleCompleteWorkout() {
    setSubmitting(true);
    try {
      await fetch('/api/training/complete-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: session.id,
          durationMinActual: Math.round(elapsedSec / 60),
          notes: feedback || null
        })
      });

      const adaptRes = await fetch('/api/training/adapt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: session.id,
          performanceMetrics: {
            rpe,
            completionRate: Math.round((totalSetsCompleted / Math.max(totalSets, 1)) * 100),
            formQuality,
            recoveryScore
          },
          feedback
        })
      });

      if (adaptRes.ok) {
        const data = await adaptRes.json();
        setAdaptationResult(data);
      }

      setPhase('complete');
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  }

  if (phase === 'complete') {
    return (
      <div className='fixed inset-0 z-50 bg-[#07070E] flex flex-col items-center justify-start gap-6 p-6 text-center overflow-y-auto w-full h-full pt-12 pb-24 text-white'>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200 }}
        >
          <CustomIcons.SuccessBurst size={100} animated />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className='space-y-1.5'
        >
          <h1 className='text-3xl font-black tracking-tight bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent uppercase'>
            Workout Smashed!
          </h1>
          <p className='text-muted-foreground text-sm font-bold tracking-wide uppercase'>
            ⏱️ {formatTime(elapsedSec)} · {totalSetsCompleted} Total Sets completed
          </p>
        </motion.div>

        {/* AI Adaptation Report */}
        {adaptationResult && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className='w-full max-w-lg text-left rounded-3xl border border-purple-500/30 bg-gradient-to-br from-purple-900/20 via-blue-900/10 to-transparent p-5 space-y-4 shadow-2xl relative overflow-hidden'
          >
            <div className='absolute -top-16 -left-16 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl pointer-events-none' />
            <div className='flex items-center gap-3 border-b border-purple-500/20 pb-3'>
              <Brain className='w-6 h-6 text-purple-400' />
              <div>
                <h3 className='text-sm font-black text-white uppercase tracking-tight'>
                  AI Bio-Adaptation Feedback
                </h3>
                <p className='text-[9px] text-purple-400 font-extrabold tracking-widest uppercase'>
                  Targeting Progressive Overload
                </p>
              </div>
            </div>

            {/* General Adjustments */}
            {adaptationResult.analysis?.adjustments?.length > 0 && (
              <div className='space-y-2'>
                <h4 className='text-[10px] font-black text-muted-foreground uppercase tracking-widest'>
                  Volume Splits Adjustments
                </h4>
                <div className='space-y-1.5'>
                  {adaptationResult.analysis.adjustments.map((adj: string, idx: number) => (
                    <div
                      key={idx}
                      className='flex gap-2.5 items-start text-xs bg-muted/20 border border-border/10 p-2.5 rounded-xl'
                    >
                      <span className='text-purple-400 mt-0.5 font-bold'>✦</span>
                      <span className='text-foreground font-semibold leading-relaxed'>{adj}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Exercise progression suggestions */}
            {adaptationResult.recommendations?.length > 0 && (
              <div className='space-y-2 pt-2 border-t border-purple-500/15'>
                <h4 className='text-[10px] font-black text-muted-foreground uppercase tracking-widest'>
                  Next Split Reps & Loads
                </h4>
                <div className='space-y-2'>
                  {adaptationResult.recommendations.map((rec: any, idx: number) => {
                    const diff = rec.recommendedWeight - rec.currentWeight;
                    const changeLabel =
                      diff > 0 ? `+${diff}kg` : diff < 0 ? `${diff}kg` : 'Maintain';
                    const changeColor =
                      diff > 0
                        ? 'text-emerald-400'
                        : diff < 0
                          ? 'text-rose-400'
                          : 'text-muted-foreground';

                    return (
                      <div
                        key={idx}
                        className='bg-muted/10 rounded-2xl p-3 border border-border/10 flex items-center justify-between gap-3 text-xs'
                      >
                        <div className='min-w-0'>
                          <p className='font-black truncate text-white'>
                            {rec.exerciseName || rec.exerciseId || 'Exercise'}
                          </p>
                          <p className='text-[9px] text-muted-foreground mt-0.5 font-semibold leading-relaxed'>
                            {rec.reason}
                          </p>
                        </div>
                        <div className='text-right shrink-0'>
                          <div className='font-black text-white tabular-nums'>
                            {rec.recommendedWeight}kg
                          </div>
                          <div className={`text-[10px] font-black tracking-tight ${changeColor}`}>
                            {changeLabel}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className='w-full max-w-lg space-y-4'
        >
          <MuscleMapPanel
            primaryMuscles={workedMuscles.primary}
            secondaryMuscles={workedMuscles.secondary}
          />
          <Button
            className='w-full h-13 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-black uppercase text-xs rounded-2xl transition-all shadow-lg hover:shadow-emerald-500/10'
            onClick={() => router.push('/dashboard/training')}
          >
            Back to Dashboard
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className='fixed inset-0 z-50 bg-[#07070E] flex flex-col w-full h-full min-h-screen overflow-y-auto pb-24 scrollbar-thin text-white'>
      {/* Immersive Header */}
      <div className='sticky top-0 z-10 border-b border-white/5 bg-[#0B0B14]/85 backdrop-blur-md px-6 py-4 flex items-center justify-between gap-4'>
        <div className='flex items-center gap-3'>
          <button
            onClick={() => {
              if (
                window.confirm('Abort current training split? Progress will not be registered.')
              ) {
                router.push('/dashboard/training');
              }
            }}
            className='p-2 bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-white rounded-xl transition-all'
          >
            <ChevronRight className='rotate-180' size={16} />
          </button>
          <div>
            <h1 className='font-black tracking-tight text-foreground text-sm uppercase'>
              {session.sessionType.replace('_', ' ')}
            </h1>
            <p className='text-muted-foreground text-[10px] uppercase font-bold tracking-wider mt-0.5'>
              {phase === 'warmup'
                ? '🔥 Warming Up'
                : phase === 'cooldown'
                  ? '🧘 Cooling Down'
                  : `⏱️ Timer: ${formatTime(elapsedSec)}`}
            </p>
          </div>
        </div>

        <div className='flex items-center gap-3'>
          <div className='text-right'>
            <div className='text-sm font-black tabular-nums'>
              {totalSetsCompleted}/{totalSets}
            </div>
            <div className='text-[8px] text-muted-foreground uppercase font-black tracking-wider'>
              sets logged
            </div>
          </div>
          {/* Glowing Circular Progress indicator */}
          <div className='relative w-10 h-10 flex items-center justify-center'>
            <svg className='absolute inset-0 -rotate-90' width='40' height='40' viewBox='0 0 40 40'>
              <circle
                cx='20'
                cy='20'
                r='16'
                fill='none'
                stroke='rgba(255,255,255,0.06)'
                strokeWidth='3.5'
              />
              <circle
                cx='20'
                cy='20'
                r='16'
                fill='none'
                stroke='url(#headerProgGrad)'
                strokeWidth='3.5'
                strokeLinecap='round'
                strokeDasharray={`${(totalSetsCompleted / Math.max(totalSets, 1)) * 100.5} 100.5`}
                strokeDashoffset='0'
              />
              <defs>
                <linearGradient id='headerProgGrad' x1='0%' y1='0%' x2='100%' y2='100%'>
                  <stop offset='0%' stopColor='#4F8EF7' />
                  <stop offset='100%' stopColor='#7B5EA7' />
                </linearGradient>
              </defs>
            </svg>
            <span className='text-[9px] font-black text-white'>
              {Math.round((totalSetsCompleted / Math.max(totalSets, 1)) * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* Visual top progress bar */}
      <div className='h-1.5 w-full bg-white/5 overflow-hidden'>
        <div
          className='h-full bg-gradient-to-r from-[#4F8EF7] via-indigo-500 to-[#7B5EA7] transition-all duration-300 shadow-[0_0_8px_#4F8EF7]'
          style={{ width: `${(totalSetsCompleted / Math.max(totalSets, 1)) * 100}%` }}
        />
      </div>

      {/* Main viewport area */}
      <div className='flex-1 p-6 max-w-xl mx-auto w-full space-y-6'>
        {/* Warmup Phase */}
        {phase === 'warmup' && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className='space-y-5'
          >
            <Card className='border border-orange-500/20 bg-gradient-to-b from-orange-500/10 to-transparent rounded-3xl overflow-hidden'>
              <CardContent className='p-6'>
                <div className='flex items-start gap-4'>
                  <div className='p-3 bg-orange-500/10 rounded-2xl text-orange-500 shrink-0'>
                    <Flame size={24} className='fill-orange-500' />
                  </div>
                  <div>
                    <h2 className='text-sm font-black uppercase text-orange-400 tracking-wider'>
                      Prep & Warm-Up Cues
                    </h2>
                    <p className='mt-2 text-xs font-semibold text-foreground/90 leading-relaxed'>
                      {session.warmupNotes}
                    </p>
                  </div>
                </div>
                <Button
                  className='mt-6 w-full h-12 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] hover:from-[#4F8EF7]/95 hover:to-[#7B5EA7]/95 text-white font-black uppercase text-xs rounded-2xl shadow-lg transition-all scale-[1.01] hover:scale-[1.02]'
                  onClick={() => setPhase('workout')}
                >
                  Start Workout splits →
                </Button>
              </CardContent>
            </Card>

            {/* Exercise preview */}
            <div className='space-y-2.5'>
              <h3 className='text-[10px] font-black text-muted-foreground uppercase tracking-widest'>
                Workout routine list
              </h3>
              <div className='space-y-2'>
                {session.exercises.map((ex, i) => (
                  <div
                    key={i}
                    className='flex items-center justify-between rounded-2xl border border-border/10 bg-[#0F0F1A] px-4 py-3.5 hover:border-border/20 transition-all'
                  >
                    <div>
                      <p className='text-xs font-black text-white'>{ex.exerciseName}</p>
                      <p className='text-[10px] text-muted-foreground mt-0.5 font-bold uppercase tracking-wider'>
                        {ex.primaryMuscles.join(', ')}
                      </p>
                    </div>
                    <Badge
                      variant='secondary'
                      className='bg-white/5 border border-white/10 text-white font-extrabold text-[9px] px-2 py-0.5 rounded-lg'
                    >
                      {ex.sets} Sets × {ex.repsTarget}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* WORKOUT PHASE - SHOWN BIGLY */}
        {phase === 'workout' && currentEx && (
          <AnimatePresence mode='wait'>
            <motion.div
              key={currentExIdx}
              initial={{ opacity: 0, x: 25 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -25 }}
              transition={{ duration: 0.2 }}
              className='space-y-5'
            >
              {/* Massive Immersive Exercise Card */}
              <div className='rounded-3xl border border-white/5 bg-gradient-to-b from-[#131326] via-[#0D0D19] to-transparent p-6 shadow-2xl relative overflow-hidden text-center'>
                <div className='absolute -top-24 -left-24 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none' />

                {/* Visual index progress */}
                <span className='text-[10px] font-black text-[#4F8EF7] tracking-widest uppercase bg-[#4F8EF7]/10 px-3 py-1 rounded-full border border-[#4F8EF7]/15'>
                  Exercise {currentExIdx + 1} of {session.exercises.length}
                </span>

                {/* MASSIVE EXERCISE NAME */}
                <h2 className='mt-5 text-4xl md:text-5xl font-black uppercase tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white via-foreground to-purple-400 leading-none'>
                  {currentEx.exerciseName}
                </h2>

                <p className='mt-2.5 text-[9px] font-extrabold tracking-widest text-[#4F8EF7] uppercase'>
                  Target muscles: {currentEx.primaryMuscles.join(' · ')}
                </p>

                {/* GIANT PROGRESSIVE SPLITS DIALS GRID */}
                <div className='mt-6 grid grid-cols-3 gap-3.5'>
                  <div className='rounded-2xl border border-white/5 bg-[#0F0F1E] p-4 text-center shadow-xs'>
                    <div className='text-2xl font-black tracking-tight text-white tabular-nums'>
                      {setsCompleted}/{currentEx.sets}
                    </div>
                    <div className='text-[9px] text-muted-foreground uppercase font-black tracking-wider mt-0.5'>
                      sets done
                    </div>
                  </div>
                  <div className='rounded-2xl border border-white/5 bg-[#0F0F1E] p-4 text-center shadow-xs'>
                    <div className='text-2xl font-black tracking-tight text-emerald-400 tabular-nums'>
                      {currentEx.repsTarget}
                    </div>
                    <div className='text-[9px] text-muted-foreground uppercase font-black tracking-wider mt-0.5'>
                      target reps
                    </div>
                  </div>
                  <div className='rounded-2xl border border-white/5 bg-[#0F0F1E] p-4 text-center shadow-xs'>
                    <div className='text-2xl font-black tracking-tight text-amber-500 tabular-nums'>
                      {currentEx.restSeconds}s
                    </div>
                    <div className='text-[9px] text-muted-foreground uppercase font-black tracking-wider mt-0.5'>
                      rest timer
                    </div>
                  </div>
                </div>

                {/* Tempo indicator block */}
                {currentEx.tempo && (
                  <div className='mt-3 bg-white/5 border border-white/5 rounded-xl px-4 py-2 flex justify-between items-center text-xs'>
                    <span className='text-[9px] text-muted-foreground uppercase font-black tracking-wider'>
                      Tempo execution split
                    </span>
                    <span className='font-mono font-black text-indigo-400'>{currentEx.tempo}</span>
                  </div>
                )}

                {/* Huge coaching cues notes display */}
                {currentEx.notes && (
                  <div className='mt-4 rounded-2xl bg-indigo-500/10 p-4 border border-indigo-500/15 text-left text-xs leading-relaxed text-indigo-300 flex items-start gap-3'>
                    <Info size={18} className='mt-0.5 shrink-0 text-[#4F8EF7]' />
                    <div>
                      <span className='font-extrabold uppercase text-[9px] tracking-wider block text-indigo-400 mb-0.5'>
                        Coach technical cue
                      </span>
                      {currentEx.notes}
                    </div>
                  </div>
                )}

                {/* Historical progression sets */}
                {currentEx.lastSessionSets && currentEx.lastSessionSets.length > 0 && (
                  <div className='mt-5 rounded-2xl bg-white/5 p-4 text-left border border-white/5'>
                    <p className='font-black text-muted-foreground uppercase tracking-widest text-[9px] mb-2 flex items-center gap-1.5'>
                      <Icons.clock className='w-3.5 h-3.5 text-[#4F8EF7]' /> Last Session Reference
                    </p>
                    <div className='flex flex-wrap gap-2'>
                      {currentEx.lastSessionSets.map((s, idx) => (
                        <span
                          key={idx}
                          className='bg-[#07070E] px-3 py-1.5 rounded-xl border border-border/10 font-bold text-xs tabular-nums text-foreground'
                        >
                          Set {s.setNumber}:{' '}
                          <span className='text-[#4F8EF7]'>{s.repsCompleted}</span> ×{' '}
                          {s.weightKg ? `${s.weightKg}kg` : 'BW'}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Set logger with spacious metrics */}
              <SetLogger
                exerciseName={currentEx.exerciseName}
                setNumber={setsCompleted + 1}
                totalSets={currentEx.sets}
                repsTarget={currentEx.repsTarget}
                onSetComplete={handleSetComplete}
              />

              {/* Muscle map */}
              <MuscleMapPanel
                primaryMuscles={workedMuscles.primary}
                secondaryMuscles={workedMuscles.secondary}
              />
            </motion.div>
          </AnimatePresence>
        )}

        {/* Cooldown & Recovery */}
        {phase === 'cooldown' && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className='space-y-5'
          >
            <Card className='border border-emerald-500/20 bg-gradient-to-b from-emerald-500/10 to-transparent rounded-3xl overflow-hidden'>
              <CardContent className='p-6 space-y-5 text-left'>
                <div className='flex items-start gap-3.5 border-b border-emerald-500/20 pb-4'>
                  <div className='p-2.5 bg-emerald-500/10 rounded-2xl text-emerald-500 shrink-0'>
                    <CheckCircle2 size={24} className='fill-emerald-500 text-[#07070E]' />
                  </div>
                  <div>
                    <h2 className='font-black text-white uppercase tracking-tight'>
                      Cool-Down & Recovery Splits
                    </h2>
                    <p className='mt-1 text-xs text-muted-foreground leading-relaxed'>
                      {session.cooldownNotes}
                    </p>
                  </div>
                </div>

                {/* AI Adaptation Questionnaire */}
                <div className='space-y-4'>
                  <h3 className='text-[10px] uppercase font-black tracking-widest text-[#4F8EF7] flex items-center gap-1.5'>
                    <Brain className='w-4.5 h-4.5' /> Real-Time AI Adaptation Cues
                  </h3>

                  {/* RPE Slider */}
                  <div className='space-y-1 bg-[#0F0F1A] border border-border/10 p-3.5 rounded-2xl'>
                    <div className='flex justify-between text-xs font-bold'>
                      <span>Session RPE (Difficulty)</span>
                      <span className='text-[#4F8EF7] font-black'>{rpe}/10</span>
                    </div>
                    <input
                      type='range'
                      min='1'
                      max='10'
                      value={rpe}
                      onChange={(e) => setRpe(parseInt(e.target.value))}
                      className='w-full accent-[#4F8EF7] mt-2'
                    />
                    <div className='flex justify-between text-[9px] text-muted-foreground font-bold tracking-tight uppercase mt-1'>
                      <span>Easy</span>
                      <span>Target (7-8)</span>
                      <span>Max Effort</span>
                    </div>
                  </div>

                  {/* Form Quality */}
                  <div className='space-y-1 bg-[#0F0F1A] border border-border/10 p-3.5 rounded-2xl'>
                    <div className='flex justify-between text-xs font-bold'>
                      <span>Form Execution Quality</span>
                      <span className='text-emerald-400 font-black'>{formQuality}%</span>
                    </div>
                    <input
                      type='range'
                      min='50'
                      max='100'
                      step='5'
                      value={formQuality}
                      onChange={(e) => setFormQuality(parseInt(e.target.value))}
                      className='w-full accent-emerald-500 mt-2'
                    />
                    <div className='flex justify-between text-[9px] text-muted-foreground font-bold tracking-tight uppercase mt-1'>
                      <span>Imperfect</span>
                      <span>Focus Required</span>
                      <span>Perfect Form</span>
                    </div>
                  </div>

                  {/* Recovery Score */}
                  <div className='space-y-1 bg-[#0F0F1A] border border-border/10 p-3.5 rounded-2xl'>
                    <div className='flex justify-between text-xs font-bold'>
                      <span>Current Recovery State</span>
                      <span className='text-purple-400 font-black'>{recoveryScore}/10</span>
                    </div>
                    <input
                      type='range'
                      min='1'
                      max='10'
                      value={recoveryScore}
                      onChange={(e) => setRecoveryScore(parseInt(e.target.value))}
                      className='w-full accent-purple-500 mt-2'
                    />
                    <div className='flex justify-between text-[9px] text-muted-foreground font-bold tracking-tight uppercase mt-1'>
                      <span>Fatigued</span>
                      <span>Moderate</span>
                      <span>Fully Rested</span>
                    </div>
                  </div>

                  {/* Text Feedback */}
                  <div className='space-y-1.5'>
                    <span className='text-xs font-black text-foreground uppercase tracking-wider'>
                      Feedback & Discomfort Notes
                    </span>
                    <textarea
                      placeholder='Any mild joint issues, plateaus, or custom deload requests?'
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      className='w-full text-xs rounded-2xl bg-[#0F0F1A] border border-border/10 p-3 h-20 resize-none focus:outline-none focus:border-[#4F8EF7] text-white font-semibold'
                    />
                  </div>
                </div>

                <Button
                  className='mt-4 w-full h-13 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-black uppercase text-xs rounded-2xl shadow-lg transition-all'
                  onClick={handleCompleteWorkout}
                  disabled={submitting}
                >
                  {submitting ? (
                    'Generating AI Adaptation Report...'
                  ) : (
                    <span className='flex items-center justify-center gap-2'>
                      Submit & Adapt Program <CustomIcons.SuccessBurst size={20} />
                    </span>
                  )}
                </Button>
              </CardContent>
            </Card>
            <MuscleMapPanel
              primaryMuscles={workedMuscles.primary}
              secondaryMuscles={workedMuscles.secondary}
            />
          </motion.div>
        )}
      </div>

      {/* Rest Timer overlay */}
      <AnimatePresence>
        {showRestTimer && (
          <RestTimer
            duration={restDuration}
            onComplete={() => setShowRestTimer(false)}
            onSkip={() => setShowRestTimer(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
