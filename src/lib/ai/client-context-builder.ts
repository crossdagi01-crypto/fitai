/**
 * FitLife AI — Client Context Builder
 *
 * Fetches and assembles the complete client profile needed to build
 * a personalised Gemini system prompt. Results are cached per-user
 * for 5 minutes to avoid N+1 DB queries on every AI call.
 *
 * The ClientContext is a rich, computed snapshot of:
 *   - Identity (name, plan, role)
 *   - Physical profile (age, sex, BMI, goals, experience)
 *   - Nutrition targets & dietary preferences
 *   - Coach assignment & AI personalisation settings
 *   - Progress context (streak, weight trend, adherence)
 */

import { prisma } from '@/lib/prisma';
import type {
  ActivityLevel,
  ExperienceLevel,
  GoalType,
  Sex,
  SubscriptionPlan,
  UserRole
} from '@prisma/client';

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

export type PersonaStyle = 'technical' | 'motivational' | 'clinical' | 'friendly';
export type VerbosityLevel = 'concise' | 'detailed' | 'comprehensive';
export type WeightTrend = 'gaining' | 'losing' | 'stable';
export type FitnessAge = 'novice' | 'intermediate' | 'veteran';

export interface ClientContext {
  // ── Identity
  userId: string;
  userName: string;
  userPlan: SubscriptionPlan;
  userRole: UserRole;

  // ── Physical Profile
  age: number | null;
  sex: Sex | null;
  weightKg: number | null;
  heightCm: number | null;
  bmi: number | null;
  goal: GoalType | null;
  activityLevel: ActivityLevel | null;
  experience: ExperienceLevel | null;
  injuries: string | null;

  // ── Nutrition
  targetKcal: number | null;
  targetProteinG: number | null;
  targetCarbsG: number | null;
  targetFatG: number | null;
  dietaryRestrictions: string[];
  allergies: string[];
  preferredCuisines: string[];
  mealCount: number;

  // ── Coach & AI Prefs
  coachId: string | null;
  coachName: string | null;
  personaStyle: PersonaStyle | null;
  responseLanguage: string;
  verbosityLevel: VerbosityLevel;
  geminiModelTierOverride: string | null;
  systemPromptOverride: string | null;

  // ── Progress Context
  currentStreak: number;
  totalWorkouts: number;
  recentWeightTrend: WeightTrend | null;
  adherenceScore: number | null;

  // ── Computed Labels
  fitnessAge: FitnessAge;
  motivationalContext: string;
  bmiCategory: string | null;
}

// ─────────────────────────────────────────────────────────
// In-Memory LRU Cache
// ─────────────────────────────────────────────────────────

interface CacheEntry {
  context: ClientContext;
  fetchedAt: number;
}

const CACHE_TTL_MS = 5 * 60 * 1_000; // 5 minutes
const contextCache = new Map<string, CacheEntry>();

// ─────────────────────────────────────────────────────────
// BMI Helpers
// ─────────────────────────────────────────────────────────

function computeBMI(weightKg: number | null, heightCm: number | null): number | null {
  if (!weightKg || !heightCm || heightCm === 0) return null;
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

function classifyBMI(bmi: number | null): string | null {
  if (bmi === null) return null;
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25.0) return 'normal weight';
  if (bmi < 30.0) return 'overweight';
  if (bmi < 35.0) return 'obese (class I)';
  return 'severely obese (class II+)';
}

// ─────────────────────────────────────────────────────────
// Nutrition Target Helpers
// ─────────────────────────────────────────────────────────

/**
 * Compute macros from TDEE + goal adjustment.
 * TDEE is stored in UserProfile; adjust by goal.
 */
function computeTargets(
  tdee: number | null,
  goal: GoalType | null
): { kcal: number | null; proteinG: number | null; carbsG: number | null; fatG: number | null } {
  if (!tdee) return { kcal: null, proteinG: null, carbsG: null, fatG: null };

  let kcal = tdee;
  switch (goal) {
    case 'WEIGHT_LOSS':
      kcal = Math.round(tdee * 0.8);
      break; // 20% deficit
    case 'WEIGHT_GAIN':
      kcal = Math.round(tdee * 1.15);
      break; // 15% surplus
    case 'MUSCLE_GAIN':
      kcal = Math.round(tdee * 1.1);
      break; // 10% lean bulk
    default:
      kcal = tdee; // HEALTHY
  }

  // Macro split: 30% protein, 40% carbs, 30% fat
  const proteinG = Math.round((kcal * 0.3) / 4);
  const carbsG = Math.round((kcal * 0.4) / 4);
  const fatG = Math.round((kcal * 0.3) / 9);

  return { kcal, proteinG, carbsG, fatG };
}

// ─────────────────────────────────────────────────────────
// Progress Helpers
// ─────────────────────────────────────────────────────────

function computeWeightTrend(
  logs: Array<{ weightKg: number | null; loggedAt: Date }>
): WeightTrend | null {
  const withWeight = logs.filter((l) => l.weightKg !== null).slice(-5);
  if (withWeight.length < 2) return null;

  const first = withWeight[0].weightKg!;
  const last = withWeight[withWeight.length - 1].weightKg!;
  const delta = last - first;

  if (delta > 0.5) return 'gaining';
  if (delta < -0.5) return 'losing';
  return 'stable';
}

function computeFitnessAge(
  totalWorkouts: number,
  experienceLevel: ExperienceLevel | null
): FitnessAge {
  if (totalWorkouts >= 100 || experienceLevel === 'ADVANCED') return 'veteran';
  if (totalWorkouts >= 20 || experienceLevel === 'INTERMEDIATE') return 'intermediate';
  return 'novice';
}

