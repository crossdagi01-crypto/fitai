import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { NextRequest, NextResponse } from 'next/server';
import {
  updateReferralMessageTemplate,
  deleteReferralMessageTemplate
} from '@/features/admin/api/service';
import { z } from 'zod';

const templateUpdateSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  channel: z.enum(['general', 'email', 'sms', 'whatsapp']).optional(),
  subject: z.string().nullable().optional(),
  body: z.string().min(1, 'Body is required').optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional()
});

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const parsed = templateUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const template = await updateReferralMessageTemplate(session.user.id, id, parsed.data);
    return NextResponse.json(template);
  } catch (err) {
    logger.error('[PATCH_REFERRAL_TEMPLATE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to update template' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await params;

  try {
    const template = await deleteReferralMessageTemplate(session.user.id, id);
    return NextResponse.json(template);
  } catch (err) {
    logger.error('[DELETE_REFERRAL_TEMPLATE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to delete template' }, { status: 500 });
  }
}
