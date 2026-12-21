import 'dotenv/config';
import * as path from 'path';
import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Product } from '../products/entities/product.entity';
import { Review } from '../products/entities/review.entity';
import { Cart } from '../cart/entities/cart.entity';
import { CartItem } from '../cart/entities/cart-item.entity';
import { Coupon } from '../cart/entities/coupon.entity';
import { Order } from '../orders/entities/order.entity';
import { OrderItem } from '../orders/entities/order-item.entity';
import { resolvePostgresSsl } from './db-ssl';

const databaseUrl =
  process.env.DATABASE_URL ||
  `postgresql://${process.env.DB_USERNAME || 'postgres'}:${process.env.DB_PASSWORD || 'postgres'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'ethnc_store'}`;

const isCompiled = __filename.endsWith('.js');

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: databaseUrl,
  ssl: resolvePostgresSsl(databaseUrl),
  entities: [User, Product, Review, Cart, CartItem, Coupon, Order, OrderItem],
  migrations: [
    path.join(__dirname, 'migrations', isCompiled ? '*.js' : '*.ts'),
  ],
  synchronize: false,
  logging: false,
});
