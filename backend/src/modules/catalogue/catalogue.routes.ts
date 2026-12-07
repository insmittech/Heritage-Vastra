import type { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { authenticateOptional } from '../../middleware/auth.js';
import { AppError } from '../../middleware/errorHandler.js';

export const catalogueRouter = Router();

catalogueRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { active: true, parentId: null },
      orderBy: { sortOrder: 'asc' },
      include: {
        children: {
          where: { active: true },
          orderBy: { sortOrder: 'asc' },
        },
        _count: {
          select: { products: { where: { status: 'ACTIVE' } } },
        },
      },
    });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

catalogueRouter.get('/products', async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const styleSlug = typeof req.query.style === 'string' ? req.query.style.trim() : '';
    const size = typeof req.query.size === 'string' ? req.query.size.trim() : '';
    const colour = typeof req.query.colour === 'string' ? req.query.colour.trim() : '';
    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
    const minRating = req.query.minRating ? Number(req.query.minRating) : undefined;
    const inStockOnly = req.query.inStock === 'true';
    const madeToOrder =
      req.query.madeToOrder === 'true'
        ? true
        : req.query.madeToOrder === 'false'
          ? false
          : undefined;
    const featured = req.query.featured === 'true' ? true : undefined;
    const newArrival = req.query.newArrival === 'true' ? true : undefined;
    const bestSeller = req.query.bestSeller === 'true' ? true : undefined;
    const trending = req.query.trending === 'true' ? true : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'featured';
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(48, Math.max(1, Number(req.query.limit) || 16));

    const where: Prisma.ProductWhereInput = {
      status: 'ACTIVE',
    };

    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { craftStyle: { contains: q, mode: 'insensitive' } },
        { sku: { contains: q, mode: 'insensitive' } },
        { tags: { has: q.toLowerCase() } },
        { category: { name: { contains: q, mode: 'insensitive' } } },
        { subcategory: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }

    if (categorySlug) {
      where.OR = [
        ...(where.OR ?? []),
        { category: { slug: categorySlug } },
        { subcategory: { slug: categorySlug } },
      ];
      if (q) {
        // Combine search OR with category filter using AND
        delete where.OR;
        where.AND = [
          {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
              { craftStyle: { contains: q, mode: 'insensitive' } },
              { sku: { contains: q, mode: 'insensitive' } },
            ],
          },
          {
            OR: [{ category: { slug: categorySlug } }, { subcategory: { slug: categorySlug } }],
          },
        ];
      }
    }

    if (styleSlug) {
      where.subcategory = { slug: styleSlug };
    }

    if (madeToOrder !== undefined) where.madeToOrder = madeToOrder;
    if (featured !== undefined) where.isFeatured = featured;
    if (newArrival !== undefined) where.isNewArrival = newArrival;
    if (bestSeller !== undefined) where.isBestSeller = bestSeller;
    if (trending !== undefined) where.isTrending = trending;
    if (minRating !== undefined && !Number.isNaN(minRating)) {
      where.averageRating = { gte: minRating };
    }

    if (minPrice !== undefined && !Number.isNaN(minPrice)) {
      where.regularPriceMinor = {
        ...((where.regularPriceMinor as Prisma.IntFilter) ?? {}),
        gte: Math.round(minPrice),
      };
    }
    if (maxPrice !== undefined && !Number.isNaN(maxPrice)) {
      where.regularPriceMinor = {
        ...((where.regularPriceMinor as Prisma.IntFilter) ?? {}),
        lte: Math.round(maxPrice),
      };
    }

    if (size || colour || inStockOnly) {
      where.variants = {
        some: {
          active: true,
          ...(size ? { size: { equals: size, mode: 'insensitive' } } : {}),
          ...(colour ? { colour: { contains: colour, mode: 'insensitive' } } : {}),
          ...(inStockOnly ? { stockQuantity: { gt: 0 } } : {}),
        },
      };
    }

    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
      sort === 'newest'
        ? [{ createdAt: 'desc' }]
        : sort === 'price_asc'
          ? [{ discountPriceMinor: 'asc' }, { regularPriceMinor: 'asc' }]
          : sort === 'price_desc'
            ? [{ regularPriceMinor: 'desc' }]
            : sort === 'rating'
              ? [{ averageRating: 'desc' }, { reviewCount: 'desc' }]
              : sort === 'best_selling'
                ? [{ salesCount: 'desc' }, { isBestSeller: 'desc' }]
                : [{ isFeatured: 'desc' }, { isBestSeller: 'desc' }, { createdAt: 'desc' }];

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          subcategory: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: 'asc' } },
          variants: {
            where: { active: true },
            orderBy: { sku: 'asc' },
          },
        },
      }),
    ]);

    res.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

