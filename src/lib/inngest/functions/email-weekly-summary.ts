import { inngest } from '../client';
import { sendEmail } from '../../email';

export const emailWeeklySummary = inngest.createFunction(
  {
    id: 'email-weekly-summary',
    triggers: [{ event: 'fitlife/email.weekly-summary' }]
  },
  async ({ event }) => {
    const { email, name, weekNumber } = event.data;

    try {
      const success = await sendEmail({
        to: email,
        subject: `Week ${weekNumber} Summary - Your Progress Report 📊`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Your Week ${weekNumber} Summary</h2>
            <p>Hi ${name},</p>
            <p>Here's a look at your progress this week:</p>
            <div style="background-color: #f3f4f6; padding: 20px; border-radius: 4px; margin: 20px 0;">
              <p><strong>📈 Check your detailed progress:</strong></p>
              <ul style="margin: 10px 0;">
                <li>Total workouts completed</li>
                <li>Weight and body measurements</li>
                <li>Macronutrient adherence</li>
                <li>Streaks and milestones</li>
              </ul>
            </div>
            <p>You're making incredible progress! Keep up the momentum next week.</p>
            <p style="margin-top: 30px;">
              <a href="https://fitness.gnexuset.com/dashboard/progress" style="background-color: #3b82f6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">
                View Full Report
              </a>
            </p>
            <div style="margin-top: 30px; padding: 15px; background-color: #e0f2fe; border-left: 4px solid #0284c7; border-radius: 4px;">
              <p><strong>💡 Pro Tip:</strong> Review your progress report to identify what's working and adjust your plan for even better results next week!</p>
            </div>
            <p style="margin-top: 30px; font-size: 12px; color: #666;">
              Ready for week ${weekNumber + 1}? Let's keep crushing those goals!
            </p>
          </div>
        `
      });

      if (!success) {
        throw new Error('Failed to send weekly summary email');
      }

      return { success: true, email };
    } catch (error) {
      console.error('[EMAIL_WEEKLY_SUMMARY_ERROR]', error);
      throw error;
    }
  }
);
