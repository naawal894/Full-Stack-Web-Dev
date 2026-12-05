import 'dotenv/config';
import { AppDataSource } from './data-source';
import { UserEntity } from '../users/entities/user.entity';
import { CategoryEntity } from '../categories/entities/category.entity';
import { ServiceRequestEntity } from '../requests/entities/service-request.entity';

async function checkDatabase() {
  try {
    await AppDataSource.initialize();
    const userCount = await AppDataSource.getRepository(UserEntity).count();
    const categoryCount = await AppDataSource.getRepository(CategoryEntity).count();
    const requestCount = await AppDataSource.getRepository(ServiceRequestEntity).count();

    console.log('Database connection successful via TypeORM.');
    console.log(
      `Current counts -> Users: ${userCount}, Categories: ${categoryCount}, Requests: ${requestCount}`,
    );
    await AppDataSource.destroy();
  } catch (error) {
    console.error('Database check failed:', error);
    process.exit(1);
  }
}

checkDatabase();
