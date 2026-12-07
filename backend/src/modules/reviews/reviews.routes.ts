import type { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { saveUploadedProductImage } from '../../lib/cloudinary.js';
import { prisma } from '../../lib/prisma.js';
import { authenticateOptional, requireAuth } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';
import { imageUpload } from '../../middleware/upload.js';

export const reviewsRouter = Router();

export async function recalculateProductRating(
  tx: Prisma.TransactionClient,
  productId: string
): Promise<void> {
  const agg = await tx.review.aggregate({
    where: { productId, status: 'APPROVED' },
    _avg: { rating: true },
    _count: { rating: true },
  });

  await tx.product.update({
    where: { id: productId },
    data: {
      averageRating: Number((agg._avg.rating ?? 0).toFixed(2)),
      reviewCount: agg._count.rating,
    },
  });
}

reviewsRouter.get('/products/:productId/reviews', authenticateOptional, async (req, res, next) => {
  try {
    const productId = String(req.params.productId);
    const sort = req.query.sort === 'helpful' ? 'helpful' : 'latest';
    const ratingFilter = req.query.rating ? Number(req.query.rating) : undefined;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 10));

    const where: Prisma.ReviewWhereInput = {
      productId,
      status: 'APPROVED',
      ...(ratingFilter && ratingFilter >= 1 && ratingFilter <= 5 ? { rating: ratingFilter } : {}),
    };

    const [total, reviews, breakdownRows] = await Promise.all([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy:
          sort === 'helpful'
            ? [{ helpfulVotes: { _count: 'desc' } }, { createdAt: 'desc' }]
            : [{ createdAt: 'desc' }],
        include: {
          user: { select: { id: true, name: true } },
          images: true,
          _count: { select: { helpfulVotes: true } },
        },
      }),
      prisma.review.groupBy({
        by: ['rating'],
        where: { productId, status: 'APPROVED' },
        _count: { rating: true },
      }),
    ]);

    const ratingBreakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const row of breakdownRows) {
      ratingBreakdown[row.rating] = row._count.rating;
    }

    res.json({
      reviews,
      ratingBreakdown,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.post(
  '/products/:productId/reviews',
  requireAuth,
  imageUpload.array('images', 4),
  async (req, res, next) => {
    try {
      const schema = z.object({
        rating: z.coerce.number().int().min(1).max(5),
        title: z.string().trim().min(3).max(120),
        body: z.string().trim().min(10).max(2000),
        orderItemId: z.string().optional(),
      });
      const data = schema.parse(req.body);
      const productId = String(req.params.productId);
      const userId = req.user!.id;

      // Verify customer has a completed/DELIVERED purchase for this product
      const deliveredItem = await prisma.orderItem.findFirst({
        where: {
          ...(data.orderItemId ? { id: data.orderItemId } : {}),
          productId,
          order: {
            userId,
            status: 'DELIVERED',
          },
        },
        include: { reviews: true },
      });

      if (!deliveredItem) {
        throw new AppError(
          403,
          'VERIFIED_PURCHASE_REQUIRED',
          'Only customers with a delivered purchase of this item can submit a verified review.'
        );
      }

      const existingReview = deliveredItem.reviews[0];
      if (existingReview && !existingReview.allowCustomerEdit) {
        throw new AppError(
          409,
          'DUPLICATE_REVIEW',
          'You have already reviewed this purchased item.'
        );
      }

      const uploadedImages: Array<{ url: string; altText: string }> = [];
      const files = (req.files as Express.Multer.File[] | undefined) ?? [];
      for (const file of files) {
        const saved = await saveUploadedProductImage(file);
        uploadedImages.push({
          url: saved.url,
          altText: `Customer review photograph for ${deliveredItem.productNameSnapshot}`,
        });
      }

      const review = await prisma.$transaction(async (tx) => {
        const createdOrUpdated = existingReview
          ? await tx.review.update({
              where: { id: existingReview.id },
              data: {
                rating: data.rating,
                title: data.title,
                body: data.body,
                allowCustomerEdit: false,
                images: uploadedImages.length ? { create: uploadedImages } : undefined,
              },
              include: { user: { select: { id: true, name: true } }, images: true },
            })
          : await tx.review.create({
              data: {
                productId,
                userId,
                orderItemId: deliveredItem.id,
                rating: data.rating,
                title: data.title,
                body: data.body,
                verifiedPurchase: true,
                status: 'APPROVED',
                images: uploadedImages.length ? { create: uploadedImages } : undefined,
              },
              include: { user: { select: { id: true, name: true } }, images: true },
            });

        await recalculateProductRating(tx, productId);
        return createdOrUpdated;
      });

      res.status(201).json({ review });
    } catch (err) {
      next(err);
    }
  }
);

reviewsRouter.post('/reviews/:reviewId/helpful', requireAuth, async (req, res, next) => {
  try {
    const reviewId = String(req.params.reviewId);
    const userId = req.user!.id;

    const existing = await prisma.reviewHelpfulVote.findUnique({
      where: { reviewId_userId: { reviewId, userId } },
    });

    if (existing) {
      await prisma.reviewHelpfulVote.delete({ where: { id: existing.id } });
    } else {
      await prisma.reviewHelpfulVote.create({ data: { reviewId, userId } });
    }

    const helpfulCount = await prisma.reviewHelpfulVote.count({ where: { reviewId } });
    res.json({ helpfulCount, voted: !existing });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.post('/reviews/:reviewId/report', requireAuth, async (req, res, next) => {
  try {
    const schema = z.object({ reason: z.string().trim().min(3).max(300) });
    const { reason } = schema.parse(req.body);
    const reviewId = String(req.params.reviewId);

    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found.');

    const prevReasons = Array.isArray(review.reportReasons) ? review.reportReasons : [];
    const updated = await prisma.review.update({
      where: { id: reviewId },
      data: {
        reportedCount: { increment: 1 },
        reportReasons: [
          ...prevReasons,
          { userId: req.user!.id, reason, reportedAt: new Date().toISOString() },
        ] as Prisma.InputJsonValue,
      },
    });

    res.json({ ok: true, reportedCount: updated.reportedCount });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.get('/me/reviews', requireAuth, async (req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, name: true, slug: true } },
        images: true,
      },
    });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
});
