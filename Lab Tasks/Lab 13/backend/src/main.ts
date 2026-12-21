import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();

  const port = process.env.PORT || 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`====================================================`);
  console.log(` ETHNC E-Commerce NestJS Backend (Lab 13 - Docker + CI/CD)`);
  console.log(` Pipeline: Middleware -> Guards -> Interceptors -> Pipes -> Handler -> Filter`);
  console.log(` Server is running on: http://0.0.0.0:${port}`);
  console.log(` Pipeline trace:       http://0.0.0.0:${port}/pipeline`);
  console.log(` Health check:         http://0.0.0.0:${port}/api/health`);
  console.log(` Auth endpoints:       http://localhost:${port}/auth`);
  console.log(` Products (Public):    http://localhost:${port}/products`);
  console.log(` Users (Admin/Auth):   http://localhost:${port}/users`);
  console.log(` Cart (Auth/RBAC):     http://localhost:${port}/cart`);
  console.log(` Orders (Auth/RBAC):   http://localhost:${port}/orders`);
  console.log(`====================================================`);
}
bootstrap();
