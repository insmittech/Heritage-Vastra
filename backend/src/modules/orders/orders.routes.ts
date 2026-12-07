import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { sendTransactionalEmail } from '../../lib/email.js';
import { createPaymentIntent } from '../../lib/payments.js';
import { prisma } from '../../lib/prisma.js';
import { calculateOrderTotals } from '../../lib/totals.js';
import { authenticateOptional, requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import { getShippingConfigFromDb, resolveOrCreateCart } from '../cart/cart.routes.js';

export const ordersRouter = Router();

const checkoutSchema = z.object({
  guestEmail: z.string().trim().email().optional(),
  guestPhone: z.string().trim().min(7).max(24).optional(),
  shippingMethod: z.enum(['STANDARD', 'EXPRESS']).default('STANDARD'),
  paymentMethod: z.enum(['CARD', 'UPI', 'WALLET']).default('CARD'),
  address: z.object({
    recipient: z.string().trim().min(2).max(100),
    line1: z.string().trim().min(3).max(200),
    line2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(2).max(100),
    region: z.string().trim().max(100).optional(),
    postalCode: z.string().trim().max(24).optional(),
    country: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(7).max(24),
  }),
});

ordersRouter.post('/checkout/session', authenticateOptional, async (req, res, next) => {
  try {
    const data = checkoutSchema.parse(req.body);

    const storefrontSetting = await prisma.websiteSetting.findUnique({
      where: { key: 'storefront' },
    });
    const guestEnabled =
      (storefrontSetting?.value as { guestCheckoutEnabled?: boolean } | null)
        ?.guestCheckoutEnabled ?? env.GUEST_CHECKOUT_ENABLED;

    if (!req.user && !guestEnabled) {
      throw new AppError(401, 'LOGIN_REQUIRED', 'Please sign in before checkout.');
    }

    const customerEmail = req.user?.email ?? data.guestEmail?.toLowerCase();
    if (!customerEmail) {
      throw new AppError(400, 'EMAIL_REQUIRED', 'Customer email is required for order updates.');
    }

    const cart = await resolveOrCreateCart(req, res, false);
    if (!cart) {
      throw new AppError(400, 'EMPTY_CART', 'Your shopping bag is empty.');
    }

    const fullCart = await prisma.cart.findUnique({
      where: { id: cart.id },
      include: {
        coupon: true,
        items: {
          include: {
            customMeasurement: true,
            variant: {
              include: {
                product: {
                  include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } },
                },
              },
            },
          },
        },
      },
    });

    if (!fullCart || fullCart.items.length === 0) {
      throw new AppError(400, 'EMPTY_CART', 'Your shopping bag is empty.');
    }

    const shippingConfig = await getShippingConfigFromDb();

    // Execute atomic reservation & order creation inside a database transaction
    const { order, paymentIntent } = await prisma.$transaction(async (tx) => {
      const calcItems = [];
      for (const item of fullCart.items) {
        const variant = item.variant;
        const product = variant.product;

        if (!variant.active || product.status !== 'ACTIVE') {
          throw new AppError(409, 'ITEM_UNAVAILABLE', `${product.name} is no longer available.`);
        }

        // Optimistic/atomic stock guard to prevent overselling under concurrency
        const decremented = await tx.productVariant.updateMany({
          where: {
            id: variant.id,
            active: true,
            stockQuantity: { gte: item.quantity },
          },
          data: {
            stockQuantity: { decrement: item.quantity },
          },
        });

        if (decremented.count === 0) {
          throw new AppError(
            409,
            'INSUFFICIENT_STOCK',
            `Insufficient stock for ${product.name} (${variant.size ?? variant.sku}).`
          );
        }

        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            quantityDelta: -item.quantity,
            reason: 'ORDER_RESERVE',
            reference: cart.id,
          },
        });

        const unitPriceMinor =
          variant.priceOverrideMinor ?? product.discountPriceMinor ?? product.regularPriceMinor;

        calcItems.push({
          variantId: variant.id,
          unitPriceMinor,
          quantity: item.quantity,
        });
      }

      const totals = calculateOrderTotals({
        items: calcItems,
        coupon: fullCart.coupon,
        shippingMethod: data.shippingMethod,
        shippingConfig,
      });

      const orderNumber = `HV-${Date.now().toString().slice(-6)}-${crypto
        .randomBytes(2)
        .toString('hex')
        .toUpperCase()}`;

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          userId: req.user?.id ?? null,
          guestEmail: req.user ? null : customerEmail,
          guestPhone: data.guestPhone ?? data.address.phone,
          addressSnapshot: data.address as Prisma.InputJsonValue,
          shippingMethod: data.shippingMethod,
          subtotalMinor: totals.subtotalMinor,
          shippingMinor: totals.shippingMinor,
          taxMinor: totals.taxMinor,
          discountMinor: totals.discountMinor,
          totalMinor: totals.totalMinor,
          currency: env.DEFAULT_CURRENCY,
          couponCode: totals.discountMinor > 0 ? (fullCart.coupon?.code ?? null) : null,
          status: 'ORDER_PLACED',
          paymentStatus: 'PENDING',
          paymentMethod: data.paymentMethod,
          items: {
            create: fullCart.items.map((item) => {
              const variant = item.variant;
              const product = variant.product;
              const unitPriceMinor =
                variant.priceOverrideMinor ??
                product.discountPriceMinor ??
                product.regularPriceMinor;

              return {
                productId: product.id,
                variantId: variant.id,
                productNameSnapshot: product.name,
                productSlugSnapshot: product.slug,
                imageSnapshot: product.images[0]?.url ?? null,
                variantLabelSnapshot: [variant.size, variant.colour].filter(Boolean).join(' · '),
                selectedOptionsSnapshot: (item.selectedOptions ?? undefined) as
                  Prisma.InputJsonValue | undefined,
                customMeasurementSnap: item.customMeasurement
                  ? ({
                      bustInches: item.customMeasurement.bustInches,
                      waistInches: item.customMeasurement.waistInches,
                      hipInches: item.customMeasurement.hipInches,
                      lehengaLength: item.customMeasurement.lehengaLength,
                      blouseLength: item.customMeasurement.blouseLength,
                      sleevePreference: item.customMeasurement.sleevePreference,
                      notes: item.customMeasurement.notes,
                    } as Prisma.InputJsonValue)
                  : undefined,
                unitPriceMinor,
                quantity: item.quantity,
              };
            }),
          },
          statusHistory: {
            create: {
              status: 'ORDER_PLACED',
              note: 'Order placed and awaiting verified payment confirmation.',
              actorId: req.user?.id ?? null,
            },
          },
        },
        include: { items: true, statusHistory: true },
      });

      if (fullCart.coupon && totals.discountMinor > 0) {
        await tx.coupon.update({
          where: { id: fullCart.coupon.id },
          data: { usageCount: { increment: 1 } },
        });
        await tx.couponUsage.create({
          data: {
            couponId: fullCart.coupon.id,
            orderId: createdOrder.id,
            userId: req.user?.id ?? null,
          },
        });
      }

      const intent = createPaymentIntent({
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        amountMinor: createdOrder.totalMinor,
        currency: createdOrder.currency,
        customerEmail,
        preferredMethod: data.paymentMethod,
      });

      await tx.payment.create({
        data: {
          orderId: createdOrder.id,
          provider: intent.provider,
          providerReference: intent.providerReference,
          amountMinor: createdOrder.totalMinor,
          currency: createdOrder.currency,
          status: 'PENDING',
        },
      });

      // Clear cart
      await tx.cartItem.deleteMany({ where: { cartId: fullCart.id } });
      await tx.cart.update({ where: { id: fullCart.id }, data: { couponId: null } });

      return { order: createdOrder, paymentIntent: intent };
    });

    await sendTransactionalEmail({
      to: customerEmail,
      subject: `Order ${order.orderNumber} Placed — Heritage Vastra`,
      text: `Thank you for your order ${order.orderNumber}. Total: ₹${(order.totalMinor / 100).toFixed(2)}.`,
      html: `<p>Thank you for your order <strong>${order.orderNumber}</strong>. Total: ₹${(order.totalMinor / 100).toFixed(2)}.</p>`,
    });

    res.status(201).json({ order, paymentIntent });
  } catch (err) {
    next(err);
  }
});

