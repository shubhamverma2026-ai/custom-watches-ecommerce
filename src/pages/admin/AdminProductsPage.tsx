import { useMemo, useState, type FormEvent } from 'react';
import { Edit2, Maximize2, Plus, Search, SlidersHorizontal, Trash2 } from 'lucide-react';
import { AdminModal } from '../../components/admin/AdminModal';
import { DialFrameEditorModal } from '../../components/admin/DialFrameEditorModal';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { WatchDialOverlay } from '../../components/product/WatchDialOverlay';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useAdminData } from '../../context/AdminDataContext';
import { useToast } from '../../context/ToastContext';
import { DEFAULT_DIAL_CONFIG, normalizeDialConfig } from '../../lib/dialCanvas';
import { formatPrice } from '../../lib/formatters';
import { slugify } from '../../lib/validators';
import {
  deleteProductDb,
  saveProductDb,
  toggleProductActiveDb,
} from '../../services/adminService';
import type { DialConfig, Product, WatchHandsStyle } from '../../types';

interface ProductFormState {
  name: string;
  slug: string;
  category_id: string;
  sku: string;
  base_price: string;
  compare_at_price: string;
  stock_quantity: string;
  short_description: string;
  description: string;
  image_url: string;
  is_active: boolean;
  is_featured: boolean;
  assignedGroupIds: string[];
  dial_config: DialConfig;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  slug: '',
  category_id: '',
  sku: '',
  base_price: '799',
  compare_at_price: '',
  stock_quantity: '15',
  short_description: '',
  description: '',
  image_url: '/images/watch-chronograph.jpg',
  is_active: true,
  is_featured: true,
  assignedGroupIds: [],
  dial_config: DEFAULT_DIAL_CONFIG,
};

