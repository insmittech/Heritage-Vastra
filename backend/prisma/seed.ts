import { ImageViewType, PrismaClient, ProductStatus } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Development Sample Catalogue Seed for Heritage Vastra.
 * All prices and stock counts here are SAMPLE DEVELOPMENT DATA pending business confirmation.
 * Connects products to the generated WebP assets stored in frontend/public/images/.
 */
async function main() {
  console.log('Seeding Heritage Vastra database (categories, sample products, banners, settings)...');

  // 1. Roles & Permissions
  const permissionCodes = [
    ['products:read', 'View products and variants'],
    ['products:write', 'Create, edit, publish, and archive products'],
    ['categories:write', 'Manage categories and subcategories'],
    ['inventory:write', 'Adjust stock and inspect inventory history'],
    ['orders:read', 'View all orders and shipments'],
    ['orders:update', 'Update order statuses and tracking numbers'],
    ['customers:read', 'View customer directory and order history'],
    ['customers:moderate', 'Suspend or reactivate customer accounts'],
    ['reviews:moderate', 'Approve, hide, or reply to reviews'],
    ['coupons:write', 'Manage promotional coupon codes'],
    ['banners:write', 'Manage homepage banners'],
    ['support:manage', 'Manage customer support tickets and returns'],
    ['settings:read', 'Read storefront settings'],
    ['settings:write', 'Modify storefront, shipping, and payment settings'],
    ['admins:manage', 'Create, suspend, and configure admin accounts'],
    ['reports:read', 'View and export revenue and sales reports'],
    ['audit_logs:read', 'Inspect administrative audit trails'],
    ['refunds:manage', 'Process order refunds'],
  ] as const;

  for (const [code, description] of permissionCodes) {
    await prisma.permission.upsert({
      where: { code },
      update: { description },
      create: { code, description },
    });
  }

  for (const roleName of ['CUSTOMER', 'ADMIN', 'SUPER_ADMIN'] as const) {
    await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName, description: `${roleName} role` },
    });
  }

  // 2. Primary Categories
  const chaniyaCat = await prisma.category.upsert({
    where: { slug: 'chaniya-choli' },
    update: {
      name: 'Chaniya Choli',
      description: 'Sixteen distinctive Chaniya Choli styles rooted in Gujarati and Indian craft.',
      image: '/images/chaniya-choli/08-umbrella-cut.webp',
      sortOrder: 1,
      active: true,
    },
    create: {
      name: 'Chaniya Choli',
      slug: 'chaniya-choli',
      description: 'Sixteen distinctive Chaniya Choli styles rooted in Gujarati and Indian craft.',
      image: '/images/chaniya-choli/08-umbrella-cut.webp',
      sortOrder: 1,
      active: true,
    },
  });

  const jacketsCat = await prisma.category.upsert({
    where: { slug: 'traditional-jackets' },
    update: {
      name: 'Traditional Jackets',
      description: 'Embroidered, Kutchi mirror-work, Bandhani, Nehru, and Indo-Western ethnic jackets.',
      image: '/images/jackets/01-embroidered-traditional.webp',
      sortOrder: 2,
      active: true,
    },
    create: {
      name: 'Traditional Jackets',
      slug: 'traditional-jackets',
      description: 'Embroidered, Kutchi mirror-work, Bandhani, Nehru, and Indo-Western ethnic jackets.',
      image: '/images/jackets/01-embroidered-traditional.webp',
      sortOrder: 2,
      active: true,
    },
  });

  const jewelleryCat = await prisma.category.upsert({
    where: { slug: 'traditional-jewellery' },
    update: {
      name: 'Traditional Jewellery',
      description: 'Kundan necklaces, oxidised silver, chandbali earrings, maang tikka, and bangles.',
      image: '/images/jewellery/01-kundan-necklace.webp',
      sortOrder: 3,
      active: true,
    },
    create: {
      name: 'Traditional Jewellery',
      slug: 'traditional-jewellery',
      description: 'Kundan necklaces, oxidised silver, chandbali earrings, maang tikka, and bangles.',
      image: '/images/jewellery/01-kundan-necklace.webp',
      sortOrder: 3,
      active: true,
    },
  });

  // 3. 16 Chaniya Choli Subcategories + Sample Products
  const chaniyaStyles = [
    {
      slug: 'kutchi-mirror-work-chaniya-choli',
      name: 'Kutchi Mirror Work Chaniya Choli',
      craft: 'Kutchi Mirror Work',
      price: 1850000,
      discount: 1590000,
      img: '/images/details/patchwork-mirror-detail.webp',
      altImg: '/images/details/chaniya-hero-skirt-detail.webp',
      color: 'Crimson & Charcoal',
      hex: '#641E2B',
      featured: true,
      bestSeller: true,
      newArrival: false,
      trending: true,
    },
    {
      slug: 'bandhani-chaniya-choli',
      name: 'Bandhani Chaniya Choli',
      craft: 'Bandhani',
      price: 1650000,
      discount: 1420000,
      img: '/images/chaniya-choli/08-umbrella-cut.webp',
      altImg: '/images/details/chaniya-hero-skirt-detail.webp',
      color: 'Deep Maroon',
      hex: '#5D1A26',
      featured: true,
      bestSeller: true,
      newArrival: false,
      trending: true,
    },
    {
      slug: 'patchwork-chaniya-choli',
      name: 'Patchwork Chaniya Choli',
      craft: 'Patchwork',
      price: 1550000,
      discount: 1340000,
      img: '/images/chaniya-choli/03-patchwork.webp',
      altImg: '/images/details/patchwork-mirror-detail.webp',
      color: 'Festive Multi-Panel',
      hex: '#9A2E2E',
      featured: true,
      bestSeller: false,
      newArrival: true,
      trending: true,
    },
    {
      slug: 'leheriya-chaniya-choli',
      name: 'Leheriya Chaniya Choli',
      craft: 'Leheriya',
      price: 1380000,
      discount: null,
      img: '/images/chaniya-choli/13-frill-work.webp',
      altImg: '/images/details/gota-patti-hem-detail.webp',
      color: 'Saffron Coral',
      hex: '#C45B4B',
      featured: false,
      bestSeller: false,
      newArrival: true,
      trending: false,
    },
    {
      slug: 'gamthi-work-chaniya-choli',
      name: 'Gamthi Work Chaniya Choli',
      craft: 'Gamthi Work',
      price: 1490000,
      discount: 1290000,
      img: '/images/details/kutchi-zari-flatlay-detail.webp',
      altImg: '/images/details/patchwork-mirror-detail.webp',
      color: 'Ivory & Vermilion',
      hex: '#A8322D',
      featured: false,
      bestSeller: false,
      newArrival: false,
      trending: false,
    },
    {
      slug: 'ajrakh-print-chaniya-choli',
      name: 'Ajrakh Print Chaniya Choli',
      craft: 'Ajrakh',
      price: 1450000,
      discount: null,
      img: '/images/details/kutchi-zari-flatlay-detail.webp',
      altImg: '/images/details/chaniya-hero-skirt-detail.webp',
      color: 'Madder & Indigo',
      hex: '#263B47',
      featured: true,
      bestSeller: false,
      newArrival: true,
      trending: true,
    },
    {
      slug: 'ruffle-chaniya-choli',
      name: 'Ruffle Chaniya Choli',
      craft: 'Contemporary Drape',
      price: 1620000,
      discount: 1450000,
      img: '/images/chaniya-choli/13-frill-work.webp',
      altImg: '/images/chaniya-choli/14-floral-print.webp',
      color: 'Coral Rose',
      hex: '#C96D63',
      featured: false,
      bestSeller: false,
      newArrival: true,
      trending: false,
    },
    {
      slug: 'umbrella-cut-chaniya-choli',
      name: 'Umbrella Cut Chaniya Choli',
      craft: 'Zari Border',
      price: 1950000,
      discount: 1720000,
      img: '/images/chaniya-choli/08-umbrella-cut.webp',
      altImg: '/images/details/chaniya-hero-skirt-detail.webp',
      color: 'Wine Maroon',
      hex: '#641E2B',
      featured: true,
      bestSeller: true,
      newArrival: false,
      trending: true,
    },
    {
      slug: 'double-layer-chaniya-choli',
      name: 'Double Layer Chaniya Choli',
      craft: 'Layered Organza',
      price: 1780000,
      discount: null,
      img: '/images/chaniya-choli/15-gota-patti-alt.webp',
      altImg: '/images/details/gota-patti-hem-detail.webp',
      color: 'Saffron & Gold',
      hex: '#B85A34',
      featured: false,
      bestSeller: false,
      newArrival: true,
      trending: false,
    },
    {
      slug: 'peplum-style-chaniya-choli',
      name: 'Peplum Style Chaniya Choli',
      craft: 'Contemporary Drape',
      price: 1690000,
      discount: 1520000,
      img: '/images/chaniya-choli/14-floral-print.webp',
      altImg: '/images/details/gota-patti-hem-detail.webp',
      color: 'Warm Ivory',
      hex: '#E6D8C3',
      featured: false,
      bestSeller: true,
      newArrival: true,
      trending: false,
    },
    {
      slug: 'cape-style-chaniya-choli',
      name: 'Cape Style Chaniya Choli',
      craft: 'Embroidered Cape',
      price: 1890000,
      discount: null,
      img: '/images/chaniya-choli/15-gota-patti.webp',
      altImg: '/images/chaniya-choli/15-gota-patti-alt.webp',
      color: 'Vermilion Gold',
      hex: '#9E2B25',
      featured: false,
      bestSeller: false,
      newArrival: true,
      trending: false,
    },
    {
      slug: 'indo-western-chaniya-choli',
      name: 'Indo-Western Chaniya Choli',
      craft: 'Contemporary Silhouette',
      price: 1740000,
      discount: 1580000,
      img: '/images/chaniya-choli/14-floral-print.webp',
      altImg: '/images/chaniya-choli/08-umbrella-cut.webp',
      color: 'Blush Ivory',
      hex: '#D8B7A6',
      featured: false,
      bestSeller: false,
      newArrival: true,
      trending: false,
    },
    {
      slug: 'frill-work-chaniya-choli',
      name: 'Frill Work Chaniya Choli',
      craft: 'Tiered Frill',
      price: 1520000,
      discount: 1360000,
      img: '/images/chaniya-choli/13-frill-work.webp',
      altImg: '/images/details/gota-patti-hem-detail.webp',
      color: 'Coral Peach',
      hex: '#D47B6A',
      featured: false,
      bestSeller: false,
      newArrival: true,
      trending: false,
    },
    {
      slug: 'floral-print-chaniya-choli',
      name: 'Floral Print Chaniya Choli',
      craft: 'Botanical Organza',
      price: 1420000,
      discount: 1260000,
      img: '/images/chaniya-choli/14-floral-print.webp',
      altImg: '/images/chaniya-choli/13-frill-work.webp',
      color: 'Botanical Ivory',
      hex: '#EDE3D2',
      featured: true,
      bestSeller: true,
      newArrival: true,
      trending: false,
    },
    {
      slug: 'gota-patti-chaniya-choli',
      name: 'Gota Patti Chaniya Choli',
      craft: 'Gota Patti',
      price: 2150000,
      discount: 1890000,
      img: '/images/chaniya-choli/15-gota-patti.webp',
      altImg: '/images/chaniya-choli/15-gota-patti-alt.webp',
      color: 'Saffron Red & Gold',
      hex: '#9B2922',
      featured: true,
      bestSeller: true,
      newArrival: false,
      trending: true,
    },
    {
      slug: 'zari-work-chaniya-choli',
      name: 'Zari Work Chaniya Choli',
      craft: 'Zari Work',
      price: 2350000,
      discount: 2090000,
      img: '/images/details/chaniya-hero-skirt-detail.webp',
      altImg: '/images/chaniya-choli/08-umbrella-cut.webp',
      color: 'Heritage Maroon & Zari',
      hex: '#43131D',
      featured: true,
      bestSeller: true,
      newArrival: false,
      trending: true,
    },
  ];

  for (let i = 0; i < chaniyaStyles.length; i++) {
    const s = chaniyaStyles[i]!;
    const subCat = await prisma.category.upsert({
      where: { slug: s.slug },
      update: {
        name: s.name,
        parentId: chaniyaCat.id,
        image: s.img,
        sortOrder: i + 1,
        active: true,
      },
      create: {
        name: s.name,
        slug: s.slug,
        parentId: chaniyaCat.id,
        description: `Sample development category for ${s.name}.`,
        image: s.img,
        sortOrder: i + 1,
        active: true,
      },
    });

    const sku = `HV-CC-${String(i + 1).padStart(3, '0')}`;
    const existing = await prisma.product.findUnique({ where: { slug: s.slug } });
    if (!existing) {
      await prisma.product.create({
        data: {
          name: s.name,
          slug: s.slug,
          sku,
          description: `[Sample Development Catalogue Item] ${s.name} crafted for festive and ceremonial occasions, featuring ${s.craft.toLowerCase()} detailing, a flared lehenga silhouette, matched blouse piece, and bordered dupatta.`,
          highlights: [
            `Signature ${s.craft} craft detailing`,
            'Includes matching stitched/semi-stitched choli & bordered dupatta',
            'Supports standard sizing and custom Chaniya Choli measurements',
            'Sample development entry — pricing & lead times pending business sign-off',
          ],
          specifications: {
            Craft: s.craft,
            Collection: 'Chaniya Choli',
            Fit: 'Flared festive silhouette',
            'Sample Status': 'Development seed item',
          },
          material: 'Silk-blend festive weave (sample specification)',
          craftStyle: s.craft,
          careInstructions: 'Dry clean only. Store wrapped in breathable muslin.',
          weightGrams: 1850,
          tags: ['chaniya-choli', s.craft.toLowerCase().replace(/\s+/g, '-'), 'festive', 'sample'],
          categoryId: chaniyaCat.id,
          subcategoryId: subCat.id,
          status: ProductStatus.ACTIVE,
          regularPriceMinor: s.price,
          discountPriceMinor: s.discount,
          currency: 'INR',
          madeToOrder: i % 3 === 0,
          leadTimeDays: i % 3 === 0 ? 14 : null,
          allowCustomMeasure: true,
          isNewArrival: s.newArrival,
          isBestSeller: s.bestSeller,
          isFeatured: s.featured,
          isTrending: s.trending,
          images: {
            create: [
              {
                url: s.img,
                altText: `${s.name} main studio photograph`,
                viewType: ImageViewType.MAIN,
                sortOrder: 0,
                isPrimary: true,
              },
              {
                url: s.altImg,
                altText: `${s.name} embroidery and hem close-up detail`,
                viewType: ImageViewType.DETAIL,
                sortOrder: 1,
                isPrimary: false,
              },
              {
                url: '/images/details/gota-patti-hem-detail.webp',
                altText: `${s.name} border finishing texture`,
                viewType: ImageViewType.SIDE,
                sortOrder: 2,
                isPrimary: false,
              },
            ],
          },
          variants: {
            create: [
              {
                sku: `${sku}-S`,
                size: 'S',
                colour: s.color,
                colourHex: s.hex,
                designLabel: s.craft,
                stockQuantity: 10,
                lowStockThreshold: 3,
              },
              {
                sku: `${sku}-M`,
                size: 'M',
                colour: s.color,
                colourHex: s.hex,
                designLabel: s.craft,
                stockQuantity: 14,
                lowStockThreshold: 3,
              },
              {
                sku: `${sku}-L`,
                size: 'L',
                colour: s.color,
                colourHex: s.hex,
                designLabel: s.craft,
                stockQuantity: 8,
                lowStockThreshold: 3,
              },
              {
                sku: `${sku}-XL`,
                size: 'XL',
                colour: s.color,
                colourHex: s.hex,
                designLabel: s.craft,
                stockQuantity: 4,
                lowStockThreshold: 5,
              },
            ],
          },
        },
      });
    }
  }

  // 4. Traditional Jackets (5 sample products)
  const jacketItems = [
    {
      slug: 'embroidered-traditional-jacket',
      name: 'Embroidered Silk Traditional Jacket',
      craft: 'Zari Threadwork',
      price: 780000,
      discount: 680000,
      img: '/images/jackets/01-embroidered-traditional.webp',
      detail: '/images/details/jacket-embroidery-detail.webp',
      color: 'Deep Maroon',
      hex: '#641E2B',
      bestSeller: true,
    },
    {
      slug: 'kutchi-mirror-work-jacket',
      name: 'Kutchi Mirror-Work Festive Jacket',
      craft: 'Kutchi Mirror Work',
      price: 640000,
      discount: 560000,
      img: '/images/jackets/02-kutchi-mirror.webp',
      detail: '/images/details/kutchi-jacket-detail.webp',
      color: 'Charcoal & Crimson',
      hex: '#25211F',
      bestSeller: true,
    },
    {
      slug: 'bandhani-silk-jacket',
      name: 'Bandhani Silk Layering Jacket',
      craft: 'Bandhani',
      price: 690000,
      discount: null,
      img: '/images/jackets/01-embroidered-traditional.webp',
      detail: '/images/details/jacket-embroidery-detail.webp',
      color: 'Wine Red',
      hex: '#7A2535',
      bestSeller: false,
    },
    {
      slug: 'nehru-jacquard-jacket',
      name: 'Tailored Jacquard Nehru Jacket',
      craft: 'Woven Jacquard',
      price: 720000,
      discount: 630000,
      img: '/images/jackets/01-embroidered-traditional.webp',
      detail: '/images/details/jacket-embroidery-detail.webp',
      color: 'Royal Maroon',
      hex: '#43131D',
      bestSeller: false,
    },
    {
      slug: 'indo-western-ethnic-jacket',
      name: 'Indo-Western Embroidered Over-Jacket',
      craft: 'Contemporary Ethnic',
      price: 820000,
      discount: null,
      img: '/images/jackets/02-kutchi-mirror.webp',
      detail: '/images/details/kutchi-jacket-detail.webp',
      color: 'Obsidian & Gold',
      hex: '#2E2623',
      bestSeller: false,
    },
  ];

  for (let i = 0; i < jacketItems.length; i++) {
    const j = jacketItems[i]!;
    const sku = `HV-JK-${String(i + 1).padStart(3, '0')}`;
    const existing = await prisma.product.findUnique({ where: { slug: j.slug } });
    if (!existing) {
      await prisma.product.create({
        data: {
          name: j.name,
          slug: j.slug,
          sku,
          description: `[Sample Development Catalogue Item] ${j.name} designed as a tailored ethnic layering piece featuring ${j.craft.toLowerCase()}.`,
          highlights: [
            `${j.craft} surface ornamentation`,
            'Structured stand collar & clean interior lining',
            'Pairs effortlessly with Chaniya Choli or kurta ensembles',
          ],
          specifications: {
            Craft: j.craft,
            Collection: 'Traditional Jackets',
            Closure: 'Hand-finished button placket',
          },
          material: 'Raw silk & jacquard weave (sample specification)',
          craftStyle: j.craft,
          careInstructions: 'Dry clean only.',
          weightGrams: 620,
          tags: ['traditional-jackets', j.craft.toLowerCase().replace(/\s+/g, '-'), 'sample'],
          categoryId: jacketsCat.id,
          status: ProductStatus.ACTIVE,
          regularPriceMinor: j.price,
          discountPriceMinor: j.discount,
          currency: 'INR',
          isNewArrival: i % 2 === 0,
          isBestSeller: j.bestSeller,
          isFeatured: i < 2,
          isTrending: i === 0,
          images: {
            create: [
              {
                url: j.img,
                altText: `${j.name} studio fashion photograph`,
                viewType: ImageViewType.MAIN,
                sortOrder: 0,
                isPrimary: true,
              },
              {
                url: j.detail,
                altText: `${j.name} fabric and stitch close-up`,
                viewType: ImageViewType.DETAIL,
                sortOrder: 1,
                isPrimary: false,
              },
            ],
          },
          variants: {
            create: ['S', 'M', 'L', 'XL'].map((size, idx) => ({
              sku: `${sku}-${size}`,
              size,
              colour: j.color,
              colourHex: j.hex,
              stockQuantity: 9 - idx,
              lowStockThreshold: 3,
            })),
          },
        },
      });
    }
  }

  // 5. Traditional Jewellery (6 sample products)
  const jewelItems = [
    {
      slug: 'bridal-kundan-polki-necklace',
      name: 'Bridal Kundan & Polki Choker Necklace',
      craft: 'Kundan Polki',
      price: 540000,
      discount: 465000,
      img: '/images/jewellery/01-kundan-necklace.webp',
      color: 'Antique Gold & Pearl',
      hex: '#B89554',
      bestSeller: true,
    },
    {
      slug: 'kundan-crescent-maang-tikka',
      name: 'Kundan & Pearl Crescent Maang Tikka',
      craft: 'Kundan Craft',
      price: 220000,
      discount: 185000,
      img: '/images/jewellery/04-maang-tikka.webp',
      color: 'Gold & Pearl',
      hex: '#C4A25D',
      bestSeller: false,
    },
    {
      slug: 'meenakari-kundan-bangles-set',
      name: 'Meenakari Kundan Kada Bangles Set',
      craft: 'Meenakari & Kundan',
      price: 340000,
      discount: 295000,
      img: '/images/jewellery/05-bangles-bracelets.webp',
      color: 'Burnished Gold',
      hex: '#B08944',
      bestSeller: true,
    },
    {
      slug: 'oxidised-silver-heritage-necklace',
      name: 'Oxidised Silver Heritage Hasli Set',
      craft: 'Oxidised Silver',
      price: 280000,
      discount: null,
      img: '/images/jewellery/01-kundan-necklace.webp',
      color: 'Antique Finish',
      hex: '#8C8881',
      bestSeller: false,
    },
    {
      slug: 'chandbali-jhumka-earrings',
      name: 'Royal Chandbali Jhumka Earrings',
      craft: 'Kundan & Pearl',
      price: 245000,
      discount: 210000,
      img: '/images/jewellery/04-maang-tikka.webp',
      color: 'Gold & Ruby',
      hex: '#9E3A33',
      bestSeller: true,
    },
    {
      slug: 'maharani-necklace-earring-suite',
      name: 'Maharani Bridal Necklace & Earring Set',
      craft: 'Heirloom Polki',
      price: 680000,
      discount: 590000,
      img: '/images/jewellery/05-bangles-bracelets.webp',
      color: 'Antique Gold',
      hex: '#B89554',
      bestSeller: true,
    },
  ];

  for (let i = 0; i < jewelItems.length; i++) {
    const jw = jewelItems[i]!;
    const sku = `HV-JW-${String(i + 1).padStart(3, '0')}`;
    const existing = await prisma.product.findUnique({ where: { slug: jw.slug } });
    if (!existing) {
      await prisma.product.create({
        data: {
          name: jw.name,
          slug: jw.slug,
          sku,
          description: `[Sample Development Catalogue Item] ${jw.name} finished in warm antique-gold tones and hand-set stones to pair with Heritage Vastra festive ensembles.`,
          highlights: [
            `Artisanal ${jw.craft} setting`,
            'Adjustable dori / clasp sizing for comfortable wear',
            'Packaged in protective velvet presentation box',
          ],
          specifications: {
            Craft: jw.craft,
            Collection: 'Traditional Jewellery',
            Finish: jw.color,
          },
          material: 'Gold-plated alloy with faux kundan & pearl drops (sample spec)',
          craftStyle: jw.craft,
          careInstructions: 'Keep away from perfume, water, and direct humidity.',
          weightGrams: 180,
          tags: ['traditional-jewellery', jw.craft.toLowerCase().replace(/\s+/g, '-'), 'sample'],
          categoryId: jewelleryCat.id,
          status: ProductStatus.ACTIVE,
          regularPriceMinor: jw.price,
          discountPriceMinor: jw.discount,
          currency: 'INR',
          isNewArrival: i % 2 === 1,
          isBestSeller: jw.bestSeller,
          isFeatured: i < 3,
          isTrending: i === 0,
          images: {
            create: [
              {
                url: jw.img,
                altText: `${jw.name} macro studio photograph`,
                viewType: ImageViewType.MAIN,
                sortOrder: 0,
                isPrimary: true,
              },
              {
                url: '/images/banners/banner-craft-edit.webp',
                altText: `${jw.name} editorial styling flat-lay`,
                viewType: ImageViewType.DETAIL,
                sortOrder: 1,
                isPrimary: false,
              },
            ],
          },
          variants: {
            create: [
              {
                sku: `${sku}-OS`,
                size: 'Free Size',
                colour: jw.color,
                colourHex: jw.hex,
                stockQuantity: 15,
                lowStockThreshold: 4,
              },
            ],
          },
        },
      });
    }
  }

  // 6. Homepage Banners
  await prisma.homepageBanner.upsert({
    where: { key: 'hero-primary' },
    update: {
      title: 'Tradition Woven Into Elegance.',
      subtitle:
        'Explore sixteen Chaniya Choli silhouettes, tailored Traditional Jackets, and heirloom-inspired Jewellery.',
      ctaLabel: 'Explore Collections',
      ctaHref: '/shop',
      imageUrl: '/images/banners/hero-main.webp',
      imageAlt:
        'Indian model wearing a deep maroon and antique gold Gujarati Chaniya Choli in a sandstone heritage courtyard',
      placement: 'hero',
      sortOrder: 1,
      active: true,
    },
    create: {
      key: 'hero-primary',
      title: 'Tradition Woven Into Elegance.',
      subtitle:
        'Explore sixteen Chaniya Choli silhouettes, tailored Traditional Jackets, and heirloom-inspired Jewellery.',
      ctaLabel: 'Explore Collections',
      ctaHref: '/shop',
      imageUrl: '/images/banners/hero-main.webp',
      imageAlt:
        'Indian model wearing a deep maroon and antique gold Gujarati Chaniya Choli in a sandstone heritage courtyard',
      placement: 'hero',
      sortOrder: 1,
      active: true,
    },
  });

  await prisma.homepageBanner.upsert({
    where: { key: 'promo-craft-edit' },
    update: {
      title: 'The Festive Craft Edit',
      subtitle: 'Pair intricate Kutchi embroidery with Kundan accents and tailored over-jackets.',
      ctaLabel: 'Shop Festive Pairings',
      ctaHref: '/shop?category=chaniya-choli',
      imageUrl: '/images/banners/banner-craft-edit.webp',
      imageAlt: 'Folded Kutchi embroidered fabrics, zari borders, and kundan jewellery on travertine',
      placement: 'promo',
      sortOrder: 2,
      active: true,
    },
    create: {
      key: 'promo-craft-edit',
      title: 'The Festive Craft Edit',
      subtitle: 'Pair intricate Kutchi embroidery with Kundan accents and tailored over-jackets.',
      ctaLabel: 'Shop Festive Pairings',
      ctaHref: '/shop?category=chaniya-choli',
      imageUrl: '/images/banners/banner-craft-edit.webp',
      imageAlt: 'Folded Kutchi embroidered fabrics, zari borders, and kundan jewellery on travertine',
      placement: 'promo',
      sortOrder: 2,
      active: true,
    },
  });

  // 7. Sample Coupon
  await prisma.coupon.upsert({
    where: { code: 'HERITAGE10' },
    update: { active: true },
    create: {
      code: 'HERITAGE10',
      type: 'PERCENTAGE',
      value: 10,
      minOrderMinor: 500000,
      maxDiscountMinor: 250000,
      usageLimit: 500,
      active: true,
    },
  });

  // 8. Website, Shipping & Payment Settings
  const defaultSettings: Array<[string, unknown]> = [
    [
      'storefront',
      {
        brandName: 'HERITAGE VASTRA',
        tagline: 'Tradition Woven Into Elegance.',
        announcementText:
          'Heritage Vastra · 16 Chaniya Choli Styles, Traditional Jackets & Jewellery · Sample Development Storefront',
        primaryCurrency: 'INR',
        supportedCurrencies: ['INR', 'GBP'],
        guestCheckoutEnabled: true,
      },
    ],
    [
      'shipping',
      {
        standardRateMinor: 0,
        expressRateMinor: 49900,
        freeShippingThresholdMinor: 1000000,
        taxRatePercent: 5,
        deliveryCountries: ['India', 'United Kingdom'],
      },
    ],
    [
      'payment',
      {
        activeProvider: 'test_gateway',
        supportedMethods: ['CARD', 'UPI', 'WALLET'],
        testMode: true,
      },
    ],
  ];

  for (const [key, value] of defaultSettings) {
    await prisma.websiteSetting.upsert({
      where: { key },
      update: {},
      create: { key, value: value as object },
    });
  }

  console.log('Seed completed cleanly.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
