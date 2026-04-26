import { useState, useCallback } from 'react';
import { getWatchHistory, updateWatchProgress, type WatchHistoryItem, type HistoryContentType } from '../services/api';

export function useWatchHistory() {
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getWatchHistory();
      setHistory(data);
    } catch (err) {
      console.error('Failed to fetch history', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const updateProgress = async (contentId: string, contentType: HistoryContentType, progress: number) => {
    try {
      await updateWatchProgress({ contentId, contentType, progress });
    } catch (err) {
      console.error('Failed to update progress', err);
    }
  };

  return { history, loading, fetchHistory, updateProgress };
}
