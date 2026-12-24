import { useState } from 'react';
import { Eye, Sparkles } from 'lucide-react';
import { normalizeDialConfig } from '../../lib/dialCanvas';
import type { CustomDialDesign, DialConfig, ProductImage } from '../../types';
import { WatchDialOverlay } from './WatchDialOverlay';

interface ProductGalleryProps {
  productName: string;
  images?: ProductImage[];
  dialConfig?: DialConfig | null;
  customDial?: CustomDialDesign | null;
  onToggleHands?: () => void;
}

export function ProductGallery({
  productName,
  images = [],
  dialConfig,
  customDial,
  onToggleHands,
}: ProductGalleryProps) {
  const ordered = [...images].sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    return a.sort_order - b.sort_order;
  });

  const fallbackImage: ProductImage = {
    id: 'fallback',
    product_id: '',
    image_url: '/images/watch-openheart.jpg',
    alt_text: productName,
    is_primary: true,
    sort_order: 1,
  };

  const gallery = ordered.length > 0 ? ordered : [fallbackImage];
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [showOriginal, setShowOriginal] = useState(false);

  const activeImage = gallery[selectedIndex] ?? gallery[0];
  const resolvedDialConfig = normalizeDialConfig(dialConfig);
  const showDialOverlay = Boolean(customDial) && !showOriginal && selectedIndex === 0;

  return (
    <div className="space-y-4">
      <div className="watch-wood-frame rounded-sm">
        <div className="watch-wood-frame-inner relative flex h-[340px] sm:h-[440px] lg:h-[500px] w-full items-center justify-center p-6 sm:p-10 bg-white overflow-hidden">
          {/* Wrapper hugs the rendered image dimensions so percentage dial coordinates stay pixel-locked */}
          <div className="relative inline-block leading-none">
            <img
              src={activeImage.image_url}
              alt={activeImage.alt_text || productName}
              className="block max-h-[290px] sm:max-h-[360px] lg:max-h-[420px] w-auto max-w-full object-contain select-none"
            />
            {showDialOverlay && (
              <WatchDialOverlay dialConfig={resolvedDialConfig} customDial={customDial} />
            )}
          </div>

          {customDial && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-brand-burgundy/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
              <Sparkles className="h-3 w-3" />
              {showOriginal ? 'Original Watch' : 'Live Dial Demo'}
            </span>
          )}
        </div>
      </div>

      {customDial && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-brand-cream/40 px-3 py-2 text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedIndex(0);
                setShowOriginal(false);
              }}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                !showOriginal && selectedIndex === 0
                  ? 'bg-brand-burgundy text-white'
                  : 'bg-white text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              Custom Dial Preview
            </button>
            <button
              type="button"
              onClick={() => setShowOriginal(true)}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                showOriginal
                  ? 'bg-brand-ink text-white'
                  : 'bg-white text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              Original Watch
            </button>
          </div>

          {onToggleHands && resolvedDialConfig.hands_style !== 'none' && !showOriginal && (
            <button
              type="button"
              onClick={onToggleHands}
              className="inline-flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 py-1 font-medium text-neutral-700 hover:bg-neutral-50"
            >
              <Eye className="h-3.5 w-3.5 text-brand-burgundy" />
              Hands: {customDial.showHands ? 'On' : 'Off'}
            </button>
          )}
        </div>
      )}

      {gallery.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-1">
          {gallery.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-label={`View image ${idx + 1} of ${productName}`}
              className={`h-20 w-20 shrink-0 rounded-lg border p-2 bg-white transition-all ${
                idx === selectedIndex
                  ? 'border-brand-burgundy ring-2 ring-brand-burgundy/20'
                  : 'border-neutral-200 hover:border-neutral-400'
              }`}
            >
              <img
                src={img.image_url}
                alt={img.alt_text || productName}
                className="h-full w-full object-contain"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
