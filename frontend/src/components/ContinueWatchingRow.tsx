'use client';

import { useProfile } from '@/context/ProfileContext';
import Carousel from './Carousel';

interface Props {
  allItems: any[];
}

export default function ContinueWatchingRow({ allItems }: Props) {
  const { watchHistory } = useProfile();

  // Filter items that are in the watch history and sort by most recently watched
  const historyItems = Object.values(watchHistory).sort((a, b) => b.lastWatched - a.lastWatched);
  
  if (historyItems.length === 0) return null;

  const continueWatchingItems = historyItems.map(h => {
    const item = allItems.find(i => i.id === h.id);
    if (!item) return null;
    return { ...item, watchProgress: h.progress };
  }).filter(Boolean);

  if (continueWatchingItems.length === 0) return null;

  return (
    <Carousel
      title="⏯️ Continue Watching"
      items={continueWatchingItems}
    />
  );
}
