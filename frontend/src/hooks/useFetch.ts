import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchWithTimeout } from '../lib/api-client';

interface UseFetchResult<T> {
  data: T;
  loading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

export function useFetch<T>(url: string, fallbackData: T, autoFetch: boolean = true): UseFetchResult<T> {
  // Store fallback in a ref to avoid re-triggering the effect when
  // the caller passes a new array/object literal each render.
  const fallbackRef = useRef(fallbackData);
  fallbackRef.current = fallbackData;

  const [data, setData] = useState<T>(fallbackData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchWithTimeout(url);
      setData(result);
      setError(null);
    } catch (err: any) {
      setData(fallbackRef.current);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [url]); // Only re-create when the URL changes

  useEffect(() => {
    if (autoFetch) {
      fetchData();
    }
  }, [autoFetch, fetchData]);

  return { data, loading, error, refetch: fetchData };
}
