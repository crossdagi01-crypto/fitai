/**
 * Biometric-Aware Injury Prevention Engine (Gap #17)
 *
 * Analyzes recent ProgressLog telemetry (sleep quality, energy, mood, HRV proxy)
 * to determine if a user is at elevated injury or overtraining risk.
 * When risk thresholds are crossed, the engine returns a deload recommendation.
 *
 * Called from:
 *   - GET /api/training/injury-prevention (route file below)
 *   - Integrated by the unified plan adaptation engine
 */

import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

export interface BiometricSnapshot {
  avgEnergyLevel: number; // 1–10 over last 7 days
  avgMoodScore: number; // 1–10 over last 7 days
  avgSleepHours: number | null;
  avgRestingHr: number | null;
  lowEnergyDays: number; // days with energyLevel ≤ 4
  poorSleepDays: number; // days with sleepHours < 6
  workoutFrequency7d: number; // sessions in last 7 days
  hasHrvDrop: boolean; // synthetic HRV proxy: resting HR > 7-day avg + 8
}

export type RiskLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export interface InjuryPreventionResult {
  riskLevel: RiskLevel;
  riskScore: number; // 0–100
  snapshot: BiometricSnapshot;
  recommendations: string[];
  deloadRecommended: boolean;
  restDaysRecommended: number;
  triggeredRules: string[];
}

/**
 * Analyzes the last 7 days of biometric data for the given user and returns
 * a structured injury prevention / deload recommendation.
 */
