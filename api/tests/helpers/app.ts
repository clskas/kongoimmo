import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { Server } from 'http';
import { AppModule } from '../../src/app.module';

let nestApp: INestApplication | null = null;

/** Shared Nest HTTP server for regression suites (supertest). */
export async function setupTestApp(): Promise<Server> {
  if (!nestApp) {
    nestApp = await NestFactory.create<NestExpressApplication>(AppModule, {
      logger: false,
    });
    await nestApp.init();
  }
  return nestApp.getHttpServer();
}

export async function closeTestApp(): Promise<void> {
  if (nestApp) {
    await nestApp.close();
    nestApp = null;
  }
}
