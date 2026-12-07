import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { CookieOptions, Response } from 'express';
import { env } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'hv_session';
export const CSRF_COOKIE_NAME = 'hv_csrf';
export const GUEST_COOKIE_NAME = 'hv_guest';

export interface SessionJwtPayload {
  sub: string;
  role: 'CUSTOMER' | 'ADMIN' | 'SUPER_ADMIN';
  email: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signSessionToken(payload: SessionJwtPayload): string {
  return jwt.sign(payload, env.AUTH_COOKIE_SECRET, {
    expiresIn: '7d',
    issuer: 'heritage-vastra',
  });
}

export function verifySessionToken(token: string): SessionJwtPayload | null {
  try {
    const decoded = jwt.verify(token, env.AUTH_COOKIE_SECRET, {
      issuer: 'heritage-vastra',
    }) as SessionJwtPayload;
    if (!decoded?.sub || !decoded?.role) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function getAuthCookieOptions(httpOnly = true): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly,
    secure: env.COOKIE_SECURE ?? isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function issueSessionCookies(res: Response, payload: SessionJwtPayload): string {
  const token = signSessionToken(payload);
  const csrfToken = crypto.randomBytes(24).toString('hex');
  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(true));
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getAuthCookieOptions(false));
  return csrfToken;
}

export function clearSessionCookies(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
  res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
}
