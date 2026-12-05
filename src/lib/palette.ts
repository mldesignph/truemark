import { deltaE2000, rgbToHex, rgbToLab, type Lab, type RGB } from './color';

export type Swatch = {
  hex: string;
  share: number;
  rgb: RGB;
  lab: Lab;
};

type Cluster = { n: number; r: number; g: number; b: number; lab: Lab };

/**
 * Bucket pixels into a coarse histogram, then merge neighbouring buckets
 * perceptually (ΔE 12) so a photograph does not explode into hundreds of tones.
 */
export function quantize(data: Uint8ClampedArray, maxColors = 10): Swatch[] {
  const bins = new Map<number, { n: number; r: number; g: number; b: number }>();
  let total = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 40) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const bin = bins.get(key);
    if (bin) {
      bin.n += 1;
      bin.r += r;
      bin.g += g;
      bin.b += b;
    } else {
      bins.set(key, { n: 1, r, g, b });
    }
    total += 1;
  }

  if (!total) return [];

  const ordered = [...bins.values()].sort((a, b) => b.n - a.n).slice(0, 640);
  const clusters: Cluster[] = [];

  for (const bin of ordered) {
    const r = bin.r / bin.n;
    const g = bin.g / bin.n;
    const b = bin.b / bin.n;
    const lab = rgbToLab({ r, g, b });

    let closest: Cluster | undefined;
    let closestDistance = Infinity;
    for (const cluster of clusters) {
      const distance = deltaE2000(lab, cluster.lab);
      if (distance < closestDistance) {
        closestDistance = distance;
        closest = cluster;
      }
    }

    if (closest && closestDistance < 12) {
      const n = closest.n + bin.n;
      closest.r = (closest.r * closest.n + r * bin.n) / n;
      closest.g = (closest.g * closest.n + g * bin.n) / n;
      closest.b = (closest.b * closest.n + b * bin.n) / n;
      closest.n = n;
      closest.lab = rgbToLab({ r: closest.r, g: closest.g, b: closest.b });
    } else {
      clusters.push({ n: bin.n, r, g, b, lab });
    }
  }

  return clusters
    .filter((cluster) => cluster.n / total >= 0.004)
    .sort((a, b) => b.n - a.n)
    .slice(0, maxColors)
    .map((cluster) => ({
      hex: rgbToHex({ r: cluster.r, g: cluster.g, b: cluster.b }),
      share: cluster.n / total,
      rgb: { r: cluster.r, g: cluster.g, b: cluster.b },
      lab: cluster.lab,
    }));
}