catalogueRouter.get('/products/:slug', authenticateOptional, async (req, res, next) => {
  try {
    const product = await prisma.product.findFirst({
      where: { slug: String(req.params.slug), status: 'ACTIVE' },
      include: {
        category: true,
        subcategory: true,
        images: { orderBy: { sortOrder: 'asc' } },
        variants: { where: { active: true }, orderBy: { sku: 'asc' } },
        options: true,
      },
    });

    if (!product) {
      throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    const [reviews, ratingCounts, relatedProducts, complementaryProducts] = await Promise.all([
      prisma.review.findMany({
        where: { productId: product.id, status: 'APPROVED' },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          user: { select: { id: true, name: true } },
          images: true,
          _count: { select: { helpfulVotes: true } },
        },
      }),
      prisma.review.groupBy({
        by: ['rating'],
        where: { productId: product.id, status: 'APPROVED' },
        _count: { rating: true },
      }),
      prisma.product.findMany({
        where: {
          status: 'ACTIVE',
          id: { not: product.id },
          OR: [
            { categoryId: product.categoryId },
            product.craftStyle ? { craftStyle: product.craftStyle } : {},
          ],
        },
        take: 4,
        orderBy: [{ isBestSeller: 'desc' }, { averageRating: 'desc' }],
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: 'asc' }, take: 2 },
          variants: { where: { active: true } },
        },
      }),
      // Frequently Bought Together: pair complementary categories (Chaniya Choli + Jacket + Jewellery)
      prisma.product.findMany({
        where: {
          status: 'ACTIVE',
          categoryId: { not: product.categoryId },
        },
        take: 2,
        distinct: ['categoryId'],
        orderBy: [{ isBestSeller: 'desc' }, { isFeatured: 'desc' }],
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          variants: { where: { active: true } },
        },
      }),
    ]);

    const ratingBreakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const row of ratingCounts) {
      ratingBreakdown[row.rating] = row._count.rating;
    }

    res.json({
      product,
      reviews,
      ratingBreakdown,
      relatedProducts,
      frequentlyBoughtTogether: complementaryProducts,
    });
  } catch (err) {
    next(err);
  }
});

catalogueRouter.get('/storefront/home', async (_req, res, next) => {
  try {
    const [banners, categories, featured, newArrivals, bestSellers, trending, settingsRows] =
      await Promise.all([
        prisma.homepageBanner.findMany({
          where: { active: true },
          orderBy: { sortOrder: 'asc' },
        }),
        prisma.category.findMany({
          where: { active: true, parentId: null },
          orderBy: { sortOrder: 'asc' },
          include: {
            children: { where: { active: true }, orderBy: { sortOrder: 'asc' } },
          },
        }),
        prisma.product.findMany({
          where: { status: 'ACTIVE', isFeatured: true },
          take: 4,
          include: {
            category: { select: { name: true, slug: true } },
            images: { orderBy: { sortOrder: 'asc' }, take: 2 },
            variants: { where: { active: true } },
          },
        }),
        prisma.product.findMany({
          where: { status: 'ACTIVE', isNewArrival: true },
          take: 4,
          orderBy: { createdAt: 'desc' },
          include: {
            category: { select: { name: true, slug: true } },
            images: { orderBy: { sortOrder: 'asc' }, take: 2 },
            variants: { where: { active: true } },
          },
        }),
        prisma.product.findMany({
          where: { status: 'ACTIVE', isBestSeller: true },
          take: 4,
          orderBy: { salesCount: 'desc' },
          include: {
            category: { select: { name: true, slug: true } },
            images: { orderBy: { sortOrder: 'asc' }, take: 2 },
            variants: { where: { active: true } },
          },
        }),
        prisma.product.findMany({
          where: { status: 'ACTIVE', isTrending: true },
          take: 4,
          include: {
            category: { select: { name: true, slug: true } },
            images: { orderBy: { sortOrder: 'asc' }, take: 2 },
            variants: { where: { active: true } },
          },
        }),
        prisma.websiteSetting.findMany(),
      ]);

    const settings = Object.fromEntries(settingsRows.map((s) => [s.key, s.value]));

    res.json({
      banners,
      categories,
      featured,
      newArrivals,
      bestSellers,
      trending,
      settings,
    });
  } catch (err) {
    next(err);
  }
});

catalogueRouter.post('/newsletter', async (req, res, next) => {
  try {
    const schema = z.object({
      email: z.string().trim().email().max(160),
      consent: z.literal(true),
    });
    const data = schema.parse(req.body);

    const subscriber = await prisma.newsletterSubscriber.upsert({
      where: { email: data.email.toLowerCase() },
      update: { active: true, consentedAt: new Date() },
      create: { email: data.email.toLowerCase(), active: true },
    });

    res.status(201).json({ subscriber });
  } catch (err) {
    next(err);
  }
});

catalogueRouter.post('/support', authenticateOptional, async (req, res, next) => {
  try {
    const schema = z.object({
      email: z.string().trim().email(),
      subject: z.string().trim().min(3).max(160),
      message: z.string().trim().min(10).max(2000),
      orderRef: z.string().trim().max(60).optional(),
    });
    const data = schema.parse(req.body);

    const ticket = await prisma.supportTicket.create({
      data: {
        userId: req.user?.id ?? null,
        email: data.email.toLowerCase(),
        subject: data.subject,
        message: data.message,
        orderRef: data.orderRef ?? null,
      },
    });
    res.status(201).json({ ticket });
  } catch (err) {
    next(err);
  }
});
