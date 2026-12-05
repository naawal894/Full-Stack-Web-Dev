import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';
import { Priority, RequestStatus, Role } from '../../common/constants';

export class InitialSchema1733400000000 implements MigrationInterface {
  name = 'InitialSchema1733400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'categories',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'name',
            type: 'varchar',
            length: '50',
            isUnique: true,
          },
          {
            name: 'description',
            type: 'varchar',
            length: '300',
          },
          {
            name: 'active',
            type: 'boolean',
            default: true,
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'now()',
          },
          {
            name: 'updated_at',
            type: 'timestamptz',
            default: 'now()',
          },
        ],
      }),
      true,
    );

    await queryRunner.createTable(
      new Table({
        name: 'users',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'full_name',
            type: 'varchar',
            length: '80',
          },
          {
            name: 'email',
            type: 'varchar',
            length: '180',
            isUnique: true,
          },
          {
            name: 'password_hash',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'role',
            type: 'enum',
            enum: Object.values(Role),
            enumName: 'users_role_enum',
            default: `'${Role.REQUESTER}'`,
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'now()',
          },
        ],
      }),
      true,
    );

    await queryRunner.createTable(
      new Table({
        name: 'technician_categories',
        columns: [
          {
            name: 'technician_id',
            type: 'int',
            isPrimary: true,
          },
          {
            name: 'category_id',
            type: 'int',
            isPrimary: true,
          },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'technician_categories',
      new TableForeignKey({
        columnNames: ['technician_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'technician_categories',
      new TableForeignKey({
        columnNames: ['category_id'],
        referencedTableName: 'categories',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'service_requests',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'title',
            type: 'varchar',
            length: '100',
          },
          {
            name: 'description',
            type: 'varchar',
            length: '1000',
          },
          {
            name: 'category_id',
            type: 'int',
          },
          {
            name: 'building',
            type: 'varchar',
            length: '80',
          },
          {
            name: 'room',
            type: 'varchar',
            length: '30',
          },
          {
            name: 'priority',
            type: 'enum',
            enum: Object.values(Priority),
            enumName: 'service_requests_priority_enum',
          },
          {
            name: 'status',
            type: 'enum',
            enum: Object.values(RequestStatus),
            enumName: 'service_requests_status_enum',
            default: `'${RequestStatus.OPEN}'`,
          },
          {
            name: 'requester_id',
            type: 'int',
          },
          {
            name: 'assigned_technician_id',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'resolution_note',
            type: 'varchar',
            length: '1000',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'now()',
          },
          {
            name: 'updated_at',
            type: 'timestamptz',
            default: 'now()',
          },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'service_requests',
      new TableForeignKey({
        columnNames: ['category_id'],
        referencedTableName: 'categories',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createForeignKey(
      'service_requests',
      new TableForeignKey({
        columnNames: ['requester_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createForeignKey(
      'service_requests',
      new TableForeignKey({
        columnNames: ['assigned_technician_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );

    await queryRunner.createIndex(
      'service_requests',
      new TableIndex({
        name: 'IDX_service_requests_requester_status',
        columnNames: ['requester_id', 'status'],
      }),
    );

    await queryRunner.createIndex(
      'service_requests',
      new TableIndex({
        name: 'IDX_service_requests_technician_status',
        columnNames: ['assigned_technician_id', 'status'],
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'status_history',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'request_id',
            type: 'int',
          },
          {
            name: 'old_status',
            type: 'enum',
            enum: Object.values(RequestStatus),
            enumName: 'service_requests_status_enum',
            isNullable: true,
          },
          {
            name: 'new_status',
            type: 'enum',
            enum: Object.values(RequestStatus),
            enumName: 'service_requests_status_enum',
          },
          {
            name: 'actor_id',
            type: 'int',
          },
          {
            name: 'note',
            type: 'varchar',
            length: '1000',
            isNullable: true,
          },
          {
            name: 'timestamp',
            type: 'timestamptz',
            default: 'now()',
          },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'status_history',
      new TableForeignKey({
        columnNames: ['request_id'],
        referencedTableName: 'service_requests',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'status_history',
      new TableForeignKey({
        columnNames: ['actor_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'feedbacks',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'request_id',
            type: 'int',
            isUnique: true,
          },
          {
            name: 'requester_id',
            type: 'int',
          },
          {
            name: 'technician_id',
            type: 'int',
          },
          {
            name: 'rating',
            type: 'int',
          },
          {
            name: 'comment',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamptz',
            default: 'now()',
          },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'feedbacks',
      new TableForeignKey({
        columnNames: ['request_id'],
        referencedTableName: 'service_requests',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'feedbacks',
      new TableForeignKey({
        columnNames: ['requester_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    await queryRunner.createForeignKey(
      'feedbacks',
      new TableForeignKey({
        columnNames: ['technician_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('feedbacks', true, true, true);
    await queryRunner.dropTable('status_history', true, true, true);
    await queryRunner.dropTable('service_requests', true, true, true);
    await queryRunner.dropTable('technician_categories', true, true, true);
    await queryRunner.dropTable('users', true, true, true);
    await queryRunner.dropTable('categories', true, true, true);
  }
}
