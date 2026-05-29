'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import {
  Calendar,
  Target,
  TrendingUp,
  Flame,
  Info,
  ChevronRight,
  Check,
  X,
  Play,
  Loader2,
  Dumbbell,
  XCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { CustomIcons } from '@/components/custom-icons';
import { toast } from 'sonner';
import TodayWorkoutScreen from './today-workout-screen';

interface Program {
  id: string;
  name: string;
  goal: string;
  totalWeeks: number;
  daysPerWeek: number;
  startDate: string | null;
}

interface Session {
  id: string;
  weekNumber: number;
  dayOfWeek: number;
  sessionType: string;
  durationMin: number;
  estimatedKcalBurn?: number | null;
  warmupNotes?: string | null;
  cooldownNotes?: string | null;
  status: string;
  scheduledDate: string;
  exercises: { exerciseName: string; primaryMuscles: string[]; sets: number; repsTarget: string }[];
}

interface WeekCompletion {
  week: number;
  total: number;
  done: number;
}

interface Props {
  program: Program;
  sessions: Session[];
  muscleVolumeMap: Record<string, number>;
  weekCompletion: WeekCompletion[];
}

const DAY_NAMES_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_NAMES_LONG = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
];

const SESSION_TYPE_COLORS: Record<string, string> = {
  PUSH: 'bg-indigo-600 dark:bg-indigo-500 text-white',
  PULL: 'bg-purple-600 dark:bg-purple-500 text-white',
  LEGS: 'bg-emerald-600 dark:bg-emerald-500 text-white',
  UPPER: 'bg-cyan-600 dark:bg-cyan-500 text-white',
  LOWER: 'bg-teal-600 dark:bg-teal-500 text-white',
  FULL_BODY: 'bg-orange-600 dark:bg-orange-500 text-white',
  HIIT: 'bg-rose-600 dark:bg-rose-500 text-white',
  CARDIO: 'bg-pink-600 dark:bg-pink-500 text-white',
  REST: 'bg-muted'
};

const STATUS_STYLES: Record<string, string> = {
  COMPLETED:
    'border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-400/5 text-emerald-600 dark:text-emerald-400',
  IN_PROGRESS: 'border-primary/50 bg-primary/10 text-primary ring-2 ring-primary/20 animate-pulse',
  SCHEDULED: 'border-border/60 bg-card/60 text-foreground',
  SKIPPED: 'opacity-40 line-through bg-red-500/10 text-red-500'
};

const RADAR_MUSCLES = [
  'chest',
  'back',
  'shoulders',
  'quads',
  'hamstrings',
  'biceps',
  'triceps',
  'core'
];

// Helper to provide premium structural cues for common exercises
function getCoachingCues(name: string): string[] {
  const lower = name.toLowerCase();
  if (lower.includes('squat')) {
    return [
      'Setup: Feet shoulder-width apart, bar resting across your traps, elbows vertical.',
      'Execution: Inhale, engage your core, hinge hips backward, keeping chest tall.',
      'Safety Cue: Push knees outward on ascent, drive through midfoot. Avoid chest collapse.'
    ];
  }
  if (lower.includes('deadlift')) {
    return [
      'Setup: Barbell over midfoot, shoulders slightly forward of the bar, spine neutral.',
      'Execution: Push through the floor, pulling the bar close to shins, hinge at hips.',
      'Safety Cue: Maintain solid brace, lock out at hips. Never round your lumbar spine.'
    ];
  }
  if (lower.includes('press') || lower.includes('pushups')) {
    return [
      'Setup: Lie flat (or stand), grip bar outside shoulder-width, elbows tucked at 45°.',
      'Execution: Control the weight down to your mid-chest, drive up with powerful extension.',
      'Safety Cue: Retract scapulae, keep wrists stacked, maintain leg drive.'
    ];
  }
  if (lower.includes('row') || lower.includes('pull')) {
    return [
      'Setup: Grip bar/handles firmly, engage lats, keep spine straight and neutral.',
      'Execution: Pull weight towards lower rib cage, driving your elbows back.',
      'Safety Cue: Avoid shrugging, squeeze scapulae, resist rounding the upper spine.'
    ];
  }
  return [
    'Setup: Stabilize body posture, brace core, align joints for optimal mechanical tension.',
    'Execution: Move weight through complete range of motion, controlling eccentric phase.',
    'Safety Cue: Maintain controlled tempo (e.g. 2-0-2-0), avoid dynamic momentum.'
  ];
}

