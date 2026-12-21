import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Review } from './review.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 180 })
  name: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'varchar', length: 100 })
  category: string;

  @Column({ type: 'int' })
  price: number;

  @Column({ type: 'int', nullable: true })
  originalPrice: number | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  discount: string | null;

  @Column({ type: 'int', default: 10 })
  stock: number;

  @Column({ type: 'simple-array', default: 'Standard' })
  sizes: string[];

  @Column({ type: 'simple-array', default: 'Default' })
  colors: string[];

  @Column({ type: 'text', nullable: true })
  imagePath: string | null;

  @OneToMany(() => Review, (review) => review.product, {
    cascade: true,
    eager: true,
  })
  reviews: Review[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
