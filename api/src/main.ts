import dotenv from 'dotenv';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import compression from 'compression';
import * as express from 'express';
import { join } from 'path';

dotenv.config();

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const corsOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(helmet({
    contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
  }));
  app.use(compression());
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || corsOrigins.includes(origin)) callback(null, true);
      else callback(new Error('Origine CORS non autorisée'));
    },
    credentials: true,
  });

  // Photos + vidéos des biens (+ contrats sous /uploads/contracts)
  app.use('/uploads', express.static(join(__dirname, '../uploads')));

  const swUi = require('swagger-ui-express');
  const { parse: parseYaml } = require('yaml');
  const fs = require('fs');
  // Local monorepo: ../../docs/... ; Docker image: ../docs/... (copied into /app/docs)
  const openapiCandidates = [
    join(__dirname, '../docs/api/openapi.yaml'),
    join(__dirname, '../../docs/api/openapi.yaml'),
  ];
  const openapiPath = openapiCandidates.find((p) => fs.existsSync(p));
  if (openapiPath) {
    const doc = parseYaml(fs.readFileSync(openapiPath, 'utf8'));
    app.use('/api/docs', swUi.serve, swUi.setup(doc, { customSiteTitle: 'KongoImmo API — Documentation' }));
  }

  const PORT = process.env.PORT || 4000;
  await app.listen(PORT);
  console.log(`KongoImmo API (NestJS) running on http://localhost:${PORT}`);
}
bootstrap();
