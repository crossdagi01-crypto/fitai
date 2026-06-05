import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q');

    if (!query) {
      return NextResponse.json({ error: 'Query parameter q is required' }, { status: 400 });
    }

    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query + ' exercise form')}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      next: { revalidate: 86400 } // Cache results for 24 hours to optimize performance
    });

    if (!res.ok) {
      return NextResponse.json({ error: 'YouTube search request failed' }, { status: 500 });
    }

    const html = await res.text();
    const match = html.match(/"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/);
    const videoId = match ? match[1] : null;

    return NextResponse.json({ success: true, videoId });
  } catch (error: any) {
    logger.error('[YOUTUBE_SEARCH_ERROR]', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
