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

@Entity('series')
@Index('idx_series_title', ['title'])
@Index('idx_series_tmdb_id', ['tmdb_id'])
export class Series {
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @Column({ type: 'integer', unique: true, nullable: true })
  tmdb_id!: number;

  @Column({ type: 'text' })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  /** Many-to-many genre links */
  @ManyToMany(() => Genre, (genre) => genre.movies, { eager: true })
  @JoinTable({
    name: 'series_genres',
    joinColumn: { name: 'series_id', referencedColumnName: 'id' },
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

  /** First air year */
  @Column({ type: 'integer', nullable: true })
  release_year!: number | null;

  @Column({ type: 'float', nullable: true })
  rating!: number | null;

  /** ongoing | completed | cancelled | upcoming */
  @Column({ type: 'text', default: 'ongoing' })
  status!: string;

  @Column({ type: 'integer', nullable: true })
  seasons!: number | null;

  @Column({ type: 'text', nullable: true })
  mux_asset_id!: string | null;

  @Column({ type: 'text', nullable: true })
  mux_playback_id!: string | null;

  @Column({ type: 'text', nullable: true })
  stream_url!: string | null;

  @Column({ type: 'boolean', default: false })
  is_published!: boolean;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
