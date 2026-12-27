import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Box,
  FileText,
  Flame,
  FolderTree,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  QrCode,
  Settings,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import type {
  BundleOffer,
  CategoryInfo,
  Invoice,
  LoginEventRecord,
  Order,
  Product,
  SiteSettings,
  SupportTicket,
  UpiAuditLog,
} from '../types/store';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/storeLogic';
import { EmberCubeLogo } from '../components/EmberCubeLogo';
import { AdminLogin } from '../components/admin/AdminLogin';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import { AdminOrdersTab } from '../components/admin/AdminOrdersTab';
import { AdminSupportTab } from '../components/admin/AdminSupportTab';
import { AdminUpiTab } from '../components/admin/AdminUpiTab';
import {
  AdminBundlesTab,
  AdminCustomersTab,
  AdminInvoicesTab,
  AdminSettingsEditorTab,
  type AdminCustomerSummary,
} from '../components/admin/AdminContentTabs';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'upi-verification'
  | 'invoices'
  | 'customers'
  | 'support'
  | 'bundles'
  | 'homepage'
  | 'settings';

interface DashboardData {
  stats: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalCustomers: number;
    openSupportTickets: number;
    productsListed: number;
  };
  settings: SiteSettings;
  categories: CategoryInfo[];
  products: Product[];
  bundles: BundleOffer[];
  orders: Order[];
  invoices: Invoice[];
  customers: AdminCustomerSummary[];
  loginLogs?: LoginEventRecord[];
  tickets: SupportTicket[];
  upiAuditLogs: UpiAuditLog[];
}

