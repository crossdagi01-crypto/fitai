import * as Sentry from '@sentry/nextjs';

export const logger = {
  /**
   * Log an informational message. Adds a diagnostic breadcrumb in Sentry telemetry.
   */
  info: (message: string, extra?: Record<string, any>) => {
    const time = new Date().toISOString();
    console.log(`[${time}] [INFO] ${message}`, extra ? JSON.stringify(extra) : '');

    Sentry.addBreadcrumb({
      category: 'application.logger',
      message,
      level: 'info',
      data: extra,
      timestamp: Date.now() / 1000
    });
  },

  /**
   * Log a warning message. Logs to console and captures message in Sentry scope.
   */
  warn: (message: string, extra?: Record<string, any>) => {
    const time = new Date().toISOString();
    console.warn(`[${time}] [WARN] ${message}`, extra ? JSON.stringify(extra) : '');

    Sentry.withScope((scope) => {
      scope.setLevel('warning');
      if (extra) {
        scope.setExtras(extra);
      }
      Sentry.captureMessage(message);
    });
  },

  /**
   * Log a critical error. Capture stack trace in Sentry scope and output error traces to standard error streams.
   */
  error: (message: string, error?: any, extra?: Record<string, any>) => {
    const time = new Date().toISOString();
    console.error(`[${time}] [ERROR] ${message}`, error || '', extra ? JSON.stringify(extra) : '');

    Sentry.withScope((scope) => {
      scope.setLevel('error');
      if (extra) {
        scope.setExtras(extra);
      }
      if (error) {
        scope.setExtra('contextMessage', message);
        Sentry.captureException(error);
      } else {
        Sentry.captureMessage(message);
      }
    });
  }
};
export type Logger = typeof logger;
