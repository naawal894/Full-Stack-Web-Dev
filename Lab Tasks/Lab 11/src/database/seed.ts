import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { AppDataSource } from './data-source';
import { User } from '../users/entities/user.entity';
import { Product } from '../products/entities/product.entity';
import { Review } from '../products/entities/review.entity';
import { Coupon } from '../cart/entities/coupon.entity';
import { Role } from '../common/constants';
import { INITIAL_PRODUCTS } from '../products/data/products.seed';
import { CATEGORY_IMAGE_MAPPINGS } from '../products/data/products.seed';
import { CategoryImage } from '../products/entities/category-image.entity';

async function seed() {
  await AppDataSource.initialize();
  console.log('Connected to PostgreSQL via TypeORM DataSource.');

  const userRepo = AppDataSource.getRepository(User);
  const productRepo = AppDataSource.getRepository(Product);
  const reviewRepo = AppDataSource.getRepository(Review);
  const couponRepo = AppDataSource.getRepository(Coupon);
  const categoryImageRepo = AppDataSource.getRepository(CategoryImage);

  for (const mapping of CATEGORY_IMAGE_MAPPINGS) {
    await categoryImageRepo.upsert(mapping, ['category']);
  }
  console.log(`Seeded category image mappings: ${CATEGORY_IMAGE_MAPPINGS.length} updated.`);

  // 1. Seed Users
  const seedUsers = [
    {
      name: 'Store Administrator',
      email: 'admin@ethnc.com',
      phone: '+92 300 0000000',
      passwordPlain: 'Admin123!',
      role: Role.ADMIN,
      address: 'ETHNC Flagship Store, Blue Area',
      city: 'Islamabad',
      province: 'Federal Capital',
    },
    {
      name: 'Nawal Fateh',
      email: 'nawal@example.com',
      phone: '+92 300 1234567',
      passwordPlain: 'Password123!',
      role: Role.CUSTOMER,
      address: 'Sector E-9, Air University',
      city: 'Islamabad',
      province: 'Federal Capital',
    },
    {
      name: 'Hamza Khan',
      email: 'hamza@example.com',
      phone: '+92 333 7654321',
      passwordPlain: 'Customer123!',
      role: Role.CUSTOMER,
      address: 'House 14, Street 25, F-7/2',
      city: 'Islamabad',
      province: 'Federal Capital',
    },
  ];

  let usersCreated = 0;
  for (const u of seedUsers) {
    const existing = await userRepo.findOne({ where: { email: u.email } });
    if (!existing) {
      const hashedPassword = await bcrypt.hash(u.passwordPlain, 10);
      const userEntity = userRepo.create({
        name: u.name,
        email: u.email,
        phone: u.phone,
        password: hashedPassword,
        role: u.role,
        address: u.address,
        city: u.city,
        province: u.province,
      });
      await userRepo.save(userEntity);
      usersCreated++;
    }
  }
  console.log(`Seeded users: ${usersCreated} created.`);

  // 2. Seed Products & Reviews
  let productsCreated = 0;
  for (const p of INITIAL_PRODUCTS) {
    const existing = await productRepo.findOne({ where: { name: p.name } });
    if (!existing) {
      const productEntity = productRepo.create({
        name: p.name,
        description: p.description,
        category: p.category,
        price: p.price,
        originalPrice: p.originalPrice,
        discount: p.discount,
        stock: p.stock,
        sizes: p.sizes,
        colors: p.colors,
      });
      const savedProduct = await productRepo.save(productEntity);

      if (p.reviews && p.reviews.length > 0) {
        const reviewEntities = p.reviews.map((r) =>
          reviewRepo.create({
            reviewerName: r.reviewerName,
            rating: r.rating,
            comment: r.comment,
            productId: savedProduct.id,
          }),
        );
        await reviewRepo.save(reviewEntities);
      }
      productsCreated++;
    }
  }
  console.log(`Seeded products: ${productsCreated} created.`);

  // 3. Seed Coupons
  const seedCoupons = [
    { code: 'ETHNC10', discountPercentage: 10, isActive: true },
    { code: 'WELCOME10', discountPercentage: 10, isActive: true },
    { code: 'SALE20', discountPercentage: 20, isActive: true },
  ];

  let couponsCreated = 0;
  for (const c of seedCoupons) {
    const existing = await couponRepo.findOne({ where: { code: c.code } });
    if (!existing) {
      const couponEntity = couponRepo.create(c);
      await couponRepo.save(couponEntity);
      couponsCreated++;
    }
  }
  console.log(`Seeded coupons: ${couponsCreated} created.`);

  await AppDataSource.destroy();
  console.log('Seeding completed successfully.');
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
