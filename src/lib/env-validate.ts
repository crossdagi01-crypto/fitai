/**
 * Production Environment Validator
 *
 * Validates all required environment variables are present at startup.
 * Call `validateProductionEnv()` from server entry points that need early validation.
 *
 * In production, missing required variables throw and crash the process.
 * In development/test, missing variables emit warnings instead.
 */

const REQUIRED_IN_PRODUCTION: readonly string[] = [
  'DATABASE_URL',
  'DIRECT_URL',
  'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY',
  'CLERK_SECRET_KEY',
  'AUTH_SECRET',
  'NEXTAUTH_URL',
  'AUTH_GOOGLE_ID',
  'AUTH_GOOGLE_SECRET',
  'LEDGER_SECRET',
  'ADMIN_MASTER_KEY',
  'CHAPA_SECRET_KEY',
  'CHAPA_WEBHOOK_SECRET',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN'
];

const REQUIRED_IN_ALL_ENVS: readonly string[] = [
  'DATABASE_URL',
  'AUTH_SECRET',
  'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY',
  'CLERK_SECRET_KEY'
];

export function validateProductionEnv(): void {
  const isProduction = process.env.NODE_ENV === 'production';

  const required = isProduction ? REQUIRED_IN_PRODUCTION : REQUIRED_IN_ALL_ENVS;
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length === 0) return;

  const message = `[ENV_VALIDATION] Missing required environment variable(s): ${missing.join(', ')}`;

  if (isProduction) {
    throw new Error(message);
  } else {
    console.warn(message);
  }
}

/**
 * Get a required env var — throws in production if missing, returns undefined in dev.
 */
export function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    const message = `[ENV] Required environment variable "${key}" is not set.`;
    if (process.env.NODE_ENV === 'production') {
      throw new Error(message);
    }
    console.warn(message);
    return '';
  }
  return value;
}
