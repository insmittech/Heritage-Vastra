import { ChevronRight, Shield, User, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../context/StoreContext';
import { CHANIYA_CHOLI_STYLES, COLLECTIONS } from '../../data/brandCatalogue';

export interface NavigationDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function NavigationDrawer({ open, onClose }: NavigationDrawerProps) {
  const { user } = useStore();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      closeButtonRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Mobile navigation drawer"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-0 h-dvh max-h-none w-[min(22rem,88dvw)] max-w-none border-r border-border bg-paper p-0 text-charcoal shadow-2xl"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="font-serif text-xl font-semibold tracking-wider text-charcoal">
              HERITAGE VASTRA
            </p>
            <p className="text-[11px] text-muted">Tradition Woven Into Elegance</p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-charcoal transition-colors hover:border-maroon hover:text-maroon"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-6">
          <ul className="space-y-1">
            <li>
              <Link
                to="/"
                onClick={onClose}
                className="flex min-h-[44px] items-center justify-between rounded-xl px-3 py-2 text-base font-medium text-charcoal hover:bg-ivory"
              >
                Home
              </Link>
            </li>
            <li>
              <Link
                to="/shop"
                onClick={onClose}
                className="flex min-h-[44px] items-center justify-between rounded-xl px-3 py-2 text-base font-medium text-charcoal hover:bg-ivory"
              >
                Shop All
              </Link>
            </li>
            {COLLECTIONS.map((collection) => (
              <li key={collection.id}>
                <Link
                  to={`/shop?category=${collection.slug}`}
                  onClick={onClose}
                  className="flex min-h-[44px] items-center justify-between rounded-xl px-3 py-2 text-base font-medium text-charcoal hover:bg-ivory"
                >
                  <span>{collection.name}</span>
                  <ChevronRight aria-hidden="true" className="h-4 w-4 text-muted" />
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/wishlist"
                onClick={onClose}
                className="flex min-h-[44px] items-center justify-between rounded-xl px-3 py-2 text-base font-medium text-charcoal hover:bg-ivory"
              >
                Wishlist
              </Link>
            </li>
            <li>
              <Link
                to={user ? '/account' : '/login'}
                onClick={onClose}
                className="flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-base font-medium text-charcoal hover:bg-ivory"
              >
                <User aria-hidden="true" className="h-4 w-4" />
                <span>{user ? 'My Account & Orders' : 'Sign In / Register'}</span>
              </Link>
            </li>
            {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && (
              <li>
                <Link
                  to={user.role === 'SUPER_ADMIN' ? '/super-admin' : '/admin'}
                  onClick={onClose}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-base font-medium text-maroon hover:bg-ivory"
                >
                  <Shield aria-hidden="true" className="h-4 w-4" />
                  <span>{user.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin Dashboard'}</span>
                </Link>
              </li>
            )}
          </ul>

          <div className="mt-7 border-t border-border pt-5">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
              16 Chaniya Choli Styles
            </p>
            <ul className="mt-2.5 grid grid-cols-1 gap-1">
              {CHANIYA_CHOLI_STYLES.map((style) => (
                <li key={style.id}>
                  <Link
                    to={`/shop?category=chaniya-choli&style=${style.slug}-chaniya-choli`}
                    onClick={onClose}
                    className="block rounded-lg px-3 py-2 text-xs text-muted transition-colors hover:bg-ivory hover:text-maroon"
                  >
                    {style.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>
    </dialog>
  );
}
