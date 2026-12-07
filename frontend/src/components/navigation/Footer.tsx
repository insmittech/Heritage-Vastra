import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { COLLECTIONS } from '../../data/brandCatalogue';
import { apiRequest } from '../../services/apiClient';
import { Button } from '../forms/Button';
import { Checkbox, Input } from '../forms/Field';
import { Container } from '../layout/Container';

export function Footer() {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [consentError, setConsentError] = useState<string | undefined>(undefined);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validateEmail = (value: string): string | undefined => {
    const trimmed = value.trim();
    if (!trimmed) return 'Please enter an email address.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Please enter a valid email address.';
    return undefined;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEmailTouched(true);
    const nextEmailError = validateEmail(email);
    const nextConsentError = consent
      ? undefined
      : 'Please confirm your consent to receive release updates.';

    setEmailError(nextEmailError);
    setConsentError(nextConsentError);
    if (nextEmailError || nextConsentError) return;

    setSubmitting(true);
    try {
      await apiRequest('/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), consent: true }),
      });
      setSubmittedEmail(email.trim());
      setEmail('');
      setConsent(false);
      setEmailTouched(false);
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : 'Unable to subscribe right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-border bg-paper text-charcoal">
      <Container className="py-14 sm:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <Link to="/" className="inline-block">
              <span className="font-serif text-2xl font-semibold tracking-[0.14em] text-charcoal">
                HERITAGE VASTRA
              </span>
            </Link>
            <p className="mt-2 font-serif text-lg italic text-maroon">
              Tradition Woven Into Elegance.
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              A luxury Indian ethnic-fashion storefront dedicated to Chaniya Choli, Traditional
              Jackets, and Traditional Jewellery.
            </p>
          </div>

          <div className="lg:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal">
              Collections
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <Link to="/shop" className="transition-colors hover:text-maroon">
                  Shop All
                </Link>
              </li>
              {COLLECTIONS.map((collection) => (
                <li key={collection.id}>
                  <Link
                    to={`/shop?category=${collection.slug}`}
                    className="transition-colors hover:text-maroon"
                  >
                    {collection.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal">
              Customer Care
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <Link to="/account" className="transition-colors hover:text-maroon">
                  My Orders &amp; Tracking
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="transition-colors hover:text-maroon">
                  Wishlist
                </Link>
              </li>
              <li>
                <Link to="/cart" className="transition-colors hover:text-maroon">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link to="/status" className="transition-colors hover:text-maroon">
                  System Status
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal">
              Newsletter &amp; New Drops
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Subscribe with consent for seasonal Chaniya Choli drops and archival craft notes.
            </p>

            {submittedEmail ? (
              <div
                role="status"
                className="mt-4 flex items-start gap-3 rounded-2xl border border-success/30 bg-ivory p-4 text-sm text-charcoal"
              >
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                <div>
                  <p className="font-medium">Subscribed to Heritage Vastra</p>
                  <p className="mt-1 text-xs text-muted">
                    {submittedEmail} has been added to our seasonal release list.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedEmail(null)}
                    className="mt-2 text-xs font-medium text-maroon underline underline-offset-4"
                  >
                    Subscribe another email
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-4 space-y-3.5">
                <Input
                  label="Email address"
                  type="email"
                  name="newsletter_email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  error={emailError}
                  onBlur={() => {
                    setEmailTouched(true);
                    setEmailError(validateEmail(email));
                  }}
                  onChange={(event) => {
                    const nextVal = event.target.value;
                    setEmail(nextVal);
                    if (emailTouched && emailError) {
                      setEmailError(validateEmail(nextVal));
                    }
                  }}
                  required
                />

                <Checkbox
                  name="newsletter_consent"
                  checked={consent}
                  error={consentError}
                  onChange={(event) => {
                    setConsent(event.target.checked);
                    if (event.target.checked) setConsentError(undefined);
                  }}
                  label="I consent to receive Heritage Vastra editorial updates."
                />

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={submitting}
                  className="w-full sm:w-auto"
                >
                  Subscribe
                </Button>
              </form>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 text-xs text-muted sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Heritage Vastra. Tradition Woven Into Elegance.</p>
          <p>Protected by server-authoritative pricing, inventory locks &amp; signed webhooks.</p>
        </div>
      </Container>
    </footer>
  );
}
