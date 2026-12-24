import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Edit2, Plus, Trash2 } from 'lucide-react';
import { AdminModal } from '../../components/admin/AdminModal';
import { GradientPicker } from '../../components/admin/GradientPicker';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useAdminData } from '../../context/AdminDataContext';
import { useToast } from '../../context/ToastContext';
import { buildBackgroundCss } from '../../lib/formatters';
import { slugify } from '../../lib/validators';
import {
  deleteCollectionDb,
  reorderCollectionsDb,
  saveCollectionDb,
} from '../../services/adminService';
import type { BgStyle, Collection } from '../../types';

interface CollectionFormState {
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  modification_summary: string;
  cta_text: string;
  image_url: string;
  featured_product_id: string;
  bg_style: BgStyle;
  is_active: boolean;
}

const DEFAULT_BG: BgStyle = {
  type: 'gradient',
  from: '#EC8A8A',
  via: '#F8D4D4',
  to: '#FFFFFF',
  direction: '90deg',
  textColor: '#111111',
};

export function AdminCollectionsPage() {
  const { collections, products, refreshAdminData } = useAdminData();
  const { showToast } = useToast();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editing, setEditing] = useState<Collection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Collection | null>(null);
  const [form, setForm] = useState<CollectionFormState>({
    title: '',
    slug: '',
    subtitle: '',
    description: '',
    modification_summary: '',
    cta_text: 'Discover more',
    image_url: '/images/watch-chronograph.jpg',
    featured_product_id: products[0]?.id || '',
    bg_style: DEFAULT_BG,
    is_active: true,
  });

  const sorted = [...collections].sort((a, b) => a.sort_order - b.sort_order);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      slug: '',
      subtitle: '',
      description: '',
      modification_summary: '',
      cta_text: 'Discover more',
      image_url: '/images/watch-chronograph.jpg',
      featured_product_id: products[0]?.id || '',
      bg_style: DEFAULT_BG,
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const openEdit = (col: Collection) => {
    setEditing(col);
    setForm({
      title: col.title,
      slug: col.slug,
      subtitle: col.subtitle || '',
      description: col.description || '',
      modification_summary: col.modification_summary || '',
      cta_text: col.cta_text || 'Discover more',
      image_url: col.image_url,
      featured_product_id: col.featured_product_id || products[0]?.id || '',
      bg_style: col.bg_style,
      is_active: col.is_active,
    });
    setIsModalOpen(true);
  };

  const moveOrder = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const copy = [...sorted];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    try {
      await reorderCollectionsDb(copy);
      await refreshAdminData();
      showToast('Collection band order saved.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to reorder.', 'error');
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      showToast('Collection title is required.', 'error');
      return;
    }

    try {
      setIsSaving(true);
      await saveCollectionDb(editing?.id ?? null, {
        title: form.title.trim().toUpperCase(),
        slug: form.slug.trim() || slugify(form.title),
        subtitle: form.subtitle.trim() || null,
        description: form.description.trim() || null,
        modification_summary: form.modification_summary.trim() || null,
        image_url: form.image_url.trim() || '/images/watch-chronograph.jpg',
        cta_text: form.cta_text.trim() || 'Discover more',
        bg_style: form.bg_style,
        featured_product_id: form.featured_product_id || null,
        is_active: form.is_active,
        sort_order: editing?.sort_order ?? sorted.length + 1,
      });
      await refreshAdminData();
      setIsModalOpen(false);
      showToast(editing ? 'Collection updated.' : 'Collection added.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save collection.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
            Homepage Collection Sections
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Manage the full-width watch collection bands under &ldquo;Explore the Collection Designed for You&rdquo;.
          </p>
        </div>

        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Collection Band
        </Button>
      </div>

      <div className="space-y-4">
        {sorted.map((col, idx) => (
          <article
            key={col.id}
            className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-xs"
          >
            <div
              className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 items-center gap-5"
              style={{
                background: buildBackgroundCss(col.bg_style),
                color: col.bg_style?.textColor || '#111111',
              }}
            >
              <div className="md:col-span-7 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-white/80 px-2 py-0.5 text-[11px] font-bold text-brand-ink">
                    Band #{idx + 1}
                  </span>
                  <Badge
                    className={
                      col.is_active
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                    }
                  >
                    {col.is_active ? 'Visible' : 'Hidden'}
                  </Badge>
                </div>
                <h2 className="font-sans text-xl font-bold uppercase">{col.title}</h2>
                <p className="text-xs opacity-85 line-clamp-2">
                  {col.modification_summary || col.description}
                </p>
                <p className="text-xs font-medium pt-1">
                  CTA: &ldquo;{col.cta_text} &rsaquo;&rdquo; &rarr; /discover/{col.slug}
                </p>
              </div>

              <div className="md:col-span-3 flex justify-center">
                <img
                  src={col.image_url}
                  alt={col.title}
                  className="h-28 w-auto object-contain mix-blend-multiply"
                />
              </div>

              <div className="md:col-span-2 flex md:flex-col items-center md:items-end justify-end gap-2">
                <div className="flex items-center gap-1 bg-white/90 rounded-lg p-1 border border-neutral-200">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void moveOrder(idx, -1)}
                    aria-label="Move collection up"
                    className="p-1.5 rounded text-neutral-600 hover:bg-neutral-100 disabled:opacity-35"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sorted.length - 1}
                    onClick={() => void moveOrder(idx, 1)}
                    aria-label="Move collection down"
                    className="p-1.5 rounded text-neutral-600 hover:bg-neutral-100 disabled:opacity-35"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 bg-white/90 rounded-lg p-1 border border-neutral-200">
                  <button
                    type="button"
                    onClick={() => openEdit(col)}
                    aria-label={`Edit ${col.title}`}
                    className="p-1.5 rounded text-neutral-700 hover:text-brand-burgundy"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(col)}
                    aria-label={`Delete ${col.title}`}
                    className="p-1.5 rounded text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      <AdminModal
        isOpen={isModalOpen}
        title={editing ? `Edit Collection: ${editing.title}` : 'Add Collection Section'}
        subtitle="Customize the watch showcase text, gradient background, and featured timepiece."
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-5">
          <ImageUploader
            label="Collection Watch Image"
            folder="collections"
            value={form.image_url}
            onChange={(url) => setForm((f) => ({ ...f, image_url: url }))}
          />

          <GradientPicker
            value={form.bg_style}
            onChange={(bg) => setForm((f) => ({ ...f, bg_style: bg }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Collection Heading *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    title: e.target.value,
                    slug: editing ? f.slug : slugify(e.target.value),
                  }))
                }
                placeholder="SOVEREIGN CHRONOGRAPH"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Subtitle (Optional)
              </label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
                placeholder="Fluted Steel Edition"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Link Slug (/discover/...)
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Linked Featured Watch
              </label>
              <select
                value={form.featured_product_id}
                onChange={(e) =>
                  setForm((f) => ({ ...f, featured_product_id: e.target.value }))
                }
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Modification Summary (displayed on Homepage under Discover more)
            </label>
            <textarea
              rows={2}
              value={form.modification_summary}
              onChange={(e) =>
                setForm((f) => ({ ...f, modification_summary: e.target.value }))
              }
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-ink cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="h-4 w-4 accent-brand-burgundy"
            />
            Visible on Homepage
          </label>

          <div className="flex justify-end gap-3 pt-2 border-t border-neutral-100">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSaving}>
              {editing ? 'Save Collection' : 'Add Collection'}
            </Button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Collection Band?"
        description={`Permanently remove "${deleteTarget?.title}" from the homepage collections list?`}
        confirmLabel="Delete Collection"
        onConfirm={() => {
          if (!deleteTarget) return;
          void deleteCollectionDb(deleteTarget.id)
            .then(() => refreshAdminData())
            .then(() => {
              showToast(`Removed "${deleteTarget.title}".`, 'info');
              setDeleteTarget(null);
            })
            .catch((err) =>
              showToast(err instanceof Error ? err.message : 'Unable to delete.', 'error'),
            );
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
