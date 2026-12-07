import { ArrowRight, Compass, Layers, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CollectionGridSkeleton,
  EmptyState,
  ErrorState,
} from '../components/feedback/StateDisplay';
import { Container } from '../components/layout/Container';
import { BlurText } from '../components/motion/BlurText';
import { EditorialReveal } from '../components/motion/EditorialReveal';
import { SpotlightCard } from '../components/motion/SpotlightCard';
import { ProductCard } from '../components/product/ProductCard';
import { CHANIYA_CHOLI_STYLES, CRAFT_STORIES } from '../data/brandCatalogue';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { apiRequest } from '../services/apiClient';
import type { CraftMotifId } from '../types/catalogue';
import type { HomepageBanner, Product } from '../types/ecommerce';

interface HomeDataResponse {
  banners: HomepageBanner[];
  featured: Product[];
  newArrivals: Product[];
  bestSellers: Product[];
  trending: Product[];
}

export function HomePage() {
  useDocumentTitle('Heritage Vastra — Tradition Woven Into Elegance');

  const [data, setData] = useState<HomeDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCraftId, setActiveCraftId] = useState<CraftMotifId>('mirror-work');
  const [activeShowcaseTab, setActiveShowcaseTab] = useState<
    'featured' | 'newArrivals' | 'bestSellers' | 'trending'
  >('featured');

  const loadHome = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<HomeDataResponse>('/storefront/home');
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load storefront catalogue from API.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadHome();
  }, []);

  const heroBanner = data?.banners.find((b) => b.placement === 'hero');
  const promoBanner = data?.banners.find((b) => b.placement === 'promo');
  const activeCraft = CRAFT_STORIES.find((c) => c.id === activeCraftId) ?? CRAFT_STORIES[0];

  const craftImageMap: Record<CraftMotifId, string> = {
    'mirror-work': '/images/details/patchwork-mirror-detail.webp',
    bandhani: '/images/chaniya-choli/08-umbrella-cut.webp',
    ajrakh: '/images/details/kutchi-zari-flatlay-detail.webp',
    'gota-patti': '/images/chaniya-choli/15-gota-patti.webp',
  };

  const tabProducts = data ? data[activeShowcaseTab] : [];

  return (
    <>
      {/* 1. 16:9 Editorial Hero Banner */}
      <section className="relative overflow-hidden border-b border-border bg-ivory py-10 sm:py-14 lg:py-16">
        <Container>
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-antique-gold/40 bg-paper px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-maroon">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-antique-gold" />
                <span>Indian Ethnic Fashion House</span>
              </div>

              <BlurText
                as="h1"
                text={heroBanner?.title ?? 'Tradition Woven Into Elegance.'}
                animateImmediately
                animateBy="words"
                delay={50}
                className="hv-display-hero mt-5 font-medium text-charcoal"
              />

              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-ivory sm:text-lg">
                {heroBanner?.subtitle ??
                  'Discover sixteen distinctive Chaniya Choli silhouettes, tailored Traditional Jackets, and heirloom-inspired Jewellery crafted for festive elegance.'}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  to={heroBanner?.ctaHref ?? '/shop'}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-maroon bg-maroon px-7 py-3 text-sm font-medium tracking-wide text-paper shadow-[0_6px_18px_-8px_rgba(67,19,29,0.55)] transition-colors hover:border-maroon-dark hover:bg-maroon-dark"
                >
                  <span>{heroBanner?.ctaLabel ?? 'Explore Collections'}</span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>

                <Link
                  to="/shop?category=chaniya-choli"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border bg-paper px-6 py-3 text-sm font-medium text-charcoal transition-colors hover:border-antique-gold hover:text-maroon"
                >
                  16 Chaniya Choli Styles
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative overflow-hidden rounded-[28px] border border-antique-gold/35 bg-paper p-2.5 shadow-[0_22px_48px_-18px_rgba(37,33,31,0.16)] sm:p-3">
                <div className="aspect-video overflow-hidden rounded-[20px] bg-ivory">
                  <img
                    src={heroBanner?.imageUrl ?? '/images/banners/hero-main.webp'}
                    alt={
                      heroBanner?.imageAlt ??
                      'Indian model wearing a regal deep maroon and antique gold Gujarati Chaniya Choli in a sandstone heritage courtyard'
                    }
                    fetchPriority="high"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="hv-glass-overlay mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-maroon">
                      Festive Couture Edit
                    </p>
                    <p className="font-serif text-lg font-medium text-charcoal">
                      Chaniya Choli &middot; Traditional Jackets &middot; Jewellery
                    </p>
                  </div>
                  <Link
                    to="/shop"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon underline decoration-antique-gold underline-offset-4"
                  >
                    <span>Shop Full Catalogue</span>
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 2. Bento Grid — Shop by Category */}
      <section className="py-14 sm:py-18">
        <Container>
          <EditorialReveal>
            <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
                  Curated Architecture
                </p>
                <h2 className="hv-display-section mt-2 font-medium text-charcoal">
                  Shop by Category
                </h2>
              </div>
              <Link
                to="/shop"
                className="text-xs font-semibold uppercase tracking-[0.16em] text-maroon underline decoration-antique-gold underline-offset-4"
              >
                Browse All Products
              </Link>
            </div>
          </EditorialReveal>

          <div className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <EditorialReveal className="lg:col-span-7">
              <SpotlightCard className="flex h-full flex-col justify-between rounded-3xl border border-border bg-paper p-5 shadow-[0_10px_30px_-12px_rgba(37,33,31,0.08)] sm:p-7">
                <div className="relative z-10 grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
                  <div className="md:col-span-6">
                    <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-ivory">
                      <img
                        src="/images/chaniya-choli/08-umbrella-cut.webp"
                        alt="Deep wine-maroon silk Umbrella Cut Chaniya Choli studio fashion portrait"
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-6">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-maroon">
                      <Layers aria-hidden="true" className="h-3.5 w-3.5" />
                      16 Distinctive Styles
                    </span>
                    <h3 className="mt-2 font-serif text-3xl font-medium text-charcoal">
                      Chaniya Choli
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      Explore all 16 styles—from Kutchi Mirror Work, Bandhani, Patchwork, and Ajrakh
                      to Ruffle, Peplum, Cape, Gota Patti, and Zari Work.
                    </p>
                    <ul className="mt-4 flex flex-wrap gap-1.5">
                      {CHANIYA_CHOLI_STYLES.slice(0, 6).map((style) => (
                        <li key={style.id}>
                          <Link
                            to={`/shop?category=chaniya-choli&style=${style.slug}-chaniya-choli`}
                            className="inline-block rounded-full border border-border bg-ivory px-3 py-1 text-xs text-charcoal transition-colors hover:border-maroon hover:text-maroon"
                          >
                            {style.name.replace(' Chaniya Choli', '')}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-6">
                      <Link
                        to="/shop?category=chaniya-choli"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-maroon bg-maroon px-6 py-2.5 text-xs font-medium tracking-wide text-paper transition-colors hover:bg-maroon-dark"
                      >
                        <span>Shop Chaniya Choli</span>
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            </EditorialReveal>

            <div className="flex flex-col gap-6 lg:col-span-5">
              <EditorialReveal delay={0.08} className="flex-1">
                <SpotlightCard className="flex h-full flex-col justify-between rounded-3xl border border-border bg-paper p-5 shadow-[0_10px_30px_-12px_rgba(37,33,31,0.08)] sm:p-6">
                  <div className="relative z-10 grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-center">
                    <div className="sm:col-span-5">
                      <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-ivory">
                        <img
                          src="/images/jackets/01-embroidered-traditional.webp"
                          alt="Embroidered deep maroon silk traditional jacket studio portrait"
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-7">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-maroon">
                        Tailored Layering
                      </p>
                      <h3 className="mt-1.5 font-serif text-2xl font-medium text-charcoal">
                        Traditional Jackets
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">
                        Embroidered, Kutchi mirror-work, Bandhani, Nehru, and Indo-Western ethnic
                        jackets.
                      </p>
                      <Link
                        to="/shop?category=traditional-jackets"
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-maroon underline decoration-antique-gold underline-offset-4"
                      >
                        <span>Shop Jackets</span>
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </SpotlightCard>
              </EditorialReveal>

              <EditorialReveal delay={0.14} className="flex-1">
                <SpotlightCard className="flex h-full flex-col justify-between rounded-3xl border border-border bg-paper p-5 shadow-[0_10px_30px_-12px_rgba(37,33,31,0.08)] sm:p-6">
                  <div className="relative z-10 grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-center">
                    <div className="sm:col-span-5">
                      <div className="aspect-square overflow-hidden rounded-2xl bg-ivory">
                        <img
                          src="/images/jewellery/01-kundan-necklace.webp"
                          alt="Bridal Kundan and uncut polki choker necklace with pearl drops"
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-7">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-maroon">
                        Heirloom Adornments
                      </p>
                      <h3 className="mt-1.5 font-serif text-2xl font-medium text-charcoal">
                        Traditional Jewellery
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">
                        Kundan chokers, oxidised silver, chandbali earrings, maang tikka, and
                        handcrafted bangles.
                      </p>
                      <Link
                        to="/shop?category=traditional-jewellery"
                        className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-maroon underline decoration-antique-gold underline-offset-4"
                      >
                        <span>Shop Jewellery</span>
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </SpotlightCard>
              </EditorialReveal>
            </div>
          </div>
        </Container>
      </section>

      {/* 3. Featured / New Arrivals / Best Sellers / Trending Live Catalogue Grid */}
      <section className="border-t border-border bg-paper/60 py-14 sm:py-18">
        <Container>
          <div className="flex flex-col justify-between gap-5 border-b border-border pb-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
                Live Storefront Catalogue
              </p>
              <h2 className="hv-display-section mt-2 font-medium text-charcoal">
                Curated Highlights
              </h2>
            </div>

            <div
              role="group"
              aria-label="Filter highlighted collections"
              className="hv-neumorphic-tray inline-flex flex-wrap gap-1 rounded-full p-1.5"
            >
              {(
                [
                  ['featured', 'Featured'],
                  ['newArrivals', 'New Arrivals'],
                  ['bestSellers', 'Best Sellers'],
                  ['trending', 'Trending'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={activeShowcaseTab === key}
                  onClick={() => setActiveShowcaseTab(key)}
                  className={`min-h-[36px] rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                    activeShowcaseTab === key
                      ? 'bg-paper text-maroon shadow-sm'
                      : 'text-muted-ivory hover:text-charcoal'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8">
            {loading && <CollectionGridSkeleton count={4} />}

            {!loading && error && (
              <ErrorState
                title="PostgreSQL catalogue unavailable"
                description={`${error}. Once DATABASE_URL is configured in backend/.env and seed data is loaded, live products appear here automatically.`}
                onRetry={() => void loadHome()}
              />
            )}

            {!loading && !error && tabProducts.length === 0 && (
              <EmptyState
                title="No products in this highlight yet"
                description="Publish products from the Admin Panel or run the database seed script to populate this section."
                actionLabel="Explore Shop"
                onAction={() => {
                  window.location.assign('/shop');
                }}
              />
            )}

            {!loading && !error && tabProducts.length > 0 && (
              <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {tabProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    square={product.category?.slug === 'traditional-jewellery'}
                  />
                ))}
              </div>
            )}
          </div>
        </Container>
      </section>

      {/* 4. Traditional Craft Stories & Tactile Selector */}
      <section id="craft-stories" className="border-y border-border bg-paper py-14 sm:py-18">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
                Artisanal Heritage
              </p>
              <h2 className="hv-display-section mt-2 font-medium text-charcoal">
                Traditional Craft Stories
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
                Inspect our core regional craft expressions across embroidered silks, geometric
                block prints, and metallic gota finishing.
              </p>

              <div
                role="group"
                aria-label="Select craft story"
                className="mt-6 grid grid-cols-2 gap-3"
              >
                {CRAFT_STORIES.map((story) => {
                  const isSelected = story.id === activeCraftId;
                  return (
                    <button
                      key={story.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setActiveCraftId(story.id)}
                      className={`hv-tactile-stitch flex min-h-[76px] flex-col items-start justify-between rounded-2xl border p-4 text-left transition-all ${
                        isSelected
                          ? 'border-maroon bg-maroon text-paper shadow-md'
                          : 'border-border bg-ivory text-charcoal hover:border-antique-gold'
                      }`}
                    >
                      <span className="flex w-full items-center justify-between gap-2">
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-3.5 rounded-full border border-paper/60"
                          style={{ backgroundColor: story.accentHex }}
                        />
                        <span
                          className={`text-[10px] uppercase tracking-[0.16em] ${
                            isSelected ? 'text-ivory/80' : 'text-muted-ivory'
                          }`}
                        >
                          {story.eyebrow}
                        </span>
                      </span>
                      <span className="mt-2 font-serif text-lg font-medium leading-tight">
                        {story.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 rounded-2xl border border-border bg-ivory/75 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-maroon">
                  <Compass aria-hidden="true" className="h-4 w-4" />
                  <span>{activeCraft.eyebrow}</span>
                </div>
                <h3 className="mt-2 font-serif text-2xl font-medium text-charcoal">
                  {activeCraft.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-ivory">
                  {activeCraft.summary}
                </p>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="mx-auto max-w-lg rounded-3xl border border-border bg-ivory p-3 shadow-sm">
                <div className="aspect-[4/5] overflow-hidden rounded-2xl">
                  <img
                    src={craftImageMap[activeCraft.id]}
                    alt={`${activeCraft.title} textile detail`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 5. Promotional Craft Edit Banner (16:9) & Lookbook Gallery */}
      <section className="py-14 sm:py-18">
        <Container>
          <div className="overflow-hidden rounded-3xl border border-border bg-paper shadow-[0_14px_38px_-16px_rgba(37,33,31,0.12)]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="aspect-video lg:col-span-7 lg:aspect-auto">
                <img
                  src={promoBanner?.imageUrl ?? '/images/banners/banner-craft-edit.webp'}
                  alt={
                    promoBanner?.imageAlt ??
                    'Flat-lay showcase of Kutchi embroidered silk fabrics, zari borders, and kundan jewellery'
                  }
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-5">
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
                  <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-antique-gold" />
                  Editorial Lookbook
                </span>
                <h2 className="hv-display-section mt-3 font-medium text-charcoal">
                  {promoBanner?.title ?? 'The Festive Craft Edit'}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {promoBanner?.subtitle ??
                    'Complete your celebration look by pairing hand-embroidered Chaniya Cholis with tailored jackets and heirloom Kundan sets.'}
                </p>
                <div className="mt-6">
                  <Link
                    to={promoBanner?.ctaHref ?? '/shop'}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-maroon px-6 py-2.5 text-xs font-medium tracking-wide text-paper transition-colors hover:bg-maroon-dark"
                  >
                    <span>{promoBanner?.ctaLabel ?? 'Shop Festive Pairings'}</span>
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Editorial Lookbook Grid */}
          <div className="mt-14">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
                  @heritagevastra
                </p>
                <h2 className="font-serif text-3xl font-medium text-charcoal">
                  As Styled in the Studio
                </h2>
              </div>
              <p className="text-xs text-muted">
                Photorealistic studio &amp; courtyard lookbook frames
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                {
                  src: '/images/chaniya-choli/03-patchwork.webp',
                  alt: 'Patchwork Chaniya Choli look',
                },
                {
                  src: '/images/chaniya-choli/13-frill-work.webp',
                  alt: 'Frill Work Chaniya Choli look',
                },
                {
                  src: '/images/chaniya-choli/14-floral-print.webp',
                  alt: 'Floral Print Chaniya Choli look',
                },
                { src: '/images/jackets/02-kutchi-mirror.webp', alt: 'Kutchi mirror jacket look' },
                { src: '/images/jewellery/04-maang-tikka.webp', alt: 'Kundan maang tikka detail' },
                {
                  src: '/images/jewellery/05-bangles-bracelets.webp',
                  alt: 'Meenakari kundan bangles',
                },
              ].map((frame) => (
                <Link
                  key={frame.src}
                  to="/shop"
                  className="group aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-paper"
                >
                  <img
                    src={frame.src}
                    alt={frame.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                  />
                </Link>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
