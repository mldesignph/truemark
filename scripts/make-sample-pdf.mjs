// Generates the sample brand sheet used to exercise the PDF guidelines upload.
// Run with: node scripts/make-sample-pdf.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '../public/samples/aster-and-vine-brand-sheet.pdf');

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

// One text run, placed with an explicit text matrix so every line has its own baseline.
const text = (x, y, size, font, str) =>
  `BT /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${esc(str)}) Tj ET`;

const swatch = (x, y, size, hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x} ${y} ${size} ${size} re f 0 0 0 rg`;
};

const colours = [
  ['Forest', '#1E3F33', 'Primary - wordmark and headings'],
  ['Sage', '#BFD0B4', 'Secondary - section fills'],
  ['Cream', '#F4EFE6', 'Background - default paper'],
  ['Clay', '#C0673D', 'Accent - calls to action only'],
];

const typography = [
  'Primary typeface: Canela Text, for headlines, covers and pull quotes.',
  'Secondary font: Inter, set at 16 px minimum for all body copy.',
];

const rules = [
  'Always keep at least 40 px of clear space around the wordmark.',
  'Never place the wordmark on a busy photographic background.',
  'Only use approved colour pairs from this sheet behind text.',
  'Minimum body copy size is 14 px on every placement.',
  'Use the clay accent for calls to action, never for large fills.',
];

const ops = [
  text(72, 786, 22, 'F2', 'Aster & Vine - Brand Guidelines'),
  text(72, 764, 11, 'F1', 'Version 3.2 - Marketing use'),

  text(72, 726, 14, 'F2', 'Colour palette'),
  ...colours.flatMap(([name, hex, role], i) => {
    const top = 674 - i * 62;
    return [
      swatch(72, top, 40, hex),
      text(128, top + 26, 12, 'F2', `${name} ${hex}`),
      text(128, top + 10, 10, 'F1', role),
    ];
  }),

  text(72, 420, 14, 'F2', 'Typography'),
  ...typography.map((line, i) => text(72, 396 - i * 20, 11, 'F1', line)),

  text(72, 330, 14, 'F2', 'Rules'),
  ...rules.map((line, i) => text(72, 306 - i * 20, 11, 'F1', line)),
].join('\n');

const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>',
  `<< /Length ${Buffer.byteLength(ops)} >>\nstream\n${ops}\nendstream`,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
];

let pdf = '%PDF-1.4\n';
const offsets = [];
objects.forEach((object, index) => {
  offsets.push(Buffer.byteLength(pdf));
  pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
});

const xrefAt = Buffer.byteLength(pdf);
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, pdf, 'latin1');
console.log(`wrote ${out} (${Buffer.byteLength(pdf)} bytes)`);
