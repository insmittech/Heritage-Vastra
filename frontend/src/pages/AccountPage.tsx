import { Bell, CheckCircle2, FileText, LogOut, MapPin, Package, Star, Truck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { EmptyState, ErrorState } from '../components/feedback/StateDisplay';
import { Button } from '../components/forms/Button';
import { Input } from '../components/forms/Field';
import { Container } from '../components/layout/Container';
import { useStore } from '../context/StoreContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatOrderStatus, formatPrice, ORDER_TIMELINE_STEPS } from '../lib/format';
import { apiRequest } from '../services/apiClient';
import type { Address, Order, Review } from '../types/ecommerce';

export function AccountPage() {
  useDocumentTitle('My Account — Heritage Vastra');
  const navigate = useNavigate();
  const { user, authLoading, currency, logout, refreshAuth, showToast } = useStore();

  const [tab, setTab] = useState<'orders' | 'profile' | 'addresses' | 'reviews' | 'support'>(
    'orders'
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; title: string; message: string; read: boolean; createdAt: string }>
  >([]);

  const [profileForm, setProfileForm] = useState({ name: '', phone: '' });
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    recipient: '',
    line1: '',
    city: '',
    postalCode: '',
    country: 'India',
    phone: '',
  });
  const [supportForm, setSupportForm] = useState({ subject: '', message: '', orderRef: '' });

  const loadAccountData = useCallback(async () => {
    if (!user) return;
    setProfileForm({ name: user.name, phone: user.phone ?? '' });
    const [oRes, aRes, rRes, nRes] = await Promise.all([
      apiRequest<{ orders: Order[] }>('/orders'),
      apiRequest<{ addresses: Address[] }>('/me/addresses'),
      apiRequest<{ reviews: Review[] }>('/me/reviews'),
      apiRequest<{
        notifications: Array<{
          id: string;
          title: string;
          message: string;
          read: boolean;
          createdAt: string;
        }>;
      }>('/me/notifications'),
    ]);
    setOrders(oRes.orders);
    setAddresses(aRes.addresses);
    setReviews(rRes.reviews);
    setNotifications(nRes.notifications);
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }
    void loadAccountData();
  }, [authLoading, user, navigate, loadAccountData]);

  if (!user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/me', {
      method: 'PATCH',
      body: JSON.stringify(profileForm),
    });
    await refreshAuth();
    showToast('Profile updated.');
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/me/addresses', {
      method: 'POST',
      body: JSON.stringify(newAddress),
    });
    setNewAddress({
      label: 'Home',
      recipient: '',
      line1: '',
      city: '',
      postalCode: '',
      country: 'India',
      phone: '',
    });
    showToast('Saved address added.');
    await loadAccountData();
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/support', {
      method: 'POST',
      body: JSON.stringify({
        email: user.email,
        ...supportForm,
      }),
    });
    setSupportForm({ subject: '', message: '', orderRef: '' });
    showToast('Support ticket submitted. Our team will respond shortly.');
  };

  return (
    <section className="py-10 sm:py-14">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
              Customer Account
            </p>
            <h1 className="hv-display-section mt-1 font-medium text-charcoal">
              Welcome, {user.name}
            </h1>
            <p className="text-xs text-muted">{user.email}</p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void logout().then(() => navigate('/'));
            }}
          >
            <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </Button>
        </div>

        {/* Notifications Strip */}
        {notifications.length > 0 && (
          <div className="mt-6 rounded-2xl border border-antique-gold/35 bg-paper p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-maroon">
              <Bell aria-hidden="true" className="h-4 w-4" />
              <span>Recent Notifications</span>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs">
              {notifications.slice(0, 3).map((n) => (
                <li key={n.id} className="flex items-center justify-between gap-2 text-charcoal">
                  <span>
                    <strong>{n.title}:</strong> {n.message}
                  </span>
                  <span className="shrink-0 text-muted">
                    {new Date(n.createdAt).toLocaleDateString()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Sidebar */}
          <aside className="lg:col-span-3">
            <nav
              aria-label="Account sections"
              className="space-y-1 rounded-2xl border border-border bg-paper p-3"
            >
              {(
                [
                  ['orders', 'My Orders & Tracking'],
                  ['profile', 'Profile Details'],
                  ['addresses', 'Saved Addresses'],
                  ['reviews', 'My Reviews'],
                  ['support', 'Help & Support'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`flex min-h-[42px] w-full items-center rounded-xl px-3.5 text-left text-xs font-medium transition-colors ${
                    tab === key ? 'bg-maroon text-paper' : 'text-charcoal hover:bg-ivory'
                  }`}
                >
                  {label}
                </button>
              ))}
              <Link
                to="/wishlist"
                className="flex min-h-[42px] w-full items-center rounded-xl px-3.5 text-xs font-medium text-charcoal hover:bg-ivory"
              >
                My Wishlist
              </Link>
            </nav>
          </aside>

          {/* Main Content */}
          <div className="lg:col-span-9">
            {tab === 'orders' && (
              <div className="space-y-4">
                <h2 className="font-serif text-2xl font-medium">My Orders</h2>
                {orders.length === 0 ? (
                  <EmptyState
                    title="No orders yet"
                    description="Once you place an order, real-time tracking and invoices will appear here."
                    actionLabel="Explore Shop"
                    onAction={() => navigate('/shop')}
                  />
                ) : (
                  orders.map((order) => (
                    <article
                      key={order.id}
                      className="rounded-2xl border border-border bg-paper p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 text-xs">
                        <div>
                          <span className="font-semibold text-charcoal">
                            Order {order.orderNumber}
                          </span>
                          <span className="ml-3 text-muted">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-ivory px-3 py-1 font-medium text-maroon">
                            {formatOrderStatus(order.status)}
                          </span>
                          <span className="font-semibold">
                            {formatPrice(order.totalMinor, currency)}
                          </span>
                        </div>
                      </div>

                      <ul className="mt-3 space-y-2">
                        {order.items.map((item) => (
                          <li key={item.id} className="flex items-center gap-3 text-xs">
                            {item.imageSnapshot && (
                              <img
                                src={item.imageSnapshot}
                                alt={item.productNameSnapshot}
                                className="h-14 w-12 rounded-lg object-cover"
                              />
                            )}
                            <div>
                              <p className="font-medium text-charcoal">
                                {item.productNameSnapshot}
                              </p>
                              <p className="text-muted">
                                Qty {item.quantity} &middot; {item.variantLabelSnapshot}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-4 flex flex-wrap gap-3">
                        <Link
                          to={`/account/orders/${order.orderNumber}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-maroon px-4 text-xs font-medium text-paper"
                        >
                          <Truck aria-hidden="true" className="h-3.5 w-3.5" />
                          Track Order &amp; Invoice
                        </Link>
                      </div>
                    </article>
                  ))
                )}
              </div>
            )}

            {tab === 'profile' && (
              <form
                onSubmit={(e) => void handleSaveProfile(e)}
                className="max-w-lg space-y-4 rounded-2xl border border-border bg-paper p-6"
              >
                <h2 className="font-serif text-2xl font-medium">Profile Details</h2>
                <Input
                  label="Full Name"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                />
                <Button type="submit" size="md">
                  Save Changes
                </Button>
              </form>
            )}

            {tab === 'addresses' && (
              <div className="space-y-6">
                <h2 className="font-serif text-2xl font-medium">Saved Addresses</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="rounded-2xl border border-border bg-paper p-4 text-xs"
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span className="inline-flex items-center gap-1 text-maroon">
                          <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                          {addr.label || 'Saved Address'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void apiRequest(`/me/addresses/${addr.id}`, { method: 'DELETE' }).then(
                              loadAccountData
                            )
                          }
                          className="text-error underline"
                        >
                          Delete
                        </button>
                      </div>
                      <p className="mt-2 font-medium text-charcoal">{addr.recipient}</p>
                      <p className="text-muted">
                        {addr.line1}, {addr.city} {addr.postalCode}, {addr.country}
                      </p>
                      <p className="mt-1 text-muted">{addr.phone}</p>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => void handleAddAddress(e)}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-paper p-5 sm:grid-cols-2"
                >
                  <h3 className="font-serif text-xl font-medium sm:col-span-2">Add New Address</h3>
                  <Input
                    label="Label"
                    value={newAddress.label}
                    onChange={(e) => setNewAddress((a) => ({ ...a, label: e.target.value }))}
                  />
                  <Input
                    label="Recipient"
                    required
                    value={newAddress.recipient}
                    onChange={(e) => setNewAddress((a) => ({ ...a, recipient: e.target.value }))}
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="Street Address"
                      required
                      value={newAddress.line1}
                      onChange={(e) => setNewAddress((a) => ({ ...a, line1: e.target.value }))}
                    />
                  </div>
                  <Input
                    label="City"
                    required
                    value={newAddress.city}
                    onChange={(e) => setNewAddress((a) => ({ ...a, city: e.target.value }))}
                  />
                  <Input
                    label="Postal Code"
                    value={newAddress.postalCode}
                    onChange={(e) => setNewAddress((a) => ({ ...a, postalCode: e.target.value }))}
                  />
                  <Input
                    label="Country"
                    required
                    value={newAddress.country}
                    onChange={(e) => setNewAddress((a) => ({ ...a, country: e.target.value }))}
                  />
                  <Input
                    label="Phone"
                    required
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress((a) => ({ ...a, phone: e.target.value }))}
                  />
                  <div className="sm:col-span-2">
                    <Button type="submit" size="sm">
                      Save Address
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {tab === 'reviews' && (
              <div className="space-y-4">
                <h2 className="font-serif text-2xl font-medium">My Reviews</h2>
                {reviews.length === 0 ? (
                  <EmptyState
                    title="No reviews written yet"
                    description="After an order is delivered, you can submit verified reviews with photographs on the product page."
                  />
                ) : (
                  reviews.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-border bg-paper p-4 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-charcoal">{r.product?.name}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-maroon">
                          <Star className="h-3.5 w-3.5 fill-antique-gold text-antique-gold" />
                          {r.rating}/5
                        </span>
                      </div>
                      <p className="mt-1 font-medium">{r.title}</p>
                      <p className="mt-1 text-muted">{r.body}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'support' && (
              <form
                onSubmit={(e) => void handleSupportSubmit(e)}
                className="max-w-xl space-y-4 rounded-2xl border border-border bg-paper p-6"
              >
                <h2 className="font-serif text-2xl font-medium">Customer Support Request</h2>
                <Input
                  label="Subject"
                  required
                  value={supportForm.subject}
                  onChange={(e) => setSupportForm((s) => ({ ...s, subject: e.target.value }))}
                />
                <Input
                  label="Order Number (Optional)"
                  value={supportForm.orderRef}
                  onChange={(e) => setSupportForm((s) => ({ ...s, orderRef: e.target.value }))}
                />
                <div>
                  <label htmlFor="support-msg" className="block text-sm font-medium">
                    Message
                  </label>
                  <textarea
                    id="support-msg"
                    required
                    minLength={10}
                    rows={4}
                    value={supportForm.message}
                    onChange={(e) => setSupportForm((s) => ({ ...s, message: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-border bg-ivory p-3 text-sm"
                  />
                </div>
                <Button type="submit" size="md">
                  Submit Support Ticket
                </Button>
              </form>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}

export function OrderTrackingPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const [searchParams] = useSearchParams();
  const guestEmail = searchParams.get('email') ?? '';
  const { currency, showToast } = useStore();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useDocumentTitle(`Order ${orderNumber ?? ''} — Heritage Vastra`);

  const fetchOrder = useCallback(async () => {
    if (!orderNumber) return;
    setLoading(true);
    setError(null);
    try {
      const qs = guestEmail ? `?email=${encodeURIComponent(guestEmail)}` : '';
      const res = await apiRequest<{ order: Order }>(`/orders/${orderNumber}${qs}`);
      setOrder(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load order.');
    } finally {
      setLoading(false);
    }
  }, [orderNumber, guestEmail]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  if (loading) {
    return (
      <section className="py-12">
        <Container narrow>
          <div className="hv-skeleton h-56 rounded-3xl" />
        </Container>
      </section>
    );
  }

  if (error || !order) {
    return (
      <section className="py-14">
        <Container narrow>
          <ErrorState
            title="Order details unavailable"
            description={error ?? 'Order not found.'}
            onRetry={() => void fetchOrder()}
          />
        </Container>
      </section>
    );
  }

  const currentStepIdx = ORDER_TIMELINE_STEPS.findIndex((s) => s.status === order.status);

  const handleCancelOrder = async () => {
    try {
      await apiRequest(`/orders/${order.orderNumber}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Customer requested cancellation' }),
      });
      showToast('Order cancelled and stock restored.');
      await fetchOrder();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not cancel order.');
    }
  };

  const handleReturnOrder = async () => {
    try {
      await apiRequest(`/orders/${order.orderNumber}/return`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Size / fit exchange requested' }),
      });
      showToast('Return request submitted.');
      await fetchOrder();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not request return.');
    }
  };

  return (
    <section className="py-12 sm:py-16">
      <Container narrow>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
              Live Order Tracking
            </p>
            <h1 className="hv-display-section mt-1 font-medium text-charcoal">
              Order {order.orderNumber}
            </h1>
            <p className="text-xs text-muted">
              Placed {new Date(order.createdAt).toLocaleString()} &middot; Payment:{' '}
              <strong>{order.paymentStatus}</strong>
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <FileText aria-hidden="true" className="h-3.5 w-3.5" />
            Print / Save Invoice
          </Button>
        </div>

        {/* Visual 7-Step Order Tracking Timeline */}
        <div className="mt-8 rounded-3xl border border-border bg-paper p-6">
          <h2 className="font-serif text-xl font-medium">Fulfilment Progress</h2>
          <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-7">
            {ORDER_TIMELINE_STEPS.map((step, idx) => {
              const reached = currentStepIdx >= idx;
              return (
                <li
                  key={step.status}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs sm:flex-col sm:text-center ${
                    reached
                      ? 'border-maroon bg-maroon/8 font-semibold text-maroon'
                      : 'border-border bg-ivory/50 text-muted'
                  }`}
                >
                  <CheckCircle2
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 ${reached ? 'text-maroon' : 'text-border'}`}
                  />
                  <span>{step.label}</span>
                </li>
              );
            })}
          </ol>

          {order.shipments.length > 0 && (
            <div className="mt-5 rounded-2xl border border-antique-gold/40 bg-ivory p-4 text-xs">
              {order.shipments.map((sh) => (
                <div key={sh.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <Package aria-hidden="true" className="mr-1.5 inline h-4 w-4 text-maroon" />
                    <strong>{sh.courierName}</strong> &middot; Tracking:{' '}
                    <code>{sh.trackingNumber}</code>
                  </span>
                  {sh.trackingUrl && (
                    <a
                      href={sh.trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-maroon underline"
                    >
                      Track with Courier
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Real Status History Log */}
          <ul className="mt-5 space-y-2 border-t border-border pt-4 text-xs">
            {order.statusHistory.map((h) => (
              <li key={h.id} className="flex justify-between gap-3">
                <span>
                  <strong>{formatOrderStatus(h.status)}:</strong> {h.note}
                </span>
                <span className="shrink-0 text-muted">
                  {new Date(h.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Order Items & Actions */}
        <div className="mt-6 rounded-3xl border border-border bg-paper p-6">
          <h2 className="font-serif text-xl font-medium">Items &amp; Summary</h2>
          <ul className="mt-4 divide-y divide-border/70">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                <div>
                  <p className="font-medium text-charcoal">{item.productNameSnapshot}</p>
                  <p className="text-muted">
                    Qty {item.quantity} &middot; {item.variantLabelSnapshot}
                  </p>
                </div>
                <span className="font-semibold">
                  {formatPrice(item.unitPriceMinor * item.quantity, currency)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
            <div className="flex gap-2">
              {['ORDER_PLACED', 'PAYMENT_CONFIRMED', 'ORDER_PROCESSING', 'PACKED'].includes(
                order.status
              ) && (
                <Button variant="outline" size="sm" onClick={() => void handleCancelOrder()}>
                  Request Cancellation
                </Button>
              )}
              {order.status === 'DELIVERED' && (
                <Button variant="secondary" size="sm" onClick={() => void handleReturnOrder()}>
                  Request Return
                </Button>
              )}
            </div>
            <p className="text-base font-semibold">
              Total: {formatPrice(order.totalMinor, currency)}
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
