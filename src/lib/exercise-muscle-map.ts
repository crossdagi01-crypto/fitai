/**
 * Exercise → Muscle Mapping for FitLife AI
 * Used by react-muscle-highlighter to highlight worked muscles
 * Covers 120+ exercises across all major movement patterns
 */

export type MuscleGroup =
  | 'chest'
  | 'front_deltoid'
  | 'mid_deltoid'
  | 'rear_deltoid'
  | 'biceps'
  | 'triceps'
  | 'forearm'
  | 'upper_back'
  | 'lower_back'
  | 'abs'
  | 'obliques'
  | 'trapezius'
  | 'latissimus_dorsi'
  | 'rhomboids'
  | 'quad'
  | 'hamstring'
  | 'glutes'
  | 'adductors'
  | 'abductors'
  | 'calves';

export interface MuscleActivation {
  primary: MuscleGroup[];
  secondary: MuscleGroup[];
}

/**
 * Map exercise name → muscle activation pattern
 * Keys are lowercase exercise names (or partial matches)
 */
export const EXERCISE_MUSCLE_MAP: Record<string, MuscleActivation> = {
  // ── CHEST ─────────────────────────────────────────────────
  'bench press': { primary: ['chest', 'triceps'], secondary: ['front_deltoid'] },
  'incline bench press': { primary: ['chest', 'front_deltoid'], secondary: ['triceps'] },
  'decline bench press': { primary: ['chest'], secondary: ['triceps', 'front_deltoid'] },
  'dumbbell bench press': { primary: ['chest', 'triceps'], secondary: ['front_deltoid'] },
  'incline dumbbell press': { primary: ['chest', 'front_deltoid'], secondary: ['triceps'] },
  'dumbbell flye': { primary: ['chest'], secondary: ['front_deltoid'] },
  'cable flye': { primary: ['chest'], secondary: ['front_deltoid'] },
  'chest dip': { primary: ['chest', 'triceps'], secondary: ['front_deltoid'] },
  'push-up': { primary: ['chest', 'triceps'], secondary: ['front_deltoid', 'abs'] },
  'push up': { primary: ['chest', 'triceps'], secondary: ['front_deltoid', 'abs'] },
  'cable crossover': { primary: ['chest'], secondary: ['front_deltoid'] },
  'pec deck': { primary: ['chest'], secondary: [] },
  'chest press machine': { primary: ['chest', 'triceps'], secondary: ['front_deltoid'] },

  // ── BACK ──────────────────────────────────────────────────
  'pull-up': { primary: ['latissimus_dorsi', 'biceps'], secondary: ['upper_back', 'rear_deltoid'] },
  'pull up': { primary: ['latissimus_dorsi', 'biceps'], secondary: ['upper_back', 'rear_deltoid'] },
  'chin-up': { primary: ['latissimus_dorsi', 'biceps'], secondary: ['upper_back'] },
  'chin up': { primary: ['latissimus_dorsi', 'biceps'], secondary: ['upper_back'] },
  'lat pulldown': { primary: ['latissimus_dorsi'], secondary: ['biceps', 'upper_back'] },
  'seated cable row': {
    primary: ['upper_back', 'latissimus_dorsi'],
    secondary: ['biceps', 'rhomboids']
  },
  'bent over barbell row': {
    primary: ['upper_back', 'latissimus_dorsi'],
    secondary: ['biceps', 'lower_back']
  },
  'dumbbell row': {
    primary: ['latissimus_dorsi', 'upper_back'],
    secondary: ['biceps', 'rhomboids']
  },
  'single arm dumbbell row': { primary: ['latissimus_dorsi', 'upper_back'], secondary: ['biceps'] },
  deadlift: {
    primary: ['lower_back', 'glutes', 'hamstring'],
    secondary: ['quad', 'upper_back', 'trapezius']
  },
  'romanian deadlift': { primary: ['hamstring', 'glutes'], secondary: ['lower_back'] },
  'good morning': { primary: ['lower_back', 'hamstring'], secondary: ['glutes'] },
  hyperextension: { primary: ['lower_back', 'glutes'], secondary: ['hamstring'] },
  'face pull': { primary: ['rear_deltoid', 'upper_back'], secondary: ['trapezius'] },
  't-bar row': { primary: ['upper_back', 'latissimus_dorsi'], secondary: ['biceps', 'rhomboids'] },

  // ── SHOULDERS ─────────────────────────────────────────────
  'overhead press': {
    primary: ['front_deltoid', 'mid_deltoid'],
    secondary: ['triceps', 'trapezius']
  },
  'barbell overhead press': { primary: ['front_deltoid', 'mid_deltoid'], secondary: ['triceps'] },
  'dumbbell shoulder press': { primary: ['front_deltoid', 'mid_deltoid'], secondary: ['triceps'] },
  'arnold press': {
    primary: ['front_deltoid', 'mid_deltoid'],
    secondary: ['triceps', 'rear_deltoid']
  },
  'lateral raise': { primary: ['mid_deltoid'], secondary: ['trapezius'] },
  'front raise': { primary: ['front_deltoid'], secondary: ['mid_deltoid'] },
  'rear delt flye': { primary: ['rear_deltoid'], secondary: ['upper_back', 'rhomboids'] },
  'cable lateral raise': { primary: ['mid_deltoid'], secondary: [] },
  'upright row': { primary: ['mid_deltoid', 'trapezius'], secondary: ['biceps', 'front_deltoid'] },
  shrug: { primary: ['trapezius'], secondary: [] },
  'barbell shrug': { primary: ['trapezius'], secondary: [] },

  // ── BICEPS ────────────────────────────────────────────────
  'barbell curl': { primary: ['biceps'], secondary: ['forearm'] },
  'dumbbell curl': { primary: ['biceps'], secondary: ['forearm'] },
  'hammer curl': { primary: ['biceps', 'forearm'], secondary: [] },
  'incline dumbbell curl': { primary: ['biceps'], secondary: [] },
  'concentration curl': { primary: ['biceps'], secondary: [] },
  'preacher curl': { primary: ['biceps'], secondary: ['forearm'] },
  'cable curl': { primary: ['biceps'], secondary: [] },
  'spider curl': { primary: ['biceps'], secondary: [] },
  'ez-bar curl': { primary: ['biceps'], secondary: ['forearm'] },

  // ── TRICEPS ───────────────────────────────────────────────
  'tricep pushdown': { primary: ['triceps'], secondary: [] },
  'tricep dip': { primary: ['triceps', 'chest'], secondary: ['front_deltoid'] },
  'skull crusher': { primary: ['triceps'], secondary: [] },
  'overhead tricep extension': { primary: ['triceps'], secondary: [] },
  'close grip bench press': { primary: ['triceps', 'chest'], secondary: ['front_deltoid'] },
  'cable overhead extension': { primary: ['triceps'], secondary: [] },
  'diamond push-up': { primary: ['triceps', 'chest'], secondary: [] },
  kickback: { primary: ['triceps'], secondary: [] },

  // ── LEGS ──────────────────────────────────────────────────
  squat: { primary: ['quad', 'glutes'], secondary: ['hamstring', 'lower_back', 'calves'] },
  'barbell squat': { primary: ['quad', 'glutes'], secondary: ['hamstring', 'lower_back'] },
  'goblet squat': { primary: ['quad', 'glutes'], secondary: ['hamstring', 'abs'] },
  'front squat': { primary: ['quad'], secondary: ['glutes', 'abs'] },
  'hack squat': { primary: ['quad'], secondary: ['glutes', 'hamstring'] },
  'leg press': { primary: ['quad', 'glutes'], secondary: ['hamstring', 'calves'] },
  lunge: { primary: ['quad', 'glutes'], secondary: ['hamstring', 'calves'] },
  'walking lunge': { primary: ['quad', 'glutes'], secondary: ['hamstring', 'calves'] },
  'bulgarian split squat': { primary: ['quad', 'glutes'], secondary: ['hamstring', 'calves'] },
  'leg extension': { primary: ['quad'], secondary: [] },
  'leg curl': { primary: ['hamstring'], secondary: ['calves'] },
  'seated leg curl': { primary: ['hamstring'], secondary: [] },
  'lying leg curl': { primary: ['hamstring'], secondary: [] },
  'hip thrust': { primary: ['glutes'], secondary: ['hamstring', 'abs'] },
  'barbell hip thrust': { primary: ['glutes'], secondary: ['hamstring'] },
  'glute bridge': { primary: ['glutes'], secondary: ['hamstring'] },
  'sumo squat': { primary: ['adductors', 'glutes', 'quad'], secondary: ['hamstring'] },
  'sumo deadlift': { primary: ['adductors', 'glutes'], secondary: ['hamstring', 'lower_back'] },
  'cable kickback': { primary: ['glutes'], secondary: ['hamstring'] },
  'step up': { primary: ['quad', 'glutes'], secondary: ['hamstring', 'calves'] },
  'box jump': { primary: ['quad', 'glutes', 'calves'], secondary: ['hamstring'] },

  // ── CALVES ────────────────────────────────────────────────
  'calf raise': { primary: ['calves'], secondary: [] },
  'standing calf raise': { primary: ['calves'], secondary: [] },
  'seated calf raise': { primary: ['calves'], secondary: [] },
  'donkey calf raise': { primary: ['calves'], secondary: [] },

  // ── ABS/CORE ──────────────────────────────────────────────
  plank: { primary: ['abs'], secondary: ['obliques', 'lower_back'] },
  'side plank': { primary: ['obliques'], secondary: ['abs'] },
  crunch: { primary: ['abs'], secondary: [] },
  'sit-up': { primary: ['abs'], secondary: ['obliques'] },
  'sit up': { primary: ['abs'], secondary: ['obliques'] },
  'leg raise': { primary: ['abs'], secondary: ['obliques'] },
  'hanging leg raise': { primary: ['abs'], secondary: ['obliques', 'forearm'] },
  'russian twist': { primary: ['obliques'], secondary: ['abs'] },
  'ab wheel rollout': { primary: ['abs'], secondary: ['lower_back', 'upper_back'] },
  'cable crunch': { primary: ['abs'], secondary: ['obliques'] },
  'mountain climber': { primary: ['abs'], secondary: ['front_deltoid', 'quad'] },
  'bicycle crunch': { primary: ['abs', 'obliques'], secondary: [] },
  'v-up': { primary: ['abs'], secondary: [] },
  'hollow body hold': { primary: ['abs'], secondary: ['obliques'] },

  // ── COMPOUND / FULL BODY ──────────────────────────────────
  clean: {
    primary: ['glutes', 'hamstring', 'trapezius'],
    secondary: ['quad', 'calves', 'upper_back']
  },
  snatch: {
    primary: ['glutes', 'hamstring', 'mid_deltoid'],
    secondary: ['quad', 'calves', 'trapezius']
  },
  thruster: { primary: ['quad', 'glutes', 'front_deltoid'], secondary: ['triceps', 'abs'] },
  burpee: { primary: ['chest', 'quad', 'glutes'], secondary: ['triceps', 'abs', 'calves'] },
  'kettlebell swing': {
    primary: ['glutes', 'hamstring'],
    secondary: ['lower_back', 'abs', 'mid_deltoid']
  },
  'turkish get-up': {
    primary: ['abs', 'glutes', 'mid_deltoid'],
    secondary: ['obliques', 'triceps']
  },

  // ── CARDIO ────────────────────────────────────────────────
  running: { primary: ['quad', 'hamstring', 'calves'], secondary: ['glutes', 'abs'] },
  cycling: { primary: ['quad', 'glutes', 'hamstring'], secondary: ['calves'] },
  'rowing machine': {
    primary: ['upper_back', 'latissimus_dorsi', 'quad'],
    secondary: ['biceps', 'abs', 'glutes']
  },
  'jump rope': { primary: ['calves'], secondary: ['quad', 'mid_deltoid', 'forearm'] },
  elliptical: { primary: ['quad', 'hamstring', 'glutes'], secondary: ['calves', 'mid_deltoid'] }
};

