import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import {
  clearSessionCookies,
  GUEST_COOKIE_NAME,
  hashPassword,
  issueSessionCookies,
  verifyPassword,
} from '../../lib/auth.js';
import { sendTransactionalEmail } from '../../lib/email.js';
import { resolveEffectivePermissions } from '../../lib/permissions.js';
import { prisma } from '../../lib/prisma.js';
import { authenticateOptional, requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import { authRateLimiter } from '../../middleware/rateLimit.js';

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(24).optional(),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(7).max(24).nullable().optional(),
  email: z.string().trim().email().max(160).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

const addressSchema = z.object({
  label: z.string().trim().max(40).optional(),
  recipient: z.string().trim().min(2).max(100),
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(100),
  region: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(24).optional(),
  country: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(24),
  isDefault: z.boolean().optional(),
});

async function mergeGuestDataIntoUser(guestKey: string | undefined, userId: string): Promise<void> {
  if (!guestKey) return;

  const guestCart = await prisma.cart.findUnique({
    where: { guestKey },
    include: { items: true },
  });

  if (guestCart && guestCart.items.length > 0) {
    let userCart = await prisma.cart.findFirst({ where: { userId } });
    if (!userCart) {
      userCart = await prisma.cart.create({ data: { userId } });
    }
    for (const item of guestCart.items) {
      const existing = await prisma.cartItem.findFirst({
        where: {
          cartId: userCart.id,
          variantId: item.variantId,
          customMeasurementId: item.customMeasurementId,
        },
      });
      if (existing) {
        await prisma.cartItem.update({
          where: { id: existing.id },
          data: { quantity: existing.quantity + item.quantity },
        });
      } else {
        await prisma.cartItem.create({
          data: {
            cartId: userCart.id,
            variantId: item.variantId,
            quantity: item.quantity,
            selectedOptions: item.selectedOptions ?? undefined,
            customMeasurementId: item.customMeasurementId,
            priceSnapshotMinor: item.priceSnapshotMinor,
          },
        });
      }
    }
    await prisma.cart.delete({ where: { id: guestCart.id } });
  }

  const guestWishlist = await prisma.wishlist.findUnique({
    where: { guestKey },
    include: { items: true },
  });
  if (guestWishlist && guestWishlist.items.length > 0) {
    const userWishlist = await prisma.wishlist.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
    for (const item of guestWishlist.items) {
      await prisma.wishlistItem.upsert({
        where: {
          wishlistId_productId: {
            wishlistId: userWishlist.id,
            productId: item.productId,
          },
        },
        update: {},
        create: {
          wishlistId: userWishlist.id,
          productId: item.productId,
        },
      });
    }
    await prisma.wishlist.delete({ where: { id: guestWishlist.id } });
  }
}

authRouter.post('/auth/register', authRateLimiter, async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const email = data.email.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }

    const passwordHash = await hashPassword(data.password);
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email,
        phone: data.phone ?? null,
        passwordHash,
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
    });

    const guestKey = req.cookies?.[GUEST_COOKIE_NAME] as string | undefined;
    await mergeGuestDataIntoUser(guestKey, user.id);

    const csrfToken = issueSessionCookies(res, {
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    await sendTransactionalEmail({
      to: user.email,
      subject: 'Welcome to Heritage Vastra',
      text: `Welcome ${user.name}, thank you for creating your Heritage Vastra account.`,
      html: `<p>Welcome <strong>${user.name}</strong>, thank you for creating your Heritage Vastra account.</p>`,
    });

    res.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        permissions: [],
      },
      csrfToken,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/login', authRateLimiter, async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const email = data.email.toLowerCase();

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    if (user.status !== 'ACTIVE') {
      throw new AppError(403, 'ACCOUNT_SUSPENDED', 'This account is suspended or deactivated.');
    }

    const valid = await verifyPassword(data.password, user.passwordHash);
    if (!valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const guestKey = req.cookies?.[GUEST_COOKIE_NAME] as string | undefined;
    await mergeGuestDataIntoUser(guestKey, user.id);

    const csrfToken = issueSessionCookies(res, {
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        permissions: resolveEffectivePermissions(user.role, user.customPermissions),
      },
      csrfToken,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/logout', (_req, res) => {
  clearSessionCookies(res);
  res.json({ ok: true });
});

authRouter.get('/me', authenticateOptional, async (req, res, next) => {
  try {
    if (!req.user) {
      const csrfToken = crypto.randomBytes(16).toString('hex');
      res.json({ user: null, csrfToken });
      return;
    }

    const unreadNotifications = await prisma.notification.count({
      where: { userId: req.user.id, read: false },
    });

    res.json({
      user: req.user,
      unreadNotifications,
      csrfToken: req.cookies?.hv_csrf ?? null,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const data = updateProfileSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        name: data.name,
        phone: data.phone,
        email: data.email ? data.email.toLowerCase() : undefined,
      },
      select: { id: true, name: true, email: true, phone: true, role: true },
    });
    res.json({ user: { ...updated, permissions: req.user!.permissions } });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/me/password', requireAuth, async (req, res, next) => {
  try {
    const data = changePasswordSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found.');

    const valid = await verifyPassword(data.currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError(400, 'INVALID_PASSWORD', 'Current password is incorrect.');
    }

    const passwordHash = await hashPassword(data.newPassword);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me/addresses', requireAuth, async (req, res, next) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ addresses });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/me/addresses', requireAuth, async (req, res, next) => {
  try {
    const data = addressSchema.parse(req.body);
    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user!.id },
        data: { isDefault: false },
      });
    }
    const address = await prisma.address.create({
      data: { ...data, userId: req.user!.id },
    });
    res.status(201).json({ address });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/me/addresses/:id', requireAuth, async (req, res, next) => {
  try {
    const data = addressSchema.partial().parse(req.body);
    const existing = await prisma.address.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Address not found.');

    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user!.id },
        data: { isDefault: false },
      });
    }
    const address = await prisma.address.update({
      where: { id: existing.id },
      data,
    });
    res.json({ address });
  } catch (err) {
    next(err);
  }
});

authRouter.delete('/me/addresses/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await prisma.address.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Address not found.');
    await prisma.address.delete({ where: { id: existing.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me/notifications', requireAuth, async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/me/notifications/:id/read', requireAuth, async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { id: String(req.params.id), userId: req.user!.id },
      data: { read: true },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
