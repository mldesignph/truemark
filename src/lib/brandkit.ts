import { describeColor, normalizeHex } from './color';
import type { GuidelineResult } from './guidelines';

export type BrandKit = {
  name: string;
  palette: { hex: string; label: string }[];
  allowNeutrals: boolean;
  tolerance: number;
  fonts: string[];
  rules: string[];
  reference?: string;
  note?: string;
};

export const EMPTY_KIT: BrandKit = {
  name: 'Untitled brand',
  palette: [],
  allowNeutrals: true,
  tolerance: 10,
  fonts: [],
  rules: [],
};

const STORAGE_KEY = 'truemark.brandkit.v1';

export function loadBrandKit(): BrandKit {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_KIT;
    const parsed = JSON.parse(raw) as Partial<BrandKit>;
    const palette = Array.isArray(parsed.palette)
      ? parsed.palette
          .map((entry) => {
            const hex = normalizeHex(String(entry?.hex ?? ''));
            return hex ? { hex, label: String(entry?.label ?? describeColor(hex)) } : null;
          })
          .filter((entry): entry is { hex: string; label: string } => Boolean(entry))
          .slice(0, 8)
      : [];
    return {
      ...EMPTY_KIT,
      ...parsed,
      palette,
      fonts: Array.isArray(parsed.fonts) ? parsed.fonts.slice(0, 6) : [],
      rules: Array.isArray(parsed.rules) ? parsed.rules.slice(0, 10) : [],
    };
  } catch {
    return EMPTY_KIT;
  }
}

export function saveBrandKit(kit: BrandKit): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(kit));
  } catch {
    /* storage full or unavailable — the kit still works for this session */
  }
}

export function makeColour(hex: string, label?: string): { hex: string; label: string } {
  const clean = normalizeHex(hex) ?? '#000000';
  return { hex: clean, label: label ?? describeColor(clean) };
}

export function mergeGuidelines(kit: BrandKit, result: GuidelineResult): BrandKit {
  const incoming = result.palette.map((hex) => makeColour(hex));
  const palette = [...kit.palette];
  for (const colour of incoming) {
    if (!palette.some((entry) => entry.hex === colour.hex)) palette.push(colour);
  }

  const fonts = [...kit.fonts];
  for (const font of result.fonts) {
    if (!fonts.includes(font)) fonts.push(font);
  }

  const rules = [...kit.rules];
  for (const rule of result.rules) {
    if (!rules.some((entry) => entry.toLowerCase() === rule.toLowerCase())) rules.push(rule);
  }

  return {
    ...kit,
    palette: palette.slice(0, 8),
    fonts: fonts.slice(0, 6),
    rules: rules.slice(0, 10),
    reference: result.reference ?? kit.reference,
    note: result.raw ? result.raw.slice(0, 4000) : kit.note,
  };
}
