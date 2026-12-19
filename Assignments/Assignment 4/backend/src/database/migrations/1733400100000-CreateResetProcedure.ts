import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateResetProcedure1733400100000 implements MigrationInterface {
  name = 'CreateResetProcedure1733400100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE OR REPLACE PROCEDURE reset_fixflow_data()
      LANGUAGE plpgsql
      AS $$
      BEGIN
        TRUNCATE TABLE
          feedbacks,
          status_history,
          service_requests,
          technician_categories,
          categories,
          users
        RESTART IDENTITY CASCADE;
      END;
      $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP PROCEDURE IF EXISTS reset_fixflow_data();`);
  }
}
