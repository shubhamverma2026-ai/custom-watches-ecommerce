import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Edit2, Eye, EyeOff } from 'lucide-react';
import { AdminModal } from '../../components/admin/AdminModal';
import { GradientPicker } from '../../components/admin/GradientPicker';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAdminData } from '../../context/AdminDataContext';
import { useToast } from '../../context/ToastContext';
import {
  reorderHomepageSectionsDb,
  updateHomepageSectionDb,
} from '../../services/adminService';
import type { BgStyle, HomepageSection } from '../../types';

const SECTION_LABELS: Record<string, string> = {
  hero_carousel: 'Promotional Hero Banner Carousel',
  collections_header: 'Collection Divider Heading',
  collections_list: 'Explore the Collection Watch Bands',
  discover_style: 'Discover Your Style Product Carousel',
  testimonials: 'Customer Testimonials (Optional — Off by Default)',
};

export function AdminHomepagePage() {
  const { homepageSections, refreshAdminData } = useAdminData();
  const { showToast } = useToast();

  const [editing, setEditing] = useState<HomepageSection | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [bgStyle, setBgStyle] = useState<BgStyle>({
    type: 'solid',
    from: '#FFFFFF',
    to: '#FFFFFF',
    textColor: '#111111',
  });

  const sorted = [...homepageSections].sort((a, b) => a.sort_order - b.sort_order);

  const toggleVisibility = async (sec: HomepageSection) => {
    try {
      await updateHomepageSectionDb(sec.id, { is_visible: !sec.is_visible });
      await refreshAdminData();
      showToast(
        `${SECTION_LABELS[sec.section_key] || sec.section_key} ${
          sec.is_visible ? 'hidden' : 'shown'
        }.`,
        'info',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update.', 'error');
    }
  };

  const moveOrder = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const copy = [...sorted];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    try {
      await reorderHomepageSectionsDb(copy);
      await refreshAdminData();
      showToast('Homepage section order saved.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to reorder.', 'error');
    }
  };

  const openEdit = (sec: HomepageSection) => {
    setEditing(sec);
    setTitle(sec.title || '');
    setSubtitle(sec.subtitle || '');
    setBgStyle(
      sec.bg_style || {
        type: 'solid',
        from: '#FFFFFF',
        to: '#FFFFFF',
        textColor: '#111111',
      },
    );
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      setIsSaving(true);
      await updateHomepageSectionDb(editing.id, {
        title: title.trim() || null,
        subtitle: subtitle.trim() || null,
        bg_style: bgStyle,
      });
      await refreshAdminData();
      setEditing(null);
      showToast('Homepage section settings updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
          Homepage Layout &amp; Visibility
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Show, hide, reorder, and edit section headings or backgrounds on your storefront homepage.
        </p>
      </div>

      <div className="space-y-3">
        {sorted.map((sec, idx) => (
          <div
            key={sec.id}
            className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-brand-cream px-2 py-0.5 text-[11px] font-bold text-brand-burgundy">
                  #{idx + 1}
                </span>
                <h2 className="font-sans text-base font-semibold text-brand-ink">
                  {SECTION_LABELS[sec.section_key] || sec.section_key}
                </h2>
                <Badge
                  className={
                    sec.is_visible
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                  }
                >
                  {sec.is_visible ? 'Visible' : 'Hidden'}
                </Badge>
              </div>
              {sec.title && (
                <p className="text-xs text-neutral-600">
                  Heading: <strong>{sec.title}</strong>
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <div className="flex items-center gap-1 border border-neutral-200 rounded-lg p-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void moveOrder(idx, -1)}
                  aria-label="Move section up"
                  className="p-1.5 rounded text-neutral-600 hover:bg-neutral-100 disabled:opacity-35"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === sorted.length - 1}
                  onClick={() => void moveOrder(idx, 1)}
                  aria-label="Move section down"
                  className="p-1.5 rounded text-neutral-600 hover:bg-neutral-100 disabled:opacity-35"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void toggleVisibility(sec)}
              >
                {sec.is_visible ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    Hide
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    Show
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={() => openEdit(sec)}
                aria-label={`Edit ${sec.section_key}`}
                className="rounded-lg border border-neutral-200 p-2 text-neutral-700 hover:text-brand-burgundy hover:border-brand-burgundy"
              >
                <Edit2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <AdminModal
        isOpen={Boolean(editing)}
        title={`Edit Section: ${editing ? SECTION_LABELS[editing.section_key] : ''}`}
        onClose={() => setEditing(null)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Section Heading Text
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Subtitle (Optional)
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <GradientPicker value={bgStyle} onChange={setBgStyle} />

          <div className="flex justify-end gap-3 pt-2 border-t border-neutral-100">
            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSaving}>
              Save Section
            </Button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
