import styles from './ViralBadge.module.css';

interface Props {
  score: number;
  size?: 'sm' | 'md';
}

export default function ViralBadge({ score, size = 'md' }: Props) {
  if (score < 10) return null;

  const label = score >= 80 ? '🔥 Viral' : score >= 50 ? '📈 Trending' : '⚡ Rising';
  const tier = score >= 80 ? 'viral' : score >= 50 ? 'trending' : 'rising';

  return (
    <span className={`${styles.badge} ${styles[tier]} ${styles[size]}`}>
      {label}
      <span className={styles.score}>{score}</span>
    </span>
  );
}
