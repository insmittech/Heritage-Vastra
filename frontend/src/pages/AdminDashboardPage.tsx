import {
  Archive,
  BarChart3,
  Check,
  ImagePlus,
  Layers,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  ShoppingCart,
  Tag,
  Trash2,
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
import { formatOrderStatus, formatPrice } from '../lib/format';
import { apiRequest } from '../services/apiClient';
import type {
  Category,
  HomepageBanner,
  Order,
  OrderStatus,
  Product,
  Review,
} from '../types/ecommerce';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'reviews'
  | 'coupons'
  | 'banners'
  | 'support';

const ALL_ORDER_STATUSES: OrderStatus[] = [
  'ORDER_PLACED',
  'PAYMENT_CONFIRMED',
  'ORDER_PROCESSING',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'RETURN_REQUESTED',
  'RETURNED',
  'REFUNDED',
];

export function AdminDashboardPage() {
  useDocumentTitle('Admin Dashboard — Heritage Vastra');
  const navigate = useNavigate();
  const { user, authLoading, currency, showToast } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<{
    metrics: {
      totalOrders: number;
      totalRevenueMinor: number;
      totalCustomers: number;
      totalProducts: number;
      statusCounts: Record<string, number>;
    };
    lowStockVariants: Array<{
      id: string;
      sku: string;
      size: string | null;
      stockQuantity: number;
      product: { name: string };
    }>;
    recentOrders: Order[];
    salesSeries: Array<{ date: string; revenueMinor: number }>;
  } | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<
    Array<{
      id: string;
      name: string;
      email: string;
      phone: string | null;
      status: string;
      _count: { orders: number };
    }>
  >([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [coupons, setCoupons] = useState<
    Array<{
      id: string;
      code: string;
      type: string;
      value: number;
      active: boolean;
      usageCount: number;
    }>
  >([]);
  const [banners, setBanners] = useState<HomepageBanner[]>([]);
  const [tickets, setTickets] = useState<
    Array<{ id: string; email: string; subject: string; message: string; status: string }>
  >([]);
  const [inventoryData, setInventoryData] = useState<{
    variants: Array<{
      id: string;
      sku: string;
      size: string | null;
      colour: string | null;
      stockQuantity: number;
      product: { name: string };
    }>;
    movements: Array<{
      id: string;
      quantityDelta: number;
      reason: string;
      createdAt: string;
      variant: { sku: string };
    }>;
  }>({ variants: [], movements: [] });

  // Forms
  const [newProduct, setNewProduct] = useState({
    name: '',
    slug: '',
    sku: '',
    categoryId: '',
    regularPriceMinor: 1250000,
    description: 'Handcrafted ethnic couture piece.',
    craftStyle: 'Bandhani',
    status: 'ACTIVE' as 'DRAFT' | 'ACTIVE',
  });
  const [newCategory, setNewCategory] = useState({ name: '', slug: '', description: '' });
  const [newCoupon, setNewCoupon] = useState({ code: '', type: 'PERCENTAGE', value: 10 });
  const [trackingDraft, setTrackingDraft] = useState<
    Record<string, { courier: string; number: string }>
  >({});
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, pr, ct, or, inv] = await Promise.all([
        apiRequest<typeof overview>('/admin/overview'),
        apiRequest<{ products: Product[] }>('/admin/products'),
        apiRequest<{ categories: Category[] }>('/admin/categories'),
        apiRequest<{ orders: Order[] }>('/admin/orders'),
        apiRequest<typeof inventoryData>('/admin/inventory'),
      ]);
      setOverview(ov);
      setProducts(pr.products);
      setCategories(ct.categories);
      setOrders(or.orders);
      setInventoryData(inv);
      if (!newProduct.categoryId && ct.categories[0]) {
        setNewProduct((p) => ({ ...p, categoryId: ct.categories[0]!.id }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [newProduct.categoryId]);

  const loadSecondaryTab = useCallback(
    async (targetTab: AdminTab) => {
      try {
        if (targetTab === 'customers') {
          const res = await apiRequest<{ customers: typeof customers }>('/admin/customers');
          setCustomers(res.customers);
        } else if (targetTab === 'reviews') {
          const res = await apiRequest<{ reviews: Review[] }>('/admin/reviews');
          setReviews(res.reviews);
        } else if (targetTab === 'coupons') {
          const res = await apiRequest<{ coupons: typeof coupons }>('/admin/coupons');
          setCoupons(res.coupons);
        } else if (targetTab === 'banners') {
          const res = await apiRequest<{ banners: HomepageBanner[] }>('/admin/banners');
          setBanners(res.banners);
        } else if (targetTab === 'support') {
          const res = await apiRequest<{ tickets: typeof tickets }>('/admin/support');
          setTickets(res.tickets);
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Permission denied or load error.');
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (!authLoading && (!user || (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN'))) {
      navigate('/login');
      return;
    }
    if (user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN')) {
      void loadData();
    }
  }, [authLoading, user, navigate, loadData]);

  useEffect(() => {
    if (user && ['customers', 'reviews', 'coupons', 'banners', 'support'].includes(tab)) {
      void loadSecondaryTab(tab);
    }
  }, [tab, user, loadSecondaryTab]);

  if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN')) {
    return null;
  }

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...newProduct,
          variants: [
            { sku: `${newProduct.sku}-M`, size: 'M', colour: 'Maroon', stockQuantity: 10 },
          ],
        }),
      });
      showToast('Product created.');
      setNewProduct((p) => ({ ...p, name: '', slug: '', sku: '' }));
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create product.');
    }
  };

  const handleUploadProductImage = async (productId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const formData = new FormData();
    Array.from(files).forEach((f) => formData.append('images', f));
    try {
      await apiRequest(`/admin/products/${productId}/images`, {
        method: 'POST',
        body: formData,
      });
      showToast('Product images uploaded.');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const tr = trackingDraft[orderId];
    try {
      await apiRequest(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          courierName: tr?.courier || undefined,
          trackingNumber: tr?.number || undefined,
        }),
      });
      showToast(`Order updated to ${formatOrderStatus(status)}.`);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update order.');
    }
  };

  const handleAdjustStock = async (variantId: string, delta: number) => {
    const reason = window.prompt('Enter inventory adjustment reason:', 'Stock replenishment');
    if (!reason) return;
    try {
      await apiRequest(`/admin/inventory/${variantId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantityDelta: delta, reason }),
      });
      showToast('Inventory updated.');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update inventory.');
    }
  };

  const sidebarItems: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: Layers },
    { id: 'inventory', label: 'Inventory', icon: RefreshCw },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'banners', label: 'Banners', icon: ImagePlus },
    { id: 'support', label: 'Support', icon: Check },
  ];

  return (
    <section className="py-8 sm:py-12">
      <Container>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-maroon">
              Store Operations Console
            </p>
            <h1 className="hv-display-section mt-1 font-medium text-charcoal">Admin Dashboard</h1>
          </div>
          {user.role === 'SUPER_ADMIN' && (
            <Button variant="outline" size="sm" onClick={() => navigate('/super-admin')}>
              Open Super Admin Console
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <nav
              aria-label="Admin sections"
              className="space-y-1 rounded-2xl border border-border bg-paper p-3"
            >
              {sidebarItems.map((item) => {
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
              <ErrorState title="Admin error" description={error} onRetry={() => void loadData()} />
            )}

            {!loading && !error && tab === 'overview' && overview && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-2xl border border-border bg-paper p-4">
                    <p className="text-xs text-muted">Total Revenue</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-charcoal">
                      {formatPrice(overview.metrics.totalRevenueMinor, currency)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-paper p-4">
                    <p className="text-xs text-muted">Total Orders</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-charcoal">
                      {overview.metrics.totalOrders}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-paper p-4">
                    <p className="text-xs text-muted">Registered Customers</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-charcoal">
                      {overview.metrics.totalCustomers}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-paper p-4">
                    <p className="text-xs text-muted">Active Products</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-charcoal">
                      {overview.metrics.totalProducts}
                    </p>
                  </div>
                </div>

                {/* Real Revenue Chart */}
                <div className="rounded-2xl border border-border bg-paper p-5">
                  <h2 className="font-serif text-xl font-medium">Revenue Trend (Last 14 Days)</h2>
                  {overview.salesSeries.length === 0 ? (
                    <p className="mt-2 text-xs text-muted">No paid orders recorded yet.</p>
                  ) : (
                    <div className="mt-4 flex h-36 items-end gap-2">
                      {overview.salesSeries.map((pt) => {
                        const maxRev = Math.max(
                          ...overview.salesSeries.map((s) => s.revenueMinor),
                          1
                        );
                        const hPct = Math.max(10, Math.round((pt.revenueMinor / maxRev) * 100));
                        return (
                          <div key={pt.date} className="flex flex-1 flex-col items-center gap-1">
                            <div
                              className="w-full max-w-[36px] rounded-t-lg bg-maroon"
                              style={{ height: `${hPct}%` }}
                              title={`${pt.date}: ${formatPrice(pt.revenueMinor, currency)}`}
                            />
                            <span className="text-[10px] text-muted">{pt.date.slice(5)}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Low-stock alerts */}
                <div className="rounded-2xl border border-border bg-paper p-5">
                  <h2 className="font-serif text-xl font-medium">Low-Stock Alerts</h2>
                  <ul className="mt-3 divide-y divide-border/70 text-xs">
                    {overview.lowStockVariants.map((v) => (
                      <li key={v.id} className="flex items-center justify-between py-2">
                        <span>
                          <strong>{v.product.name}</strong> ({v.sku})
                        </span>
                        <span className="font-semibold text-error">{v.stockQuantity} left</span>
                      </li>
                    ))}
                    {overview.lowStockVariants.length === 0 && (
                      <li className="py-2 text-muted">All variants are above threshold.</li>
                    )}
                  </ul>
                </div>
              </div>
            )}

            {!loading && tab === 'products' && (
              <div className="space-y-6">
                <form
                  onSubmit={(e) => void handleCreateProduct(e)}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-paper p-5 sm:grid-cols-3"
                >
                  <h2 className="font-serif text-xl font-medium sm:col-span-3">Add New Product</h2>
                  <Input
                    label="Product Name"
                    required
                    value={newProduct.name}
                    onChange={(e) =>
                      setNewProduct((p) => ({
                        ...p,
                        name: e.target.value,
                        slug: e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-|-$/g, ''),
                      }))
                    }
                  />
                  <Input
                    label="SKU"
                    required
                    value={newProduct.sku}
                    onChange={(e) => setNewProduct((p) => ({ ...p, sku: e.target.value }))}
                  />
                  <div>
                    <label htmlFor="prod-cat" className="block text-sm font-medium">
                      Category
                    </label>
                    <select
                      id="prod-cat"
                      value={newProduct.categoryId}
                      onChange={(e) => setNewProduct((p) => ({ ...p, categoryId: e.target.value }))}
                      className="mt-1.5 min-h-[48px] w-full rounded-xl border border-border bg-paper px-3 text-sm"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label="Regular Price (Paise)"
                    type="number"
                    required
                    value={newProduct.regularPriceMinor}
                    onChange={(e) =>
                      setNewProduct((p) => ({ ...p, regularPriceMinor: Number(e.target.value) }))
                    }
                  />
                  <Input
                    label="Craft Style"
                    value={newProduct.craftStyle}
                    onChange={(e) => setNewProduct((p) => ({ ...p, craftStyle: e.target.value }))}
                  />
                  <div className="flex items-end">
                    <Button type="submit" size="md" className="w-full">
                      <Plus className="h-4 w-4" />
                      Create Product
                    </Button>
                  </div>
                </form>

                <div className="space-y-3">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-paper p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3">
                        {product.images[0] && (
                          <img
                            src={product.images[0].url}
                            alt={product.name}
                            className="h-16 w-14 rounded-lg object-cover"
                          />
                        )}
                        <div>
                          <p className="font-serif text-lg font-medium">{product.name}</p>
                          <p className="text-xs text-muted">
                            SKU: {product.sku} &middot;{' '}
                            {formatPrice(product.regularPriceMinor, currency)} &middot;{' '}
                            <strong>{product.status}</strong> &middot; {product.images.length}{' '}
                            image(s)
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full border border-border px-3 text-xs hover:border-maroon">
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>Upload Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            className="hidden"
                            onChange={(e) =>
                              void handleUploadProductImage(product.id, e.target.files)
                            }
                          />
                        </label>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            void apiRequest(`/admin/products/${product.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({
                                status: product.status === 'ACTIVE' ? 'DRAFT' : 'ACTIVE',
                              }),
                            }).then(loadData)
                          }
                        >
                          {product.status === 'ACTIVE' ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (window.confirm(`Archive or delete "${product.name}"?`)) {
                              void apiRequest(`/admin/products/${product.id}`, {
                                method: 'DELETE',
                              }).then(loadData);
                            }
                          }}
                        >
                          <Archive className="h-3.5 w-3.5" />
                          Archive
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!loading && tab === 'categories' && (
              <div className="space-y-6">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void apiRequest('/admin/categories', {
                      method: 'POST',
                      body: JSON.stringify(newCategory),
                    }).then(() => {
                      setNewCategory({ name: '', slug: '', description: '' });
                      showToast('Category created.');
                      return loadData();
                    });
                  }}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-paper p-5 sm:grid-cols-3"
                >
                  <Input
                    label="Category Name"
                    required
                    value={newCategory.name}
                    onChange={(e) =>
                      setNewCategory((c) => ({
                        ...c,
                        name: e.target.value,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                      }))
                    }
                  />
                  <Input
                    label="Slug"
                    required
                    value={newCategory.slug}
                    onChange={(e) => setNewCategory((c) => ({ ...c, slug: e.target.value }))}
                  />
                  <div className="flex items-end">
                    <Button type="submit" size="md" className="w-full">
                      Add Category
                    </Button>
                  </div>
                </form>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="rounded-2xl border border-border bg-paper p-4 text-xs"
                    >
                      <p className="font-serif text-lg font-medium">{cat.name}</p>
                      <p className="text-muted">
                        Slug: {cat.slug} &middot; Products: {cat._count?.products ?? 0}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!loading && tab === 'inventory' && (
              <div className="space-y-6">
                <div className="overflow-x-auto rounded-2xl border border-border bg-paper p-4">
                  <h2 className="mb-3 font-serif text-xl font-medium">Variant Stock Levels</h2>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted uppercase">
                        <th className="py-2 pr-4">SKU</th>
                        <th className="py-2 pr-4">Product</th>
                        <th className="py-2 pr-4">Variant</th>
                        <th className="py-2 pr-4">Stock</th>
                        <th className="py-2">Adjust</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {inventoryData.variants.map((v) => (
                        <tr key={v.id}>
                          <td className="py-2.5 pr-4 font-mono">{v.sku}</td>
                          <td className="py-2.5 pr-4 font-medium">{v.product.name}</td>
                          <td className="py-2.5 pr-4">
                            {v.size} {v.colour}
                          </td>
                          <td className="py-2.5 pr-4 font-semibold">{v.stockQuantity}</td>
                          <td className="flex gap-2 py-2.5">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => void handleAdjustStock(v.id, 5)}
                            >
                              +5
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleAdjustStock(v.id, -1)}
                            >
                              -1
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-2xl border border-border bg-paper p-4 text-xs">
                  <h2 className="mb-3 font-serif text-xl font-medium">Inventory Movement Log</h2>
                  <ul className="space-y-2">
                    {inventoryData.movements.map((m) => (
                      <li
                        key={m.id}
                        className="flex justify-between border-b border-border/50 pb-1.5"
                      >
                        <span>
                          <strong>{m.variant.sku}</strong> (
                          {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}) &mdash;{' '}
                          {m.reason}
                        </span>
                        <span className="text-muted">{new Date(m.createdAt).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {!loading && tab === 'orders' && (
              <div className="space-y-4">
                <h2 className="font-serif text-2xl font-medium">Order Management</h2>
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-border bg-paper p-5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                      <div>
                        <strong className="text-sm">{order.orderNumber}</strong>
                        <span className="ml-2 text-muted">
                          {order.user?.email ?? order.guestEmail} &middot;{' '}
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <span className="font-semibold text-maroon">
                        {formatPrice(order.totalMinor, currency)} &middot; {order.paymentStatus}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        placeholder="Courier (e.g. BlueDart)"
                        value={trackingDraft[order.id]?.courier ?? ''}
                        onChange={(e) =>
                          setTrackingDraft((d) => ({
                            ...d,
                            [order.id]: {
                              courier: e.target.value,
                              number: d[order.id]?.number ?? '',
                            },
                          }))
                        }
                        className="min-h-[38px] rounded-xl border border-border bg-ivory px-3"
                      />
                      <input
                        placeholder="Tracking Number"
                        value={trackingDraft[order.id]?.number ?? ''}
                        onChange={(e) =>
                          setTrackingDraft((d) => ({
                            ...d,
                            [order.id]: {
                              courier: d[order.id]?.courier ?? '',
                              number: e.target.value,
                            },
                          }))
                        }
                        className="min-h-[38px] rounded-xl border border-border bg-ivory px-3"
                      />
                      <select
                        aria-label={`Update status for ${order.orderNumber}`}
                        value={order.status}
                        onChange={(e) =>
                          void handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                        }
                        className="min-h-[38px] rounded-xl border border-border bg-paper px-3 font-medium"
                      >
                        {ALL_ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {formatOrderStatus(st)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && tab === 'customers' && (
              <div className="overflow-x-auto rounded-2xl border border-border bg-paper p-5">
                <h2 className="mb-4 font-serif text-2xl font-medium">Registered Customers</h2>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted uppercase">
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Email</th>
                      <th className="py-2 pr-4">Orders</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2.5 pr-4 font-medium">{c.name}</td>
                        <td className="py-2.5 pr-4">{c.email}</td>
                        <td className="py-2.5 pr-4">{c._count.orders}</td>
                        <td className="py-2.5 pr-4">{c.status}</td>
                        <td className="py-2.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              void apiRequest(`/admin/customers/${c.id}/status`, {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  status: c.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                                }),
                              }).then(() => loadSecondaryTab('customers'))
                            }
                          >
                            {c.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loading && tab === 'reviews' && (
              <div className="space-y-4">
                <h2 className="font-serif text-2xl font-medium">Review Moderation</h2>
                {reviews.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-border bg-paper p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>
                        {r.product?.name} &middot; {r.rating}★ &middot; {r.title}
                      </strong>
                      <span className="rounded-full bg-ivory px-2.5 py-0.5 font-medium">
                        {r.status} {r.reportedCount > 0 ? `(${r.reportedCount} reports)` : ''}
                      </span>
                    </div>
                    <p className="mt-2 text-muted">{r.body}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          void apiRequest(`/admin/reviews/${r.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: 'APPROVED', clearReports: true }),
                          }).then(() => loadSecondaryTab('reviews'))
                        }
                      >
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          void apiRequest(`/admin/reviews/${r.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: 'HIDDEN' }),
                          }).then(() => loadSecondaryTab('reviews'))
                        }
                      >
                        Hide
                      </Button>
                      <input
                        placeholder="Official response..."
                        value={replyDraft[r.id] ?? ''}
                        onChange={(e) => setReplyDraft((d) => ({ ...d, [r.id]: e.target.value }))}
                        className="min-h-[36px] flex-1 rounded-xl border border-border bg-ivory px-3"
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          void apiRequest(`/admin/reviews/${r.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ adminReply: replyDraft[r.id] }),
                          }).then(() => loadSecondaryTab('reviews'))
                        }
                      >
                        Reply
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && tab === 'coupons' && (
              <div className="space-y-5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void apiRequest('/admin/coupons', {
                      method: 'POST',
                      body: JSON.stringify(newCoupon),
                    }).then(() => {
                      setNewCoupon({ code: '', type: 'PERCENTAGE', value: 10 });
                      showToast('Coupon created.');
                      return loadSecondaryTab('coupons');
                    });
                  }}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-paper p-5 sm:grid-cols-4"
                >
                  <Input
                    label="Code"
                    required
                    value={newCoupon.code}
                    onChange={(e) =>
                      setNewCoupon((c) => ({ ...c, code: e.target.value.toUpperCase() }))
                    }
                  />
                  <div>
                    <label htmlFor="c-type" className="block text-sm font-medium">
                      Type
                    </label>
                    <select
                      id="c-type"
                      value={newCoupon.type}
                      onChange={(e) => setNewCoupon((c) => ({ ...c, type: e.target.value }))}
                      className="mt-1.5 min-h-[48px] w-full rounded-xl border border-border bg-paper px-3 text-sm"
                    >
                      <option value="PERCENTAGE">Percentage (%)</option>
                      <option value="FIXED">Fixed (Paise)</option>
                    </select>
                  </div>
                  <Input
                    label="Value"
                    type="number"
                    required
                    value={newCoupon.value}
                    onChange={(e) => setNewCoupon((c) => ({ ...c, value: Number(e.target.value) }))}
                  />
                  <div className="flex items-end">
                    <Button type="submit" size="md" className="w-full">
                      Create Coupon
                    </Button>
                  </div>
                </form>

                <div className="space-y-2">
                  {coupons.map((cp) => (
                    <div
                      key={cp.id}
                      className="flex items-center justify-between rounded-2xl border border-border bg-paper p-4 text-xs"
                    >
                      <span>
                        <strong>{cp.code}</strong> ({cp.type}: {cp.value}) &middot; Used{' '}
                        {cp.usageCount}x
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          void apiRequest(`/admin/coupons/${cp.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ active: !cp.active }),
                          }).then(() => loadSecondaryTab('coupons'))
                        }
                      >
                        {cp.active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!loading && tab === 'banners' && (
              <div className="space-y-4">
                <h2 className="font-serif text-2xl font-medium">Homepage Banners</h2>
                {banners.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center gap-4 rounded-2xl border border-border bg-paper p-4 text-xs"
                  >
                    <img
                      src={b.imageUrl}
                      alt={b.imageAlt}
                      className="h-16 w-28 rounded-xl object-cover"
                    />
                    <div>
                      <p className="font-serif text-lg font-medium">{b.title}</p>
                      <p className="text-muted">Placement: {b.placement}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && tab === 'support' && (
              <div className="space-y-4">
                <h2 className="font-serif text-2xl font-medium">Customer Support Tickets</h2>
                {tickets.map((t) => (
                  <div key={t.id} className="rounded-2xl border border-border bg-paper p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <strong>{t.subject}</strong>
                      <span className="rounded-full bg-ivory px-2.5 py-0.5">{t.status}</span>
                    </div>
                    <p className="mt-1 text-muted">{t.email}</p>
                    <p className="mt-2">{t.message}</p>
                    <div className="mt-3 flex gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          void apiRequest(`/admin/support/${t.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: 'RESOLVED' }),
                          }).then(() => loadSecondaryTab('support'))
                        }
                      >
                        Mark Resolved
                      </Button>
                      <Trash2 className="hidden" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
