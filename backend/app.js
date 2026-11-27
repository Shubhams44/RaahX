import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import env from './config/env.js';
import { apiLimiter } from './middleware/rateLimitMiddleware.js';
import { sanitizeInputs } from './middleware/sanitizeMiddleware.js';
import { notFoundHandler, globalErrorHandler } from './middleware/errorMiddleware.js';
import apiRouter from './routes/index.js';

const createApp = () => {
  const app = express();

  // Respect reverse proxy headers (Render / Vercel / Nginx) for accurate rate limiting & secure cookies
  app.set('trust proxy', 1);

  const allowedOrigins = env.clientUrl
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  // Security headers (allow cross-origin resource loading for public logos)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' }
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin "${origin}" is not allowed by CORS policy.`));
      },
      credentials: true
    })
  );

  if (env.nodeEnv !== 'test') {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeInputs);

  // Serve only public branding logos statically; student PDF resumes are strictly auth/RBAC protected
  app.use('/uploads/logos', express.static(path.join(env.uploadsRoot, 'logos')));

  // Apply global API rate limiting and mount API routes
  app.use('/api', apiLimiter, apiRouter);

  // 404 + Centralized error formatter
  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
};

export default createApp;

