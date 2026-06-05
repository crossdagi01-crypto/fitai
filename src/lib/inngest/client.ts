import { Inngest } from 'inngest';

export const inngest = new Inngest({
  id: 'fitlife-ai',
  name: 'FitLife AI'
});

// Create client with types
export const typedInngest = inngest;

// ─────────────────────────────────────────────────────────
// Event Type Definitions
// ─────────────────────────────────────────────────────────

export type FitLifeEvents = {
  'fitlife/plan.generate': {
    data: {
      userId: string;
      planType: 'meal' | 'training';
      durationWeeks: number;
      jobId: string;
    };
  };
  'fitlife/email.welcome': {
    data: { userId: string; email: string; name: string };
  };
  'fitlife/email.streak-warning': {
    data: {
      userId: string;
      email: string;
      name: string;
      currentStreak: number;
      lastWorkoutDate: string;
    };
  };
  'fitlife/email.weekly-summary': {
    data: { userId: string; email: string; name: string; weekNumber: number };
  };
};
