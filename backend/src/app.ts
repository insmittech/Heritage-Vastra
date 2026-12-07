import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { requireCsrfForCookieSessions } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { cartRouter } from './modules/cart/cart.routes.js';
import { catalogueRouter } from './modules/catalogue/catalogue.routes.js';
import { healthRouter } from './modules/health/health.routes.js';
import { ordersRouter } from './modules/orders/orders.routes.js';
import { paymentsRouter } from './modules/payments/payments.routes.js';
import { reviewsRouter } from './modules/reviews/reviews.routes.js';
import { superAdminRouter } from './modules/superAdmin/superAdmin.routes.js';
import { wishlistRouter } from './modules/wishlist/wishlist.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
      credentials: true,
    })
  );
  app.use(cookieParser());
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        (req as { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  // Serve locally stored uploaded product/review images
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.use('/api/v1', apiRateLimiter);
  app.use('/api/v1', requireCsrfForCookieSessions);

  app.use('/api/v1', healthRouter);
  app.use('/api/v1', authRouter);
  app.use('/api/v1', catalogueRouter);
  app.use('/api/v1', cartRouter);
  app.use('/api/v1', wishlistRouter);
  app.use('/api/v1', reviewsRouter);
  app.use('/api/v1', ordersRouter);
  app.use('/api/v1', paymentsRouter);
  app.use('/api/v1', adminRouter);
  app.use('/api/v1', superAdminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
