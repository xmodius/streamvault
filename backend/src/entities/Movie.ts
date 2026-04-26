import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToMany,
  JoinTable,
  Index,
} from 'typeorm';
import { Genre } from './Genre';

@Entity('movies')
@Index('idx_movies_title', ['title'])
@Index('idx_movies_tmdb_id', ['tmdb_id'])
export class Movie {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @Column({ type: 'integer', unique: true, nullable: true })
  tmdb_id!: number;

  @Column({ type: 'text', nullable: true, unique: true })
  imdb_id!: string | null;

  @Column({ type: 'float', nullable: true })
  imdb_rating!: number | null;

  @Column({ type: 'text', nullable: true })
  imdb_votes!: string | null;

  @Column({ type: 'text' })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  /** Many-to-many genre links (TypeORM auto-creates movie_genres junction table) */
  @ManyToMany(() => Genre, (genre) => genre.movies, { eager: true })
  @JoinTable({
    name: 'movie_genres',
    joinColumn: { name: 'movie_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'genre_id', referencedColumnName: 'id' },
  })
  genres!: Genre[];

  @Column({ type: 'text', nullable: true })
  poster_url!: string | null;

  @Column({ type: 'text', nullable: true })
  backdrop_path!: string | null;

  @Column({ type: 'text', nullable: true })
  trailer_url!: string | null;

  @Column({ type: 'text', nullable: true })
  language!: string | null;

  @Column({ type: 'integer', nullable: true })
  release_year!: number | null;

  @Column({ type: 'float', nullable: true })
  rating!: number | null;

  @Column({ type: 'integer', nullable: true })
  duration_min!: number | null;

  @Column({ type: 'text', nullable: true })
  video_url!: string | null;

  @Column({ type: 'text', nullable: true })
  mux_asset_id!: string | null;

  @Column({ type: 'text', nullable: true })
  mux_playback_id!: string | null;

  @Column({ type: 'text', nullable: true })
  stream_url!: string | null;

  @Column({ type: 'boolean', default: false })
  is_published!: boolean;

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;

  @Column({ type: 'text', nullable: true })
  file_path!: string | null;

  @Column({ type: 'text', nullable: true })
  storage_id!: string | null;

  @Column({
    type: 'text',
    nullable: true,
    transformer: {
      to: (value: any) => value ? JSON.stringify(value) : null,
      from: (value: string) => {
        if (!value) return {};
        try {
          const parsed = JSON.parse(value);
          // Fulfills "Genres as null string" requirement if stored here
          if (Array.isArray(parsed)) {
            return parsed.filter((g: any) => g && g.id !== null && g.name !== null);
          }
          return parsed;
        } catch { return {}; }
      }
    }
  })
  metadata!: any;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
