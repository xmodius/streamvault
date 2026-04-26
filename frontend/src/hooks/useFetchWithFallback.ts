import { useState, useEffect } from 'react';
import { API_BASE } from '../config';

export function useFetchWithFallback<T>(endpoint: string, fallbackData: T, timeoutMs: number = 10000) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    const fetchData = async () => {
      try {
        const res = await fetch(`${API_BASE}${endpoint}`, { signal: controller.signal });
        clearTimeout(timeout);
        
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        
        const json = await res.json();
        
        if (!cancelled) {
          setData(json);
          setError(null);
        }
      } catch (err: any) {
        if (err.name === 'AbortError') {
          console.log(`Fetch aborted for ${endpoint}`);
        } else {
          console.error(`Fetch failed for ${endpoint}:`, err);
        }
        if (!cancelled) {
          setData(fallbackData);
          setError(err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [endpoint, fallbackData, timeoutMs]);

  return { data, loading, error };
}
