import type { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE_NAME, CSRF_COOKIE_NAME, verifySessionToken } from '../lib/auth.js';
import { type PermissionCode, resolveEffectivePermissions } from '../lib/permissions.js';
import { prisma } from '../lib/prisma.js';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'CUSTOMER' | 'ADMIN' | 'SUPER_ADMIN';
  permissions: PermissionCode[];
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}

export async function authenticateOptional(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
  if (!token) {
    next();
    return;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    next();
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        customPermissions: true,
      },
    });

    if (user && user.status === 'ACTIVE') {
      req.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        permissions: resolveEffectivePermissions(user.role, user.customPermissions),
      };
    }
  } catch {
    // Allow public endpoints to degrade gracefully if DB is unconfigured
  }

  next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  await authenticateOptional(req, res, () => {
    if (!req.user) {
      res.status(401).json({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required. Please sign in to continue.',
        },
      });
      return;
    }
    next();
  });
}

export function requireRole(...roles: Array<'CUSTOMER' | 'ADMIN' | 'SUPER_ADMIN'>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'Authentication required.' },
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'You do not have permission to access this resource.',
        },
      });
      return;
    }

    next();
  };
}

export function requirePermission(...required: PermissionCode[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'Authentication required.' },
      });
      return;
    }

    if (req.user.role === 'SUPER_ADMIN') {
      next();
      return;
    }

    const hasAll = required.every((perm) => req.user!.permissions.includes(perm));
    if (!hasAll) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: 'Missing required administrative permission.',
        },
      });
      return;
    }

    next();
  };
}

export function requireCsrfForCookieSessions(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    next();
    return;
  }

  // Webhook uses cryptographic signature verification instead of CSRF cookies
  if (req.path.startsWith('/payments/webhook')) {
    next();
    return;
  }

  // Only enforce CSRF header when an authenticated session cookie is present
  const sessionCookie = req.cookies?.[AUTH_COOKIE_NAME];
  if (!sessionCookie) {
    next();
    return;
  }

  const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const csrfHeader = req.header('x-csrf-token');

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    res.status(403).json({
      error: {
        code: 'CSRF_VALIDATION_FAILED',
        message: 'Invalid or missing CSRF token.',
      },
    });
    return;
  }

  next();
}
