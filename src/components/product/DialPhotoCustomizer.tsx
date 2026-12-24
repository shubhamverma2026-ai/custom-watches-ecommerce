import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type PointerEvent,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Move,
  RotateCcw,
  RotateCw,
  Trash2,
  ZoomIn,
} from 'lucide-react';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { useToast } from '../../context/ToastContext';
import {
  computeDialHash,
  loadOptimizedPhotoDataUrl,
  renderCroppedDialDataUrl,
} from '../../lib/dialCanvas';
import { formatPrice } from '../../lib/formatters';
import { validateImageFile } from '../../lib/validators';
import type { CustomDialDesign, DialConfig } from '../../types';

interface DialPhotoCustomizerProps {
  dialConfig: DialConfig;
  value: CustomDialDesign | null;
  onChange: (next: CustomDialDesign | null) => void;
}

export function DialPhotoCustomizer({
  dialConfig,
  value,
  onChange,
}: DialPhotoCustomizerProps) {
  const { settings } = useSiteSettings();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const padRef = useRef<HTMLDivElement | null>(null);

  const [sourceDataUrl, setSourceDataUrl] = useState<string>(value?.sourceDataUrl || '');
  const [zoom, setZoom] = useState<number>(value?.zoom ?? 1);
  const [offsetX, setOffsetX] = useState<number>(value?.offsetX ?? 0);
  const [offsetY, setOffsetY] = useState<number>(value?.offsetY ?? 0);
  const [rotation, setRotation] = useState<number>(value?.rotation ?? 0);
  const [showHands, setShowHands] = useState<boolean>(value?.showHands ?? true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Sync external hands toggle from ProductGallery without resetting photo
  useEffect(() => {
    if (value && value.showHands !== showHands) {
      setShowHands(value.showHands);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.showHands]);

  // Pointer drag state inside circular crop pad
  const dragStateRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    startOffsetX: number;
    startOffsetY: number;
    padSize: number;
  }>({
    active: false,
    startClientX: 0,
    startClientY: 0,
    startOffsetX: 0,
    startOffsetY: 0,
    padSize: 192,
  });

  // Update preview instantaneously via CSS, and debounce high-res 600x600 canvas export
  useEffect(() => {
    if (!sourceDataUrl) {
      return;
    }

    let cancelled = false;
    const immediateHash = `${zoom}:${offsetX}:${offsetY}:${rotation}`;

    // Emit immediate CSS transform state so the main watch preview updates at 60fps
    onChange({
      previewDataUrl: value?.previewDataUrl || sourceDataUrl,
      sourceDataUrl,
      zoom,
      offsetX,
      offsetY,
      rotation,
      showHands,
      additionalPrice: dialConfig.additional_price,
      configHash: value?.configHash || immediateHash,
    });

    const timer = window.setTimeout(async () => {
      try {
        const previewDataUrl = await renderCroppedDialDataUrl({
          sourceDataUrl,
          zoom,
          offsetX,
          offsetY,
          rotation,
          outputSize: 600,
          frameShape: dialConfig.frame_shape,
          cornerRadiusPct: dialConfig.corner_radius_pct,
        });
        if (cancelled) return;
        const configHash = computeDialHash({
          previewDataUrl,
          zoom,
          offsetX,
          offsetY,
          rotation,
        });
        onChange({
          previewDataUrl,
          sourceDataUrl,
          zoom,
          offsetX,
          offsetY,
          rotation,
          showHands,
          additionalPrice: dialConfig.additional_price,
          configHash,
        });
      } catch {
        // Keep current preview if canvas render hits transient error
      }
    }, 110);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceDataUrl, zoom, offsetX, offsetY, rotation, showHands, dialConfig.additional_price]);

  const handleFile = async (file: File) => {
    const check = validateImageFile(file);
    if (!check.valid) {
      showToast(check.error || 'Please upload a valid JPG, PNG, or WebP photo.', 'error');
      return;
    }

    try {
      setIsProcessing(true);
      const optimized = await loadOptimizedPhotoDataUrl(file, 1200);
      const cropped = await renderCroppedDialDataUrl({
        sourceDataUrl: optimized,
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        outputSize: 600,
        frameShape: dialConfig.frame_shape,
        cornerRadiusPct: dialConfig.corner_radius_pct,
      });

      setSourceDataUrl(optimized);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setRotation(0);
      setShowHands(true);

      onChange({
        previewDataUrl: cropped,
        sourceDataUrl: optimized,
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
        showHands: true,
        additionalPrice: dialConfig.additional_price,
        configHash: computeDialHash({
          previewDataUrl: cropped,
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
          rotation: 0,
        }),
      });
      showToast('Photo applied to watch dial! Adjust crop & left-right position below.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to process uploaded photo.',
        'error',
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = '';
  };

  const handleFileDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handleRemove = () => {
    setSourceDataUrl('');
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotation(0);
    onChange(null);
  };

  const handleResetCrop = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setRotation(0);
  };

  const handlePadPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!padRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startOffsetX: offsetX,
      startOffsetY: offsetY,
      padSize: padRef.current.clientWidth || 192,
    };
  };

  const handlePadPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const dxPct = ((e.clientX - drag.startClientX) / drag.padSize) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / drag.padSize) * 100;
    setOffsetX(Math.round(Math.min(50, Math.max(-50, drag.startOffsetX + dxPct))));
    setOffsetY(Math.round(Math.min(50, Math.max(-50, drag.startOffsetY + dyPct))));
  };

  const handlePadPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    dragStateRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-neutral-200 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-brand-ink">
            Custom Photo Dial Printing
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Upload your photo, crop &amp; slide left-right to preview it directly on this watch dial.
          </p>
        </div>

        <span className="rounded-full bg-brand-cream px-2.5 py-0.5 text-[11px] font-semibold text-brand-burgundy">
          {dialConfig.additional_price > 0
            ? `+ ${formatPrice(dialConfig.additional_price, settings.currency_symbol)}`
            : 'Free Custom Print'}
        </span>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileInput}
        className="sr-only"
        aria-label="Upload custom dial photo"
      />

      {!sourceDataUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={handleFileDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center cursor-pointer transition-colors ${
            isDraggingFile
              ? 'border-brand-burgundy bg-brand-cream/60'
              : 'border-neutral-300 bg-white hover:border-brand-burgundy/70 hover:bg-brand-cream/25'
          }`}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-cream text-brand-burgundy">
            <ImagePlus className="h-5 w-5" />
          </div>
          <p className="mt-2.5 text-sm font-semibold text-brand-ink">
            {isProcessing ? 'Preparing photo for dial...' : 'Upload Your Photo for Watch Dial'}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Drag &amp; drop or click to choose JPG, PNG, or WebP (max 5 MB)
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-brand-burgundy/25 bg-white p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
            {/* Interactive Circular Crop & Pan Pad */}
            <div className="sm:col-span-5 flex flex-col items-center gap-2">
              <div
                ref={padRef}
                onPointerDown={handlePadPointerDown}
                onPointerMove={handlePadPointerMove}
                onPointerUp={handlePadPointerUp}
                onPointerCancel={handlePadPointerUp}
                style={{
                  borderRadius:
                    dialConfig.frame_shape === 'rounded-square'
                      ? `${dialConfig.corner_radius_pct ?? 18}%`
                      : '9999px',
                }}
                className="relative h-44 w-44 overflow-hidden border-2 border-brand-burgundy/60 shadow-inner cursor-grab active:cursor-grabbing touch-none select-none bg-neutral-900"
                title="Drag to position photo inside the watch dial frame"
              >
                <div
                  className="absolute inset-0"
                  style={{
                    transform: `translate(${offsetX}%, ${offsetY}%) rotate(${rotation}deg) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                >
                  <img
                    src={sourceDataUrl}
                    alt="Dial crop editor"
                    className="h-full w-full object-cover pointer-events-none select-none"
                  />
                </div>

                {/* Subtle alignment crosshairs */}
                <div className="pointer-events-none absolute inset-0 border border-white/25 rounded-full" />
                <div className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-px bg-white/20" />
                <div className="pointer-events-none absolute top-1/2 left-0 right-0 h-px bg-white/20" />
              </div>

              <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500">
                <Move className="h-3 w-3 text-brand-burgundy" />
                Drag circle to adjust photo
              </span>
            </div>

            {/* Precision Crop, Left-Right, Up-Down & Rotation Sliders */}
            <div className="sm:col-span-7 space-y-3">
              {/* Zoom / Crop */}
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-neutral-700 mb-1">
                  <span className="inline-flex items-center gap-1">
                    <ZoomIn className="h-3.5 w-3.5 text-brand-burgundy" />
                    Crop / Zoom
                  </span>
                  <span className="tabular-nums text-brand-ink font-semibold">
                    {Math.round(zoom * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  aria-label="Crop and zoom level"
                  className="w-full accent-brand-burgundy cursor-pointer"
                />
              </div>

              {/* Left - Right */}
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-neutral-700 mb-1">
                  <span>Left &harr; Right Position</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setOffsetX((x) => Math.max(-50, x - 5))}
                      aria-label="Nudge photo left"
                      className="rounded border border-neutral-200 p-0.5 hover:bg-neutral-100"
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                    <span className="w-10 text-center tabular-nums font-semibold text-brand-ink">
                      {offsetX > 0 ? `+${offsetX}` : offsetX}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setOffsetX((x) => Math.min(50, x + 5))}
                      aria-label="Nudge photo right"
                      className="rounded border border-neutral-200 p-0.5 hover:bg-neutral-100"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={1}
                  value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  aria-label="Adjust photo left and right"
                  className="w-full accent-brand-burgundy cursor-pointer"
                />
              </div>

              {/* Up - Down */}
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-neutral-700 mb-1">
                  <span>Up &#8597; Down Position</span>
                  <span className="tabular-nums font-semibold text-brand-ink">
                    {offsetY > 0 ? `+${offsetY}` : offsetY}%
                  </span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={1}
                  value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  aria-label="Adjust photo up and down"
                  className="w-full accent-brand-burgundy cursor-pointer"
                />
              </div>

              {/* Rotate */}
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-neutral-700 mb-1">
                  <span>Rotate Photo</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setRotation((r) => {
                          const next = ((r + 90 + 180) % 360) - 180;
                          return next;
                        })
                      }
                      className="inline-flex items-center gap-1 rounded border border-neutral-200 px-1.5 py-0.5 text-[11px] hover:bg-neutral-100"
                    >
                      <RotateCw className="h-3 w-3" />
                      90&deg;
                    </button>
                    <span className="w-10 text-right tabular-nums font-semibold text-brand-ink">
                      {rotation}&deg;
                    </span>
                  </div>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={rotation}
                  onChange={(e) => setRotation(Number(e.target.value))}
                  aria-label="Rotate dial photo"
                  className="w-full accent-brand-burgundy cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-brand-ink hover:bg-neutral-50"
              >
                <ImagePlus className="h-3.5 w-3.5 text-brand-burgundy" />
                Change Photo
              </button>
              <button
                type="button"
                onClick={handleResetCrop}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Crop
              </button>
            </div>

            <button
              type="button"
              onClick={handleRemove}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Photo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
