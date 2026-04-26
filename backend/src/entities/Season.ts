import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Series } from './Series';

@Entity('seasons')
export class Season {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text' })
  series_id!: string;

  @ManyToOne(() => Series, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'series_id' })
  series!: Series;

  @Column({ type: 'integer' })
  season_number!: number;

  @Column({ type: 'text', nullable: true })
  name!: string | null;

  @Column({ type: 'text', nullable: true })
  overview!: string | null;

  @Column({ type: 'text', nullable: true })
  poster_url!: string | null;

  @Column({ type: 'text', nullable: true })
  air_date!: string | null;

  @Column({ type: 'integer', default: 0 })
  episode_count!: number;

  @Column({ type: 'text', nullable: true })
  title!: string | null;
}
