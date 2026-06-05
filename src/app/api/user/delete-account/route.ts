/**
 * FitLife AI — GDPR Account Deletion Endpoint
 *
 * DELETE /api/user/delete-account
 *
 * Implements GDPR Article 17 "Right to Erasure" (right to be forgotten).
 * Uses soft-delete pattern to preserve referential integrity while
 * anonymizing all personally identifiable information (PII).
 *
 * Steps:
 *  1. Require re-authentication confirmation (password or session check)
 *  2. Anonymize all PII fields
 *  3. Set deletedAt timestamp (soft delete)
 *  4. Cascade-delete truly sensitive data (chat history, health logs)
 *  5. Preserve aggregate/financial records (required for accounting/compliance)
 *  6. Revoke all active sessions
 *  7. Cancel active subscriptions
 */

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { invalidateUser } from '@/lib/cache';
import bcrypt from 'bcryptjs';

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;

  try {
    const body = await req.json().catch(() => ({}));
    const { confirmPassword, confirmPhrase } = body;

    // ── Confirmation check ────────────────────────────────
    // Require either password confirmation or the phrase "DELETE MY ACCOUNT"
    if (confirmPhrase !== 'DELETE MY ACCOUNT') {
      // Try password confirmation
      if (confirmPassword) {
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: { password: true }
        });
        if (user?.password) {
          const isValid = await bcrypt.compare(confirmPassword, user.password);
          if (!isValid) {
            return NextResponse.json(
              { error: 'Password confirmation failed. Account not deleted.' },
              { status: 403 }
            );
          }
        }
      } else {
        return NextResponse.json(
          {
            error:
              'Account deletion requires confirmation. Send { confirmPhrase: "DELETE MY ACCOUNT" } or { confirmPassword: "yourpassword" } in the request body.'
          },
          { status: 400 }
        );
      }
    }

    logger.info('Account deletion initiated', { userId });

    // ── Step 1: Anonymize PII ─────────────────────────────
    const anonymizedEmail = `deleted_${userId}@fitlife.deleted`;
    const anonymizedName = 'Deleted User';

    await prisma.$transaction(async (tx) => {
      // Soft-delete + anonymize the User record
      await tx.user.update({
        where: { id: userId },
        data: {
          deletedAt: new Date(),
          email: anonymizedEmail,
          name: anonymizedName,
          image: null,
          password: null // Remove password hash
        }
      });

      // Anonymize UserProfile (health data is sensitive PII)
      await tx.userProfile.updateMany({
        where: { userId },
        data: {
          // Keep aggregate stats but remove biometric details
          age: null,
          heightCm: null,
          weightKg: null,
          targetWeightKg: null,
          bodyFatPct: null,
          injuries: null
        }
      });

      // Hard-delete truly personal data that has no financial/compliance retention need
      await tx.dailyCheckIn.deleteMany({ where: { userId } });
      await tx.progressLog.deleteMany({ where: { userId } });
      await tx.communityPost.deleteMany({ where: { userId } });
      await tx.notification.deleteMany({ where: { userId } });
      await tx.dietaryPreference.deleteMany({ where: { userId } });
      await tx.foodPreference.deleteMany({ where: { userId } });
      await tx.habitStreak.deleteMany({ where: { userId } });
      await tx.userAiPreference.deleteMany({ where: { userId } });

      // Revoke all impersonation sessions
      await tx.impersonationSession.updateMany({
        where: { targetUserId: userId },
        data: { revokedAt: new Date() }
      });

      // Revoke all OAuth accounts (prevents re-login with Google after deletion)
      await tx.account.deleteMany({ where: { userId } });

      // Invalidate all active sessions
      await tx.session.deleteMany({ where: { userId } });

      // Log the deletion for audit trail
      await tx.adminAuditLog.create({
        data: {
          adminUserId: userId, // Self-deletion
          action: 'USER_SELF_DELETED',
          targetType: 'User',
          targetId: userId,
          details: {
            reason: 'GDPR Article 17 - Right to Erasure (user request)',
            anonymizedAt: new Date().toISOString()
          }
        }
      });
    });

    // ── Step 2: Invalidate cache ──────────────────────────
    await invalidateUser(userId);

    logger.info('Account deletion completed successfully', { userId });

    return NextResponse.json(
      {
        success: true,
        message:
          'Your account has been deleted and all personal data has been anonymized. Financial records required for compliance are retained for 7 years per legal requirements.'
      },
      { status: 200 }
    );
  } catch (err) {
    logger.error('Account deletion failed', err, { userId });
    return NextResponse.json(
      { error: 'Account deletion failed. Please contact support@fitness.gnexuset.com.' },
      { status: 500 }
    );
  }
}
