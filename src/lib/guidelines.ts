import { normalizeHex, rgbToHex } from './color';
import { fileToDataUrl, loadImage, samplePixels } from './image';
import { quantize } from './palette';

export type GuidelineResult = {
  source: 'pdf' | 'image' | 'text';
  palette: string[];
  fonts: string[];
  rules: string[];
  reference?: string;
  raw: string;
  message: string;
};

const HEX_SOURCE = '#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\\b';
/** Global, for walking every value; HAS_HEX stays non-global so test() keeps no state. */
const HEX_PATTERN = new RegExp(HEX_SOURCE, 'g');
const HAS_HEX = new RegExp(HEX_SOURCE);
const RGB_PATTERN = /rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/gi;
/** A sheet names colours instead of printing values only where it is actually talking about colour. */
const COLOUR_CONTEXT = /(colour|color|palette|primary|secondary|accent)/i;
const WORDS = /[a-z]+/g;

const NAMED_COLOURS: Record<string, string> = {
  navy: '#1b2a4a',
  teal: '#0f766e',
  coral: '#f0745a',
  terracotta: '#c0673d',
  sage: '#b7c9a8',
  cream: '#f4efe6',
  charcoal: '#2b2b2b',
  ivory: '#fffdf5',
  maroon: '#6b1f2b',
  mustard: '#d4a017',
  lavender: '#c7b8e8',
  mint: '#bfe7d2',
  sky: '#bfd8f2',
  sand: '#e4d5be',
  olive: '#6b7a3a',
  plum: '#5a2a4d',
  gold: '#c9a227',
  slate: '#4a5568',
  crimson: '#b3202c',
  forest: '#1e3f33',
  rust: '#a54a2a',
  blush: '#e8c4c0',
  stone: '#d6d2c4',
};

function extractPalette(text: string, lines: string[]): string[] {
  const found: string[] = [];
  const add = (hex: string | null | undefined) => {
    if (hex && !found.includes(hex)) found.push(hex);
  };

  for (const match of text.matchAll(HEX_PATTERN)) add(normalizeHex(match[0]));
  for (const match of text.matchAll(RGB_PATTERN)) {
    add(
      rgbToHex({
        r: Number(match[1]),
        g: Number(match[2]),
        b: Number(match[3]),
      }),
    );
  }

  // Guess from colour names only in a sheet that talks about colour, and only on lines that don't
  // print their own value ("Sage #BFD0B4" is authoritative).
  if (COLOUR_CONTEXT.test(text)) {
    for (const line of lines) {
      if (HAS_HEX.test(line)) continue;
      for (const word of line.toLowerCase().match(WORDS) ?? []) add(NAMED_COLOURS[word]);
    }
  }

  return found.slice(0, 10);
}

function extractFonts(lines: string[]): string[] {
  const fonts: string[] = [];
  for (const raw of lines) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (line.length < 8 || line.length > 170) continue;
    if (!/(typeface|font|typography)/i.test(line)) continue;
    const cleaned = line.replace(/^[•▪◦\-*–—\d.()\s]+/, '').trim();
    // The section heading itself ("Typography", "Fonts") is not a type note.
    if (!cleaned || /^(typography|fonts?|type\s*(system|styles?|faces?)?)$/i.test(cleaned)) continue;
    if (!fonts.includes(cleaned)) fonts.push(cleaned);
    if (fonts.length >= 5) break;
  }
  return fonts;
}

function extractRules(lines: string[]): string[] {
  const rules: string[] = [];
  for (const raw of lines) {
    const line = raw
      .replace(/^[•▪◦\-*–—]\s*/, '')
      .replace(/^\(?\d+[.)]\s*/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (line.length < 26 || line.length > 210) continue;
    if (
      !/(always|never|must|do not|don't|avoid|only use|only ever|minimum|maximum|maximise|maximize|ensure|require|should|keep |use )/i.test(
        line,
      )
    ) {
      continue;
    }
    if (!rules.some((rule) => rule.toLowerCase() === line.toLowerCase())) rules.push(line);
    if (rules.length >= 8) break;
  }
  return rules;
}

export function parseGuidelinesText(text: string): GuidelineResult {
  const lines = text.split(/\r?\n/);
  const palette = extractPalette(text, lines);
  const fonts = extractFonts(lines);
  // A typography line can read like a rule ("…16 px minimum…"); report it once, as type.
  const rules = extractRules(lines).filter(
    (rule) => !fonts.some((font) => font.trim().toLowerCase() === rule.trim().toLowerCase()),
  );
  const bits: string[] = [];
  if (palette.length) bits.push(`${palette.length} colour${palette.length === 1 ? '' : 's'}`);
  if (fonts.length) bits.push(`${fonts.length} typography note${fonts.length === 1 ? '' : 's'}`);
  if (rules.length) bits.push(`${rules.length} guideline rule${rules.length === 1 ? '' : 's'}`);

  return {
    source: 'text',
    palette,
    fonts,
    rules,
    raw: text,
    message: bits.length ? `Read ${bits.join(', ')} from the guidelines.` : 'No colours or rules were found in that text.',
  };
}

/**
 * pdf.js splits a page into text runs but already knows where each line ends (`hasEOL`, derived
 * from glyph positions), so rebuild lines from that instead of guessing a baseline tolerance.
 * Runs on one line are stitched directly; a space goes in only where neither side brought one.
 */
function pdfLines(runs: Array<{ str: string; hasEOL: boolean }>): string[] {
  const lines: string[] = [];
  let line = '';

  for (const run of runs) {
    const needsSpace = line && !/\s$/.test(line) && !/^\s/.test(run.str);
    line += needsSpace ? ` ${run.str}` : run.str;
    if (run.hasEOL) {
      lines.push(line);
      line = '';
    }
  }
  lines.push(line);

  return lines.map((text) => text.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pages = Math.min(doc.numPages, 12);
  let text = '';

  for (let pageNumber = 1; pageNumber <= pages; pageNumber += 1) {
    const page = await doc.getPage(pageNumber);
    const content = await page.getTextContent();
    const runs = content.items.flatMap((item) => ('str' in item ? [item] : []));
    text += `${pdfLines(runs).join('\n')}\n`;
  }

  return text;
}

export async function parseGuidelines(file: File): Promise<GuidelineResult> {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

  if (isPdf) {
    const text = await extractPdfText(file);
    if (text.trim().length < 8) {
      return {
        source: 'pdf',
        palette: [],
        fonts: [],
        rules: [],
        raw: text,
        message: 'That PDF has no selectable text. Upload a brand sheet image instead.',
      };
    }
    const result = parseGuidelinesText(text);
    return { ...result, source: 'pdf', message: result.message.replace('the guidelines', 'the PDF') };
  }

  if (file.type.startsWith('image/')) {
    const reference = await fileToDataUrl(file);
    const img = await loadImage(reference);
    const swatches = quantize(samplePixels(img, 300), 8);
    const palette = swatches
      .filter((swatch) => swatch.share >= 0.02)
      .slice(0, 6)
      .map((swatch) => swatch.hex);

    return {
      source: 'image',
      palette,
      fonts: [],
      rules: [],
      reference,
      raw: '',
      message: palette.length
        ? `Read ${palette.length} colours from the brand sheet. Remove any that are not part of the system.`
        : 'Could not find distinct colours in that image.',
    };
  }

  const text = await file.text();
  return parseGuidelinesText(text);
}
