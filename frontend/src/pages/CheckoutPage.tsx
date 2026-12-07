import { CheckCircle2, CreditCard, Lock, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../components/feedback/StateDisplay';
import { Button } from '../components/forms/Button';
import { Input } from '../components/forms/Field';
import { Container } from '../components/layout/Container';
import { useStore } from '../context/StoreContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatPrice } from '../lib/format';
import { apiRequest } from '../services/apiClient';
import type { Address, Order } from '../types/ecommerce';

interface CheckoutResponse {
  order: Order;
  paymentIntent: {
    provider: string;
    providerReference: string;
    testMode: boolean;
  };
}

export function CheckoutPage() {
  useDocumentTitle('Checkout — Heritage Vastra');
  const navigate = useNavigate();
  const { user, cart, currency, refreshCart, showToast } = useStore();

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [guestEmail, setGuestEmail] = useState(user?.email ?? '');
  const [shippingMethod, setShippingMethod] = useState<'STANDARD' | 'EXPRESS'>('STANDARD');
  const [paymentMethod, setPaymentMethod] = useState<'CARD' | 'UPI' | 'WALLET'>('CARD');
  const [address, setAddress] = useState({
    recipient: user?.name ?? '',
    line1: '',
    line2: '',
    city: '',
    region: '',
    postalCode: '',
    country: 'India',
    phone: user?.phone ?? '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setGuestEmail(user.email);
      apiRequest<{ addresses: Address[] }>('/me/addresses')
        .then((res) => {
          setSavedAddresses(res.addresses);
          const def = res.addresses.find((a) => a.isDefault) ?? res.addresses[0];
          if (def) {
            setAddress({
              recipient: def.recipient,
              line1: def.line1,
              line2: def.line2 ?? '',
              city: def.city,
              region: def.region ?? '',
              postalCode: def.postalCode ?? '',
              country: def.country,
              phone: def.phone,
            });
          }
        })
        .catch(() => {});
    }
  }, [user]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest<CheckoutResponse>('/checkout/session', {
        method: 'POST',
        body: JSON.stringify({
          guestEmail: user ? undefined : guestEmail,
          shippingMethod,
          paymentMethod,
          address,
        }),
      });
      await refreshCart();
      navigate(
        `/checkout/confirm?order=${encodeURIComponent(
          res.order.orderNumber
        )}&ref=${encodeURIComponent(res.paymentIntent.providerReference)}&email=${encodeURIComponent(
          user?.email ?? guestEmail
        )}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Checkout failed.';
      setError(msg);
      showToast(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <section className="py-16">
        <Container narrow>
          <EmptyState
            title="No items in your bag for checkout"
            description="Add an item to your shopping bag before starting checkout."
            actionLabel="Browse Shop"
            onAction={() => navigate('/shop')}
          />
        </Container>
      </section>
    );
  }

  const expressFee = shippingMethod === 'EXPRESS' ? 49900 : 0;
  const projectedTotal = cart.totals.totalMinor - cart.totals.shippingMinor + expressFee;

  return (
    <section className="py-12 sm:py-16">
      <Container>
        <div className="mb-8 flex items-center justify-between border-b border-border pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
              Server-Verified Checkout
            </p>
            <h1 className="hv-display-section mt-1 font-medium text-charcoal">
              Delivery &amp; Payment
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Lock aria-hidden="true" className="h-3.5 w-3.5 text-maroon" />
            Tokenised Payment Gateway (Test Mode)
          </span>
        </div>

        <form
          onSubmit={(e) => void handlePlaceOrder(e)}
          className="grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          <div className="space-y-6 lg:col-span-7">
            {/* Step 1: Contact */}
            <div className="rounded-3xl border border-border bg-paper p-6">
              <h2 className="font-serif text-2xl font-medium">1. Customer Information</h2>
              {user ? (
                <p className="mt-2 text-sm text-muted">
                  Signed in as <strong className="text-charcoal">{user.name}</strong> ({user.email})
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  <Input
                    label="Guest Email for Order & Tracking Updates"
                    type="email"
                    required
                    autoComplete="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                  />
                  <p className="text-xs text-muted">
                    Or{' '}
                    <Link to="/login" className="font-semibold text-maroon underline">
                      sign in to your account
                    </Link>{' '}
                    to use saved addresses.
                  </p>
                </div>
              )}
            </div>

            {/* Step 2: Delivery Address */}
            <div className="rounded-3xl border border-border bg-paper p-6">
              <h2 className="font-serif text-2xl font-medium">2. Delivery Address</h2>
              {savedAddresses.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() =>
                        setAddress({
                          recipient: addr.recipient,
                          line1: addr.line1,
                          line2: addr.line2 ?? '',
                          city: addr.city,
                          region: addr.region ?? '',
                          postalCode: addr.postalCode ?? '',
                          country: addr.country,
                          phone: addr.phone,
                        })
                      }
                      className="rounded-full border border-border bg-ivory px-3.5 py-1.5 text-xs font-medium hover:border-maroon"
                    >
                      Use {addr.label || addr.city}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Input
                    label="Recipient Full Name"
                    required
                    autoComplete="name"
                    value={address.recipient}
                    onChange={(e) => setAddress((a) => ({ ...a, recipient: e.target.value }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="Address Line 1"
                    required
                    autoComplete="address-line1"
                    value={address.line1}
                    onChange={(e) => setAddress((a) => ({ ...a, line1: e.target.value }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="Address Line 2 (Optional)"
                    autoComplete="address-line2"
                    value={address.line2}
                    onChange={(e) => setAddress((a) => ({ ...a, line2: e.target.value }))}
                  />
                </div>
                <Input
                  label="City"
                  required
                  autoComplete="address-level2"
                  value={address.city}
                  onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))}
                />
                <Input
                  label="State / Region"
                  autoComplete="address-level1"
                  value={address.region}
                  onChange={(e) => setAddress((a) => ({ ...a, region: e.target.value }))}
                />
                <Input
                  label="Postal / PIN Code"
                  autoComplete="postal-code"
                  value={address.postalCode}
                  onChange={(e) => setAddress((a) => ({ ...a, postalCode: e.target.value }))}
                />
                <Input
                  label="Country"
                  required
                  autoComplete="country-name"
                  value={address.country}
                  onChange={(e) => setAddress((a) => ({ ...a, country: e.target.value }))}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Phone Number"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={address.phone}
                    onChange={(e) => setAddress((a) => ({ ...a, phone: e.target.value }))}
                  />
                </div>
              </div>
            </div>

            {/* Step 3: Shipping & Payment Method */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="rounded-3xl border border-border bg-paper p-6">
                <h2 className="font-serif text-xl font-medium">3. Shipping Method</h2>
                <div className="mt-3 space-y-2 text-xs">
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border p-3">
                    <span className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="shippingMethod"
                        checked={shippingMethod === 'STANDARD'}
                        onChange={() => setShippingMethod('STANDARD')}
                        className="accent-maroon"
                      />
                      <span>Standard Insured</span>
                    </span>
                    <span className="font-semibold">
                      {cart.totals.shippingMinor === 0
                        ? 'Free'
                        : formatPrice(cart.totals.shippingMinor, currency)}
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border p-3">
                    <span className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="shippingMethod"
                        checked={shippingMethod === 'EXPRESS'}
                        onChange={() => setShippingMethod('EXPRESS')}
                        className="accent-maroon"
                      />
                      <span>Express Courier</span>
                    </span>
                    <span className="font-semibold">{formatPrice(49900, currency)}</span>
                  </label>
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-paper p-6">
                <h2 className="font-serif text-xl font-medium">4. Payment Method</h2>
                <div className="mt-3 space-y-2 text-xs">
                  {(['CARD', 'UPI', 'WALLET'] as const).map((method) => (
                    <label
                      key={method}
                      className="flex cursor-pointer items-center gap-2 rounded-xl border border-border p-3"
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                        className="accent-maroon"
                      />
                      <CreditCard aria-hidden="true" className="h-3.5 w-3.5 text-maroon" />
                      <span>
                        {method === 'CARD'
                          ? 'Credit / Debit Card (Hosted)'
                          : method === 'UPI'
                            ? 'UPI / Instant Pay'
                            : 'Digital Wallet'}
                      </span>
                    </label>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-muted">
                  Card details are never stored on Heritage Vastra servers.
                </p>
              </div>
            </div>
          </div>

          {/* Step 4: Order Summary */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-3xl border border-border bg-paper p-6">
              <h2 className="font-serif text-2xl font-medium">Order Summary</h2>
              <ul className="mt-4 divide-y divide-border/70">
                {cart.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-charcoal">{item.product.name}</p>
                      <p className="text-muted">
                        Qty {item.quantity} &middot; {item.variant.size ?? 'Standard'}
                      </p>
                    </div>
                    <span className="font-semibold">
                      {formatPrice(item.lineTotalMinor, currency)}
                    </span>
                  </li>
                ))}
              </ul>

              <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">Subtotal</dt>
                  <dd>{formatPrice(cart.totals.subtotalMinor, currency)}</dd>
                </div>
                {cart.totals.discountMinor > 0 && (
                  <div className="flex justify-between text-success">
                    <dt>Discount ({cart.coupon?.code})</dt>
                    <dd>&minus;{formatPrice(cart.totals.discountMinor, currency)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted">Shipping</dt>
                  <dd>
                    {shippingMethod === 'EXPRESS'
                      ? formatPrice(49900, currency)
                      : cart.totals.shippingMinor === 0
                        ? 'Complimentary'
                        : formatPrice(cart.totals.shippingMinor, currency)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Tax</dt>
                  <dd>{formatPrice(cart.totals.taxMinor, currency)}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
                  <dt>Server-Calculated Total</dt>
                  <dd>{formatPrice(projectedTotal, currency)}</dd>
                </div>
              </dl>

              {error && (
                <p role="alert" className="mt-4 rounded-xl bg-error/10 p-3 text-xs text-error">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                className="mt-6 w-full"
              >
                Place Order &amp; Continue to Payment
              </Button>
            </div>
          </aside>
        </form>
      </Container>
    </section>
  );
}

export function PaymentConfirmPage() {
  useDocumentTitle('Payment Confirmation — Heritage Vastra');
  const [params] = useSearchParams();
  const orderNumber = params.get('order') ?? '';
  const providerReference = params.get('ref') ?? '';
  const email = params.get('email') ?? '';
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<'PENDING' | 'SUCCEEDED' | 'FAILED'>('PENDING');

  const simulateWebhook = async (outcome: 'SUCCEEDED' | 'FAILED') => {
    setProcessing(true);
    try {
      await apiRequest('/payments/test-confirm', {
        method: 'POST',
        body: JSON.stringify({ providerReference, outcome }),
      });
      setResult(outcome);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <section className="py-16">
      <Container narrow>
        <div className="rounded-3xl border border-border bg-paper p-8 text-center">
          {result === 'PENDING' && (
            <>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
                Hosted Test-Mode Gateway
              </p>
              <h1 className="hv-display-section mt-2 font-medium text-charcoal">
                Confirm Payment for {orderNumber}
              </h1>
              <p className="mt-2 text-sm text-muted">
                Payment reference: <code>{providerReference}</code>. Choose an outcome below to
                dispatch a cryptographically signed, idempotent payment webhook.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Button
                  variant="primary"
                  size="lg"
                  loading={processing}
                  onClick={() => void simulateWebhook('SUCCEEDED')}
                >
                  Authorize Test Payment (Success)
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  loading={processing}
                  onClick={() => void simulateWebhook('FAILED')}
                >
                  Simulate Payment Failure
                </Button>
              </div>
            </>
          )}

          {result === 'SUCCEEDED' && (
            <>
              <CheckCircle2 aria-hidden="true" className="mx-auto h-12 w-12 text-success" />
              <h1 className="hv-display-section mt-4 font-medium text-charcoal">
                Order Confirmed — {orderNumber}
              </h1>
              <p className="mt-2 text-sm text-muted">
                Payment has been verified via signed webhook and your order is now confirmed.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link
                  to={`/account/orders/${orderNumber}?email=${encodeURIComponent(email)}`}
                  className="inline-flex min-h-[44px] items-center rounded-full bg-maroon px-6 text-sm font-medium text-paper"
                >
                  Track Order &amp; Invoice
                </Link>
                <Link
                  to="/shop"
                  className="inline-flex min-h-[44px] items-center rounded-full border border-border px-6 text-sm font-medium"
                >
                  Continue Shopping
                </Link>
              </div>
            </>
          )}

          {result === 'FAILED' && (
            <>
              <ShieldAlert aria-hidden="true" className="mx-auto h-12 w-12 text-error" />
              <h1 className="hv-display-section mt-4 font-medium text-charcoal">
                Payment Failed — {orderNumber}
              </h1>
              <p className="mt-2 text-sm text-muted">
                Your order was not marked paid and reserved inventory has been restored.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link
                  to="/shop"
                  className="inline-flex min-h-[44px] items-center rounded-full bg-maroon px-6 text-sm font-medium text-paper"
                >
                  Return to Shop
                </Link>
              </div>
            </>
          )}
        </div>
      </Container>
    </section>
  );
}
