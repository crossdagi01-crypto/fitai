/**
 * FitLife AI — Gemini System Prompt Preview Script
 *
 * Usage (from project root):
 *   npx tsx scripts/test-system-prompt.ts --userId=<cuid>
 *   npx tsx scripts/test-system-prompt.ts --userId=<cuid> --task=COACH_CHAT
 *
 * Prints the exact systemInstruction that Gemini would receive,
 * plus the model routing decision, without making any API call.
 *
 * Requires DATABASE_URL and GEMINI_API_KEY_1 to be set in .env.local
 */

import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local before any imports that read process.env
config({ path: resolve(process.cwd(), '.env.local') });
config({ path: resolve(process.cwd(), '.env') });

import { buildClientContext } from '../src/lib/ai/client-context-builder';
import { buildSystemPrompt } from '../src/lib/ai/system-prompt-engine';
import { selectModel } from '../src/lib/ai/gemini-model-router';
import type { AiTaskType } from '@prisma/client';

const VALID_TASKS: AiTaskType[] = [
  'MEAL_PLAN',
  'TRAINING_PROGRAM',
  'COACH_CHAT',
  'REVIEW_GENERATION',
  'SAFETY_CHECK',
];

async function main() {
  // Parse args
  const args = process.argv.slice(2);
  const userIdArg = args.find((a) => a.startsWith('--userId='))?.split('=')[1];
  const taskArg   = args.find((a) => a.startsWith('--task='))?.split('=')[1] as AiTaskType | undefined;

  if (!userIdArg) {
    console.error('Usage: npx tsx scripts/test-system-prompt.ts --userId=<cuid> [--task=MEAL_PLAN]');
    process.exit(1);
  }

  const taskType: AiTaskType = taskArg && VALID_TASKS.includes(taskArg) ? taskArg : 'MEAL_PLAN';

  console.log('\n='.repeat(60));
  console.log(`  FitLife AI — System Prompt Preview`);
  console.log('='.repeat(60));
  console.log(`  User ID  : ${userIdArg}`);
  console.log(`  Task Type: ${taskType}`);
  console.log('='.repeat(60));

  // Build context
  console.log('\n📦 Fetching client context...');
  const context = await buildClientContext(userIdArg);

  console.log('\n👤 Client Summary:');
  console.log(`  Name       : ${context.userName}`);
  console.log(`  Plan       : ${context.userPlan}`);
  console.log(`  Goal       : ${context.goal ?? 'not set'}`);
  console.log(`  Experience : ${context.experience ?? 'not set'}`);
  console.log(`  Coach      : ${context.coachName ?? 'not assigned'} (${context.coachId ?? 'none'})`);
  console.log(`  BMI        : ${context.bmi ?? 'N/A'} — ${context.bmiCategory ?? 'N/A'}`);
  console.log(`  Language   : ${context.responseLanguage}`);
  console.log(`  Verbosity  : ${context.verbosityLevel}`);
  console.log(`  Persona    : ${context.personaStyle ?? 'default'}`);
  console.log(`  Streak     : ${context.currentStreak} days`);
  console.log(`  Workouts   : ${context.totalWorkouts}`);
  console.log(`  Fitness Age: ${context.fitnessAge}`);
  console.log(`  Override   : ${context.systemPromptOverride ? '✅ YES' : '❌ none'}`);

  // Model routing
  const model = selectModel({
    taskType,
    userPlan: context.userPlan,
    modelTierOverride: context.geminiModelTierOverride,
  });

  console.log('\n🤖 Model Selection:');
  console.log(`  Tier  : ${model.tier}`);
  console.log(`  Model : ${model.modelName}`);
  console.log(`  Reason: ${model.reason}`);

  // Build system prompt
  console.log('\n🧠 Building system prompt...');
  const result = await buildSystemPrompt({ context, taskType });

  console.log('\n📋 System Prompt Details:');
  console.log(`  Hash            : ${result.promptHash}`);
  console.log(`  Est. tokens     : ~${result.estimatedTokens}`);
  console.log(`  Active layers   : ${result.activeLayers.join(' → ')}`);
  console.log(`  Total chars     : ${result.systemInstruction.length}`);

  console.log('\n' + '─'.repeat(60));
  console.log('  SYSTEM INSTRUCTION:');
  console.log('─'.repeat(60));
  console.log(result.systemInstruction);
  console.log('─'.repeat(60));
  console.log('\n✅ Preview complete. No API call was made.\n');

  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
