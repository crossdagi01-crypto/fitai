import { generateJSONWithFallback } from './ai-service';

export interface TrainingExercise {
  exerciseName: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  sets: number;
  repsTarget: string;
  restSeconds: number;
  tempo: string;
  notes: string | null;
}

export interface TrainingSession {
  weekNumber: number;
  dayOfWeek: number; // 1=Mon, 7=Sun
  sessionType: string;
  durationMin: number;
  intensityLevel: 'HIGH' | 'MODERATE' | 'LOW';
  estimatedKcalBurn: number;
  exercises: TrainingExercise[];
  warmupNotes: string;
  cooldownNotes: string;
}

export interface GeneratedTrainingProgram {
  programName: string;
  totalWeeks: number;
  goal: string;
  sessions: TrainingSession[];
  generalNotes: string;
}

export interface TrainingProgramInput {
  userName: string;
  goal: string;
  experience: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  daysPerWeek: number;
  location: string;
  equipment: string[];
  injuries: string;
  preferredTime: string;
  weightKg: number;
}

const SESSION_SPLITS: Record<string, Record<number, string[]>> = {
  MUSCLE_GAIN: {
    3: ['PUSH', 'PULL', 'LEGS'],
    4: ['PUSH', 'PULL', 'LEGS', 'FULL_BODY'],
    5: ['CHEST', 'BACK', 'SHOULDERS', 'LEGS', 'ARMS'],
    6: ['PUSH', 'PULL', 'LEGS', 'PUSH', 'PULL', 'LEGS']
  },
  WEIGHT_LOSS: {
    3: ['FULL_BODY', 'CARDIO', 'FULL_BODY'],
    4: ['UPPER', 'LOWER', 'HIIT', 'FULL_BODY'],
    5: ['UPPER', 'LOWER', 'HIIT', 'UPPER', 'LOWER'],
    6: ['FULL_BODY', 'CARDIO', 'FULL_BODY', 'HIIT', 'FULL_BODY', 'CARDIO']
  },
  HEALTHY: {
    3: ['FULL_BODY', 'CARDIO', 'FULL_BODY'],
    4: ['UPPER', 'LOWER', 'CARDIO', 'FULL_BODY'],
    5: ['FULL_BODY', 'UPPER', 'LOWER', 'CARDIO', 'FULL_BODY']
  },
  WEIGHT_GAIN: {
    3: ['PUSH', 'PULL', 'LEGS'],
    4: ['UPPER', 'LOWER', 'PUSH', 'PULL'],
    5: ['CHEST', 'BACK', 'SHOULDERS', 'LEGS', 'ARMS']
  }
};

/**
 * Generate a 4-week training program using Gemini 2.5 Flash with fallback
 */
export async function generateTrainingProgram(
  userId: string,
  input: TrainingProgramInput
): Promise<GeneratedTrainingProgram & { provider: string; model: string }> {
  const splits = SESSION_SPLITS[input.goal]?.[input.daysPerWeek] ?? SESSION_SPLITS.HEALTHY[3];

  const daysText = splits.join(', ');
  const isGym = input.location === 'GYM' || input.location === 'MIXED';

  const prompt = `
Generate a 4-week progressive overload training program for a fitness app client. Return ONLY valid JSON.

CLIENT PROFILE:
- Name: ${input.userName}
- Goal: ${input.goal}
- Experience: ${input.experience}
- Training days/week: ${input.daysPerWeek} (${daysText})
- Location: ${input.location}
- Equipment: ${input.equipment.length ? input.equipment.join(', ') : isGym ? 'Full gym' : 'Bodyweight only'}
- Injuries/limitations: ${input.injuries || 'None'}
- Preferred workout time: ${input.preferredTime}
- Body weight: ${input.weightKg}kg

SPLIT: ${daysText}

Return this exact JSON structure:
{
  "programName": "<creative program name>",
  "totalWeeks": 4,
  "goal": "${input.goal}",
  "generalNotes": "<overall program philosophy and progression notes>",
  "sessions": [
    {
      "weekNumber": <1-4>,
      "dayOfWeek": <1-7, where 1=Monday>,
      "sessionType": "<${splits.join('|')}>",
      "durationMin": <45-75>,
      "intensityLevel": "<HIGH for heavy legs/back/deadlifts, MODERATE for standard accessory splits, LOW for active rest/cardio/deload>",
      "estimatedKcalBurn": <estimated active calorie expenditure e.g. 250-500>,
      "warmupNotes": "<5-10 min warmup description>",
      "cooldownNotes": "<5 min cooldown description>",
      "exercises": [
        {
          "exerciseName": "<specific exercise name>",
          "primaryMuscles": ["<muscle1>", "<muscle2>"],
          "secondaryMuscles": ["<muscle3>"],
          "sets": <number 2-5>,
          "repsTarget": "<e.g. 8-12 or 30sec or AMRAP>",
          "restSeconds": <60-180>,
          "tempo": "<e.g. 2-0-2-0 or controlled>",
          "notes": "<form cues or null>"
        }
      ]
    }
  ]
}

REQUIREMENTS:
- Generate exactly ${input.daysPerWeek * 4} sessions (${input.daysPerWeek} per week × 4 weeks)
- Apply progressive overload: increase reps or sets week over week
- Week 1: Foundation, Week 2: Build, Week 3: Peak, Week 4: Deload (reduce volume 40%)
- Each session should have 4-8 exercises
- ${input.experience === 'BEGINNER' ? 'Use simple compound movements, avoid Olympic lifts' : ''}
- ${!isGym ? 'Use bodyweight/resistance band exercises only' : 'Include barbell, dumbbell, and machine exercises'}
- Assign day 1 to Monday (dayOfWeek=1), day 2 to ${input.daysPerWeek >= 2 ? 'Wednesday' : 'Monday'} (dayOfWeek=${input.daysPerWeek >= 2 ? '3' : '1'}), etc.
`;

  const result = await generateJSONWithFallback<GeneratedTrainingProgram>({
    userId,
    taskType: 'TRAINING_PROGRAM',
    prompt
  });

  return {
    ...result.data,
    provider: result.provider,
    model: result.model
  };
}