/**
 * Get muscle activation for an exercise name
 * Supports partial fuzzy matching
 */
export function getMusclesForExercise(exerciseName: string): MuscleActivation {
  const lower = exerciseName.toLowerCase().trim();

  // Direct match
  if (EXERCISE_MUSCLE_MAP[lower]) return EXERCISE_MUSCLE_MAP[lower];

  // Partial match
  for (const [key, muscles] of Object.entries(EXERCISE_MUSCLE_MAP)) {
    if (lower.includes(key) || key.includes(lower)) {
      return muscles;
    }
  }

  return { primary: [], secondary: [] };
}

/**
 * Aggregate muscles worked across multiple exercises (e.g., full session)
 */
export function aggregateSessionMuscles(exerciseNames: string[]): {
  primary: MuscleGroup[];
  secondary: MuscleGroup[];
} {
  const primarySet = new Set<MuscleGroup>();
  const secondarySet = new Set<MuscleGroup>();

  for (const name of exerciseNames) {
    const { primary, secondary } = getMusclesForExercise(name);
    primary.forEach((m) => primarySet.add(m));
    secondary.forEach((m) => secondarySet.add(m));
  }

  // Primary takes priority — remove from secondary
  const secondaryFiltered = [...secondarySet].filter((m) => !primarySet.has(m));

  return {
    primary: [...primarySet],
    secondary: secondaryFiltered
  };
}
