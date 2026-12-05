import type { AssetAnalysis } from './analyze';
import type { BrandKit } from './brandkit';
import { channelLabel } from './channels';
import type { Asset } from './image';

const pct = (value: number) => `${Math.round(value * 100)}%`;

export function buildReport(kit: BrandKit, assets: Asset[], analyses: Record<string, AssetAnalysis>): string {
  const lines: string[] = [];
  const analysed = assets.filter((asset) => analyses[asset.id]);
  const scores = analysed.map((asset) => analyses[asset.id].score).filter((score): score is number => score != null);
  const overall = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;

  lines.push(`# TrueMark review — ${kit.name}`);
  lines.push(`Generated ${new Date().toLocaleString()}`);
  if (overall != null) lines.push(`Overall brand score: ${overall}/100 across ${analysed.length} creative${analysed.length === 1 ? '' : 's'}.`);
  lines.push('');

  lines.push('## Brand palette');
  if (kit.palette.length) {
    for (const colour of kit.palette) lines.push(`- ${colour.label} — ${colour.hex.toUpperCase()}`);
  } else {
    lines.push('- No colours defined');
  }
  lines.push(`- Neutrals allowed: ${kit.allowNeutrals ? 'yes' : 'no'}`);
  lines.push(`- Colour tolerance: ΔE ${kit.tolerance}`);
  lines.push('');

  for (const asset of analysed) {
    const analysis = analyses[asset.id];
    lines.push(`## ${asset.name}`);
    lines.push(`${asset.width} × ${asset.height} px · ${channelLabel(asset.channelId)} · Score ${analysis.score ?? '—'}/100`);
    for (const check of analysis.checks) {
      lines.push(`- [${check.status.toUpperCase()}] ${check.label} — ${check.value}. ${check.detail}`);
    }
    if (analysis.offBrand.length) {
      lines.push(
        `- Stray colours: ${analysis.offBrand
          .map((item) => `${item.hex.toUpperCase()} (${pct(item.share)})`)
          .join(', ')}`,
      );
    }
    lines.push('');
  }

  if (kit.rules.length) {
    lines.push('## Guideline items for human review');
    for (const rule of kit.rules) lines.push(`- [ ] ${rule}`);
    lines.push('');
  }

  if (kit.fonts.length) {
    lines.push('## Typography notes from the guidelines');
    for (const font of kit.fonts) lines.push(`- ${font}`);
    lines.push('');
  }

  lines.push('—');
  lines.push('Checked locally in TrueMark. Palette compliance is measured on sampled pixels; photography and texture will read as off-palette.');
  return lines.join('\n');
}
