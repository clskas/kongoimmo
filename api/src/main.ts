import dotenv from 'dotenv';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import compression from 'compression';
import * as express from 'express';
import { join } from 'path';
import { getJwtSecret } from './auth/jwt';

dotenv.config();

async function bootstrap() {
  // Fail-fast en production si secrets critiques manquent
  if (process.env.NODE_ENV === 'production') {
    getJwtSecret();
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL est obligatoire en production');
    }
    if (!process.env.CORS_ORIGINS?.trim()) {
      throw new Error('CORS_ORIGINS est obligatoire en production (URL du PWA)');
    }
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Derrière Caddy / Nginx / IIS : faire confiance uniquement aux proxys du réseau privé
  // pour X-Forwarded-For (IP client réelle pour le rate-limit et les logs).
  app.set('trust proxy', process.env.TRUST_PROXY || 'loopback, linklocal, uniquelocal');

  const corsOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(helmet({
    contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
    // Autorise <img>/<video> cross-origin depuis le PWA vers l'API /uploads
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  app.use(compression());
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || corsOrigins.includes(origin)) callback(null, true);
      else callback(new Error('Origine CORS non autorisée'));
    },
    credentials: true,
  });

  app.use('/uploads', express.static(join(__dirname, '../uploads')));

  const swUi = require('swagger-ui-express');
  const { parse: parseYaml } = require('yaml');
  const fs = require('fs');
  const openapiCandidates = [
    join(__dirname, '../docs/api/openapi.yaml'),
    join(__dirname, '../../docs/api/openapi.yaml'),
  ];
  const openapiPath = openapiCandidates.find((p: string) => fs.existsSync(p));
  if (openapiPath) {
    const doc = parseYaml(fs.readFileSync(openapiPath, 'utf8'));
    app.use('/api/docs', swUi.serve, swUi.setup(doc, { customSiteTitle: 'KongoImmo API — Documentation' }));
  }

  const PORT = process.env.PORT || 4000;
  await app.listen(PORT);
  // Node ferme les connexions persistantes inactives après 5 s par défaut ; les
  // clients mobiles qui réutilisent une connexion fermée échouent alors au hasard.
  const server = app.getHttpServer();
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  console.log(`KongoImmo API (NestJS) running on http://localhost:${PORT}`);
}

bootstrap().catch((err) => {
  console.error('Échec démarrage API:', err);
  process.exit(1);
});
