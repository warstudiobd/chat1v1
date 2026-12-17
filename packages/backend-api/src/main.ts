import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { UPLOAD_DIR, UPLOAD_PREFIX } from './modules/uploads/uploads.controller';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  app.useStaticAssets(UPLOAD_DIR, { prefix: UPLOAD_PREFIX });
  app.enableCors({ origin: process.env.CORS_ORIGINS?.split(',') ?? '*', credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useWebSocketAdapter(new IoAdapter(app));
  await app.listen(Number(process.env.PORT ?? 4000), '0.0.0.0');
  console.log(`Lol : Voice Chat API listening on ${await app.getUrl()}`);
}

bootstrap();
