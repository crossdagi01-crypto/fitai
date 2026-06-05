/**
 * OpenRouter Integration for Advanced AI Training
 * Supports free models (Mistral, Llama, etc.) with automatic fallback
 * Lifetime free usage tracking and cost optimization
 */

import { prisma } from '@/lib/prisma';

export interface OpenRouterModel {
  id: string;
  name: string;
  pricing: {
    prompt: number; // per 1M tokens
    completion: number; // per 1M tokens
  };
  isFree: boolean;
  contextWindow: number;
  description: string;
}

// Free models available on OpenRouter (lifetime free)
export const FREE_MODELS: OpenRouterModel[] = [
  {
    id: 'mistralai/mistral-7b-instruct',
    name: 'Mistral 7B Instruct',
    pricing: { prompt: 0, completion: 0 },
    isFree: true,
    contextWindow: 32000,
    description: 'Fast, accurate, and free. Best for meal plans and training programs.'
  },
  {
    id: 'meta-llama/llama-2-70b-chat',
    name: 'Llama 2 70B Chat',
    pricing: { prompt: 0, completion: 0 },
    isFree: true,
    contextWindow: 4096,
    description: 'Powerful open-source model. Great for complex reasoning.'
  },
  {
    id: 'nousresearch/nous-hermes-2-mixtral-8x7b-dpo',
    name: 'Nous Hermes 2 Mixtral',
    pricing: { prompt: 0, completion: 0 },
    isFree: true,
    contextWindow: 32000,
    description: 'Excellent for instruction following and reasoning.'
  },
  {
    id: 'openchat/openchat-3.5-1210',
    name: 'OpenChat 3.5',
    pricing: { prompt: 0, completion: 0 },
    isFree: true,
    contextWindow: 8192,
    description: 'Fast and efficient. Good for quick responses.'
  }
];

// Premium models (fallback if needed)
export const PREMIUM_MODELS: OpenRouterModel[] = [
  {
    id: 'openai/gpt-4-turbo-preview',
    name: 'GPT-4 Turbo',
    pricing: { prompt: 10, completion: 30 },
    isFree: false,
    contextWindow: 128000,
    description: 'Most capable model. Use for complex analysis.'
  },
  {
    id: 'anthropic/claude-3-opus',
    name: 'Claude 3 Opus',
    pricing: { prompt: 15, completion: 75 },
    isFree: false,
    contextWindow: 200000,
    description: 'Advanced reasoning and analysis.'
  },
  {
    id: 'google/gemini-pro',
    name: 'Gemini Pro',
    pricing: { prompt: 0.5, completion: 1.5 },
    isFree: false,
    contextWindow: 32000,
    description: 'Multimodal capabilities.'
  }
];

export interface OpenRouterRequest {
  model: string;
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
  }>;
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  top_k?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
}

export interface OpenRouterResponse {
  id: string;
  model: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * Select best model based on user tier and request complexity
 */
export function selectModel(
  userTier: 'FREE' | 'ESSENTIAL' | 'PRO' | 'ELITE',
  complexity: 'low' | 'medium' | 'high'
): OpenRouterModel {
  // Free tier users always get free models
  if (userTier === 'FREE') {
    return FREE_MODELS[0]; // Mistral 7B (fastest)
  }

  // ESSENTIAL tier: free models only
  if (userTier === 'ESSENTIAL') {
    return FREE_MODELS[1]; // Llama 2 70B (more powerful)
  }

  // PRO tier: free models, fallback to premium for complex tasks
  if (userTier === 'PRO') {
    if (complexity === 'high') {
      return PREMIUM_MODELS[0]; // GPT-4 Turbo
    }
    return FREE_MODELS[2]; // Nous Hermes 2
  }

  // ELITE tier: premium models for complex tasks
  if (userTier === 'ELITE') {
    if (complexity === 'high') {
      return PREMIUM_MODELS[1]; // Claude 3 Opus
    }
    if (complexity === 'medium') {
      return PREMIUM_MODELS[0]; // GPT-4 Turbo
    }
    return FREE_MODELS[2]; // Nous Hermes 2
  }

  return FREE_MODELS[0]; // Default fallback
}

/**
 * Call OpenRouter API
 */
export async function callOpenRouter(
  request: OpenRouterRequest,
  userId: string
): Promise<OpenRouterResponse> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY not configured');
  }

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://fitness.gnexuset.com',
        'X-Title': 'FitLife AI'
      },
      body: JSON.stringify({
        ...request,
        temperature: request.temperature ?? 0.7,
        max_tokens: request.max_tokens ?? 2000
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`OpenRouter API error: ${error.message}`);
    }

    const data = (await response.json()) as OpenRouterResponse;

    // Log usage for tracking
    await logAiUsage(userId, request.model, data.usage);

    return data;
  } catch (error) {
    console.error('[OpenRouter] API call failed:', error);
    throw error;
  }
}

/**
 * Log AI usage for cost tracking and analytics
 */
export async function logAiUsage(
  userId: string,
  model: string,
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  }
) {
  try {
    const modelInfo = [...FREE_MODELS, ...PREMIUM_MODELS].find((m) => m.id === model);
    if (!modelInfo) return;

    const promptCost = (usage.prompt_tokens / 1000000) * modelInfo.pricing.prompt;
    const completionCost = (usage.completion_tokens / 1000000) * modelInfo.pricing.completion;
    const totalCost = promptCost + completionCost;

    await prisma.aiUsageLog.create({
      data: {
        userId,
        taskType: 'MEAL_PLAN',
        provider: 'OPENAI',
        model,
        promptTokens: usage.prompt_tokens,
        completionTokens: usage.completion_tokens,
        totalTokens: usage.total_tokens,
        estimatedCost: totalCost,
        success: true
      }
    });
  } catch (error) {
    console.error('[OpenRouter] Failed to log usage:', error);
    // Don't throw - logging failure shouldn't break the main flow
  }
}

