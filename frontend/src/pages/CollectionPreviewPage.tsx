import { ArrowLeft, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { TextilePlaceholderArtwork } from '../components/artwork/TextilePlaceholderArtwork';
import { EmptyState } from '../components/feedback/StateDisplay';
import { Container } from '../components/layout/Container';
import { CHANIYA_CHOLI_STYLES, COLLECTIONS } from '../data/brandCatalogue';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import type { ChaniyaCholiStyle } from '../types/catalogue';

type GroupFilter = 'All' | ChaniyaCholiStyle['silhouetteGroup'];

export function CollectionPreviewPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('All');

  const collection = COLLECTIONS.find((c) => c.slug === slug);
  const selectedStyleSlug = searchParams.get('style');

  useDocumentTitle(
    collection ? `${collection.name} — Heritage Vastra` : 'Collection Not Found — Heritage Vastra'
  );

  const filteredStyles = useMemo(() => {
    if (groupFilter === 'All') return CHANIYA_CHOLI_STYLES;
    return CHANIYA_CHOLI_STYLES.filter((s) => s.silhouetteGroup === groupFilter);
  }, [groupFilter]);

  if (!collection) {
    return (
      <section className="py-16">
        <Container narrow>
          <EmptyState
            title="Collection not found"
            description="Please choose one of Heritage Vastra's three primary collections: Chaniya Choli, Traditional Jackets, or Traditional Jewellery."
            actionLabel="Return to home"
            onAction={() => {
              window.location.assign('/');
            }}
          />
        </Container>
      </section>
    );
  }

  return (
    <section className="py-12 sm:py-16">
      <Container>
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-2 text-xs text-muted-ivory">
            <li>
              <Link to="/" className="inline-flex items-center gap-1 hover:text-maroon">
                <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-charcoal">
              {collection.name}
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 gap-8 border-b border-border pb-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
              {collection.styleCountLabel} &middot; Phase 1 Shell
            </p>
            <h1 className="hv-display-hero mt-2 font-medium text-charcoal">{collection.name}</h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-ivory">
              {collection.description}
            </p>

            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-antique-gold/40 bg-paper p-4 text-xs leading-relaxed text-charcoal">
              <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-maroon" />
              <p>
                <strong>Phase 1 Boundary:</strong> Authentic studio photography, SKUs, variant
                sizing, and verified prices will be introduced in Phase 2 &amp; Phase 3.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="mx-auto max-w-sm rounded-3xl border border-border bg-paper p-3 shadow-sm">
              <TextilePlaceholderArtwork
                motif={collection.motif}
                badgeText={collection.placeholderLabel}
                aspectClass="aspect-[4/3.5]"
                className="rounded-2xl"
              />
            </div>
          </div>
        </div>

        {collection.id === 'chaniya-choli' ? (
          <div className="mt-10">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-serif text-2xl font-medium text-charcoal sm:text-3xl">
                  16 Confirmed Style Categories
                </h2>
                <p className="mt-1 text-xs text-muted-ivory">
                  Taxonomy defined in the Product Requirements Document.
                </p>
              </div>

              <div
                role="group"
                aria-label="Filter by silhouette group"
                className="flex flex-wrap gap-2"
              >
                {(
                  ['All', 'Heritage Craft', 'Structured & Layered', 'Contemporary Drape'] as const
                ).map((group) => {
                  const active = groupFilter === group;
                  return (
                    <button
                      key={group}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setGroupFilter(group)}
                      className={`min-h-[38px] rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-maroon bg-maroon text-paper'
                          : 'border-border bg-paper text-charcoal hover:border-antique-gold'
                      }`}
                    >
                      {group}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {filteredStyles.map((style) => {
                const isHighlighted = selectedStyleSlug === style.slug;
                return (
                  <article
                    key={style.id}
                    className={`flex flex-col overflow-hidden rounded-2xl border bg-paper p-2.5 transition-all ${
                      isHighlighted
                        ? 'border-maroon ring-2 ring-maroon/20'
                        : 'border-border hover:border-antique-gold'
                    }`}
                  >
                    <TextilePlaceholderArtwork
                      motif={style.motifPreview}
                      badgeText="Placeholder Visual"
                      aspectClass="aspect-[4/4.6]"
                      className="rounded-xl"
                    />
                    <div className="flex flex-1 flex-col justify-between px-1 pt-3 pb-1">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                          {style.silhouetteGroup}
                        </p>
                        <h3 className="mt-1 font-serif text-lg leading-snug font-medium text-charcoal">
                          {style.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSearchParams({ style: style.slug })}
                        className="mt-3 text-left text-xs font-medium text-maroon underline decoration-antique-gold underline-offset-4"
                      >
                        {isHighlighted ? 'Selected style shell' : 'Focus style'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-10">
            <EmptyState
              title={`${collection.name} catalogue awaits Phase 2`}
              description="Subcategories, verified materials, and authentic product imagery will appear here once supplied and seeded."
              actionLabel="Browse 16 Chaniya Choli styles"
              onAction={() => {
                window.location.assign('/collections/chaniya-choli');
              }}
            />
          </div>
        )}
      </Container>
    </section>
  );
}