export function AdminPage() {
  const { adminToken, adminEmail, setAdminSession, navigate, pushToast } = useStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        setAdminSession(null, null);
        return;
      }
      const json = (await res.json()) as DashboardData;
      setData(json);
    } catch {
      pushToast('Failed to load admin dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [adminToken, setAdminSession, pushToast]);

  useEffect(() => {
    if (adminToken) {
      void loadDashboard();
    }
  }, [adminToken, loadDashboard]);

  if (!adminToken) {
    return <AdminLogin onSuccess={() => void loadDashboard()} />;
  }

  const pendingUpiCount = (data?.orders || []).filter(
    (o) =>
      (o.paymentMethodLabel === 'Manual UPI QR' || Boolean(o.upiTransactionRef)) &&
      (o.paymentStatus === 'awaiting_verification' || o.paymentStatus === 'pending')
  ).length;

  const sidebarItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'products', label: 'Products', icon: <Package className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <FolderTree className="w-4 h-4" /> },
    {
      id: 'orders',
      label: 'Orders',
      icon: <ShoppingCart className="w-4 h-4" />,
      badge: data?.stats.pendingOrders || undefined,
    },
    {
      id: 'upi-verification',
      label: 'UPI Verification',
      icon: <QrCode className="w-4 h-4" />,
      badge: pendingUpiCount || undefined,
    },
    { id: 'invoices', label: 'Invoices', icon: <FileText className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    {
      id: 'support',
      label: 'Support Tickets',
      icon: <LifeBuoy className="w-4 h-4" />,
      badge: data?.stats.openSupportTickets || undefined,
    },
    { id: 'bundles', label: 'Bundle Offers', icon: <Flame className="w-4 h-4" /> },
    { id: 'homepage', label: 'Homepage Editor', icon: <Box className="w-4 h-4" /> },
    { id: 'settings', label: 'Store Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleLogout = () => {
    setAdminSession(null, null);
    setData(null);
    pushToast('Signed out of Admin Panel.', 'info');
  };

  // Build 7-day chart buckets from real orders
  const chartDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
    const dayRevenue = (data?.orders || [])
      .filter((o) => o.paymentStatus === 'paid' && o.createdAt.slice(0, 10) === key)
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const dayOrders = (data?.orders || []).filter(
      (o) => o.createdAt.slice(0, 10) === key
    ).length;
    return { key, label, dayRevenue, dayOrders };
  });
  const maxRevenue = Math.max(100, ...chartDays.map((d) => d.dayRevenue));

  return (
    <div className="min-h-screen bg-[#0B0D0F] text-white flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between px-4 h-16 bg-[#111519] border-b border-white/10">
        <EmberCubeLogo variant="compact" />
        <button
          type="button"
          onClick={() => setMobileNavOpen((o) => !o)}
          aria-label="Toggle admin menu"
          className="w-10 h-10 rounded-lg bg-[#151A1F] border border-white/10 flex items-center justify-center"
        >
          {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-64 shrink-0 bg-[#111519] border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-between p-4`}
      >
        <div className="space-y-6">
          <div className="hidden lg:flex items-center justify-between px-2 pt-2">
            <EmberCubeLogo variant="compact" />
          </div>

          <div className="px-2 py-2 rounded-xl bg-[#0B0D0F] border border-white/10">
            <p className="text-[11px] text-[#A5ADB5] uppercase tracking-wider">
              {adminEmail?.toLowerCase() === 'meghanshmittal19@gmail.com' ? 'Owner' : 'Administrator'}
            </p>
            <p className="text-xs font-semibold text-[#FFCA66] truncate mt-0.5">
              {adminEmail?.toLowerCase() === 'meghanshmittal19@gmail.com' ? 'EmberCube Owner' : 'EmberCube Admin'}
            </p>
          </div>

          <nav aria-label="Admin sections" className="space-y-1">
            {sidebarItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F0A52B] text-[#0B0D0F]'
                      : 'text-[#A5ADB5] hover:text-white hover:bg-[#151A1F]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded ${
                        active
                          ? 'bg-[#0B0D0F]/20 text-[#0B0D0F]'
                          : 'bg-[#151A1F] text-[#FFCA66]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 mt-6 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#A5ADB5] hover:text-white hover:bg-[#151A1F] cursor-pointer"
          >
            View Live Storefront
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#EF5350] hover:bg-[#151A1F] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-x-hidden">
        {loading && !data ? (
          <div className="space-y-4">
            <div className="h-8 w-56 rounded-lg bg-[#151A1F] animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 rounded-2xl bg-[#151A1F] animate-pulse" />
              ))}
            </div>
          </div>
        ) : data ? (
          <>
            {activeTab === 'overview' && (
              <div className="space-y-8">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                    Store Overview
                  </h1>
                  <p className="text-xs text-[#A5ADB5] mt-1">
                    Real-time revenue, orders, inventory, and player support metrics.
                  </p>
                </div>

                {/* 7 Required Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {[
                    {
                      label: 'Total Revenue (Verified)',
                      value: formatINR(data.stats.totalRevenue),
                      accent: 'text-[#FFCA66]',
                    },
                    {
                      label: 'Total Orders',
                      value: String(data.stats.totalOrders),
                      accent: 'text-white',
                    },
                    {
                      label: 'Pending Orders',
                      value: String(data.stats.pendingOrders),
                      accent: 'text-[#F0A52B]',
                    },
                    {
                      label: 'Completed Orders',
                      value: String(data.stats.completedOrders),
                      accent: 'text-[#45C878]',
                    },
                    {
                      label: 'Total Customers',
                      value: String(data.stats.totalCustomers),
                      accent: 'text-white',
                    },
                    {
                      label: 'Open Support Tickets',
                      value: String(data.stats.openSupportTickets),
                      accent: 'text-[#F0A52B]',
                    },
                    {
                      label: 'Products Listed',
                      value: String(data.stats.productsListed),
                      accent: 'text-white',
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="p-5 rounded-2xl bg-[#111519] border border-white/10"
                    >
                      <p className="text-xs text-[#A5ADB5]">{stat.label}</p>
                      <p
                        className={`font-mono text-2xl font-bold tabular-nums mt-2 ${stat.accent}`}
                      >
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Revenue Chart + Recent Activity */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 rounded-2xl bg-[#111519] border border-white/10 p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-[#F0A52B]" />
                        <h2 className="font-display text-base font-bold text-white">
                          7-Day Verified Revenue (INR)
                        </h2>
                      </div>
                      <span className="text-xs text-[#A5ADB5]">Daily totals</span>
                    </div>

                    <div className="h-52 flex items-end justify-between gap-3 pt-6">
                      {chartDays.map((d) => {
                        const pct = Math.max(
                          6,
                          Math.round((d.dayRevenue / maxRevenue) * 100)
                        );
                        return (
                          <div
                            key={d.key}
                            className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                          >
                            <span className="font-mono text-[10px] text-[#A5ADB5] tabular-nums">
                              {d.dayRevenue > 0 ? formatINR(d.dayRevenue) : `${d.dayOrders} ord`}
                            </span>
                            <div
                              className="w-full max-w-[38px] rounded-t-lg bg-gradient-to-t from-[#F0A52B]/60 to-[#FFCA66] transition-all"
                              style={{ height: `${pct}%` }}
                            />
                            <span className="text-xs text-[#A5ADB5]">{d.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-5 rounded-2xl bg-[#111519] border border-white/10 p-6 space-y-4">
                    <h2 className="font-display text-base font-bold text-white">
                      Recent Store Activity
                    </h2>
                    {data.orders.length === 0 && data.tickets.length === 0 ? (
                      <p className="text-xs text-[#A5ADB5] py-6">
                        No orders or support tickets recorded yet. Activity appears here automatically when players check out or open tickets.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {data.orders.slice(0, 4).map((o) => (
                          <div
                            key={o.id}
                            className="p-3 rounded-xl bg-[#0B0D0F] border border-white/10 flex items-center justify-between text-xs"
                          >
                            <div>
                              <p className="font-semibold text-white">
                                {o.minecraftUsername} · {o.id}
                              </p>
                              <p className="text-[#A5ADB5]">
                                {o.paymentStatus.replace('_', ' ')}
                              </p>
                            </div>
                            <span className="font-mono font-semibold text-[#FFCA66] tabular-nums">
                              {formatINR(o.totalAmount)}
                            </span>
                          </div>
                        ))}
                        {data.tickets.slice(0, 3).map((t) => (
                          <div
                            key={t.id}
                            className="p-3 rounded-xl bg-[#0B0D0F] border border-white/10 flex items-center justify-between text-xs"
                          >
                            <div className="min-w-0 pr-2">
                              <p className="font-semibold text-white truncate">
                                Ticket: {t.subject}
                              </p>
                              <p className="text-[#A5ADB5]">
                                {t.minecraftUsername} · {t.status}
                              </p>
                            </div>
                            <span className="font-mono text-[#F0A52B] shrink-0">
                              {t.id}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'products' && (
              <AdminProductsTab
                products={data.products}
                availableGamemodes={data.settings.availableGamemodes}
                adminToken={adminToken}
                onRefresh={loadDashboard}
              />
            )}

            {activeTab === 'categories' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Store Categories
                  </h2>
                  <p className="text-xs text-[#A5ADB5] mt-1">
                    EmberCube enforces strictly two store categories: Ranks and Crate Keys. Featured Bundles remain a separate promotional section.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {data.categories.map((cat) => {
                    const count = data.products.filter(
                      (p) => p.category === cat.name
                    ).length;
                    return (
                      <div
                        key={cat.id}
                        className="rounded-2xl bg-[#111519] border border-white/10 overflow-hidden"
                      >
                        <img
                          src={cat.artworkUrl}
                          alt={cat.name}
                          className="w-full h-44 object-cover"
                        />
                        <div className="p-5 space-y-2">
                          <div className="flex items-center justify-between">
                            <h3 className="font-display text-xl font-bold text-white">
                              {cat.name}
                            </h3>
                            <span className="font-mono text-xs text-[#FFCA66] tabular-nums">
                              {count} products
                            </span>
                          </div>
                          <p className="text-xs text-[#A5ADB5]">{cat.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <AdminOrdersTab
                orders={data.orders}
                invoices={data.invoices}
                adminToken={adminToken}
                onRefresh={loadDashboard}
              />
            )}

            {activeTab === 'upi-verification' && (
              <AdminUpiTab
                orders={data.orders}
                invoices={data.invoices}
                upiAuditLogs={data.upiAuditLogs || []}
                adminToken={adminToken}
                onRefresh={loadDashboard}
              />
            )}

            {activeTab === 'invoices' && <AdminInvoicesTab invoices={data.invoices} />}

            {activeTab === 'customers' && (
              <AdminCustomersTab
                customers={data.customers}
                loginLogs={data.loginLogs || []}
              />
            )}

            {activeTab === 'support' && (
              <AdminSupportTab
                tickets={data.tickets}
                adminToken={adminToken}
                onRefresh={loadDashboard}
              />
            )}

            {activeTab === 'bundles' && (
              <AdminBundlesTab
                bundles={data.bundles}
                products={data.products}
                adminToken={adminToken}
                onRefresh={loadDashboard}
              />
            )}

            {activeTab === 'homepage' && (
              <AdminSettingsEditorTab
                mode="homepage"
                settings={data.settings}
                products={data.products}
                adminToken={adminToken}
                onRefresh={loadDashboard}
              />
            )}

            {activeTab === 'settings' && (
              <AdminSettingsEditorTab
                mode="settings"
                settings={data.settings}
                products={data.products}
                adminToken={adminToken}
                onRefresh={loadDashboard}
              />
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
