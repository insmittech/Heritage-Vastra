import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { getAuthCookieOptions, GUEST_COOKIE_NAME } from '../../lib/auth.js';
import { prisma } from '../../lib/prisma.js';
import {
  calculateOrderTotals,
  DEFAULT_SHIPPING_CONFIG,
  type ShippingConfig,
} from '../../lib/totals.js';
import { authenticateOptional } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';

export const cartRouter = Router();

const customMeasurementSchema = z.object({
  bustInches: z.coerce.number().min(24).max(64).optional(),
  waistInches: z.coerce.number().min(20).max(60).optional(),
  hipInches: z.coerce.number().min(26).max(68).optional(),
  lehengaLength: z.coerce.number().min(30).max(52).optional(),
  blouseLength: z.coerce.number().min(10).max(24).optional(),
  sleevePreference: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(400).optional(),
});

const addItemSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
  selectedOptions: z.record(z.string(), z.string()).optional(),
  customMeasurement: customMeasurementSchema.optional(),
});

const updateItemSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(10).optional(),
  variantId: z.string().min(1).optional(),
  customMeasurement: customMeasurementSchema.optional(),
});

export async function getShippingConfigFromDb(): Promise<ShippingConfig> {
  const row = await prisma.websiteSetting.findUnique({ where: { key: 'shipping' } });
  if (row?.value && typeof row.value === 'object') {
    const val = row.value as Partial<ShippingConfig>;
    return {
      standardRateMinor: val.standardRateMinor ?? DEFAULT_SHIPPING_CONFIG.standardRateMinor,
      expressRateMinor: val.expressRateMinor ?? DEFAULT_SHIPPING_CONFIG.expressRateMinor,
      freeShippingThresholdMinor:
        val.freeShippingThresholdMinor ?? DEFAULT_SHIPPING_CONFIG.freeShippingThresholdMinor,
      taxRatePercent: val.taxRatePercent ?? DEFAULT_SHIPPING_CONFIG.taxRatePercent,
    };
  }
  return DEFAULT_SHIPPING_CONFIG;
}

export async function resolveOrCreateCart(req: Request, res: Response, createIfMissing = true) {
  if (req.user) {
    let cart = await prisma.cart.findFirst({ where: { userId: req.user.id } });
    if (!cart && createIfMissing) {
      cart = await prisma.cart.create({ data: { userId: req.user.id } });
    }
    return cart;
  }

  let guestKey = req.cookies?.[GUEST_COOKIE_NAME] as string | undefined;
  if (!guestKey && createIfMissing) {
    guestKey = `gst_${crypto.randomBytes(16).toString('hex')}`;
    res.cookie(GUEST_COOKIE_NAME, guestKey, getAuthCookieOptions(true));
  }
  if (!guestKey) return null;

  let cart = await prisma.cart.findUnique({ where: { guestKey } });
  if (!cart && createIfMissing) {
    cart = await prisma.cart.create({ data: { guestKey } });
  }
  return cart;
}

