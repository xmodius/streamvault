/**
 * OMDb API bridge — server-side only.
 * This file should only be imported from Next.js API routes (app/api/…/route.ts).
 * The OMDB_API_KEY environment variable is NOT prefixed with NEXT_PUBLIC_,
 * so it is never shipped to the browser.
 */

const OMDB_API_KEY = process.env.OMDB_API_KEY;
const OMDB_BASE = 'https://www.omdbapi.com/';

if (!OMDB_API_KEY) {
  console.warn('[OMDb] OMDB_API_KEY is not set — OMDb routes will return errors.');
}

/* ─── Type helpers ─── */

export interface OmdbMovie {
  Title: string;
  Year: string;
  imdbID: string;
  Type: string;
  Poster: string;
  Rated?: string;
  Released?: string;
  Runtime?: string;
  Genre?: string;
  Director?: string;
  Writer?: string;
  Actors?: string;
  Plot?: string;
  Language?: string;
  Country?: string;
  Awards?: string;
  Ratings?: { Source: string; Value: string }[];
  Metascore?: string;
  imdbRating?: string;
  imdbVotes?: string;
  BoxOffice?: string;
  Production?: string;
  Response: string;
  Error?: string;
}

export interface OmdbSearchResult {
  Search?: {
    Title: string;
    Year: string;
    imdbID: string;
    Type: string;
    Poster: string;
  }[];
  totalResults?: string;
  Response: string;
  Error?: string;
}

/* ─── Fetchers ─── */

/** Fetch a single movie/show by its exact title. */
export async function fetchMovieByTitle(title: string): Promise<OmdbMovie> {
  const url = `${OMDB_BASE}?apikey=${OMDB_API_KEY}&t=${encodeURIComponent(title)}&plot=full`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OMDb HTTP ${res.status}`);
  const data: OmdbMovie = await res.json();
  if (data.Response === 'False') throw new Error(data.Error || 'Movie not found');
  return data;
}

/** Fetch a single movie/show by its IMDb ID (e.g. "tt3896198"). */
export async function fetchMovieById(imdbId: string): Promise<OmdbMovie> {
  const url = `${OMDB_BASE}?apikey=${OMDB_API_KEY}&i=${encodeURIComponent(imdbId)}&plot=full`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OMDb HTTP ${res.status}`);
  const data: OmdbMovie = await res.json();
  if (data.Response === 'False') throw new Error(data.Error || 'Movie not found');
  return data;
}

/** Search OMDb by a free-text query. Returns a paginated list. */
export async function searchMovies(
  query: string,
  page: number = 1,
  type?: 'movie' | 'series' | 'episode',
  year?: number
): Promise<OmdbSearchResult> {
  let url = `${OMDB_BASE}?apikey=${OMDB_API_KEY}&s=${encodeURIComponent(query)}&page=${page}`;
  if (type) url += `&type=${type}`;
  if (year) url += `&y=${year}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OMDb HTTP ${res.status}`);
  const data: OmdbSearchResult = await res.json();
  return data;
}
