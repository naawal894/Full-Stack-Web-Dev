import * as fs from 'fs';
import * as path from 'path';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { FIXFLOW_STORE } from './common/constants';
import { IFixFlowStore } from './common/interfaces/storage.interface';
import { populateSeedData } from './common/seed-data';

function loadEnvFile(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

async function bootstrap() {
  loadEnvFile();
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: (
      process.env.FRONTEND_ORIGIN ||
      'http://localhost:5173,http://127.0.0.1:5173'
    )
      .split(',')
      .map((origin) => origin.trim()),
  });

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  app.useGlobalInterceptors(new ResponseInterceptor());

  // Populate seed data on boot if database is empty
  const store = app.get<IFixFlowStore>(FIXFLOW_STORE);
  const existingUsers = await store.getUsers();
  if (existingUsers.length === 0) {
    await populateSeedData(store, false);
    console.log(
      'FixFlow seeded with initial demonstration accounts and categories.',
    );
  }

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`FixFlow API running on http://localhost:${port}`);
}
bootstrap();
