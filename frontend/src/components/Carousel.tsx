'use client';

import { useRef } from 'react';
import { Movie, Series } from '@/lib/data';
import { motion } from 'framer-motion';
import ContentCard from './ContentCard';
import styles from './Carousel.module.css';

interface Props {
  title: string;
  items: (Movie | Series)[];
  showRank?: boolean;
  viewAllHref?: string;
}

export default function Carousel({ title, items, showRank, viewAllHref }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: 'left' | 'right') => {
    if (!trackRef.current) return;
    const amount = trackRef.current.clientWidth * 0.75;
    trackRef.current.scrollBy({ left: dir === 'right' ? amount : -amount, behavior: 'smooth' });
  };

  return (
    <section className={styles.section}>
      <div className={`${styles.header} container`}>
        <h2 className={styles.title}>{title}</h2>
        <div className={styles.headerRight}>
          {viewAllHref && (
            <a href={viewAllHref} className={styles.viewAll}>
              View all <ChevronRight />
            </a>
          )}
          <div className={styles.arrows}>
            <button className={styles.arrow} onClick={() => scroll('left')} aria-label="Scroll left" id={`carousel-prev-${title.replace(/\s/g,'')}`}>
              <ChevronLeft />
            </button>
            <button className={styles.arrow} onClick={() => scroll('right')} aria-label="Scroll right" id={`carousel-next-${title.replace(/\s/g,'')}`}>
              <ChevronRight />
            </button>
          </div>
        </div>
      </div>

      <div className={styles.trackWrap}>
        <div className={styles.track} ref={trackRef}>
          <motion.div 
            className={styles.trackInner}
            drag="x"
            dragConstraints={trackRef}
            whileTap={{ cursor: "grabbing" }}
          >
            {items.map((item, i) => (
              <ContentCard key={item.id} item={item} rank={showRank ? i + 1 : undefined} />
            ))}
          </motion.div>
        </div>
        <div className={styles.fadeLeft} />
        <div className={styles.fadeRight} />
      </div>
    </section>
  );
}

function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}
function ChevronLeft() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}
