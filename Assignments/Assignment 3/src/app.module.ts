import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StorageModule } from './storage/storage.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CategoriesModule } from './categories/categories.module';
import { RequestsModule } from './requests/requests.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { CategoryEntity } from './categories/entities/category.entity';
import { UserEntity } from './users/entities/user.entity';
import { ServiceRequestEntity } from './requests/entities/service-request.entity';
import { StatusHistoryEntity } from './requests/entities/status-history.entity';
import { FeedbackEntity } from './requests/entities/feedback.entity';
import {
  RequestIdMiddleware,
  LoggerMiddleware,
} from './common/middleware/request-id.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('DATABASE_URL');
        const host = configService.get<string>('DB_HOST', 'localhost');
        const port = Number(configService.get<string>('DB_PORT', '5432'));
        const username = configService.get<string>('DB_USERNAME', 'postgres');
        const password = configService.get<string>('DB_PASSWORD', 'postgres');
        const database = configService.get<string>('DB_NAME', 'fixflow_a3');

        return {
          type: 'postgres',
          url:
            databaseUrl ||
            `postgresql://${username}:${password}@${host}:${port}/${database}`,
          entities: [
            CategoryEntity,
            UserEntity,
            ServiceRequestEntity,
            StatusHistoryEntity,
            FeedbackEntity,
          ],
          synchronize: false,
          autoLoadEntities: true,
        };
      },
    }),
    StorageModule,
    AuthModule,
    UsersModule,
    CategoriesModule,
    RequestsModule,
    DashboardModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware, LoggerMiddleware).forRoutes('*');
  }
}
