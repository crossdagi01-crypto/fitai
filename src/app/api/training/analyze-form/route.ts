import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { auth } from '@/lib/auth';
import { analyzeExerciseForm } from '@/lib/advanced-training';
import { z } from 'zod';

const FormSchema = z.object({
  exerciseId: z.string(),
  videoUrl: z.string().url().optional()
});

// POST /api/training/analyze-form - analyze exercise form
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { exerciseId, videoUrl } = FormSchema.parse(body);

    const analysis = await analyzeExerciseForm(exerciseId, videoUrl ?? '');
    return NextResponse.json({ success: true, ...analysis });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0].message }, { status: 400 });
    }
    logger.error('[FORM_ANALYSIS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to analyze form' }, { status: 500 });
  }
}
