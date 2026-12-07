import {
  Check,
  Expand,
  Flag,
  Heart,
  Ruler,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  ThumbsUp,
  Truck,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState, ErrorState } from '../components/feedback/StateDisplay';
import { Button } from '../components/forms/Button';
import { Input } from '../components/forms/Field';
import { Container } from '../components/layout/Container';
import { ProductCard } from '../components/product/ProductCard';
import { useStore } from '../context/StoreContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatPrice, getDiscountPercent } from '../lib/format';
import { apiRequest } from '../services/apiClient';
import type { CustomMeasurementInput, Product, Review } from '../types/ecommerce';

interface PdpResponse {
  product: Product;
  reviews: Review[];
  ratingBreakdown: Record<number, number>;
  relatedProducts: Product[];
  frequentlyBoughtTogether: Product[];
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, currency, wishlist, toggleWishlist, addToCart, showToast } = useStore();

  const [pdp, setPdp] = useState<PdpResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const lightboxRef = useRef<HTMLDialogElement>(null);
  const sizeGuideRef = useRef<HTMLDialogElement>(null);

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  // Custom measurements state
  const [useCustomMeasurements, setUseCustomMeasurements] = useState(false);
  const [measurements, setMeasurements] = useState<CustomMeasurementInput>({
    sleevePreference: 'Half Sleeve',
  });

  // Frequently bought together selections
  const [bundleIds, setBundleIds] = useState<string[]>([]);

  // Reviews filter/submission state
  const [reviewSort, setReviewSort] = useState<'latest' | 'helpful'>('latest');
  const [reviewRatingFilter, setReviewRatingFilter] = useState<number | null>(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', body: '' });
  const [reviewFiles, setReviewFiles] = useState<FileList | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<PdpResponse>(`/products/${slug}`);
      setPdp(data);
      setSelectedImageIdx(0);
      const firstAvail =
        data.product.variants.find((v) => v.active && v.stockQuantity > 0) ??
        data.product.variants[0];
      setSelectedVariantId(firstAvail?.id ?? '');
      setBundleIds(data.frequentlyBoughtTogether.map((p) => p.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Product could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  useDocumentTitle(pdp ? `${pdp.product.name} — Heritage Vastra` : 'Product — Heritage Vastra');

  const product = pdp?.product;
  const selectedVariant = useMemo(
    () => product?.variants.find((v) => v.id === selectedVariantId),
    [product, selectedVariantId]
  );

  // JSON-LD Product Structured Data
  useEffect(() => {
    if (!product) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'hv-product-jsonld';
    script.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      sku: product.sku,
      description: product.description,
      image: product.images.map((i) => i.url),
      offers: {
        '@type': 'Offer',
        priceCurrency: product.currency,
        price: ((product.discountPriceMinor ?? product.regularPriceMinor) / 100).toFixed(2),
        availability:
          (selectedVariant?.stockQuantity ?? 0) > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
      },
      ...(product.reviewCount > 0
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: product.averageRating,
              reviewCount: product.reviewCount,
            },
          }
        : {}),
    });
    document.getElementById('hv-product-jsonld')?.remove();
    document.head.appendChild(script);
    return () => script.remove();
  }, [product, selectedVariant]);

  if (loading) {
    return (
      <section className="py-12">
        <Container>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="hv-skeleton aspect-[4/5] rounded-3xl lg:col-span-6" />
            <div className="space-y-4 lg:col-span-6">
              <div className="hv-skeleton h-8 w-3/4 rounded-full" />
              <div className="hv-skeleton h-6 w-1/3 rounded-full" />
              <div className="hv-skeleton h-32 w-full rounded-2xl" />
            </div>
          </div>
        </Container>
      </section>
    );
  }

  if (error || !product || !pdp) {
    return (
      <section className="py-16">
        <Container narrow>
          <ErrorState
            title="Product unavailable"
            description={error ?? 'This product does not exist.'}
            onRetry={() => void loadProduct()}
          />
        </Container>
      </section>
    );
  }

  const activeImage = product.images[selectedImageIdx] ?? product.images[0];
  const unitPriceMinor =
    selectedVariant?.priceOverrideMinor ?? product.discountPriceMinor ?? product.regularPriceMinor;
  const discountPct = getDiscountPercent(product.regularPriceMinor, product.discountPriceMinor);
  const inStock = (selectedVariant?.stockQuantity ?? 0) > 0;
  const isWishlisted = wishlist.some((w) => w.productId === product.id);

  const handleAddToCart = async (goCheckout = false) => {
    if (!selectedVariant || !inStock) return;
    const ok = await addToCart({
      variantId: selectedVariant.id,
      quantity,
      selectedOptions: {
        size: selectedVariant.size ?? 'Standard',
        colour: selectedVariant.colour ?? 'As shown',
      },
      customMeasurement: useCustomMeasurements ? measurements : undefined,
    });
    if (ok && goCheckout) {
      navigate('/checkout');
    }
  };

  const handleAddBundle = async () => {
    if (selectedVariant && inStock) {
      await addToCart({ variantId: selectedVariant.id, quantity: 1 });
    }
    for (const item of pdp.frequentlyBoughtTogether) {
      if (!bundleIds.includes(item.id)) continue;
      const v = item.variants.find((vr) => vr.active && vr.stockQuantity > 0);
      if (v) {
        await addToCart({ variantId: v.id, quantity: 1 });
      }
    }
    showToast('Selected bundle items added to your shopping bag.');
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: product.name, url: shareUrl });
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Product link copied to clipboard.');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const formData = new FormData();
      formData.append('rating', String(reviewForm.rating));
      formData.append('title', reviewForm.title);
      formData.append('body', reviewForm.body);
      if (reviewFiles) {
        Array.from(reviewFiles).forEach((f) => formData.append('images', f));
      }
      await apiRequest(`/products/${product.id}/reviews`, {
        method: 'POST',
        body: formData,
      });
      setReviewForm({ rating: 5, title: '', body: '' });
      setReviewFiles(null);
      showToast('Thank you! Your verified purchase review has been published.');
      await loadProduct();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleHelpfulVote = async (reviewId: string) => {
    if (!user) {
      showToast('Please sign in to vote on reviews.');
      return;
    }
    try {
      await apiRequest(`/reviews/${reviewId}/helpful`, { method: 'POST' });
      await loadProduct();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not record vote.');
    }
  };

  const handleReportReview = async (reviewId: string) => {
    if (!user) {
      showToast('Please sign in to report a review.');
      return;
    }
    try {
      await apiRequest(`/reviews/${reviewId}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Flagged by customer for moderation review' }),
      });
      showToast('Review reported for administrator moderation.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not report review.');
    }
  };

  const displayedReviews = pdp.reviews
    .filter((r) => (reviewRatingFilter ? r.rating === reviewRatingFilter : true))
    .sort((a, b) =>
      reviewSort === 'helpful'
        ? (b._count?.helpfulVotes ?? 0) - (a._count?.helpfulVotes ?? 0)
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  return (
    <section className="py-8 sm:py-12">
      <Container>
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <li>
              <Link to="/" className="hover:text-maroon">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                to={`/shop?category=${product.category?.slug ?? ''}`}
                className="hover:text-maroon"
              >
                {product.category?.name ?? 'Shop'}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-charcoal">
              {product.name}
            </li>
          </ol>
        </nav>

        {/* Main 2-Column Amazon/Flipkart-Inspired Layout */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Column: Multi-Image Gallery + Zoom + Lightbox */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              {/* Vertical Thumbnails (Desktop) */}
              <div className="order-2 flex gap-2.5 overflow-x-auto sm:order-1 sm:col-span-2 sm:flex-col">
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`View image ${idx + 1}: ${img.viewType}`}
                    className={`relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl border bg-paper transition-all sm:w-full ${
                      selectedImageIdx === idx
                        ? 'border-maroon ring-2 ring-maroon/25'
                        : 'border-border hover:border-antique-gold'
                    }`}
                  >
                    <img src={img.url} alt={img.altText} className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-charcoal/65 py-0.5 text-center text-[9px] font-medium text-paper uppercase">
                      {img.viewType}
                    </span>
                  </button>
                ))}
              </div>

              {/* Main Zoomable Image */}
              <div className="order-1 sm:order-2 sm:col-span-10">
                <div
                  className="relative aspect-[4/5] cursor-zoom-in overflow-hidden rounded-3xl border border-border bg-paper"
                  onMouseEnter={() => setZoomed(true)}
                  onMouseLeave={() => setZoomed(false)}
                  onMouseMove={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    setZoomOrigin({
                      x: ((e.clientX - rect.left) / rect.width) * 100,
                      y: ((e.clientY - rect.top) / rect.height) * 100,
                    });
                  }}
                >
                  {activeImage && (
                    <img
                      src={activeImage.url}
                      alt={activeImage.altText}
                      onClick={() => lightboxRef.current?.showModal()}
                      style={
                        zoomed
                          ? {
                              transform: 'scale(1.65)',
                              transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                            }
                          : undefined
                      }
                      className="h-full w-full object-cover transition-transform duration-200"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => lightboxRef.current?.showModal()}
                    aria-label="Open full-screen image preview"
                    className="hv-glass-overlay absolute right-3 bottom-3 inline-flex h-10 w-10 items-center justify-center rounded-full text-charcoal hover:text-maroon"
                  >
                    <Expand aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>

                {product.videoUrl && (
                  <div className="mt-3 overflow-hidden rounded-2xl border border-border bg-paper p-2">
                    <video controls className="w-full rounded-xl" src={product.videoUrl}>
                      Your browser does not support embedded videos.
                    </video>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Info, Pricing, Variants, Custom Measurements & Shopping Actions */}
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
                {product.craftStyle ?? product.category?.name}
              </span>
              <span className="font-mono text-xs text-muted">
                SKU: {selectedVariant?.sku ?? product.sku}
              </span>
            </div>

            <h1 className="hv-display-section mt-2 font-medium text-charcoal">{product.name}</h1>

            {/* Rating Summary Row */}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              <a
                href="#reviews-section"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-paper px-3 py-1 font-medium text-charcoal hover:border-antique-gold"
              >
                <Star
                  aria-hidden="true"
                  className="h-3.5 w-3.5 fill-antique-gold text-antique-gold"
                />
                <span>{product.averageRating > 0 ? product.averageRating.toFixed(1) : 'New'}</span>
                <span className="text-muted">({product.reviewCount} verified reviews)</span>
              </a>
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  inStock ? 'text-success' : 'text-error'
                }`}
              >
                {inStock
                  ? `In Stock (${selectedVariant?.stockQuantity} available)`
                  : 'Currently Out of Stock'}
              </span>
            </div>

            {/* Pricing Block */}
            <div className="mt-5 rounded-2xl border border-border bg-paper p-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-serif text-3xl font-semibold text-charcoal">
                  {formatPrice(unitPriceMinor, currency)}
                </span>
                {discountPct > 0 && (
                  <>
                    <span className="text-base text-muted line-through">
                      {formatPrice(product.regularPriceMinor, currency)}
                    </span>
                    <span className="rounded-full bg-maroon px-2.5 py-0.5 text-xs font-semibold text-paper">
                      Save {discountPct}%
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1 text-xs text-muted">
                Taxes calculated transparently at checkout.
                {product.madeToOrder && product.leadTimeDays
                  ? ` Made-to-order tailoring: approx. ${product.leadTimeDays} days dispatch.`
                  : ''}
              </p>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-muted-ivory">{product.description}</p>

            {/* Variant Selection: Size & Colour */}
            <div className="mt-6 space-y-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
                    Select Size &amp; Variant
                  </span>
                  <button
                    type="button"
                    onClick={() => sizeGuideRef.current?.showModal()}
                    className="inline-flex items-center gap-1 text-xs font-medium text-maroon underline decoration-antique-gold underline-offset-4"
                  >
                    <Ruler aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Size &amp; Measurement Guide</span>
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const active = variant.id === selectedVariantId;
                    const available = variant.active && variant.stockQuantity > 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        disabled={!available}
                        aria-pressed={active}
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          setQuantity(1);
                        }}
                        className={`hv-tactile-stitch flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium transition-all ${
                          active
                            ? 'border-maroon bg-maroon text-paper'
                            : 'border-border bg-paper text-charcoal hover:border-antique-gold'
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        {variant.colourHex && (
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-3.5 rounded-full border border-paper/80"
                            style={{ backgroundColor: variant.colourHex }}
                          />
                        )}
                        <span>
                          {variant.size ?? 'Standard'}
                          {variant.colour ? ` · ${variant.colour}` : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity */}
              <div className="flex items-center gap-4">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
                  Quantity
                </span>
                <div className="inline-flex items-center rounded-full border border-border bg-paper">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="h-10 w-10 text-base font-medium disabled:opacity-40"
                  >
                    &minus;
                  </button>
                  <span className="min-w-[2.5rem] text-center text-sm font-semibold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={!selectedVariant || quantity >= selectedVariant.stockQuantity}
                    onClick={() =>
                      setQuantity((q) => Math.min(selectedVariant?.stockQuantity ?? 1, q + 1))
                    }
                    className="h-10 w-10 text-base font-medium disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Custom Chaniya Choli Measurements */}
              {product.allowCustomMeasure && (
                <div className="rounded-2xl border border-border bg-paper p-4">
                  <label className="flex cursor-pointer items-center justify-between gap-3">
                    <div>
                      <span className="text-sm font-medium text-charcoal">
                        Custom Chaniya Choli Tailoring Measurements
                      </span>
                      <p className="text-xs text-muted">
                        Optional bespoke fit notes attached directly to your order snapshot.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={useCustomMeasurements}
                      onChange={(e) => setUseCustomMeasurements(e.target.checked)}
                      className="h-5 w-5 accent-maroon"
                    />
                  </label>

                  {useCustomMeasurements && (
                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:grid-cols-3">
                      <Input
                        label="Bust (in)"
                        type="number"
                        step="0.5"
                        value={measurements.bustInches ?? ''}
                        onChange={(e) =>
                          setMeasurements((m) => ({
                            ...m,
                            bustInches: e.target.value ? Number(e.target.value) : undefined,
                          }))
                        }
                      />
                      <Input
                        label="Waist (in)"
                        type="number"
                        step="0.5"
                        value={measurements.waistInches ?? ''}
                        onChange={(e) =>
                          setMeasurements((m) => ({
                            ...m,
                            waistInches: e.target.value ? Number(e.target.value) : undefined,
                          }))
                        }
                      />
                      <Input
                        label="Hip (in)"
                        type="number"
                        step="0.5"
                        value={measurements.hipInches ?? ''}
                        onChange={(e) =>
                          setMeasurements((m) => ({
                            ...m,
                            hipInches: e.target.value ? Number(e.target.value) : undefined,
                          }))
                        }
                      />
                      <Input
                        label="Lehenga Length"
                        type="number"
                        step="0.5"
                        value={measurements.lehengaLength ?? ''}
                        onChange={(e) =>
                          setMeasurements((m) => ({
                            ...m,
                            lehengaLength: e.target.value ? Number(e.target.value) : undefined,
                          }))
                        }
                      />
                      <Input
                        label="Blouse Length"
                        type="number"
                        step="0.5"
                        value={measurements.blouseLength ?? ''}
                        onChange={(e) =>
                          setMeasurements((m) => ({
                            ...m,
                            blouseLength: e.target.value ? Number(e.target.value) : undefined,
                          }))
                        }
                      />
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="sleeve-pref" className="text-sm font-medium text-charcoal">
                          Sleeve Preference
                        </label>
                        <select
                          id="sleeve-pref"
                          value={measurements.sleevePreference ?? 'Half Sleeve'}
                          onChange={(e) =>
                            setMeasurements((m) => ({ ...m, sleevePreference: e.target.value }))
                          }
                          className="min-h-[48px] rounded-xl border border-border bg-paper px-3 text-sm"
                        >
                          <option>Sleeveless</option>
                          <option>Cap Sleeve</option>
                          <option>Half Sleeve</option>
                          <option>Elbow Sleeve</option>
                          <option>Full Sleeve</option>
                        </select>
                      </div>
                      <div className="col-span-2 sm:col-span-3">
                        <Input
                          label="Additional Customisation Notes"
                          placeholder="e.g. Tassel finish, dori preference, extra margin..."
                          value={measurements.notes ?? ''}
                          onChange={(e) =>
                            setMeasurements((m) => ({ ...m, notes: e.target.value }))
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Primary Shopping Actions */}
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  disabled={!inStock}
                  onClick={() => void handleAddToCart(false)}
                  className="flex-1"
                >
                  <ShoppingBag aria-hidden="true" className="h-4 w-4" />
                  <span>{inStock ? 'Add to Bag' : 'Out of Stock'}</span>
                </Button>

                <Button
                  variant="secondary"
                  size="lg"
                  disabled={!inStock}
                  onClick={() => void handleAddToCart(true)}
                  className="flex-1 border-maroon text-maroon"
                >
                  Buy Now
                </Button>

                <button
                  type="button"
                  onClick={() => void toggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  aria-pressed={isWishlisted}
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${
                    isWishlisted
                      ? 'border-maroon bg-maroon text-paper'
                      : 'border-border bg-paper text-charcoal hover:border-maroon'
                  }`}
                >
                  <Heart
                    aria-hidden="true"
                    className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => void handleShare()}
                  aria-label="Share product"
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-border bg-paper text-charcoal hover:border-antique-gold"
                >
                  <Share2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Highlights, Specifications, Care, Delivery & Return Policy */}
            <div className="mt-8 space-y-5 border-t border-border pt-6">
              {Array.isArray(product.highlights) && product.highlights.length > 0 && (
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal">
                    Highlights
                  </h2>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-muted-ivory">
                    {product.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check
                          aria-hidden="true"
                          className="mt-1 h-3.5 w-3.5 shrink-0 text-maroon"
                        />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-paper p-4 text-xs sm:grid-cols-2">
                {product.material && (
                  <div>
                    <dt className="font-semibold text-charcoal">Material &amp; Fabric</dt>
                    <dd className="mt-0.5 text-muted">{product.material}</dd>
                  </div>
                )}
                {product.careInstructions && (
                  <div>
                    <dt className="font-semibold text-charcoal">Care Instructions</dt>
                    <dd className="mt-0.5 text-muted">{product.careInstructions}</dd>
                  </div>
                )}
                <div className="flex items-start gap-2">
                  <Truck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-maroon" />
                  <div>
                    <dt className="font-semibold text-charcoal">Delivery Information</dt>
                    <dd className="mt-0.5 text-muted">
                      Complimentary standard shipping on qualifying orders above ₹10,000.
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-maroon" />
                  <div>
                    <dt className="font-semibold text-charcoal">Returns &amp; Quality</dt>
                    <dd className="mt-0.5 text-muted">
                      Return requests supported on delivered ready-made items via your account.
                    </dd>
                  </div>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Frequently Bought Together */}
        {pdp.frequentlyBoughtTogether.length > 0 && (
          <section className="mt-14 rounded-3xl border border-border bg-paper p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-medium text-charcoal sm:text-3xl">
              Frequently Bought Together
            </h2>
            <p className="mt-1 text-xs text-muted">
              Complete the look across Chaniya Choli, Traditional Jackets &amp; Traditional
              Jewellery.
            </p>
            <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex items-center gap-3 rounded-2xl border border-border bg-ivory/60 p-3">
                  {product.images[0] && (
                    <img
                      src={product.images[0].url}
                      alt={product.name}
                      className="h-16 w-14 rounded-lg object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-maroon">This Item</p>
                    <p className="truncate text-xs font-medium text-charcoal">{product.name}</p>
                    <p className="text-xs font-semibold">{formatPrice(unitPriceMinor, currency)}</p>
                  </div>
                </div>

                {pdp.frequentlyBoughtTogether.map((comp) => {
                  const checked = bundleIds.includes(comp.id);
                  const compPrice = comp.discountPriceMinor ?? comp.regularPriceMinor;
                  return (
                    <label
                      key={comp.id}
                      className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border bg-ivory/40 p-3"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          setBundleIds((prev) =>
                            e.target.checked
                              ? [...prev, comp.id]
                              : prev.filter((id) => id !== comp.id)
                          );
                        }}
                        className="h-4 w-4 shrink-0 accent-maroon"
                      />
                      {comp.images[0] && (
                        <img
                          src={comp.images[0].url}
                          alt={comp.name}
                          className="h-16 w-14 rounded-lg object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-wider text-muted">
                          {comp.category?.name}
                        </p>
                        <Link
                          to={`/product/${comp.slug}`}
                          className="block truncate text-xs font-medium text-charcoal hover:text-maroon"
                        >
                          {comp.name}
                        </Link>
                        <p className="text-xs font-semibold">{formatPrice(compPrice, currency)}</p>
                      </div>
                    </label>
                  );
                })}
              </div>

              <Button variant="primary" size="md" onClick={() => void handleAddBundle()}>
                Add Selected to Bag
              </Button>
            </div>
          </section>
        )}

        {/* You May Also Like */}
        {pdp.relatedProducts.length > 0 && (
          <section className="mt-14">
            <h2 className="hv-display-section font-medium text-charcoal">You May Also Like</h2>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {pdp.relatedProducts.map((rel) => (
                <ProductCard
                  key={rel.id}
                  product={rel}
                  square={rel.category?.slug === 'traditional-jewellery'}
                />
              ))}
            </div>
          </section>
        )}

        {/* Reviews & Ratings */}
        <section id="reviews-section" className="mt-16 border-t border-border pt-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Rating Breakdown + Write Verified Review */}
            <div className="space-y-6 lg:col-span-4">
              <div>
                <h2 className="font-serif text-3xl font-medium text-charcoal">Customer Reviews</h2>
                <div className="mt-3 flex items-baseline gap-3">
                  <span className="font-serif text-4xl font-semibold text-charcoal">
                    {product.averageRating > 0 ? product.averageRating.toFixed(1) : '0.0'}
                  </span>
                  <span className="text-xs text-muted">
                    out of 5 &middot; {product.reviewCount} verified review(s)
                  </span>
                </div>

                <div className="mt-4 space-y-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = pdp.ratingBreakdown[star] ?? 0;
                    const pct =
                      product.reviewCount > 0 ? Math.round((count / product.reviewCount) * 100) : 0;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() =>
                          setReviewRatingFilter((prev) => (prev === star ? null : star))
                        }
                        className="flex w-full items-center gap-3 text-xs hover:text-maroon"
                      >
                        <span className="w-10 text-left font-medium">{star} ★</span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-border/60">
                          <div
                            className="h-full rounded-full bg-antique-gold"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-muted">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-paper p-5">
                <h3 className="font-serif text-xl font-medium text-charcoal">
                  Write a Verified Review
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Only customers with a delivered order containing this item can publish a verified
                  review.
                </p>

                {!user ? (
                  <Link
                    to="/login"
                    className="mt-4 inline-flex text-xs font-semibold text-maroon underline underline-offset-4"
                  >
                    Sign in to review a delivered purchase
                  </Link>
                ) : (
                  <form onSubmit={(e) => void handleReviewSubmit(e)} className="mt-4 space-y-3">
                    <div>
                      <label htmlFor="rev-rating" className="block text-xs font-medium">
                        Star Rating
                      </label>
                      <select
                        id="rev-rating"
                        value={reviewForm.rating}
                        onChange={(e) =>
                          setReviewForm((f) => ({ ...f, rating: Number(e.target.value) }))
                        }
                        className="mt-1 min-h-[42px] w-full rounded-xl border border-border bg-ivory px-3 text-sm"
                      >
                        <option value={5}>5 Stars — Exceptional</option>
                        <option value={4}>4 Stars — Very Good</option>
                        <option value={3}>3 Stars — Good</option>
                        <option value={2}>2 Stars — Fair</option>
                        <option value={1}>1 Star — Needs Improvement</option>
                      </select>
                    </div>
                    <Input
                      label="Review Title"
                      required
                      value={reviewForm.title}
                      onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="Summarize your impression"
                    />
                    <div>
                      <label htmlFor="rev-body" className="block text-sm font-medium text-charcoal">
                        Written Review
                      </label>
                      <textarea
                        id="rev-body"
                        required
                        minLength={10}
                        rows={3}
                        value={reviewForm.body}
                        onChange={(e) => setReviewForm((f) => ({ ...f, body: e.target.value }))}
                        placeholder="Share fit, embroidery, finish, and delivery impressions..."
                        className="mt-1.5 w-full rounded-xl border border-border bg-paper p-3 text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="rev-photos"
                        className="block text-xs font-medium text-charcoal"
                      >
                        Upload Photos (optional, max 4)
                      </label>
                      <input
                        id="rev-photos"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => setReviewFiles(e.target.files)}
                        className="mt-1 text-xs"
                      />
                    </div>
                    <Button type="submit" size="sm" loading={submittingReview}>
                      Submit Verified Review
                    </Button>
                  </form>
                )}
              </div>
            </div>

            {/* Reviews List */}
            <div className="lg:col-span-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-medium text-muted">
                  Showing {displayedReviews.length} review(s)
                  {reviewRatingFilter ? ` filtered by ${reviewRatingFilter}★` : ''}
                </p>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Sort reviews"
                    value={reviewSort}
                    onChange={(e) => setReviewSort(e.target.value as 'latest' | 'helpful')}
                    className="min-h-[38px] rounded-full border border-border bg-paper px-3.5 text-xs"
                  >
                    <option value="latest">Latest Reviews</option>
                    <option value="helpful">Most Helpful</option>
                  </select>
                </div>
              </div>

              {displayedReviews.length === 0 ? (
                <EmptyState
                  title="No verified reviews yet"
                  description="Verified customer reviews and photos will appear here once delivered orders are reviewed."
                />
              ) : (
                <ul className="space-y-4">
                  {displayedReviews.map((rev) => (
                    <li key={rev.id} className="rounded-2xl border border-border bg-paper p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-maroon px-2.5 py-0.5 text-xs font-semibold text-paper">
                            {rev.rating} ★
                          </span>
                          <span className="text-sm font-semibold text-charcoal">{rev.title}</span>
                        </div>
                        {rev.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                            <Check aria-hidden="true" className="h-3.5 w-3.5" />
                            Verified Purchase
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-xs text-muted">
                        By {rev.user.name} on {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-charcoal">{rev.body}</p>

                      {rev.images.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {rev.images.map((img) => (
                            <img
                              key={img.id}
                              src={img.url}
                              alt={img.altText ?? 'Customer photo'}
                              className="h-20 w-20 rounded-xl border border-border object-cover"
                            />
                          ))}
                        </div>
                      )}

                      {rev.adminReply && (
                        <div className="mt-3 rounded-xl border border-antique-gold/35 bg-ivory p-3 text-xs">
                          <span className="font-semibold text-maroon">Heritage Vastra Reply: </span>
                          <span>{rev.adminReply}</span>
                        </div>
                      )}

                      <div className="mt-4 flex items-center gap-4 border-t border-border pt-3 text-xs text-muted">
                        <button
                          type="button"
                          onClick={() => void handleHelpfulVote(rev.id)}
                          className="inline-flex items-center gap-1.5 hover:text-maroon"
                        >
                          <ThumbsUp aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>Helpful ({rev._count?.helpfulVotes ?? 0})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleReportReview(rev.id)}
                          className="inline-flex items-center gap-1.5 hover:text-error"
                        >
                          <Flag aria-hidden="true" className="h-3.5 w-3.5" />
                          <span>Report</span>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </Container>

      {/* Full-Screen Gallery Lightbox Dialog */}
      <dialog
        ref={lightboxRef}
        aria-label="Full-screen product gallery"
        className="m-auto w-[min(94vw,900px)] rounded-3xl border border-border bg-paper p-4"
      >
        <div className="mb-3 flex items-center justify-between">
          <p className="font-serif text-lg font-medium">{product.name}</p>
          <button
            type="button"
            onClick={() => lightboxRef.current?.close()}
            aria-label="Close lightbox"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        {activeImage && (
          <img
            src={activeImage.url}
            alt={activeImage.altText}
            className="mx-auto max-h-[75dvh] rounded-2xl object-contain"
          />
        )}
      </dialog>

      {/* Size & Measurement Guide Dialog */}
      <dialog
        ref={sizeGuideRef}
        aria-label="Size and measurement guide"
        className="m-auto w-[min(92vw,640px)] rounded-3xl border border-border bg-paper p-6 text-charcoal"
      >
        <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
          <h2 className="font-serif text-2xl font-medium">Size &amp; Measurement Guide</h2>
          <button
            type="button"
            onClick={() => sizeGuideRef.current?.close()}
            aria-label="Close size guide"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted uppercase">
                <th scope="col" className="py-2 pr-4">
                  Size
                </th>
                <th scope="col" className="py-2 pr-4">
                  Bust (in)
                </th>
                <th scope="col" className="py-2 pr-4">
                  Waist (in)
                </th>
                <th scope="col" className="py-2">
                  Skirt Length (in)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              <tr>
                <td className="py-2.5 pr-4 font-semibold">S</td>
                <td className="py-2.5 pr-4">34</td>
                <td className="py-2.5 pr-4">28</td>
                <td className="py-2.5">41</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">M</td>
                <td className="py-2.5 pr-4">36</td>
                <td className="py-2.5 pr-4">30</td>
                <td className="py-2.5">42</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">L</td>
                <td className="py-2.5 pr-4">38</td>
                <td className="py-2.5 pr-4">32</td>
                <td className="py-2.5">42</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">XL</td>
                <td className="py-2.5 pr-4">40</td>
                <td className="py-2.5 pr-4">34</td>
                <td className="py-2.5">43</td>
              </tr>
            </tbody>
          </table>
        </div>
      </dialog>
    </section>
  );
}
