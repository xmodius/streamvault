'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import styles from './GenreFilter.module.css';

const GENRES = [
  "All", "Action", "Comedy", "Drama", "Sci-Fi", "Horror", "Romance", "Thriller", "Documentary"
];

interface GenreFilterProps {
  activeGenre?: string;
}

export default function GenreFilter({ activeGenre = 'All' }: GenreFilterProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleGenreClick = (genre: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (genre === 'All') {
      params.delete('genre');
    } else {
      params.set('genre', genre);
    }
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : '/', { scroll: false });
  };

  return (
    <div className={styles.filterWrap}>
      {GENRES.map((genre) => (
        <button
          key={genre}
          onClick={() => handleGenreClick(genre)}
          className={`${styles.pill} ${genre === activeGenre ? styles.pillActive : ''}`}
        >
          {genre}
        </button>
      ))}
    </div>
  );
}
