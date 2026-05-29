/**
 * FitLife AI — AES-256-GCM Encryption Helpers
 *
 * Used for encrypting sensitive values at rest (AI API keys, user key overrides).
 * Master key must be set via ADMIN_MASTER_KEY env variable (32-byte hex or base64).
 *
 * NEVER log or expose the master key or plaintext values.
 */

import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit IV for GCM
const AUTH_TAG_LENGTH = 16;

function getMasterKey(): Buffer {
  const key = process.env.ADMIN_MASTER_KEY;
  if (!key) {
    // In development, use a deterministic fallback (NOT for production)
    if (process.env.NODE_ENV !== 'production') {
      return Buffer.from('fitlife-dev-key-not-for-prod-use!', 'utf8').subarray(0, 32);
    }
    throw new Error(
      'ADMIN_MASTER_KEY env variable is required for encrypting sensitive admin data. ' +
        'Generate with: openssl rand -hex 32'
    );
  }

  // Accept hex (64 chars) or base64 (44 chars) encoded 32-byte key
  if (/^[0-9a-fA-F]{64}$/.test(key)) {
    return Buffer.from(key, 'hex');
  }
  const buf = Buffer.from(key, 'base64');
  if (buf.length !== 32) {
    throw new Error('ADMIN_MASTER_KEY must be a 32-byte key (64-char hex or base64)');
  }
  return buf;
}

/**
 * Encrypt a plaintext string.
 * Returns a base64-encoded string: iv:authTag:ciphertext (all base64).
 */
export function encrypt(plaintext: string): string {
  const key = getMasterKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });

  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Format: base64(iv):base64(authTag):base64(ciphertext)
  return [iv.toString('base64'), authTag.toString('base64'), encrypted.toString('base64')].join(
    ':'
  );
}

/**
 * Decrypt a value previously encrypted with `encrypt()`.
 * Returns the original plaintext string.
 */
export function decrypt(encryptedValue: string): string {
  const key = getMasterKey();
  const parts = encryptedValue.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted value format');
  }
  const [ivB64, authTagB64, ciphertextB64] = parts;
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(authTagB64, 'base64');
  const ciphertext = Buffer.from(ciphertextB64, 'base64');

  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

/**
 * Safely encrypt a nullable value. Returns null if input is null/undefined.
 */
export function encryptNullable(value: string | null | undefined): string | null {
  if (value == null) return null;
  return encrypt(value);
}

/**
 * Safely decrypt a nullable value. Returns null if input is null/undefined.
 */
export function decryptNullable(value: string | null | undefined): string | null {
  if (value == null) return null;
  return decrypt(value);
}

/**
 * Mask a decrypted key for display in admin UI.
 * e.g. "sk-proj-abc...xyz" → "sk-proj-abc...xyz" (first 8 + last 4 visible)
 */
export function maskSecretKey(plaintext: string): string {
  if (plaintext.length <= 12) return '****';
  return plaintext.slice(0, 8) + '...' + plaintext.slice(-4);
}
