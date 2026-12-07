import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { CHANIYA_CHOLI_STYLES, COLLECTIONS } from '../../data/brandCatalogue';
import { formatPrice } from '../../lib/format';
import { apiRequest } from '../../services/apiClient';
import type { Product } from '../../types/ecommerce';
import { EmptyState } from '../feedback/StateDisplay';

export interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SearchDialog({ open, onClose }: SearchDialogProps) {
  const navigate = useNavigate();
  const { currency } = useStore();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pressedOutsideRef = useRef(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const q = query.trim();
    if (!open || !q) {
      setResults([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const data = await apiRequest<{ products: Product[] }>(
          `/products?q=${encodeURIComponent(q)}&limit=6`
        );
        setResults(data.products);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => window.clearTimeout(timer);
  }, [query, open]);

  const normalizedQuery = query.trim().toLowerCase();
  const matchingStyles = normalizedQuery
    ? CHANIYA_CHOLI_STYLES.filter((s) => s.name.toLowerCase().includes(normalizedQuery))
    : CHANIYA_CHOLI_STYLES.slice(0, 8);

  const isOutsideDialog = (
    event: React.PointerEvent<HTMLDialogElement>,
    dialog: HTMLDialogElement
  ) => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="hv-search-dialog-title"
      onClose={() => {
        setQuery('');
        onClose();
      }}
      onPointerDown={(event) => {
        if (dialogRef.current) {
          pressedOutsideRef.current = isOutsideDialog(event, dialogRef.current);
        }
      }}
      onPointerUp={(event) => {
        if (
          dialogRef.current &&
          pressedOutsideRef.current &&
          isOutsideDialog(event, dialogRef.current)
        ) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="hv-glass-overlay mx-auto mt-14 w-[min(92vw,760px)] rounded-3xl p-0 text-charcoal open:block"
    >
      <div className="p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
              Catalogue Search
            </p>
            <h1
              id="hv-search-dialog-title"
              className="font-serif text-2xl font-medium text-charcoal"
            >
              Search Heritage Vastra
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-paper text-charcoal transition-colors hover:border-maroon hover:text-maroon"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div role="search" className="mt-5">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (query.trim()) {
                onClose();
                navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
              }
            }}
            className="relative flex items-center gap-2"
          >
            <label htmlFor="hv-global-search" className="visually-hidden">
              Search Heritage Vastra products, SKUs, and styles
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 h-4 w-4 text-muted"
            />
            <input
              ref={inputRef}
              id="hv-global-search"
              name="q"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search Bandhani, Mirror Work, Jackets, Kundan, SKU..."
              autoComplete="off"
              className="min-h-[48px] w-full rounded-full border border-border bg-paper py-2.5 pr-4 pl-11 text-base text-charcoal placeholder:text-muted focus-visible:border-maroon"
            />
          </form>
        </div>

        <div className="mt-6 max-h-[55dvh] overflow-y-auto pr-1">
          {loading && <p className="text-xs text-muted">Searching catalogue...</p>}

          {normalizedQuery && !loading && results.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                  Matching Products
                </h2>
                <Link
                  to={`/shop?q=${encodeURIComponent(query.trim())}`}
                  onClick={onClose}
                  className="text-xs font-medium text-maroon underline underline-offset-4"
                >
                  View all results
                </Link>
              </div>
              <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {results.map((product) => (
                  <li key={product.id}>
                    <Link
                      to={`/product/${product.slug}`}
                      onClick={onClose}
                      className="flex items-center gap-3 rounded-xl border border-border bg-paper p-2.5 transition-colors hover:border-antique-gold"
                    >
                      {product.images[0] && (
                        <img
                          src={product.images[0].url}
                          alt={product.images[0].altText}
                          className="h-14 w-12 rounded-lg object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-charcoal">{product.name}</p>
                        <p className="text-xs font-semibold text-maroon">
                          {formatPrice(
                            product.discountPriceMinor ?? product.regularPriceMinor,
                            currency
                          )}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {normalizedQuery && !loading && results.length === 0 && matchingStyles.length === 0 ? (
            <EmptyState
              title="No matching products found"
              description={`No catalogue items or styles matched "${query}". Try searching Bandhani, Gota Patti, Jackets, or Kundan.`}
              actionLabel="Browse full shop"
              onAction={() => {
                onClose();
                navigate('/shop');
              }}
            />
          ) : (
            <div className="space-y-6">
              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                  Collections
                </h2>
                <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {COLLECTIONS.map((collection) => (
                    <li key={collection.id}>
                      <Link
                        to={`/shop?category=${collection.slug}`}
                        onClick={onClose}
                        className="flex items-center justify-between rounded-xl border border-border bg-paper px-3.5 py-2.5 text-sm font-medium text-charcoal transition-colors hover:border-antique-gold hover:text-maroon"
                      >
                        <span>{collection.name}</span>
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {matchingStyles.length > 0 && (
                <div>
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                    Chaniya Choli Styles
                  </h2>
                  <ul className="mt-2.5 flex flex-wrap gap-2">
                    {matchingStyles.map((style) => (
                      <li key={style.id}>
                        <Link
                          to={`/shop?category=chaniya-choli&style=${style.slug}-chaniya-choli`}
                          onClick={onClose}
                          className="inline-flex items-center rounded-full border border-border bg-paper px-3.5 py-1.5 text-xs font-medium text-charcoal transition-colors hover:border-maroon hover:bg-maroon/5 hover:text-maroon"
                        >
                          {style.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
