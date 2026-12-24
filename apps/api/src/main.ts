import 'reflect-metadata';
import { Controller, Get, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { z } from 'zod';
import { AuthModule } from './modules/auth/auth.module';
import { authOrigin } from './modules/auth/auth.controller';
@Controller('health')
class HealthController {
  @Get()
  health() { return { status: 'ok' }; }
}
@Module({ controllers: [HealthController], imports: [AuthModule] })
class AppModule {}
async function bootstrap() {
  const port = z.coerce.number().int().min(1).max(65535).parse(process.env.API_PORT ?? process.env.PORT ?? 3001);
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: authOrigin(), credentials: true, methods: ['GET', 'POST', 'OPTIONS'], allowedHeaders: ['Content-Type', 'X-AP-CSRF'] });
  app.enableShutdownHooks();
  await app.listen(port);
}
void bootstrap();
