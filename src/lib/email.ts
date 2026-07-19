/**
 * FitLife AI — Email Service (Resend)
 *
 * Transactional email flows:
 * - Welcome email on signup
 * - Plan ready notification
 * - Weekly progress summary
 * - Streak at-risk warning
 * - Subscription renewal reminder
 * - Password reset
 * - Coach assignment notification
 */

import { Resend } from 'resend';
import { logger } from './logger';

// ─────────────────────────────────────────────────────────
// Resend Client
// ─────────────────────────────────────────────────────────

let _resend: Resend | null = null;

function getResend(): Resend | null {
  if (_resend) return _resend;
  const key = process.env.RESEND_API_KEY;
  if (!key || key === 'your_resend_api_key_here') {
    if (process.env.NODE_ENV === 'production') {
      logger.warn('RESEND_API_KEY not configured — email delivery disabled.');
    }
    return null;
  }
  _resend = new Resend(key);
  return _resend;
}

const FROM_ADDRESS = process.env.EMAIL_FROM ?? 'FitLife AI <noreply@fitness.gnexuset.com>';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://fitness.gnexuset.com';

// ─────────────────────────────────────────────────────────
// Core Send Helper
// ─────────────────────────────────────────────────────────

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(params: SendEmailParams): Promise<boolean> {
  const resend = getResend();
  if (!resend) {
    // In dev: log the email instead of sending
    if (process.env.NODE_ENV !== 'production') {
      logger.info('DEV: Email would be sent', {
        to: params.to,
        subject: params.subject
      });
    }
    return true;
  }

  try {
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text
    });

    if (error) {
      logger.error('Email delivery failed', error, { to: params.to, subject: params.subject });
      return false;
    }

    logger.info('Email sent successfully', { to: params.to, subject: params.subject });
    return true;
  } catch (err) {
    logger.error('Email send threw exception', err, { to: params.to });
    return false;
  }
}

// ─────────────────────────────────────────────────────────
// Email Templates
// ─────────────────────────────────────────────────────────

