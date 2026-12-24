import { Check } from 'lucide-react';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { formatPrice } from '../../lib/formatters';
import type {
  CustomizationOption,
  ProductCustomization,
  SelectedCustomization,
} from '../../types';

interface ProductCustomizerProps {
  customizations: ProductCustomization[];
  selections: SelectedCustomization[];
  onSelectOption: (
    groupId: string,
    groupName: string,
    selectionType: 'single' | 'multiple',
    option: CustomizationOption,
  ) => void;
}

export function ProductCustomizer({
  customizations,
  selections,
  onSelectOption,
}: ProductCustomizerProps) {
  const { settings } = useSiteSettings();

  const activeGroups = [...customizations]
    .filter((pc) => pc.group && pc.group.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  if (activeGroups.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-neutral-200 pb-3">
        <h2 className="font-editorial text-xl font-semibold text-brand-ink">
          Customize Your Watch
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-neutral-600">
          Select only from craftsmanship modifications configured for this timepiece.
        </p>
      </div>

      {activeGroups.map((pc) => {
        const group = pc.group!;
        const options = (group.options || [])
          .filter((o) => o.is_active)
          .sort((a, b) => a.sort_order - b.sort_order);

        if (options.length === 0) return null;

        const isRequired = pc.is_required_override ?? group.is_required;

        return (
          <div key={pc.id} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-brand-ink">
                  {group.display_title}
                </h3>
                {group.description && (
                  <p className="text-xs text-neutral-500 mt-0.5">{group.description}</p>
                )}
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                {isRequired ? 'Required' : 'Optional'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {options.map((option) => {
                const isSelected = selections.some(
                  (s) => s.group_id === group.id && s.option_id === option.id,
                );

                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() =>
                      onSelectOption(
                        group.id,
                        group.name,
                        group.selection_type,
                        option,
                      )
                    }
                    className={`relative flex items-start gap-3 rounded-lg border p-3 text-left transition-all ${
                      isSelected
                        ? 'border-brand-burgundy bg-brand-cream/55 ring-1 ring-brand-burgundy'
                        : 'border-neutral-200 bg-white hover:border-neutral-400'
                    }`}
                  >
                    {/* Visual Swatch or Thumbnail */}
                    {option.image_url ? (
                      <img
                        src={option.image_url}
                        alt={option.name}
                        className="h-9 w-9 rounded-md object-cover border border-neutral-200 shrink-0"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="mt-0.5 h-6 w-6 rounded-full border border-neutral-300 shrink-0 shadow-inner"
                        style={{ backgroundColor: option.swatch_hex || '#E5E7EB' }}
                      />
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-brand-ink leading-snug">
                          {option.name}
                        </span>
                        {isSelected && (
                          <Check className="h-4 w-4 text-brand-burgundy shrink-0" />
                        )}
                      </div>

                      {option.description && (
                        <p className="mt-0.5 text-xs text-neutral-500 line-clamp-2">
                          {option.description}
                        </p>
                      )}

                      <p className="mt-1.5 text-xs font-semibold text-brand-burgundy">
                        {option.additional_price > 0
                          ? `+ ${formatPrice(option.additional_price, settings.currency_symbol)}`
                          : 'Included'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
