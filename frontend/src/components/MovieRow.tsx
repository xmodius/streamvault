'use client';

import { useFetch } from '@/hooks/useFetch';
import { FALLBACK_TRENDING, FALLBACK_POPULAR, FALLBACK_SERIES } from '@/lib/fallbackData';
import { MovieCard } from './MovieCard';

interface MovieRowProps {
  title: string;
  endpoint: string;
}

export const MovieRow = ({ title, endpoint }: MovieRowProps) => {
  const contentType = endpoint.includes('/series') ? 'series' : 'movie';
  const fallback = endpoint.includes('trending') ? FALLBACK_TRENDING : 
                   endpoint.includes('series') ? FALLBACK_SERIES : FALLBACK_POPULAR;
  const { data: movies, loading, error } = useFetch<any[]>(endpoint, fallback);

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
  
  if (!movies || movies.length === 0) return null;

  return (
    <div className="mb-10 px-4 md:px-12">
      <h2 className="text-white text-xl md:text-2xl font-semibold mb-4 hover:text-gray-300 transition-colors cursor-pointer inline-flex items-center group">
        {title}
        <span className="text-cyan-400 opacity-0 group-hover:opacity-100 transition-all ml-2 text-sm">Explore All &rsaquo;</span>
      </h2>
      
      <div className="flex overflow-x-auto space-x-4 pb-4 -mx-4 px-4 md:-mx-12 md:px-12 scrollbar-hide scroll-smooth">
        {movies.map((movie) => (
          <MovieCard key={movie.id} movie={movie} contentType={contentType} />
        ))}
      </div>
    </div>
  );
};
