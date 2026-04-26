'use client';

import { useEffect, useRef } from 'react';
import 'shaka-player/dist/controls.css';
import styles from './ShakaPlayer.module.css';

interface ShakaPlayerProps {
  src: string;
  fallbackUrl?: string;
  contentId?: string;
  poster?: string;
  onErrorFallback?: () => void;
  onProgress?: (pct: number) => void;
}

const ShakaPlayer = ({ src, fallbackUrl, contentId, poster, onErrorFallback, onProgress }: ShakaPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      if (onProgress && video.duration > 0) {
        onProgress(video.currentTime / video.duration);
      }
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    return () => video.removeEventListener('timeupdate', handleTimeUpdate);
  }, [onProgress]);

  useEffect(() => {
    const initPlayer = async () => {
      const shaka = await import('shaka-player/dist/shaka-player.ui.js') as any;

      if (!videoRef.current || !containerRef.current) return;

      if (!shaka.Player.isBrowserSupported()) {
        if (onErrorFallback) onErrorFallback();
        return;
      }

      const player = new shaka.Player(videoRef.current);

      const ui = new shaka.ui.Overlay(
        player,
        containerRef.current,
        videoRef.current
      );

      player.addEventListener('error', (event: any) => {
        console.error('[ShakaPlayer] error', contentId, event.detail);
        if (onErrorFallback) onErrorFallback();
        if (fallbackUrl && videoRef.current) {
          ui.destroy();
          videoRef.current.src = fallbackUrl;
          videoRef.current.load();
        }
      });

      try {
        await player.load(src);
      } catch (err) {
        console.error('[ShakaPlayer] load failed', contentId, err);
        if (onErrorFallback) onErrorFallback();
        if (fallbackUrl && videoRef.current) {
          videoRef.current.src = fallbackUrl;
          videoRef.current.load();
        }
      }

      return () => {
        ui.destroy();
        player.destroy();
      };
    };

    const cleanupPromise = initPlayer();

    return () => {
      cleanupPromise.then(cleanup => cleanup && cleanup());
    };
  }, [src, fallbackUrl, contentId]);

  return (
    <div className={styles.container} ref={containerRef}>
      <video
        ref={videoRef}
        className={styles.video}
        poster={poster}
        playsInline
      />
    </div>
  );
};

export default ShakaPlayer;
