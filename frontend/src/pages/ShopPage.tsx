import { SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CollectionGridSkeleton,
  EmptyState,
  ErrorState,
} from '../components/feedback/StateDisplay';
import { Button } from '../components/forms/Button';
import { Container } from '../components/layout/Container';
import { ProductCard } from '../components/product/ProductCard';
import { CHANIYA_CHOLI_STYLES, COLLECTIONS } from '../data/brandCatalogue';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { apiRequest } from '../services/apiClient';
import type { Product } from '../types/ecommerce';

interface ProductsResponse {
  products: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mobileFilterRef = useRef<HTMLDialogElement>(null);

  const q = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const style = searchParams.get('style') ?? '';
  const size = searchParams.get('size') ?? '';
  const colour = searchParams.get('colour') ?? '';
  const minRating = searchParams.get('minRating') ?? '';
  const inStock = searchParams.get('inStock') === 'true';
  const madeToOrder = searchParams.get('madeToOrder') ?? '';
  const sort = searchParams.get('sort') ?? 'featured';
  const page = Number(searchParams.get('page') ?? '1') || 1;

  const activeCategoryName =
    COLLECTIONS.find((c) => c.slug === category)?.name ?? 'All Collections';

  useDocumentTitle(`${activeCategoryName} — Shop Heritage Vastra`);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (q) qs.set('q', q);
      if (category) qs.set('category', category);
      if (style) qs.set('style', style);
      if (size) qs.set('size', size);
      if (colour) qs.set('colour', colour);
      if (minRating) qs.set('minRating', minRating);
      if (inStock) qs.set('inStock', 'true');
      if (madeToOrder) qs.set('madeToOrder', madeToOrder);
      if (sort) qs.set('sort', sort);
      qs.set('page', String(page));
      qs.set('limit', '12');

