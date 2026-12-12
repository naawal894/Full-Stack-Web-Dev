import { MigrationInterface, QueryRunner } from 'typeorm';

export class CategoryImageMappings1797150000000 implements MigrationInterface {
  name = 'CategoryImageMappings1797150000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "category_image_mappings" ("category" character varying(100) NOT NULL, "imagePath" character varying(255) NOT NULL, CONSTRAINT "PK_category_image_mappings_category" PRIMARY KEY ("category"))`,
    );
    await queryRunner.query(
      `INSERT INTO "category_image_mappings" ("category", "imagePath") VALUES
        ('Eastern Pret', '/images/product-1.jpg'),
        ('Unstitched', '/images/product-5.jpg'),
        ('Western', '/images/product-7.jpg'),
        ('East Meets West', '/images/product-3.jpg'),
        ('Footwear', '/images/product-4.jpg'),
        ('Accessories', '/images/product-6.jpg'),
        ('Fragrances', '/images/product-8.jpg')
      ON CONFLICT ("category") DO UPDATE SET "imagePath" = EXCLUDED."imagePath"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "category_image_mappings"`);
  }
}
