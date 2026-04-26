import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const title = searchParams.get('title');

  // Check if API key exists on the server
  const apiKey = process.env.OMDB_API_KEY;
  const hasKey = !!apiKey && apiKey.trim().length > 0;

  // We always return the key status so the frontend can display the badge
  if (!title) {
    return NextResponse.json({ 
      hasServerKey: hasKey,
      error: 'Missing title parameter' 
    }, { status: 400 });
  }

  if (!hasKey) {
    return NextResponse.json({ 
      hasServerKey: false,
      error: 'OMDb API key is missing on the server' 
    }, { status: 500 });
  }

  try {
    // Call OMDb API securely on the server
    const response = await fetch(
      `https://www.omdbapi.com/?apikey=${apiKey}&t=${encodeURIComponent(title)}`
    );

    if (!response.ok) {
      return NextResponse.json({ 
        hasServerKey: hasKey,
        error: `OMDb Network Error: ${response.status} ${response.statusText}` 
      }, { status: 500 });
    }

    const data = await response.json();

    // Check for OMDb-specific logical errors (e.g., "Movie not found!")
    if (data.Response === 'False') {
      return NextResponse.json({ 
        hasServerKey: hasKey,
        error: data.Error || 'Movie not found' 
      }, { status: 404 });
    }

    // Success! Return the data along with the key status flag.
    // Notice we do NOT return the API key itself.
    return NextResponse.json({
      hasServerKey: hasKey,
      data
    });

  } catch (error: any) {
    return NextResponse.json({ 
      hasServerKey: hasKey,
      error: error.message || 'An unexpected error occurred while contacting OMDb' 
    }, { status: 500 });
  }
}
