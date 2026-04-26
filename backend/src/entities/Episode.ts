import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Season } from './Season';

@Entity('episodes')
export class Episode {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'integer' })
  season_id!: number;

  @ManyToOne(() => Season, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'season_id' })
  season!: Season;

  @Column({ type: 'integer' })
  episode_number!: number;

  @Column({ type: 'text', nullable: true })
  name!: string | null;

  @Column({ type: 'text', nullable: true })
  overview!: string | null;

  @Column({ type: 'text', nullable: true })
  still_path!: string | null;

  @Column({ type: 'integer', nullable: true })
  runtime!: number | null;

  @Column({ type: 'text', nullable: true })
  air_date!: string | null;

  @Column({ type: 'boolean', default: true })
  is_published!: boolean;
}