      const res = await apiRequest<ProductsResponse>(`/products?${qs.toString()}`);
      setProducts(res.products);
      setPagination(res.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [q, category, style, size, colour, minRating, inStock, madeToOrder, sort, page]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const filterFormContent = (
    <div className="space-y-6">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal">
          Category
        </h2>
        <div className="mt-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.delete('category');
              next.delete('style');
              next.delete('page');
              setSearchParams(next);
            }}
            className={`rounded-lg px-3 py-2 text-left text-xs font-medium ${
              !category ? 'bg-maroon text-paper' : 'text-charcoal hover:bg-ivory'
            }`}
          >
            All Categories
          </button>
          {COLLECTIONS.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.set('category', col.slug);
                if (col.slug !== 'chaniya-choli') next.delete('style');
                next.delete('page');
                setSearchParams(next);
              }}
              className={`rounded-lg px-3 py-2 text-left text-xs font-medium ${
                category === col.slug ? 'bg-maroon text-paper' : 'text-charcoal hover:bg-ivory'
              }`}
            >
              {col.name}
            </button>
          ))}
        </div>
      </div>

      {(!category || category === 'chaniya-choli') && (
        <div>
          <label
            htmlFor="filter-style"
            className="block text-xs font-semibold uppercase tracking-[0.18em] text-charcoal"
          >
            Chaniya Choli Style (16)
          </label>
          <select
            id="filter-style"
            value={style}
            onChange={(e) => updateParam('style', e.target.value || null)}
            className="mt-2 min-h-[42px] w-full rounded-xl border border-border bg-paper px-3 text-xs text-charcoal"
          >
            <option value="">All 16 styles</option>
            {CHANIYA_CHOLI_STYLES.map((s) => (
              <option key={s.id} value={`${s.slug}-chaniya-choli`}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal">Size</h2>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {['S', 'M', 'L', 'XL', 'Free Size'].map((sz) => {
            const active = size === sz;
            return (
              <button
                key={sz}
                type="button"
                aria-pressed={active}
                onClick={() => updateParam('size', active ? null : sz)}
                className={`min-h-[34px] rounded-full border px-3 text-xs font-medium ${
                  active
                    ? 'border-maroon bg-maroon text-paper'
                    : 'border-border bg-paper text-charcoal hover:border-antique-gold'
                }`}
              >
                {sz}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label
          htmlFor="filter-colour"
          className="block text-xs font-semibold uppercase tracking-[0.18em] text-charcoal"
        >
          Colour
        </label>
        <input
          id="filter-colour"
          type="text"
          value={colour}
          onChange={(e) => updateParam('colour', e.target.value || null)}
          placeholder="e.g. Maroon, Ivory, Gold"
          className="mt-2 min-h-[42px] w-full rounded-xl border border-border bg-paper px-3 text-xs text-charcoal"
        />
      </div>

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal">
          Availability &amp; Tailoring
        </h2>
        <div className="mt-2.5 space-y-2 text-xs">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : null)}
              className="h-4 w-4 accent-maroon"
            />
            <span>In stock only</span>
          </label>
          <select
            aria-label="Filter by fulfilment model"
            value={madeToOrder}
            onChange={(e) => updateParam('madeToOrder', e.target.value || null)}
            className="mt-1 min-h-[40px] w-full rounded-xl border border-border bg-paper px-3 text-xs text-charcoal"
          >
            <option value="">Ready-made &amp; Made-to-order</option>
            <option value="false">Ready-made only</option>
            <option value="true">Made-to-order only</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="filter-rating"
          className="block text-xs font-semibold uppercase tracking-[0.18em] text-charcoal"
        >
          Minimum Rating
        </label>
        <select
          id="filter-rating"
          value={minRating}
          onChange={(e) => updateParam('minRating', e.target.value || null)}
          className="mt-2 min-h-[40px] w-full rounded-xl border border-border bg-paper px-3 text-xs text-charcoal"
        >
          <option value="">Any rating</option>
          <option value="4">4★ &amp; above</option>
          <option value="3">3★ &amp; above</option>
        </select>
      </div>

      <Button variant="secondary" size="sm" onClick={clearAllFilters} className="w-full">
        Clear All Filters
      </Button>
    </div>
  );

  return (
    <section className="py-10 sm:py-14">
      <Container>
        <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
              Heritage Vastra Storefront
            </p>
            <h1 className="hv-display-hero mt-1.5 font-medium text-charcoal">
              {activeCategoryName}
            </h1>
            <p className="mt-1 text-xs text-muted">
              {loading ? 'Loading catalogue...' : `${pagination.total} product(s) found`}
              {q ? ` for "${q}"` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => mobileFilterRef.current?.showModal()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-border bg-paper px-4 text-xs font-medium text-charcoal lg:hidden"
            >
              <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
              <span>Filters</span>
            </button>

            <label htmlFor="sort-select" className="visually-hidden">
              Sort products
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              className="min-h-[42px] rounded-full border border-border bg-paper px-4 text-xs font-medium text-charcoal"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Sort: Price Low to High</option>
              <option value="price_desc">Sort: Price High to Low</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="best_selling">Sort: Best Selling</option>
            </select>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Desktop Faceted Sidebar */}
          <aside className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-24 rounded-2xl border border-border bg-paper p-5">
              {filterFormContent}
            </div>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-9">
            {loading && <CollectionGridSkeleton count={6} />}

            {!loading && error && (
              <ErrorState
                title="Unable to load products"
                description={error}
                onRetry={() => void fetchProducts()}
              />
            )}

            {!loading && !error && products.length === 0 && (
              <EmptyState
                title="No matching garments or jewellery"
                description="Try removing some filters or clearing your search query to view the full catalogue."
                actionLabel="Reset filters"
                onAction={clearAllFilters}
              />
            )}

            {!loading && !error && products.length > 0 && (
              <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      square={product.category?.slug === 'traditional-jewellery'}
                    />
                  ))}
                </div>

                {pagination.totalPages > 1 && (
                  <nav
                    aria-label="Pagination"
                    className="mt-10 flex items-center justify-center gap-2"
                  >
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => updateParam('page', String(page - 1))}
                    >
                      Previous
                    </Button>
                    <span className="px-3 text-xs font-medium text-charcoal">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page >= pagination.totalPages}
                      onClick={() => updateParam('page', String(page + 1))}
                    >
                      Next
                    </Button>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </Container>

      {/* Mobile Filter Drawer */}
      <dialog
        ref={mobileFilterRef}
        aria-label="Product filters"
        className="m-0 h-dvh max-h-none w-[min(21rem,88dvw)] max-w-none bg-paper p-5 text-charcoal"
      >
        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
          <h2 className="font-serif text-xl font-medium">Refine Results</h2>
          <button
            type="button"
            onClick={() => mobileFilterRef.current?.close()}
            aria-label="Close filters"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        {filterFormContent}
      </dialog>
    </section>
  );
}
