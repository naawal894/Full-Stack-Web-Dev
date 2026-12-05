import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { RequestStatus } from '../../common/constants';
import { ServiceRequestEntity } from './service-request.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('status_history')
export class StatusHistoryEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'request_id', type: 'int' })
  requestId!: number;

  @ManyToOne(() => ServiceRequestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request?: ServiceRequestEntity;

  @Column({
    name: 'old_status',
    type: 'enum',
    enum: RequestStatus,
    enumName: 'service_requests_status_enum',
    nullable: true,
  })
  oldStatus!: RequestStatus | null;

  @Column({
    name: 'new_status',
    type: 'enum',
    enum: RequestStatus,
    enumName: 'service_requests_status_enum',
  })
  newStatus!: RequestStatus;

  @Column({ name: 'actor_id', type: 'int' })
  actorId!: number;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'actor_id' })
  actor?: UserEntity;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  note!: string | null;

  @CreateDateColumn({ name: 'timestamp', type: 'timestamptz' })
  timestamp!: Date;
}
