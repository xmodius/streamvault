'use client';

import { useState, useCallback } from 'react';
import Image, { ImageProps } from 'next/image';
import css from './SafeImage.module.css';

/** Primary TMDB CDN and a fallback mirror */
const TMDB_PRIMARY = 'https://image.tmdb.org';
const TMDB_MIRROR = 'https://media.themoviedb.org';

/**
 * If the src is a TMDB URL, swap to the mirror domain as a fallback.
 */
function getMirrorUrl(src: string): string | null {
  if (src.includes('image.tmdb.org')) {
    return src.replace(TMDB_PRIMARY, TMDB_MIRROR);
  }
  return null;
}

/**
 * Upgrade TMDB poster URLs to higher resolution.
 * w342 / w500 → w780 for posters
 * w500 / w780 → original for backdrops (when variant='backdrop')
 */
function upgradeResolution(src: string, variant: 'poster' | 'backdrop' = 'poster'): string {
  if (!src.includes('image.tmdb.org/t/p/')) return src;
  if (variant === 'backdrop') {
    return src.replace(/\/t\/p\/w\d+\//, '/t/p/original/');
  }
  // Poster: upgrade to w780
  return src.replace(/\/t\/p\/w(342|500)\//, '/t/p/w780/');
}

export interface SafeImageProps extends Omit<ImageProps, 'onError' | 'src'> {
  src?: string | null;
  /** 'poster' upgrades to w780, 'backdrop' upgrades to original */
  variant?: 'poster' | 'backdrop';
}

/**
 * Drop-in replacement for next/image that:
 * 1. Handles null/undefined/empty src → shows placeholder
 * 2. Upgrades TMDB image resolution automatically
 * 3. Falls back to a mirror CDN on load error
 * 4. Shows a CSS skeleton while loading
 * 5. Shows a film-icon placeholder on final error
 */
export default function SafeImage({
  src,
  alt,
  variant = 'poster',
  className,
  style,
  ...rest
}: SafeImageProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [triedMirror, setTriedMirror] = useState(false);
  const [currentSrc, setCurrentSrc] = useState<string>(() => {
    if (!src || src.trim() === '') return '';
    return upgradeResolution(src, variant);
  });

  const handleError = useCallback(() => {
    if (!triedMirror && currentSrc) {
      const mirror = getMirrorUrl(currentSrc);
      if (mirror) {
        setTriedMirror(true);
        setCurrentSrc(mirror);
        return;
      }
    }
    setError(true);
    setLoading(false);
  }, [currentSrc, triedMirror]);

  const handleLoad = useCallback(() => {
    setLoading(false);
  }, []);

  // No src at all → static placeholder
  if (!currentSrc || error) {
    return (
      <div
        className={`${className || ''} ${css.fallback} ${rest.fill ? css.fallbackFill : ''}`}
        aria-label={alt || 'Image unavailable'}
      >
        <svg
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#475569"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2" y="2" width="20" height="20" rx="3" />
          <path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5" />
        </svg>
      </div>
    );
  }

  return (
    <div className={css.wrapper}>
      {/* Skeleton shimmer */}
      {loading && <div className={css.shimmer} />}
      <Image
        src={currentSrc}
        alt={alt || ''}
        className={`${className || ''} ${loading ? css.imageLoading : css.imageLoaded}`}
        style={style}
        onLoad={handleLoad}
        onError={handleError}
        {...rest}
      />
    </div>
  );
}
