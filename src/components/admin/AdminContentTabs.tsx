import React, { useState } from 'react';
import { FileText, ImagePlus, Plus, QrCode, RotateCcw, Save, Search } from 'lucide-react';
import type {
  BundleOffer,
  Invoice,
  LoginEventRecord,
  Order,
  Product,
  SiteSettings,
} from '../../types/store';
import { useStore } from '../../context/StoreContext';
import { calculateBundleMetrics, formatINR } from '../../utils/storeLogic';
import { InvoiceModal } from '../InvoiceModal';

export function AdminInvoicesTab({ invoices }: { invoices: Invoice[] }) {
  const [search, setSearch] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const filtered = invoices.filter((inv) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.orderId.toLowerCase().includes(q) ||
      inv.minecraftUsername.toLowerCase().includes(q) ||
      inv.customerEmail.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Invoice Management
          </h2>
          <p className="text-xs text-[#A5ADB5] mt-1">
            View, search, print, or save EmberCube branded invoices for any order.
          </p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-[#A5ADB5] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice # or player..."
            className="pl-9 pr-3 py-2 rounded-xl bg-[#111519] border border-white/15 text-xs text-white"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-[#111519] border border-white/10">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#A5ADB5] uppercase">
              <th className="py-3 px-4">Invoice #</th>
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4">Player</th>
              <th className="py-3 px-4 text-right">Total</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4 text-right">View / Print</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-xs text-[#A5ADB5]">
                  No invoices generated yet.
                </td>
              </tr>
            ) : (
              filtered.map((inv) => (
                <tr key={inv.invoiceNumber} className="hover:bg-[#151A1F]/70">
                  <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#FFCA66]">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-white">{inv.orderId}</td>
                  <td className="py-3.5 px-4 text-xs text-white">
                    {inv.minecraftUsername}
                    <span className="block text-[#A5ADB5]">{inv.customerEmail}</span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-white">
                    {formatINR(inv.totalPaid)}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono uppercase text-[#A5ADB5]">
                    {inv.paymentStatus}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#A5ADB5]">
                    {new Date(inv.issuedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedInvoice(inv)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#151A1F] border border-white/15 text-xs font-semibold text-white hover:border-[#F0A52B] cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#F0A52B]" />
                      <span>Open Invoice</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <InvoiceModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
    </div>
  );
}

export interface AdminCustomerSummary {
  id: string;
  email: string;
  minecraftUsername: string;
  platform: string;
  authProvider?: string;
  lastLoginAt?: string;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
  orders: Order[];
}

function formatAdminAuthProvider(provider?: string): string {
  if (provider === 'firebase_google') return 'Google';
  if (provider === 'xbox') return 'Xbox Live';
  return 'Email';
}

export function AdminCustomersTab({
  customers,
  loginLogs = [],
}: {
  customers: AdminCustomerSummary[];
  loginLogs?: LoginEventRecord[];
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">
          Customer Management
        </h2>
        <p className="text-xs text-[#A5ADB5] mt-1">
          Registered EmberCube player accounts, sign-in methods, and purchase histories. Passwords and credentials are never exposed.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-[#111519] border border-white/10">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#A5ADB5] uppercase">
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Minecraft Username</th>
              <th className="py-3 px-4">Auth</th>
              <th className="py-3 px-4">Last Login</th>
              <th className="py-3 px-4 text-right">Orders</th>
              <th className="py-3 px-4 text-right">Verified Spend</th>
              <th className="py-3 px-4 text-right">History</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-xs text-[#A5ADB5]">
                  No registered player accounts yet.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <React.Fragment key={c.id}>
                  <tr className="hover:bg-[#151A1F]/70">
                    <td className="py-3.5 px-4 text-xs text-white">{c.email}</td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-[#FFCA66]">
                      {c.minecraftUsername ? `${c.minecraftUsername} (${c.platform})` : `Unlinked (${c.platform})`}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-[#A5ADB5]">
                      {formatAdminAuthProvider(c.authProvider)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#A5ADB5] tabular-nums">
                      {new Date(c.lastLoginAt || c.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                      {c.orderCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#45C878]">
                      {formatINR(c.totalSpent)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(expandedId === c.id ? null : c.id)
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#151A1F] border border-white/10 text-xs text-white cursor-pointer"
                      >
                        {expandedId === c.id ? 'Hide' : 'View Orders'}
                      </button>
                    </td>
                  </tr>
                  {expandedId === c.id && (
                    <tr className="bg-[#0B0D0F]">
                      <td colSpan={7} className="p-4 text-xs text-[#A5ADB5]">
                        {c.orders.length === 0
                          ? 'No orders placed by this customer yet.'
                          : c.orders.map((o) => (
                              <div
                                key={o.id}
                                className="flex justify-between py-1.5 border-b border-white/5 last:border-0"
                              >
                                <span className="font-mono text-white">{o.id}</span>
                                <span>
                                  {o.items
                                    .map((i) => `${i.quantity}x ${i.name}`)
                                    .join(', ')}
                                </span>
                                <span className="font-mono text-[#FFCA66]">
                                  {formatINR(o.totalAmount)} ({o.paymentStatus})
                                </span>
                              </div>
                            ))}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="space-y-3">
        <div>
          <h3 className="font-display text-lg font-bold text-white">
            Saved Login Activity
          </h3>
          <p className="text-xs text-[#A5ADB5] mt-0.5">
            Recent player sign-ins recorded across Google, Email, and Xbox Live.
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl bg-[#111519] border border-white/10">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs text-[#A5ADB5] uppercase">
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Minecraft Username</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4 text-right">Signed In At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {loginLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-[#A5ADB5]">
                    No sign-in events recorded yet.
                  </td>
                </tr>
              ) : (
                loginLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#151A1F]/70">
                    <td className="py-3 px-4 text-xs text-white">{log.email}</td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#FFCA66]">
                      {log.minecraftUsername || 'Unlinked'}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#A5ADB5]">
                      {formatAdminAuthProvider(log.authProvider)}
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-[#A5ADB5] tabular-nums">
                      {new Date(log.loggedInAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminBundlesTab({
  bundles,
  products,
  adminToken,
  onRefresh,
}: {
  bundles: BundleOffer[];
  products: Product[];
  adminToken: string;
  onRefresh: () => Promise<void>;
}) {
  const { pushToast, refreshStore } = useStore();
  const [editing, setEditing] = useState<Partial<BundleOffer> | null>(
    bundles[0] ? { ...bundles[0] } : null
  );
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleUploadBundleArt = async (file: File) => {
    const reader = new FileReader();
    const base64Data = await new Promise<string>((resolve) => {
      reader.onload = () => resolve(String(reader.result || ''));
      reader.readAsDataURL(file);
    });
    const res = await fetch('/api/uploads', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ base64Data, purpose: 'bundle_artwork' }),
    });
    const data = await res.json();
    if (res.ok) {
      setEditing((prev) => (prev ? { ...prev, artworkUrl: data.url } : prev));
      pushToast('Bundle artwork uploaded.', 'success');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const url = isNew
        ? '/api/admin/bundles'
        : `/api/admin/bundles/${editing.id}`;
      const res = await fetch(url, {
        method: isNew ? 'POST' : 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(editing),
      });
      if (!res.ok) {
        pushToast('Failed to save bundle offer.', 'error');
        return;
      }
      await Promise.all([onRefresh(), refreshStore()]);
      setIsNew(false);
      pushToast('Bundle offer saved.', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Bundle Offers Editor
          </h2>
          <p className="text-xs text-[#A5ADB5] mt-1">
            Configure featured promotional bundles (kept separate from store categories).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsNew(true);
            setEditing({
              name: 'NEW EMBER BUNDLE',
              tagline: 'Unlock more. Save more.',
              description: '',
              artworkUrl: '/src/assets/images/ember_bundle_banner_1796544504947.jpg',
              includedItems: [],
              originalPrice: 1999,
              bundlePrice: 1399,
              enabled: true,
              featured: true,
            });
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F0A52B] text-[#0B0D0F] text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Bundle</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {bundles.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              setIsNew(false);
              setEditing({ ...b });
            }}
            className={`px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
              editing?.id === b.id && !isNew
                ? 'bg-[#151A1F] border-[#F0A52B] text-[#FFCA66]'
                : 'bg-[#111519] border-white/10 text-white'
            }`}
          >
            {b.name}
          </button>
        ))}
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-[#111519] border border-white/10 p-6 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A5ADB5] mb-1">Bundle Title</label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5ADB5] mb-1">Tagline</label>
              <input
                type="text"
                required
                value={editing.tagline || ''}
                onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A5ADB5] mb-1">Description</label>
            <textarea
              rows={2}
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#A5ADB5] mb-1">
                Original Combined Price (₹)
              </label>
              <input
                type="number"
                required
                min={1}
                value={editing.originalPrice ?? 0}
                onChange={(e) =>
                  setEditing({ ...editing, originalPrice: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5ADB5] mb-1">
                Bundle Final Price (₹)
              </label>
              <input
                type="number"
                required
                min={1}
                value={editing.bundlePrice ?? 0}
                onChange={(e) =>
                  setEditing({ ...editing, bundlePrice: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm font-mono text-white"
              />
            </div>
            <div className="flex items-end">
              <div className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/10 text-xs text-[#45C878] font-mono">
                Savings:{' '}
                {formatINR(
                  calculateBundleMetrics({
                    ...(editing as BundleOffer),
                    originalPrice: Number(editing.originalPrice || 0),
                    bundlePrice: Number(editing.bundlePrice || 0),
                  }).savingsAmount
                )}
              </div>
            </div>
          </div>

          {/* Add Included Item */}
          <div className="space-y-2 p-4 rounded-xl bg-[#0B0D0F] border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Included Ranks &amp; Crate Keys
              </span>
              <select
                value=""
                onChange={(e) => {
                  const prod = products.find((p) => p.id === e.target.value);
                  if (!prod) return;
                  setEditing({
                    ...editing,
                    includedItems: [
                      ...(editing.includedItems || []),
                      {
                        productId: prod.id,
                        productName: prod.name,
                        category: prod.category,
                        quantity: 1,
                        duration: prod.category === 'Ranks' ? 'Lifetime' : undefined,
                      },
                    ],
                  });
                }}
                className="px-2.5 py-1 rounded-lg bg-[#151A1F] border border-white/15 text-xs text-white"
              >
                <option value="">+ Add Rank or Crate Key</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.category})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              {(editing.includedItems || []).map((inc, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between text-xs text-white py-1 border-b border-white/5"
                >
                  <span>
                    {inc.quantity}x {inc.productName} ({inc.category})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        includedItems: (editing.includedItems || []).filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="text-[#EF5350] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#151A1F] border border-white/15 text-xs text-white cursor-pointer">
              <ImagePlus className="w-4 h-4 text-[#F0A52B]" />
              <span>Upload Bundle Artwork</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUploadBundleArt(file);
                }}
              />
            </label>

            <div className="flex items-center gap-4 text-xs text-white">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.enabled !== false}
                  onChange={(e) =>
                    setEditing({ ...editing, enabled: e.target.checked })
                  }
                />
                <span>Promotion Active</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.featured !== false}
                  onChange={(e) =>
                    setEditing({ ...editing, featured: e.target.checked })
                  }
                />
                <span>Show on Homepage</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-xs font-bold cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Bundle Offer'}</span>
          </button>
        </form>
      )}
    </div>
  );
}

export function AdminSettingsEditorTab({
  mode,
  settings,
  products,
  adminToken,
  onRefresh,
}: {
  mode: 'homepage' | 'settings';
  settings: SiteSettings;
  products: Product[];
  adminToken: string;
  onRefresh: () => Promise<void>;
}) {
  const { pushToast, refreshStore } = useStore();
  const [form, setForm] = useState<SiteSettings>({ ...settings });
  const [gamemodesText, setGamemodesText] = useState(
    settings.availableGamemodes.join(', ')
  );
  const [saving, setSaving] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);

  const handleUploadQr = async (file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      pushToast('UPI QR image must be under 2 MB.', 'error');
      return;
    }
    setUploadingQr(true);
    try {
      const reader = new FileReader();
      const base64Data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Read error'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/uploads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ base64Data, purpose: 'upi_qr' }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Failed to upload QR code.', 'error');
        return;
      }
      setForm((prev) => ({ ...prev, upiQrUrl: data.url }));
      pushToast('New UPI QR uploaded. Click Save Changes to publish.', 'success');
    } catch {
      pushToast('Error uploading QR image.', 'error');
    } finally {
      setUploadingQr(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        availableGamemodes: gamemodesText
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean),
      };
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const resData = await res.json();
      if (!res.ok) {
        pushToast(resData.error || 'Failed to save settings.', 'error');
        return;
      }
      await Promise.all([onRefresh(), refreshStore()]);
      pushToast('Store settings updated live.', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl bg-[#111519] border border-white/10 p-6 space-y-6 max-w-3xl"
    >
      <div>
        <h2 className="font-display text-2xl font-bold text-white">
          {mode === 'homepage' ? 'Homepage Editor' : 'Store & Payment Settings'}
        </h2>
        <p className="text-xs text-[#A5ADB5] mt-1">
          {mode === 'homepage'
            ? 'Customize hero copy, promotional banner, featured products, social links, and server IP.'
            : 'Configure active server gamemodes, Manual UPI QR details, and review payment provider status.'}
        </p>
      </div>

      {mode === 'homepage' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A5ADB5] mb-1">Hero Heading</label>
              <input
                type="text"
                value={form.heroHeading}
                onChange={(e) => setForm({ ...form, heroHeading: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5ADB5] mb-1">Server IP</label>
              <input
                type="text"
                value={form.serverIp}
                onChange={(e) => setForm({ ...form, serverIp: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm font-mono text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#A5ADB5] mb-1">
              Hero Supporting Text
            </label>
            <textarea
              rows={2}
              value={form.heroSubheading}
              onChange={(e) => setForm({ ...form, heroSubheading: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
            />
          </div>

          <div className="p-4 rounded-xl bg-[#0B0D0F] border border-white/10 space-y-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
              <input
                type="checkbox"
                checked={form.promoBannerEnabled}
                onChange={(e) =>
                  setForm({ ...form, promoBannerEnabled: e.target.checked })
                }
              />
              <span>Enable Top Promotional Announcement Strip</span>
            </label>
            <input
              type="text"
              value={form.promoBannerText}
              onChange={(e) =>
                setForm({ ...form, promoBannerText: e.target.value })
              }
              placeholder="Promotional banner message..."
              className="w-full px-3 py-2 rounded-xl bg-[#111519] border border-white/15 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#A5ADB5] mb-1">Discord URL</label>
              <input
                type="url"
                value={form.discordUrl}
                onChange={(e) => setForm({ ...form, discordUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5ADB5] mb-1">YouTube URL</label>
              <input
                type="url"
                value={form.youtubeUrl}
                onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-[#A5ADB5] mb-1">X / Twitter URL</label>
              <input
                type="url"
                value={form.twitterUrl}
                onChange={(e) => setForm({ ...form, twitterUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs text-[#A5ADB5] mb-2">
              Featured Homepage Products
            </span>
            <div className="flex flex-wrap gap-2">
              {products.map((p) => {
                const selected = form.featuredProductIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        featuredProductIds: selected
                          ? form.featuredProductIds.filter((id) => id !== p.id)
                          : [...form.featuredProductIds, p.id],
                      })
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      selected
                        ? 'bg-[#F0A52B] border-[#F0A52B] text-[#0B0D0F]'
                        : 'bg-[#0B0D0F] border-white/15 text-[#A5ADB5]'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#A5ADB5] mb-1">Server Name</label>
              <input
                type="text"
                value={form.serverName}
                onChange={(e) => setForm({ ...form, serverName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-[#A5ADB5] mb-1">
                Configured Server Gamemodes (comma-separated)
              </label>
              <input
                type="text"
                value={gamemodesText}
                onChange={(e) => setGamemodesText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
              />
            </div>
          </div>

          {/* Manual UPI QR Configuration */}
          <div className="p-5 rounded-2xl bg-[#0B0D0F] border border-[#F0A52B]/25 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-[#F0A52B]" />
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Manual UPI QR Configuration
                  </h3>
                  <p className="text-[11px] text-[#A5ADB5]">
                    Configure the QR code, UPI ID, and instructions displayed at checkout.
                  </p>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#151A1F] border border-white/15 text-xs font-semibold text-white cursor-pointer">
                <input
                  id="admin-upi-enabled-toggle"
                  type="checkbox"
                  checked={form.upiEnabled}
                  onChange={(e) => setForm({ ...form, upiEnabled: e.target.checked })}
                />
                <span>Enable Manual UPI Payments</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
              <div className="sm:col-span-4 space-y-3">
                <div className="bg-white p-2.5 rounded-xl w-full max-w-[180px]">
                  <img
                    src={form.upiQrUrl}
                    alt="Current configured UPI QR code"
                    className="w-full h-auto rounded-lg object-contain"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#151A1F] hover:bg-[#1E252D] border border-white/15 text-xs font-semibold text-white cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5 text-[#F0A52B]" />
                    <span>{uploadingQr ? 'Uploading...' : 'Replace UPI QR'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploadingQr}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadQr(file);
                      }}
                    />
                  </label>
                  {form.upiQrUrl !== '/assets/aistudio/IMG-20261207-WA0009_b6dc1eb6.jpg' && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          upiQrUrl: '/assets/aistudio/IMG-20261207-WA0009_b6dc1eb6.jpg',
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111519] border border-white/10 text-[11px] text-[#A5ADB5] hover:text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restore Default QR</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="sm:col-span-8 space-y-4">
                <div>
                  <label
                    htmlFor="admin-upi-id"
                    className="block text-xs text-[#A5ADB5] mb-1"
                  >
                    UPI ID (VPA)
                  </label>
                  <input
                    id="admin-upi-id"
                    type="text"
                    required={form.upiEnabled}
                    value={form.upiId}
                    onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                    placeholder="merchant@okicici"
                    className="w-full px-3 py-2 rounded-xl bg-[#111519] border border-white/15 text-sm font-mono text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-upi-name"
                    className="block text-xs text-[#A5ADB5] mb-1"
                  >
                    UPI Account Holder Name
                  </label>
                  <input
                    id="admin-upi-name"
                    type="text"
                    value={form.upiAccountName}
                    onChange={(e) => setForm({ ...form, upiAccountName: e.target.value })}
                    placeholder="Pooja Mittal"
                    className="w-full px-3 py-2 rounded-xl bg-[#111519] border border-white/15 text-sm text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-upi-instructions"
                    className="block text-xs text-[#A5ADB5] mb-1"
                  >
                    Checkout Payment Instructions
                  </label>
                  <textarea
                    id="admin-upi-instructions"
                    rows={3}
                    value={form.upiInstructions}
                    onChange={(e) => setForm({ ...form, upiInstructions: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111519] border border-white/15 text-xs text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#0B0D0F] border border-white/10 space-y-1.5 text-xs">
            <p className="font-semibold text-white">
              Automated Gateway Status ({settings.paymentProviderName})
            </p>
            <p className="text-[#A5ADB5]">
              {settings.paymentProviderConfigured
                ? `Configured via server environment secrets. Active methods: ${settings.supportedPaymentMethods.join(', ')}.`
                : 'PayNow automated gateway credentials are not configured on the server; Manual UPI QR is active for manual verification.'}
            </p>
          </div>
        </>
      )}

      <button
        type="submit"
        disabled={saving || uploadingQr}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] disabled:opacity-50 text-[#0B0D0F] text-xs font-bold cursor-pointer"
      >
        <Save className="w-4 h-4" />
        <span>{saving ? 'Saving...' : 'Save Changes'}</span>
      </button>
    </form>
  );
}
