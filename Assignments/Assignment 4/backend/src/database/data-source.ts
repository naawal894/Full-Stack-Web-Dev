import 'dotenv/config';
import { DataSource } from 'typeorm';
import { CategoryEntity } from '../categories/entities/category.entity';
import { UserEntity } from '../users/entities/user.entity';
import { ServiceRequestEntity } from '../requests/entities/service-request.entity';
import { StatusHistoryEntity } from '../requests/entities/status-history.entity';
import { FeedbackEntity } from '../requests/entities/feedback.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url:
    process.env.DATABASE_URL ||
    `postgresql://${process.env.DB_USERNAME || 'postgres'}:${process.env.DB_PASSWORD || 'postgres'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'fixflow_a3'}`,
  entities: [
    CategoryEntity,
    UserEntity,
    ServiceRequestEntity,
    StatusHistoryEntity,
    FeedbackEntity,
  ],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
  logging: false,
});
