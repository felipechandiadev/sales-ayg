import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module';
import 'reflect-metadata';
import { NestExpressApplication } from '@nestjs/platform-express';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { join } from 'path';
import * as dotenv from 'dotenv';
import { DateTimeUtil } from '@shared/utils/date-time.util';

const logger = new Logger('Main');

// Load environment variables from .env file
dotenv.config({ path: '../.env' });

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

  // Security headers
  app.use(helmet());

  // CORS: CORS_ORIGINS is a comma-separated list. Without it, development falls back
  // to the local frontends; in production no cross-origin browser access is allowed.
  const DEV_ORIGINS = ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002', 'http://localhost:3020', 'http://localhost:3021', 'http://localhost:3022'];
  const configuredOrigins = (process.env.CORS_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  const allowedOrigins = configuredOrigins.length > 0
    ? configuredOrigins
    : process.env.NODE_ENV === 'production' ? [] : DEV_ORIGINS;
  app.enableCors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : false,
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
