import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProductImagePath1796369200000 implements MigrationInterface {
  name = 'AddProductImagePath1796369200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "imagePath" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" DROP COLUMN IF EXISTS "imagePath"`,
    );
  }
}
