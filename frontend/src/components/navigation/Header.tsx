import { ChevronDown, Heart, Menu, Search, Shield, ShoppingBag, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { CHANIYA_CHOLI_STYLES } from '../../data/brandCatalogue';
import { Container } from '../layout/Container';

export interface HeaderProps {
  onOpenSearch: () => void;
  onOpenMobileMenu: () => void;
  mobileMenuOpen: boolean;
}

export function Header({ onOpenSearch, onOpenMobileMenu, mobileMenuOpen }: HeaderProps) {
  const { user, cart, wishlist, currency, setCurrency } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const megaMenuRef = useRef<HTMLDivElement>(null);

  const bagCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!megaMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (megaMenuRef.current && !megaMenuRef.current.contains(event.target as Node)) {
        setMegaMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMegaMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [megaMenuOpen]);

  const styleGroups = [
    {
      label: 'Heritage Craft',
      items: CHANIYA_CHOLI_STYLES.filter((s) => s.silhouetteGroup === 'Heritage Craft'),
    },
    {
      label: 'Structured & Layered',
      items: CHANIYA_CHOLI_STYLES.filter((s) => s.silhouetteGroup === 'Structured & Layered'),
    },
    {
      label: 'Contemporary Drape',
      items: CHANIYA_CHOLI_STYLES.filter((s) => s.silhouetteGroup === 'Contemporary Drape'),
    },
  ];

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled ? 'hv-liquid-glass-scrolled border-b border-antique-gold/25' : 'hv-liquid-glass'
      }`}
    >
      <Container className="flex h-[74px] items-center justify-between gap-3">
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-transparent text-charcoal transition-colors hover:border-border hover:bg-paper"
          >
            <Menu aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <Link
          to="/"
          className="group flex flex-col items-center lg:items-start"
          aria-label="Heritage Vastra Home"
        >
          <span className="font-serif text-xl font-semibold tracking-[0.14em] text-charcoal transition-colors group-hover:text-maroon sm:text-2xl">
            HERITAGE VASTRA
          </span>
          <span className="hidden text-[10px] tracking-[0.22em] text-muted uppercase sm:block">
            Tradition Woven Into Elegance
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden lg:flex lg:items-center lg:gap-6">
          <NavLink
            to="/shop"
            className={({ isActive }) =>
              `inline-flex min-h-[44px] items-center text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
                isActive
                  ? 'text-maroon underline decoration-antique-gold underline-offset-8'
                  : 'text-charcoal hover:text-maroon'
              }`
            }
          >
            Shop All
          </NavLink>

          <div ref={megaMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setMegaMenuOpen((prev) => !prev)}
              aria-expanded={megaMenuOpen}
              aria-controls="hv-chaniya-choli-menu"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-charcoal transition-colors hover:text-maroon"
            >
              <span>Chaniya Choli</span>
              <ChevronDown
                aria-hidden="true"
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  megaMenuOpen ? 'rotate-180 text-maroon' : ''
                }`}
              />
            </button>

            {megaMenuOpen && (
              <div
                id="hv-chaniya-choli-menu"
                className="hv-glass-overlay absolute top-full left-1/2 mt-3 w-[min(90vw,680px)] -translate-x-1/2 rounded-2xl p-6"
              >
                <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                      Flagship Collection
                    </p>
                    <p className="font-serif text-xl font-medium text-charcoal">
                      16 Chaniya Choli Styles
                    </p>
                  </div>
                  <Link
                    to="/shop?category=chaniya-choli"
                    onClick={() => setMegaMenuOpen(false)}
                    className="text-xs font-medium text-maroon underline decoration-antique-gold underline-offset-4 hover:text-maroon-dark"
                  >
                    Shop all 16 styles
                  </Link>
                </div>
                <div className="grid grid-cols-3 gap-6">
                  {styleGroups.map((group) => (
                    <div key={group.label}>
                      <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                        {group.label}
                      </h2>
                      <ul className="mt-2.5 space-y-1.5">
                        {group.items.map((style) => (
                          <li key={style.id}>
                            <Link
                              to={`/shop?category=chaniya-choli&style=${style.slug}-chaniya-choli`}
                              onClick={() => setMegaMenuOpen(false)}
                              className="block rounded-md py-1 text-xs text-charcoal transition-colors hover:text-maroon"
                            >
                              {style.name.replace(' Chaniya Choli', '')}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <NavLink
            to="/shop?category=traditional-jackets"
            className="inline-flex min-h-[44px] items-center text-xs font-medium uppercase tracking-[0.16em] text-charcoal transition-colors hover:text-maroon"
          >
            Jackets
          </NavLink>

          <NavLink
            to="/shop?category=traditional-jewellery"
            className="inline-flex min-h-[44px] items-center text-xs font-medium uppercase tracking-[0.16em] text-charcoal transition-colors hover:text-maroon"
          >
            Jewellery
          </NavLink>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          {/* Currency Toggle */}
          <button
            type="button"
            onClick={() => setCurrency(currency === 'INR' ? 'GBP' : 'INR')}
            aria-label={`Switch display currency (currently ${currency})`}
            className="hidden min-h-[34px] items-center rounded-full border border-border bg-paper px-2.5 text-[11px] font-semibold text-charcoal transition-colors hover:border-antique-gold sm:inline-flex"
          >
            {currency === 'INR' ? 'INR ₹' : 'GBP £'}
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search collections and styles"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-charcoal transition-colors hover:bg-paper hover:text-maroon"
          >
            <Search aria-hidden="true" className="h-[18px] w-[18px]" />
          </button>

          {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && (
            <Link
              to={user.role === 'SUPER_ADMIN' ? '/super-admin' : '/admin'}
              aria-label="Open administrative console"
              className="hidden h-10 items-center gap-1.5 rounded-full border border-maroon/30 bg-paper px-3 text-xs font-medium text-maroon transition-colors hover:bg-maroon hover:text-paper md:inline-flex"
            >
              <Shield aria-hidden="true" className="h-3.5 w-3.5" />
              <span>{user.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin'}</span>
            </Link>
          )}

          <Link
            to={user ? '/account' : '/login'}
            aria-label={user ? 'Customer account' : 'Sign in'}
            className="hidden h-11 w-11 items-center justify-center rounded-full text-charcoal transition-colors hover:bg-paper hover:text-maroon sm:inline-flex"
          >
            <User aria-hidden="true" className="h-[18px] w-[18px]" />
          </Link>

          <Link
            to="/wishlist"
            aria-label={`Wishlist (${wishlist.length} items)`}
            className="relative hidden h-11 w-11 items-center justify-center rounded-full text-charcoal transition-colors hover:bg-paper hover:text-maroon sm:inline-flex"
          >
            <Heart aria-hidden="true" className="h-[18px] w-[18px]" />
            {wishlist.length > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-maroon px-1 text-[10px] font-semibold text-paper">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label={`Shopping bag (${bagCount} items)`}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-charcoal transition-colors hover:bg-paper hover:text-maroon"
          >
            <ShoppingBag aria-hidden="true" className="h-[18px] w-[18px]" />
            {bagCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-maroon px-1 text-[10px] font-semibold text-paper">
                {bagCount}
              </span>
            )}
          </Link>
        </div>
      </Container>
    </header>
  );
}