export function AdminProductsPage() {
  const {
    products,
    categories,
    customizationGroups,
    siteSettings,
    refreshAdminData,
  } = useAdminData();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft' | 'out_of_stock'>('all');

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFrameModalOpen, setIsFrameModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter && p.category_id !== categoryFilter) return false;
      if (statusFilter === 'active' && !p.is_active) return false;
      if (statusFilter === 'draft' && p.is_active) return false;
      if (statusFilter === 'out_of_stock' && p.stock_quantity > 0) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.category?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, categoryFilter, statusFilter]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id || '',
      sku: `CW-${Math.floor(100 + Math.random() * 899)}`,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    const primaryImg =
      product.images?.find((img) => img.is_primary)?.image_url ||
      product.images?.[0]?.image_url ||
      '';
    setForm({
      name: product.name,
      slug: product.slug,
      category_id: product.category_id || categories[0]?.id || '',
      sku: product.sku,
      base_price: String(product.base_price),
      compare_at_price: product.compare_at_price ? String(product.compare_at_price) : '',
      stock_quantity: String(product.stock_quantity),
      short_description: product.short_description || '',
      description: product.description || '',
      image_url: primaryImg,
      is_active: product.is_active,
      is_featured: product.is_featured,
      assignedGroupIds: (product.customizations || []).map((pc) => pc.group_id),
      dial_config: normalizeDialConfig(product.dial_config),
    });
    setIsModalOpen(true);
  };

  const toggleGroupAssignment = (groupId: string) => {
    setForm((prev) => ({
      ...prev,
      assignedGroupIds: prev.assignedGroupIds.includes(groupId)
        ? prev.assignedGroupIds.filter((id) => id !== groupId)
        : [...prev.assignedGroupIds, groupId],
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      showToast('Please enter a watch name.', 'error');
      return;
    }
    const basePrice = Number(form.base_price);
    const stockQty = Number(form.stock_quantity);
    if (!Number.isFinite(basePrice) || basePrice < 0) {
      showToast('Please enter a valid price.', 'error');
      return;
    }
    if (!Number.isInteger(stockQty) || stockQty < 0) {
      showToast('Stock quantity must be 0 or higher.', 'error');
      return;
    }

    try {
      setIsSaving(true);
      await saveProductDb(editingProduct?.id ?? null, {
        name: form.name.trim(),
        slug: form.slug.trim() || slugify(form.name),
        category_id: form.category_id || null,
        sku: form.sku.trim() || `CW-${Date.now()}`,
        base_price: basePrice,
        compare_at_price: form.compare_at_price ? Number(form.compare_at_price) : null,
        stock_quantity: stockQty,
        short_description: form.short_description.trim() || null,
        description: form.description.trim() || null,
        is_active: form.is_active,
        is_featured: form.is_featured,
        image_url: form.image_url.trim() || '/images/watch-openheart.jpg',
        assignedGroupIds: form.assignedGroupIds,
        dial_config: form.dial_config,
      });

      await refreshAdminData();
      setIsModalOpen(false);
      showToast(
        editingProduct
          ? `Updated "${form.name.trim()}" in Supabase.`
          : `Added "${form.name.trim()}" to catalog.`,
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save watch.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePublished = async (product: Product) => {
    try {
      await toggleProductActiveDb(product.id, !product.is_active);
      await refreshAdminData();
      showToast(
        `${product.name} ${product.is_active ? 'hidden from' : 'published to'} storefront.`,
        'info',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update visibility.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteProductDb(deleteTarget.id);
      await refreshAdminData();
      showToast(`Deleted "${deleteTarget.name}".`, 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete watch.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
            Watches &amp; Products
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Add wristwatches, upload studio photos, set pricing &amp; stock, and assign customization groups.
          </p>
        </div>

        <Button variant="primary" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add New Watch
        </Button>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search watches by name or SKU..."
            className="w-full rounded-lg border border-neutral-300 pl-9 pr-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | 'active' | 'draft' | 'out_of_stock')
          }
          className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="active">Published Only</option>
          <option value="draft">Drafts / Hidden</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-xs">
        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-neutral-600">No watches match your current filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-5 py-3">Watch</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Customizations</th>
                  <th className="px-4 py-3">Visibility</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredProducts.map((product) => {
                  const thumb =
                    product.images?.find((img) => img.is_primary)?.image_url ||
                    product.images?.[0]?.image_url ||
                    '/images/watch-openheart.jpg';
                  return (
                    <tr key={product.id} className="hover:bg-neutral-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={thumb}
                            alt={product.name}
                            className="h-12 w-12 rounded-lg border border-neutral-200 bg-white p-1 object-contain shrink-0"
                          />
                          <div>
                            <p className="font-semibold text-brand-ink">{product.name}</p>
                            <p className="text-xs text-neutral-500 font-mono">{product.sku}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-neutral-700">
                        {product.category?.name || 'Uncategorized'}
                      </td>

                      <td className="px-4 py-3.5 font-semibold text-brand-ink">
                        {formatPrice(product.base_price, siteSettings.currency_symbol)}
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge
                          className={
                            product.stock_quantity === 0
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : product.stock_quantity <= 10
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }
                        >
                          {product.stock_quantity === 0
                            ? 'Out of Stock'
                            : `${product.stock_quantity} in stock`}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-neutral-600">
                        <span className="inline-flex items-center gap-1">
                          <SlidersHorizontal className="h-3.5 w-3.5 text-brand-burgundy" />
                          {product.customizations?.length || 0} groups
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => void handleTogglePublished(product)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                            product.is_active
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-neutral-100 text-neutral-600 border-neutral-200 hover:bg-neutral-200'
                          }`}
                        >
                          {product.is_active ? 'Published' : 'Hidden'}
                        </button>
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            aria-label={`Edit ${product.name}`}
                            className="rounded-lg p-2 text-neutral-600 hover:bg-brand-cream hover:text-brand-burgundy transition-colors"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            aria-label={`Delete ${product.name}`}
                            className="rounded-lg p-2 text-neutral-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdminModal
        isOpen={isModalOpen}
        title={editingProduct ? `Edit Watch: ${editingProduct.name}` : 'Add New Watch'}
        subtitle="Configure watch details, pricing, stock, imagery, and customization options."
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-5">
          <ImageUploader
            label="Primary Watch Image"
            folder="products"
            value={form.image_url}
            onChange={(url) => setForm((f) => ({ ...f, image_url: url }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Watch Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    name: e.target.value,
                    slug: editingProduct ? f.slug : slugify(e.target.value),
                  }))
                }
                placeholder="e.g. Sovereign Chronograph"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                URL Slug
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                placeholder="sovereign-chronograph"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Category
              </label>
              <select
                value={form.category_id}
                onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                SKU Code *
              </label>
              <input
                type="text"
                value={form.sku}
                onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Base Price ({siteSettings.currency_symbol}) *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.base_price}
                onChange={(e) => setForm((f) => ({ ...f, base_price: e.target.value }))}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Compare-at Price (Optional MRP)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.compare_at_price}
                onChange={(e) =>
                  setForm((f) => ({ ...f, compare_at_price: e.target.value }))
                }
                placeholder="e.g. 1199"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Stock Quantity *
              </label>
              <input
                type="number"
                min="0"
                value={form.stock_quantity}
                onChange={(e) => setForm((f) => ({ ...f, stock_quantity: e.target.value }))}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-5 pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                  className="h-4 w-4 accent-brand-burgundy"
                />
                Published
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm((f) => ({ ...f, is_featured: e.target.checked }))}
                  className="h-4 w-4 accent-brand-burgundy"
                />
                Show in Discover Style
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Short Tagline
            </label>
            <input
              type="text"
              value={form.short_description}
              onChange={(e) =>
                setForm((f) => ({ ...f, short_description: e.target.value }))
              }
              placeholder="Concise one-line watch highlight"
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Full Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-neutral-200 bg-brand-cream/35 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-brand-ink">
                  Custom Photo Dial Printing &amp; Live Watch Alignment
                </p>
                <p className="text-[11px] text-neutral-600">
                  Let customers upload their own photo and calibrate where the circular dial preview sits on this watch photo.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-brand-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.dial_config.allow_custom_photo}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      dial_config: {
                        ...f.dial_config,
                        allow_custom_photo: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 accent-brand-burgundy"
                />
                Enable Photo Dial
              </label>
            </div>

            {form.dial_config.allow_custom_photo && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-5 space-y-2">
                  <button
                    type="button"
                    onClick={() => setIsFrameModalOpen(true)}
                    className="group relative w-full flex items-center justify-center rounded-lg border border-neutral-200 bg-white p-3 hover:border-brand-burgundy transition-colors"
                    title="Click to open interactive dial frame window"
                  >
                    <div className="relative inline-block leading-none">
                      <img
                        src={form.image_url || '/images/watch-openheart.jpg'}
                        alt="Watch dial alignment preview"
                        className="block max-h-44 w-auto max-w-full object-contain"
                      />
                      <WatchDialOverlay dialConfig={form.dial_config} calibrationRingOnly />
                    </div>
                  </button>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsFrameModalOpen(true)}
                    className="w-full"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Open Frame Window
                  </Button>
                  <p className="text-[11px] text-center text-neutral-500">
                    {form.dial_config.frame_shape === 'rounded-square' ? 'Square' : 'Circle'} &bull; Size{' '}
                    <strong>{form.dial_config.size_pct}%</strong> &bull; X:{form.dial_config.center_x_pct}% Y:
                    {form.dial_config.center_y_pct}%
                  </p>
                </div>

                <div className="sm:col-span-7 space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">
                        Extra Print Price ({siteSettings.currency_symbol})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={form.dial_config.additional_price}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            dial_config: {
                              ...f.dial_config,
                              additional_price: Math.max(0, Number(e.target.value) || 0),
                            },
                          }))
                        }
                        className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-burgundy focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">
                        Watch Hands Style
                      </label>
                      <select
                        value={form.dial_config.hands_style}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            dial_config: {
                              ...f.dial_config,
                              hands_style: e.target.value as WatchHandsStyle,
                            },
                          }))
                        }
                        className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs focus:border-brand-burgundy focus:outline-none"
                      >
                        <option value="silver">Silver Hands</option>
                        <option value="gold">Gold Hands</option>
                        <option value="rose-gold">Rose Gold Hands</option>
                        <option value="dark">Dark Steel Hands</option>
                        <option value="white">White Hands</option>
                        <option value="none">No Hands Overlay</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between font-medium text-neutral-700 mb-0.5">
                      <span>Dial Center Left-Right</span>
                      <span>{form.dial_config.center_x_pct}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      step={0.5}
                      value={form.dial_config.center_x_pct}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          dial_config: {
                            ...f.dial_config,
                            center_x_pct: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-brand-burgundy"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-medium text-neutral-700 mb-0.5">
                      <span>Dial Center Top-Bottom</span>
                      <span>{form.dial_config.center_y_pct}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={95}
                      step={0.5}
                      value={form.dial_config.center_y_pct}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          dial_config: {
                            ...f.dial_config,
                            center_y_pct: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-brand-burgundy"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-medium text-neutral-700 mb-0.5">
                      <span>Dial Circle Size</span>
                      <span>{form.dial_config.size_pct}%</span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={90}
                      step={0.5}
                      value={form.dial_config.size_pct}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          dial_config: {
                            ...f.dial_config,
                            size_pct: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-brand-burgundy"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 space-y-2.5">
            <p className="text-xs font-semibold text-brand-ink">
              Assigned Customization Groups (only checked groups appear on this watch)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {customizationGroups.map((group) => {
                const checked = form.assignedGroupIds.includes(group.id);
                return (
                  <label
                    key={group.id}
                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'border-brand-burgundy bg-white text-brand-ink'
                        : 'border-neutral-200 bg-white/60 text-neutral-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleGroupAssignment(group.id)}
                      className="h-4 w-4 accent-brand-burgundy"
                    />
                    <span className="font-medium">{group.display_title}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-neutral-100">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSaving}>
              {editingProduct ? 'Save Watch Changes' : 'Create Watch'}
            </Button>
          </div>
        </form>
      </AdminModal>

      {isFrameModalOpen && (
        <DialFrameEditorModal
          imageUrl={form.image_url || '/images/watch-openheart.jpg'}
          currencySymbol={siteSettings.currency_symbol}
          initialConfig={form.dial_config}
          onApply={(nextConfig) => {
            setForm((f) => ({ ...f, dial_config: nextConfig }));
            setIsFrameModalOpen(false);
            showToast('Dial frame size and position applied to watch.', 'success');
          }}
          onClose={() => setIsFrameModalOpen(false)}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Watch?"
        description={`Are you sure you want to permanently remove "${deleteTarget?.name}" from the database?`}
        confirmLabel="Delete Watch"
        isLoading={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
