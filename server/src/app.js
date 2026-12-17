import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestTiming } from './middleware/requestTiming.js';
import apiRoutes from './routes/index.js';

/**
 * Configures and returns the Express application without binding a network port,
 * allowing server.js and Supertest integration tests to share one instance factory.
 */
export function createApp() {
  const app = express();

  app.use(requestTiming);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.clientOrigin,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      exposedHeaders: ['X-Response-Time'],
    })
  );
  app.use('/api/images', express.json({ limit: '3mb' }));
  app.use(express.json({ limit: '200kb' }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.use('/api', apiRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
