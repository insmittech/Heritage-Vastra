import { X } from 'lucide-react';
import { useState } from 'react';
import { Container } from '../layout/Container';

export function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Store announcement"
      className="border-b border-antique-gold/25 bg-maroon-dark text-paper"
    >
      <Container className="flex min-h-[38px] items-center justify-between gap-4 py-1.5 text-xs">
        <span className="hidden sm:inline-block sm:w-8" aria-hidden="true" />
        <p className="text-center font-normal tracking-wide text-ivory/95">
          Heritage Vastra &middot; Tradition Woven Into Elegance &middot; Brand Shell Preview
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ivory/80 transition-colors hover:bg-paper/10 hover:text-paper"
        >
          <X aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </Container>
    </div>
  );
}
