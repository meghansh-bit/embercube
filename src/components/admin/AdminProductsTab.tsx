import React, { useState } from 'react';
import { Edit2, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import type { DurationOption, Product, StoreCategoryName } from '../../types/store';
import { useStore } from '../../context/StoreContext';
import { formatINR } from '../../utils/storeLogic';
import { RankPrefixPreview } from '../RankPrefixPreview';

interface AdminProductsTabProps {
  products: Product[];
  availableGamemodes: string[];
  adminToken: string;
  onRefresh: () => Promise<void>;
}

const EMPTY_FORM: Partial<Product> = {
  name: '',
  category: 'Ranks',
  shortDescription: '',
  artworkUrl: '',
  artworkTheme: 'knight',
  prefixTextureUrl: '',
  prefixTagText: '',
  price30Days: 199,
  originalPrice30Days: undefined,
  priceLifetime: 499,
  originalPriceLifetime: undefined,
  durationsSupported: ['30 Days', 'Lifetime'],
  gamemodesSupported: ['Lifesteal'],
  perks: [''],
  enabled: true,
  featured: false,
  isDemoData: false,
};

export function AdminProductsTab({
  products,
  availableGamemodes,
  adminToken,
  onRefresh,
}: AdminProductsTabProps) {
  const { pushToast, refreshStore } = useStore();
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'artwork' | 'prefix' | null>(null);
  const [filterCat, setFilterCat] = useState<'All' | StoreCategoryName>('All');

  const visibleProducts = products.filter((p) =>
    filterCat === 'All' ? true : p.category === filterCat
  );

  const handleUploadAsset = async (
    file: File,
    field: 'artworkUrl' | 'prefixTextureUrl'
  ) => {
    setUploadingField(field === 'artworkUrl' ? 'artwork' : 'prefix');
    try {
      const reader = new FileReader();
      const base64Data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Read failed'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/uploads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          base64Data,
          purpose: field === 'prefixTextureUrl' ? 'prefix_texture' : 'product_artwork',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Upload failed.', 'error');
        return;
      }
      setEditing((prev) => (prev ? { ...prev, [field]: data.url } : prev));
      pushToast(
        field === 'prefixTextureUrl'
          ? 'Custom rank prefix texture uploaded.'
          : 'Product artwork uploaded.',
        'success'
      );
    } catch {
      pushToast('Failed to upload image asset.', 'error');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload = {
        ...editing,
        perks: (editing.perks || []).map((p) => p.trim()).filter(Boolean),
      };
      const url = isNew
        ? '/api/admin/products'
        : `/api/admin/products/${editing.id}`;
      const method = isNew ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(data.error || 'Failed to save product.', 'error');
        return;
      }
      setEditing(null);
      await Promise.all([onRefresh(), refreshStore()]);
      pushToast(isNew ? 'Product created.' : 'Product updated.', 'success');
    } catch {
      pushToast('Network error saving product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: Product) => {
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        pushToast('Unable to delete product.', 'error');
        return;
      }
      await Promise.all([onRefresh(), refreshStore()]);
      pushToast(`Removed ${product.name}.`, 'info');
    } catch {
      pushToast('Error deleting product.', 'error');
    }
  };

  const toggleDuration = (dur: DurationOption) => {
    if (!editing) return;
    const cur = editing.durationsSupported || [];
    const next = cur.includes(dur) ? cur.filter((d) => d !== dur) : [...cur, dur];
    setEditing({
      ...editing,
      durationsSupported: next.length > 0 ? next : ['Lifetime'],
    });
  };

  const toggleGamemode = (mode: string) => {
    if (!editing) return;
    const cur = editing.gamemodesSupported || [];
    const next = cur.includes(mode) ? cur.filter((m) => m !== mode) : [...cur, mode];
    setEditing({ ...editing, gamemodesSupported: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Product Management
          </h2>
          <p className="text-xs text-[#A5ADB5] mt-1">
            Manage Ranks and Crate Keys, INR pricing, perks, product artwork, and custom rank prefix PNG textures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex p-1 rounded-lg bg-[#111519] border border-white/10">
            {(['All', 'Ranks', 'Crate Keys'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilterCat(c)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  filterCat === c
                    ? 'bg-[#F0A52B] text-[#0B0D0F]'
                    : 'text-[#A5ADB5] hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsNew(true);
              setEditing({
                ...EMPTY_FORM,
                gamemodesSupported: [...availableGamemodes],
              });
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Product Table */}
      <div className="overflow-x-auto rounded-2xl bg-[#111519] border border-white/10">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs text-[#A5ADB5] uppercase tracking-wider">
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Prefix Preview</th>
              <th className="py-3 px-4 text-right">30 Days</th>
              <th className="py-3 px-4 text-right">Lifetime / Unit</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {visibleProducts.map((p) => (
              <tr key={p.id} className="hover:bg-[#151A1F]/70">
                <td className="py-3.5 px-4">
                  <div className="font-semibold text-white">{p.name}</div>
                  <div className="text-xs text-[#A5ADB5]">
                    {p.gamemodesSupported.join(', ')}
                    {p.featured ? ' · Featured' : ''}
                  </div>
                </td>
                <td className="py-3.5 px-4 text-xs text-[#A5ADB5]">{p.category}</td>
                <td className="py-3.5 px-4">
                  {p.category === 'Ranks' ? (
                    <div className="max-w-[210px]">
                      <RankPrefixPreview
                        rankName={p.name}
                        prefixTextureUrl={p.prefixTextureUrl}
                        prefixTagText={p.prefixTagText}
                        prefixColors={p.prefixColors}
                        size="sm"
                      />
                    </div>
                  ) : (
                    <span className="text-xs text-[#A5ADB5]">—</span>
                  )}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                  {p.price30Days ? formatINR(p.price30Days) : '—'}
                </td>
                <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#FFCA66]">
                  {formatINR(p.priceLifetime)}
                </td>
                <td className="py-3.5 px-4 text-xs">
                  <span
                    className={
                      p.enabled ? 'text-[#45C878] font-medium' : 'text-[#EF5350]'
                    }
                  >
                    {p.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                  <button
                    type="button"
                    aria-label={`Edit ${p.name}`}
                    onClick={() => {
                      setIsNew(false);
                      setEditing({ ...p });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#151A1F] border border-white/10 text-xs text-white hover:border-[#F0A52B] cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${p.name}`}
                    onClick={() => handleDelete(p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#151A1F] border border-white/10 text-xs text-[#EF5350] hover:border-[#EF5350] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#111519] border border-white/15 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <h3 className="font-display text-xl font-bold text-white">
                {isNew ? 'Create Store Product' : `Edit ${editing.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close product editor"
                className="w-8 h-8 rounded-lg bg-[#151A1F] border border-white/10 flex items-center justify-center text-[#A5ADB5] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#A5ADB5] mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={editing.name || ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A5ADB5] mb-1">
                  Category (Ranks or Crate Keys ONLY)
                </label>
                <select
                  value={editing.category || 'Ranks'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      category: e.target.value as StoreCategoryName,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
                >
                  <option value="Ranks">Ranks</option>
                  <option value="Crate Keys">Crate Keys</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#A5ADB5] mb-1">
                Short Description
              </label>
              <textarea
                rows={2}
                required
                value={editing.shortDescription || ''}
                onChange={(e) =>
                  setEditing({ ...editing, shortDescription: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
              />
            </div>

            {/* Pricing */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-[#A5ADB5] mb-1">
                  {editing.category === 'Ranks' ? 'Lifetime Price (₹)' : 'Unit Price (₹)'}
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editing.priceLifetime ?? 0}
                  onChange={(e) =>
                    setEditing({ ...editing, priceLifetime: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A5ADB5] mb-1">
                  Original Price (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editing.originalPriceLifetime ?? ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      originalPriceLifetime: e.target.value
                        ? Number(e.target.value)
                        : undefined,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm font-mono text-white"
                />
              </div>
              {editing.category === 'Ranks' && (
                <>
                  <div>
                    <label className="block text-xs text-[#A5ADB5] mb-1">
                      30 Days Price (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editing.price30Days ?? ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          price30Days: e.target.value
                            ? Number(e.target.value)
                            : undefined,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A5ADB5] mb-1">
                      30D Original (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={editing.originalPrice30Days ?? ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          originalPrice30Days: e.target.value
                            ? Number(e.target.value)
                            : undefined,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm font-mono text-white"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Artwork & Rank Prefix Texture Uploads */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-[#0B0D0F] border border-white/10">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-white">
                  Product Artwork Image
                </span>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#151A1F] border border-white/15 text-xs text-white cursor-pointer hover:border-[#F0A52B]">
                    <ImagePlus className="w-3.5 h-3.5 text-[#F0A52B]" />
                    <span>
                      {uploadingField === 'artwork' ? 'Uploading...' : 'Upload Artwork'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadAsset(file, 'artworkUrl');
                      }}
                    />
                  </label>
                  {editing.artworkUrl && (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, artworkUrl: '' })}
                      className="text-xs text-[#EF5350] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={editing.artworkUrl || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, artworkUrl: e.target.value })
                  }
                  placeholder="Or paste /src/assets/... image path"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#111519] border border-white/10 text-xs text-[#A5ADB5]"
                />
              </div>

              {editing.category === 'Ranks' && (
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-white">
                    Custom Rank Prefix Texture (PNG)
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#151A1F] border border-white/15 text-xs text-white cursor-pointer hover:border-[#F0A52B]">
                      <ImagePlus className="w-3.5 h-3.5 text-[#F0A52B]" />
                      <span>
                        {uploadingField === 'prefix' ? 'Uploading...' : 'Upload Prefix PNG'}
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleUploadAsset(file, 'prefixTextureUrl');
                        }}
                      />
                    </label>
                    {editing.prefixTextureUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({ ...editing, prefixTextureUrl: '' })
                        }
                        className="text-xs text-[#EF5350] cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <RankPrefixPreview
                    rankName={editing.name || 'Rank'}
                    prefixTextureUrl={editing.prefixTextureUrl}
                    prefixTagText={editing.prefixTagText || editing.name}
                    prefixColors={editing.prefixColors}
                    size="sm"
                  />
                </div>
              )}
            </div>

            {/* Gamemodes & Durations */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-medium text-[#A5ADB5] mb-1.5">
                  Supported Gamemodes
                </span>
                <div className="flex flex-wrap gap-2">
                  {availableGamemodes.map((mode) => {
                    const active = (editing.gamemodesSupported || []).includes(mode);
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => toggleGamemode(mode)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                          active
                            ? 'bg-[#F0A52B] border-[#F0A52B] text-[#0B0D0F]'
                            : 'bg-[#0B0D0F] border-white/15 text-[#A5ADB5]'
                        }`}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>
              </div>

              {editing.category === 'Ranks' && (
                <div>
                  <span className="block text-xs font-medium text-[#A5ADB5] mb-1.5">
                    Durations
                  </span>
                  <div className="flex gap-2">
                    {(['30 Days', 'Lifetime'] as DurationOption[]).map((dur) => {
                      const active = (editing.durationsSupported || []).includes(dur);
                      return (
                        <button
                          key={dur}
                          type="button"
                          onClick={() => toggleDuration(dur)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                            active
                              ? 'bg-[#151A1F] border-[#F0A52B] text-[#FFCA66]'
                              : 'bg-[#0B0D0F] border-white/15 text-[#A5ADB5]'
                          }`}
                        >
                          {dur}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Perks Editor */}
            <div>
              <label className="block text-xs font-medium text-[#A5ADB5] mb-1">
                Perks / Contents (one per line)
              </label>
              <textarea
                rows={4}
                value={(editing.perks || []).join('\n')}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    perks: e.target.value.split('\n'),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D0F] border border-white/15 text-sm text-white"
              />
            </div>

            {/* Toggles */}
            <div className="flex flex-wrap items-center gap-6">
              <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.enabled !== false}
                  onChange={(e) =>
                    setEditing({ ...editing, enabled: e.target.checked })
                  }
                />
                <span>Enabled in Store</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.featured)}
                  onChange={(e) =>
                    setEditing({ ...editing, featured: e.target.checked })
                  }
                />
                <span>Featured Product</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl bg-[#151A1F] text-xs font-semibold text-[#A5ADB5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#F0A52B] hover:bg-[#FFCA66] text-[#0B0D0F] text-xs font-bold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
