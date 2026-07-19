import { Resend } from 'resend';
import { logger } from '@/lib/logger';

interface NotificationPayload {
  to: string | string[];
  subject: string;
  body: string;
  html?: string;
  channel?: 'email' | 'telegram' | 'sms' | 'both';
  priority?: 'low' | 'normal' | 'high';
}

interface TelegramMessage {
  chatId: string;
  text: string;
  parseMode?: 'Markdown' | 'HTML';
}

/**
 * Multi-channel notification service supporting email (Resend),
 * Telegram bot notifications, and future SMS providers.
 *
 * Ethiopia-first: Telegram is primary channel (18M+ users, free, instant).
 * Email via Resend for formal receipts and password resets.
 * SMS via AfricasTalking when configured (cost: ~0.01 USD/SMS).
 */
class NotificationService {
  private resend: Resend | null = null;
  private telegramBotToken: string | null = null;
  private telegramEnabled = false;
  private smsEnabled = false;

  constructor() {
    this.initializeProviders();
  }

  private initializeProviders() {
    // Email via Resend (already configured in project)
    const resendApiKey = process.env.RESEND_API_KEY;
    if (resendApiKey) {
      this.resend = new Resend(resendApiKey);
      logger.info('[NotificationService] Resend email initialized');
    }

    // Telegram Bot (free, Ethiopia-optimized)
    this.telegramBotToken = process.env.TELEGRAM_BOT_TOKEN || null;
    this.telegramEnabled = Boolean(this.telegramBotToken);

    if (this.telegramEnabled) {
      logger.info('[NotificationService] Telegram bot initialized');
    } else {
      logger.warn('[NotificationService] Telegram bot not configured (TELEGRAM_BOT_TOKEN missing)');
    }

    // SMS via AfricasTalking (optional, pay-per-SMS)
    this.smsEnabled = Boolean(
      process.env.AFRICAS_TALKING_USERNAME && process.env.AFRICAS_TALKING_API_KEY
    );

    if (this.smsEnabled) {
      logger.info('[NotificationService] AfricasTalking SMS enabled');
    }
  }

  async send(payload: NotificationPayload): Promise<{ channel: string; status: string }[]> {
    const results: { channel: string; status: string }[] = [];
    const channel = payload.channel || 'both';
    const { to, subject, body } = payload;

    // Email channel
    if ((channel === 'email' || channel === 'both') && this.resend) {
      try {
        const recipients = Array.isArray(to) ? to : [to];
        const { data, error } = await this.resend.emails.send({
          from: process.env.EMAIL_FROM || 'FitLife AI <noreply@fitness.gnexuset.com>',
          to: recipients,
          subject,
          html: payload.html || `<p>${body.replace(/\n/g, '<br>')}</p>`
        });

        if (error) {
          logger.error('[NotificationService] Email send failed', { error });
          results.push({ channel: 'email', status: `failed: ${error.message}` });
        } else {
          logger.info('[NotificationService] Email sent', { to: recipients, id: data?.id });
          results.push({ channel: 'email', status: `sent (${data?.id})` });
        }
      } catch (err) {
        logger.error('[NotificationService] Email error', { error: err });
        results.push({ channel: 'email', status: 'error' });
      }
    }

    // Telegram channel
    if ((channel === 'telegram' || channel === 'both') && this.telegramEnabled) {
      try {
        const recipients = Array.isArray(to) ? to : [to];
        for (const chatId of recipients) {
          const result = await this.sendTelegramMessage({
            chatId,
            text: `*${subject}*\n\n${body}`,
            parseMode: 'Markdown'
          });
          results.push({ channel: 'telegram', status: result });
        }
      } catch (err) {
        logger.error('[NotificationService] Telegram error', { error: err });
        results.push({ channel: 'telegram', status: 'error' });
      }
    }

    // SMS channel via AfricasTalking
    if ((channel === 'sms' || channel === 'both') && this.smsEnabled) {
      try {
        const recipients = Array.isArray(to) ? to : [to];
        const result = await this.sendSMS(recipients, body);
        results.push({ channel: 'sms', status: result });
      } catch (err) {
        logger.error('[NotificationService] SMS error', { error: err });
        results.push({ channel: 'sms', status: 'error' });
      }
    }

    return results;
  }