function baseHtml(content: string, previewText?: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>FitLife AI</title>
${previewText ? `<span style="display:none;font-size:1px;color:#fff;max-height:0;overflow:hidden;">${previewText}</span>` : ''}
<style>
  body { margin:0;padding:0;background:#0a0a14;font-family:Inter,Helvetica,Arial,sans-serif;color:#f5f5f5; }
  .wrapper { max-width:600px;margin:0 auto;padding:32px 16px; }
  .card { background:#111118;border:1px solid #2a2a40;border-radius:16px;padding:40px 32px; }
  .logo { font-size:22px;font-weight:800;background:linear-gradient(90deg,#d4af37,#ffd700);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:32px; }
  h1 { font-size:24px;font-weight:700;color:#f5f5f5;margin:0 0 12px; }
  p { font-size:15px;line-height:1.6;color:#9090a8;margin:0 0 20px; }
  .btn { display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#d4af37,#ffd700);color:#0a0a14;font-weight:700;font-size:15px;border-radius:10px;text-decoration:none;margin:8px 0 24px; }
  .footer { font-size:12px;color:#55556a;text-align:center;margin-top:24px; }
  .divider { border:none;border-top:1px solid #2a2a40;margin:28px 0; }
</style>
</head>
<body>
<div class="wrapper">
  <div class="card">
    <div class="logo">⚡ FitLife AI</div>
    ${content}
    <hr class="divider">
    <div class="footer">
      FitLife AI · <a href="${APP_URL}/privacy-policy" style="color:#9090a8;">Privacy</a> · <a href="${APP_URL}/terms-of-service" style="color:#9090a8;">Terms</a><br>
      You're receiving this because you have a FitLife AI account.
    </div>
  </div>
</div>
</body>
</html>`;
}

// ─────────────────────────────────────────────────────────
// Public Email Functions
// ─────────────────────────────────────────────────────────

/**
 * Welcome email sent immediately after signup.
 */
export async function sendWelcomeEmail(params: { to: string; name: string }): Promise<boolean> {
  const html = baseHtml(
    `<h1>Welcome to FitLife AI, ${params.name}! 🎉</h1>
    <p>Your personalized fitness journey starts now. Our AI coach is ready to build your custom meal and training plans.</p>
    <p><strong>Next step:</strong> Complete your profile so we can personalize everything for you.</p>
    <a href="${APP_URL}/onboarding" class="btn">Complete My Profile →</a>
    <p style="font-size:13px;color:#55556a;">Takes 3 minutes. Unlocks your first AI-generated plan for free.</p>`,
    'Your AI fitness coach is ready'
  );

  return sendEmail({
    to: params.to,
    subject: "🎉 Welcome to FitLife AI — Let's Build Your Plan",
    html,
    text: `Welcome to FitLife AI, ${params.name}! Complete your profile at ${APP_URL}/onboarding`
  });
}

/**
 * Notify user when their AI-generated plan is ready.
 */
export async function sendPlanReadyEmail(params: {
  to: string;
  name: string;
  planType: 'meal' | 'training';
  planId: string;
}): Promise<boolean> {
  const emoji = params.planType === 'meal' ? '🥗' : '💪';
  const label = params.planType === 'meal' ? 'Meal Plan' : 'Training Program';
  const path = params.planType === 'meal' ? '/dashboard/meals' : '/dashboard/training';

  const html = baseHtml(
    `<h1>${emoji} Your ${label} is Ready!</h1>
    <p>Hi ${params.name}, your personalized ${label.toLowerCase()} has been generated by your AI coach and is waiting for you.</p>
    <a href="${APP_URL}${path}" class="btn">View My ${label} →</a>
    <p>Your plan is fully customized based on your goals, biometrics, and preferences.</p>`,
    `Your ${label.toLowerCase()} is ready to view`
  );

  return sendEmail({
    to: params.to,
    subject: `${emoji} Your Personalized ${label} is Ready — FitLife AI`,
    html,
    text: `Your ${label} is ready! View it at ${APP_URL}${path}`
  });
}

/**
 * Streak at-risk warning (sent when user hasn't logged activity in 2+ days).
 */
export async function sendStreakWarningEmail(params: {
  to: string;
  name: string;
  currentStreak: number;
  lastWorkoutDate: Date;
}): Promise<boolean> {
  const daysSince = Math.floor((Date.now() - params.lastWorkoutDate.getTime()) / 86_400_000);

  const html = baseHtml(
    `<h1>🔥 Don't Break Your ${params.currentStreak}-Day Streak!</h1>
    <p>Hi ${params.name}, it's been ${daysSince} days since your last workout. Your ${params.currentStreak}-day streak is at risk!</p>
    <p>Even a 20-minute walk counts. Keep the momentum going!</p>
    <a href="${APP_URL}/dashboard" class="btn">Log Today's Activity →</a>`,
    `Your ${params.currentStreak}-day streak needs you`
  );

  return sendEmail({
    to: params.to,
    subject: `🔥 Your ${params.currentStreak}-Day Streak is at Risk — Don't Stop Now!`,
    html,
    text: `Hi ${params.name}, log your workout to protect your ${params.currentStreak}-day streak at ${APP_URL}/dashboard`
  });
}

/**
 * Weekly progress summary email.
 */
export async function sendWeeklyProgressEmail(params: {
  to: string;
  name: string;
  workoutsCompleted: number;
  xpEarned: number;
  currentStreak: number;
  weekNumber: number;
}): Promise<boolean> {
  const html = baseHtml(
    `<h1>📊 Your Week ${params.weekNumber} Summary</h1>
    <p>Great work this week, ${params.name}! Here's what you accomplished:</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0;">
      <tr>
        <td style="padding:12px;background:#1a1a25;border-radius:8px;text-align:center;width:33%;">
          <div style="font-size:28px;font-weight:800;color:#d4af37;">${params.workoutsCompleted}</div>
          <div style="font-size:12px;color:#9090a8;">Workouts</div>
        </td>
        <td style="width:8px;"></td>
        <td style="padding:12px;background:#1a1a25;border-radius:8px;text-align:center;width:33%;">
          <div style="font-size:28px;font-weight:800;color:#00e5ff;">+${params.xpEarned}</div>
          <div style="font-size:12px;color:#9090a8;">XP Earned</div>
        </td>
        <td style="width:8px;"></td>
        <td style="padding:12px;background:#1a1a25;border-radius:8px;text-align:center;width:33%;">
          <div style="font-size:28px;font-weight:800;color:#14b8a6;">${params.currentStreak}🔥</div>
          <div style="font-size:12px;color:#9090a8;">Day Streak</div>
        </td>
      </tr>
    </table>
    <a href="${APP_URL}/dashboard/progress" class="btn">View Full Progress →</a>`,
    `Week ${params.weekNumber} recap — ${params.workoutsCompleted} workouts completed`
  );

  return sendEmail({
    to: params.to,
    subject: `📊 Week ${params.weekNumber} Complete — ${params.workoutsCompleted} workouts, ${params.xpEarned} XP`,
    html,
    text: `Week ${params.weekNumber} summary: ${params.workoutsCompleted} workouts, ${params.xpEarned} XP, ${params.currentStreak} day streak. View: ${APP_URL}/dashboard`
  });
}

/**
 * Password reset email.
 */
export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetToken: string;
}): Promise<boolean> {
  const resetUrl = `${APP_URL}/auth/reset-password?token=${params.resetToken}`;

  const html = baseHtml(
    `<h1>🔐 Reset Your Password</h1>
    <p>Hi ${params.name}, we received a request to reset your FitLife AI password.</p>
    <p>Click the button below to set a new password. This link expires in 1 hour.</p>
    <a href="${resetUrl}" class="btn">Reset My Password →</a>
    <p style="font-size:13px;color:#55556a;">If you didn't request this, you can safely ignore this email. Your password won't change.</p>`,
    'Reset your FitLife AI password'
  );

  return sendEmail({
    to: params.to,
    subject: '🔐 Reset Your FitLife AI Password',
    html,
    text: `Reset your password at: ${resetUrl} (expires in 1 hour)`
  });
}

/**
 * Coach assignment notification.
 */
export async function sendCoachAssignedEmail(params: {
  to: string;
  clientName: string;
  coachName: string;
}): Promise<boolean> {
  const html = baseHtml(
    `<h1>🎯 Meet Your Personal Coach!</h1>
    <p>Hi ${params.clientName}, great news! <strong>${params.coachName}</strong> has been assigned as your personal fitness coach.</p>
    <p>Your coach will review your AI-generated plans, provide personalized feedback, and help you achieve your goals faster.</p>
    <a href="${APP_URL}/dashboard" class="btn">View Your Dashboard →</a>`,
    `${params.coachName} is your new fitness coach`
  );

  return sendEmail({
    to: params.to,
    subject: `🎯 ${params.coachName} is Now Your Personal Coach — FitLife AI`,
    html,
    text: `${params.coachName} has been assigned as your coach. View your dashboard: ${APP_URL}/dashboard`
  });
}
