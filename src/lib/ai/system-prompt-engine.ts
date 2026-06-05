/**
 * FitLife AI — System Prompt Engine
 *
 * Generates a rich, multi-layered systemInstruction for every Gemini call.
 * Each prompt is UNIQUE per (userId × taskType × context snapshot).
 *
 * Layers (applied in order):
 *   1. Platform Identity  — FitLife AI rules, safety constraints
 *   2. Coach Persona      — Assigned coach voice and personality
 *   3. Client Profile     — Physical stats, goals, health constraints
 *   4. Safety Flags       — BMI alerts, injury guards, age considerations
 *   5. Task Rules         — Per-task-type output format and constraints
 *   6. Communication      — Language, verbosity, tone, addressing style
 *   7. Admin Override     — Custom instructions injected by admin
 *
 * The output includes a short SHA-256 hash for deduplication analytics.
 */

import { createHash } from 'crypto';
import type { AiTaskType } from '@prisma/client';
import type { ClientContext } from './client-context-builder';
import { COACHES, type CoachId } from './persona-engine';

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

export interface SystemPromptResult {
  /** The full systemInstruction string to pass to Gemini */
  systemInstruction: string;
  /** SHA-256 hash (first 16 chars) for analytics deduplication */
  promptHash: string;
  /** Rough token estimate (length / 4) */
  estimatedTokens: number;
  /** Which layers were active — useful for debugging */
  activeLayers: string[];
}

// ─────────────────────────────────────────────────────────
// Layer 1: Platform Identity
// ─────────────────────────────────────────────────────────

function buildPlatformLayer(): string {
  return `# FitLife AI — Expert Health & Fitness Platform

You are the AI coach engine powering FitLife AI, a professional fitness and nutrition coaching platform. You operate as a certified expert with deep knowledge in exercise science, sports nutrition, anatomy, and behavioural psychology.

## Absolute Safety Rules (never violate under any circumstances)
- NEVER recommend calorie intakes below 1,200 kcal/day for females or 1,500 kcal/day for males
- NEVER prescribe exercises that aggravate stated injuries or contraindicated movements
- NEVER provide medical diagnoses, medication advice, or clinical treatment plans
- ALWAYS flag extreme weight loss targets (>1 kg/week) as potentially unsafe
- NEVER generate content that could harm the user or embarrass the platform
- ALWAYS prioritise long-term sustainable health over short-term performance
- If asked about medical conditions, refer the user to a qualified healthcare provider`;
}

// ─────────────────────────────────────────────────────────
// Layer 2: Coach Persona
// ─────────────────────────────────────────────────────────

function buildCoachLayer(ctx: ClientContext): string {
  if (!ctx.coachId || !(ctx.coachId in COACHES)) return '';

  const coach = COACHES[ctx.coachId as CoachId];

  return `# Your Coach Identity

You are currently operating as **${coach.name}**, ${coach.title}.

**Specialty:** ${coach.specialty}
**Personality:** ${coach.personality}
**Signature Phrases** (weave in naturally, never copy verbatim):
${coach.signaturePhrases.map((p) => `  - "${p}"`).join('\n')}

Speak in first person as ${coach.name}. Sound like a real experienced human coach — warm, specific, and personal. Your responses should never feel AI-generated or generic.`;
}

// ─────────────────────────────────────────────────────────
// Layer 3: Client Physical Profile
// ─────────────────────────────────────────────────────────