export function ProgramOverview({ program, sessions, muscleVolumeMap, weekCompletion }: Props) {
  const [activeWeek, setActiveWeek] = useState(1);
  const [activeDay, setActiveDay] = useState(1);

  // Exercise detail overlay states
  const [selectedEx, setSelectedEx] = useState<{
    exerciseName: string;
    primaryMuscles: string[];
    sets: number;
    repsTarget: string;
  } | null>(null);
  const [ytVideoId, setYtVideoId] = useState<string | null>(null);
  const [loadingVideo, setLoadingVideo] = useState(false);

  // Build radar data
  const radarData = RADAR_MUSCLES.map((m) => ({
    muscle: m.charAt(0).toUpperCase() + m.slice(1),
    sets: Object.entries(muscleVolumeMap)
      .filter(([key]) => key.toLowerCase().includes(m))
      .reduce((s, [, v]) => s + v, 0)
  }));

  // Build strength progression series
  const strengthSeries = weekCompletion.map((wk) => ({
    week: `Wk ${wk.week}`,
    progress: wk.total > 0 ? Math.round((wk.done / wk.total) * 100) : 0,
    sessions: wk.done
  }));

  // Group sessions by week
  const sessionsByWeek: Record<number, Session[]> = {};
  for (const s of sessions) {
    if (!sessionsByWeek[s.weekNumber]) sessionsByWeek[s.weekNumber] = [];
    sessionsByWeek[s.weekNumber].push(s);
  }

  // Find workout for active day
  const weekSessions = sessionsByWeek[activeWeek] || [];
  const activeSession = weekSessions.find((ws) => ws.dayOfWeek === activeDay);

  // Auto-loaded Technique Video States
  const [videoMap, setVideoMap] = useState<Record<string, string>>({});
  const [loadingVideos, setLoadingVideos] = useState(false);

  // Active Live Workout State
  const [activeWorkoutSession, setActiveWorkoutSession] = useState<any>(null);

  useEffect(() => {
    if (!activeSession || !activeSession.exercises || activeSession.exercises.length === 0) {
      return;
    }

    const exercisesToFetch = activeSession.exercises.filter((ex) => !videoMap[ex.exerciseName]);
    if (exercisesToFetch.length === 0) {
      return;
    }

    setLoadingVideos(true);

    const fetchPromises = exercisesToFetch.map((ex) => {
      const searchQuery = `${ex.exerciseName} form technique`;
      return fetch(`/api/exercises/youtube?q=${encodeURIComponent(searchQuery)}`)
        .then((res) => res.json())
        .then((data) => ({
          name: ex.exerciseName,
          videoId: data.videoId || null
        }))
        .catch(() => ({
          name: ex.exerciseName,
          videoId: null
        }));
    });

    Promise.all(fetchPromises).then((results) => {
      const newMap: Record<string, string> = {};
      results.forEach((res) => {
        if (res.videoId) {
          newMap[res.name] = res.videoId;
        }
      });
      setVideoMap((prev) => ({ ...prev, ...newMap }));
      setLoadingVideos(false);
    });
  }, [activeSession]);

  const handleOpenExerciseDetail = (ex: any) => {
    setSelectedEx(ex);
    setLoadingVideo(true);
    setYtVideoId(null);

    const searchQuery = `${ex.exerciseName} form technique`;
    fetch(`/api/exercises/youtube?q=${encodeURIComponent(searchQuery)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.videoId) {
          setYtVideoId(data.videoId);
        } else {
          toast.error('Form video currently unavailable.');
        }
        setLoadingVideo(false);
      })
      .catch(() => {
        toast.error('Error fetching form guide video.');
        setLoadingVideo(false);
      });
  };

  if (activeWorkoutSession) {
    return <TodayWorkoutScreen session={activeWorkoutSession} />;
  }

  return (
    <div className='space-y-6'>
      {/* 📺 STUNNING FULLSCREEN EXERCISE DETAIL VIDEO MODAL */}
      <AnimatePresence>
        {selectedEx && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className='fixed inset-0 z-50 bg-[#07070E]/95 backdrop-blur-md flex flex-col justify-start items-center p-6 overflow-y-auto w-full h-full text-white'
          >
            {/* Close Button top right */}
            <button
              onClick={() => {
                setSelectedEx(null);
                setYtVideoId(null);
              }}
              className='absolute top-6 right-6 p-3 bg-white/5 hover:bg-white/10 text-white rounded-full transition-all duration-200 border border-white/5 shadow-lg'
            >
              <X size={20} />
            </button>

            <div className='w-full max-w-2xl flex flex-col items-center pt-8 pb-12 space-y-6'>
              {/* Exercise Header */}
              <div className='text-center space-y-2'>
                <span className='text-[10px] font-black tracking-widest text-[#4F8EF7] uppercase bg-[#4F8EF7]/10 px-3.5 py-1.5 rounded-full border border-[#4F8EF7]/15'>
                  Exercise Technical Deep-Dive
                </span>
                <h2 className='text-3xl md:text-5xl font-black uppercase tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white via-foreground to-purple-400 mt-4 leading-none'>
                  {selectedEx.exerciseName}
                </h2>
                <div className='flex flex-wrap justify-center gap-1.5 mt-2'>
                  {selectedEx.primaryMuscles.map((m) => (
                    <span
                      key={m}
                      className='px-2.5 py-0.5 rounded-lg bg-primary/10 border border-primary/20 text-primary text-[10px] uppercase font-black tracking-wider'
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              {/* IMMERSIVE VIDEO CONTAINER */}
              <div className='w-full aspect-video rounded-3xl overflow-hidden border border-white/5 shadow-2xl bg-black relative flex items-center justify-center'>
                {loadingVideo ? (
                  <div className='flex flex-col items-center gap-3'>
                    <Loader2 className='h-8 w-8 text-primary animate-spin' />
                    <p className='text-xs text-muted-foreground font-semibold uppercase tracking-wider'>
                      Retrieving Technique Guide...
                    </p>
                  </div>
                ) : ytVideoId ? (
                  <iframe
                    className='w-full h-full'
                    src={`https://www.youtube.com/embed/${ytVideoId}?autoplay=1`}
                    title='Exercise Form Guide'
                    frameBorder='0'
                    allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                    allowFullScreen
                  />
                ) : (
                  <div className='text-center p-6 space-y-2'>
                    <XCircle className='w-10 h-10 text-rose-500 mx-auto' />
                    <p className='text-sm font-black'>Video Currently Offline</p>
                    <p className='text-xs text-muted-foreground'>
                      Technique guides for this exercise are currently unavailable.
                    </p>
                  </div>
                )}
              </div>

              {/* INSTRUCTIONAL DETAILS & METRICS */}
              <div className='w-full grid grid-cols-1 md:grid-cols-2 gap-5 text-left'>
                {/* Visual Splits parameters */}
                <div className='rounded-2xl border border-white/5 bg-card/60 p-5 space-y-4'>
                  <h4 className='text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1.5'>
                    <Dumbbell size={12} className='text-primary' /> Target Splits Parameters
                  </h4>
                  <div className='grid grid-cols-2 gap-3.5'>
                    <div className='bg-white/5 border border-white/5 rounded-xl p-3.5 text-center'>
                      <div className='text-2xl font-black tabular-nums text-white'>
                        {selectedEx.sets}
                      </div>
                      <span className='text-[9px] uppercase font-black text-muted-foreground tracking-wider block mt-0.5'>
                        target sets
                      </span>
                    </div>
                    <div className='bg-white/5 border border-white/5 rounded-xl p-3.5 text-center'>
                      <div className='text-2xl font-black tabular-nums text-emerald-400'>
                        {selectedEx.repsTarget}
                      </div>
                      <span className='text-[9px] uppercase font-black text-muted-foreground tracking-wider block mt-0.5'>
                        target reps
                      </span>
                    </div>
                  </div>
                </div>

                {/* Coaching form instructions cues */}
                <div className='rounded-2xl border border-white/5 bg-card/60 p-5 space-y-4'>
                  <h4 className='text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-1.5'>
                    <Icons.info size={12} className='text-primary' /> Elite Coaching Cues
                  </h4>
                  <div className='space-y-2 text-xs leading-relaxed text-foreground/90 font-medium'>
                    {getCoachingCues(selectedEx.exerciseName).map((cue, idx) => (
                      <div
                        key={idx}
                        className='flex gap-2 items-start bg-[#07070E]/50 border border-border/10 p-2 rounded-xl'
                      >
                        <span className='text-primary text-[10px] font-bold'>✦</span>
                        <span>{cue}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Large CTA to return to workout program */}
              <Button
                onClick={() => {
                  setSelectedEx(null);
                  setYtVideoId(null);
                }}
                className='w-full h-12 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-black uppercase text-xs rounded-2xl transition-all tracking-wider'
              >
                Back to Weekly Program schedule
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Week & Day Schedule Grid - Refactored to One Day Plan View */}
      <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-6 shadow-xs relative overflow-hidden'>
        {/* Header & Week Tabs Switcher */}
        <div className='flex items-center justify-between border-b border-border/10 pb-4 mb-5 gap-4 flex-wrap'>
          <div className='flex items-center gap-2.5'>
            <div className='p-2.5 rounded-xl bg-primary/10 text-primary shadow-xs'>
              <Calendar size={18} className='stroke-[2.5]' />
            </div>
            <div>
              <h2 className='text-sm font-black tracking-tight text-foreground uppercase'>
                Weekly Training Schedule
              </h2>
              <p className='text-[10px] text-muted-foreground font-semibold tracking-wide mt-0.5'>
                Navigate splits, targets, and progressive overload recovery days
              </p>
            </div>
          </div>

          {/* Week Selector Tabs */}
          <div className='flex bg-muted/40 border border-border/30 p-1 rounded-2xl gap-1 shrink-0'>
            {Object.keys(sessionsByWeek).map((weekStr) => {
              const wkNum = parseInt(weekStr);
              const isSelected = activeWeek === wkNum;
              const wkData = weekCompletion.find((w) => w.week === wkNum);
              const pct =
                wkData && wkData.total > 0 ? Math.round((wkData.done / wkData.total) * 100) : 0;
              return (
                <button
                  key={wkNum}
                  onClick={() => {
                    setActiveWeek(wkNum);
                  }}
                  className={`px-4 py-2 text-xs font-black rounded-xl transition-all duration-300 flex items-center gap-1.5 focus:outline-none ${
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-md scale-102'
                      : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                  }`}
                >
                  <span>Week {wkNum}</span>
                  {pct > 0 && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : 'bg-primary/10 text-primary'
                      }`}
                    >
                      {pct}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* PREMIUM DAY SELECTOR PILL STRIP */}
        <div className='grid grid-cols-7 gap-1.5 p-1 bg-muted/20 border border-border/30 rounded-2xl mb-6'>
          {DAY_NAMES_SHORT.map((dayName, idx) => {
            const dayNum = idx + 1;
            const isSelected = activeDay === dayNum;
            const daySession = weekSessions.find((ws) => ws.dayOfWeek === dayNum);
            const isRest = !daySession;

            const dotColorClass = daySession
              ? SESSION_TYPE_COLORS[daySession.sessionType] || 'bg-primary'
              : 'bg-muted';

            return (
              <button
                key={dayName}
                onClick={() => setActiveDay(dayNum)}
                className={`py-2 px-1 text-center rounded-xl transition-all duration-300 relative focus:outline-none flex flex-col items-center justify-center ${
                  isSelected
                    ? 'bg-primary text-primary-foreground font-black scale-102 shadow-md'
                    : 'hover:bg-muted/60 text-muted-foreground hover:text-foreground'
                }`}
              >
                <span className='text-[10px] block uppercase font-black tracking-wide'>
                  {dayName}
                </span>

                <div className='flex gap-1 items-center mt-1.5'>
                  {daySession ? (
                    <>
                      <div
                        className={`h-1.5 w-1.5 rounded-full ${dotColorClass} ${isSelected ? 'bg-primary-foreground ring-1 ring-primary-foreground/30' : ''}`}
                      />
                      {daySession.status === 'COMPLETED' && (
                        <span className='text-[8px] opacity-80'>✓</span>
                      )}
                    </>
                  ) : (
                    <span className='text-[8px] font-bold opacity-60'>🧘</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* ONE DAY PLAN IMMERSIVE RENDERING CARD */}
        <div className='relative min-h-[220px]'>
          <AnimatePresence mode='wait'>
            <motion.div
              key={`${activeWeek}-${activeDay}`}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className='w-full'
            >
              {activeSession ? (
                /* Workout splits present */
                <div className='space-y-6'>
                  <div
                    className={`rounded-3xl border p-6 flex flex-col md:flex-row gap-6 justify-between transition-all duration-300 relative overflow-hidden bg-gradient-to-b from-[#131326] via-[#0D0D19] to-transparent border-border/60 shadow-lg`}
                  >
                    <div className='absolute -top-24 -left-24 w-48 h-48 bg-primary/5 rounded-full blur-3xl pointer-events-none' />

                    {/* Left layout stats */}
                    <div className='flex-1 space-y-4'>
                      <div className='flex items-center gap-3'>
                        <span className='text-[10px] text-muted-foreground font-black uppercase tracking-widest bg-white/5 border border-white/10 px-3 py-1 rounded-full'>
                          {DAY_NAMES_LONG[activeDay - 1]} Splits
                        </span>
                        <span
                          className={`text-[9px] font-black tracking-widest px-2.5 py-0.5 rounded-full border uppercase ${
                            activeSession.status === 'COMPLETED'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : activeSession.status === 'IN_PROGRESS'
                                ? 'bg-primary/20 text-primary border-primary/30 animate-pulse'
                                : 'bg-muted/80 text-foreground border-border/40'
                          }`}
                        >
                          {activeSession.status.replace('_', ' ')}
                        </span>
                      </div>

                      <div className='space-y-1'>
                        <span
                          className={`px-3.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider text-white inline-block shadow-sm ${SESSION_TYPE_COLORS[activeSession.sessionType] || 'bg-primary'}`}
                        >
                          {activeSession.sessionType.replace('_', ' ')}
                        </span>
                        <h3 className='text-xl md:text-2xl font-black text-foreground mt-2 uppercase tracking-tight'>
                          🏋️ {activeSession.durationMin} min Workout Session
                        </h3>
                        <p className='text-xs text-muted-foreground font-semibold'>
                          Warmup: {activeSession.warmupNotes}
                        </p>
                      </div>

                      {/* Compact split notes cues */}
                      {activeSession.cooldownNotes && (
                        <div className='rounded-2xl bg-muted/20 border border-border/10 p-3.5 flex items-start gap-2.5 text-xs text-muted-foreground leading-relaxed max-w-lg'>
                          <Info size={14} className='text-[#4F8EF7] shrink-0 mt-0.5' />
                          <p>
                            <span className='font-extrabold uppercase text-[9px] text-[#4F8EF7] block mb-0.5'>
                              Cooldown Split
                            </span>
                            {activeSession.cooldownNotes}
                          </p>
                        </div>
                      )}

                      {/* 🚀 GLOWING START WORKOUT BUTTON */}
                      {activeSession.status !== 'COMPLETED' ? (
                        <Button
                          onClick={() => {
                            setActiveWorkoutSession({
                              id: activeSession.id,
                              sessionType: activeSession.sessionType,
                              durationMin: activeSession.durationMin,
                              warmupNotes: activeSession.warmupNotes || 'Warm up for 5-10 minutes',
                              cooldownNotes:
                                activeSession.cooldownNotes || 'Cool down for 5 minutes',
                              exercises: activeSession.exercises.map((ex) => ({
                                exerciseName: ex.exerciseName,
                                primaryMuscles: ex.primaryMuscles,
                                secondaryMuscles: [],
                                sets: ex.sets,
                                repsTarget: ex.repsTarget,
                                restSeconds: 90,
                                tempo: '2-0-2-0',
                                notes: 'Controlled reps'
                              }))
                            });
                          }}
                          className='w-full sm:w-auto h-11 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] text-white font-black uppercase text-xs rounded-xl shadow-md hover:shadow-lg transition-all tracking-wider px-6 flex items-center justify-center gap-2 mt-4'
                        >
                          <Play size={12} className='fill-white stroke-white' /> Start Workout
                          Session
                        </Button>
                      ) : (
                        <div className='flex items-center gap-2 text-emerald-400 text-xs font-black uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/20 px-4 py-2.5 rounded-xl w-fit mt-4'>
                          <Check size={14} className='stroke-[3]' /> Workout Session Completed
                        </div>
                      )}
                    </div>

                    {/* Right layout exercises splits */}
                    <div className='w-full md:w-[320px] lg:w-[380px] shrink-0 space-y-3 bg-[#07070E]/50 border border-border/10 p-5 rounded-2xl backdrop-blur-xs flex flex-col justify-between'>
                      <div>
                        <div className='flex justify-between items-center mb-3'>
                          <p className='text-[9px] font-black text-muted-foreground uppercase tracking-widest'>
                            Exercise split targets
                          </p>
                          <Badge
                            variant='outline'
                            className='border-primary/20 text-primary font-black text-[9px] rounded-lg'
                          >
                            {activeSession.exercises.length} Items
                          </Badge>
                        </div>

                        {/* CLICKABLE EXERCISES LIST */}
                        <div className='space-y-1.5 max-h-[160px] overflow-y-auto pr-1 scrollbar-thin'>
                          {activeSession.exercises.map((ex, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleOpenExerciseDetail(ex)}
                              className='w-full flex justify-between items-center text-xs bg-muted/30 border border-border/10 rounded-xl px-3 py-2 transition-all hover:bg-muted/50 hover:border-primary/40 group text-left focus:outline-none'
                            >
                              <span className='font-black text-foreground/90 group-hover:text-primary transition-colors truncate max-w-[150px] sm:max-w-xs flex items-center gap-1.5'>
                                <Play
                                  size={10}
                                  className='fill-muted-foreground stroke-muted-foreground group-hover:fill-primary group-hover:stroke-primary transition-all shrink-0'
                                />
                                {ex.exerciseName}
                              </span>
                              <span className='text-muted-foreground text-[10px] shrink-0 font-extrabold tabular-nums bg-white/5 px-2 py-0.5 rounded-lg border border-white/5 group-hover:bg-primary/10 group-hover:text-primary transition-colors'>
                                {ex.sets}x{ex.repsTarget}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Estimated Burn */}
                      <div className='border-t border-border/10 pt-3 flex items-center justify-between text-xs text-muted-foreground font-bold'>
                        <span>Total Estimated Burn</span>
                        <span className='font-black text-orange-500 flex items-center gap-1 tabular-nums text-sm'>
                          <Flame size={12} className='fill-orange-500 stroke-orange-500' />
                          {activeSession.estimatedKcalBurn || activeSession.durationMin * 7} kcal
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 📺 HORIZONTAL WORKOUT VIDEOS CAROUSEL */}
                  <div className='space-y-3 mt-6'>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-2'>
                        <div className='h-2 w-2 rounded-full bg-red-500 animate-pulse' />
                        <span className='text-[11px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-1.5'>
                          <Play size={12} className='text-red-500 fill-red-500' />
                          Technique Video Guides Carousel
                        </span>
                      </div>
                      <span className='text-[9px] uppercase font-black text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md'>
                        Auto-Loading
                      </span>
                    </div>

                    <div className='flex gap-4 overflow-x-auto pb-4 pt-1 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent scroll-smooth -mx-2 px-2'>
                      {loadingVideos ? (
                        Array.from({ length: Math.max(activeSession.exercises.length, 3) }).map(
                          (_, idx) => (
                            <div
                              key={idx}
                              className='w-[280px] shrink-0 aspect-video rounded-2xl border border-white/5 bg-white/5 animate-pulse flex flex-col justify-between p-4'
                            >
                              <div className='h-4 w-2/3 bg-white/10 rounded-md' />
                              <div className='h-8 w-1/3 bg-white/10 rounded-md self-end' />
                            </div>
                          )
                        )
                      ) : activeSession.exercises.length === 0 ? (
                        <div className='text-xs text-muted-foreground py-4'>
                          No exercises found for this session.
                        </div>
                      ) : (
                        activeSession.exercises.map((ex, idx) => {
                          const videoId = videoMap[ex.exerciseName];
                          return (
                            <div
                              key={idx}
                              className='w-[300px] sm:w-[340px] shrink-0 rounded-2xl border border-border/40 bg-card/40 hover:border-primary/40 transition-all duration-300 flex flex-col overflow-hidden group shadow-md'
                            >
                              {/* YouTube Embed Container */}
                              <div className='w-full aspect-video bg-black/40 relative border-b border-border/10 overflow-hidden'>
                                {videoId ? (
                                  <iframe
                                    className='w-full h-full'
                                    src={`https://www.youtube.com/embed/${videoId}`}
                                    title={`${ex.exerciseName} Video Guide`}
                                    frameBorder='0'
                                    allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                                    allowFullScreen
                                  />
                                ) : (
                                  <div className='w-full h-full flex flex-col items-center justify-center text-center p-4 space-y-2'>
                                    <Loader2 className='h-5 w-5 text-muted-foreground animate-spin' />
                                    <span className='text-[10px] text-muted-foreground uppercase font-black tracking-wider'>
                                      Locating Video Guide...
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Video Footer Info */}
                              <div className='p-3.5 space-y-2.5 flex-1 flex flex-col justify-between bg-gradient-to-b from-card/30 to-muted/20'>
                                <div>
                                  <h4 className='text-xs font-black uppercase tracking-tight text-foreground truncate group-hover:text-primary transition-colors'>
                                    {ex.exerciseName}
                                  </h4>
                                  <div className='flex flex-wrap gap-1 mt-1'>
                                    {ex.primaryMuscles.map((m) => (
                                      <span
                                        key={m}
                                        className='px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary text-[8px] uppercase font-black tracking-wide'
                                      >
                                        {m}
                                      </span>
                                    ))}
                                  </div>
                                </div>

                                <div className='flex justify-between items-center pt-1.5 border-t border-border/5'>
                                  <span className='text-[10px] font-black text-emerald-400 tabular-nums'>
                                    Sets & Reps: {ex.sets}x{ex.repsTarget}
                                  </span>
                                  <button
                                    onClick={() => handleOpenExerciseDetail(ex)}
                                    className='text-[10px] font-extrabold uppercase tracking-wider text-[#4F8EF7] hover:underline flex items-center gap-1'
                                  >
                                    Deep-Dive <ChevronRight size={10} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* Active recovery / rest days layout */
                <div className='rounded-3xl border border-border/20 bg-muted/5 p-8 flex flex-col items-center justify-center text-center shadow-inner py-12 relative overflow-hidden'>
                  <div className='absolute -bottom-16 -right-16 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none' />
                  <div className='w-14 h-14 rounded-3xl bg-muted/40 flex items-center justify-center text-muted-foreground mb-4 border border-border/10 text-xl shadow-xs'>
                    🧘
                  </div>
                  <h3 className='text-base font-black text-foreground uppercase tracking-wider'>
                    Active Recovery split
                  </h3>
                  <p className='text-xs text-muted-foreground mt-2 max-w-sm leading-relaxed'>
                    No intense Progressive Overload session is scheduled for{' '}
                    {DAY_NAMES_LONG[activeDay - 1]}. Rebuild muscle fibers, sleep well, and hydrate.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Upgraded Charts Row */}
      <div className='grid gap-6 lg:grid-cols-2'>
        {/* Upgraded Muscle Volume Radar Chart */}
        <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-6 shadow-xs relative overflow-hidden'>
          <div className='absolute -top-16 -left-16 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none' />
          <div className='flex items-center gap-2 border-b border-border/10 pb-3 mb-5'>
            <div className='p-2 rounded-xl bg-primary/10 text-primary'>
              <Target size={16} className='stroke-[2.5]' />
            </div>
            <h2 className='text-xs font-black uppercase text-foreground'>
              Muscle Group Volume (Total Sets)
            </h2>
          </div>

          <div className='w-full'>
            <ResponsiveContainer width='100%' height={240}>
              <RadarChart data={radarData} margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                <PolarGrid stroke='rgba(255, 255, 255, 0.15)' strokeWidth={1.5} />
                <PolarAngleAxis
                  dataKey='muscle'
                  tick={{
                    fontSize: 10,
                    fill: 'rgba(255, 255, 255, 0.85)',
                    fontWeight: 'black',
                    letterSpacing: '0.05em'
                  }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 'auto']}
                  tick={{ fontSize: 9, fill: 'rgba(255, 255, 255, 0.65)', fontWeight: 'bold' }}
                  stroke='rgba(255, 255, 255, 0.1)'
                />
                <Radar
                  name='Sets'
                  dataKey='sets'
                  stroke='var(--primary, #6B64D8)'
                  fill='var(--primary, #6B64D8)'
                  fillOpacity={0.35}
                  strokeWidth={3}
                />
                <Tooltip
                  contentStyle={{
                    background: 'rgba(15, 15, 25, 0.95)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: 16,
                    fontSize: 11,
                    color: '#fff',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
                    backdropFilter: 'blur(10px)'
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Upgraded Glowing AreaChart Progress Timeline */}
        <div className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-6 shadow-xs flex flex-col justify-between relative overflow-hidden'>
          <div className='absolute -top-16 -right-16 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none' />
          <div className='w-full'>
            <div className='flex items-center gap-2 border-b border-border/10 pb-3 mb-5'>
              <div className='p-2 rounded-xl bg-primary/10 text-primary'>
                <TrendingUp size={16} className='stroke-[2.5]' />
              </div>
              <h2 className='text-xs font-black uppercase text-foreground'>
                Program Progress Timeline
              </h2>
            </div>

            <ResponsiveContainer width='100%' height={210}>
              <AreaChart
                data={strengthSeries}
                margin={{ top: 10, right: 10, left: -22, bottom: 0 }}
              >
                <defs>
                  <linearGradient id='colorProgress' x1='0' y1='0' x2='0' y2='1'>
                    <stop offset='5%' stopColor='var(--primary, #6B64D8)' stopOpacity={0.4} />
                    <stop offset='95%' stopColor='var(--primary, #6B64D8)' stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray='4 4' stroke='rgba(255, 255, 255, 0.08)' />
                <XAxis
                  dataKey='week'
                  tick={{ fontSize: 10, fill: 'rgba(255, 255, 255, 0.75)', fontWeight: 'bold' }}
                  stroke='rgba(255, 255, 255, 0.15)'
                />
                <YAxis
                  tick={{ fontSize: 10, fill: 'rgba(255, 255, 255, 0.75)', fontWeight: 'bold' }}
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  stroke='rgba(255, 255, 255, 0.15)'
                />
                <Tooltip
                  contentStyle={{
                    background: 'rgba(15, 15, 25, 0.95)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: 16,
                    fontSize: 11,
                    color: '#fff',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
                    backdropFilter: 'blur(10px)'
                  }}
                  formatter={(v: number) => [`${v}% completed`, 'Completion']}
                />
                <Area
                  type='monotone'
                  dataKey='progress'
                  name='progress'
                  stroke='var(--primary, #6B64D8)'
                  strokeWidth={3}
                  fillOpacity={1}
                  fill='url(#colorProgress)'
                  dot={{
                    r: 5,
                    fill: 'var(--primary, #6B64D8)',
                    strokeWidth: 2.5,
                    stroke: 'hsl(var(--card))'
                  }}
                  activeDot={{ r: 7, strokeWidth: 0, fill: '#ff7a00' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Milestone timeline items */}
          <div className='mt-5 flex gap-2 overflow-x-auto pb-1 w-full scrollbar-none'>
            {Array.from({ length: program.totalWeeks }, (_, i) => {
              const wkData = weekCompletion.find((w) => w.week === i + 1);
              const pct =
                wkData && wkData.total > 0 ? Math.round((wkData.done / wkData.total) * 100) : 0;
              const label =
                i === 0 ? 'Foundation' : i === 1 ? 'Build' : i === 2 ? 'Peak' : 'Deload';
              const isCompleted = pct === 100;
              return (
                <div
                  key={i}
                  className={`shrink-0 rounded-2xl border p-2.5 text-center min-w-[92px] transition-all ${
                    isCompleted
                      ? 'border-emerald-500/30 bg-emerald-500/10'
                      : pct > 0
                        ? 'border-primary/40 bg-primary/10'
                        : 'border-border bg-muted/20'
                  }`}
                >
                  <p className='text-[8px] font-black uppercase tracking-wider text-muted-foreground'>
                    Week {i + 1}
                  </p>
                  <p className='text-xs font-black leading-tight mt-0.5'>{label}</p>
                  <p
                    className={`text-[9px] mt-1 font-bold ${isCompleted ? 'text-emerald-400' : 'text-muted-foreground'}`}
                  >
                    {isCompleted ? '✓ Done' : pct > 0 ? `${pct}%` : '—'}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
