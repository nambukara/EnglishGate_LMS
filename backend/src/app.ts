import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { config } from './config/env';
import apiRouter from './modules';
import publicRoutes from './modules/public/public.routes';
import teacherRoutes from './modules/teachers/teachers.routes';
import { authenticate, authorize } from './middleware/auth';
import { zoomController } from './modules/zoom/zoom.controller';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { sanitizeNoSql } from './middleware/sanitize';
import { globalRateLimiter } from './middleware/rateLimiter';
import { ApiError } from './utils/apiError';

const createApp = (): Application => {
  const app = express();
  const isProduction = config.NODE_ENV === 'production';

  app.disable('x-powered-by');
  if (isProduction) {
    // Respect reverse proxy headers (X-Forwarded-For, X-Forwarded-Proto) for rate limiting & secure cookies
    app.set('trust proxy', 1);
  }

  // Security Headers via Helmet
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: isProduction
        ? {
            directives: {
              defaultSrc: ["'none'"],
              frameAncestors: ["'none'"],
              baseUri: ["'none'"],
              formAction: ["'none'"],
            },
          }
        : false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      hsts: isProduction
        ? {
            maxAge: 31536000,
            includeSubDomains: true,
            preload: true,
          }
        : false,
    })
  );

  // Global Rate Limiting
  app.use(globalRateLimiter);

  // Strict CORS Middleware
  const extraOrigins = config.ALLOWED_ORIGINS
    ? config.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
    : [];
  const allowedOrigins = isProduction
    ? [config.CLIENT_URL, ...extraOrigins].filter((o) => o && o !== '*')
    : [config.CLIENT_URL, 'http://localhost:3000', 'http://127.0.0.1:3000', ...extraOrigins];

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (e.g. mobile apps, curl, or same-server requests)
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin) || (!isProduction && allowedOrigins.includes('*'))) {
          return callback(null, true);
        }
        return callback(ApiError.forbidden('Blocked by CORS policy: Origin not allowed'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      maxAge: 86400,
    })
  );

  // Request body parsers with rawBody retention ONLY for webhook signature validation
  app.use(
    express.json({
      limit: '5mb',
      verify: (req: any, _res, buf) => {
        if (typeof req.originalUrl === 'string' && req.originalUrl.includes('webhook')) {
          req.rawBody = buf.toString('utf8');
        }
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));
  app.use(cookieParser(config.COOKIE_SECRET));

  // NoSQL query injection prevention
  app.use(sanitizeNoSql);

  // Request logger middleware
  if (config.NODE_ENV !== 'test') {
    app.use(morgan(config.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  // Zoom webhook direct alias (supports /api/webhooks/zoom without v1 requirement)
  app.post('/api/webhooks/zoom', zoomController.handleWebhook);

  // Direct public alias (/api/public)
  app.use('/api/public', publicRoutes);

  // Direct admin teachers alias (/api/admin/teachers)
  app.use('/api/admin/teachers', authenticate, authorize('ADMIN'), teacherRoutes);

  // API Version 1 prefix
  app.use(config.API_PREFIX, apiRouter);

  // 404 Route Handler
  app.use(notFoundHandler);

  // Centralized Error Handler
  app.use(errorHandler);

  return app;
};

export const app = createApp();

