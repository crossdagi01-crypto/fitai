/**
 * FitLife AI — Job Status Polling Endpoint
 *
 * Clients call this route after POSTing to /api/coach/generate-plan (async mode)
 * to get the current status and result of their background job.
 *
 * GET /api/coach/job-status/[jobId]
 * Returns: { status: 'queued' | 'processing' | 'done' | 'failed', result?, error? }
 */

import { auth } from '@/lib/auth';
import { getJobStatus } from '@/lib/cache';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  // Auth check — only the requesting user can poll their own jobs
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { jobId } = await params;

  if (!jobId || typeof jobId !== 'string') {
    return NextResponse.json({ error: 'Invalid jobId' }, { status: 400 });
  }

  const status = await getJobStatus(jobId);

  if (!status) {
    return NextResponse.json(
      {
        status: 'not_found',
        error: 'Job not found. It may have expired (jobs are stored for 2 hours).'
      },
      { status: 404 }
    );
  }

  // Return appropriate HTTP status codes based on job state
  const httpStatus = status.status === 'failed' ? 500 : status.status === 'done' ? 200 : 202; // queued or processing = 202 Accepted

  return NextResponse.json(status, { status: httpStatus });
}
