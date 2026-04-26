'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import ContentCard from '@/components/ContentCard';
import { getMovies, getSeries, getGenres } from '@/services/api';
import { Movie, Series, MOVIES, SERIES_LIST, GENRES as MOCK_GENRES } from '@/lib/data';
import { normalizeGenres } from '@/utils/normalizeGenres';
import styles from './browse.module.css';

type SortKey = 'rating' | 'year' | 'title';

export default function BrowsePage() {
  const params = useSearchParams();
  const initialType = params.get('type') ?? 'all';
  const initialGenre = params.get('genre') ? Number(params.get('genre')) : null;

  const [type, setType] = useState(initialType);
  const [genreId, setGenreId] = useState<number | null>(initialGenre);
  const [sort, setSort] = useState<SortKey>('rating');
  const [query, setQuery] = useState('');

  const [results, setResults] = useState<(Movie | Series | Record<string, unknown>)[]>([]);
  const [genres, setGenres] = useState(MOCK_GENRES);
  const [loading, setLoading] = useState(true);

  // Fetch Genres
  useEffect(() => {
    getGenres()
      .then(setGenres)
      .catch(() => setGenres(MOCK_GENRES));
  }, []);

  // Fetch Content based on filters
  useEffect(() => {
    const sortItems = (items: any[]) => {
      return [...items].sort((a, b) => {
        if (sort === 'rating') return b.rating - a.rating;
        if (sort === 'year') return b.release_year - a.release_year;
        return a.title.localeCompare(b.title);
      });
    };

    const filterByGenre = (items: any[]) => {
      if (!genreId) return items;
      return items.filter(item => normalizeGenres(item.genres).some((g: any) => g.id === genreId));
    };

    const fetchContent = async () => {
      setLoading(true);
      try {
        const fetchParams = {
          genre: genreId || undefined,
          sort,
          limit: 50,
        };

        if (type === 'movie') {
          const m = await getMovies(fetchParams);
          // If API returns sparse results, supplement with mock data
          const threshold = (m as any[]).length < 10
            ? [...m, ...(MOVIES as any[])].slice(0, 50)
            : m;
          setResults(threshold as any[]);
        } else if (type === 'series') {
          const s = await getSeries(fetchParams);
          const threshold = (s as any[]).length < 10
            ? [...s, ...(SERIES_LIST as any[])].slice(0, 50)
            : s;
          setResults(threshold as any[]);
        } else {
          const [m, s] = await Promise.all([
            getMovies(fetchParams),
            getSeries(fetchParams),
          ]);
          // Supplement sparse combined results with mock data
          const combined = [...m, ...s] as any[];
          const threshold = combined.length < 10
            ? [...combined, ...MOVIES, ...SERIES_LIST].slice(0, 50)
            : combined;
          setResults(sortItems(threshold));
        }
      } catch {
        // Fallback to mock data
        console.error('API unavailable, using mock data for browse');
        let mockResults: (Movie | Series)[] = [];
        if (type === 'movie') mockResults = [...MOVIES];
        else if (type === 'series') mockResults = [...SERIES_LIST];
        else mockResults = [...MOVIES, ...SERIES_LIST];

        setResults(sortItems(filterByGenre(mockResults)));
      } finally {
        setLoading(false);
      }
    };

    fetchContent();
  }, [type, genreId, sort]);
  const filteredResults = useMemo(
    () =>
      query.trim()
        ? results.filter((c: any) => c.title?.toLowerCase().includes(query.toLowerCase()))
        : results,
    [query, results]
  );

  return (
    <div className={styles.page}>
      <div className={`${styles.header} container`}>
        <h1 className={styles.title}>Browse Content</h1>
        <p className={styles.subtitle}>
          {loading ? 'Loading...' : `${filteredResults.length} title${filteredResults.length !== 1 ? 's' : ''} found`}
        </p>
      </div>

      {/* Filters bar */}
      <div className={`${styles.filters} container`}>
        {/* Search */}
        <div className={styles.searchWrap}>
          <svg className={styles.searchIcon} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            id="browse-search"
            type="search"
            placeholder="Search titles…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={styles.searchInput}
          />
        </div>

        {/* Type tabs */}
        <div className={styles.tabs} role="tablist" aria-label="Content type">
          {(['all', 'movie', 'series'] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={type === t}
              className={`${styles.tab} ${type === t ? styles.tabActive : ''}`}
              onClick={() => setType(t)}
              id={`browse-tab-${t}`}
            >
              {t === 'all' ? 'All' : t === 'movie' ? 'Movies' : 'Series'}
            </button>
          ))}
        </div>

        {/* Sort */}
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className={styles.select}
          id="browse-sort"
          aria-label="Sort by"
        >
          <option value="rating">Top Rated</option>
          <option value="year">Newest First</option>
          <option value="title">A – Z</option>
        </select>
      </div>

      {/* Genre pills */}
      <div className={`${styles.genreRow} container`}>
        <button
          className={`${styles.gPill} ${genreId === null ? styles.gPillActive : ''}`}
          onClick={() => setGenreId(null)}
          id="genre-all"
        >
          All Genres
        </button>
        {genres.map((g) => (
          <button
            key={g.id}
            className={`${styles.gPill} ${genreId === g.id ? styles.gPillActive : ''}`}
            onClick={() => setGenreId(genreId === g.id ? null : g.id)}
            id={`browse-genre-${g.id}`}
          >
            {g.name}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className={`${styles.grid} container`}>
        {loading ? (
          <div className={styles.empty}>Loading...</div>
        ) : filteredResults.length > 0 ? (
          filteredResults.map((item: any) => <ContentCard key={item.id} item={item} />)
        ) : (
          <div className={styles.empty}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--clr-text-faint)', marginBottom: '1rem' }}>
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            <p>No titles match your filters.</p>
            <button className="btn btn-ghost" style={{ marginTop: '1rem' }} onClick={() => { setType('all'); setGenreId(null); setQuery(''); }}>
              Clear filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