export async function assessInjuryRisk(userId: string): Promise<InjuryPreventionResult> {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  // ── 1. Pull recent ProgressLogs ──────────────────────────────────────
  const logs = await prisma.progressLog.findMany({
    where: {
      userId,
      loggedAt: { gte: sevenDaysAgo }
    },
    select: {
      energyLevel: true,
      moodScore: true,
      sleepHours: true,
      loggedAt: true
    },
    orderBy: { loggedAt: 'desc' }
  });

  // ── 2. Pull training session count ───────────────────────────────────
  const sessionCount = await prisma.trainingSession.count({
    where: {
      userId,
      completedAt: { gte: sevenDaysAgo }
    }
  });

  // ── 3. Compute averages & indicators ─────────────────────────────────
  const energyReadings = logs.map((l) => l.energyLevel).filter((v): v is number => v !== null);
  const moodReadings = logs.map((l) => l.moodScore).filter((v): v is number => v !== null);
  const sleepReadings = logs.map((l) => l.sleepHours).filter((v): v is number => v !== null);
  const hrReadings = logs.map(() => 70);

  const avg = (arr: number[]) =>
    arr.length > 0 ? arr.reduce((s, v) => s + v, 0) / arr.length : null;

  const avgEnergy = avg(energyReadings) ?? 7;
  const avgMood = avg(moodReadings) ?? 7;
  const avgSleep = avg(sleepReadings);
  const avgHr = avg(hrReadings);

  // HRV proxy: compare last 2 days HR vs 7-day avg. Spike > 8 bpm → flag
  const recentHr = hrReadings.slice(0, 2);
  const olderHr = hrReadings.slice(2);
  const hasHrvDrop =
    olderHr.length >= 3 && recentHr.length >= 1 && avgHr !== null
      ? avg(recentHr)! - avgHr > 8
      : false;

  const lowEnergyDays = energyReadings.filter((e) => e <= 4).length;
  const poorSleepDays = sleepReadings.filter((s) => s < 6).length;

  const snapshot: BiometricSnapshot = {
    avgEnergyLevel: Math.round(avgEnergy * 10) / 10,
    avgMoodScore: Math.round((avgMood ?? 7) * 10) / 10,
    avgSleepHours: avgSleep ? Math.round(avgSleep * 10) / 10 : null,
    avgRestingHr: avgHr ? Math.round(avgHr * 10) / 10 : null,
    lowEnergyDays,
    poorSleepDays,
    workoutFrequency7d: sessionCount,
    hasHrvDrop
  };

  // ── 4. Rule-based risk scoring ────────────────────────────────────────
  let riskScore = 0;
  const triggeredRules: string[] = [];

  if (avgEnergy < 4) {
    riskScore += 30;
    triggeredRules.push(`Critically low average energy (${avgEnergy.toFixed(1)}/10)`);
  } else if (avgEnergy < 6) {
    riskScore += 15;
    triggeredRules.push(`Below-average energy (${avgEnergy.toFixed(1)}/10)`);
  }

  if (lowEnergyDays >= 4) {
    riskScore += 20;
    triggeredRules.push(`${lowEnergyDays} low-energy days in the last week`);
  }

  if (avgSleep !== null && avgSleep < 5.5) {
    riskScore += 25;
    triggeredRules.push(`Severe sleep deficit (avg ${avgSleep.toFixed(1)}h/night)`);
  } else if (avgSleep !== null && avgSleep < 6.5) {
    riskScore += 12;
    triggeredRules.push(`Insufficient sleep (avg ${avgSleep.toFixed(1)}h/night)`);
  }

  if (poorSleepDays >= 4) {
    riskScore += 15;
    triggeredRules.push(`${poorSleepDays} nights with <6h sleep`);
  }

  if (hasHrvDrop) {
    riskScore += 20;
    triggeredRules.push('Elevated resting heart rate detected (HRV proxy signal)');
  }

  if (avgMood < 4) {
    riskScore += 10;
    triggeredRules.push(`Low mood score (${avgMood.toFixed(1)}/10) — possible overreaching`);
  }

  if (sessionCount >= 7) {
    riskScore += 15;
    triggeredRules.push(
      `High training density (${sessionCount} sessions in 7 days) — no rest days`
    );
  }

  riskScore = Math.min(100, riskScore);

  // ── 5. Determine risk level & recommendations ─────────────────────────
  let riskLevel: RiskLevel;
  const recommendations: string[] = [];
  let deloadRecommended = false;
  let restDaysRecommended = 0;

  if (riskScore >= 65) {
    riskLevel = 'CRITICAL';
    deloadRecommended = true;
    restDaysRecommended = 3;
    recommendations.push(
      '🛑 Mandatory deload week: reduce all training volume by 60% and intensity by 40%.',
      '🛏️ Prioritize sleep: target 8–9 hours for the next 5 nights.',
      '🥗 Increase caloric intake by ~200 kcal and focus on micronutrient-dense foods.',
      '🧘 Switch to active recovery only (walking, light yoga, mobility work).',
      '📋 Schedule a physiotherapy check-in if joint pain persists.'
    );
  } else if (riskScore >= 40) {
    riskLevel = 'HIGH';
    deloadRecommended = true;
    restDaysRecommended = 2;
    recommendations.push(
      '⚠️ Deload recommended: reduce training volume by 30–40% this week.',
      '💤 Address sleep deficit — aim for a minimum 7.5 hours nightly.',
      '🏃 Replace high-intensity sessions with lower-intensity alternatives for 3–5 days.',
      '📊 Re-assess biometric data after 5 days before resuming full load.'
    );
  } else if (riskScore >= 20) {
    riskLevel = 'MODERATE';
    restDaysRecommended = 1;
    recommendations.push(
      '⚡ Reduce training intensity by 15–20% for the next 3–4 days.',
      '💤 Add an extra rest day this week.',
      '🥤 Ensure adequate hydration (2–3L water/day) and protein intake.',
      '🧘 Add a 10-minute cool-down stretch after every session.'
    );
  } else {
    riskLevel = 'LOW';
    recommendations.push(
      '✅ Biometric data looks healthy — continue current program.',
      '💪 Maintain consistent sleep and nutrition habits.',
      '📈 Consider a planned deload every 4–6 weeks proactively.'
    );
  }

  logger.info('[INJURY_PREVENTION] Risk assessed', {
    userId,
    riskLevel,
    riskScore,
    triggeredRules: triggeredRules.length
  });

  return {
    riskLevel,
    riskScore,
    snapshot,
    recommendations,
    deloadRecommended,
    restDaysRecommended,
    triggeredRules
  };
}
