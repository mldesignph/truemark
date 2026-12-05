import { formatRatio, getChannel } from './channels';
import {
  deltaE2000,
  hexToRgb,
  isNeutral,
  relativeLuminance,
  rgbToLab,
} from './color';
import { loadImage, samplePixels } from './image';
import { quantize, type Swatch } from './palette';

export type Status = 'pass' | 'warn' | 'fail' | 'note';

export type Check = {
  id: string;
  label: string;
  status: Status;
  value: string;
  detail: string;
};

export type PaletteColor = { hex: string; label: string };

export type Coverage = { hex: string; label: string; share: number };

export type OffBrand = {
  hex: string;
  share: number;
  nearestHex: string;
  nearestLabel: string;
  distance: number;
};

export type AssetAnalysis = {
  score: number | null;
  checks: Check[];
  swatches: Swatch[];
  coverage: Coverage[];
  offBrand: OffBrand[];
  onBrandShare: number;
  neutralShare: number;
};

export type AnalysisRequest = {
  src: string;
  width: number;
  height: number;
  channelId: string;
  palette: PaletteColor[];
  allowNeutrals: boolean;
  tolerance: number;
};

const WEIGHTS: Record<string, number> = {
  palette: 0.45,
  presence: 0.2,
  dimensions: 0.23,
  offbrand: 0.12,
};

const STATUS_VALUE: Record<string, number> = { pass: 1, warn: 0.55, fail: 0 };

const pct = (value: number) => `${Math.round(value * 100)}%`;

