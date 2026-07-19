import { inngest } from '../client';
import { sendEmail } from '../../email';

export const emailWelcome = inngest.createFunction(
  {
    id: 'email-welcome',
    triggers: [{ event: 'fitlife/email.welcome' }]
  },
  async ({ event }) => {
    const { email, name } = event.data;

    try {
      const success = await sendEmail({
        to: email,
        subject: 'Welcome to FitLife AI 💪',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Welcome to FitLife AI, ${name}!</h2>
            <p>Thank you for signing up. We're excited to help you achieve your fitness goals.</p>
            <p>Here's what you can do next:</p>
            <ul>
              <li>Complete your onboarding profile</li>
              <li>Generate your first AI-powered meal plan</li>
              <li>Create your personalized training program</li>
              <li>Connect with a professional coach</li>
            </ul>
            <p style="margin-top: 30px;">
              <a href="https://fitness.gnexuset.com/dashboard/overview" style="background-color: #3b82f6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px;">
                Get Started
              </a>
            </p>
            <p style="margin-top: 30px; font-size: 12px; color: #666;">
              If you have any questions, reply to this email or visit our help center.
            </p>
          </div>
        `
      });

      if (!success) {
        throw new Error('Failed to send welcome email');
      }

      return { success: true, email };
    } catch (error) {
      console.error('[EMAIL_WELCOME_ERROR]', error);
      throw error;
    }
  }
);
