import { auth } from '@/lib/auth';
import { logger } from '@/lib/logger';
import { NextRequest, NextResponse } from 'next/server';

function getAmharicQuery(query: string): string {
  const lower = query.toLowerCase();

  // Dictionary mapping common phonetic Ethiopian dishes to Amharic script
  const dictionary: { [key: string]: string } = {
    'doro wat': 'ዶሮ ወጥ',
    'doro wot': 'ዶሮ ወጥ',
    'misir wat': 'ምስር ወጥ',
    'misir wot': 'ምስር ወጥ',
    'shiro wat': 'ሽሮ ወጥ',
    'shiro wot': 'ሽሮ ወጥ',
    shiro: 'ሽሮ',
    tibs: 'ጥብስ',
    'beef tibs': 'የበሬ ጥብስ',
    'shekla tibs': 'ሸክላ ጥብስ',
    kitfo: 'ክትፎ',
    injera: 'እንጀራ',
    gomen: 'ጎመን',
    'key wat': 'ቀይ ወጥ',
    'key wot': 'ቀይ ወጥ',
    firfir: 'ፍርፍር',
    fitfit: 'ፍትፍት',
    genfo: 'ገንፎ',
    chechebsa: 'ጨጨብሳ',
    'kik alicha': 'ክክ አልጫ',
    'kik wat': 'ክክ ወጥ',
    'kik wot': 'ክክ ወጥ',
    bula: 'ቡላ',
    'defo dabo': 'ደፎ ዳቦ',
    dabo: 'ዳቦ',
    samboosa: 'ሳምቡሳ',
    sambusa: 'ሳምቡሳ'
  };

  // Check if we have a matching key in the query
  for (const [english, amharic] of Object.entries(dictionary)) {
    if (lower.includes(english)) {
      return amharic;
    }
  }

  // If query is generally Ethiopian but no direct match
  if (
    lower.includes('ethiopian') ||
    lower.includes('wat') ||
    lower.includes('wot') ||
    lower.includes('injera') ||
    lower.includes('tibs')
  ) {
    // Append Ethiopian food in Amharic
    return query.replace(/ethiopian/gi, '').trim() + ' የኢትዮጵያ ምግብ';
  }

  return query;
}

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

    let searchQuery = query;
    let suffix = ' recipe how to cook';

    // Apply Amharic translation for Ethiopian foods
    const amharicSearch = getAmharicQuery(query);
    if (amharicSearch !== query) {
      searchQuery = amharicSearch;
      suffix = ' አሰራር'; // Amharic word for "recipe / how to prepare"
    }

    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery + suffix)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      next: { revalidate: 86400 } // Cache results for 24 hours
    });

    if (!res.ok) {
      return NextResponse.json({ error: 'YouTube search request failed' }, { status: 500 });
    }

    const html = await res.text();
    const match = html.match(/"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/);
    const videoId = match ? match[1] : null;

    return NextResponse.json({ success: true, videoId, searchedQuery: searchQuery + suffix });
  } catch (error: any) {
    logger.error('[YOUTUBE_MEAL_SEARCH_ERROR]', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
