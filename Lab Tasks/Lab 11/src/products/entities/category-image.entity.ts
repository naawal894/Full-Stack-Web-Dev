import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('category_image_mappings')
export class CategoryImage {
  @PrimaryColumn({ type: 'varchar', length: 100 })
  category: string;

  @Column({ type: 'varchar', length: 255 })
  imagePath: string;
}
