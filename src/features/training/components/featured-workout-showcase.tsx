'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Dumbbell,
  Target,
  BookOpen,
  CheckCircle2,
  Activity,
  Flame,
  Award
} from 'lucide-react';

interface WorkoutExercise {
  name: string;
  category: string;
  primaryMuscles: string[];
  equipment: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  setsTarget: number;
  repsTarget: string;
  description: string;
  steps: string[];
  tips: string[];
  gifUrl?: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
}

const ExerciseMediaContainer = ({
  gifUrl,
  imageUrl,
  videoUrl,
  alt
}: {
  gifUrl?: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  alt: string;
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const mediaSrc = gifUrl || imageUrl || videoUrl;

  return (
    <div className='relative w-full aspect-video rounded-xl overflow-hidden bg-muted border border-border/40 shadow-inner group'>
      {/* Dynamic black fade overlay */}
      <div className='absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent z-10 pointer-events-none' />

      {/* Loading state with shimmer and glowing ring */}
      {loading && (
        <div className='absolute inset-0 flex flex-col items-center justify-center bg-card z-20 animate-pulse'>
          <div className='relative flex items-center justify-center'>
            <div className='h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin z-10' />
            <div className='absolute inset-0 h-10 w-10 rounded-full border border-primary/30 animate-ping' />
          </div>
          <span className='text-[10px] text-muted-foreground font-black tracking-wider uppercase mt-3 animate-pulse'>
            Loading execution demo...
          </span>
        </div>
      )}

      {/* Media or Premium Fallback */}
      {error || !mediaSrc ? (
        <div className='absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-card to-muted/80 p-6 text-center select-none'>
          <div className='absolute inset-0 bg-radial-gradient from-primary/10 via-transparent to-transparent opacity-60 pointer-events-none' />
          <div className='relative z-10 space-y-2'>
            <div className='mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/25 shadow-lg relative'>
              <Dumbbell className='h-5 w-5 animate-pulse' />
            </div>
            <p className='text-xs font-black text-foreground tracking-tight'>
              Technical Execution Guide
            </p>
            <p className='text-[10px] text-muted-foreground max-w-[220px] mx-auto leading-relaxed'>
              Form steps, mechanics, and coaching cues listed below
            </p>
          </div>
        </div>
      ) : (
        <Image
          src={mediaSrc}
          alt={alt}
          fill
          unoptimized
          className='object-cover transition-transform duration-500 group-hover:scale-[1.03]'
          onLoad={() => setLoading(false)}
          onError={() => {
            setLoading(false);
            setError(true);
          }}
        />
      )}

      {/* Media Badge */}
      {mediaSrc && !error && !loading && (
        <div className='absolute bottom-3 left-3 z-20 flex items-center gap-1.5 bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10'>
          <span className='h-1.5 w-1.5 rounded-full bg-primary animate-pulse' />
          <span className='text-[9px] font-black uppercase tracking-wider text-white'>
            Execution Video/GIF
          </span>
        </div>
      )}
    </div>
  );
};

const FEATURED_EXERCISES: WorkoutExercise[] = [
  {
    name: 'Barbell Back Squat',
    category: 'Compound',
    primaryMuscles: ['Quads', 'Glutes', 'Hamstrings'],
    equipment: 'Barbell',
    difficulty: 'intermediate',
    setsTarget: 4,
    repsTarget: '6-8 reps',
    description:
      'The king of lower body development. A compound movement focused on building overall leg power, core stability, and functional structural strength.',
    steps: [
      'Position the barbell across your upper traps. Keep chest upright and squeeze your shoulder blades.',
      'Unrack the bar and take two small steps back. Set your feet slightly wider than shoulder-width, toes flared.',
      'Inhale deeply, brace your core, and lower your hips down by pushing knees outward until thighs are below parallel.',
      'Drive aggressively through the middle of your feet, keeping your spine neutral to return to the starting position.'
    ],
    tips: [
      'Brace your core actively before descent as if someone is about to punch your abdomen.',
      'Do not allow your knees to cave inwards; always track them actively in line with your toes.'
    ]
  },
  {
    name: 'Conventional Deadlift',
    category: 'Compound',
    primaryMuscles: ['Hamstrings', 'Lower Back', 'Glutes', 'Lats'],
    equipment: 'Barbell',
    difficulty: 'advanced',
    setsTarget: 3,
    repsTarget: '5 reps',
    description:
      'A fundamental posterior chain lift designed to develop explosive raw power, upper back density, hamstring activation, and robust spinal posture.',
    steps: [
      'Stand with feet hip-width apart, shin bones positioned exactly 1 inch away from the barbell.',
      'Hinge forward and grip the bar just outside your shins. Pull your chest up to flatten your back completely.',
      'Engage your lats by imagining squeezing oranges in your armpits. Take a deep breath and brace.',
      'Push the floor away through your heels, pulling the bar in a straight vertical line up to full lockout.'
    ],
    tips: [
      'Never round your spine or lower back under load; keep the core compressed and spine neutral.',
      'Pull the slack out of the barbell before initiating the lift to secure your scapular positioning.'
    ]
  },
  {
    name: 'Weighted Pull-Up',
    category: 'Compound',
    primaryMuscles: ['Lats', 'Upper Back', 'Biceps'],
    equipment: 'Bodyweight & Belt',
    difficulty: 'intermediate',
    setsTarget: 4,
    repsTarget: '8-10 reps',
    description:
      'An elite vertical pulling exercise designed to sculpt the classic V-taper, maximize lat thickness, and develop incredible raw upper-body pull strength.',
    steps: [
      'Hang from a pull-up bar with a pronated (overhand) grip slightly wider than shoulder-width.',
      'Depress your scapula by pulling your shoulders down away from your ears to engage the lat muscles.',
      'Drive your elbows down towards your ribs, lifting your chest up to meet the bar. Keep legs crossed.',
      'Lower yourself in a controlled, slow eccentric motion back to a full dead hang position.'
    ],
    tips: [
      'Control the eccentric (lowering) phase for a full 3 seconds to maximize mechanical tension.',
      'Avoid swinging your legs or using body momentum; keep the core tight to isolate the back.'
    ]
  },
  {
    name: 'Dumbbell Shoulder Press',
    category: 'Isolation',
    primaryMuscles: ['Shoulders', 'Triceps'],
    equipment: 'Dumbbells',
    difficulty: 'beginner',
    setsTarget: 3,
    repsTarget: '10-12 reps',
    description:
      'A key vertical press that isolates and targets the anterior and lateral heads of the deltoids while promoting shoulder mobility and rotator cuff health.',
    steps: [
      'Sit on an upright bench. Raise the dumbbells to shoulder height, palms facing forward or neutral.',
      'Brace your feet into the floor. Press the weights vertically until your arms are fully extended overhead.',
      'Slowly lower the dumbbells back down under control until they are level with your ears.',
      'Repeat for the target reps without arching your lower back off the bench.'
    ],
    tips: [
      'Avoid clinking the dumbbells together at the top; keep tension loaded on the deltoids.',
      'Tuck your elbows slightly forward in the scapular plane (about 30 degrees) to protect your shoulder joints.'
    ]
  }
];

export function FeaturedWorkoutShowcase() {
  const [selectedExercise, setSelectedExercise] = useState<WorkoutExercise | null>(null);

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div>
          <h2 className='text-xl font-bold flex items-center gap-2'>
            <Dumbbell className='text-primary h-5 w-5' />
            AI-Featured Workout Exercises
          </h2>
          <p className='text-muted-foreground text-xs mt-0.5'>
            Learn proper form, target volume, and pro tips for seeded progressive overload splits.
          </p>
        </div>
      </div>

      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {FEATURED_EXERCISES.map((ex, index) => (
          <motion.div
            key={ex.name}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            whileHover={{ y: -4 }}
            className='rounded-2xl border border-border/40 bg-card/60 backdrop-blur-sm p-4 flex flex-col justify-between h-full transition-all hover:border-primary/30 group'
          >
            <div className='space-y-2'>
              <div className='flex items-center justify-between'>
                <span className='text-[10px] font-bold uppercase tracking-wider text-primary'>
                  {ex.category} · {ex.equipment}
                </span>
                <span
                  className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                    ex.difficulty === 'beginner'
                      ? 'bg-green-500/10 text-green-500 border-green-500/20'
                      : ex.difficulty === 'intermediate'
                        ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                        : 'bg-red-500/10 text-red-500 border-red-500/20'
                  }`}
                >
                  {ex.difficulty}
                </span>
              </div>

              <h3 className='font-bold text-sm text-foreground leading-tight group-hover:text-primary transition-colors'>
                {ex.name}
              </h3>
              <p className='text-[11px] text-muted-foreground/90 leading-relaxed line-clamp-2'>
                {ex.description}
              </p>

              <div className='flex flex-wrap gap-1 pt-1'>
                {ex.primaryMuscles.map((muscle) => (
                  <Badge
                    key={muscle}
                    variant='secondary'
                    className='text-[9px] font-semibold px-2 py-0.5'
                  >
                    {muscle}
                  </Badge>
                ))}
              </div>
            </div>

            <div className='space-y-3 pt-4 border-t border-border/10 mt-4'>
              <div className='grid grid-cols-2 gap-2 text-center'>
                <div className='rounded-lg bg-muted/30 py-1'>
                  <p className='text-[11px] font-extrabold text-foreground tabular-nums'>
                    {ex.setsTarget} Sets
                  </p>
                  <p className='text-[8px] text-muted-foreground uppercase font-black tracking-tight'>
                    Volume
                  </p>
                </div>
                <div className='rounded-lg bg-muted/30 py-1'>
                  <p className='text-[11px] font-extrabold text-foreground tabular-nums'>
                    {ex.repsTarget}
                  </p>
                  <p className='text-[8px] text-muted-foreground uppercase font-black tracking-tight'>
                    Target Reps
                  </p>
                </div>
              </div>

              <Button
                size='sm'
                onClick={() => setSelectedExercise(ex)}
                className='w-full h-8 text-[10px] font-bold rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground gap-1 transition-all'
              >
                <BookOpen size={10} />
                View Technique Guide
              </Button>
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence>
        {selectedExercise && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className='fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4'
            onClick={() => setSelectedExercise(null)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 12 }}
              className='bg-card border border-border/40 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl p-6 space-y-6'
              onClick={(e) => e.stopPropagation()}
            >
              {/* Technique Details Header */}
              <div className='flex justify-between items-start gap-4'>
                <div>
                  <span className='text-[10px] font-black uppercase tracking-widest text-primary flex items-center gap-1'>
                    <Activity size={10} />
                    {selectedExercise.category} · {selectedExercise.equipment}
                  </span>
                  <h2 className='text-lg font-black text-foreground mt-1 leading-tight'>
                    {selectedExercise.name}
                  </h2>
                  <p className='text-xs text-muted-foreground mt-1'>
                    {selectedExercise.description}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedExercise(null)}
                  className='p-1 rounded-lg hover:bg-muted text-muted-foreground transition-colors font-bold text-xs'
                >
                  ✕
                </button>
              </div>

              {/* Premium Demonstration GIF/Image Panel */}
              <ExerciseMediaContainer
                gifUrl={selectedExercise.gifUrl}
                imageUrl={selectedExercise.imageUrl}
                videoUrl={selectedExercise.videoUrl}
                alt={selectedExercise.name}
              />

              {/* Volume Targets */}
              <div className='grid grid-cols-3 gap-2 text-center border-y border-border/10 py-3.5'>
                {[
                  {
                    label: 'Intensity Split',
                    val: selectedExercise.difficulty,
                    color: 'text-primary'
                  },
                  {
                    label: 'Weekly Sets',
                    val: `${selectedExercise.setsTarget} Sets`,
                    color: 'text-blue-500'
                  },
                  {
                    label: 'Target Reps',
                    val: selectedExercise.repsTarget,
                    color: 'text-amber-500'
                  }
                ].map((item) => (
                  <div key={item.label} className='space-y-0.5'>
                    <p className={`text-sm font-black capitalize tabular-nums ${item.color}`}>
                      {item.val}
                    </p>
                    <p className='text-[9px] text-muted-foreground uppercase font-black tracking-widest'>
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>

              {/* Double col for Muscles / Execution */}
              <div className='grid md:grid-cols-2 gap-5 text-xs max-h-[300px] overflow-y-auto scrollbar-thin'>
                <div className='space-y-3'>
                  <h4 className='font-extrabold uppercase tracking-widest text-muted-foreground text-[10px] flex items-center gap-1'>
                    <Target size={11} className='text-primary' />
                    Target Muscles
                  </h4>
                  <div className='space-y-2'>
                    {selectedExercise.primaryMuscles.map((muscle, i) => (
                      <div key={i} className='flex items-start gap-2 border-b border-border/5 pb-1'>
                        <CheckCircle2 size={12} className='text-primary shrink-0 mt-0.5' />
                        <span className='font-medium text-foreground'>{muscle}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className='space-y-3'>
                  <h4 className='font-extrabold uppercase tracking-widest text-muted-foreground text-[10px] flex items-center gap-1'>
                    <Award size={11} className='text-primary' />
                    Step Execution
                  </h4>
                  <div className='space-y-2.5'>
                    {selectedExercise.steps.map((step, i) => (
                      <div key={i} className='flex gap-2'>
                        <span className='flex-shrink-0 w-4 h-4 rounded-full bg-primary/20 text-primary font-black text-[9px] flex items-center justify-center mt-0.5'>
                          {i + 1}
                        </span>
                        <p className='text-muted-foreground leading-relaxed'>{step}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Technique Tips */}
              {selectedExercise.tips.length > 0 && (
                <div className='rounded-xl bg-muted/40 border p-3 text-xs flex gap-2'>
                  <Flame size={14} className='text-amber-500 shrink-0 mt-0.5' />
                  <div className='space-y-1'>
                    <p className='font-bold text-foreground'>AI Technical Coaching</p>
                    {selectedExercise.tips.map((tip, i) => (
                      <p key={i} className='text-muted-foreground leading-relaxed'>
                        {tip}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