  private async sendTelegramMessage(message: TelegramMessage): Promise<string> {
    if (!this.telegramBotToken) return 'no_token';

    const url = `https://api.telegram.org/bot${this.telegramBotToken}/sendMessage`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: message.chatId,
        text: message.text,
        parse_mode: message.parseMode,
        disable_web_page_preview: true
      })
    });

    const data = await response.json();
    if (data.ok) {
      logger.info('[NotificationService] Telegram sent', {
        chatId: message.chatId,
        messageId: data.result?.message_id
      });
      return 'sent';
    } else {
      logger.error('[NotificationService] Telegram failed', {
        error: data.description,
        chatId: message.chatId
      });
      return `failed: ${data.description || 'unknown'}`;
    }
  }

  private async sendSMS(recipients: string[], message: string): Promise<string> {
    // AfricasTalking SMS API
    const username = process.env.AFRICAS_TALKING_USERNAME;
    const apiKey = process.env.AFRICAS_TALKING_API_KEY;
    const senderId = process.env.AFRICAS_TALKING_SENDER_ID || 'FitLifeAI';

    if (!username || !apiKey) return 'not_configured';

    const url = `https://api.africastalking.com/restless/send?username=${encodeURIComponent(username)}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
        apikey: apiKey
      },
      body: new URLSearchParams({
        to: recipients.join(','),
        message,
        from: senderId
      })
    });

    if (response.ok) {
      logger.info('[NotificationService] SMS sent', { recipients, senderId });
      return 'sent';
    } else {
      logger.error('[NotificationService] SMS failed');
      return 'failed';
    }
  }

  // Convenience methods for common notification types
  async sendWorkoutReminder(
    userId: string,
    preferences: { telegramChatId?: string; email?: string; phone?: string }
  ) {
    const channels: string[] = [];
    if (preferences.telegramChatId && this.telegramEnabled)
      channels.push(preferences.telegramChatId);
    if (preferences.email && this.resend) channels.push(preferences.email);
    if (preferences.phone && this.smsEnabled) channels.push(preferences.phone);

    if (channels.length === 0) return [];

    return this.send({
      to: channels,
      subject: 'Workout Reminder',
      body: "It's time for your workout! Let's crush those goals today.",
      channel: channels.length === 1 ? (channels[0].startsWith('+') ? 'sms' : 'email') : 'both'
    });
  }

  async sendMealPlanReady(
    userId: string,
    preferences: { telegramChatId?: string; email?: string }
  ) {
    const channels: string[] = [];
    if (preferences.telegramChatId && this.telegramEnabled)
      channels.push(preferences.telegramChatId);
    if (preferences.email && this.resend) channels.push(preferences.email);

    if (channels.length === 0) return [];

    return this.send({
      to: channels,
      subject: 'Your Meal Plan is Ready',
      body: 'Your personalized meal plan has been generated. Check it out now!',
      channel: channels.length === 1 ? 'email' : 'both'
    });
  }

  async sendSubscriptionReceipt(
    userId: string,
    data: { plan: string; amount: string; currency: string; receiptUrl?: string }
  ) {
    const body = `
Payment Receipt
===============
Plan: ${data.plan}
Amount: ${data.amount} ${data.currency}
Status: Paid
${data.receiptUrl ? `\nView receipt: ${data.receiptUrl}` : ''}

Thank you for subscribing to FitLife AI!
    `.trim();

    return this.send({
      to: userId,
      subject: `Payment Receipt - ${data.plan}`,
      body,
      channel: 'email'
    });
  }

  async sendPartnerPayoutNotification(
    partnerId: string,
    data: { amount: string; status: string; transactionId?: string }
  ) {
    const body = `
Payout Update
=============
Amount: ${data.amount}
Status: ${data.status}
${data.transactionId ? `Transaction ID: ${data.transactionId}` : ''}

Check your partner dashboard for details.
    `.trim();

    return this.send({
      to: partnerId,
      subject: `Payout ${data.status}`,
      body,
      channel: 'both'
    });
  }
}

// Singleton instance
export const notificationService = new NotificationService();
