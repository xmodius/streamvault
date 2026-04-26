'use client';

import { useMemo, useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import SafeImage from '@/components/SafeImage';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const ShakaPlayer = dynamic(() => import('@/components/ShakaPlayer'), {
  loading: () => <div className="text-white flex items-center justify-center h-full">Loading player...</div>,
  ssr: false,
});

import ContentCard from '@/components/ContentCard';
import { MOVIES, SERIES_LIST, isSeries, Movie, Series } from '@/lib/data';
import { API_URL } from '@/utils/constants';
import { useProfile } from '@/context/ProfileContext';
import { normalizeGenres } from '@/utils/normalizeGenres';
import { formatRating, formatDuration } from '@/utils/format';
import styles from './watch.module.css';

export default function WatchPage() {
  const params = useParams();
  const type = params.type as string;   // 'movie' or 'series'
  const id = params.id as string;

  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [useIframeFallback, setUseIframeFallback] = useState(false);
  const [actionError, setActionError] = useState('');
  const [apiContent, setApiContent] = useState<Movie | Series | null>(null);
  const [tmdbId, setTmdbId] = useState<string | null>(null);
  const [muxStreamUrl, setMuxStreamUrl] = useState<string | null>(null);
  const { updateWatchProgress, toggleMyList, isInMyList, activeProfile } = useProfile();
  const isValidType = type === 'movie' || type === 'series';

  const staticContent: Movie | Series | null = useMemo(() => {
    if (!isValidType) return null;
    if (type === 'movie') return MOVIES.find((m) => m.id === id) || null;
    return SERIES_LIST.find((s) => s.id === id) || null;
  }, [type, id, isValidType]);

  useEffect(() => {
    if (!isValidType) return;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
    fetch(`${apiUrl}/content/${type === 'movie' ? 'movies' : 'series'}/${id}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) return;
        if (data.tmdb_id) setTmdbId(String(data.tmdb_id));
        setApiContent({
          id: data.id,
          title: data.title,
          description: data.description ?? '',
          release_year: data.release_year ?? 0,
          rating: data.rating ?? 0,
          imdb_id: data.imdb_id,
          imdb_rating: data.imdb_rating,
          imdb_votes: data.imdb_votes,
          poster_url: data.poster_url ?? '',
          backdrop_url: data.backdrop_path ?? data.backdrop_url ?? '',
          genres: data.genres ?? [],
          is_published: data.is_published ?? true,
          ...(type === 'movie'
            ? { duration_min: data.duration_min ?? 0, trailer_url: data.trailer_url }
            : { seasons: data.seasons ?? 1, status: data.status ?? 'ongoing' }),
        } as Movie | Series);
      })
      .catch(() => null);
  }, [id, type, isValidType]);

  const content = apiContent ?? staticContent;

  const [relatedItems, setRelatedItems] = useState<(Movie | Series)[]>([]);

  // Fetch Mux stream URL if available
  useEffect(() => {
    if (!isValidType) return;
    fetch(`${API_URL}/mux/playback/${id}?type=${type}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data?.streamUrl) setMuxStreamUrl(data.streamUrl); })
      .catch(() => {});
  }, [id, type, isValidType]);

  useEffect(() => {
    import('@/services/api').then(({ getSimilarContent }) => {
      getSimilarContent(id).then(ids => {
        const allContent = [...MOVIES, ...SERIES_LIST];
        const items = ids.map(simId => allContent.find(c => c.id === simId)).filter(Boolean) as (Movie | Series)[];
        setRelatedItems(items);
      });
    });
  }, [id]);

  if (!content) {
    return (
      <div className={styles.loadingPage}>
        <p>Content not found.</p>
        <Link href="/browse" className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Back to Browse
        </Link>
      </div>
    );
  }

  const backdropUrl = content.backdrop_url || content.poster_url || '';

  const handleAddToList = () => {
    if (!activeProfile) {
      setActionError('Please select a profile first to add to My List');
      return;
    }
    toggleMyList(id);
    setActionError('');
  };

  // VidSrc fallback using the real TMDB ID
  const vidsrcId = tmdbId ?? (content as any).tmdb_id ?? id;
  const fallbackUrl = (content as any).video_url
    || `https://vidsrc.net/embed/${type === 'series' ? 'tv' : 'movie'}?tmdb=${vidsrcId}`;

  const hasMuxStream = Boolean(muxStreamUrl);

  return (
    <div className={styles.page}>
      {/* ─── Hero Backdrop ─── */}
      <div className={styles.backdrop}>
        {typeof backdropUrl === 'string' && backdropUrl.trim() !== '' ? (
          <SafeImage
            src={backdropUrl}
            alt={content.title}
            variant="backdrop"
            fill
            style={{ objectFit: 'cover' }}
            priority
            sizes="100vw"
          />
        ) : (
          <div className="absolute inset-0 bg-[#0a0a0f]" />
        )}
        <div className={styles.backdropOverlay} />
      </div>

      {/* ─── Video Player Modal ─── */}
      {isPlayerOpen && (
        <div className={styles.playerModal}>
          <button
            onClick={() => {
              setIsPlayerOpen(false);
              setUseIframeFallback(false);
            }}
            aria-label="Close player"
            className={`${styles.closePlayer} z-[100]`}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
            </svg>
          </button>
          
          <div className="absolute top-4 left-4 z-[99]">
            <button className="btn btn-secondary" onClick={() => setUseIframeFallback(!useIframeFallback)}>
              Switch to {useIframeFallback ? 'Mux Stream' : 'External Server'}
            </button>
          </div>

          <div className={styles.playerWrapper}>
            {useIframeFallback || !hasMuxStream ? (
              <iframe
                src={fallbackUrl}
                title={`Video player for ${content.title}`}
                className="w-full h-full border-none bg-black"
                allowFullScreen
                referrerPolicy="origin"
              />
            ) : (
              <ShakaPlayer
                contentId={id}
                src={muxStreamUrl!}
                poster={backdropUrl}
                onErrorFallback={() => setUseIframeFallback(true)}
                onProgress={(pct) => {
                  const rounded = Math.round(pct * 10) / 10;
                  if (rounded > 0 && rounded <= 1) {
                    updateWatchProgress(id, type === 'movie' ? 'movie' : 'series', rounded);
                  }
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* ─── Content Details ─── */}
      <div className={`${styles.content} container`}>
        <div className={styles.grid}>
          {/* Poster */}
          <div className={styles.posterCol}>
            <div className={styles.posterCard}>
              <SafeImage
                src={content.poster_url}
                alt={content.title}
                variant="poster"
                width={320}
                height={480}
                className={styles.poster}
                priority
                sizes="(max-width: 768px) 200px, 320px"
              />
              <div className={styles.posterGlow} />
            </div>
          </div>

          {/* Details */}
          <div className={styles.detailsCol}>
            <div className={styles.badges}>
              {normalizeGenres(content.genres).map(g => (
                <span key={g.id} className={`badge badge-accent`}>{g.name}</span>
              ))}
              {isSeries(content) && (
                <span className={`badge badge-new`}>
                  {content.status.charAt(0).toUpperCase() + content.status.slice(1)}
                </span>
              )}
            </div>

            <h1 className={styles.title}>{content.title}</h1>

            <div className={styles.meta}>
              <span className={styles.rating}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#FFD700">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
                </svg>
                {formatRating(content.imdb_rating ?? content.rating)}
              </span>
              <span className={styles.year}>{content.release_year}</span>
              {!isSeries(content) && content.duration_min > 0 && (
                <span className={styles.duration}>{formatDuration(content.duration_min)}</span>
              )}
              {isSeries(content) && (
                <span className={styles.seasons}>{content.seasons} Season{content.seasons > 1 ? 's' : ''}</span>
              )}
            </div>

            <p className={styles.description}>{content.description}</p>

            <div className={styles.actions}>
              <button
                className="btn btn-primary"
                onClick={async () => {
                  setIsPlayerOpen(true);
                  try {
                    await updateWatchProgress(id, type === 'movie' ? 'movie' : 'series', 0.01);
                  } catch {
                    // no-op: playback can continue even if tracking fails
                  }
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                {isSeries(content) ? 'Play S1 E1' : 'Play Now'}
              </button>
              <button
                className="btn btn-ghost"
                onClick={handleAddToList}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 4v16M4 12h16" />
                </svg>
                {isInMyList(id) ? 'Remove from List' : 'My List'}
              </button>
              <button className="btn btn-ghost">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                Favorite
              </button>
            </div>
            {actionError && <p className="text-red-400 mt-2">{actionError}</p>}

            {/* ─── Series Episodes ─── */}
            {isSeries(content) && (
              <div className={styles.episodesSection}>
                <h2 className={styles.sectionTitle}>Episodes — Season 1</h2>
                <div className={styles.episodeList}>
                  {[1, 2, 3, 4, 5, 6].map(ep => (
                    <div key={ep} className={styles.episodeCard}>
                      <div className={styles.epThumb}>
                        {typeof content.backdrop_url === 'string' && content.backdrop_url.trim() !== '' ? (
                          <SafeImage
                            src={content.backdrop_url}
                            alt={`Episode ${ep}`}
                            variant="backdrop"
                            fill
                            style={{ objectFit: 'cover' }}
                            sizes="(max-width: 768px) 100vw, 400px"
                          />
                        ) : (
                          <div className="absolute inset-0 bg-[#1a1a2e]" />
                        )}
                        <div className={styles.epPlayIcon}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                        <button className={styles.btnSecondary} onClick={handleAddToList}>
                          {isInMyList(id) ? '✓ Remove from My List' : '+ Add to My List'}
                        </button>
                      </div>
                      <div className={styles.epInfo}>
                        <h4 className={styles.epTitle}>Episode {ep}</h4>
                        <p className={styles.epDesc}>
                          The story deepens as our characters face unexpected challenges...
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ─── More Like This ─── */}
        <section className={styles.relatedSection}>
          <h2 className={styles.sectionTitle}>More Like This</h2>
          <div className={styles.relatedGrid}>
            {relatedItems.map(item => (
              <ContentCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
