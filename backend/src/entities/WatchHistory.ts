import { Entity, ManyToOne, Column, CreateDateColumn, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './User';
import { Movie } from './Movie';

@Entity('watch_history')
export class WatchHistory {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user!: User;

  @ManyToOne(() => Movie, { onDelete: 'CASCADE' })
  movie!: Movie;

  @Column({ type: 'integer', default: 0 })
  progressSeconds!: number;

  @CreateDateColumn()
  watchedAt!: Date;
}
