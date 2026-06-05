import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { NextRequest, NextResponse } from 'next/server';
import {
  getReferralMessageTemplates,
  createReferralMessageTemplate
} from '@/features/admin/api/service';
import { z } from 'zod';

const templateCreateSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  channel: z.enum(['general', 'email', 'sms', 'whatsapp']),
  subject: z.string().nullable().optional(),
  body: z.string().min(1, 'Body is required'),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional()
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const templates = await getReferralMessageTemplates();
    return NextResponse.json(templates);
  } catch (err) {
    logger.error('[GET_REFERRAL_TEMPLATES_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch templates' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = templateCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const template = await createReferralMessageTemplate(session.user.id, parsed.data);
    return NextResponse.json(template);
  } catch (err) {
    logger.error('[POST_REFERRAL_TEMPLATE_ERROR]', err);
    return NextResponse.json({ error: 'Failed to create template' }, { status: 500 });
  }
}
