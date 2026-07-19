import { inngest } from '../client';
import { sendEmail } from '../../email';

export const emailStreakWarning = inngest.createFunction(
  {
    id: 'email-streak-warning',
    triggers: [{ event: 'fitlife/email.streak-warning' }]
  },
  async ({ event }) => {
    const { email, name, currentStreak, lastWorkoutDate } = event.data;

    try {
      const daysAgo = Math.ceil(
        (Date.now() - new Date(lastWorkoutDate).getTime()) / (1000 * 60 * 60 * 24)
      );

      const success = await sendEmail({
        to: email,
        subject: `Don't lose your ${currentStreak}-day streak! 🔥`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Your ${currentStreak}-Day Streak is About to End</h2>
            <p>Hi ${name},</p>
            <p>It's been ${daysAgo} days since your last workout. Your amazing ${currentStreak}-day streak ends tomorrow!</p>
            <p style="background-color: #fef3c7; padding: 15px; border-radius: 4px; border-left: 4px solid #f59e0b;">
              <strong>Log a workout in the next 24 hours to keep your streak alive.</strong>
            </p>
            <p>You've been crushing it! Don't break the momentum now.</p>
            <p style="margin-top: 30px;">
              <a href="https://fitness.gnexuset.com/dashboard/workout" style="background-color: #ef4444; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">
                Log Workout
              </a>
            </p>
            <p style="margin-top: 30px; font-size: 12px; color: #666;">
              Keep building those gains and maintaining your consistency!
            </p>
          </div>
        `
      });

      if (!success) {
        throw new Error('Failed to send streak warning email');
      }

      return { success: true, email };
    } catch (error) {
      console.error('[EMAIL_STREAK_WARNING_ERROR]', error);
      throw error;
    }
  }
);
