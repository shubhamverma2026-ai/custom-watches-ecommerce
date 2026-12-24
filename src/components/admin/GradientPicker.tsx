import { buildBackgroundCss } from '../../lib/formatters';
import type { BgStyle } from '../../types';

interface GradientPickerProps {
  value: BgStyle;
  onChange: (next: BgStyle) => void;
}

const PRESETS: { name: string; style: BgStyle }[] = [
  {
    name: 'Coral Rose → White',
    style: {
      type: 'gradient',
      from: '#EC8A8A',
      via: '#F8D4D4',
      to: '#FFFFFF',
      direction: '90deg',
      textColor: '#111111',
    },
  },
  {
    name: 'Mint → Warm Gray',
    style: {
      type: 'gradient',
      from: '#D5FDE6',
      via: '#F2F2F1',
      to: '#C4C0BA',
      direction: '90deg',
      textColor: '#111111',
    },
  },
  {
    name: 'Mint → Periwinkle',
    style: {
      type: 'gradient',
      from: '#B9FBC0',
      via: '#FFFFFF',
      to: '#CFD6FF',
      direction: '90deg',
      textColor: '#111111',
    },
  },
  {
    name: 'Soft Blush',
    style: {
      type: 'gradient',
      from: '#FFF6F7',
      via: '#FDECEF',
      to: '#FBDCE2',
      direction: '180deg',
      textColor: '#111111',
    },
  },
  {
    name: 'Warm Cream',
    style: {
      type: 'solid',
      from: '#F7F3EA',
      to: '#F7F3EA',
      textColor: '#111111',
    },
  },
];

export function GradientPicker({ value, onChange }: GradientPickerProps) {
  return (
    <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-neutral-700">
          Section Background Style
        </span>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onChange({ ...value, type: 'gradient' })}
            className={`rounded px-2.5 py-1 font-medium ${
              value.type === 'gradient'
                ? 'bg-brand-burgundy text-white'
                : 'bg-white border border-neutral-300 text-neutral-700'
            }`}
          >
            Gradient
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...value, type: 'solid' })}
            className={`rounded px-2.5 py-1 font-medium ${
              value.type === 'solid'
                ? 'bg-brand-burgundy text-white'
                : 'bg-white border border-neutral-300 text-neutral-700'
            }`}
          >
            Solid Color
          </button>
        </div>
      </div>

      {/* Live Preview Strip */}
      <div
        className="h-12 w-full rounded-lg border border-neutral-200 flex items-center px-4 text-xs font-semibold"
        style={{
          background: buildBackgroundCss(value),
          color: value.textColor || '#111111',
        }}
      >
        Live Background Preview
      </div>

      {/* Presets */}
      <div>
        <p className="text-[11px] text-neutral-500 mb-1.5">Quick Presets:</p>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => onChange(preset.style)}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:border-brand-burgundy"
            >
              <span
                className="h-3 w-3 rounded-full border border-neutral-300"
                style={{ background: buildBackgroundCss(preset.style) }}
              />
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Color Pickers */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
        <label className="text-[11px] text-neutral-600 space-y-1">
          <span className="block font-medium">
            {value.type === 'solid' ? 'Background' : 'Left / Start'}
          </span>
          <input
            type="color"
            value={value.from}
            onChange={(e) => onChange({ ...value, from: e.target.value })}
            className="h-8 w-full rounded border border-neutral-300 bg-white p-0.5 cursor-pointer"
          />
        </label>

        {value.type === 'gradient' && (
          <>
            <label className="text-[11px] text-neutral-600 space-y-1">
              <span className="block font-medium">Middle (Optional)</span>
              <input
                type="color"
                value={value.via || '#FFFFFF'}
                onChange={(e) => onChange({ ...value, via: e.target.value })}
                className="h-8 w-full rounded border border-neutral-300 bg-white p-0.5 cursor-pointer"
              />
            </label>

            <label className="text-[11px] text-neutral-600 space-y-1">
              <span className="block font-medium">Right / End</span>
              <input
                type="color"
                value={value.to}
                onChange={(e) => onChange({ ...value, to: e.target.value })}
                className="h-8 w-full rounded border border-neutral-300 bg-white p-0.5 cursor-pointer"
              />
            </label>
          </>
        )}

        <label className="text-[11px] text-neutral-600 space-y-1">
          <span className="block font-medium">Text Color</span>
          <input
            type="color"
            value={value.textColor || '#111111'}
            onChange={(e) => onChange({ ...value, textColor: e.target.value })}
            className="h-8 w-full rounded border border-neutral-300 bg-white p-0.5 cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}
