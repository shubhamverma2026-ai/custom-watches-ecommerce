import type { DialConfig } from '../types';

export const DEFAULT_DIAL_CONFIG: DialConfig = {
  allow_custom_photo: true,
  additional_price: 0,
  center_x_pct: 50,
  center_y_pct: 50,
  size_pct: 22,
  hands_style: 'silver',
  frame_shape: 'circle',
  corner_radius_pct: 18,
};

export function normalizeDialConfig(raw?: Partial<DialConfig> | null): DialConfig {
  return {
    allow_custom_photo: raw?.allow_custom_photo ?? true,
    additional_price: Math.max(0, Number(raw?.additional_price ?? 0) || 0),
    center_x_pct: Math.min(95, Math.max(5, Number(raw?.center_x_pct ?? 50))),
    center_y_pct: Math.min(95, Math.max(5, Number(raw?.center_y_pct ?? 50))),
    size_pct: Math.min(90, Math.max(5, Number(raw?.size_pct ?? 22))),
    hands_style: raw?.hands_style ?? 'silver',
    frame_shape: raw?.frame_shape === 'rounded-square' ? 'rounded-square' : 'circle',
    corner_radius_pct: Math.min(50, Math.max(0, Number(raw?.corner_radius_pct ?? 18))),
  };
}

/**
 * Reads an uploaded File into a compressed JPEG/PNG Data URL capped at `maxDim`px
 * so it stays smooth in React state & localStorage while keeping crisp dial print quality.
 */
export async function loadOptimizedPhotoDataUrl(
  file: File,
  maxDim = 1200,
): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await loadImageElement(rawUrl);
  const maxSide = Math.max(img.naturalWidth, img.naturalHeight);
  const scale = maxSide > maxDim ? maxDim / maxSide : 1;
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawUrl;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.9);
}

/**
 * Renders the customer's exact circular dial crop (`zoom`, `offsetX`, `offsetY`, `rotation`)
 * into a 600x600 print-ready circular JPEG matching the CSS preview matrix order.
 */
export async function renderCroppedDialDataUrl(params: {
  sourceDataUrl: string;
  zoom: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  outputSize?: number;
  frameShape?: 'circle' | 'rounded-square';
  cornerRadiusPct?: number;
}): Promise<string> {
  const size = params.outputSize ?? 600;
  const img = await loadImageElement(params.sourceDataUrl);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize image canvas.');
  }

  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  if (params.frameShape === 'rounded-square') {
    const r = ((params.cornerRadiusPct ?? 18) / 100) * size;
    ctx.roundRect(0, 0, size, size, r);
  } else {
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  }
  ctx.clip();

  ctx.translate(
    size / 2 + (params.offsetX / 100) * size,
    size / 2 + (params.offsetY / 100) * size,
  );
  ctx.rotate((params.rotation * Math.PI) / 180);
  ctx.scale(params.zoom, params.zoom);

  const coverScale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
  const drawW = img.naturalWidth * coverScale;
  const drawH = img.naturalHeight * coverScale;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.9);
}

export function computeDialHash(params: {
  previewDataUrl: string;
  zoom: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
}): string {
  const sample = `${params.zoom.toFixed(2)}:${params.offsetX.toFixed(1)}:${params.offsetY.toFixed(1)}:${params.rotation}:${params.previewDataUrl.length}:${params.previewDataUrl.slice(-48)}`;
  let hash = 2166136261;
  for (let i = 0; i < sample.length; i += 1) {
    hash ^= sample.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode uploaded image.'));
    img.src = src;
  });
}
