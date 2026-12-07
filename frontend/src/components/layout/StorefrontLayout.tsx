import { Info, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { AnnouncementBar } from '../navigation/AnnouncementBar';
import { Footer } from '../navigation/Footer';
import { Header } from '../navigation/Header';
import { NavigationDrawer } from '../navigation/NavigationDrawer';
import { SearchDialog } from '../navigation/SearchDialog';

export function StorefrontLayout({ children }: { children: ReactNode }) {
  const { toastMessage, clearToast } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-dvh flex-col bg-ivory text-charcoal">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <AnnouncementBar />

      <Header
        onOpenSearch={() => setSearchOpen(true)}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        mobileMenuOpen={mobileMenuOpen}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>

      <Footer />

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <NavigationDrawer open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex justify-end sm:left-auto sm:max-w-md"
      >
        {toastMessage && (
          <div
            role="status"
            className="hv-glass-overlay pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3 text-xs text-charcoal shadow-lg"
          >
            <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-maroon" />
            <p className="leading-relaxed">{toastMessage}</p>
            <button
              type="button"
              onClick={clearToast}
              aria-label="Dismiss notification"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted hover:bg-ivory hover:text-charcoal"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
