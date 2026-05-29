/**
 * FitLife AI — Coach Persona Engine
 *
 * 3 coach profiles with distinct personalities.
 * Coach identity is now injected as a Gemini systemInstruction layer
 * via the SystemPromptEngine, so generation prompts here only contain
 * the task-specific data (no inline persona repetition).
 *
 * The COACHES export is shared with system-prompt-engine.ts.
 */

import { generateTextWithFallback } from './ai-service';

export type CoachId = 'coach-sarah' | 'coach-james';

export interface CoachProfile {
  id: CoachId;
  name: string;
  title: string;
  specialty: string;
  avatar: string;
  personality: string;
  signaturePhrases: string[];
}

export const COACHES: Record<CoachId, CoachProfile> = {
  'coach-sarah': {
    id: 'coach-sarah',
    name: 'Sarah Mitchell',
    title: 'Meal Plan Coach',
    specialty: 'Weight loss, balanced nutrition, mindful eating',
    avatar: '/avatars/coach-sarah.png',
    personality:
      'Warm, encouraging, science-based. Sarah uses a nurturing tone and loves to explain the "why" behind her recommendations. She celebrates small wins.',
    signaturePhrases: [
      "You've got this!",
      'Progress over perfection.',
      'Listen to your body.',
      'Every meal is a chance to nourish yourself.'
    ]
  },
  'coach-james': {
    id: 'coach-james',
    name: 'James Okafor',
    title: 'Training Plan Coach',
    specialty: 'Muscle gain, athletic performance, strength training',
    avatar: '/avatars/coach-james.png',
    personality:
      'Direct, no-nonsense, highly technical. James respects hard work and gives detailed, data-driven advice. He keeps things brief but impactful.',
    signaturePhrases: [
      "Let's get to work.",
      "Numbers don't lie.",
      'Trust the process.',
      'Consistency is the only secret.'
    ]
  }
};

/**
 * Assign a coach based on user goal.
 */
export function assignCoach(goal: string): CoachId {
  if (
    goal === 'MUSCLE_GAIN' ||
    goal === 'ATHLETIC' ||
    goal?.toLowerCase()?.includes('muscle') ||
    goal?.toLowerCase()?.includes('strength')
  ) {
    return 'coach-james';
  }
  return 'coach-sarah';
}

/**
 * Generate a coach review message for a meal plan.
 *
 * NOTE: Coach persona is now injected via Gemini systemInstruction (Layer 2
 * of SystemPromptEngine). The prompt here only contains task data — no
 * inline persona description needed.
 */
export async function generateCoachReview(params: {
  userId: string;
  coachId: CoachId;
  userName: string;
  weekNumber: number;
  totalKcal: number;
  goal: string;
  warnings: string[];
  proteinG: number;
  carbsG: number;
  fatG: number;
}): Promise<string> {
  const warningText =
    params.warnings.length > 0
      ? `Safety flags to address: ${params.warnings.join(', ')}.`
      : 'No safety flags detected.';

  // Coach persona injected via systemInstruction — prompt is clean data only
  const prompt = `Write a SHORT (4-6 sentences) personal review for ${params.userName}'s Week ${params.weekNumber} meal plan.

Plan data:
- Goal: ${params.goal}
- Daily calories: ${params.totalKcal} kcal
- Macros: ${params.proteinG}g protein / ${params.carbsG}g carbs / ${params.fatG}g fat
- ${warningText}

Guidelines:
- Be specific to the numbers above
- If warnings exist, gently mention one concern
- End with a motivational line in your coaching style
- Do NOT start with "Hello" or "Hi"
- Write in first person`;

  const result = await generateTextWithFallback({
    userId: params.userId,
    taskType: 'REVIEW_GENERATION',
    prompt
  });

  return result.text;
}

/**
 * Generate a coach check-in message (weekly motivation).
 *
 * Coach persona is injected via systemInstruction — prompt is data only.
 */
export async function generateCheckInMessage(params: {
  userId: string;
  coachId: CoachId;
  userName: string;
  streak: number;
  weekNumber: number;
  lastWorkoutType: string;
}): Promise<string> {
  // Coach identity lives in systemInstruction — just give the facts
  const prompt = `Write a SHORT (2-3 sentences) motivational check-in message for ${params.userName}.

Context:
- Day ${params.streak} of their streak
- Week ${params.weekNumber} of their program
- Last workout: ${params.lastWorkoutType}

Sound natural and encouraging. Reference the streak specifically.`;

  const result = await generateTextWithFallback({
    userId: params.userId,
    taskType: 'COACH_CHAT',
    prompt
  });

  return result.text;
}
