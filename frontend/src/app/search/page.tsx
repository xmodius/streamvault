'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import ContentCard from '@/components/ContentCard';
import { searchContent, getGenres } from '@/services/api';
import { Genre, MOVIES, SERIES_LIST } from '@/lib/data';
import { SORT_OPTIONS } from '@/utils/constants';
import { normalizeGenres } from '@/utils/normalizeGenres';
import styles from './search.module.css';

function SearchPageContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(!!initialQuery);
  
  // Filters
  const [genres, setGenres] = useState<Genre[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<number | ''>('');
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedSort, setSelectedSort] = useState<string>('');

  // Fetch Genres for filter
  useEffect(() => {
    getGenres()
      .then(setGenres)
      .catch(() => {
        // Mock fallback
        setGenres([
          { id: 1, name: 'Action' },
          { id: 2, name: 'Sci-Fi' },
          { id: 3, name: 'Drama' },
          { id: 4, name: 'Comedy' },
          { id: 5, name: 'Thriller' }
        ]);
      });
  }, []);

  // Sync state with URL parameter if it changes
  useEffect(() => {
    setQuery(searchParams.get('q') || '');
  }, [searchParams]);

  // Fetch search results
  useEffect(() => {
    if (!query.trim() && !selectedGenre && !selectedYear && !selectedSort) {
      setResults([]);
      setLoading(false);
      return;
    }
    const fetchResults = async () => {
      setLoading(true);
      try {
        const data = await searchContent({
          q: query,
          genre: selectedGenre ? Number(selectedGenre) : undefined,
          year: selectedYear ? Number(selectedYear) : undefined,
          sort: selectedSort || undefined,
          limit: 50
        });
        setResults(data as any[]);
      } catch (err) {
        console.warn('Search API offline, falling back to mock search');
        // Mock search logic
        const q = query.toLowerCase();
        let allContent = [...MOVIES, ...SERIES_LIST];
        
        if (q) {
          allContent = allContent.filter(c => 
            c.title.toLowerCase().includes(q) || 
            c.description.toLowerCase().includes(q)
          );
        }
        
        if (selectedGenre) {
          allContent = allContent.filter(c => normalizeGenres(c.genres).some(g => g.id === Number(selectedGenre)));
        }
        
        if (selectedYear) {
          allContent = allContent.filter(c => c.release_year === Number(selectedYear));
        }
        
        if (selectedSort === 'rating') {
          allContent.sort((a, b) => b.rating - a.rating);
        } else if (selectedSort === 'year') {
          allContent.sort((a, b) => b.release_year - a.release_year);
        } else if (selectedSort === 'title') {
          allContent.sort((a, b) => a.title.localeCompare(b.title));
        }
        
        setResults(allContent);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [query, selectedGenre, selectedYear, selectedSort]);

  // Generate year options from current year down to 1980
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from(new Array(45), (val, index) => currentYear - index);

  return (
    <div className={styles.page}>
      <div className={`container ${styles.layout}`}>
        {/* Sidebar Filters */}
        <aside className={styles.sidebar}>
          <div className={styles.filterBlock}>
            <label htmlFor="search-input" className={styles.label}>Search Query</label>
            <input 
              id="search-input"
              type="text" 
              value={query} 
              onChange={(e) => setQuery(e.target.value)}
              className={styles.input}
              placeholder="Titles, descriptions..."
            />
          </div>

          <div className={styles.filterBlock}>
            <label htmlFor="genre-select" className={styles.label}>Genre</label>
            <select 
              id="genre-select" 
              className={styles.select}
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">All Genres</option>
              {genres.map(g => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>

          <div className={styles.filterBlock}>
            <label htmlFor="year-select" className={styles.label}>Release Year</label>
            <select 
              id="year-select" 
              className={styles.select}
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
            >
              <option value="">Any Year</option>
              {yearOptions.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div className={styles.filterBlock}>
            <label htmlFor="sort-select" className={styles.label}>Sort By</label>
            <select 
              id="sort-select" 
              className={styles.select}
              value={selectedSort}
              onChange={(e) => setSelectedSort(e.target.value)}
            >
              <option value="">Relevance</option>
              {SORT_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </aside>

        {/* Results Area */}
        <main className={styles.main}>
          <div className={styles.header}>
            <h1 className={styles.title}>
              {query ? `Search Results for "${query}"` : 'Advanced Search'}
            </h1>
            <p className={styles.subtitle}>
              {loading ? 'Searching...' : `${results.length} results found`}
            </p>
          </div>

          {loading ? (
            <div className={styles.emptyState}>
              <div className={styles.spinner} />
            </div>
          ) : results.length > 0 ? (
            <div className={styles.grid}>
              {results.map((item) => (
                <ContentCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'rgba(255,255,255,0.2)', marginBottom: '1rem' }}>
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <h3>No results found</h3>
              <p>Try adjusting your search query or filters.</p>
              <button 
                className="btn btn-primary" 
                style={{ marginTop: '1rem' }}
                onClick={() => {
                  setQuery('');
                  setSelectedGenre('');
                  setSelectedYear('');
                  setSelectedSort('');
                }}
              >
                Clear Filters
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div style={{ paddingTop: '8rem', textAlign: 'center' }}>Loading search...</div>}>
      <SearchPageContent />
    </Suspense>
  );
}
