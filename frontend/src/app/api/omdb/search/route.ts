import { NextRequest, NextResponse } from 'next/server';
import { searchMovies } from '@/lib/omdb';

/**
 * GET /api/omdb/search?title=...&page=1&type=movie|series&year=2024
 *
 * Proxies search requests to the OMDb API while keeping the
 * API key on the server side.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const title = searchParams.get('title') || searchParams.get('q') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const type = searchParams.get('type') as 'movie' | 'series' | 'episode' | undefined;
  const yearStr = searchParams.get('year');
  const year = yearStr ? parseInt(yearStr, 10) : undefined;

  if (!title.trim()) {
    return NextResponse.json(
      { error: 'Missing required query parameter: title (or q)' },
      { status: 400 }
    );
  }

  try {
    const data = await searchMovies(title, page, type || undefined, year);

    if (data.Response === 'False') {
      return NextResponse.json(
        { error: data.Error || 'No results found', results: [], totalResults: 0 },
        { status: 200 }
      );
    }

    return NextResponse.json({
      results: data.Search || [],
      totalResults: parseInt(data.totalResults || '0', 10),
      page,
    });
  } catch (err: any) {
    console.error('[OMDb Search]', err.message);
    return NextResponse.json(
      { error: err.message || 'Failed to search OMDb' },
      { status: 500 }
    );
  }
}
