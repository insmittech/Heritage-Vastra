import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MotionConfig } from 'motion/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './App';

function renderStorefront(initialPath = '/') {
  return render(
    <MotionConfig reducedMotion="user">
      <MemoryRouter initialEntries={[initialPath]}>
        <AppRoutes />
      </MemoryRouter>
    </MotionConfig>
  );
}

const SAMPLE_PRODUCT = {
  id: 'prod-1',
  name: 'Bandhani Chaniya Choli',
  slug: 'bandhani-chaniya-choli',
  sku: 'HV-CC-002',
  description: 'Sample Bandhani Chaniya Choli.',
  highlights: ['Authentic Bandhani motif'],
  specifications: { Craft: 'Bandhani' },
  material: 'Silk-blend',
  craftStyle: 'Bandhani',
  careInstructions: 'Dry clean only.',
  weightGrams: 1850,
  tags: ['bandhani'],
  categoryId: 'cat-1',
  subcategoryId: null,
  category: { id: 'cat-1', name: 'Chaniya Choli', slug: 'chaniya-choli' },
  status: 'ACTIVE',
  regularPriceMinor: 1650000,
  discountPriceMinor: 1420000,
  currency: 'INR',
  videoUrl: null,
  madeToOrder: false,
  leadTimeDays: null,
  allowCustomMeasure: true,
  isNewArrival: false,
  isBestSeller: true,
  isFeatured: true,
  isTrending: true,
  averageRating: 4.8,
  reviewCount: 2,
  salesCount: 10,
  images: [
    {
      id: 'img-1',
      url: '/images/chaniya-choli/08-umbrella-cut.webp',
      altText: 'Bandhani Chaniya Choli studio view',
      viewType: 'MAIN',
      sortOrder: 0,
      isPrimary: true,
    },
  ],
  variants: [
    {
      id: 'var-1',
      productId: 'prod-1',
      sku: 'HV-CC-002-M',
      size: 'M',
      colour: 'Deep Maroon',
      colourHex: '#641E2B',
      designLabel: 'Bandhani',
      priceOverrideMinor: null,
      stockQuantity: 10,
      lowStockThreshold: 3,
      active: true,
    },
  ],
};

describe('Heritage Vastra Full-Stack Storefront', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/me')) {
          return new Response(JSON.stringify({ user: null, csrfToken: 'test-csrf' }), {
            status: 200,
          });
        }
        if (url.includes('/cart')) {
          return new Response(
            JSON.stringify({
              cart: {
                id: 'c1',
                coupon: null,
                items: [],
                totals: {
                  subtotalMinor: 0,
                  discountMinor: 0,
                  shippingMinor: 0,
                  taxMinor: 0,
                  totalMinor: 0,
                },
              },
            }),
            { status: 200 }
          );
        }
        if (url.includes('/wishlist')) {
          return new Response(JSON.stringify({ items: [] }), { status: 200 });
        }
        if (url.includes('/storefront/home')) {
          return new Response(
            JSON.stringify({
              banners: [],
              featured: [SAMPLE_PRODUCT],
              newArrivals: [SAMPLE_PRODUCT],
              bestSellers: [SAMPLE_PRODUCT],
              trending: [SAMPLE_PRODUCT],
            }),
            { status: 200 }
          );
        }
        if (url.includes('/products/bandhani-chaniya-choli')) {
          return new Response(
            JSON.stringify({
              product: SAMPLE_PRODUCT,
              reviews: [],
              ratingBreakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
              relatedProducts: [],
              frequentlyBoughtTogether: [],
            }),
            { status: 200 }
          );
        }
        if (url.includes('/products')) {
          return new Response(
            JSON.stringify({
              products: [SAMPLE_PRODUCT],
              pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders semantic landmarks, hero banner, and live product highlights', async () => {
    renderStorefront('/');

    expect(screen.getByRole('link', { name: /skip to main content/i })).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Bandhani Chaniya Choli/i })).toBeInTheDocument();
    });
  });

  it('opens search modal and filters Chaniya Choli styles cleanly', async () => {
    const user = userEvent.setup();
    renderStorefront('/');

    await user.click(screen.getByRole('button', { name: /search collections and styles/i }));
    const searchInput = screen.getByRole('searchbox', {
      name: /search heritage vastra products/i,
    });
    await user.type(searchInput, 'Bandhani');

    await waitFor(() => {
      expect(screen.getAllByText(/Bandhani Chaniya Choli/i).length).toBeGreaterThan(0);
    });
  });

  it('renders Product Detail Page with variant selector, custom measurements, and add to bag', async () => {
    const user = userEvent.setup();
    renderStorefront('/product/bandhani-chaniya-choli');

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: /Bandhani Chaniya Choli/i })
      ).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /Add to Bag/i })).toBeInTheDocument();
    await user.click(screen.getByLabelText(/Custom Chaniya Choli Tailoring Measurements/i));
    expect(screen.getByLabelText(/Bust \(in\)/i)).toBeInTheDocument();
  });

  it('validates consent-aware newsletter form and submits cleanly', async () => {
    const user = userEvent.setup();
    renderStorefront('/');

    await user.click(screen.getByRole('button', { name: /^Subscribe$/i }));
    expect(screen.getByText(/please enter an email address/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email address/i), 'patron@heritagevastra.test');
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /^Subscribe$/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent(/Subscribed to Heritage Vastra/i);
    });
  });
});
