'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import Link from 'next/link';
import SafeImage from '@/components/SafeImage';

interface OmdbResult {
  Title: string;
  Year: string;
  imdbID: string;
  Type: string;
  Poster: string;
}

interface OmdbDetail {
  Title: string;
  Year: string;
  Rated: string;
  Released: string;
  Runtime: string;
  Genre: string;
  Director: string;
  Writer: string;
  Actors: string;
  Plot: string;
  Language: string;
  Country: string;
  Awards: string;
  Poster: string;
  Ratings: { Source: string; Value: string }[];
  Metascore: string;
  imdbRating: string;
  imdbVotes: string;
  BoxOffice: string;
  imdbID: string;
  Type: string;
  Error?: string;
}

export default function MoviesPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<OmdbResult[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [typeFilter, setTypeFilter] = useState<'' | 'movie' | 'series'>('');
  const [yearFilter, setYearFilter] = useState('');

  // Detail modal
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<OmdbDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const doSearch = useCallback(async (q: string, p: number, type: string, year: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ title: q, page: String(p) });
      if (type) params.set('type', type);
      if (year) params.set('year', year);

      const res = await fetch(`/api/omdb/search?${params.toString()}`);
      const data = await res.json();

      if (data.error && (!data.results || data.results.length === 0)) {
        setError(data.error);
        setResults([]);
        setTotalResults(0);
      } else {
        setResults(data.results || []);
        setTotalResults(data.totalResults || 0);
      }
    } catch {
      setError('Something went wrong. Please try again.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    doSearch(query, 1, typeFilter, yearFilter);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    doSearch(query, newPage, typeFilter, yearFilter);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Fetch detail when a card is clicked
  useEffect(() => {
    if (!selectedId) { setDetail(null); return; }
    setDetailLoading(true);
    fetch(`/api/omdb/details?id=${selectedId}`)
      .then(r => r.json())
      .then(d => {
        if (d.Error) { setDetail(null); } else { setDetail(d); }
      })
      .catch(() => setDetail(null))
      .finally(() => setDetailLoading(false));
  }, [selectedId]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (selectedId) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [selectedId]);

  const totalPages = Math.ceil(totalResults / 10); // OMDb returns 10 per page

  return (
    <div className="min-h-screen bg-black pt-24 pb-20">
      {/* ── Header ── */}
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        <h1 className="text-3xl md:text-5xl font-bold text-white mb-2 tracking-tight">
          🎬 Movie Search
        </h1>
        <p className="text-gray-400 text-sm md:text-base mb-8">
          Powered by the OMDb API — search millions of movies and TV shows
        </p>

        {/* ── Search Form ── */}
        <form onSubmit={handleSubmit} className="mb-10">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                id="omdb-search"
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search movies, TV shows..."
                aria-label="Search movies"
                title="Search movies"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-5 py-3.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all text-base"
              />
              <svg
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>

            {/* Filters */}
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value as '' | 'movie' | 'series')}
              aria-label="Content type filter"
              title="Content type"
              className="bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all cursor-pointer min-w-[130px]"
            >
              <option value="">All Types</option>
              <option value="movie">🎥 Movies</option>
              <option value="series">📺 Series</option>
            </select>

            <input
              type="number"
              value={yearFilter}
              onChange={e => setYearFilter(e.target.value)}
              placeholder="Year"
              title="Release year"
              aria-label="Release year filter"
              min="1900"
              max={new Date().getFullYear()}
              className="bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all w-[110px]"
            />

            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-8 py-3.5 rounded-xl transition-all duration-200 shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 active:scale-95 whitespace-nowrap"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Searching...
                </span>
              ) : 'Search'}
            </button>
          </div>
        </form>

        {/* ── Error State ── */}
        {error && (
          <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl px-5 py-4 mb-8">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* ── Loading Skeleton ── */}
        {loading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[2/3] bg-white/5 rounded-xl mb-3" />
                <div className="h-4 bg-white/5 rounded w-3/4 mb-2" />
                <div className="h-3 bg-white/5 rounded w-1/2" />
              </div>
            ))}
          </div>
        )}

        {/* ── Results Grid ── */}
        {!loading && results.length > 0 && (
          <>
            <p className="text-gray-400 text-sm mb-5">
              Showing page {page} of {totalPages} ({totalResults} total results)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
              {results.map((item) => (
                <button
                  key={item.imdbID}
                  onClick={() => setSelectedId(item.imdbID)}
                  className="group text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-500/50 rounded-xl transition-all"
                >
                  <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-white/5 mb-3 ring-1 ring-white/5 group-hover:ring-cyan-500/30 transition-all duration-300">
                    {item.Poster && item.Poster !== 'N/A' ? (
                      <SafeImage
                        src={item.Poster}
                        alt={item.Title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-gray-600">
                          <rect x="2" y="2" width="20" height="20" rx="3" /><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5" />
                        </svg>
                      </div>
                    )}
                    {/* Type badge */}
                    <span className={`absolute top-2 right-2 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      item.Type === 'series' 
                        ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30' 
                        : 'bg-violet-500/20 text-violet-400 border border-violet-500/30'
                    }`}>
                      {item.Type}
                    </span>
                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                      <span className="text-xs text-cyan-400 font-medium">Click for details →</span>
                    </div>
                  </div>
                  <h3 className="text-white text-sm font-semibold truncate group-hover:text-cyan-400 transition-colors">
                    {item.Title}
                  </h3>
                  <p className="text-gray-500 text-xs mt-0.5">{item.Year}</p>
                </button>
              ))}
            </div>

            {/* ── Pagination ── */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-12">
                <button
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="px-4 py-2 rounded-lg bg-white/5 text-white border border-white/10 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all text-sm"
                >
                  ← Previous
                </button>
                <span className="text-gray-400 text-sm px-4">
                  Page {page} / {totalPages}
                </span>
                <button
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  className="px-4 py-2 rounded-lg bg-white/5 text-white border border-white/10 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all text-sm"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}

        {/* ── Empty State ── */}
        {!loading && !error && results.length === 0 && query === '' && (
          <div className="text-center py-20">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-white/5 border border-white/10 mb-6">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-gray-500">
                <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <h3 className="text-white text-xl font-semibold mb-2">Search for movies &amp; TV shows</h3>
            <p className="text-gray-500 max-w-md mx-auto">
              Type a title above and hit search to find detailed information about any movie or TV show.
            </p>
            <div className="flex flex-wrap gap-2 justify-center mt-6">
              {['Inception', 'Breaking Bad', 'The Matrix', 'Interstellar', 'Stranger Things'].map(t => (
                <button
                  key={t}
                  onClick={() => { setQuery(t); doSearch(t, 1, typeFilter, yearFilter); }}
                  className="px-4 py-2 rounded-full bg-white/5 border border-white/10 text-gray-300 text-sm hover:bg-white/10 hover:border-white/20 transition-all"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Detail Modal ── */}
      {selectedId && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
          onClick={() => setSelectedId(null)}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

          {/* Modal card */}
          <div
            className="relative z-10 bg-[#111] border border-white/10 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setSelectedId(null)}
              className="absolute top-4 right-4 z-20 w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
              aria-label="Close detail modal"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
              </svg>
            </button>

            {detailLoading ? (
              <div className="flex items-center justify-center py-20">
                <svg className="animate-spin h-8 w-8 text-cyan-400" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </div>
            ) : detail ? (
              <div className="flex flex-col md:flex-row">
                {/* Poster */}
                <div className="md:w-[280px] shrink-0">
                  <div className="relative aspect-[2/3] md:rounded-l-2xl md:rounded-tr-none rounded-t-2xl overflow-hidden">
                    {detail.Poster && detail.Poster !== 'N/A' ? (
                      <SafeImage
                        src={detail.Poster}
                        alt={detail.Title}
                        fill
                        className="object-cover"
                        sizes="280px"
                        priority
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
                        <span className="text-gray-600 text-sm">No Poster</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 p-6 md:p-8">
                  <h2 className="text-2xl md:text-3xl font-bold text-white mb-1">{detail.Title}</h2>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-gray-400 mb-4">
                    <span>{detail.Year}</span>
                    {detail.Rated && detail.Rated !== 'N/A' && (
                      <span className="px-2 py-0.5 rounded border border-white/10 text-xs">{detail.Rated}</span>
                    )}
                    {detail.Runtime && detail.Runtime !== 'N/A' && <span>• {detail.Runtime}</span>}
                    <span className="capitalize px-2 py-0.5 rounded-full bg-white/5 text-xs">{detail.Type}</span>
                  </div>

                  {/* Ratings */}
                  {detail.imdbRating && detail.imdbRating !== 'N/A' && (
                    <div className="flex items-center gap-4 mb-5">
                      <div className="flex items-center gap-1.5 bg-yellow-500/10 text-yellow-400 px-3 py-1.5 rounded-lg">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
                        </svg>
                        <span className="font-bold text-sm">{detail.imdbRating}</span>
                        <span className="text-yellow-500/60 text-xs">/10</span>
                      </div>
                      {detail.imdbVotes && detail.imdbVotes !== 'N/A' && (
                        <span className="text-xs text-gray-500">{detail.imdbVotes} votes</span>
                      )}
                      {detail.Metascore && detail.Metascore !== 'N/A' && (
                        <div className={`px-2 py-1 rounded text-xs font-bold ${
                          parseInt(detail.Metascore) >= 60 ? 'bg-green-500/20 text-green-400' :
                          parseInt(detail.Metascore) >= 40 ? 'bg-yellow-500/20 text-yellow-400' :
                          'bg-red-500/20 text-red-400'
                        }`}>
                          Meta: {detail.Metascore}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Genre pills */}
                  {detail.Genre && detail.Genre !== 'N/A' && (
                    <div className="flex flex-wrap gap-2 mb-5">
                      {detail.Genre.split(', ').map(g => (
                        <span key={g} className="text-xs px-3 py-1 rounded-full bg-white/5 text-gray-300 border border-white/10">
                          {g}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Plot */}
                  {detail.Plot && detail.Plot !== 'N/A' && (
                    <p className="text-gray-300 text-sm leading-relaxed mb-5">{detail.Plot}</p>
                  )}

                  {/* Details grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    {detail.Director && detail.Director !== 'N/A' && (
                      <div>
                        <span className="text-gray-500">Director</span>
                        <p className="text-white">{detail.Director}</p>
                      </div>
                    )}
                    {detail.Actors && detail.Actors !== 'N/A' && (
                      <div>
                        <span className="text-gray-500">Cast</span>
                        <p className="text-white">{detail.Actors}</p>
                      </div>
                    )}
                    {detail.Awards && detail.Awards !== 'N/A' && (
                      <div>
                        <span className="text-gray-500">Awards</span>
                        <p className="text-white">{detail.Awards}</p>
                      </div>
                    )}
                    {detail.BoxOffice && detail.BoxOffice !== 'N/A' && (
                      <div>
                        <span className="text-gray-500">Box Office</span>
                        <p className="text-white">{detail.BoxOffice}</p>
                      </div>
                    )}
                  </div>

                  {/* IMDb link */}
                  <div className="mt-6 pt-5 border-t border-white/10">
                    <a
                      href={`https://www.imdb.com/title/${detail.imdbID}/`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 text-sm font-medium transition-colors"
                    >
                      View on IMDb
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M7 17L17 7M17 7H7M17 7v10" />
                      </svg>
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-20 text-gray-500">
                Failed to load details. Please try again.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
