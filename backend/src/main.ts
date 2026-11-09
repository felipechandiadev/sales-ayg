import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import 'reflect-metadata';
import { NestExpressApplication } from '@nestjs/platform-express';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { join } from 'path';
import * as dotenv from 'dotenv';
import { DateTimeUtil } from '@shared/utils/date-time.util';

const logger = new Logger('Main');

// Load environment variables from .env file
dotenv.config();

// Initialize DateTimeUtil with Santiago, Chile timezone
DateTimeUtil.initialize();

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Enable WebSocket support with Socket.IO adapter
  app.useWebSocketAdapter(new IoAdapter(app));

  // serve public/uploads folder so local images are accessible
  app.useStaticAssets(join(__dirname, '..', 'public'), {
    prefix: '/uploads/',
  });

  // Enable CORS for frontend communication
  app.enableCors({
    origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002', 'http://localhost:3020', 'http://localhost:3021', 'http://localhost:3022'],
    credentials: true,
  });
  
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  
  const port = process.env.PORT || 3020;
  await app.listen(port);
  logger.log(`Server listening on http://localhost:${port}`);
  logger.log(`WebSocket server available at ws://localhost:${port}`);
}

bootstrap();
