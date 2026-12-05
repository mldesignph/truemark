export type Asset = {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
  channelId: string;
  bytes: number;
};

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That image could not be decoded.'));
    img.src = src;
  });
}

/** Draw the image small and hand back its raw pixels for analysis. */
export function samplePixels(img: HTMLImageElement, maxSide = 280): Uint8ClampedArray {
  const naturalW = img.naturalWidth || img.width || maxSide;
  const naturalH = img.naturalHeight || img.height || maxSide;
  const scale = Math.min(1, maxSide / Math.max(naturalW, naturalH));
  const w = Math.max(1, Math.round(naturalW * scale));
  const h = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h).data;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('That file could not be read.'));
    reader.readAsDataURL(file);
  });
}

function cleanName(name: string): string {
  const base = name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
  return base.length > 46 ? `${base.slice(0, 44)}…` : base || 'Untitled creative';
}

export async function readCreative(file: File, channelId: string): Promise<Asset> {
  const src = await fileToDataUrl(file);
  const img = await loadImage(src);
  return {
    id:
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `asset-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name: cleanName(file.name),
    src,
    width: img.naturalWidth || img.width,
    height: img.naturalHeight || img.height,
    channelId,
    bytes: file.size,
  };
}
