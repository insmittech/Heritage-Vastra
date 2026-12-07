import type { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { recordAdminAuditLog } from '../../lib/audit.js';
import { saveUploadedProductImage } from '../../lib/cloudinary.js';
import { sendTransactionalEmail } from '../../lib/email.js';
import { PERMISSIONS } from '../../lib/permissions.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth, requirePermission, requireRole } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import { imageUpload } from '../../middleware/upload.js';
import { recalculateProductRating } from '../reviews/reviews.routes.js';

export const adminRouter = Router();

adminRouter.use('/admin', requireAuth, requireRole('ADMIN', 'SUPER_ADMIN'));

// 1. Overview Dashboard Metrics (100% real DB aggregates)
adminRouter.get('/admin/overview', async (_req, res, next) => {
  try {
    const [
      totalOrders,
      totalCustomers,
      totalProducts,
      revenueAgg,
      ordersByStatus,
      lowStockVariants,
      recentOrders,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.product.count({ where: { status: { not: 'ARCHIVED' } } }),
      prisma.order.aggregate({
        where: { paymentStatus: 'SUCCEEDED' },
        _sum: { totalMinor: true },
      }),
      prisma.order.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      prisma.productVariant.findMany({
        where: { active: true, stockQuantity: { lte: 5 } },
        take: 10,
        orderBy: { stockQuantity: 'asc' },
        include: { product: { select: { name: true, slug: true } } },
      }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          items: { select: { productNameSnapshot: true, quantity: true } },
        },
      }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const row of ordersByStatus) {
      statusCounts[row.status] = row._count.status;
    }

    // Sales chart (last 14 days from real orders)
    const since = new Date();
    since.setDate(since.getDate() - 14);
    const recentPaidOrders = await prisma.order.findMany({
      where: { createdAt: { gte: since }, paymentStatus: 'SUCCEEDED' },
      select: { createdAt: true, totalMinor: true },
    });

    const dailyMap = new Map<string, number>();
    for (const o of recentPaidOrders) {
      const day = o.createdAt.toISOString().slice(0, 10);
      dailyMap.set(day, (dailyMap.get(day) ?? 0) + o.totalMinor);
    }

    res.json({
      metrics: {
        totalOrders,
        totalRevenueMinor: revenueAgg._sum.totalMinor ?? 0,
        totalCustomers,
        totalProducts,
        statusCounts,
      },
      lowStockVariants,
      recentOrders,
      salesSeries: Array.from(dailyMap.entries()).map(([date, revenueMinor]) => ({
        date,
        revenueMinor,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// 2. Product Management (CRUD + Multi-Image Upload/Reorder/Delete + Safe Archival)
const productSchema = z.object({
  name: z.string().trim().min(2).max(180),
  slug: z.string().trim().min(2).max(180),
  description: z.string().trim().min(10),
  sku: z.string().trim().min(2).max(80),
  categoryId: z.string().min(1),
  subcategoryId: z.string().nullable().optional(),
  regularPriceMinor: z.coerce.number().int().positive(),
  discountPriceMinor: z.coerce.number().int().positive().nullable().optional(),
  currency: z.string().default('INR'),
  material: z.string().optional(),
  craftStyle: z.string().optional(),
  careInstructions: z.string().optional(),
  weightGrams: z.coerce.number().int().positive().nullable().optional(),
  highlights: z.array(z.string()).optional(),
  specifications: z.record(z.string(), z.string()).optional(),
  tags: z.array(z.string()).optional(),
  videoUrl: z.string().url().nullable().optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']).default('DRAFT'),
  madeToOrder: z.boolean().default(false),
  leadTimeDays: z.coerce.number().int().positive().nullable().optional(),
  allowCustomMeasure: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isBestSeller: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isTrending: z.boolean().default(false),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        sku: z.string().min(2),
        size: z.string().optional(),
        colour: z.string().optional(),
        colourHex: z.string().optional(),
        designLabel: z.string().optional(),
        priceOverrideMinor: z.coerce.number().int().positive().nullable().optional(),
        stockQuantity: z.coerce.number().int().min(0).default(0),
        lowStockThreshold: z.coerce.number().int().min(0).default(5),
        active: z.boolean().default(true),
      })
    )
    .optional(),
});

adminRouter.get(
  '/admin/products',
  requirePermission(PERMISSIONS.PRODUCTS_READ),
  async (req, res, next) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;
      const products = await prisma.product.findMany({
        where: {
          ...(status ? { status: status as 'DRAFT' | 'ACTIVE' | 'ARCHIVED' } : {}),
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: 'insensitive' } },
                  { sku: { contains: q, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        orderBy: { updatedAt: 'desc' },
        include: {
          category: { select: { id: true, name: true } },
          subcategory: { select: { id: true, name: true } },
          images: { orderBy: { sortOrder: 'asc' } },
          variants: { orderBy: { sku: 'asc' } },
        },
      });
      res.json({ products });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/admin/products',
  requirePermission(PERMISSIONS.PRODUCTS_WRITE),
  async (req, res, next) => {
    try {
      const data = productSchema.parse(req.body);
      const { variants, ...productData } = data;
      const product = await prisma.product.create({
        data: {
          ...productData,
          highlights: (productData.highlights ?? []) as Prisma.InputJsonValue,
          specifications: (productData.specifications ?? {}) as Prisma.InputJsonValue,
          variants: variants?.length ? { create: variants } : undefined,
        },
        include: { images: true, variants: true },
      });

      await recordAdminAuditLog({
        actorId: req.user!.id,
        action: 'PRODUCT_CREATED',
        entityType: 'Product',
        entityId: product.id,
        details: { sku: product.sku, name: product.name },
        req,
      });

      res.status(201).json({ product });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/admin/products/:id',
  requirePermission(PERMISSIONS.PRODUCTS_WRITE),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const data = productSchema.partial().parse(req.body);
      const { variants, ...productData } = data;

      const product = await prisma.product.update({
        where: { id },
        data: {
          ...productData,
          highlights: productData.highlights
            ? (productData.highlights as Prisma.InputJsonValue)
            : undefined,
          specifications: productData.specifications
            ? (productData.specifications as Prisma.InputJsonValue)
            : undefined,
        },
        include: { images: { orderBy: { sortOrder: 'asc' } }, variants: true },
      });

      if (variants) {
        for (const v of variants) {
          if (v.id) {
            await prisma.productVariant.update({
              where: { id: v.id },
              data: v,
            });
          } else {
            await prisma.productVariant.create({
              data: { ...v, productId: product.id },
            });
          }
        }
      }

      await recordAdminAuditLog({
        actorId: req.user!.id,
        action: 'PRODUCT_UPDATED',
        entityType: 'Product',
        entityId: product.id,
        details: { status: product.status },
        req,
      });

      res.json({ product });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.delete(
  '/admin/products/:id',
  requirePermission(PERMISSIONS.PRODUCTS_WRITE),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const orderRefs = await prisma.orderItem.count({ where: { productId: id } });

      if (orderRefs > 0) {
        const archived = await prisma.product.update({
          where: { id },
          data: { status: 'ARCHIVED' },
        });
        await recordAdminAuditLog({
          actorId: req.user!.id,
          action: 'PRODUCT_ARCHIVED',
          entityType: 'Product',
          entityId: id,
          details: { orderRefs },
          req,
        });
        res.json({ archived: true, product: archived });
        return;
      }

      await prisma.product.delete({ where: { id } });
      await recordAdminAuditLog({
        actorId: req.user!.id,
        action: 'PRODUCT_DELETED',
        entityType: 'Product',
        entityId: id,
        req,
      });
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.post(
  '/admin/products/:id/images',
  requirePermission(PERMISSIONS.PRODUCTS_WRITE),
  imageUpload.array('images', 8),
  async (req, res, next) => {
    try {
      const productId = String(req.params.id);
      const files = (req.files as Express.Multer.File[] | undefined) ?? [];
      if (files.length === 0) {
        throw new AppError(400, 'NO_FILES', 'Please attach at least one image file.');
      }

      const existingCount = await prisma.productImage.count({ where: { productId } });
      const created = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i]!;
        const saved = await saveUploadedProductImage(file);
        const img = await prisma.productImage.create({
          data: {
            productId,
            url: saved.url,
            altText: String(req.body.altText || file.originalname.replace(/\.[^.]+$/, '')),
            viewType:
              (req.body.viewType as 'MAIN' | 'FRONT' | 'BACK' | 'SIDE' | 'DETAIL' | 'MODEL') ||
              'MAIN',
            sortOrder: existingCount + i,
            isPrimary: existingCount === 0 && i === 0,
          },
        });
        created.push(img);
      }

      res.status(201).json({ images: created });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/admin/products/:id/images/reorder',
  requirePermission(PERMISSIONS.PRODUCTS_WRITE),
  async (req, res, next) => {
    try {
      const schema = z.object({ imageIds: z.array(z.string().min(1)).min(1) });
      const { imageIds } = schema.parse(req.body);
      const productId = String(req.params.id);

      await prisma.$transaction(
        imageIds.map((imgId, idx) =>
          prisma.productImage.updateMany({
            where: { id: imgId, productId },
            data: { sortOrder: idx, isPrimary: idx === 0 },
          })
        )
      );

      const images = await prisma.productImage.findMany({
        where: { productId },
        orderBy: { sortOrder: 'asc' },
      });
      res.json({ images });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.delete(
  '/admin/products/:id/images/:imageId',
  requirePermission(PERMISSIONS.PRODUCTS_WRITE),
  async (req, res, next) => {
    try {
      await prisma.productImage.deleteMany({
        where: { id: String(req.params.imageId), productId: String(req.params.id) },
      });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

// 3. Category Management
adminRouter.get('/admin/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/admin/categories',
  requirePermission(PERMISSIONS.CATEGORIES_WRITE),
  async (req, res, next) => {
    try {
      const schema = z.object({
        name: z.string().trim().min(2).max(120),
        slug: z.string().trim().min(2).max(120),
        parentId: z.string().nullable().optional(),
        description: z.string().optional(),
        image: z.string().optional(),
        sortOrder: z.coerce.number().int().default(0),
        active: z.boolean().default(true),
      });
      const data = schema.parse(req.body);
      const category = await prisma.category.create({ data });
      await recordAdminAuditLog({
        actorId: req.user!.id,
        action: 'CATEGORY_CREATED',
        entityType: 'Category',
        entityId: category.id,
        req,
      });
      res.status(201).json({ category });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/admin/categories/:id',
  requirePermission(PERMISSIONS.CATEGORIES_WRITE),
  async (req, res, next) => {
    try {
      const schema = z.object({
        name: z.string().trim().min(2).max(120).optional(),
        description: z.string().nullable().optional(),
        image: z.string().nullable().optional(),
        sortOrder: z.coerce.number().int().optional(),
        active: z.boolean().optional(),
      });
      const data = schema.parse(req.body);
      const category = await prisma.category.update({
        where: { id: String(req.params.id) },
        data,
      });
      res.json({ category });
    } catch (err) {
      next(err);
    }
  }
);

// 4. Inventory Management
adminRouter.get('/admin/inventory', async (_req, res, next) => {
  try {
    const [variants, movements] = await Promise.all([
      prisma.productVariant.findMany({
        orderBy: { stockQuantity: 'asc' },
        include: { product: { select: { id: true, name: true, slug: true, status: true } } },
      }),
      prisma.inventoryMovement.findMany({
        orderBy: { createdAt: 'desc' },
        take: 40,
        include: {
          variant: { select: { sku: true, size: true, colour: true } },
          actor: { select: { name: true, email: true } },
        },
      }),
    ]);
    res.json({ variants, movements });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/admin/inventory/:variantId',
  requirePermission(PERMISSIONS.INVENTORY_WRITE),
  async (req, res, next) => {
    try {
      const schema = z.object({
        quantityDelta: z.coerce
          .number()
          .int()
          .refine((n) => n !== 0, 'Delta cannot be zero'),
        reason: z.string().trim().min(3).max(200),
      });
      const { quantityDelta, reason } = schema.parse(req.body);
      const variantId = String(req.params.variantId);

      const updated = await prisma.$transaction(async (tx) => {
        const current = await tx.productVariant.findUnique({ where: { id: variantId } });
        if (!current) throw new AppError(404, 'VARIANT_NOT_FOUND', 'Variant not found.');
        if (current.stockQuantity + quantityDelta < 0) {
          throw new AppError(400, 'NEGATIVE_STOCK', 'Resulting stock cannot be negative.');
        }
        const v = await tx.productVariant.update({
          where: { id: variantId },
          data: { stockQuantity: { increment: quantityDelta } },
        });
        await tx.inventoryMovement.create({
          data: {
            variantId,
            quantityDelta,
            reason,
            actorId: req.user!.id,
          },
        });
        return v;
      });

      await recordAdminAuditLog({
        actorId: req.user!.id,
        action: 'INVENTORY_ADJUSTED',
        entityType: 'ProductVariant',
        entityId: variantId,
        details: { quantityDelta, reason },
        req,
      });

      res.json({ variant: updated });
    } catch (err) {
      next(err);
    }
  }
);

// 5. Order Management (11 Statuses + Courier Tracking + Automatic Customer Notification)
adminRouter.get(
  '/admin/orders',
  requirePermission(PERMISSIONS.ORDERS_READ),
  async (req, res, next) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;
      const orders = await prisma.order.findMany({
        where: status ? { status: status as never } : undefined,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          items: true,
          shipments: true,
          statusHistory: { orderBy: { createdAt: 'asc' } },
        },
      });
      res.json({ orders });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/admin/orders/:orderId/status',
  requirePermission(PERMISSIONS.ORDERS_UPDATE),
  async (req, res, next) => {
    try {
      const schema = z.object({
        status: z.enum([
          'ORDER_PLACED',
          'PAYMENT_CONFIRMED',
          'ORDER_PROCESSING',
          'PACKED',
          'SHIPPED',
          'OUT_FOR_DELIVERY',
          'DELIVERED',
          'CANCELLED',
          'RETURN_REQUESTED',
          'RETURNED',
          'REFUNDED',
        ]),
        note: z.string().trim().max(300).optional(),
        courierName: z.string().trim().max(100).optional(),
        trackingNumber: z.string().trim().max(100).optional(),
        trackingUrl: z.string().url().optional(),
      });
      const data = schema.parse(req.body);
      const orderId = String(req.params.orderId);

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { user: { select: { id: true, email: true } } },
      });
      if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');

      const updated = await prisma.$transaction(async (tx) => {
        if (data.courierName && data.trackingNumber) {
          await tx.shipment.create({
            data: {
              orderId: order.id,
              courierName: data.courierName,
              trackingNumber: data.trackingNumber,
              trackingUrl: data.trackingUrl ?? null,
              shippedAt: data.status === 'SHIPPED' ? new Date() : null,
              deliveredAt: data.status === 'DELIVERED' ? new Date() : null,
            },
          });
        }

        const nextOrder = await tx.order.update({
          where: { id: order.id },
          data: {
            status: data.status,
            statusHistory: {
              create: {
                status: data.status,
                note: data.note ?? `Order updated to ${data.status.replace(/_/g, ' ')}.`,
                actorId: req.user!.id,
              },
            },
          },
          include: {
            items: true,
            shipments: true,
            statusHistory: { orderBy: { createdAt: 'asc' } },
          },
        });

        if (order.userId) {
          await tx.notification.create({
            data: {
              userId: order.userId,
              title: `Order ${order.orderNumber} — ${data.status.replace(/_/g, ' ')}`,
              message: data.trackingNumber
                ? `Tracking updated (${data.courierName ?? 'Courier'}: ${data.trackingNumber}).`
                : `Your order status is now ${data.status.replace(/_/g, ' ')}.`,
              type: 'ORDER',
              link: `/account/orders/${order.orderNumber}`,
            },
          });
        }

        return nextOrder;
      });

      const recipientEmail = order.user?.email ?? order.guestEmail;
      if (recipientEmail) {
        await sendTransactionalEmail({
          to: recipientEmail,
          subject: `Order ${order.orderNumber} Update: ${data.status.replace(/_/g, ' ')}`,
          text: `Your Heritage Vastra order ${order.orderNumber} is now ${data.status.replace(/_/g, ' ')}.`,
          html: `<p>Your Heritage Vastra order <strong>${order.orderNumber}</strong> is now <strong>${data.status.replace(/_/g, ' ')}</strong>.</p>`,
        });
      }

      await recordAdminAuditLog({
        actorId: req.user!.id,
        action: 'ORDER_STATUS_UPDATED',
        entityType: 'Order',
        entityId: order.id,
        details: { status: data.status, trackingNumber: data.trackingNumber },
        req,
      });

      res.json({ order: updated });
    } catch (err) {
      next(err);
    }
  }
);

// 6. Customer Management
adminRouter.get(
  '/admin/customers',
  requirePermission(PERMISSIONS.CUSTOMERS_READ),
  async (_req, res, next) => {
    try {
      const customers = await prisma.user.findMany({
        where: { role: 'CUSTOMER' },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          status: true,
          createdAt: true,
          _count: { select: { orders: true, reviews: true } },
        },
      });
      res.json({ customers });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/admin/customers/:id/status',
  requirePermission(PERMISSIONS.CUSTOMERS_MODERATE),
  async (req, res, next) => {
    try {
      const schema = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED']) });
      const { status } = schema.parse(req.body);
      const user = await prisma.user.update({
        where: { id: String(req.params.id), role: 'CUSTOMER' },
        data: { status },
        select: { id: true, name: true, email: true, status: true },
      });
      await recordAdminAuditLog({
        actorId: req.user!.id,
        action: `CUSTOMER_${status}`,
        entityType: 'User',
        entityId: user.id,
        req,
      });
      res.json({ customer: user });
    } catch (err) {
      next(err);
    }
  }
);

// 7. Review Moderation
adminRouter.get(
  '/admin/reviews',
  requirePermission(PERMISSIONS.REVIEWS_MODERATE),
  async (_req, res, next) => {
    try {
      const reviews = await prisma.review.findMany({
        orderBy: [{ reportedCount: 'desc' }, { createdAt: 'desc' }],
        include: {
          user: { select: { id: true, name: true, email: true } },
          product: { select: { id: true, name: true, slug: true } },
          images: true,
        },
      });
      res.json({ reviews });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/admin/reviews/:id',
  requirePermission(PERMISSIONS.REVIEWS_MODERATE),
  async (req, res, next) => {
    try {
      const schema = z.object({
        status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'HIDDEN']).optional(),
        adminReply: z.string().trim().max(1000).optional(),
        clearReports: z.boolean().optional(),
      });
      const data = schema.parse(req.body);
      const id = String(req.params.id);

      const updated = await prisma.$transaction(async (tx) => {
        const rev = await tx.review.update({
          where: { id },
          data: {
            status: data.status,
            adminReply: data.adminReply,
            adminRepliedAt: data.adminReply ? new Date() : undefined,
            reportedCount: data.clearReports ? 0 : undefined,
          },
        });
        await recalculateProductRating(tx, rev.productId);
        return rev;
      });

      await recordAdminAuditLog({
        actorId: req.user!.id,
        action: 'REVIEW_MODERATED',
        entityType: 'Review',
        entityId: id,
        details: data,
        req,
      });

      res.json({ review: updated });
    } catch (err) {
      next(err);
    }
  }
);

// 8. Coupons & Banners & Support
adminRouter.get('/admin/coupons', async (_req, res, next) => {
  try {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ coupons });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/admin/coupons',
  requirePermission(PERMISSIONS.COUPONS_WRITE),
  async (req, res, next) => {
    try {
      const schema = z.object({
        code: z.string().trim().min(3).max(40),
        type: z.enum(['PERCENTAGE', 'FIXED']),
        value: z.coerce.number().int().positive(),
        minOrderMinor: z.coerce.number().int().min(0).default(0),
        maxDiscountMinor: z.coerce.number().int().positive().nullable().optional(),
        endsAt: z.string().datetime().nullable().optional(),
        usageLimit: z.coerce.number().int().positive().nullable().optional(),
        active: z.boolean().default(true),
      });
      const data = schema.parse(req.body);
      const coupon = await prisma.coupon.create({
        data: {
          ...data,
          code: data.code.toUpperCase(),
          endsAt: data.endsAt ? new Date(data.endsAt) : null,
        },
      });
      res.status(201).json({ coupon });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/admin/coupons/:id',
  requirePermission(PERMISSIONS.COUPONS_WRITE),
  async (req, res, next) => {
    try {
      const schema = z.object({ active: z.boolean() });
      const { active } = schema.parse(req.body);
      const coupon = await prisma.coupon.update({
        where: { id: String(req.params.id) },
        data: { active },
      });
      res.json({ coupon });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get('/admin/banners', async (_req, res, next) => {
  try {
    const banners = await prisma.homepageBanner.findMany({ orderBy: { sortOrder: 'asc' } });
    res.json({ banners });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/admin/banners',
  requirePermission(PERMISSIONS.BANNERS_WRITE),
  async (req, res, next) => {
    try {
      const schema = z.object({
        key: z.string().min(2),
        title: z.string().min(2),
        subtitle: z.string().optional(),
        ctaLabel: z.string().optional(),
        ctaHref: z.string().optional(),
        imageUrl: z.string().min(1),
        imageAlt: z.string().min(2),
        placement: z.string().default('promo'),
        sortOrder: z.coerce.number().int().default(1),
        active: z.boolean().default(true),
      });
      const data = schema.parse(req.body);
      const banner = await prisma.homepageBanner.upsert({
        where: { key: data.key },
        update: data,
        create: data,
      });
      res.status(201).json({ banner });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get(
  '/admin/support',
  requirePermission(PERMISSIONS.SUPPORT_MANAGE),
  async (_req, res, next) => {
    try {
      const [tickets, returns] = await Promise.all([
        prisma.supportTicket.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.returnRequest.findMany({
          orderBy: { createdAt: 'desc' },
          include: { order: { select: { orderNumber: true, totalMinor: true } } },
        }),
      ]);
      res.json({ tickets, returns });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.patch(
  '/admin/support/:id',
  requirePermission(PERMISSIONS.SUPPORT_MANAGE),
  async (req, res, next) => {
    try {
      const schema = z.object({
        status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']),
        adminNotes: z.string().optional(),
      });
      const data = schema.parse(req.body);
      const ticket = await prisma.supportTicket.update({
        where: { id: String(req.params.id) },
        data,
      });
      res.json({ ticket });
    } catch (err) {
      next(err);
    }
  }
);
