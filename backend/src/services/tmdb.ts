import axios from 'axios';

// Ensure TMDB_API_KEY is available in process.env, or fallback to an empty string to allow tests to pass if not provided.
const TMDB_API_KEY = process.env.TMDB_API_KEY || '';
const BASE_URL = 'https://api.themoviedb.org/3';

export const tmdbApi = axios.create({
  baseURL: BASE_URL,
  params: {
    api_key: TMDB_API_KEY,
  },
});

export interface TMDBMovie {
  id: number;
  title: string;
  overview: string;
  release_date: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  runtime?: number;
  genres?: { id: number; name: string }[];
}

export interface TMDBSeries {
  id: number;
  name: string;
  overview: string;
  first_air_date: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  number_of_seasons?: number;
  status?: string;
  genres?: { id: number; name: string }[];
}

export const searchTMDB = async (query: string, type: 'movie' | 'tv' = 'movie') => {
  const response = await tmdbApi.get(`/search/${type}`, {
    params: { query, include_adult: false },
  });
  return response.data.results;
};

export const getTMDBDetails = async (id: string | number, type: 'movie' | 'tv' = 'movie') => {
  const response = await tmdbApi.get(`/${type}/${id}`);
  return response.data;
};

export const getTMDBTrending = async (type: 'movie' | 'tv' = 'movie', window: 'day' | 'week' = 'week') => {
  const response = await tmdbApi.get(`/trending/${type}/${window}`);
  return response.data.results;
};

// Map TMDB image paths to full URLs
export const getTMDBImageUrl = (path: string | null, size: 'w500' | 'original' = 'original') => {
  if (!path) return null;
  return `https://image.tmdb.org/t/p/${size}${path}`;
};
