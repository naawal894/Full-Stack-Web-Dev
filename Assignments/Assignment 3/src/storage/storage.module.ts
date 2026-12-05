import { Global, Module } from '@nestjs/common';
import { FIXFLOW_STORE } from '../common/constants';
import { InMemoryStorage } from './in-memory-storage';

@Global()
@Module({
  providers: [
    {
      provide: FIXFLOW_STORE,
      useClass: InMemoryStorage,
    },
  ],
  exports: [FIXFLOW_STORE],
})
export class StorageModule {}
