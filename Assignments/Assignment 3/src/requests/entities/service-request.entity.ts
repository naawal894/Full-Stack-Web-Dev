import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Priority, RequestStatus } from '../../common/constants';
import { CategoryEntity } from '../../categories/entities/category.entity';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('service_requests')
export class ServiceRequestEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: 'varchar', length: 100 })
  title!: string;

  @Column({ type: 'varchar', length: 1000 })
  description!: string;

  @Column({ name: 'category_id', type: 'int' })
  categoryId!: number;

  @ManyToOne(() => CategoryEntity)
  @JoinColumn({ name: 'category_id' })
  category?: CategoryEntity;

  @Column({ type: 'varchar', length: 80 })
  building!: string;

  @Column({ type: 'varchar', length: 30 })
  room!: string;

  @Column({
    type: 'enum',
    enum: Priority,
    enumName: 'service_requests_priority_enum',
  })
  priority!: Priority;

  @Column({
    type: 'enum',
    enum: RequestStatus,
    enumName: 'service_requests_status_enum',
    default: RequestStatus.OPEN,
  })
  status!: RequestStatus;

  @Column({ name: 'requester_id', type: 'int' })
  requesterId!: number;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'requester_id' })
  requester?: UserEntity;

  @Column({ name: 'assigned_technician_id', type: 'int', nullable: true })
  assignedTechnicianId!: number | null;

  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({ name: 'assigned_technician_id' })
  assignedTechnician?: UserEntity | null;

  @Column({ name: 'resolution_note', type: 'varchar', length: 1000, nullable: true })
  resolutionNote!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
