/**
 * FitLife AI — Inngest Webhook Handler
 *
 * This route handles all Inngest events (background jobs).
 * Inngest calls this endpoint to deliver events and receive function results.
 *
 * Register at: https://app.inngest.com/ → Functions → Sync
 * URL: https://fitness.gnexuset.com/api/inngest
 */

import { serve } from 'inngest/next';
import { inngest } from '@/lib/inngest/client';
import { generatePlanJob } from '@/lib/inngest/functions/generate-plan';
import { reconcilePayoutsCron } from '@/lib/inngest/functions/reconcile-payouts';
import { emailWelcome } from '@/lib/inngest/functions/email-welcome';
import { emailStreakWarning } from '@/lib/inngest/functions/email-streak-warning';
import { emailWeeklySummary } from '@/lib/inngest/functions/email-weekly-summary';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    generatePlanJob,
    reconcilePayoutsCron,
    emailWelcome,
    emailStreakWarning,
    emailWeeklySummary
  ]
});
