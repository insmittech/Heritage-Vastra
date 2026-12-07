import { ShoppingBag, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../components/feedback/StateDisplay';
import { Button } from '../components/forms/Button';
import { Container } from '../components/layout/Container';
import { useStore } from '../context/StoreContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatPrice } from '../lib/format';

export function CartPage() {
  useDocumentTitle('Shopping Bag — Heritage Vastra');
  const navigate = useNavigate();
  const { cart, currency, updateCartItem, removeCartItem, applyCoupon, removeCoupon, showToast } =
    useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    setCouponError(null);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
      showToast('Coupon applied.');
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Invalid coupon code.');
    } finally {
      setApplyingCoupon(false);
    }
  };

  return (
    <section className="py-12 sm:py-16">
      <Container>
        <h1 className="hv-display-hero font-medium text-charcoal">Shopping Bag</h1>

        {cart.items.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title="Your shopping bag is empty"
              description="Explore our Chaniya Choli styles, Traditional Jackets, and Jewellery to add items."
              actionLabel="Browse Catalogue"
              onAction={() => navigate('/shop')}
            />
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              {cart.items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col gap-4 rounded-2xl border border-border bg-paper p-4 sm:flex-row sm:items-center"
                >
                  {item.product.image && (
                    <Link
                      to={`/product/${item.product.slug}`}
                      className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-ivory"
                    >
                      <img
                        src={item.product.image.url}
                        alt={item.product.image.altText}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                  )}

                  <div className="flex-1">
                    <Link
                      to={`/product/${item.product.slug}`}
                      className="font-serif text-xl font-medium text-charcoal hover:text-maroon"
                    >
                      {item.product.name}
                    </Link>
                    <p className="mt-1 text-xs text-muted">
                      Size: {item.variant.size ?? 'Standard'} &middot; Colour:{' '}
                      {item.variant.colour ?? 'As shown'} &middot; SKU: {item.variant.sku}
                    </p>
                    {item.customMeasurement && (
                      <p className="mt-1 rounded-lg bg-ivory px-2.5 py-1 text-[11px] text-maroon">
                        Custom Measurements attached (
                        {[
                          item.customMeasurement.bustInches &&
                            `Bust ${item.customMeasurement.bustInches}"`,
                          item.customMeasurement.waistInches &&
                            `Waist ${item.customMeasurement.waistInches}"`,
                          item.customMeasurement.sleevePreference,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                        )
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                      <div className="inline-flex items-center rounded-full border border-border bg-ivory">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          disabled={item.quantity <= 1}
                          onClick={() => void updateCartItem(item.id, item.quantity - 1)}
                          className="h-9 w-9 text-sm disabled:opacity-40"
                        >
                          &minus;
                        </button>
                        <span className="min-w-[2rem] text-center text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={item.quantity >= item.variant.stockQuantity}
                          onClick={() => void updateCartItem(item.id, item.quantity + 1)}
                          className="h-9 w-9 text-sm disabled:opacity-40"
                        >
                          +
                        </button>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="text-sm font-semibold text-charcoal">
                          {formatPrice(item.lineTotalMinor, currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void removeCartItem(item.id)}
                          aria-label={`Remove ${item.product.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-ivory hover:text-error"
                        >
                          <Trash2 aria-hidden="true" className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <aside className="lg:col-span-4">
              <div className="rounded-3xl border border-border bg-paper p-6">
                <h2 className="font-serif text-2xl font-medium text-charcoal">Order Summary</h2>

                {/* Coupon Form */}
                <div className="mt-4 border-b border-border pb-4">
                  {cart.coupon ? (
                    <div className="flex items-center justify-between rounded-xl bg-ivory px-3 py-2 text-xs">
                      <span>
                        Coupon <strong>{cart.coupon.code}</strong> applied
                      </span>
                      <button
                        type="button"
                        onClick={() => void removeCoupon()}
                        className="font-medium text-error underline"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={(e) => void handleApplyCoupon(e)} className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Promo code (e.g. HERITAGE10)"
                        aria-label="Coupon code"
                        className="min-h-[42px] flex-1 rounded-xl border border-border bg-ivory px-3 text-xs uppercase"
                      />
                      <Button type="submit" variant="secondary" size="sm" loading={applyingCoupon}>
                        Apply
                      </Button>
                    </form>
                  )}
                  {couponError && <p className="mt-1.5 text-xs text-error">{couponError}</p>}
                </div>

                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">Subtotal</dt>
                    <dd className="font-medium">
                      {formatPrice(cart.totals.subtotalMinor, currency)}
                    </dd>
                  </div>
                  {cart.totals.discountMinor > 0 && (
                    <div className="flex justify-between text-success">
                      <dt>Coupon Discount</dt>
                      <dd>&minus;{formatPrice(cart.totals.discountMinor, currency)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-muted">Estimated Shipping</dt>
                    <dd>
                      {cart.totals.shippingMinor === 0
                        ? 'Complimentary'
                        : formatPrice(cart.totals.shippingMinor, currency)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Estimated Tax (5%)</dt>
                    <dd>{formatPrice(cart.totals.taxMinor, currency)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
                    <dt>Total</dt>
                    <dd>{formatPrice(cart.totals.totalMinor, currency)}</dd>
                  </div>
                </dl>

                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => navigate('/checkout')}
                  className="mt-6 w-full"
                >
                  Proceed to Checkout
                </Button>
              </div>
            </aside>
          </div>
        )}
      </Container>
    </section>
  );
}

export function WishlistPage() {
  useDocumentTitle('Wishlist — Heritage Vastra');
  const navigate = useNavigate();
  const { wishlist, currency, toggleWishlist, moveWishlistToCart } = useStore();

  return (
    <section className="py-12 sm:py-16">
      <Container>
        <h1 className="hv-display-hero font-medium text-charcoal">My Wishlist</h1>
        <p className="mt-2 text-sm text-muted">
          Saved Chaniya Choli silhouettes, jackets, and heirloom jewellery.
        </p>

        {wishlist.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              title="Your wishlist is empty"
              description="Save pieces while browsing to compare crafts and move them to your shopping bag anytime."
              actionLabel="Explore Shop"
              onAction={() => navigate('/shop')}
            />
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {wishlist.map((item) => {
              const p = item.product;
              const img = p.images[0];
              const price = p.discountPriceMinor ?? p.regularPriceMinor;
              return (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-border bg-paper p-3"
                >
                  <Link
                    to={`/product/${p.slug}`}
                    className="aspect-[4/5] overflow-hidden rounded-xl bg-ivory"
                  >
                    {img && (
                      <img src={img.url} alt={img.altText} className="h-full w-full object-cover" />
                    )}
                  </Link>
                  <div className="mt-3 flex flex-1 flex-col justify-between">
                    <div>
                      <Link
                        to={`/product/${p.slug}`}
                        className="font-serif text-lg font-medium text-charcoal hover:text-maroon"
                      >
                        {p.name}
                      </Link>
                      <p className="mt-1 text-sm font-semibold text-charcoal">
                        {formatPrice(price, currency)}
                      </p>
                    </div>
                    <div className="mt-3 flex flex-col gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => void moveWishlistToCart(p.id)}
                      >
                        <ShoppingBag aria-hidden="true" className="h-3.5 w-3.5" />
                        Move to Bag
                      </Button>
                      <button
                        type="button"
                        onClick={() => void toggleWishlist(p.id)}
                        className="text-xs text-muted underline hover:text-error"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}
