import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FIXFLOW_STORE } from '../common/constants';
import { CategoryEntity } from '../categories/entities/category.entity';
import { UserEntity } from '../users/entities/user.entity';
import { ServiceRequestEntity } from '../requests/entities/service-request.entity';
import { StatusHistoryEntity } from '../requests/entities/status-history.entity';
import { FeedbackEntity } from '../requests/entities/feedback.entity';
import { TypeOrmStorage } from './typeorm-storage';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      CategoryEntity,
      UserEntity,
      ServiceRequestEntity,
      StatusHistoryEntity,
      FeedbackEntity,
    ]),
  ],
  providers: [
    {
      provide: FIXFLOW_STORE,
      useClass: TypeOrmStorage,
    },
  ],
  exports: [FIXFLOW_STORE],
})
export class StorageModule {}
