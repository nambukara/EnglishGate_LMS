import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { config } from './config/env';
import apiRouter from './modules';
import publicRoutes from './modules/public/public.routes';
import { zoomController } from './modules/zoom/zoom.controller';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';

const createApp = (): Application => {
  const app = express();

  // Security Middleware
  app.use(helmet());

  // CORS Middleware
  app.use(
    cors({
      origin: [config.CLIENT_URL, 'http://localhost:3000', 'http://127.0.0.1:3000'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Request body parsers with rawBody retention for webhook signature validation
  app.use(
    express.json({
      limit: '10mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf.toString();
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser(config.COOKIE_SECRET));

  // Request logger middleware
  if (config.NODE_ENV !== 'test') {
    app.use(morgan(config.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  // Zoom webhook direct alias (supports /api/webhooks/zoom without v1 requirement)
  app.post('/api/webhooks/zoom', zoomController.handleWebhook);

  // Direct public alias (/api/public)
  app.use('/api/public', publicRoutes);

  // API Version 1 prefix
  app.use(config.API_PREFIX, apiRouter);

  // 404 Route Handler
  app.use(notFoundHandler);

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
};

export const app = createApp();

