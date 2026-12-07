import { Heart, ShoppingBag, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { formatPrice, getDiscountPercent } from '../../lib/format';
import type { Product } from '../../types/ecommerce';

export interface ProductCardProps {
  product: Product;
  square?: boolean;
}

export function ProductCard({ product, square = false }: ProductCardProps) {
  const { currency, wishlist, toggleWishlist, addToCart } = useStore();

  const primaryImage = product.images[0];
  const secondaryImage = product.images[1];
  const isWishlisted = wishlist.some((w) => w.productId === product.id);
  const effectivePrice = product.discountPriceMinor ?? product.regularPriceMinor;
  const discountPct = getDiscountPercent(product.regularPriceMinor, product.discountPriceMinor);
  const firstInStockVariant = product.variants.find((v) => v.active && v.stockQuantity > 0);
  const totalStock = product.variants.reduce((acc, v) => acc + (v.active ? v.stockQuantity : 0), 0);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-paper p-2.5 transition-shadow duration-200 hover:shadow-[0_14px_34px_-16px_rgba(37,33,31,0.18)] sm:p-3">
      <div className="relative overflow-hidden rounded-xl bg-ivory">
        <Link to={`/product/${product.slug}`} className="block">
          <div className={square ? 'aspect-square w-full' : 'aspect-[4/5] w-full'}>
            {primaryImage ? (
              <img
                src={primaryImage.url}
                alt={primaryImage.altText}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                No image
              </div>
            )}
            {secondaryImage && (
              <img
                src={secondaryImage.url}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
            )}
          </div>
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {discountPct > 0 && (
            <span className="rounded-full bg-maroon px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-paper uppercase">
              {discountPct}% OFF
            </span>
          )}
          {product.isNewArrival && (
            <span className="rounded-full border border-antique-gold/50 bg-paper/92 px-2.5 py-0.5 text-[10px] font-medium tracking-wide text-charcoal">
              New Arrival
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={() => void toggleWishlist(product.id)}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className={`absolute top-2.5 right-2.5 inline-flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
            isWishlisted
              ? 'border-maroon bg-maroon text-paper'
              : 'border-paper/60 bg-paper/85 text-charcoal hover:border-maroon hover:text-maroon'
          }`}
        >
          <Heart aria-hidden="true" className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between px-1 pt-3 pb-1">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
            <span className="truncate font-medium uppercase tracking-[0.12em]">
              {product.craftStyle ?? product.category?.name ?? 'Heritage Vastra'}
            </span>
            {product.reviewCount > 0 && (
              <span className="inline-flex shrink-0 items-center gap-0.5 font-medium text-charcoal">
                <Star aria-hidden="true" className="h-3 w-3 fill-antique-gold text-antique-gold" />
                {product.averageRating.toFixed(1)} ({product.reviewCount})
              </span>
            )}
          </div>

          <Link to={`/product/${product.slug}`} className="mt-1 block">
            <h3 className="line-clamp-2 font-serif text-lg leading-snug font-medium text-charcoal transition-colors group-hover:text-maroon">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="mt-3 border-t border-border pt-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-semibold text-charcoal">
                {formatPrice(effectivePrice, currency)}
              </span>
              {discountPct > 0 && (
                <span className="text-xs text-muted line-through">
                  {formatPrice(product.regularPriceMinor, currency)}
                </span>
              )}
            </div>
            <span
              className={`text-[11px] font-medium ${
                totalStock > 0 ? 'text-success' : 'text-error'
              }`}
            >
              {totalStock > 0 ? 'In stock' : 'Sold out'}
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              disabled={!firstInStockVariant}
              onClick={() => {
                if (firstInStockVariant) {
                  void addToCart({ variantId: firstInStockVariant.id, quantity: 1 });
                }
              }}
              className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-full border border-maroon/30 bg-ivory px-3 py-1.5 text-xs font-medium text-maroon transition-colors hover:border-maroon hover:bg-maroon hover:text-paper disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{firstInStockVariant ? 'Add to Bag' : 'Unavailable'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
