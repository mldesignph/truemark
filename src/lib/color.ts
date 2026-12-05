export type RGB = { r: number; g: number; b: number };
export type Lab = { l: number; a: number; b: number };

const RAD = Math.PI / 180;

export function normalizeHex(input: string): string | null {
  let value = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(value)) {
    value = value
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return null;
  return `#${value.toLowerCase()}`;
}

export function hexToRgb(hex: string): RGB {
  const clean = normalizeHex(hex) ?? '#000000';
  return {
    r: parseInt(clean.slice(1, 3), 16),
    g: parseInt(clean.slice(3, 5), 16),
    b: parseInt(clean.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const part = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}

function linearize(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function rgbToLab({ r, g, b }: RGB): Lab {
  const rl = linearize(r);
  const gl = linearize(g);
  const bl = linearize(b);

  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175;
  const z = (rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

/** CIEDE2000 perceptual distance. 0 = identical, ~2.3 = just noticeable. */
export function deltaE2000(one: Lab, two: Lab): number {
  const c1 = Math.hypot(one.a, one.b);
  const c2 = Math.hypot(two.a, two.b);
  const cBar = (c1 + c2) / 2;
  const g = 0.5 * (1 - Math.sqrt(Math.pow(cBar, 7) / (Math.pow(cBar, 7) + Math.pow(25, 7))));

  const a1p = (1 + g) * one.a;
  const a2p = (1 + g) * two.a;
  const c1p = Math.hypot(a1p, one.b);
  const c2p = Math.hypot(a2p, two.b);

  let h1p = Math.atan2(one.b, a1p) / RAD;
  if (h1p < 0) h1p += 360;
  let h2p = Math.atan2(two.b, a2p) / RAD;
  if (h2p < 0) h2p += 360;

  const dLp = two.l - one.l;
  const dCp = c2p - c1p;

  let dhp = 0;
  if (c1p * c2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(c1p * c2p) * Math.sin((dhp * RAD) / 2);

  const lBar = (one.l + two.l) / 2;
  const cBarP = (c1p + c2p) / 2;

  let hBarP = h1p + h2p;
  if (c1p * c2p !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hBarP = (h1p + h2p) / 2;
    else if (h1p + h2p < 360) hBarP = (h1p + h2p + 360) / 2;
    else hBarP = (h1p + h2p - 360) / 2;
  }

  const t =
    1 -
    0.17 * Math.cos((hBarP - 30) * RAD) +
    0.24 * Math.cos(2 * hBarP * RAD) +
    0.32 * Math.cos((3 * hBarP + 6) * RAD) -
    0.2 * Math.cos((4 * hBarP - 63) * RAD);

  const dTheta = 30 * Math.exp(-Math.pow((hBarP - 275) / 25, 2));
  const rc = 2 * Math.sqrt(Math.pow(cBarP, 7) / (Math.pow(cBarP, 7) + Math.pow(25, 7)));
  const sl = 1 + (0.015 * Math.pow(lBar - 50, 2)) / Math.sqrt(20 + Math.pow(lBar - 50, 2));
  const sc = 1 + 0.045 * cBarP;
  const sh = 1 + 0.015 * cBarP * t;
  const rt = -Math.sin(2 * dTheta * RAD) * rc;

  return Math.sqrt(
    Math.pow(dLp / sl, 2) +
      Math.pow(dCp / sc, 2) +
      Math.pow(dHp / sh, 2) +
      rt * (dCp / sc) * (dHp / sh),
  );
}

export function relativeLuminance({ r, g, b }: RGB): number {
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function rgbToHsl({ r, g, b }: RGB): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return { h: h * 360, s, l };
}

/** Pixels that read as black, white or untinted grey. */
export function isNeutral(rgb: RGB): boolean {
  const { s, l } = rgbToHsl(rgb);
  return s <= 0.14 || l >= 0.95 || l <= 0.06;
}

const HUE_NAMES: Array<[number, string]> = [
  [0, 'red'],
  [14, 'orange'],
  [38, 'amber'],
  [52, 'gold'],
  [64, 'yellow'],
  [78, 'lime'],
  [100, 'green'],
  [140, 'emerald'],
  [162, 'teal'],
  [184, 'cyan'],
  [198, 'azure'],
  [218, 'blue'],
  [246, 'indigo'],
  [266, 'violet'],
  [292, 'purple'],
  [322, 'magenta'],
  [342, 'rose'],
  [360, 'red'],
];

export function describeColor(hex: string): string {
  const rgb = hexToRgb(hex);
  const { h, s, l } = rgbToHsl(rgb);
  if (l >= 0.96) return 'Ivory white';
  if (l <= 0.06) return 'Near black';
  if (s <= 0.09) return l > 0.72 ? 'Light grey' : l > 0.32 ? 'Grey' : 'Charcoal';

  let name = 'red';
  for (const [max, label] of HUE_NAMES) {
    if (h <= max) {
      name = label;
      break;
    }
  }
  const tone = l >= 0.8 ? 'Pale' : l >= 0.62 ? 'Soft' : l <= 0.22 ? 'Deep' : s >= 0.72 ? 'Vivid' : '';
  const text = `${tone} ${name}`.trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
