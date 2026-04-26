import { NextRequest, NextResponse } from 'next/server';
import { fetchMovieById, fetchMovieByTitle } from '@/lib/omdb';

/**
 * GET /api/omdb/details?id=tt3896198
 * GET /api/omdb/details?title=Guardians+of+the+Galaxy
 *
 * Returns full movie/show details from OMDb.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const id = searchParams.get('id');
  const title = searchParams.get('title');

  if (!id && !title) {
    return NextResponse.json(
      { error: 'Provide either "id" (IMDb ID) or "title" as a query parameter.' },
      { status: 400 }
    );
  }

  try {
    const data = id
      ? await fetchMovieById(id)
      : await fetchMovieByTitle(title!);

    return NextResponse.json(data);
  } catch (err: any) {
    console.error('[OMDb Details]', err.message);

    // "Movie not found" is a user-level error, not a 500
    const isNotFound = err.message?.toLowerCase().includes('not found');
    return NextResponse.json(
      { error: err.message || 'Failed to fetch from OMDb' },
      { status: isNotFound ? 404 : 500 }
    );
  }
}
