/**
 * dbSafe — graceful DB fallback helper
 *
 * Wraps any async DB call and returns a typed fallback value when the DB is
 * unavailable (paused Supabase project, network outage, cold start, etc.).
 * Logs a warning so you can still see what failed without crashing the page.
 */
import { logger } from './logger';

export async function dbSafe<T>(fn: () => Promise<T>, fallback: T, label?: string): Promise<T> {
  try {
    return await fn();
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    logger.warn(`[dbSafe] DB unavailable${label ? ` (${label})` : ''} — using fallback`, {
      error: msg.slice(0, 200)
    });
    return fallback;
  }
}
