'use client';

import { useEffect, useState } from 'react';
import { useProfile } from '@/context/ProfileContext';
import Carousel from './Carousel';
import { getPersonalizedRecommendations, getTrendingRecommendations } from '@/services/api';
import { Movie, Series } from '@/lib/data';

interface Props {
  allItems: (Movie | Series)[];
}

export default function RecommendedRow({ allItems }: Props) {
  const { watchHistory } = useProfile();
  const [recommended, setRecommended] = useState<(Movie | Series)[]>([]);
  const [trending, setTrending] = useState<(Movie | Series)[]>([]);

  useEffect(() => {
    // Extract history IDs
    const historyIds = Object.keys(watchHistory);
    
    // Fetch personalized
    getPersonalizedRecommendations(historyIds).then(ids => {
      const items = ids.map(id => allItems.find(c => c.id === id)).filter(Boolean) as (Movie | Series)[];
      setRecommended(items);
    });

    // Fetch trending
    getTrendingRecommendations().then(ids => {
      const items = ids.map(id => allItems.find(c => c.id === id)).filter(Boolean) as (Movie | Series)[];
      setTrending(items);
    });
  }, [watchHistory, allItems]);

  return (
    <>
      {recommended.length > 0 && (
        <Carousel
          title="✨ Recommended for You"
          items={recommended}
        />
      )}
      {trending.length > 0 && (
        <Carousel
          title="🔥 Trending Now"
          items={trending}
          showRank
        />
      )}
    </>
  );
}
