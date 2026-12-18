import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Box,
  FolderTree,
  LayoutDashboard,
  Lock,
  Mail,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  Star,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { MENS_IMAGES } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';
import {
  Category,
  ContactMessage,
  Coupon,
  CustomerRecord,
  DashboardStats,
  InventoryRecord,
  Order,
  OrderStatus,
  Product,
  Review,
  WebsiteSettings,
} from '../types/ecommerce';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'reviews'
  | 'enquiries'
  | 'settings';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const MALE_PRESET_IMAGES = [
  { label: 'Navy Wool Blazer (Male Model)', url: MENS_IMAGES.heroEditorial },
  { label: 'Casual Overshirt & Denim (Male Model)', url: MENS_IMAGES.casualOuterwear },
  { label: 'Oxford Shirt & Chinos (Male Model)', url: MENS_IMAGES.essentialsShirts },
  { label: 'Sneakers & Suede Boots (Studio)', url: MENS_IMAGES.footwearSneakers },
  { label: 'Watches, Wallet & Belt (Studio)', url: MENS_IMAGES.watchesAccessories },
  { label: 'Grooming Collection (Studio)', url: MENS_IMAGES.groomingCollection },
];

export function AdminDashboard() {
  const {
    user,
    login,
    claimAdmin,
    logout,
    backendConfig,
    healthData,
    refreshBackendData,
    navigate,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);

  // Admin Login / Claim States
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authErr, setAuthErr] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Live Google Sheets Admin Data
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [enquiries, setEnquiries] = useState<ContactMessage[]>([]);
  const [siteSettings, setSiteSettings] = useState<WebsiteSettings | null>(null);

  // Filters & Modals
  const [productSearch, setProductSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);

  // Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Coupon Form
  const [cpnCode, setCpnCode] = useState('');
  const [cpnType, setCpnType] = useState<'percentage' | 'fixed'>('percentage');
  const [cpnValue, setCpnValue] = useState(15);
  const [cpnMin, setCpnMin] = useState(100);
  const [cpnExpiry, setCpnExpiry] = useState('2028-12-31');

  const isAdmin = user?.role === 'admin';

  const loadAllAdminData = useCallback(async () => {
    if (!isAdmin || !backendConfig.configured) return;
    setLoading(true);
    try {
      const [
        dashStats,
        prodList,
        catList,
        invList,
        ordList,
        custList,
        cpnList,
        revList,
        msgList,
        cfg,
      ] = await Promise.all([
        api.getDashboardStats(),
        api.getProducts({ includeInactive: true }),
        api.getCategories(),
        api.getInventory(),
        api.getOrders(),
        api.getCustomers(),
        api.getCoupons(),
        api.getReviews(),
        api.getContactMessages(),
        api.getWebsiteSettings(),
      ]);
      setStats(dashStats);
      setProducts(prodList);
      setCategories(catList);
      setInventory(invList);
      setOrders(ordList);
      setCustomers(custList);
      setCoupons(cpnList);
      setReviews(revList);
      setEnquiries(msgList);
      setSiteSettings(cfg);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [backendConfig.configured, isAdmin, showToast]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr(null);
    setAuthBusy(true);
    try {
      if (healthData && !healthData.hasAdmin) {
        await claimAdmin(authName, authEmail, authPassword);
        showToast('success', 'Administrator account created and signed in.');
      } else {
        const logged = await login(authEmail, authPassword);
        if (logged.role !== 'admin') {
          logout();
          setAuthErr('This account is a customer account without administrator privileges.');
        } else {
          showToast('success', 'Signed in to Admin Console.');
        }
      }
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  if (!backendConfig.configured) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="border border-slate-200 rounded-md p-8 bg-white space-y-4">
          <Lock className="w-10 h-10 text-[#1e3a8a] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#090d16]">
            Connect Google Sheets Backend First
          </h1>
          <p className="text-sm text-slate-600">
            The protected Admin Console manages live products, inventory, orders, and settings directly inside your Google Sheet. Connect your deployed Apps Script Web App URL to continue.
          </p>
          <button
            type="button"
            onClick={() => navigate('setup')}
            className="h-10 px-6 bg-[#090d16] hover:bg-[#1e3a8a] text-white text-sm font-semibold rounded-md transition-colors"
          >
            Open Google Sheets Setup Guide
          </button>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    const needsFirstAdmin = healthData && !healthData.hasAdmin;
    return (
      <main className="max-w-md mx-auto px-4 py-14">
        <div className="border border-slate-200 rounded-md p-6 sm:p-8 bg-white space-y-5">
          <div className="flex items-center gap-3">
            <Lock className="w-6 h-6 text-[#1e3a8a] shrink-0" />
            <div>
              <h1 className="font-display text-xl font-bold text-[#090d16]">
                {needsFirstAdmin ? 'Claim Initial Admin Account' : 'Admin Console Sign In'}
              </h1>
              <p className="text-xs text-slate-500">
                {needsFirstAdmin
                  ? 'No admin exists in your Users sheet yet. Create the store administrator credentials.'
                  : 'Restricted to authorized MERIDIAN store administrators.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleAdminAuth} className="space-y-4">
            {needsFirstAdmin && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Name</label>
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Store Administrator"
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password {needsFirstAdmin && '(min 8 chars)'}
              </label>
              <input
                type="password"
                required
                minLength={needsFirstAdmin ? 8 : 6}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
              />
            </div>
            {authErr && (
              <div className="p-3 rounded bg-red-50 border border-red-200 text-xs text-red-800">
                {authErr}
              </div>
            )}
            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-10 bg-[#090d16] hover:bg-[#1e3a8a] text-white text-sm font-semibold rounded-md transition-colors"
            >
              {authBusy ? 'Verifying...' : needsFirstAdmin ? 'Create Admin & Enter' : 'Sign In to Admin'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  // Product Save Handler
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      const payload = {
        ...editingProduct,
        originalPrice: Number(editingProduct.originalPrice || 0),
        sellingPrice: Number(editingProduct.sellingPrice || 0),
        stockQuantity: Number(editingProduct.stockQuantity || 0),
        images: editingProduct.images && editingProduct.images.length > 0 ? editingProduct.images : [MENS_IMAGES.heroEditorial],
      };
      if (editingProduct.productId) {
        await api.updateProduct(payload as Partial<Product> & { productId: string });
        showToast('success', 'Product updated in Google Sheets.');
      } else {
        await api.addProduct(payload);
        showToast('success', 'New product added to Google Sheets.');
      }
      setIsProductModalOpen(false);
      setEditingProduct(null);
      await Promise.all([loadAllAdminData(), refreshBackendData()]);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save product.');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await api.deleteProduct(productId);
      showToast('info', 'Product removed.');
      await Promise.all([loadAllAdminData(), refreshBackendData()]);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const handleOrderStatusChange = async (orderId: string, orderStatus: OrderStatus) => {
    try {
      await api.updateOrderStatus(orderId, orderStatus);
      showToast('success', `Order ${orderId} updated to ${orderStatus}.`);
      await loadAllAdminData();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleStockUpdate = async (productId: string, stockQuantity: number) => {
    try {
      await api.updateInventory({ productId, stockQuantity });
      showToast('success', 'Inventory synced to Google Sheets.');
      await Promise.all([loadAllAdminData(), refreshBackendData()]);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Stock update failed.');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await api.saveCategory({ name: catName.trim(), description: catDesc.trim(), status: 'Active' });
      setCatName('');
      setCatDesc('');
      showToast('success', 'Category saved.');
      await Promise.all([loadAllAdminData(), refreshBackendData()]);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save category.');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpnCode.trim()) return;
    try {
      await api.saveCoupon({
        code: cpnCode.trim().toUpperCase(),
        discountType: cpnType,
        discountValue: Number(cpnValue),
        minOrderAmount: Number(cpnMin),
        expiresAt: cpnExpiry,
        active: true,
      });
      setCpnCode('');
      showToast('success', 'Coupon created.');
      await loadAllAdminData();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to create coupon.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteSettings) return;
    try {
      await api.updateWebsiteSettings(siteSettings);
      await refreshBackendData();
      showToast('success', 'Website settings updated in Google Sheets.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    }
  };

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'inventory', label: 'Inventory', icon: Box },
    { id: 'orders', label: 'Orders', icon: BarChart3 },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'enquiries', label: 'Enquiries', icon: Mail },
    { id: 'settings', label: 'Website Settings', icon: Settings },
  ];

  const maxRevenueBar = Math.max(100, ...(stats?.revenueSeries.map((r) => r.revenue) || [100]));

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Admin Console / {navItems.find((n) => n.id === tab)?.label}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#090d16] mt-0.5">
            Store Operations Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadAllAdminData}
            disabled={loading}
            className="h-9 px-3.5 border border-slate-300 bg-white hover:border-[#090d16] text-xs font-semibold rounded-md inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Sheets</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingProduct({
                name: '',
                category: categories[0]?.name || "Men's Clothing",
                description: '',
                originalPrice: 120,
                sellingPrice: 95,
                availableSizes: ['S', 'M', 'L', 'XL'],
                availableColors: ['Midnight Navy', 'Obsidian Black'],
                stockQuantity: 20,
                status: 'Active',
                tags: ['new'],
                images: [MENS_IMAGES.heroEditorial],
              });
              setIsProductModalOpen(true);
            }}
            className="h-9 px-4 bg-[#1d4ed8] hover:bg-blue-700 text-white text-xs font-semibold rounded-md inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 mt-6 items-start">
        {/* Sidebar Navigation (240-260px) */}
        <aside className="lg:col-span-3 border border-slate-200 rounded-md bg-white p-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full px-3 py-2.5 rounded text-sm font-medium flex items-center gap-2.5 transition-colors ${
                  tab === item.id
                    ? 'bg-[#090d16] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Viewport */}
        <section className="lg:col-span-9 space-y-6 min-w-0">
          {tab === 'overview' && stats && (
            <>
              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {[
                  { label: 'Total Revenue', val: `$${stats.totalRevenue.toLocaleString()}` },
                  { label: 'Total Orders', val: stats.totalOrders },
                  { label: 'Active Products', val: stats.totalProducts },
                  { label: 'Customers', val: stats.totalCustomers },
                  { label: 'Pending Orders', val: stats.pendingOrders },
                ].map((kpi) => (
                  <div key={kpi.label} className="border border-slate-200 rounded-md p-4 bg-white">
                    <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#090d16] mt-1">
                      {kpi.val}
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts Grid */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* Revenue Bar Chart (SVG) */}
                <div className="border border-slate-200 rounded-md p-5 bg-white">
                  <h2 className="font-display text-base font-bold text-[#090d16]">Sales Overview</h2>
                  <p className="text-xs text-slate-500 mb-4">Recent daily order revenue (USD)</p>
                  {stats.revenueSeries.length > 0 ? (
                    <div className="h-48 flex items-end gap-3 pt-4 border-b border-slate-200">
                      {stats.revenueSeries.map((pt) => {
                        const pct = Math.max(8, Math.round((pt.revenue / maxRevenueBar) * 100));
                        return (
                          <div key={pt.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                            <span className="text-[11px] font-mono tabular-nums text-slate-600">
                              ${pt.revenue}
                            </span>
                            <div
                              style={{ height: `${pct}%` }}
                              className="w-full max-w-[36px] bg-[#1e3a8a] rounded-t transition-all"
                              title={`${pt.date}: $${pt.revenue}`}
                            />
                            <span className="text-[10px] font-mono text-slate-400 truncate max-w-full">
                              {pt.date.slice(5)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="h-48 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 rounded">
                      Revenue bars will populate automatically once orders are placed.
                    </div>
                  )}
                </div>

                {/* Order Status Breakdown */}
                <div className="border border-slate-200 rounded-md p-5 bg-white">
                  <h2 className="font-display text-base font-bold text-[#090d16]">Order Pipeline</h2>
                  <p className="text-xs text-slate-500 mb-4">Distribution across fulfillment stages</p>
                  <div className="space-y-2.5">
                    {ORDER_STATUSES.map((st) => {
                      const count = stats.statusCounts[st] || 0;
                      const pct = stats.totalOrders > 0 ? Math.round((count / stats.totalOrders) * 100) : 0;
                      return (
                        <div key={st} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-slate-700">{st}</span>
                            <span className="font-mono tabular-nums text-slate-600">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${pct}%` }}
                              className={`h-full ${st === 'Cancelled' ? 'bg-red-500' : 'bg-[#090d16]'}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-[#090d16]">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-semibold text-[#1e3a8a] hover:underline"
                  >
                    Manage All Orders
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4">Order ID</th>
                        <th className="py-2.5 px-4">Customer</th>
                        <th className="py-2.5 px-4">Status</th>
                        <th className="py-2.5 px-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.recentOrders.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                            No orders recorded in Google Sheets yet.
                          </td>
                        </tr>
                      ) : (
                        stats.recentOrders.map((ord) => (
                          <tr key={ord.orderId} className="hover:bg-slate-50">
                            <td className="py-2.5 px-4 font-mono text-xs font-semibold">{ord.orderId}</td>
                            <td className="py-2.5 px-4 text-xs">{ord.customerName}</td>
                            <td className="py-2.5 px-4 text-xs font-medium text-[#1e3a8a]">{ord.orderStatus}</td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums text-xs font-semibold">
                              ${Number(ord.totalAmount).toFixed(2)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === 'products' && (
            <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products by name or category..."
                  className="h-9 px-3 border border-slate-300 rounded-md text-sm max-w-sm w-full"
                />
                <span className="text-xs font-mono text-slate-500">{products.length} total items</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Product</th>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4 text-right">Price</th>
                      <th className="py-2.5 px-4 text-right">Stock</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products
                      .filter((p) => {
                        const q = productSearch.toLowerCase();
                        return !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
                      })
                      .map((p) => (
                        <tr key={p.productId} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-medium text-[#090d16]">{p.name}</td>
                          <td className="py-3 px-4 text-xs text-slate-600">{p.category}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">${p.sellingPrice}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">{p.stockQuantity}</td>
                          <td className="py-3 px-4 text-xs">{p.status}</td>
                          <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(p);
                                setIsProductModalOpen(true);
                              }}
                              aria-label={`Edit ${p.name}`}
                              className="p-1.5 text-slate-600 hover:text-[#1e3a8a]"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.productId)}
                              aria-label={`Delete ${p.name}`}
                              className="p-1.5 text-slate-500 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="grid md:grid-cols-12 gap-6">
              <div className="md:col-span-7 border border-slate-200 rounded-md bg-white divide-y divide-slate-100">
                {categories.map((c) => (
                  <div key={c.categoryId} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#090d16]">{c.name}</div>
                      <div className="text-xs text-slate-500">{c.description}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteCategory(c.categoryId);
                        await Promise.all([loadAllAdminData(), refreshBackendData()]);
                      }}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSaveCategory} className="md:col-span-5 border border-slate-200 rounded-md p-5 bg-white space-y-4 h-fit">
                <h2 className="font-display text-base font-bold text-[#090d16]">Add Category</h2>
                <input
                  type="text"
                  required
                  placeholder="Category Name"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                />
                <textarea
                  rows={3}
                  placeholder="Short description..."
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  className="w-full p-3 border border-slate-300 rounded-md text-sm"
                />
                <button type="submit" className="w-full h-10 bg-[#090d16] text-white text-sm font-semibold rounded-md">
                  Save Category
                </button>
              </form>
            </div>
          )}

          {tab === 'inventory' && (
            <div className="border border-slate-200 rounded-md bg-white overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">SKU</th>
                    <th className="py-2.5 px-4">Product</th>
                    <th className="py-2.5 px-4">Warehouse</th>
                    <th className="py-2.5 px-4 text-right">Stock Level</th>
                    <th className="py-2.5 px-4 text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inventory.map((inv) => {
                    const low = Number(inv.stockQuantity) <= Number(inv.lowStockThreshold || 8);
                    return (
                      <tr key={inv.inventoryId}>
                        <td className="py-3 px-4 font-mono text-xs">{inv.sku}</td>
                        <td className="py-3 px-4 font-medium">{inv.productName}</td>
                        <td className="py-3 px-4 text-xs text-slate-500">{inv.warehouseLocation}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          <span className={low ? 'text-amber-700 font-bold inline-flex items-center gap-1' : ''}>
                            {low && <AlertTriangle className="w-3.5 h-3.5" />}
                            {inv.stockQuantity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleStockUpdate(inv.productId, Number(inv.stockQuantity) + 10)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-[#090d16] hover:text-white text-xs font-semibold rounded"
                          >
                            +10 Units
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {['All', ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border ${
                      orderStatusFilter === st
                        ? 'bg-[#090d16] text-white border-[#090d16]'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="border border-slate-200 rounded-md bg-white overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Order</th>
                      <th className="py-2.5 px-4">Customer</th>
                      <th className="py-2.5 px-4">Location</th>
                      <th className="py-2.5 px-4 text-right">Total</th>
                      <th className="py-2.5 px-4">Fulfillment Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders
                      .filter((o) => orderStatusFilter === 'All' || o.orderStatus === orderStatusFilter)
                      .map((ord) => (
                        <tr key={ord.orderId}>
                          <td className="py-3 px-4">
                            <div className="font-mono font-semibold text-xs">{ord.orderId}</div>
                            <div className="text-[11px] text-slate-500">
                              {new Date(ord.createdAt).toLocaleDateString()}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs">
                            <div className="font-medium text-[#090d16]">{ord.customerName}</div>
                            <div className="text-slate-500">{ord.mobile}</div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            {ord.city}, {ord.state}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                            ${Number(ord.totalAmount).toFixed(2)}
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={ord.orderStatus}
                              onChange={(e) =>
                                handleOrderStatusChange(ord.orderId, e.target.value as OrderStatus)
                              }
                              className="h-8 px-2 border border-slate-300 rounded text-xs font-medium bg-white"
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'customers' && (
            <div className="border border-slate-200 rounded-md bg-white overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-4">Email</th>
                    <th className="py-2.5 px-4">City / State</th>
                    <th className="py-2.5 px-4 text-right">Orders</th>
                    <th className="py-2.5 px-4 text-right">Total Spent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((c) => (
                    <tr key={c.customerId}>
                      <td className="py-3 px-4 font-medium">{c.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">{c.email}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {c.city}, {c.state}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{c.totalOrders}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        ${Number(c.totalSpent).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'coupons' && (
            <div className="grid md:grid-cols-12 gap-6">
              <div className="md:col-span-7 border border-slate-200 rounded-md bg-white divide-y divide-slate-100">
                {coupons.map((cpn) => (
                  <div key={cpn.couponId} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="font-mono font-bold text-[#090d16]">{cpn.code}</div>
                      <div className="text-xs text-slate-500">
                        {cpn.discountType === 'percentage'
                          ? `${cpn.discountValue}% off`
                          : `$${cpn.discountValue} off`}{' '}
                        · Min order ${cpn.minOrderAmount} · Used {cpn.usageCount} times
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteCoupon(cpn.couponId);
                        await loadAllAdminData();
                      }}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleCreateCoupon} className="md:col-span-5 border border-slate-200 rounded-md p-5 bg-white space-y-3 h-fit">
                <h2 className="font-display text-base font-bold text-[#090d16]">Create Coupon</h2>
                <input
                  type="text"
                  required
                  placeholder="Code (e.g. WINTER20)"
                  value={cpnCode}
                  onChange={(e) => setCpnCode(e.target.value.toUpperCase())}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono uppercase"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={cpnType}
                    onChange={(e) => setCpnType(e.target.value as 'percentage' | 'fixed')}
                    className="h-10 px-3 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount ($)</option>
                  </select>
                  <input
                    type="number"
                    required
                    min={1}
                    value={cpnValue}
                    onChange={(e) => setCpnValue(Number(e.target.value))}
                    className="h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    placeholder="Min Order ($)"
                    value={cpnMin}
                    onChange={(e) => setCpnMin(Number(e.target.value))}
                    className="h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
                  />
                  <input
                    type="date"
                    value={cpnExpiry}
                    onChange={(e) => setCpnExpiry(e.target.value)}
                    className="h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
                <button type="submit" className="w-full h-10 bg-[#090d16] text-white text-sm font-semibold rounded-md">
                  Save Coupon
                </button>
              </form>
            </div>
          )}

          {tab === 'reviews' && (
            <div className="border border-slate-200 rounded-md bg-white divide-y divide-slate-100">
              {reviews.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">No reviews submitted yet.</div>
              ) : (
                reviews.map((rev) => (
                  <div key={rev.reviewId} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#090d16]">
                        {rev.title} ({rev.rating}/5) · {rev.customerName}
                      </div>
                      <div className="text-xs text-slate-500">{rev.productName}</div>
                      <p className="text-xs text-slate-700 mt-1">{rev.comment}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          await api.updateReviewStatus(rev.reviewId, rev.status === 'Approved' ? 'Hidden' : 'Approved');
                          await loadAllAdminData();
                        }}
                        className="px-2.5 py-1 border border-slate-300 rounded text-xs font-medium"
                      >
                        {rev.status === 'Approved' ? 'Hide' : 'Approve'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteReview(rev.reviewId);
                          await loadAllAdminData();
                        }}
                        className="text-slate-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'enquiries' && (
            <div className="border border-slate-200 rounded-md bg-white divide-y divide-slate-100">
              {enquiries.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">No customer messages yet.</div>
              ) : (
                enquiries.map((msg) => (
                  <div key={msg.messageId} className="p-4 flex flex-col sm:flex-row justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#090d16]">
                        {msg.subject} · {msg.name} ({msg.email})
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{msg.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.updateContactStatus(msg.messageId, msg.status === 'Open' ? 'Resolved' : 'Open');
                        await loadAllAdminData();
                      }}
                      className="h-8 px-3 border border-slate-300 rounded text-xs font-semibold shrink-0 self-start"
                    >
                      {msg.status}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'settings' && siteSettings && (
            <form onSubmit={handleSaveSettings} className="border border-slate-200 rounded-md p-6 bg-white space-y-4 max-w-2xl">
              <h2 className="font-display text-lg font-bold text-[#090d16]">Website Settings</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Store Name</label>
                  <input
                    type="text"
                    value={siteSettings.storeName}
                    onChange={(e) => setSiteSettings({ ...siteSettings, storeName: e.target.value })}
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
                  <input
                    type="email"
                    value={siteSettings.supportEmail}
                    onChange={(e) => setSiteSettings({ ...siteSettings, supportEmail: e.target.value })}
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={siteSettings.whatsappNumber}
                    onChange={(e) => setSiteSettings({ ...siteSettings, whatsappNumber: e.target.value })}
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Free Shipping Threshold ($)</label>
                  <input
                    type="number"
                    value={siteSettings.freeShippingThreshold}
                    onChange={(e) => setSiteSettings({ ...siteSettings, freeShippingThreshold: e.target.value })}
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Standard Shipping Fee ($)</label>
                  <input
                    type="number"
                    value={siteSettings.standardShippingFee}
                    onChange={(e) => setSiteSettings({ ...siteSettings, standardShippingFee: e.target.value })}
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Top Announcement Banner</label>
                <input
                  type="text"
                  value={siteSettings.promoBannerText}
                  onChange={(e) => setSiteSettings({ ...siteSettings, promoBannerText: e.target.value })}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>
              <button type="submit" className="h-10 px-6 bg-[#090d16] hover:bg-[#1e3a8a] text-white text-sm font-semibold rounded-md">
                Save Website Settings
              </button>
            </form>
          )}
        </section>
      </div>

      {/* Add / Edit Product Modal */}
      {isProductModalOpen && editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-slate-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-[#090d16]">
                {editingProduct.productId ? 'Edit Product' : 'Add New Men’s Product'}
              </h2>
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                className="text-slate-400 hover:text-[#090d16]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                  <select
                    value={editingProduct.category || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })}
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.categoryId} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editingProduct.status || 'Active'}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        status: e.target.value as 'Active' | 'Draft' | 'Archived',
                      })
                    }
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Draft">Draft</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Original Price ($)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingProduct.originalPrice || 0}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, originalPrice: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Selling Price ($)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingProduct.sellingPrice || 0}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, sellingPrice: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Stock Qty</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editingProduct.stockQuantity || 0}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stockQuantity: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Male Product Visual Asset
                </label>
                <select
                  value={editingProduct.images?.[0] || MALE_PRESET_IMAGES[0].url}
                  onChange={(e) => setEditingProduct({ ...editingProduct, images: [e.target.value] })}
                  className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm bg-white"
                >
                  {MALE_PRESET_IMAGES.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sizes (comma separated)</label>
                  <input
                    type="text"
                    value={(editingProduct.availableSizes || []).join(',')}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        availableSizes: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Colors (comma separated)</label>
                  <input
                    type="text"
                    value={(editingProduct.availableColors || []).join(',')}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        availableColors: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editingProduct.description || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  className="w-full p-3 border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="h-10 px-4 border border-slate-300 rounded-md text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 bg-[#090d16] hover:bg-[#1e3a8a] text-white rounded-md text-sm font-semibold"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
