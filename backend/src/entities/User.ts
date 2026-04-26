import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'text', unique: true })
  email!: string;

  @Column({ type: 'text' })
  password!: string;

  @Column({ type: 'text', nullable: true })
  displayName!: string;

  @Column({ type: 'text', default: 'user' })
  role!: string;

  @Column({ type: 'text', default: 'free' })
  subscriptionTier!: string;

  @Column({ type: 'text', nullable: true })
  avatarUrl!: string;

  @Column({ type: 'text', nullable: true })
  refreshToken!: string;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @CreateDateColumn()
  createdAt!: Date;
}
