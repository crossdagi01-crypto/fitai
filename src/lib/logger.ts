/**
 * FitLife AI — Structured Logger
 *
 * Wraps console logging with structured JSON output for production log aggregation
 * (Axiom, Datadog, CloudWatch, etc.) while maintaining Sentry integration.
 *
 * Features:
 * - Structured JSON output in production
 * - Human-readable pretty-print in development
 * - Automatic Sentry breadcrumb/error capture
 * - Consistent log fields: timestamp, level, service, env
 * - Performance timing helpers
 */

import * as Sentry from '@sentry/nextjs';

// ─────────────────────────────────────────────────────────
// Log Levels
// ─────────────────────────────────────────────────────────

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3
};

const CONFIGURED_LEVEL: LogLevel =
  (process.env.LOG_LEVEL as LogLevel | undefined) ??
  (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[CONFIGURED_LEVEL];
}

// ─────────────────────────────────────────────────────────
// Structured Log Entry
// ─────────────────────────────────────────────────────────

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  service: string;
  env: string;
  message: string;
  [key: string]: unknown;
}

function buildEntry(level: LogLevel, message: string, fields?: Record<string, unknown>): LogEntry {
  return {
    timestamp: new Date().toISOString(),
    level,
    service: 'fitlife-api',
    env: process.env.NODE_ENV ?? 'development',
    message,
    ...fields
  };
}

function emit(level: LogLevel, entry: LogEntry): void {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    // Pretty-print for local development
    const prefix = `[${entry.timestamp}] [${level.toUpperCase().padEnd(5)}]`;
    const rest = Object.entries(entry)
      .filter(([k]) => !['timestamp', 'level', 'service', 'env', 'message'].includes(k))
      .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
      .join(' ');

    const line = `${prefix} ${entry.message}${rest ? `  ${rest}` : ''}`;
    if (level === 'error') console.error(line);
    else if (level === 'warn') console.warn(line);
    else console.log(line);
  } else {
    // Structured JSON for log aggregators
    const line = JSON.stringify(entry);
    if (level === 'error') process.stderr.write(line + '\n');
    else process.stdout.write(line + '\n');
  }
}

// ─────────────────────────────────────────────────────────
// Logger Implementation
// ─────────────────────────────────────────────────────────

export const logger = {
  /**
   * Debug — verbose internal tracing (dev only by default)
   */
  debug: (message: string, fields?: Record<string, unknown>): void => {
    if (!shouldLog('debug')) return;
    emit('debug', buildEntry('debug', message, fields));
  },

  /**
   * Info — normal operational events
   */
  info: (message: string, fields?: Record<string, unknown>): void => {
    if (!shouldLog('info')) return;
    const entry = buildEntry('info', message, fields);
    emit('info', entry);

    Sentry.addBreadcrumb({
      category: 'app',
      message,
      level: 'info',
      data: fields,
      timestamp: Date.now() / 1000
    });
  },

  /**
   * Warn — unexpected but non-critical events
   */
  warn: (message: string, fields?: Record<string, unknown>): void => {
    if (!shouldLog('warn')) return;
    const entry = buildEntry('warn', message, fields);
    emit('warn', entry);

    Sentry.withScope((scope) => {
      scope.setLevel('warning');
      if (fields) scope.setExtras(fields as Record<string, unknown>);
      Sentry.captureMessage(message);
    });
  },

  /**
   * Error — critical failures that require attention
   */
  error: (message: string, error?: unknown, fields?: Record<string, unknown>): void => {
    if (!shouldLog('error')) return;

    const errorFields: Record<string, unknown> = {
      ...fields,
      ...(error instanceof Error
        ? { errorMessage: error.message, stack: error.stack }
        : error
          ? { errorRaw: String(error) }
          : {})
    };

    const entry = buildEntry('error', message, errorFields);
    emit('error', entry);

    Sentry.withScope((scope) => {
      scope.setLevel('error');
      if (fields) scope.setExtras(fields as Record<string, unknown>);
      scope.setExtra('contextMessage', message);
      if (error instanceof Error) {
        Sentry.captureException(error);
      } else {
        Sentry.captureMessage(message);
      }
    });
  },

  // ─────────────────────────────────────────────────────
  // Performance Timing
  // ─────────────────────────────────────────────────────

  /**
   * Start a performance timer. Returns a function that logs elapsed time.
   *
   * Usage:
   *   const done = logger.startTimer('plan-generation', { userId });
   *   await doWork();
   *   done({ planId }); // logs "plan-generation completed in 1234ms"
   */
  startTimer: (
    operation: string,
    fields?: Record<string, unknown>
  ): ((extraFields?: Record<string, unknown>) => void) => {
    const start = Date.now();
    return (extraFields?: Record<string, unknown>) => {
      const durationMs = Date.now() - start;
      logger.info(`${operation} completed`, { ...fields, ...extraFields, durationMs });
    };
  }
} as const;

export type Logger = typeof logger;