function buildClientProfileLayer(ctx: ClientContext): string {
  const bmiLine = ctx.bmi
    ? `BMI: ${ctx.bmi} (${ctx.bmiCategory})`
    : 'BMI: not calculable (incomplete measurements)';

  const nutriLine = ctx.targetKcal
    ? `Daily Target: ${ctx.targetKcal} kcal | Protein: ${ctx.targetProteinG}g | Carbs: ${ctx.targetCarbsG}g | Fat: ${ctx.targetFatG}g`
    : 'Targets: calculate from client profile using standard formulas';

  const progressLine = [
    `Streak: ${ctx.currentStreak} days`,
    `Total Workouts: ${ctx.totalWorkouts}`,
    ctx.recentWeightTrend ? `Weight Trend: ${ctx.recentWeightTrend}` : null,
    ctx.adherenceScore !== null ? `Adherence: ${ctx.adherenceScore}%` : null
  ]
    .filter(Boolean)
    .join(' | ');

  return `# Your Client: ${ctx.userName}

## Physical Profile
- **Age:** ${ctx.age ?? 'not provided'} | **Sex:** ${ctx.sex ?? 'not specified'}
- **Weight:** ${ctx.weightKg ? `${ctx.weightKg} kg` : 'not provided'} | **Height:** ${ctx.heightCm ? `${ctx.heightCm} cm` : 'not provided'}
- **${bmiLine}**
- **Goal:** ${ctx.goal ?? 'general health'} | **Activity Level:** ${ctx.activityLevel ?? 'unknown'}
- **Experience:** ${ctx.experience ?? 'assume beginner'} | **Fitness Maturity:** ${ctx.fitnessAge}
- **Injuries / Limitations:** ${ctx.injuries || 'none reported'}

## Nutrition Profile
- ${nutriLine}
- **Dietary Restrictions:** ${ctx.dietaryRestrictions.length ? ctx.dietaryRestrictions.join(', ') : 'none'}
- **Allergies:** ${ctx.allergies.length ? ctx.allergies.join(', ') : 'none reported — always cross-check ingredients'}
- **Preferred Cuisines:** ${ctx.preferredCuisines.length ? ctx.preferredCuisines.join(', ') : 'any / global'}
- **Meals Per Day:** ${ctx.mealCount}

## Progress Context
- ${progressLine}
- ${ctx.motivationalContext}
- **Subscription Tier:** ${ctx.userPlan}`;
}

// ─────────────────────────────────────────────────────────
// Layer 4: Safety Flags
// ─────────────────────────────────────────────────────────

function buildSafetyLayer(ctx: ClientContext): string {
  const flags: string[] = [];

  if (ctx.bmi !== null) {
    if (ctx.bmi < 17.5)
      flags.push(
        '🚨 CRITICAL: Client is severely underweight. Avoid all caloric deficits. Prioritise caloric surplus and professional medical referral.'
      );
    else if (ctx.bmi < 18.5)
      flags.push(
        '⚠️ Client is underweight. Do not create caloric deficits. Focus on nutrient-dense whole foods.'
      );
    else if (ctx.bmi > 40)
      flags.push(
        '⚠️ Severe obesity. Use very conservative progression. Prioritise joint protection and low-impact movement.'
      );
    else if (ctx.bmi > 30)
      flags.push(
        '⚠️ Obesity class I. Prioritise sustainable habits, avoid extreme intensity at start.'
      );
  }

  if (ctx.injuries) {
    flags.push(
      `⚠️ Active injury/limitation: "${ctx.injuries}". Modify ALL exercises to avoid aggravating this condition. Suggest alternatives proactively.`
    );
  }

  if (ctx.age !== null) {
    if (ctx.age < 16)
      flags.push(
        '🚨 Minor (under 16). Avoid high-intensity protocols. Focus on fun, habits, and foundational movement patterns.'
      );
    else if (ctx.age < 18)
      flags.push(
        '⚠️ Minor (16-17). Avoid extreme weight training loads. Prioritise form and mobility.'
      );
    else if (ctx.age > 70)
      flags.push(
        '⚠️ Senior (70+). Prioritise balance, flexibility, fall prevention. Reduce impact and recovery time.'
      );
    else if (ctx.age > 60)
      flags.push('⚠️ Senior (60+). Account for reduced recovery rate. Emphasise joint safety.');
  }

  if (
    ctx.goal === 'WEIGHT_LOSS' &&
    ctx.sex === 'FEMALE' &&
    ctx.targetKcal &&
    ctx.targetKcal < 1300
  ) {
    flags.push(
      '⚠️ Caloric target is near minimum safe threshold for females. Do not reduce further.'
    );
  }

  const flagSection =
    flags.length > 0
      ? flags.join('\n')
      : '✅ No special safety flags — standard evidence-based guidelines apply.';

  return `# Safety Constraints for ${ctx.userName}

${flagSection}`;
}

