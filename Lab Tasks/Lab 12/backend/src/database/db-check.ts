import 'dotenv/config';
import { AppDataSource } from './data-source';
import { User } from '../users/entities/user.entity';
import { Product } from '../products/entities/product.entity';
import { Coupon } from '../cart/entities/coupon.entity';

async function checkDatabase() {
  try {
    await AppDataSource.initialize();
    const userCount = await AppDataSource.getRepository(User).count();
    const productCount = await AppDataSource.getRepository(Product).count();
    const couponCount = await AppDataSource.getRepository(Coupon).count();

    console.log('Database connection successful via TypeORM.');
    console.log(
      `Current counts -> Users: ${userCount}, Products: ${productCount}, Coupons: ${couponCount}`,
    );
    await AppDataSource.destroy();
  } catch (error) {
    console.error('Database check failed:', error);
    process.exit(1);
  }
}

checkDatabase();