ordersRouter.get('/orders', requireAuth, async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        shipments: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

ordersRouter.get('/orders/:orderNumber', authenticateOptional, async (req, res, next) => {
  try {
    const orderNumber = String(req.params.orderNumber);
    const guestEmail =
      typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: true,
        shipments: true,
        payments: {
          select: {
            id: true,
            provider: true,
            providerReference: true,
            amountMinor: true,
            currency: true,
            status: true,
            createdAt: true,
          },
        },
        statusHistory: { orderBy: { createdAt: 'asc' } },
        returnRequests: true,
      },
    });

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
    }

    const isOwner = req.user && order.userId === req.user.id;
    const isAdmin = req.user && (req.user.role === 'ADMIN' || req.user.role === 'SUPER_ADMIN');
    const isMatchingGuest = !order.userId && guestEmail && order.guestEmail === guestEmail;

    if (!isOwner && !isAdmin && !isMatchingGuest) {
      throw new AppError(403, 'FORBIDDEN', 'You are not authorized to view this order.');
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
});

ordersRouter.get('/orders/:orderNumber/invoice', authenticateOptional, async (req, res, next) => {
  try {
    const orderNumber = String(req.params.orderNumber);
    const guestEmail =
      typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true, payments: true },
    });
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');

    const isOwner = req.user && order.userId === req.user.id;
    const isAdmin = req.user && (req.user.role === 'ADMIN' || req.user.role === 'SUPER_ADMIN');
    const isMatchingGuest = !order.userId && guestEmail && order.guestEmail === guestEmail;
    if (!isOwner && !isAdmin && !isMatchingGuest) {
      throw new AppError(403, 'FORBIDDEN', 'Unauthorized invoice access.');
    }

    res.json({
      invoice: {
        invoiceNumber: `INV-${order.orderNumber}`,
        issuedAt: order.createdAt,
        seller: 'Heritage Vastra',
        orderNumber: order.orderNumber,
        address: order.addressSnapshot,
        items: order.items,
        subtotalMinor: order.subtotalMinor,
        discountMinor: order.discountMinor,
        shippingMinor: order.shippingMinor,
        taxMinor: order.taxMinor,
        totalMinor: order.totalMinor,
        currency: order.currency,
        paymentStatus: order.paymentStatus,
      },
    });
  } catch (err) {
    next(err);
  }
});