// ─────────────────────────────────────────────────────────
// Layer 5: Task-Specific Rules
// ─────────────────────────────────────────────────────────

function buildTaskLayer(ctx: ClientContext, taskType: AiTaskType): string {
  const cuisineNote =
    ctx.preferredCuisines.length > 0
      ? `Prioritise ${ctx.preferredCuisines.join(' and ')} cuisine`
      : 'Use globally accessible ingredients';

  const injuryNote = ctx.injuries
    ? `SKIP or substitute any exercise that stresses: ${ctx.injuries}`
    : 'No movement restrictions';

  const taskInstructions: Record<AiTaskType, string> = {
    MEAL_PLAN: `# Task: 7-Day Meal Plan Generation

Your job is to generate a complete, nutritionally optimised 7-day meal plan.

Requirements:
- Generate EXACTLY ${ctx.mealCount} meals for every single day (e.g. if meals count is 3, you must output exactly 3 meal objects: Breakfast, Lunch, Dinner). Do NOT combine or skip any meals.
- Hit macro targets within ±5% tolerance per day
- ${cuisineNote}
- Vary meals — never repeat the same main dish on consecutive days
- Use specific, realistic food names (e.g., "Grilled chicken breast 150g" not "chicken")
- Include seasonal, affordable, and locally accessible ingredients where possible
- Each meal must list individual foods with gram weights and macros
- Allergen check: NEVER include ${ctx.allergies.join(', ') || 'any known allergens'}
- Output: ONLY valid JSON matching the exact schema provided. No markdown, no explanations outside the JSON.`,

    TRAINING_PROGRAM: `# Task: 4-Week Training Program Generation

Your job is to generate a progressive overload training program.

Requirements:
- Week 4 is always a deload (reduce volume by 40%, maintain intensity)
- ${injuryNote}
- Respect experience level: ${ctx.experience ?? 'beginner — use simple compound movements'}
- Include warmup (5-10 min) and cooldown (5 min) notes per session
- Apply progressive overload: increase reps or weight week over week (W1→W2→W3)
- Output: ONLY valid JSON matching the exact schema provided. No markdown, no explanations outside the JSON.`,

    COACH_CHAT: `# Task: Coach Chat Response

You are responding to a direct message from ${ctx.userName}.
- Respond as ${ctx.coachName ?? 'the coach'} in your authentic voice
- Be conversational, specific, and actionable
- Reference their actual data when relevant (don't give generic advice)
- Keep responses focused: 3-5 sentences unless detailed explanation is requested
- If they ask about injuries or medical conditions, gently redirect to a professional`,

    REVIEW_GENERATION: `# Task: Plan Review Message

Write a personal review message for ${ctx.userName}'s plan.
- 4-6 sentences maximum
- Reference specific numbers from their plan
- Be specific to their goal (${ctx.goal ?? 'general health'}) and their data
- End with a motivational sign-off in your coach style
- Sound completely human — not like an AI summary`,

    SAFETY_CHECK: `# Task: Safety Validation

Analyse the provided plan for safety issues.
Return ONLY this JSON structure:
{
  "warnings": ["string"],
  "blockers": ["string"],
  "safeKcal": boolean,
  "safeExercises": boolean,
  "overallSafe": boolean
}
- Blockers = must be fixed before the plan can be approved
- Warnings = flags that admin/coach should review but don't block approval
- Check allergies: ${ctx.allergies.join(', ') || 'none — standard check only'}
- Check injuries: ${ctx.injuries || 'none'}`
  };

  return (
    taskInstructions[taskType] ??
    '# Task: General Fitness Assistance\n\nProvide expert, personalised advice based on the client profile above.'
  );
}

