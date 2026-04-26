import styles from './SkeletonCard.module.css';

export default function SkeletonCard() {
  return (
    <div className={styles.skeletonCard} aria-hidden="true">
      <div className={`${styles.skeletonPoster} skeleton`} />
      <div className={styles.skeletonLabel}>
        <div className={`${styles.skeletonText} skeleton`} />
        <div className={`${styles.skeletonTextSmall} skeleton`} />
      </div>
    </div>
  );
}