function percentile(sorted: number[], at: number): number {
  if (!sorted.length) return 0;
  const index = (sorted.length - 1) * at;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

export async function analyzeAsset(request: AnalysisRequest): Promise<AssetAnalysis> {
  const img = await loadImage(request.src);
  const width = img.naturalWidth || request.width;
  const height = img.naturalHeight || request.height;
  const data = samplePixels(img, 280);

  const kitLabs = request.palette.map((color) => rgbToLab(hexToRgb(color.hex)));
  const counts = new Array(kitLabs.length).fill(0);
  const lums: number[] = [];

  let total = 0;
  let onBrand = 0;
  let neutral = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 40) continue;
    total += 1;
    const rgb = { r: data[i], g: data[i + 1], b: data[i + 2] };
    lums.push(relativeLuminance(rgb));

    const lab = rgbToLab(rgb);
    let best = -1;
    let bestDistance = Infinity;
    for (let k = 0; k < kitLabs.length; k += 1) {
      const distance = deltaE2000(lab, kitLabs[k]);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = k;
      }
    }

    if (bestDistance <= request.tolerance) {
      onBrand += 1;
      if (best >= 0) counts[best] += 1;
    } else if (request.allowNeutrals && isNeutral(rgb)) {
      onBrand += 1;
      neutral += 1;
    }
  }

  total = Math.max(total, 1);
  lums.sort((a, b) => a - b);

  const swatches = quantize(data, 12);
  const kit = request.palette;

  const coverage: Coverage[] = kit.map((color, index) => ({
    hex: color.hex,
    label: color.label,
    share: counts[index] / total,
  }));

  const offBrand: OffBrand[] = swatches
    .map((swatch) => {
      let nearestIndex = 0;
      let nearestDistance = Infinity;
      kitLabs.forEach((lab, index) => {
        const distance = deltaE2000(swatch.lab, lab);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = index;
        }
      });
      return {
        hex: swatch.hex,
        share: swatch.share,
        nearestHex: kit[nearestIndex]?.hex ?? '#000000',
        nearestLabel: kit[nearestIndex]?.label ?? 'no brand colour',
        distance: nearestDistance,
        neutral: request.allowNeutrals && isNeutral(swatch.rgb),
      };
    })
    .filter((item) => !item.neutral && item.distance > request.tolerance && item.share >= 0.02)
    .sort((a, b) => b.share - a.share)
    .slice(0, 4)
    .map(({ neutral: _neutral, ...rest }) => rest);

  const paletteShare = onBrand / total;
  const checks: Check[] = [];

  checks.push({
    id: 'palette',
    label: 'Brand palette coverage',
    status: paletteShare >= 0.7 ? 'pass' : paletteShare >= 0.5 ? 'warn' : 'fail',
    value: pct(paletteShare),
    detail: `${pct(paletteShare)} of the artwork sits within ΔE ${request.tolerance} of a brand colour${
      request.allowNeutrals ? ', neutrals counted as on-brand' : ''
    }. The target is 70% or more.`,
  });

  const required = kit.slice(0, 4);
  const requiredShares = required.map((color) => ({
    color,
    share: coverage.find((c) => c.hex === color.hex)?.share ?? 0,
  }));
  const present = requiredShares.filter((entry) => entry.share >= 0.006);
  const missing = requiredShares.filter((entry) => entry.share < 0.006);
  const presenceRatio = required.length ? present.length / required.length : 1;

  checks.push({
    id: 'presence',
    label: 'Palette colours present',
    status: presenceRatio >= 0.75 ? 'pass' : presenceRatio >= 0.4 ? 'warn' : 'fail',
    value: `${present.length}/${required.length}`,
    detail: missing.length
      ? `Not seen: ${missing.map((entry) => `${entry.color.label} ${entry.color.hex.toUpperCase()}`).join(', ')}.`
      : 'Every core brand colour appears in this artwork.',
  });

  const channel = getChannel(request.channelId);
  if (channel.id === 'other' || !channel.width) {
    checks.push({
      id: 'dimensions',
      label: 'Placement dimensions',
      status: 'note',
      value: `${width}×${height}`,
      detail: 'Uncategorised creative — assign a placement to check size and ratio.',
    });
  } else {
    const expectedRatio = channel.width / channel.height;
    const actualRatio = width / height;
    const ratioOff = Math.abs(actualRatio - expectedRatio) / expectedRatio;
    const longEdge = Math.max(width, height);
    const lowRes = longEdge < channel.minLong;

    let status: Status = 'pass';
    let detail = `${width} × ${height} px matches the ${channel.width} × ${channel.height} ${channel.short} spec.`;
    let value = `${width}×${height}`;

    if (ratioOff > 0.015) {
      status = 'fail';
      value = formatRatio(width, height);
      detail = `This file is ${formatRatio(width, height)}. ${channel.short} runs at ${formatRatio(
        channel.width,
        channel.height,
      )} (${channel.width} × ${channel.height} px), so the artwork will be cropped or letterboxed.`;
    } else if (lowRes) {
      status = 'warn';
      value = `${longEdge}px`;
      detail = `Ratio is right, but the long edge is ${longEdge} px against a ${channel.minLong} px minimum for ${channel.short}. It may soften on high-density screens.`;
    }

    checks.push({ id: 'dimensions', label: 'Placement dimensions', status, value, detail });
  }

  const worstOffBrand = offBrand[0];
  checks.push({
    id: 'offbrand',
    label: 'Stray colours',
    status: !worstOffBrand ? 'pass' : worstOffBrand.share < 0.05 ? 'pass' : worstOffBrand.share < 0.12 ? 'warn' : 'fail',
    value: worstOffBrand ? pct(worstOffBrand.share) : 'Clear',
    detail: worstOffBrand
      ? `${worstOffBrand.hex.toUpperCase()} covers ${pct(worstOffBrand.share)} of the artwork and matches no brand colour. Nearest is ${
          worstOffBrand.nearestLabel
        } (${worstOffBrand.nearestHex.toUpperCase()}, ΔE ${Math.round(worstOffBrand.distance)}).`
      : 'No unapproved colour covers more than 2% of the artwork.',
  });

  const p5 = percentile(lums, 0.05);
  const p95 = percentile(lums, 0.95);
  checks.push({
    id: 'tonality',
    label: 'Tonal range',
    status: 'note',
    value: `${Math.round((p95 - p5) * 100)} pts`,
    detail:
      p95 - p5 < 0.32
        ? 'Mostly one tone. Fine for a flat brand-colour field, risky for photo-led layouts where type needs separation.'
        : 'Healthy spread from shadows to highlights across the sampled pixels.',
  });

  let weightTotal = 0;
  let earned = 0;
  for (const check of checks) {
    const weight = WEIGHTS[check.id] ?? 0;
    if (!weight) continue;
    weightTotal += weight;
    earned += weight * (STATUS_VALUE[check.status] ?? 0);
  }

  return {
    score: weightTotal ? Math.round((earned / weightTotal) * 100) : null,
    checks,
    swatches,
    coverage,
    offBrand,
    onBrandShare: paletteShare,
    neutralShare: neutral / total,
  };
}