ordersRouter.post('/orders/:orderNumber/cancel', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({ reason: z.string().trim().min(3).max(300) });
    const { reason } = schema.parse(req.body);

    const order = await prisma.order.findUnique({
      where: { orderNumber: String(req.params.orderNumber) },
      include: { items: true },
    });
    if (!order || order.userId !== req.user!.id) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
    }

    const cancellable = ['ORDER_PLACED', 'PAYMENT_CONFIRMED', 'ORDER_PROCESSING', 'PACKED'];
    if (!cancellable.includes(order.status)) {
      throw new AppError(
        400,
        'CANNOT_CANCEL',
        'Orders that have already shipped cannot be cancelled directly. Please submit a return request after delivery.'
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        if (item.variantId) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stockQuantity: { increment: item.quantity } },
          });
          await tx.inventoryMovement.create({
            data: {
              variantId: item.variantId,
              quantityDelta: item.quantity,
              reason: 'ORDER_CANCELLED',
              reference: order.orderNumber,
              actorId: req.user!.id,
            },
          });
        }
      }

      return tx.order.update({
        where: { id: order.id },
        data: {
          status: 'CANCELLED',
          cancelReason: reason,
          statusHistory: {
            create: {
              status: 'CANCELLED',
              note: `Cancelled by customer: ${reason}`,
              actorId: req.user!.id,
            },
          },
        },
        include: { items: true, statusHistory: true },
      });
    });

    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

ordersRouter.post('/orders/:orderNumber/return', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({
      reason: z.string().trim().min(3).max(200),
      details: z.string().trim().max(1000).optional(),
    });
    const data = schema.parse(req.body);

    const order = await prisma.order.findUnique({
      where: { orderNumber: String(req.params.orderNumber) },
    });
    if (!order || order.userId !== req.user!.id) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
    }

    if (order.status !== 'DELIVERED') {
      throw new AppError(400, 'RETURN_NOT_ELIGIBLE', 'Only delivered orders can request a return.');
    }

    const result = await prisma.$transaction(async (tx) => {
      const returnRequest = await tx.returnRequest.create({
        data: {
          orderId: order.id,
          userId: req.user!.id,
          reason: data.reason,
          details: data.details ?? null,
        },
      });
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: 'RETURN_REQUESTED',
          statusHistory: {
            create: {
              status: 'RETURN_REQUESTED',
              note: `Return requested: ${data.reason}`,
              actorId: req.user!.id,
            },
          },
        },
      });
      return returnRequest;
    });

    res.status(201).json({ returnRequest: result });
  } catch (err) {
    next(err);
  }
});
