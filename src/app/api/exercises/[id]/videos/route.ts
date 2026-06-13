import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logger } from '@/lib/logger';

// GET /api/exercises/[id]/videos?refresh=true
// Returns up to 3 YouTube instructional videos for the exercise.
// If videoUrl is already set and refresh is not requested, returns cached data.
// If YOUTUBE_API_KEY is not configured, returns realistic mock data.

type Params = { params: Promise<{ id: string }> };

interface YouTubeVideo {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  embedUrl: string;
  watchUrl: string;
}

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const forceRefresh = req.nextUrl.searchParams.get('refresh') === 'true';

    const exercise = await prisma.exercise.findUnique({
      where: { id },
      select: { id: true, name: true, slug: true, videoUrl: true, keywords: true }
    });

    if (!exercise) {
      return NextResponse.json({ error: 'Exercise not found' }, { status: 404 });
    }

    // ── Return cached video if it exists and no refresh forced ─────────
    if (exercise.videoUrl && !forceRefresh) {
      return NextResponse.json({
        exerciseId: id,
        exerciseName: exercise.name,
        videos: [
          {
            videoId: exercise.videoUrl,
            title: `${exercise.name} Tutorial`,
            embedUrl: exercise.videoUrl.startsWith('http')
              ? exercise.videoUrl
              : `https://www.youtube.com/embed/${exercise.videoUrl}`,
            watchUrl: exercise.videoUrl.startsWith('http')
              ? exercise.videoUrl
              : `https://www.youtube.com/watch?v=${exercise.videoUrl}`,
            source: 'cached'
          }
        ]
      });
    }

    const youtubeApiKey = process.env.YOUTUBE_API_KEY;

    // ── Fetch from YouTube Data API v3 ─────────────────────────────────
    if (youtubeApiKey) {
      try {
        const searchQuery = [
          exercise.name,
          ...(exercise.keywords ?? []).slice(0, 2),
          'exercise tutorial form'
        ]
          .join(' ')
          .trim();

        const params = new URLSearchParams({
          part: 'snippet',
          q: searchQuery,
          type: 'video',
          videoDuration: 'medium',
          videoEmbeddable: 'true',
          maxResults: '3',
          relevanceLanguage: 'en',
          safeSearch: 'strict',
          key: youtubeApiKey
        });

        const response = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);

        if (!response.ok) {
          throw new Error(`YouTube API error: ${response.status}`);
        }

        const data = await response.json();
        const videos: YouTubeVideo[] = (data.items ?? []).map((item: any) => ({
          videoId: item.id.videoId,
          title: item.snippet.title,
          channelTitle: item.snippet.channelTitle,
          thumbnailUrl:
            item.snippet.thumbnails?.medium?.url ?? item.snippet.thumbnails?.default?.url,
          embedUrl: `https://www.youtube.com/embed/${item.id.videoId}`,
          watchUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`
        }));

        // Auto-persist the first result as the canonical videoUrl
        if (videos.length > 0) {
          await prisma.exercise.update({
            where: { id },
            data: {
              videoUrl: videos[0].watchUrl,
              thumbnailUrl: videos[0].thumbnailUrl
            }
          });
        }

        logger.info('[EXERCISE_VIDEOS] Fetched from YouTube', {
          exerciseId: id,
          count: videos.length
        });

        return NextResponse.json({
          exerciseId: id,
          exerciseName: exercise.name,
          videos,
          source: 'youtube'
        });
      } catch (ytErr) {
        logger.error('[EXERCISE_VIDEOS] YouTube API failed, falling back to mock', ytErr);
      }
    }

    // ── Fallback: curated mock data when key is absent ─────────────────
    const mockVideos: YouTubeVideo[] = [
      {
        videoId: 'IODxDxX7oi4',
        title: `${exercise.name} — Perfect Form Guide (2024)`,
        channelTitle: 'AthleanX',
        thumbnailUrl: `https://img.youtube.com/vi/IODxDxX7oi4/mqdefault.jpg`,
        embedUrl: `https://www.youtube.com/embed/IODxDxX7oi4`,
        watchUrl: `https://www.youtube.com/watch?v=IODxDxX7oi4`
      },
      {
        videoId: 'ykJmrZ5v0Oo',
        title: `${exercise.name} for Beginners — Step by Step`,
        channelTitle: 'Jeff Nippard',
        thumbnailUrl: `https://img.youtube.com/vi/ykJmrZ5v0Oo/mqdefault.jpg`,
        embedUrl: `https://www.youtube.com/embed/ykJmrZ5v0Oo`,
        watchUrl: `https://www.youtube.com/watch?v=ykJmrZ5v0Oo`
      },
      {
        videoId: 'gey73xiS8F4',
        title: `3 Common ${exercise.name} Mistakes to Avoid`,
        channelTitle: 'Renaissance Periodization',
        thumbnailUrl: `https://img.youtube.com/vi/gey73xiS8F4/mqdefault.jpg`,
        embedUrl: `https://www.youtube.com/embed/gey73xiS8F4`,
        watchUrl: `https://www.youtube.com/watch?v=gey73xiS8F4`
      }
    ];

    return NextResponse.json({
      exerciseId: id,
      exerciseName: exercise.name,
      videos: mockVideos,
      source: 'mock'
    });
  } catch (err) {
    logger.error('[EXERCISE_VIDEOS_ERROR]', err);
    return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
  }
}