export async function serializeCart(
  cartId: string,
  shippingMethod: 'STANDARD' | 'EXPRESS' = 'STANDARD'
) {
  const cart = await prisma.cart.findUnique({
    where: { id: cartId },
    include: {
      coupon: true,
      items: {
        orderBy: { createdAt: 'asc' },
        include: {
          customMeasurement: true,
          variant: {
            include: {
              product: {
                include: {
                  images: { orderBy: { sortOrder: 'asc' }, take: 1 },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!cart) {
    return {
      id: cartId,
      items: [],
      coupon: null,
      totals: {
        subtotalMinor: 0,
        discountMinor: 0,
        shippingMinor: 0,
        taxMinor: 0,
        totalMinor: 0,
      },
    };
  }

  // Revalidate authoritative prices from product/variant records
  const calcItems = cart.items.map((item) => {
    const product = item.variant.product;
    const baseUnitPrice =
      item.variant.priceOverrideMinor ?? product.discountPriceMinor ?? product.regularPriceMinor;
    return {
      variantId: item.variantId,
      unitPriceMinor: baseUnitPrice,
      quantity: item.quantity,
    };
  });

  const shippingConfig = await getShippingConfigFromDb();
  const totals = calculateOrderTotals({
    items: calcItems,
    coupon: cart.coupon,
    shippingMethod,
    shippingConfig,
  });

  const items = cart.items.map((item) => {
    const product = item.variant.product;
    const unitPriceMinor =
      item.variant.priceOverrideMinor ?? product.discountPriceMinor ?? product.regularPriceMinor;
    return {
      id: item.id,
      variantId: item.variantId,
      quantity: item.quantity,
      unitPriceMinor,
      lineTotalMinor: unitPriceMinor * item.quantity,
      selectedOptions: item.selectedOptions,
      customMeasurement: item.customMeasurement,
      variant: {
        id: item.variant.id,
        sku: item.variant.sku,
        size: item.variant.size,
        colour: item.variant.colour,
        colourHex: item.variant.colourHex,
        stockQuantity: item.variant.stockQuantity,
        active: item.variant.active,
      },
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        madeToOrder: product.madeToOrder,
        image: product.images[0] ?? null,
      },
    };
  });

  return {
    id: cart.id,
    coupon: cart.coupon
      ? {
          code: cart.coupon.code,
          type: cart.coupon.type,
          value: cart.coupon.value,
        }
      : null,
    items,
    totals,
  };
}

cartRouter.use('/cart', authenticateOptional);

cartRouter.get('/cart', async (req, res, next) => {
  try {
    const shippingMethod = req.query.shippingMethod === 'EXPRESS' ? 'EXPRESS' : 'STANDARD';
    const cart = await resolveOrCreateCart(req, res, false);
    if (!cart) {
      res.json({
        cart: {
          id: null,
          items: [],
          coupon: null,
          totals: {
            subtotalMinor: 0,
            discountMinor: 0,
            shippingMinor: 0,
            taxMinor: 0,
            totalMinor: 0,
          },
        },
      });
      return;
    }

    const serialized = await serializeCart(cart.id, shippingMethod);
    res.json({ cart: serialized });
  } catch (err) {
    next(err);
  }
});

cartRouter.post('/cart/items', async (req, res, next) => {
  try {
    const data = addItemSchema.parse(req.body);
    const variant = await prisma.productVariant.findUnique({
      where: { id: data.variantId },
      include: { product: true },
    });

    if (!variant || !variant.active || variant.product.status !== 'ACTIVE') {
      throw new AppError(400, 'VARIANT_UNAVAILABLE', 'Selected product variant is unavailable.');
    }

    if (variant.stockQuantity < data.quantity) {
      throw new AppError(
        409,
        'INSUFFICIENT_STOCK',
        `Only ${variant.stockQuantity} unit(s) available for this variant.`
      );
    }

    const cart = await resolveOrCreateCart(req, res, true);
    if (!cart) throw new AppError(500, 'CART_ERROR', 'Unable to initialize cart.');

    const unitPriceMinor =
      variant.priceOverrideMinor ??
      variant.product.discountPriceMinor ??
      variant.product.regularPriceMinor;

    let customMeasurementId: string | null = null;
    if (data.customMeasurement && Object.keys(data.customMeasurement).length > 0) {
      if (!variant.product.allowCustomMeasure) {
        throw new AppError(
          400,
          'CUSTOM_MEASUREMENT_NOT_SUPPORTED',
          'This product does not support custom measurements.'
        );
      }
      const created = await prisma.customMeasurement.create({
        data: data.customMeasurement,
      });
      customMeasurementId = created.id;
    }

    const existingItem = customMeasurementId
      ? null
      : await prisma.cartItem.findFirst({
          where: {
            cartId: cart.id,
            variantId: variant.id,
            customMeasurementId: null,
          },
        });

    if (existingItem) {
      const nextQty = existingItem.quantity + data.quantity;
      if (nextQty > variant.stockQuantity) {
        throw new AppError(
          409,
          'INSUFFICIENT_STOCK',
          `Cannot add more. Only ${variant.stockQuantity} unit(s) available.`
        );
      }
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: nextQty, priceSnapshotMinor: unitPriceMinor },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: variant.id,
          quantity: data.quantity,
          selectedOptions: (data.selectedOptions ?? undefined) as Prisma.InputJsonValue | undefined,
          customMeasurementId,
          priceSnapshotMinor: unitPriceMinor,
        },
      });
    }

    const serialized = await serializeCart(cart.id);
    res.status(201).json({ cart: serialized });
  } catch (err) {
    next(err);
  }
});

cartRouter.patch('/cart/items/:itemId', async (req, res, next) => {
  try {
    const data = updateItemSchema.parse(req.body);
    const cart = await resolveOrCreateCart(req, res, false);
    if (!cart) throw new AppError(404, 'CART_NOT_FOUND', 'Cart not found.');

    const existing = await prisma.cartItem.findFirst({
      where: { id: String(req.params.itemId), cartId: cart.id },
      include: { variant: { include: { product: true } } },
    });
    if (!existing) throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item not found.');

    const targetVariantId = data.variantId ?? existing.variantId;
    const variant = await prisma.productVariant.findUnique({
      where: { id: targetVariantId },
      include: { product: true },
    });
    if (!variant || !variant.active || variant.product.status !== 'ACTIVE') {
      throw new AppError(400, 'VARIANT_UNAVAILABLE', 'Selected variant is unavailable.');
    }

    const nextQuantity = data.quantity ?? existing.quantity;
    if (nextQuantity > variant.stockQuantity) {
      throw new AppError(
        409,
        'INSUFFICIENT_STOCK',
        `Only ${variant.stockQuantity} unit(s) available.`
      );
    }

    const unitPriceMinor =
      variant.priceOverrideMinor ??
      variant.product.discountPriceMinor ??
      variant.product.regularPriceMinor;

    await prisma.cartItem.update({
      where: { id: existing.id },
      data: {
        variantId: variant.id,
        quantity: nextQuantity,
        priceSnapshotMinor: unitPriceMinor,
      },
    });

    const serialized = await serializeCart(cart.id);
    res.json({ cart: serialized });
  } catch (err) {
    next(err);
  }
});

cartRouter.delete('/cart/items/:itemId', async (req, res, next) => {
  try {
    const cart = await resolveOrCreateCart(req, res, false);
    if (!cart) throw new AppError(404, 'CART_NOT_FOUND', 'Cart not found.');

    await prisma.cartItem.deleteMany({
      where: { id: String(req.params.itemId), cartId: cart.id },
    });

    const serialized = await serializeCart(cart.id);
    res.json({ cart: serialized });
  } catch (err) {
    next(err);
  }
});

cartRouter.post('/cart/coupon', async (req, res, next) => {
  try {
    const schema = z.object({ code: z.string().trim().min(2).max(40) });
    const { code } = schema.parse(req.body);
    const cart = await resolveOrCreateCart(req, res, false);
    if (!cart) throw new AppError(400, 'EMPTY_CART', 'Add an item before applying a coupon.');

    const coupon = await prisma.coupon.findUnique({ where: { code: code.toUpperCase() } });
    if (!coupon || !coupon.active) {
      throw new AppError(400, 'INVALID_COUPON', 'Coupon code is invalid or inactive.');
    }

    const now = new Date();
    if (coupon.startsAt && coupon.startsAt > now) {
      throw new AppError(400, 'COUPON_NOT_STARTED', 'This coupon is not active yet.');
    }
    if (coupon.endsAt && coupon.endsAt < now) {
      throw new AppError(400, 'COUPON_EXPIRED', 'This coupon has expired.');
    }
    if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
      throw new AppError(400, 'COUPON_EXHAUSTED', 'This coupon has reached its usage limit.');
    }

    const currentCart = await serializeCart(cart.id);
    if (currentCart.totals.subtotalMinor < coupon.minOrderMinor) {
      throw new AppError(
        400,
        'COUPON_MIN_ORDER',
        `Minimum order subtotal of ₹${(coupon.minOrderMinor / 100).toFixed(0)} required for this coupon.`
      );
    }

    await prisma.cart.update({
      where: { id: cart.id },
      data: { couponId: coupon.id },
    });

    const updated = await serializeCart(cart.id);
    res.json({ cart: updated });
  } catch (err) {
    next(err);
  }
});

cartRouter.delete('/cart/coupon', async (req, res, next) => {
  try {
    const cart = await resolveOrCreateCart(req, res, false);
    if (!cart) throw new AppError(404, 'CART_NOT_FOUND', 'Cart not found.');

    await prisma.cart.update({
      where: { id: cart.id },
      data: { couponId: null },
    });

    const updated = await serializeCart(cart.id);
    res.json({ cart: updated });
  } catch (err) {
    next(err);
  }
});
