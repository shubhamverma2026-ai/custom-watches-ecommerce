import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Edit2, Plus, Trash2 } from 'lucide-react';
import { AdminModal } from '../../components/admin/AdminModal';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useAdminData } from '../../context/AdminDataContext';
import { useToast } from '../../context/ToastContext';
import {
  deleteBannerDb,
  reorderBannersDb,
  saveBannerDb,
} from '../../services/adminService';
import type { HeroBanner } from '../../types';

interface BannerFormState {
  heading: string;
  subheading: string;
  discount_text: string;
  cta_text: string;
  cta_link: string;
  image_url: string;
  is_active: boolean;
}

const EMPTY_BANNER: BannerFormState = {
  heading: '',
  subheading: 'UP TO',
  discount_text: '25%',
  cta_text: 'SHOP NOW',
  cta_link: '/shop',
  image_url: '',
  is_active: true,
};

export function AdminBannersPage() {
  const { banners, refreshAdminData } = useAdminData();
  const { showToast } = useToast();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editing, setEditing] = useState<HeroBanner | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HeroBanner | null>(null);
  const [form, setForm] = useState<BannerFormState>(EMPTY_BANNER);

  const sorted = [...banners].sort((a, b) => a.sort_order - b.sort_order);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_BANNER);
    setIsModalOpen(true);
  };

  const openEdit = (banner: HeroBanner) => {
    setEditing(banner);
    setForm({
      heading: banner.heading,
      subheading: banner.subheading || '',
      discount_text: banner.discount_text || '',
      cta_text: banner.cta_text,
      cta_link: banner.cta_link,
      image_url: banner.image_url,
      is_active: banner.is_active,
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
      await reorderBannersDb(copy);
      await refreshAdminData();
      showToast('Banner slide order updated.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to reorder.', 'error');
    }
  };

  const toggleActive = async (banner: HeroBanner) => {
    try {
      await saveBannerDb(banner.id, {
        heading: banner.heading,
        subheading: banner.subheading,
        discount_text: banner.discount_text,
        cta_text: banner.cta_text,
        cta_link: banner.cta_link,
        image_url: banner.image_url,
        mobile_image_url: banner.mobile_image_url,
        is_active: !banner.is_active,
        sort_order: banner.sort_order,
      });
      await refreshAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to toggle banner.', 'error');
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (form.heading.trim().length < 2) {
      showToast('Banner heading is required.', 'error');
      return;
    }

    try {
      setIsSaving(true);
      await saveBannerDb(editing?.id ?? null, {
        heading: form.heading.trim(),
        subheading: form.subheading.trim() || null,
        discount_text: form.discount_text.trim() || null,
        cta_text: form.cta_text.trim() || 'SHOP NOW',
        cta_link: form.cta_link.trim() || '/shop',
        image_url: form.image_url.trim(),
        mobile_image_url: null,
        is_active: form.is_active,
        sort_order: editing?.sort_order ?? sorted.length + 1,
      });
      await refreshAdminData();
      setIsModalOpen(false);
      showToast(
        editing ? 'Updated promotional banner.' : 'Added new promotional banner.',
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save banner.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
            Hero Promotional Banners
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Upload seasonal banners, update discount offers, edit CTA links, and reorder homepage slides.
          </p>
        </div>

        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Banner Slide
        </Button>
      </div>

      <div className="space-y-4">
        {sorted.map((banner, idx) => (
          <article
            key={banner.id}
            className="rounded-xl border border-neutral-200 bg-white p-5 flex flex-col md:flex-row items-start md:items-center gap-5 shadow-xs"
          >
            <div className="w-full md:w-64 h-32 rounded-lg overflow-hidden border border-neutral-200 shrink-0 bg-brand-cream flex flex-col items-center justify-center p-4 text-center relative">
              {banner.image_url ? (
                <img
                  src={banner.image_url}
                  alt={banner.heading}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-brand-burgundy">
                    {banner.subheading} {banner.discount_text}
                  </span>
                  <span className="font-editorial text-lg font-semibold text-brand-burgundy mt-1">
                    {banner.heading}
                  </span>
                  <span className="mt-2 bg-brand-burgundy text-white px-3 py-0.5 text-[10px] font-semibold uppercase">
                    {banner.cta_text}
                  </span>
                </>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-neutral-500">Slide #{idx + 1}</span>
                <button type="button" onClick={() => void toggleActive(banner)}>
                  <Badge
                    className={
                      banner.is_active
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                    }
                  >
                    {banner.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </button>
              </div>
              <h2 className="font-editorial text-xl font-semibold text-brand-ink">
                {banner.heading}
              </h2>
              <p className="text-xs text-neutral-600">
                Offer: <strong>{banner.subheading} {banner.discount_text}</strong> &bull; Button:{' '}
                <strong>{banner.cta_text}</strong> &rarr;{' '}
                <code className="text-brand-burgundy">{banner.cta_link}</code>
              </p>
            </div>

            <div className="flex items-center gap-2 self-end md:self-center">
              <div className="flex items-center gap-1 border border-neutral-200 rounded-lg p-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void moveOrder(idx, -1)}
                  aria-label="Move slide up"
                  className="p-1.5 rounded text-neutral-600 hover:bg-neutral-100 disabled:opacity-35"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === sorted.length - 1}
                  onClick={() => void moveOrder(idx, 1)}
                  aria-label="Move slide down"
                  className="p-1.5 rounded text-neutral-600 hover:bg-neutral-100 disabled:opacity-35"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => openEdit(banner)}
                aria-label={`Edit ${banner.heading}`}
                className="rounded-lg p-2 border border-neutral-200 text-neutral-700 hover:text-brand-burgundy hover:border-brand-burgundy"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(banner)}
                aria-label={`Delete ${banner.heading}`}
                className="rounded-lg p-2 border border-neutral-200 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </article>
        ))}
      </div>

      <AdminModal
        isOpen={isModalOpen}
        title={editing ? 'Edit Hero Banner' : 'Add Hero Banner'}
        subtitle="Leave banner image empty to use the signature editorial cream & burgundy promo layout."
        onClose={() => setIsModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <ImageUploader
            label="Custom Banner Image (Optional)"
            folder="banners"
            value={form.image_url}
            onChange={(url) => setForm((f) => ({ ...f, image_url: url }))}
            helperText="Upload a wide banner photo or leave blank to use the built-in editorial frame."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Main Promotional Heading *
              </label>
              <input
                type="text"
                value={form.heading}
                onChange={(e) => setForm((f) => ({ ...f, heading: e.target.value }))}
                placeholder="GIFT of TIME"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Subheading / Prefix
              </label>
              <input
                type="text"
                value={form.subheading}
                onChange={(e) => setForm((f) => ({ ...f, subheading: e.target.value }))}
                placeholder="UP TO"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Discount Highlight
              </label>
              <input
                type="text"
                value={form.discount_text}
                onChange={(e) => setForm((f) => ({ ...f, discount_text: e.target.value }))}
                placeholder="30%"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Button Text
              </label>
              <input
                type="text"
                value={form.cta_text}
                onChange={(e) => setForm((f) => ({ ...f, cta_text: e.target.value }))}
                placeholder="SHOP NOW"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Button Destination Link
              </label>
              <input
                type="text"
                value={form.cta_link}
                onChange={(e) => setForm((f) => ({ ...f, cta_link: e.target.value }))}
                placeholder="/shop"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-mono focus:border-brand-burgundy focus:outline-none"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-ink cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="h-4 w-4 accent-brand-burgundy"
            />
            Active on Homepage
          </label>

          <div className="flex justify-end gap-3 pt-2 border-t border-neutral-100">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSaving}>
              {editing ? 'Save Banner' : 'Create Banner'}
            </Button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Hero Banner?"
        description={`Remove banner "${deleteTarget?.heading}" from the homepage carousel?`}
        confirmLabel="Delete Banner"
        onConfirm={() => {
          if (!deleteTarget) return;
          void deleteBannerDb(deleteTarget.id)
            .then(() => refreshAdminData())
            .then(() => {
              showToast(`Deleted "${deleteTarget.heading}".`, 'info');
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