/**
 * Generate meal plan using OpenRouter
 */
export async function generateMealPlanWithOpenRouter(
  userId: string,
  userProfile: any,
  preferences: any
): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true }
  });

  const model = selectModel(user?.plan || 'FREE', 'medium');

  const systemPrompt = `You are a certified nutritionist and personal trainer. Generate a complete 7-day meal plan in strict JSON format. No preamble. No commentary.

Requirements:
- Daily calorie target: ${userProfile.tdee}
- Protein minimum: ${userProfile.weightKg * 1.2}g
- Dietary restrictions: ${preferences.restrictions?.join(', ') || 'None'}
- Allergies: ${preferences.allergies?.join(', ') || 'None'}
- Preferred cuisines: ${preferences.cuisines?.join(', ') || 'Any'}
- Meals per day: ${preferences.mealCount || 3}
- Cooking time: ${preferences.cookTime || 'Any'}

Return ONLY valid JSON with this structure:
{
  "days": [
    {
      "dayNumber": 1,
      "meals": [
        {
          "mealNumber": 1,
          "name": "Breakfast",
          "scheduledTime": "07:00",
          "foods": [
            {
              "name": "Oatmeal",
              "amount": "50g",
              "calories": 150,
              "protein": 5,
              "carbs": 27,
              "fat": 3
            }
          ],
          "totals": {
            "calories": 150,
            "protein": 5,
            "carbs": 27,
            "fat": 3
          }
        }
      ]
    }
  ],
  "summary": {
    "totalDailyCalories": ${userProfile.tdee},
    "totalDailyProtein": ${userProfile.weightKg * 1.2},
    "notes": "Personalized meal plan"
  }
}`;

  const response = await callOpenRouter(
    {
      model: model.id,
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: `Generate a 7-day meal plan for a ${userProfile.sex} aged ${userProfile.age} with goal: ${userProfile.goal}`
        }
      ],
      temperature: 0.7,
      max_tokens: 4000
    },
    userId
  );

  return response.choices[0].message.content;
}

/**
 * Generate training program using OpenRouter
 */
export async function generateTrainingProgramWithOpenRouter(
  userId: string,
  userProfile: any
): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { plan: true }
  });

  const model = selectModel(user?.plan || 'FREE', 'high');

  const systemPrompt = `You are a certified strength and conditioning specialist. Generate a complete 4-week training program in strict JSON format. No preamble. No commentary.

Requirements:
- Goal: ${userProfile.goal}
- Experience level: ${userProfile.experienceLevel}
- Training days per week: ${userProfile.trainingDaysPerWeek}
- Equipment: ${userProfile.equipment?.join(', ') || 'Dumbbells, Barbell'}
- Injuries/Limitations: ${userProfile.injuries || 'None'}

Return ONLY valid JSON with this structure:
{
  "weeks": [
    {
      "weekNumber": 1,
      "theme": "Hypertrophy Focus",
      "sessions": [
        {
          "dayNumber": 1,
          "sessionType": "Upper Body",
          "duration": 60,
          "exercises": [
            {
              "name": "Barbell Bench Press",
              "sets": 4,
              "reps": "8-10",
              "restSeconds": 90,
              "notes": "Progressive overload",
              "primaryMuscles": ["Chest", "Triceps"],
              "secondaryMuscles": ["Shoulders"]
            }
          ]
        }
      ]
    }
  ],
  "summary": {
    "totalWeeks": 4,
    "totalSessions": 16,
    "focusAreas": ["Strength", "Hypertrophy"],
    "notes": "Progressive 4-week program"
  }
}`;

  const response = await callOpenRouter(
    {
      model: model.id,
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: `Generate a 4-week training program for ${userProfile.goal}`
        }
      ],
      temperature: 0.7,
      max_tokens: 4000
    },
    userId
  );

  return response.choices[0].message.content;
}

/**
 * Get AI usage statistics for user
 */
export async function getUserAiUsageStats(userId: string) {
  const logs = await prisma.aiUsageLog.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 100
  });

  const totalTokens = logs.reduce((sum, log) => sum + log.totalTokens, 0);
  const totalCost = logs.reduce((sum, log) => sum + log.estimatedCost, 0);
  const freeTokens = logs
    .filter((log) => log.estimatedCost === 0)
    .reduce((sum, log) => sum + log.totalTokens, 0);

  return {
    totalTokens,
    totalCost,
    freeTokens,
    paidTokens: totalTokens - freeTokens,
    requestCount: logs.length,
    averageCostPerRequest: logs.length > 0 ? totalCost / logs.length : 0,
    modelBreakdown: logs.reduce(
      (acc, log) => {
        acc[log.model] = (acc[log.model] || 0) + log.totalTokens;
        return acc;
      },
      {} as Record<string, number>
    )
  };
}

/**
 * Estimate cost for a request before making it
 */
export function estimateCost(model: OpenRouterModel, estimatedTokens: number): number {
  const promptTokens = estimatedTokens * 0.7; // Assume 70% prompt, 30% completion
  const completionTokens = estimatedTokens * 0.3;

  const promptCost = (promptTokens / 1000000) * model.pricing.prompt;
  const completionCost = (completionTokens / 1000000) * model.pricing.completion;

  return promptCost + completionCost;
}
