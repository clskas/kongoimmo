import express from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import fs from 'fs';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import { parse as parseYaml } from 'yaml';

import authRoutes from './routes/auth';
import propertiesRoutes from './routes/properties';
import favoritesRoutes from './routes/favorites';
import conversationsRoutes from './routes/conversations';
import escrowRoutes from './routes/escrow';
import verificationsRoutes from './routes/verifications';
import reportsRoutes from './routes/reports';
import reviewsRoutes from './routes/reviews';
import dashboardRoutes from './routes/dashboard';
import rentalContractsRoutes from './routes/rentalContracts';
import reportsMonthlyRoutes from './routes/reportsMonthly';
import exchangeRateRoutes from './routes/exchangeRate';
import uploadsRoutes from './routes/uploads';
import { globalLimiter } from './middleware/rateLimit';

export function createApp(): express.Application {
  const app = express();

  const corsOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(helmet({
    contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
  }));
  app.use(compression());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || corsOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Origine CORS non autorisée'));
        }
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(globalLimiter);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'kongoimmo-api' });
  });

  const openapiPath = path.join(__dirname, '../../docs/api/openapi.yaml');
  if (fs.existsSync(openapiPath)) {
    const openapiDoc = parseYaml(fs.readFileSync(openapiPath, 'utf8'));
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiDoc, {
      customSiteTitle: 'KongoImmo API — Documentation',
    }));
  }

  app.use('/auth', authRoutes);
  app.use('/properties', propertiesRoutes);
  app.use('/favorites', favoritesRoutes);
  app.use('/conversations', conversationsRoutes);
  app.use('/escrow/transactions', escrowRoutes);
  app.use('/verifications', verificationsRoutes);
  app.use('/reports/monthly', reportsMonthlyRoutes);
  app.use('/reports', reportsRoutes);
  app.use('/reviews', reviewsRoutes);
  app.use('/dashboard', dashboardRoutes);
  app.use('/rental-contracts', rentalContractsRoutes);
  app.use('/exchange-rate', exchangeRateRoutes);
  app.use('/uploads', uploadsRoutes);

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err.message === 'Origine CORS non autorisée') {
      res.status(403).json({ error: 'Origine non autorisée' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  });

  return app;
}
