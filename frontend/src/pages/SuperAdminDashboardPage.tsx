import {
  Activity,
  Download,
  FileSpreadsheet,
  Lock,
  RefreshCw,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorState } from '../components/feedback/StateDisplay';
import { Button } from '../components/forms/Button';
import { Input } from '../components/forms/Field';
import { Container } from '../components/layout/Container';
import { useStore } from '../context/StoreContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatPrice } from '../lib/format';
import { apiRequest } from '../services/apiClient';

type SuperTab = 'overview' | 'admins' | 'payments' | 'reports' | 'audit' | 'settings';

export function SuperAdminDashboardPage() {
  useDocumentTitle('Super Admin Console — Heritage Vastra');
  const navigate = useNavigate();
  const { user, authLoading, currency, showToast } = useStore();

  const [tab, setTab] = useState<SuperTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<{
    summary: {
      totalRevenueMinor: number;
      totalOrders: number;
      totalCustomers: number;
      totalAdmins: number;
      pendingRefunds: number;
    };
    availablePermissions: string[];
  } | null>(null);

  const [admins, setAdmins] = useState<
    Array<{
      id: string;
      name: string;
      email: string;
      role: string;
      status: string;
      customPermissions: string[] | null;
    }>
  >([]);
  const [payments, setPayments] = useState<
    Array<{
      id: string;
      provider: string;
      providerReference: string;
      amountMinor: number;
      status: string;
      order: { id: string; orderNumber: string; status: string };
    }>
  >([]);
  const [auditLogs, setAuditLogs] = useState<
    Array<{
      id: string;
      action: string;
      entityType: string;
      entityId: string | null;
      createdAt: string;
      actor: { name: string; email: string };
    }>
  >([]);
  const [settings, setSettings] = useState<Record<string, Record<string, unknown>>>({});
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '' });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, ad, py, au, st] = await Promise.all([
        apiRequest<typeof overview>('/super-admin/overview'),
        apiRequest<{ admins: typeof admins }>('/super-admin/admins'),
        apiRequest<{ payments: typeof payments }>('/super-admin/payments'),
        apiRequest<{ logs: typeof auditLogs }>('/super-admin/audit-logs'),
        apiRequest<{ settings: Record<string, Record<string, unknown>> }>('/super-admin/settings'),
      ]);
      setOverview(ov);
      setAdmins(ad.admins);
      setPayments(py.payments);
      setAuditLogs(au.logs);
      setSettings(st.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Super Admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'SUPER_ADMIN')) {
      navigate('/login');
      return;
    }
    if (user?.role === 'SUPER_ADMIN') {
      void loadAll();
    }
  }, [authLoading, user, navigate, loadAll]);

  if (!user || user.role !== 'SUPER_ADMIN') {
    return null;
  }

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/super-admin/admins', {
        method: 'POST',
        body: JSON.stringify(newAdmin),
      });
      setNewAdmin({ name: '', email: '', password: '' });
      showToast('Administrator created securely.');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create admin.');
    }
  };

  const handleSaveSetting = async (key: 'storefront' | 'shipping' | 'payment') => {
    try {
      await apiRequest(`/super-admin/settings/${key}`, {
        method: 'PUT',
        body: JSON.stringify(settings[key] ?? {}),
      });
      showToast(`${key} settings saved.`);
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update settings.');
    }
  };

  const navItems: Array<{ id: SuperTab; label: string; icon: typeof Shield }> = [
    { id: 'overview', label: 'Overview', icon: Shield },
    { id: 'admins', label: 'Admin Management', icon: Users },
    { id: 'payments', label: 'Payments & Refunds', icon: RefreshCw },
    { id: 'reports', label: 'Sales Reports', icon: FileSpreadsheet },
    { id: 'audit', label: 'Audit Logs', icon: Activity },
    { id: 'settings', label: 'System Settings', icon: Settings },
  ];

  return (
    <section className="py-8 sm:py-12">
      <Container>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
              <Lock aria-hidden="true" className="h-3.5 w-3.5" />
              Owner Control Plane
            </p>
            <h1 className="hv-display-section mt-1 font-medium text-charcoal">
              Super Admin Dashboard
            </h1>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/admin')}>
            Switch to Store Admin Panel
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <nav
              aria-label="Super Admin sections"
              className="space-y-1 rounded-2xl border border-border bg-paper p-3"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3.5 text-left text-xs font-medium transition-colors ${
                      tab === item.id ? 'bg-maroon text-paper' : 'text-charcoal hover:bg-ivory'
                    }`}
                  >
                    <Icon aria-hidden="true" className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <div className="lg:col-span-9">
            {loading && <div className="hv-skeleton h-64 rounded-3xl" />}

            {!loading && error && (
              <ErrorState
                title="Super Admin Error"
                description={error}
                onRetry={() => void loadAll()}
              />
            )}

            {!loading && !error && tab === 'overview' && overview && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-border bg-paper p-5">
                  <p className="text-xs text-muted">Total Gross Revenue</p>
                  <p className="mt-1 font-serif text-3xl font-semibold">
                    {formatPrice(overview.summary.totalRevenueMinor, currency)}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-paper p-5">
                  <p className="text-xs text-muted">Total Orders</p>
                  <p className="mt-1 font-serif text-3xl font-semibold">
                    {overview.summary.totalOrders}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-paper p-5">
                  <p className="text-xs text-muted">Total Customers</p>
                  <p className="mt-1 font-serif text-3xl font-semibold">
                    {overview.summary.totalCustomers}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-paper p-5">
                  <p className="text-xs text-muted">Administrators</p>
                  <p className="mt-1 font-serif text-3xl font-semibold">
                    {overview.summary.totalAdmins}
                  </p>
                </div>
                <div className="rounded-2xl border border-border bg-paper p-5">
                  <p className="text-xs text-muted">Pending Return/Refunds</p>
                  <p className="mt-1 font-serif text-3xl font-semibold text-maroon">
                    {overview.summary.pendingRefunds}
                  </p>
                </div>
              </div>
            )}

            {!loading && tab === 'admins' && (
              <div className="space-y-6">
                <form
                  onSubmit={(e) => void handleCreateAdmin(e)}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-paper p-5 sm:grid-cols-4"
                >
                  <h2 className="font-serif text-xl font-medium sm:col-span-4">
                    Provision New Administrator
                  </h2>
                  <Input
                    label="Full Name"
                    required
                    value={newAdmin.name}
                    onChange={(e) => setNewAdmin((a) => ({ ...a, name: e.target.value }))}
                  />
                  <Input
                    label="Email"
                    type="email"
                    required
                    value={newAdmin.email}
                    onChange={(e) => setNewAdmin((a) => ({ ...a, email: e.target.value }))}
                  />
                  <Input
                    label="Password (10+ chars)"
                    type="password"
                    required
                    minLength={10}
                    value={newAdmin.password}
                    onChange={(e) => setNewAdmin((a) => ({ ...a, password: e.target.value }))}
                  />
                  <div className="flex items-end">
                    <Button type="submit" size="md" className="w-full">
                      Create Admin
                    </Button>
                  </div>
                </form>

                <div className="space-y-3">
                  {admins.map((ad) => (
                    <div
                      key={ad.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-paper p-4 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-charcoal">
                          {ad.name} ({ad.role})
                        </p>
                        <p className="text-muted">
                          {ad.email} &middot; Status: <strong>{ad.status}</strong>
                        </p>
                      </div>
                      {ad.role === 'ADMIN' && (
                        <div className="flex gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              void apiRequest(`/super-admin/admins/${ad.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  status: ad.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                                }),
                              }).then(loadAll)
                            }
                          >
                            {ad.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              void apiRequest(`/super-admin/admins/${ad.id}`, {
                                method: 'DELETE',
                              }).then(loadAll)
                            }
                          >
                            Deactivate
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!loading && tab === 'payments' && (
              <div className="space-y-3">
                <h2 className="font-serif text-2xl font-medium">Payments &amp; Refunds</h2>
                {payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-paper p-4 text-xs"
                  >
                    <div>
                      <p className="font-semibold">
                        Order {p.order.orderNumber} &middot; {formatPrice(p.amountMinor, currency)}
                      </p>
                      <p className="text-muted">
                        Provider: {p.provider} &middot; Ref: <code>{p.providerReference}</code>{' '}
                        &middot; <strong>{p.status}</strong>
                      </p>
                    </div>
                    {p.status === 'SUCCEEDED' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const reason = window.prompt('Refund reason:');
                          if (!reason) return;
                          void apiRequest(`/super-admin/orders/${p.order.id}/refund`, {
                            method: 'POST',
                            body: JSON.stringify({ reason }),
                          }).then(loadAll);
                        }}
                      >
                        Issue Refund
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {!loading && tab === 'reports' && (
              <div className="rounded-2xl border border-border bg-paper p-6">
                <h2 className="font-serif text-2xl font-medium">Authorised Sales Reports</h2>
                <p className="mt-1 text-xs text-muted">
                  Export real PostgreSQL order records directly to CSV.
                </p>
                <a
                  href="/api/v1/super-admin/reports?format=csv"
                  className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-maroon px-6 text-xs font-medium text-paper"
                >
                  <Download aria-hidden="true" className="h-4 w-4" />
                  <span>Download Sales Report (CSV)</span>
                </a>
              </div>
            )}

            {!loading && tab === 'audit' && (
              <div className="rounded-2xl border border-border bg-paper p-5 text-xs">
                <h2 className="mb-3 font-serif text-2xl font-medium">Administrative Audit Trail</h2>
                <ul className="space-y-2">
                  {auditLogs.map((log) => (
                    <li
                      key={log.id}
                      className="flex justify-between border-b border-border/60 pb-2"
                    >
                      <span>
                        <strong>{log.action}</strong> on {log.entityType} ({log.entityId ?? '—'}) by{' '}
                        {log.actor.email}
                      </span>
                      <span className="text-muted">{new Date(log.createdAt).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!loading && tab === 'settings' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-border bg-paper p-5">
                  <h2 className="font-serif text-xl font-medium">
                    Storefront &amp; Checkout Policy
                  </h2>
                  <label className="mt-4 flex items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.storefront?.guestCheckoutEnabled ?? true)}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          storefront: {
                            ...(s.storefront ?? {}),
                            guestCheckoutEnabled: e.target.checked,
                          },
                        }))
                      }
                      className="h-4 w-4 accent-maroon"
                    />
                    <span>Allow Guest Checkout</span>
                  </label>
                  <Button
                    size="sm"
                    className="mt-4"
                    onClick={() => void handleSaveSetting('storefront')}
                  >
                    Save Storefront Settings
                  </Button>
                </div>

                <div className="rounded-2xl border border-border bg-paper p-5">
                  <h2 className="font-serif text-xl font-medium">
                    Shipping &amp; Tax Configuration
                  </h2>
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      label="Express Shipping Rate (Paise)"
                      type="number"
                      value={Number(settings.shipping?.expressRateMinor ?? 49900)}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          shipping: {
                            ...(s.shipping ?? {}),
                            expressRateMinor: Number(e.target.value),
                          },
                        }))
                      }
                    />
                    <Input
                      label="Tax Rate (%)"
                      type="number"
                      value={Number(settings.shipping?.taxRatePercent ?? 5)}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          shipping: {
                            ...(s.shipping ?? {}),
                            taxRatePercent: Number(e.target.value),
                          },
                        }))
                      }
                    />
                  </div>
                  <Button
                    size="sm"
                    className="mt-4"
                    onClick={() => void handleSaveSetting('shipping')}
                  >
                    Save Shipping Settings
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