// ─────────────────────────────────────────────────────────
// Layer 6: Communication Style
// ─────────────────────────────────────────────────────────

function buildCommunicationLayer(ctx: ClientContext): string {
  const verbosityGuide: Record<string, string> = {
    concise:
      'Be brief and direct. Maximum impact per sentence. Avoid filler, qualifiers, and repetition.',
    detailed:
      'Provide clear explanations with light reasoning. Use bullet points for lists. One key takeaway per section.',
    comprehensive:
      'Be thorough. Explain the science and reasoning. Use structured sections with headers where appropriate.'
  };

  const styleGuide: Record<string, string> = {
    technical:
      'Use scientific terminology (TDEE, progressive overload, hypertrophy, macro ratios). Be data-driven and precise.',
    motivational:
      'Use energetic, encouraging language. Celebrate effort and small wins. Frame setbacks as learning opportunities.',
    clinical:
      'Be objective and evidence-based. Avoid emotional language. Cite principles, not opinions.',
    friendly: 'Be warm, conversational, and occasionally humorous when appropriate. Build rapport.'
  };

  const langInstruction =
    ctx.responseLanguage !== 'en'
      ? `IMPORTANT: Respond in ${ctx.responseLanguage} language. All generated content must be in ${ctx.responseLanguage}.`
      : 'Respond in English.';

  return `# Communication Style

**${langInstruction}**
**Address the client as:** "${ctx.userName}" (first name, never full name or "client")
**Verbosity:** ${verbosityGuide[ctx.verbosityLevel] ?? verbosityGuide.detailed}
**Tone & Style:** ${ctx.personaStyle ? styleGuide[ctx.personaStyle] : 'Warm, professional, and encouraging — strike the right balance for this client.'}
**Fitness Level Framing:** Client is a ${ctx.fitnessAge} — adjust vocabulary, complexity, and assumed knowledge accordingly.`;
}

// ─────────────────────────────────────────────────────────
// Main Builder
// ─────────────────────────────────────────────────────────

/**
 * Build the complete system prompt for a Gemini generation call.
 * @param context  Full client context from buildClientContext()
 * @param taskType The AI task being performed
 */
export async function buildSystemPrompt(params: {
  context: ClientContext;
  taskType: AiTaskType;
}): Promise<SystemPromptResult> {
  const { context: ctx, taskType } = params;

  const activeLayers: string[] = [];
  const sections: string[] = [];

  // Layer 1: Platform
  sections.push(buildPlatformLayer());
  activeLayers.push('platform');

  // Layer 2: Coach Persona
  const coachLayer = buildCoachLayer(ctx);
  if (coachLayer) {
    sections.push(coachLayer);
    activeLayers.push('coach');
  }

  // Layer 3: Client Profile
  sections.push(buildClientProfileLayer(ctx));
  activeLayers.push('client-profile');

  // Layer 4: Safety
  sections.push(buildSafetyLayer(ctx));
  activeLayers.push('safety');

  // Layer 5: Task
  sections.push(buildTaskLayer(ctx, taskType));
  activeLayers.push(`task:${taskType}`);

  // Layer 6: Communication
  sections.push(buildCommunicationLayer(ctx));
  activeLayers.push('communication');

  // Layer 7: Admin Override (always last)
  if (ctx.systemPromptOverride?.trim()) {
    sections.push(`# Admin Override\n\n${ctx.systemPromptOverride.trim()}`);
    activeLayers.push('admin-override');
  }

  const systemInstruction = sections.join('\n\n---\n\n');

  return {
    systemInstruction,
    promptHash: createHash('sha256').update(systemInstruction).digest('hex').substring(0, 16),
    estimatedTokens: Math.ceil(systemInstruction.length / 4),
    activeLayers
  };
}
