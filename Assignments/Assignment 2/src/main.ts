import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { FIXFLOW_STORE } from './common/constants';
import { IFixFlowStore } from './common/interfaces/storage.interface';
import { populateSeedData } from './common/seed-data';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  app.useGlobalInterceptors(new ResponseInterceptor());

  // Populate seed data on boot if store is empty
  const store = app.get<IFixFlowStore>(FIXFLOW_STORE);
  if (store.getUsers().length === 0) {
    await populateSeedData(store, false);
    console.log('FixFlow seeded with initial demonstration accounts and categories.');
  }

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`FixFlow API running on http://localhost:${port}`);
}
bootstrap();
