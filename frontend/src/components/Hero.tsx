'use client';

import { useState, useEffect, useCallback } from 'react';
import SafeImage from '@/components/SafeImage';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Movie, Series, isSeries } from '@/lib/data';
import { normalizeGenres } from '@/utils/normalizeGenres';
import { formatDuration } from '@/utils/format';
import styles from './Hero.module.css';

const AUTO_PLAY_MS = 7000;

interface Props {
  items: (Movie | Series)[];
}

export default function Hero({ items }: Props) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const next = useCallback(() => setActive((i) => (i + 1) % items.length), [items.length]);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(next, AUTO_PLAY_MS);
    return () => clearTimeout(t);
  }, [active, paused, next]);

  const film = items[active];

  const progressStyleProps = {
    style: {
      animationDuration: `${AUTO_PLAY_MS}ms`,
      animationPlayState: paused ? 'paused' : 'running'
    } as React.CSSProperties
  };

  return (
    <section className={styles.hero} id="hero" aria-label="Featured content">
      {/* Backdrop */}
      <div className={`${styles.backdrop} bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460]`}>
        <AnimatePresence mode="popLayout">
          <motion.div
            key={film.id}
            className={styles.backdropSlide}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: film.backdrop_url ? 1 : 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          >
            {film.backdrop_url && (
              <SafeImage
                src={film.backdrop_url}
                alt=""
                variant="backdrop"
                fill
                priority
                style={{ objectFit: 'cover', objectPosition: 'center top' }}
                sizes="100vw"
              />
            )}
          </motion.div>
        </AnimatePresence>
        {/* Gradient overlays */}
        <div className={styles.gradientBottom} />
        <div className={styles.gradientLeft} />
        <div className={styles.gradientTop} />
      </div>

      {/* Content */}
      <div className={`${styles.content} container`}>
        <motion.div 
          className={styles.meta} 
          key={film.id}
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, staggerChildren: 0.1 }}
        >
          <motion.div className={styles.badges} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <span className="badge badge-accent">
              <StarIcon /> {Number(film.imdb_rating ?? film.rating).toFixed(1)}
            </span>
            <span className={styles.sep}> &bull; </span>
            <span className="badge badge-new">{film.release_year}</span>
            {'duration_min' in film && film.duration_min > 0 && (
              <>
                <span className={styles.sep}> &bull; </span>
                <span className={styles.duration}>{formatDuration(film.duration_min)}</span>
              </>
            )}
          </motion.div>

          <motion.h1 
            className={styles.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {film.title}
          </motion.h1>

          <motion.div className={styles.genres} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {normalizeGenres(film.genres).filter(g => g.name).map((g, idx, arr) => (
              <span key={g.id ?? g.name} className={styles.genre}>
                {g.name}{idx < arr.length - 1 ? ' ' : ''}
              </span>
            ))}
          </motion.div>

          <motion.p 
            className={styles.description}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {film.description}
          </motion.p>

          <motion.div 
            className={styles.ctas}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Link href={`/watch/${isSeries(film) ? 'series' : 'movie'}/${film.id}`} className="btn btn-primary" id={`hero-play-${film.id}`}>
              <PlayIcon /> Play Now
            </Link>
            <Link href={`/watch/${isSeries(film) ? 'series' : 'movie'}/${film.id}`} className="btn btn-ghost" id={`hero-info-${film.id}`}>
              <InfoIcon /> More Info
            </Link>
          </motion.div>
        </motion.div>
      </div>

      {/* Slide indicators */}
      <div className={styles.indicators} role="tablist" aria-label="Hero slides">
        {items.map((m, i) => {
          const dotProps = { 'aria-selected': i === active };
          return (
            <button
              key={m.id}
              role="tab"
              {...dotProps}
              aria-label={`Slide ${i + 1}: ${m.title}`}
              className={`${styles.dot} ${i === active ? styles.dotActive : ''}`}
              onClick={() => { setActive(i); setPaused(true); }}
              id={`hero-dot-${i}`}
            />
          );
        })}
      </div>

      {/* Progress bar */}
      <div className={styles.progressTrack}>
        <div
          key={`${active}-progress`}
          className={styles.progressBar}
          {...progressStyleProps}
        />
      </div>
    </section>
  );
}


function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
  );
}
function InfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
    </svg>
  );
}
function StarIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" className="mr-[2px]">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}
