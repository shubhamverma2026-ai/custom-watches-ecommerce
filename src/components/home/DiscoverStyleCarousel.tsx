import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buildBackgroundCss } from '../../lib/formatters';
import type { BgStyle, Product } from '../../types';
import { FramedWatchCard } from './FramedWatchCard';

interface DiscoverStyleCarouselProps {
  title: string;
  products: Product[];
  bgStyle?: BgStyle | null;
}

const DEFAULT_BLUSH_BG: BgStyle = {
  type: 'gradient',
  from: '#FFF6F7',
  via: '#FDECEF',
  to: '#FBDCE2',
  direction: '180deg',
  textColor: '#111111',
};

export function DiscoverStyleCarousel({
  title,
  products,
  bgStyle,
}: DiscoverStyleCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(products.length > 3);

  if (products.length === 0) return null;

  const background = buildBackgroundCss(bgStyle || DEFAULT_BLUSH_BG);

  const updateScrollButtons = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollPrev(el.scrollLeft > 8);
    setCanScrollNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  const scrollByStep = (direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.85, 280);
    el.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  return (
    <section
      aria-label={title}
      className="w-full py-12 sm:py-16 lg:py-20"
      style={{ background }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        <h2 className="font-editorial text-xl sm:text-2xl lg:text-[28px] font-semibold tracking-[0.06em] uppercase text-center text-brand-ink">
          {title}
        </h2>

        <div className="relative mt-8 sm:mt-10">
          {/* Left Navigation Arrow */}
          <button
            type="button"
            onClick={() => scrollByStep('prev')}
            disabled={!canScrollPrev}
            aria-label="Previous style watches"
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/95 border border-amber-900/20 text-brand-ink shadow-md hover:bg-white hover:border-brand-burgundy disabled:opacity-35 disabled:cursor-not-allowed transition-all absolute -left-1 sm:-left-4 top-1/2 -translate-y-1/2 z-10"
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          {/* Touch & Swipe Horizontal Track */}
          <div
            ref={trackRef}
            onScroll={updateScrollButtons}
            className="no-scrollbar flex gap-5 sm:gap-6 lg:gap-8 overflow-x-auto scroll-smooth snap-x snap-mandatory px-6 sm:px-8 py-3"
          >
            {products.map((product) => (
              <div
                key={product.id}
                className="snap-start shrink-0 w-[78%] sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4rem)/3)]"
              >
                <FramedWatchCard product={product} />
              </div>
            ))}
          </div>

          {/* Right Navigation Arrow */}
          <button
            type="button"
            onClick={() => scrollByStep('next')}
            disabled={!canScrollNext}
            aria-label="Next style watches"
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/95 border border-amber-900/20 text-brand-ink shadow-md hover:bg-white hover:border-brand-burgundy disabled:opacity-35 disabled:cursor-not-allowed transition-all absolute -right-1 sm:-right-4 top-1/2 -translate-y-1/2 z-10"
          >
            <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>
    </section>
  );
}
