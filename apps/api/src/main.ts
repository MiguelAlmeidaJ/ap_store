import 'reflect-metadata';
import { Controller, Get, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { z } from 'zod';
@Controller('health')
class HealthController {
  @Get()
  health() { return { status: 'ok' }; }
}
@Module({ controllers: [HealthController] })
class AppModule {}
async function bootstrap() {
  const port = z.coerce.number().int().min(1).max(65535).parse(process.env.PORT ?? 3001);
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
  await app.listen(port);
}
void bootstrap();
