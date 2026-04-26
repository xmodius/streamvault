import { Entity, PrimaryColumn, Column, ManyToMany } from 'typeorm';
import { Movie } from './Movie';

@Entity('genres')
export class Genre {
  @PrimaryColumn({ type: 'integer' })
  id!: number;

  @Column({ type: 'text', unique: true })
  name!: string;

  /** Inverse side of many-to-many with Movie */
  @ManyToMany(() => Movie, (movie) => movie.genres)
  movies!: Movie[];
}
