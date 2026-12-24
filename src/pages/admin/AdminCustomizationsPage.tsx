import { useState, type FormEvent } from 'react';
import { Edit2, Plus, Sliders, Trash2 } from 'lucide-react';
import { AdminModal } from '../../components/admin/AdminModal';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useAdminData } from '../../context/AdminDataContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../lib/formatters';
import {
  deleteCustomizationGroupDb,
  deleteCustomizationOptionDb,
  saveCustomizationGroupDb,
  saveCustomizationOptionDb,
} from '../../services/adminService';
import type { CustomizationGroup, CustomizationOption } from '../../types';

export function AdminCustomizationsPage() {
  const { customizationGroups, products, siteSettings, refreshAdminData } =
    useAdminData();
  const { showToast } = useToast();

  const [isSaving, setIsSaving] = useState(false);

  // Group modal state
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<CustomizationGroup | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupTitle, setGroupTitle] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [selectionType, setSelectionType] = useState<'single' | 'multiple'>('single');
  const [isRequired, setIsRequired] = useState(true);
  const [groupActive, setGroupActive] = useState(true);

  // Option modal state
  const [optionModalOpen, setOptionModalOpen] = useState(false);
  const [targetGroupId, setTargetGroupId] = useState<string>('');
  const [editingOption, setEditingOption] = useState<CustomizationOption | null>(null);
  const [optName, setOptName] = useState('');
  const [optDesc, setOptDesc] = useState('');
  const [optSwatch, setOptSwatch] = useState('#151515');
  const [optImage, setOptImage] = useState('');
  const [optPrice, setOptPrice] = useState('0');
  const [optActive, setOptActive] = useState(true);

  const [deleteGroupTarget, setDeleteGroupTarget] = useState<CustomizationGroup | null>(null);
  const [deleteOptionTarget, setDeleteOptionTarget] = useState<CustomizationOption | null>(null);

  const openNewGroup = () => {
    setEditingGroup(null);
    setGroupName('');
    setGroupTitle('');
    setGroupDesc('');
    setSelectionType('single');
    setIsRequired(true);
    setGroupActive(true);
    setGroupModalOpen(true);
  };

  const openEditGroup = (grp: CustomizationGroup) => {
    setEditingGroup(grp);
    setGroupName(grp.name);
    setGroupTitle(grp.display_title);
    setGroupDesc(grp.description || '');
    setSelectionType(grp.selection_type);
    setIsRequired(grp.is_required);
    setGroupActive(grp.is_active);
    setGroupModalOpen(true);
  };

  const saveGroup = async (e: FormEvent) => {
    e.preventDefault();
    if (groupName.trim().length < 2 || groupTitle.trim().length < 2) {
      showToast('Please enter both a group label and customer-facing title.', 'error');
      return;
    }

    try {
      setIsSaving(true);
      await saveCustomizationGroupDb(editingGroup?.id ?? null, {
        name: groupName.trim(),
        display_title: groupTitle.trim(),
        description: groupDesc.trim() || null,
        selection_type: selectionType,
        is_required: isRequired,
        is_active: groupActive,
      });
      await refreshAdminData();
      setGroupModalOpen(false);
      showToast(
        editingGroup
          ? `Updated customization group "${groupName.trim()}".`
          : `Created customization group "${groupName.trim()}".`,
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save group.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const openNewOption = (groupId: string) => {
    setTargetGroupId(groupId);
    setEditingOption(null);
    setOptName('');
    setOptDesc('');
    setOptSwatch('#151515');
    setOptImage('');
    setOptPrice('0');
    setOptActive(true);
    setOptionModalOpen(true);
  };

  const openEditOption = (groupId: string, opt: CustomizationOption) => {
    setTargetGroupId(groupId);
    setEditingOption(opt);
    setOptName(opt.name);
    setOptDesc(opt.description || '');
    setOptSwatch(opt.swatch_hex || '#151515');
    setOptImage(opt.image_url || '');
    setOptPrice(String(opt.additional_price));
    setOptActive(opt.is_active);
    setOptionModalOpen(true);
  };

  const saveOption = async (e: FormEvent) => {
    e.preventDefault();
    if (optName.trim().length < 2) {
      showToast('Option name is required.', 'error');
      return;
    }
    const price = Number(optPrice);
    if (!Number.isFinite(price) || price < 0) {
      showToast('Additional charge must be 0 or greater.', 'error');
      return;
    }

    const parentGroup = customizationGroups.find((g) => g.id === targetGroupId);
    const nextSortOrder =
      editingOption?.sort_order ?? (parentGroup?.options?.length || 0) + 1;

    try {
      setIsSaving(true);
      await saveCustomizationOptionDb(editingOption?.id ?? null, {
        group_id: targetGroupId,
        name: optName.trim(),
        description: optDesc.trim() || null,
        image_url: optImage.trim() || null,
        swatch_hex: optSwatch || null,
        additional_price: price,
        is_active: optActive,
        sort_order: nextSortOrder,
      });
      await refreshAdminData();
      setOptionModalOpen(false);
      showToast(
        editingOption
          ? `Updated option "${optName.trim()}".`
          : `Added option "${optName.trim()}".`,
        'success',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save option.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
            Watch Customizations &amp; Modifications
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Create dial finish and case groups with extra pricing, then assign them per watch inside Products.
          </p>
        </div>

        <Button variant="primary" onClick={openNewGroup}>
          <Plus className="h-4 w-4" />
          New Customization Group
        </Button>
      </div>

      <div className="space-y-6">
        {customizationGroups.map((group) => {
          const assignedWatches = products.filter((p) =>
            p.customizations?.some((pc) => pc.group_id === group.id),
          );
          const options = [...(group.options || [])].sort(
            (a, b) => a.sort_order - b.sort_order,
          );

          return (
            <section
              key={group.id}
              className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-xs"
            >
              <div className="bg-brand-cream/40 border-b border-neutral-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Sliders className="h-4 w-4 text-brand-burgundy" />
                    <h2 className="font-editorial text-xl font-semibold text-brand-ink">
                      {group.display_title}
                    </h2>
                    <Badge
                      className={
                        group.is_active
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-neutral-100 text-neutral-600 border-neutral-200'
                      }
                    >
                      {group.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                    <Badge className="bg-white text-neutral-700 border-neutral-200">
                      {group.selection_type === 'single' ? 'Single Choice' : 'Multiple Choice'}
                    </Badge>
                  </div>
                  <p className="text-xs text-neutral-600">
                    Label: <strong>{group.name}</strong> &bull; Used on{' '}
                    <strong>{assignedWatches.length}</strong>{' '}
                    {assignedWatches.length === 1 ? 'watch' : 'watches'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openNewOption(group.id)}
                  >
                    + Add Option
                  </Button>
                  <button
                    type="button"
                    onClick={() => openEditGroup(group)}
                    aria-label={`Edit ${group.name}`}
                    className="rounded-lg border border-neutral-200 bg-white p-2 text-neutral-700 hover:text-brand-burgundy"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteGroupTarget(group)}
                    aria-label={`Delete ${group.name}`}
                    className="rounded-lg border border-neutral-200 bg-white p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="p-5">
                {options.length === 0 ? (
                  <p className="text-xs text-neutral-500 italic">
                    No choices yet. Click &ldquo;+ Add Option&rdquo; to create your first choice.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {options.map((opt) => (
                      <div
                        key={opt.id}
                        className="flex items-start gap-3 rounded-lg border border-neutral-200 p-3.5 bg-neutral-50/50"
                      >
                        {opt.image_url ? (
                          <img
                            src={opt.image_url}
                            alt={opt.name}
                            className="h-10 w-10 rounded object-cover border border-neutral-200 shrink-0"
                          />
                        ) : (
                          <span
                            className="h-7 w-7 rounded-full border border-neutral-300 shrink-0 mt-0.5"
                            style={{ backgroundColor: opt.swatch_hex || '#E5E7EB' }}
                          />
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-1">
                            <p className="text-sm font-semibold text-brand-ink truncate">
                              {opt.name}
                            </p>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditOption(group.id, opt)}
                                aria-label={`Edit ${opt.name}`}
                                className="p-1 text-neutral-500 hover:text-brand-burgundy"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteOptionTarget(opt)}
                                aria-label={`Delete ${opt.name}`}
                                className="p-1 text-rose-500 hover:text-rose-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {opt.description && (
                            <p className="text-xs text-neutral-500 line-clamp-2 mt-0.5">
                              {opt.description}
                            </p>
                          )}

                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="font-semibold text-brand-burgundy">
                              {opt.additional_price > 0
                                ? `+ ${formatPrice(opt.additional_price, siteSettings.currency_symbol)}`
                                : 'Included'}
                            </span>
                            {!opt.is_active && (
                              <span className="text-[10px] uppercase tracking-wider text-neutral-400">
                                Disabled
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <AdminModal
        isOpen={groupModalOpen}
        title={editingGroup ? 'Edit Customization Group' : 'New Customization Group'}
        onClose={() => setGroupModalOpen(false)}
        maxWidth="lg"
      >
        <form onSubmit={saveGroup} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Internal Label (e.g. Dial Finish) *
              </label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Customer Display Title *
              </label>
              <input
                type="text"
                value={groupTitle}
                onChange={(e) => setGroupTitle(e.target.value)}
                placeholder="Select Dial Finish"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={groupDesc}
              onChange={(e) => setGroupDesc(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Selection Mode
              </label>
              <select
                value={selectionType}
                onChange={(e) =>
                  setSelectionType(e.target.value as 'single' | 'multiple')
                }
                className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
              >
                <option value="single">Single Choice</option>
                <option value="multiple">Multiple Choice</option>
              </select>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-ink pt-4">
              <input
                type="checkbox"
                checked={isRequired}
                onChange={(e) => setIsRequired(e.target.checked)}
                className="h-4 w-4 accent-brand-burgundy"
              />
              Required Selection
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-ink pt-4">
              <input
                type="checkbox"
                checked={groupActive}
                onChange={(e) => setGroupActive(e.target.checked)}
                className="h-4 w-4 accent-brand-burgundy"
              />
              Active
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-neutral-100">
            <Button type="button" variant="secondary" onClick={() => setGroupModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSaving}>
              {editingGroup ? 'Save Group' : 'Create Group'}
            </Button>
          </div>
        </form>
      </AdminModal>

      <AdminModal
        isOpen={optionModalOpen}
        title={editingOption ? 'Edit Option Choice' : 'Add Option Choice'}
        onClose={() => setOptionModalOpen(false)}
        maxWidth="lg"
      >
        <form onSubmit={saveOption} className="space-y-4">
          <ImageUploader
            label="Option Thumbnail (Optional — uses color swatch if blank)"
            folder="options"
            value={optImage}
            onChange={setOptImage}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Choice Name *
              </label>
              <input
                type="text"
                value={optName}
                onChange={(e) => setOptName(e.target.value)}
                placeholder="e.g. Alligator-Embossed Leather"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Extra Charge ({siteSettings.currency_symbol})
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={optPrice}
                onChange={(e) => setOptPrice(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Color Swatch
              </label>
              <input
                type="color"
                value={optSwatch}
                onChange={(e) => setOptSwatch(e.target.value)}
                className="h-9 w-24 rounded border border-neutral-300 bg-white p-0.5 cursor-pointer"
              />
            </div>

            <div className="flex items-center pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-ink">
                <input
                  type="checkbox"
                  checked={optActive}
                  onChange={(e) => setOptActive(e.target.checked)}
                  className="h-4 w-4 accent-brand-burgundy"
                />
                Option Enabled
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Short Description
            </label>
            <textarea
              rows={2}
              value={optDesc}
              onChange={(e) => setOptDesc(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-neutral-100">
            <Button type="button" variant="secondary" onClick={() => setOptionModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSaving}>
              {editingOption ? 'Save Choice' : 'Add Choice'}
            </Button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        isOpen={Boolean(deleteGroupTarget)}
        title="Delete Customization Group?"
        description={`Remove "${deleteGroupTarget?.display_title}" and all of its options?`}
        confirmLabel="Delete Group"
        onConfirm={() => {
          if (!deleteGroupTarget) return;
          void deleteCustomizationGroupDb(deleteGroupTarget.id)
            .then(() => refreshAdminData())
            .then(() => {
              showToast(`Deleted "${deleteGroupTarget.display_title}".`, 'info');
              setDeleteGroupTarget(null);
            })
            .catch((err) =>
              showToast(err instanceof Error ? err.message : 'Unable to delete.', 'error'),
            );
        }}
        onCancel={() => setDeleteGroupTarget(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteOptionTarget)}
        title="Delete Option?"
        description={`Remove "${deleteOptionTarget?.name}" from this customization group?`}
        confirmLabel="Delete Option"
        onConfirm={() => {
          if (!deleteOptionTarget) return;
          void deleteCustomizationOptionDb(deleteOptionTarget.id)
            .then(() => refreshAdminData())
            .then(() => {
              showToast(`Deleted "${deleteOptionTarget.name}".`, 'info');
              setDeleteOptionTarget(null);
            })
            .catch((err) =>
              showToast(err instanceof Error ? err.message : 'Unable to delete.', 'error'),
            );
        }}
        onCancel={() => setDeleteOptionTarget(null)}
      />
    </div>
  );
}
