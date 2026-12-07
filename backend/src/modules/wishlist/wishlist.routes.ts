import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { getAuthCookieOptions, GUEST_COOKIE_NAME } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import { authenticateOptional } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import { resolveOrCreateCart, serializeCart } from '../cart/cart.routes.js';

export const wishlistRouter = Router();

wishlistRouter.use('/wishlist', authenticateOptional);

async function resolveOrCreateWishlist(req: Request, res: Response, createIfMissing = true) {
  if (req.user) {
    let wl = await prisma.wishlist.findUnique({ where: { userId: req.user.id } });
    if (!wl && createIfMissing) {
      wl = await prisma.wishlist.create({ data: { userId: req.user.id } });
    }
    return wl;
  }

  let guestKey = req.cookies?.[GUEST_COOKIE_NAME] as string | undefined;
  if (!guestKey && createIfMissing) {
    guestKey = `gst_${crypto.randomBytes(16).toString('hex')}`;
    res.cookie(GUEST_COOKIE_NAME, guestKey, getAuthCookieOptions(true));
  }
  if (!guestKey) return null;

  let wl = await prisma.wishlist.findUnique({ where: { guestKey } });
  if (!wl && createIfMissing) {
    wl = await prisma.wishlist.create({ data: { guestKey } });
  }
  return wl;
}

async function fetchWishlistItems(wishlistId: string) {
  return prisma.wishlistItem.findMany({
    where: { wishlistId },
    orderBy: { createdAt: 'desc' },
    include: {
      product: {
        include: {
          category: { select: { name: true, slug: true } },
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          variants: { where: { active: true }, orderBy: { sku: 'asc' } },
        },
      },
    },
  });
}

wishlistRouter.get('/wishlist', async (req, res, next) => {
  try {
    const wl = await resolveOrCreateWishlist(req, res, false);
    if (!wl) {
      res.json({ items: [] });
      return;
    }
    const items = await fetchWishlistItems(wl.id);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

wishlistRouter.post('/wishlist/:productId', async (req, res, next) => {
  try {
    const productId = String(req.params.productId);
    const product = await prisma.product.findFirst({
      where: { id: productId, status: 'ACTIVE' },
    });
    if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');

    const wl = await resolveOrCreateWishlist(req, res, true);
    if (!wl) throw new AppError(500, 'WISHLIST_ERROR', 'Unable to create wishlist.');

    await prisma.wishlistItem.upsert({
      where: { wishlistId_productId: { wishlistId: wl.id, productId } },
      update: {},
      create: { wishlistId: wl.id, productId },
    });

    const items = await fetchWishlistItems(wl.id);
    res.status(201).json({ items });
  } catch (err) {
    next(err);
  }
});

wishlistRouter.delete('/wishlist/:productId', async (req, res, next) => {
  try {
    const wl = await resolveOrCreateWishlist(req, res, false);
    if (!wl) {
      res.json({ items: [] });
      return;
    }

    await prisma.wishlistItem.deleteMany({
      where: { wishlistId: wl.id, productId: String(req.params.productId) },
    });

    const items = await fetchWishlistItems(wl.id);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

wishlistRouter.post('/wishlist/:productId/move-to-cart', async (req, res, next) => {
  try {
    const productId = String(req.params.productId);
    const wl = await resolveOrCreateWishlist(req, res, false);
    if (!wl) throw new AppError(404, 'WISHLIST_NOT_FOUND', 'Wishlist not found.');

    const product = await prisma.product.findFirst({
      where: { id: productId, status: 'ACTIVE' },
      include: { variants: { where: { active: true, stockQuantity: { gt: 0 } } } },
    });
    if (!product || product.variants.length === 0) {
      throw new AppError(409, 'OUT_OF_STOCK', 'No available variants in stock for this product.');
    }

    const firstVariant = product.variants[0]!;
    const cart = await resolveOrCreateCart(req, res, true);
    if (!cart) throw new AppError(500, 'CART_ERROR', 'Unable to initialize cart.');

    const unitPriceMinor =
      firstVariant.priceOverrideMinor ?? product.discountPriceMinor ?? product.regularPriceMinor;

    const existingCartItem = await prisma.cartItem.findFirst({
      where: { cartId: cart.id, variantId: firstVariant.id, customMeasurementId: null },
    });

    if (existingCartItem) {
      await prisma.cartItem.update({
        where: { id: existingCartItem.id },
        data: { quantity: Math.min(firstVariant.stockQuantity, existingCartItem.quantity + 1) },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: firstVariant.id,
          quantity: 1,
          priceSnapshotMinor: unitPriceMinor,
        },
      });
    }

    await prisma.wishlistItem.deleteMany({
      where: { wishlistId: wl.id, productId },
    });

    const [items, serializedCart] = await Promise.all([
      fetchWishlistItems(wl.id),
      serializeCart(cart.id),
    ]);
    res.json({ items, cart: serializedCart });
  } catch (err) {
    next(err);
  }
});
