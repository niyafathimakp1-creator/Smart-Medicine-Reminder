import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { clientDistDir, env, isProduction, isTest } from './config/env.js';
import { ApiError } from './utils/ApiError.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { authRouter } from './routes/authRoutes.js';
import { medicineRouter } from './routes/medicineRoutes.js';
import { doseRouter } from './routes/doseRoutes.js';
import { reminderRouter } from './routes/reminderRoutes.js';
import { dashboardRouter } from './routes/dashboardRoutes.js';
import { pushRouter } from './routes/pushRoutes.js';

const CONNECTION_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  if (isProduction) app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
          workerSrc: ["'self'", 'blob:'],
          manifestSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
      hsts: isProduction ? { maxAge: 15552000, includeSubDomains: true } : false,
    }),
  );

  const allowedOrigins = env.CLIENT_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  // CORS applies to the API only. Static assets are fetched as CORS-mode
  // module scripts by the browser, but they must stay outside this check.
  app.use(
    '/api',
    cors((req, callback) => {
      const origin = req.header('Origin');
      const selfOrigin = `${req.protocol}://${req.get('host')}`;
      if (!origin || origin === selfOrigin || allowedOrigins.includes(origin)) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(ApiError.forbidden('This origin is not allowed to call the API.'));
    }),
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  if (!isProduction && !isTest) {
    app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        if (req.originalUrl.startsWith('/api')) {
          console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${Date.now() - start}ms)`);
        }
      });
      next();
    });
  }

  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      database: CONNECTION_STATES[mongoose.connection.readyState] || 'unknown',
      uptime: Math.round(process.uptime()),
      environment: env.NODE_ENV,
      time: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/medicines', medicineRouter);
  app.use('/api/doses', doseRouter);
  app.use('/api/reminders', reminderRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/push', pushRouter);

  app.use('/api', notFoundHandler);

  // In production the API also serves the built React app (single deployment).
  const indexHtml = path.join(clientDistDir, 'index.html');
  if (env.SERVE_CLIENT && fs.existsSync(indexHtml)) {
    app.use(
      express.static(clientDistDir, {
        index: false,
        maxAge: isProduction ? '1y' : 0,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );

    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(indexHtml);
    });
  }

  app.use(errorHandler);
  return app;
}
