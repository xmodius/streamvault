import SkeletonCard from './SkeletonCard';
import styles from './Carousel.module.css'; // Reuse carousel track styles

interface SkeletonRowProps {
  count?: number;
}

export default function SkeletonRow({ count = 5 }: SkeletonRowProps) {
  return (
    <div className={styles.carouselContainer} aria-hidden="true" style={{ overflowX: 'hidden' }}>
      <div className={styles.track} style={{ display: 'flex', gap: '1.25rem' }}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} style={{ flex: '0 0 calc(100% / 5.5)', minWidth: '160px' }}>
            <SkeletonCard />
          </div>
        ))}
      </div>
    </div>
  );
}
