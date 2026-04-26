"use client";

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Hero from '@/components/Hero';
import { MovieRow } from '@/components/MovieRow';
import SocialDiscoveryRow from '@/components/SocialDiscoveryRow';
import ContinueWatchingRow from '@/components/ContinueWatchingRow';
import RecommendedRow from '@/components/RecommendedRow';
import GenreFilter from '@/components/GenreFilter';
import { useFetch } from '@/hooks/useFetch';
import { FALLBACK_TRENDING, FALLBACK_POPULAR, FALLBACK_SERIES } from '@/lib/fallbackData';

function HomeContent() {
  const searchParams = useSearchParams();
  const genreParam = searchParams.get('genre') || '';

  // Build genre-aware endpoints
  const genreSuffix = genreParam ? `&genre_name=${encodeURIComponent(genreParam)}` : '';
  
  const { data: popular, loading: loadingPop, error: errPop } = useFetch(
    `/api/content/movies?sort=rating&limit=10${genreSuffix}`, FALLBACK_POPULAR
  );
  const { data: trending, loading: loadingTrend, error: errTrend } = useFetch(
    `/api/content/movies?sort=year&limit=10${genreSuffix}`, FALLBACK_TRENDING
  );
  const { data: series, loading: loadingSeries, error: errSeries } = useFetch(
    `/api/content/series?sort=rating&limit=10${genreSuffix}`, FALLBACK_SERIES
  );

  const hasError = errPop || errTrend || errSeries;
  const isLoading = loadingPop || loadingTrend || loadingSeries;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex flex-col pt-20 px-4 md:px-12 space-y-8">
        <div className="w-full h-[60vh] bg-gray-800 animate-pulse rounded-xl" />
        <div className="w-full h-64 bg-gray-800 animate-pulse rounded-xl" />
        <div className="w-full h-64 bg-gray-800 animate-pulse rounded-xl" />
      </div>
    );
  }

  // Combine to feed 'allItems' props if components need them
  const allItems = [...(popular || []), ...(trending || []), ...(series || [])] as any[];

  return (
    <>
      {hasError && (
        <div className="bg-red-600 text-white p-2 text-center z-50 relative font-semibold">
          ⚠️ Backend offline – showing demo content
        </div>
      )}
      
      {popular && popular.length > 0 ? (
        <Hero items={popular.slice(0, 4) as any} />
      ) : (
        <div className="h-[60vh] flex items-center justify-center bg-gray-900 border-b border-white/5">
          <p className="text-gray-500 font-medium tracking-wide">No featured content available</p>
        </div>
      )}

      <div className="relative z-10 pb-20 -mt-20 space-y-12">
        <GenreFilter activeGenre={genreParam || 'All'} />
        <ContinueWatchingRow allItems={allItems} />
        <RecommendedRow allItems={allItems} />
        <MovieRow 
          title="🔥 Trending Now" 
          endpoint={`/api/content/movies?sort=year&limit=10${genreSuffix}`} 
        />
        <MovieRow 
          title="✨ Popular Releases" 
          endpoint={`/api/content/movies?sort=rating&limit=10${genreSuffix}`} 
        />
        <MovieRow 
          title="📺 Top Series" 
          endpoint={`/api/content/series?sort=rating&limit=10${genreSuffix}`} 
        />
        <SocialDiscoveryRow />
      </div>
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-black flex flex-col pt-20 px-4 md:px-12 space-y-8">
        <div className="w-full h-[60vh] bg-gray-800 animate-pulse rounded-xl" />
        <div className="w-full h-64 bg-gray-800 animate-pulse rounded-xl" />
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}
