'use client';

import { useEffect, useState, useCallback } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';
import { motion } from 'framer-motion';
import ViralBadge from './ViralBadge';
import ShareModal, { type ShareTarget } from './ShareModal';
import { API_URL } from '@/utils/constants';
import styles from './SocialDiscoveryRow.module.css';

interface YTVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  channelTitle: string;
  viewCount: number;
  likeCount: number;
  publishedAt: string;
  watchUrl: string;
  embedUrl: string;
  viralScore: number;
}

function formatViews(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

export default function SocialDiscoveryRow() {
  const [videos, setVideos] = useState<YTVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareTarget, setShareTarget] = useState<ShareTarget | null>(null);
  const [embedVideo, setEmbedVideo] = useState<YTVideo | null>(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    fetch(`${API_URL}/social/trending?limit=16&categoryId=1`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data: YTVideo[]) => {
        if (!cancelled && Array.isArray(data) && data.length > 0) setVideos(data);
      })
      .catch(() => {})
      .finally(() => {
        clearTimeout(timeout);
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  const openShare = useCallback((v: YTVideo, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShareTarget({
      contentId: v.id,
      contentType: 'youtube',
      title: v.title,
      description: v.description,
      posterUrl: v.thumbnail,
      shareUrl: v.watchUrl,
    });
  }, []);

  // Don't render the row if YouTube API isn't configured (empty response)
  if (!loading && videos.length === 0) return null;

  return (
    <>
      <div className={styles.row}>
        <div className={styles.rowHeader}>
          <h2 className={styles.rowTitle}>
            <span className={styles.ytIcon}>
              <svg width="20" height="14" viewBox="0 0 20 14" fill="#FF0000">
                <path d="M19.582 2.186A2.506 2.506 0 0 0 17.824.418C16.254 0 10 0 10 0S3.746 0 2.176.418A2.506 2.506 0 0 0 .418 2.186C0 3.76 0 7 0 7s0 3.24.418 4.814a2.506 2.506 0 0 0 1.758 1.768C3.746 14 10 14 10 14s6.254 0 7.824-.418a2.506 2.506 0 0 0 1.758-1.768C20 10.24 20 7 20 7s0-3.24-.418-4.814z" />
                <path d="M8 10l5.196-3L8 4v6z" fill="#fff" />
              </svg>
            </span>
            Trending on YouTube
          </h2>
          <a
            href="https://www.youtube.com/feed/trending"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.exploreLink}
          >
            Explore All &rsaquo;
          </a>
        </div>

        {loading ? (
          <div className={styles.skeleton}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={styles.skeletonCard} />
            ))}
          </div>
        ) : (
          <Swiper spaceBetween={14} slidesPerView="auto" className={styles.swiper}>
            {videos.map((video, idx) => (
              <SwiperSlide key={video.id} style={{ width: '260px' }}>
                <motion.div
                  className={styles.card}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  whileHover={{ y: -4 }}
                >
                  {/* Thumbnail */}
                  <div
                    className={styles.thumb}
                    onClick={() => setEmbedVideo(video)}
                    role="button"
                    tabIndex={0}
                    aria-label={`Play ${video.title}`}
                    onKeyDown={(e) => e.key === 'Enter' && setEmbedVideo(video)}
                  >
                    <img src={video.thumbnail} alt={video.title} className={styles.thumbImg} />
                    <div className={styles.thumbOverlay}>
                      <div className={styles.playIcon}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                    </div>
                    <div className={styles.badgeWrap}>
                      <ViralBadge score={video.viralScore} size="sm" />
                    </div>
                  </div>

                  {/* Info */}
                  <div className={styles.info}>
                    <p className={styles.videoTitle}>{video.title}</p>
                    <div className={styles.meta}>
                      <span className={styles.channel}>{video.channelTitle}</span>
                      <span className={styles.views}>{formatViews(video.viewCount)} views</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className={styles.actions}>
                    <a
                      href={video.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.watchBtn}
                    >
                      Watch
                    </a>
                    <button
                      className={styles.shareBtn}
                      onClick={(e) => openShare(video, e)}
                      aria-label={`Share ${video.title}`}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                      </svg>
                    </button>
                  </div>
                </motion.div>
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </div>

      {/* Inline embed modal */}
      {embedVideo && (
        <div className={styles.embedBackdrop} onClick={() => setEmbedVideo(null)}>
          <div className={styles.embedWrap} onClick={(e) => e.stopPropagation()}>
            <button className={styles.embedClose} onClick={() => setEmbedVideo(null)} aria-label="Close player">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
            <iframe
              src={`${embedVideo.embedUrl}?autoplay=1&rel=0`}
              title={embedVideo.title}
              className={styles.embedFrame}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
            <div className={styles.embedInfo}>
              <p className={styles.embedTitle}>{embedVideo.title}</p>
              <div className={styles.embedMeta}>
                <span>{embedVideo.channelTitle}</span>
                <span>{formatViews(embedVideo.viewCount)} views</span>
                <ViralBadge score={embedVideo.viralScore} size="sm" />
              </div>
              <button
                className={styles.embedShare}
                onClick={(e) => { setEmbedVideo(null); openShare(embedVideo, e as any); }}
              >
                Share this video
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share modal */}
      {shareTarget && (
        <ShareModal
          isOpen={true}
          onClose={() => setShareTarget(null)}
          target={shareTarget}
        />
      )}
    </>
  );
}
