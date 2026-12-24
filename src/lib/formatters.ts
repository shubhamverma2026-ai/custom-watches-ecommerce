import type { BgStyle, OrderStatus, SelectedCustomization } from '../types';

/**
 * Formats currency amounts consistently with the reference design (e.g., "Rs. 799.00").
 */
export function formatPrice(amount: number, symbol = 'Rs.'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return `${symbol} ${safeAmount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Formats an ISO timestamp into a clean human-readable date string.
 */
export function formatDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Converts a BgStyle configuration into a valid CSS background value.
 */
export function buildBackgroundCss(bgStyle: BgStyle | null | undefined): string {
  if (!bgStyle) return '#ffffff';
  if (bgStyle.type === 'solid') return bgStyle.from;
  const direction = bgStyle.direction || '90deg';
  const stops = bgStyle.via
    ? `${bgStyle.from} 0%, ${bgStyle.via} 50%, ${bgStyle.to} 100%`
    : `${bgStyle.from} 0%, ${bgStyle.to} 100%`;
  return `linear-gradient(${direction}, ${stops})`;
}

/**
 * Builds a deterministic hash for a watch + customization selection combination
 * so identical customized items merge cleanly in the cart.
 */
export function computeConfigurationHash(
  productId: string,
  selections: SelectedCustomization[],
  customDialHash?: string | null,
): string {
  const sortedIds = selections
    .map((s) => `${s.group_id}:${s.option_id}`)
    .sort()
    .join('|');
  const dialPart = customDialHash ? `::dial:${customDialHash}` : '';
  return `${productId}::${sortedIds || 'standard'}${dialPart}`;
}

/**
 * Calculates total unit price including selected modification charges and custom dial print fee.
 */
export function computeUnitPrice(
  basePrice: number,
  selections: SelectedCustomization[],
  customDialPrice = 0,
): number {
  const extras = selections.reduce((sum, item) => sum + Number(item.additional_price || 0), 0);
  return Number((basePrice + extras + Number(customDialPrice || 0)).toFixed(2));
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: 'Order Placed',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  confirmed: {
    label: 'Confirmed',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  crafting: {
    label: 'Crafting Your Watch',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  shipped: {
    label: 'Shipped',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  delivered: {
    label: 'Delivered',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};
