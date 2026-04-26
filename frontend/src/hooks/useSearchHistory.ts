import { useState, useEffect, useCallback } from 'react';
import { STORAGE_KEYS } from '../utils/constants';

export function useSearchHistory(maxItems: number = 5) {
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEYS.SEARCH_HISTORY);
      if (stored) {
        try {
          setHistory(JSON.parse(stored));
        } catch {
          // ignore
        }
      }
    }
  }, []);

  const addSearch = useCallback((term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;

    setHistory((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, maxItems);
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEYS.SEARCH_HISTORY, JSON.stringify(updated));
      }
      return updated;
    });
  }, [maxItems]);

  const clearHistory = useCallback(() => {
    setHistory([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEYS.SEARCH_HISTORY);
    }
  }, []);

  return { history, addSearch, clearHistory };
}
