import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import SafeImage from '@/components/SafeImage';
import { useDebounce } from '@/hooks/useDebounce';
import { useSearchHistory } from '@/hooks/useSearchHistory';
import { searchContent } from '@/services/api';
import styles from './SearchBar.module.css';

interface SearchResult {
  id: string;
  title: string;
  poster_url: string;
  release_year: number;
}

export default function SearchBar() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const debouncedQuery = useDebounce(query, 300);
  const { history, addSearch, clearHistory } = useSearchHistory();

  // Handle outside click to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch live autocomplete results
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      return;
    }

    const fetchResults = async () => {
      setLoading(true);
      try {
        const data = await searchContent({ q: debouncedQuery, limit: 4 });
        if (data && data.length > 0) {
          setResults(data as SearchResult[]);
        } else {
          throw new Error('empty');
        }
      } catch {
        // Fallback: search mock data locally
        const { MOVIES, SERIES_LIST } = await import('@/lib/data');
        const q = debouncedQuery.toLowerCase();
        const allContent = [...MOVIES, ...SERIES_LIST];
        const matched = allContent
          .filter(c => c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q))
          .slice(0, 4)
          .map(c => ({ id: c.id, title: c.title, poster_url: c.poster_url, release_year: c.release_year }));
        setResults(matched);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [debouncedQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    addSearch(query);
    setIsOpen(false);
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  const handleHistoryClick = (term: string) => {
    setQuery(term);
    addSearch(term);
    setIsOpen(false);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  };

  const handleResultClick = (id: string, title: string) => {
    addSearch(title);
    setIsOpen(false);
    // Determine type? For now just go to search page with exact title to be safe,
    // or route directly to /watch if we had content type. 
    // We'll push to search page to show the specific result
    router.push(`/search?q=${encodeURIComponent(title)}`);
  };

  return (
    <div className={`${styles.searchWrap} ${isOpen ? styles.active : ''}`} ref={wrapperRef}>
      <form onSubmit={handleSearchSubmit} className={styles.inputForm}>
        <input
          type="search"
          placeholder="Search movies, series..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          className={styles.searchInput}
          id="nav-search-input"
          autoComplete="off"
        />
        <button type="submit" className={styles.iconBtn} aria-label="Search" id="nav-search-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
        </button>
      </form>

      {isOpen && (
        <div className={styles.dropdown}>
          {query.trim() === '' ? (
            /* History View */
            <div className={styles.historySection}>
              <div className={styles.historyHeader}>
                <h3>Recent Searches</h3>
                {history.length > 0 && (
                  <button onClick={clearHistory} className={styles.clearBtn}>Clear</button>
                )}
              </div>
              {history.length > 0 ? (
                <ul className={styles.historyList}>
                  {history.map((term, idx) => (
                    <li key={idx} onClick={() => handleHistoryClick(term)} className={styles.historyItem}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                      </svg>
                      {term}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.emptyText}>No recent searches</p>
              )}
            </div>
          ) : (
            /* Live Results View */
            <div className={styles.resultsSection}>
              {loading ? (
                <div className={styles.loadingWrapper}>
                  <div className={styles.spinner} />
                </div>
              ) : results.length > 0 ? (
                <ul className={styles.resultsList}>
                  {results.map((result) => (
                    <li key={result.id} onClick={() => handleResultClick(result.id, result.title)} className={styles.resultItem}>
                      <div className={styles.resultPoster}>
                        <SafeImage
                          src={result.poster_url}
                          alt={result.title}
                          variant="poster"
                          width={40}
                          height={60}
                          style={{ objectFit: 'cover' }}
                        />
                      </div>
                      <div className={styles.resultInfo}>
                        <h4>{result.title}</h4>
                        <span>{result.release_year}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className={styles.emptyText}>
                  No results found for &quot;{query}&quot;
                </div>
              )}
              
              {results.length > 0 && (
                <button 
                  className={styles.viewAllBtn}
                  onClick={(e) => { e.preventDefault(); handleSearchSubmit(e); }}
                >
                  View all results
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