function buildMotivationalContext(
  streak: number,
  totalWorkouts: number,
  plan: SubscriptionPlan
): string {
  const parts: string[] = [];

  if (streak >= 30) parts.push(`on an incredible ${streak}-day streak`);
  else if (streak >= 14) parts.push(`on a strong ${streak}-day streak`);
  else if (streak >= 7) parts.push(`on a ${streak}-day streak`);
  else if (streak >= 1) parts.push(`${streak} days into their current streak`);
  else parts.push('just getting started (no active streak)');

  if (totalWorkouts >= 100) parts.push(`a veteran with ${totalWorkouts} total workouts`);
  else if (totalWorkouts >= 10) parts.push(`${totalWorkouts} workouts completed`);
  else if (totalWorkouts > 0) parts.push(`only ${totalWorkouts} workouts so far — just beginning`);

  if (plan === 'ELITE') parts.push('on the Elite plan — give them the best experience');
  else if (plan === 'PRO') parts.push('on the Pro plan');

  return parts.join(', ');
}

// ─────────────────────────────────────────────────────────
// Main Builder
// ─────────────────────────────────────────────────────────

/**
 * Build the complete ClientContext for a user.
 * Results are cached for 5 minutes — call invalidateContextCache() to bust.
 */
export async function buildClientContext(userId: string): Promise<ClientContext> {
  // Check cache first
  const cached = contextCache.get(userId);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.context;
  }

  // Single query fetching all required relations
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      plan: true,
      role: true,
      profile: {
        select: {
          age: true,
          sex: true,
          weightKg: true,
          heightCm: true,
          goal: true,
          activityLevel: true,
          experience: true,
          injuries: true,
          tdee: true,
          currentStreak: true,
          totalWorkouts: true,
          trainingDaysPerWeek: true
        }
      },
      dietary: {
        select: {
          restrictions: true,
          allergies: true,
          cuisines: true,
          mealCount: true
        }
      },
      coachAssignment: {
        select: { coachId: true }
      },
      aiPreference: {
        select: {
          personaStyle: true,
          responseLanguage: true,
          verbosityLevel: true,
          geminiModelTierOverride: true,
          systemPromptOverride: true
        }
      },
      progressLogs: {
        orderBy: { loggedAt: 'desc' },
        take: 7,
        select: { weightKg: true, loggedAt: true }
      }
    }
  });

  const profile = user.profile;
  const dietary = user.dietary;
  const aiPref = user.aiPreference;

  // ── Derived values ─────────────────────────────────────
  const bmi = computeBMI(profile?.weightKg ?? null, profile?.heightCm ?? null);
  const targets = computeTargets(profile?.tdee ?? null, profile?.goal ?? null);
  const weightTrend = computeWeightTrend(user.progressLogs ?? []);
  const totalWorkouts = profile?.totalWorkouts ?? 0;
  const currentStreak = profile?.currentStreak ?? 0;
  const fitnessAge = computeFitnessAge(totalWorkouts, profile?.experience ?? null);
  const motivationalContext = buildMotivationalContext(currentStreak, totalWorkouts, user.plan);

  // ── Resolve coach name ──────────────────────────────────
  const coachId = user.coachAssignment?.coachId ?? null;
  let coachName: string | null = null;
  if (coachId) {
    const COACH_NAMES: Record<string, string> = {
      'coach-sarah': 'Sarah Mitchell',
      'coach-james': 'James Okafor'
    };
    coachName = COACH_NAMES[coachId] ?? coachId;
  }

  const context: ClientContext = {
    // Identity
    userId: user.id,
    userName: user.name?.split(' ')[0] ?? 'there', // first name
    userPlan: user.plan,
    userRole: user.role,

    // Physical
    age: profile?.age ?? null,
    sex: profile?.sex ?? null,
    weightKg: profile?.weightKg ?? null,
    heightCm: profile?.heightCm ?? null,
    bmi,
    goal: profile?.goal ?? null,
    activityLevel: profile?.activityLevel ?? null,
    experience: profile?.experience ?? null,
    injuries: profile?.injuries ?? null,

    // Nutrition
    targetKcal: targets.kcal,
    targetProteinG: targets.proteinG,
    targetCarbsG: targets.carbsG,
    targetFatG: targets.fatG,
    dietaryRestrictions: dietary?.restrictions ?? [],
    allergies: dietary?.allergies ?? [],
    preferredCuisines: dietary?.cuisines ?? [],
    mealCount: dietary?.mealCount ?? 3,

    // Coach & AI Prefs
    coachId,
    coachName,
    personaStyle: (aiPref?.personaStyle as PersonaStyle | null) ?? null,
    responseLanguage: aiPref?.responseLanguage ?? 'en',
    verbosityLevel: (aiPref?.verbosityLevel as VerbosityLevel) ?? 'detailed',
    geminiModelTierOverride: aiPref?.geminiModelTierOverride ?? null,
    systemPromptOverride: aiPref?.systemPromptOverride ?? null,

    // Progress
    currentStreak,
    totalWorkouts,
    recentWeightTrend: weightTrend,
    adherenceScore: null, // computed separately when needed

    // Computed
    fitnessAge,
    motivationalContext,
    bmiCategory: classifyBMI(bmi)
  };

  // Store in cache
  contextCache.set(userId, { context, fetchedAt: Date.now() });

  return context;
}

/**
 * Invalidate the cache for a user (call after profile updates).
 */
export function invalidateContextCache(userId: string): void {
  contextCache.delete(userId);
}

/**
 * Clear the entire cache (for tests / server restart).
 */
export function clearContextCache(): void {
  contextCache.clear();
}
