'use client';

import { useState, useCallback } from 'react';
import SafeImage from './SafeImage';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Movie, Series, isSeries } from '@/lib/data';
import { normalizeGenres } from '@/utils/normalizeGenres';
import { formatDuration, formatRating } from '@/utils/format';
import ShareModal from './ShareModal';
import styles from './ContentCard.module.css';

interface Props {
  item: (Movie | Series) & { watchProgress?: number };
  rank?: number;
}

const MotionLink = motion.create(Link);

export default function ContentCard({ item, rank }: Props) {
  const [shareOpen, setShareOpen] = useState(false);
  const series = isSeries(item);
  const href = series ? `/watch/series/${item.id}` : `/watch/movie/${item.id}`;
  const openShare = useCallback((e: React.MouseEvent) => { e.preventDefault(); e.stopPropagation(); setShareOpen(true); }, []);

  const progressProps = item.watchProgress !== undefined 
    ? { style: { width: `${Math.max(5, item.watchProgress * 100)}%` } as React.CSSProperties }
    : {};

  return (
    <>
    <MotionLink
      href={href}
      className={styles.card}
      id={`card-${item.id}`} 
      aria-label={item.title}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.04, y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
    >
      {/* Poster */}
      <div className={styles.poster}>
        {rank && <span className={styles.rank}>{rank}</span>}
        <SafeImage
          src={item.poster_url}
          alt={item.title}
          variant="poster"
          fill
          sizes="(max-width: 640px) 160px, 280px"
          className="object-cover"
        />
        {/* Hover overlay */}
        <div className={styles.overlay}>
          <button className={styles.playBtn} aria-label={`Play ${item.title}`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          </button>
          
          {item.watchProgress !== undefined && (
            <div className={styles.progressWrap}>
              <div 
                className={styles.progressBar} 
                {...progressProps} 
              />
            </div>
          )}

          <div className={styles.overlayInfo}>
            <div className={styles.overlayMeta}>
              <span className={styles.ratingBadge}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                {formatRating(item.imdb_rating ?? item.rating)}/10
              </span>
              <span className={styles.year}>{item.release_year}</span>
            </div>
            {series && (
              <span className={styles.seasons}>
                {(item as Series).seasons} Season{(item as Series).seasons !== 1 ? 's' : ''}
              </span>
            )}
            {!series && (item as Movie).duration_min > 0 && (
              <span className={styles.seasons}>{formatDuration((item as Movie).duration_min)}</span>
            )}
            <div className={styles.genrePills}>
              {normalizeGenres(item.genres).filter((g: any) => g.name).slice(0, 2).map((g: any) => (
                <span key={g.id} className={styles.genrePill}>{g.name}</span>
              ))}
            </div>
          </div>
          <div className={styles.overlayActions}>
            <button className={styles.actionBtn} aria-label="Add to list" onClick={(e) => e.preventDefault()}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            </button>
            <button className={styles.actionBtn} aria-label="Like" onClick={(e) => e.preventDefault()}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
            <button className={styles.actionBtn} aria-label="Share" onClick={openShare}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Type pill */}
        <span className={`${styles.typePill} ${series ? styles.typeSeries : styles.typeMovie}`}>
          {series ? 'Series' : 'Movie'}
        </span>
      </div>

      {/* Label */}
      <div className={styles.label}>
        <p className={styles.cardTitle}>{item.title}</p>
        <p className={styles.cardYear}>{item.release_year}</p>
      </div>
    </MotionLink>

    {shareOpen && (
      <ShareModal
        isOpen
        onClose={() => setShareOpen(false)}
        target={{
          contentId: item.id,
          contentType: series ? 'series' : 'movie',
          title: item.title,
          description: (item as any).description,
          posterUrl: item.poster_url,
          shareUrl: typeof window !== 'undefined' ? `${window.location.origin}${href}` : href,
        }}
      />
    )}
    </>
  );
}

function FilmIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--clr-text-faint)]">
      <rect x="2" y="2" width="20" height="20" rx="3" />
      <path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5" />
    </svg>
  );
}
