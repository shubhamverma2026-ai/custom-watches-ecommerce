import { useRef, useState, type PointerEvent } from 'react';
import {
  Check,
  Crosshair,
  Eye,
  Maximize2,
  Move,
  RotateCcw,
} from 'lucide-react';
import { DEFAULT_DIAL_CONFIG, normalizeDialConfig } from '../../lib/dialCanvas';
import type {
  CustomDialDesign,
  DialConfig,
  DialFrameShape,
  WatchHandsStyle,
} from '../../types';
import { WatchDialOverlay } from '../product/WatchDialOverlay';
import { Button } from '../ui/Button';
import { AdminModal } from './AdminModal';

interface DialFrameEditorModalProps {
  imageUrl: string;
  currencySymbol: string;
  initialConfig: DialConfig;
  onApply: (next: DialConfig) => void;
  onClose: () => void;
}

const SAMPLE_DEMO_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#8b1e3f"/>
          <stop offset="55%" stop-color="#c96b4b"/>
          <stop offset="100%" stop-color="#f3c57a"/>
        </linearGradient>
      </defs>
      <rect width="300" height="300" fill="url(#g)"/>
      <circle cx="150" cy="112" r="42" fill="#fff5eb" opacity="0.92"/>
      <path d="M84 252c6-48 34-74 66-74s60 26 66 74z" fill="#fff5eb" opacity="0.88"/>
    </svg>`,
  );

/**
 * Dedicated interactive seller studio window for setting the exact dial photo
 * frame position, size, shape, and watch-hands style directly on the watch image.
 */
export function DialFrameEditorModal({
  imageUrl,
  currencySymbol,
  initialConfig,
  onApply,
  onClose,
}: DialFrameEditorModalProps) {
  const [draft, setDraft] = useState<DialConfig>(() => normalizeDialConfig(initialConfig));
  const [showSamplePhoto, setShowSamplePhoto] = useState(true);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragModeRef = useRef<{
    mode: 'move' | 'resize' | null;
    startClientX: number;
    startClientY: number;
    startCenterX: number;
    startCenterY: number;
    startSizePct: number;
    stageWidth: number;
    stageHeight: number;
  }>({
    mode: null,
    startClientX: 0,
    startClientY: 0,
    startCenterX: 50,
    startCenterY: 50,
    startSizePct: 22,
    stageWidth: 300,
    stageHeight: 300,
  });

  const sampleCustomDial: CustomDialDesign = {
    previewDataUrl: SAMPLE_DEMO_SVG,
    sourceDataUrl: SAMPLE_DEMO_SVG,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    showHands: draft.hands_style !== 'none',
    additionalPrice: draft.additional_price,
    configHash: 'seller-sample-preview',
  };

  const startPointerAction = (
    mode: 'move' | 'resize',
    e: PointerEvent<HTMLElement>,
  ) => {
    e.stopPropagation();
    const stage = stageRef.current;
    if (!stage) return;
    e.currentTarget.setPointerCapture(e.pointerId);

    const rect = stage.getBoundingClientRect();
    dragModeRef.current = {
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCenterX: draft.center_x_pct,
      startCenterY: draft.center_y_pct,
      startSizePct: draft.size_pct,
      stageWidth: rect.width || 300,
      stageHeight: rect.height || 300,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    const drag = dragModeRef.current;
    if (!drag.mode) return;

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;

    if (drag.mode === 'move') {
      const nextX = drag.startCenterX + (dx / drag.stageWidth) * 100;
      const nextY = drag.startCenterY + (dy / drag.stageHeight) * 100;
      setDraft((prev) => ({
        ...prev,
        center_x_pct: Number(Math.min(95, Math.max(5, nextX)).toFixed(1)),
        center_y_pct: Number(Math.min(95, Math.max(5, nextY)).toFixed(1)),
      }));
    } else if (drag.mode === 'resize') {
      // Corner drag grows/shrinks diameter symmetrically from center
      const deltaPct = ((dx + dy) / drag.stageWidth) * 100;
      const nextSize = drag.startSizePct + deltaPct;
      setDraft((prev) => ({
        ...prev,
        size_pct: Number(Math.min(90, Math.max(5, nextSize)).toFixed(1)),
      }));
    }
  };

  const stopPointerAction = (e: PointerEvent<HTMLElement>) => {
    dragModeRef.current.mode = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const isRoundedSquare = draft.frame_shape === 'rounded-square';
  const frameBorderRadius = isRoundedSquare
    ? `${draft.corner_radius_pct ?? 18}%`
    : '9999px';

  return (
    <AdminModal
      isOpen
      title="Customer Photo Frame Window"
      subtitle="Drag the frame on the watch image and pull its corner handle to set exact size & placement for customers."
      onClose={onClose}
      maxWidth="2xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left: Large Interactive Watch Canvas */}
        <div className="md:col-span-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-ink">
              <Move className="h-3.5 w-3.5 text-brand-burgundy" />
              Drag frame to move &bull; Pull corner dot to resize
            </span>

            <button
              type="button"
              onClick={() => setShowSamplePhoto((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                showSamplePhoto
                  ? 'border-brand-burgundy bg-brand-cream text-brand-burgundy'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              <Eye className="h-3 w-3" />
              {showSamplePhoto ? 'Sample Photo: On' : 'Sample Photo: Off'}
            </button>
          </div>

          <div className="flex min-h-[340px] sm:min-h-[390px] items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 p-4">
            <div ref={stageRef} className="relative inline-block leading-none select-none">
              <img
                src={imageUrl || '/images/watch-openheart.jpg'}
                alt="Watch dial frame setup stage"
                className="block max-h-[340px] sm:max-h-[370px] w-auto max-w-full object-contain pointer-events-none select-none"
              />

              {/* Live preview inside frame (either sample photo + hands or transparent ring) */}
              <WatchDialOverlay
                dialConfig={draft}
                customDial={showSamplePhoto ? sampleCustomDial : undefined}
                calibrationRingOnly={!showSamplePhoto}
              />

              {/* Interactive Draggable & Resizable Frame Box */}
              <div
                onPointerDown={(e) => startPointerAction('move', e)}
                onPointerMove={handlePointerMove}
                onPointerUp={stopPointerAction}
                onPointerCancel={stopPointerAction}
                style={{
                  left: `${draft.center_x_pct}%`,
                  top: `${draft.center_y_pct}%`,
                  width: `${draft.size_pct}%`,
                  aspectRatio: '1 / 1',
                  borderRadius: frameBorderRadius,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute cursor-move border-2 border-dashed border-brand-burgundy shadow-[0_0_0_1px_rgba(255,255,255,0.9)] touch-none"
                title="Drag to move dial frame position"
              >
                {/* Bottom-right corner resize handle */}
                <button
                  type="button"
                  aria-label="Drag to resize dial frame"
                  onPointerDown={(e) => startPointerAction('resize', e)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={stopPointerAction}
                  onPointerCancel={stopPointerAction}
                  className="absolute -bottom-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-brand-burgundy text-white shadow-md cursor-nwse-resize hover:scale-110 transition-transform touch-none"
                >
                  <Maximize2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-neutral-500 text-center">
            Frame Size: <strong className="text-brand-ink">{draft.size_pct}%</strong> of watch width &bull; Position:{' '}
            <strong className="text-brand-ink">
              X {draft.center_x_pct}% / Y {draft.center_y_pct}%
            </strong>
          </p>
        </div>

        {/* Right: Exact Seller Controls */}
        <div className="md:col-span-6 space-y-4 text-xs">
          <div className="rounded-xl border border-neutral-200 bg-brand-cream/30 p-4 space-y-3.5">
            <div>
              <label className="block font-semibold text-neutral-700 mb-1.5">
                Dial Frame Shape
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'circle', label: 'Circle Dial' },
                    { id: 'rounded-square', label: 'Square / Tank' },
                  ] as { id: DialFrameShape; label: string }[]
                ).map((shape) => (
                  <button
                    key={shape.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, frame_shape: shape.id }))
                    }
                    className={`rounded-lg border px-3 py-2 font-semibold transition-colors ${
                      (draft.frame_shape ?? 'circle') === shape.id
                        ? 'border-brand-burgundy bg-brand-burgundy text-white'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    {shape.label}
                  </button>
                ))}
              </div>
            </div>

            {isRoundedSquare && (
              <div>
                <div className="flex justify-between font-medium text-neutral-700 mb-1">
                  <span>Corner Roundness</span>
                  <span className="font-semibold text-brand-ink">
                    {draft.corner_radius_pct ?? 18}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={45}
                  step={1}
                  value={draft.corner_radius_pct ?? 18}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      corner_radius_pct: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-brand-burgundy"
                />
              </div>
            )}

            <div>
              <div className="flex justify-between font-medium text-neutral-700 mb-1">
                <span>Customer Photo Frame Size</span>
                <span className="font-semibold text-brand-burgundy">
                  {draft.size_pct}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={90}
                step={0.5}
                value={draft.size_pct}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    size_pct: Number(e.target.value),
                  }))
                }
                aria-label="Customer photo frame size"
                className="w-full accent-brand-burgundy"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium text-neutral-700 mb-1">
                <span>Horizontal Position (Left &harr; Right)</span>
                <span className="font-semibold text-brand-ink">
                  {draft.center_x_pct}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                step={0.5}
                value={draft.center_x_pct}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    center_x_pct: Number(e.target.value),
                  }))
                }
                aria-label="Dial frame horizontal position"
                className="w-full accent-brand-burgundy"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium text-neutral-700 mb-1">
                <span>Vertical Position (Top &#8597; Bottom)</span>
                <span className="font-semibold text-brand-ink">
                  {draft.center_y_pct}%
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                step={0.5}
                value={draft.center_y_pct}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    center_y_pct: Number(e.target.value),
                  }))
                }
                aria-label="Dial frame vertical position"
                className="w-full accent-brand-burgundy"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    center_x_pct: 50,
                    center_y_pct: 50,
                  }))
                }
                className="inline-flex items-center gap-1 rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 font-medium text-neutral-700 hover:bg-neutral-50"
              >
                <Crosshair className="h-3.5 w-3.5 text-brand-burgundy" />
                Center (50% / 50%)
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...DEFAULT_DIAL_CONFIG,
                    allow_custom_photo: prev.allow_custom_photo,
                    additional_price: prev.additional_price,
                  }))
                }
                className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 font-medium text-neutral-600 hover:bg-neutral-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Frame
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-neutral-200 bg-white p-4">
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">
                Extra Print Price ({currencySymbol})
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={draft.additional_price}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    additional_price: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                className="w-full rounded-lg border border-neutral-300 px-2.5 py-1.5 text-xs focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-neutral-700 mb-1">
                Watch Hands Style
              </label>
              <select
                value={draft.hands_style}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    hands_style: e.target.value as WatchHandsStyle,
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

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => onApply(draft)}
            >
              <Check className="h-4 w-4" />
              Apply Frame Settings
            </Button>
          </div>
        </div>
      </div>
    </AdminModal>
  );
}
