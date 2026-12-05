import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ServiceRequestEntity } from './service-request.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('feedbacks')
export class FeedbackEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'request_id', type: 'int', unique: true })
  requestId!: number;

  @OneToOne(() => ServiceRequestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request?: ServiceRequestEntity;

  @Column({ name: 'requester_id', type: 'int' })
  requesterId!: number;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'requester_id' })
  requester?: UserEntity;

  @Column({ name: 'technician_id', type: 'int' })
  technicianId!: number;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'technician_id' })
  technician?: UserEntity;

  @Column({ type: 'int' })
  rating!: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  comment!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
