"use client";

import { useFetch } from '@/hooks/useFetch';
import { MovieCard } from '@/components/MovieCard';
import SafeImage from '@/components/SafeImage';
import Link from 'next/link';

interface TvShow {
  id: number;
  name: string;
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  vote_average: number;
  first_air_date: string;
  genre_ids?: number[];
}

function TvRow({ title, endpoint }: { title: string; endpoint: string }) {
  const { data: shows, loading } = useFetch<TvShow[]>(endpoint, []);

  if (loading) {
    return (
      <div className="mb-10 px-4 md:px-12 animate-pulse">
        <h2 className="text-2xl font-bold text-white mb-4">{title}</h2>
        <div className="flex overflow-x-auto space-x-4 pb-4 scrollbar-hide">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="w-[260px] h-[390px] bg-gray-800 rounded-xl shrink-0" />
          ))}
        </div>
      </div>
    );
  }

  if (!shows || shows.length === 0) return null;

  return (
    <div className="mb-10 px-4 md:px-12">
      <h2 className="text-white text-xl md:text-2xl font-semibold mb-4 hover:text-gray-300 transition-colors cursor-pointer inline-flex items-center group">
        {title}
        <span className="text-cyan-400 opacity-0 group-hover:opacity-100 transition-all ml-2 text-sm">Explore All &rsaquo;</span>
      </h2>
      
      <div className="flex overflow-x-auto space-x-4 pb-4 -mx-4 px-4 md:-mx-12 md:px-12 scrollbar-hide scroll-smooth">
        {shows.map((show) => {
          const posterUrl = show.poster_path
            ? `https://image.tmdb.org/t/p/w780${show.poster_path}`
            : '/placeholder-poster.jpg';
          
          return (
            <Link 
              key={show.id} 
              href={`/watch/series/${show.id}`}
              className="group relative block transition-all duration-300 ease-out transform hover:scale-105 shrink-0 hover:z-50 rounded-xl overflow-hidden shadow-lg w-[260px] h-[390px]"
            >
              <div className="relative w-full h-full">
                <SafeImage
                  src={posterUrl}
                  alt={show.name}
                  variant="poster"
                  fill
                  sizes="260px"
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
                  <p className="text-white font-bold text-sm line-clamp-2">{show.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-yellow-400 text-xs font-semibold bg-black/60 px-2 py-1 rounded-md backdrop-blur-sm">
                      ★ {show.vote_average?.toFixed(1)}/10
                    </span>
                    {show.first_air_date && (
                      <span className="text-gray-300 text-xs">
                        {new Date(show.first_air_date).getFullYear()}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default function SeriesPage() {
  // Featured show from trending
  const { data: featured } = useFetch<TvShow[]>('/api/tv/trending', []);
  const heroShow = featured?.[0];

  return (
    <>
      {/* Hero Banner */}
      {heroShow && (
        <div className="relative w-full h-[60vh] md:h-[70vh] overflow-hidden">
          <SafeImage
            src={heroShow.backdrop_path
              ? `https://image.tmdb.org/t/p/original${heroShow.backdrop_path}`
              : '/placeholder-backdrop.jpg'}
            alt={heroShow.name}
            fill
            priority
            className="object-cover"
            variant="backdrop"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-transparent" />
          
          <div className="absolute bottom-0 left-0 p-6 md:p-12 max-w-2xl">
            <span className="inline-block px-3 py-1 text-xs font-semibold bg-purple-600 rounded-full mb-3">
              📺 TV SERIES
            </span>
            <h1 className="text-3xl md:text-5xl font-bold text-white mb-3 leading-tight">
              {heroShow.name}
            </h1>
            <div className="flex items-center gap-3 mb-3">
              <span className="text-yellow-400 font-semibold">★ {heroShow.vote_average?.toFixed(1)}</span>
              {heroShow.first_air_date && (
                <span className="text-gray-300 border border-gray-600 px-2 py-0.5 rounded text-sm">
                  {new Date(heroShow.first_air_date).getFullYear()}
                </span>
              )}
            </div>
            <p className="text-gray-300 text-sm md:text-base line-clamp-3">
              {heroShow.overview}
            </p>
            <div className="flex gap-3 mt-5">
              <Link 
                href={`/watch/series/${heroShow.id}`}
                className="px-6 py-3 bg-white text-black font-semibold rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
              >
                ▶ Watch Now
              </Link>
              <Link
                href={`/watch/series/${heroShow.id}`}
                className="px-6 py-3 bg-gray-700/60 text-white font-semibold rounded-lg hover:bg-gray-600/60 transition-colors backdrop-blur-sm flex items-center gap-2"
              >
                ℹ More Info
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Content Rows */}
      <div className="relative z-10 pb-20 -mt-20 space-y-12 pt-24">
        <TvRow title="🔥 Trending TV Shows" endpoint="/api/tv/trending" />
        <TvRow title="⭐ Popular Series" endpoint="/api/tv/popular" />
        <TvRow title="🏆 Top Rated" endpoint="/api/tv/top_rated" />
      </div>
    </>
  );
}
