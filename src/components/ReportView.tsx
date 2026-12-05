import { useMemo } from 'react';
import type { AssetAnalysis, Status } from '../lib/analyze';
import type { BrandKit } from '../lib/brandkit';
import { channelLabel } from '../lib/channels';
import type { Asset } from '../lib/image';
import { Icon, ScoreRing, StatusTag, worstStatus } from './bits';

type Props = {
  kit: BrandKit;
  assets: Asset[];
  analyses: Record<string, AssetAnalysis>;
  reviewed: number[];
  onToggleRule: (index: number) => void;
  onCopy: () => void;
  copied: boolean;
};

const CHECK_ICON: Record<Status, string> = {
  pass: 'check',
  warn: 'alert',
  fail: 'x',
  note: 'dot',
};

const pct = (value: number) => `${Math.round(value * 100)}%`;

/** Sub-1% coverage is called out as "<1%" so it cannot read as "seen" at 1%. */
const sharePct = (value: number) =>
  value > 0 && value < 0.01 ? '<1%' : `${Math.round(value * 100)}%`;

export function ReportView({ kit, assets, analyses, reviewed, onToggleRule, onCopy, copied }: Props) {
  const entries = useMemo(
    () => assets.filter((asset) => analyses[asset.id]).map((asset) => ({ asset, analysis: analyses[asset.id] })),
    [assets, analyses],
  );

  if (!entries.length) return null;

  const scores = entries
    .map((entry) => entry.analysis.score)
    .filter((score): score is number => score != null);
  const overall = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;
  const scoredChecks = entries.flatMap((entry) =>
    entry.analysis.checks.filter((check) => check.status !== 'note'),
  );
  const totals = {
    pass: scoredChecks.filter((check) => check.status === 'pass').length,
    warn: scoredChecks.filter((check) => check.status === 'warn').length,
    fail: scoredChecks.filter((check) => check.status === 'fail').length,
  };

  const verdict =
    overall == null
      ? 'Waiting on checks'
      : overall >= 85
        ? 'On brand. Ready for the media buy.'
        : overall >= 70
          ? 'Close. Clear the flagged items first.'
          : 'Off brand. Rework before this ships.';

  const shares = entries.map((entry) => entry.analysis.onBrandShare);
  const sortedShares = [...shares].sort((a, b) => a - b);
  const median = sortedShares[Math.floor(sortedShares.length / 2)] ?? 0;
  const drifters = entries.filter((entry) => median - entry.analysis.onBrandShare > 0.18);

  return (
    <section className="report">
      <p className="eyebrow report-eyebrow">03 · Report</p>

      <div className="panel score-hero">
        <ScoreRing score={overall} size={104} />
        <div className="hero-copy">
          <p className="eyebrow">Overall brand score</p>
          <h2>{verdict}</h2>
          <p className="muted">
            {entries.length} creative{entries.length === 1 ? '' : 's'} · {totals.pass} passed ·{' '}
            {totals.warn} to review · {totals.fail} failed
          </p>
        </div>
        <div className="hero-actions">
          <button type="button" className="btn primary" onClick={onCopy}>
            <Icon name="copy" size={14} />
            {copied ? 'Copied' : 'Copy report'}
          </button>
          <button type="button" className="btn ghost" onClick={() => window.print()}>
            <Icon name="print" size={14} />
            Print / PDF
          </button>
        </div>
      </div>

      {entries.length > 1 && (
        <div className="panel set-panel">
          <div className="section-head">
            <div>
              <p className="eyebrow">Set consistency</p>
              <h3>Does the set read as one campaign?</h3>
            </div>
          </div>
          <ul className="share-list">
            {entries.map((entry) => (
              <li key={entry.asset.id}>
                <span className="share-name" title={entry.asset.name}>
                  {entry.asset.name}
                </span>
                <span className="coverage-bar">
                  <span style={{ width: `${Math.max(2, entry.analysis.onBrandShare * 100)}%` }} />
                </span>
                <span className="share-value mono">{pct(entry.analysis.onBrandShare)}</span>
              </li>
            ))}
          </ul>
          <p className="micro-note">
            {drifters.length
              ? `${drifters.map((entry) => entry.asset.name).join(', ')} sit${
                  drifters.length === 1 ? 's' : ''
                } more than 20 points below the set median on palette coverage. Check those slides before publishing the set.`
              : 'Every creative sits within 20 points of the set median on palette coverage.'}
          </p>
        </div>
      )}

      <div className="report-list">
        {entries.map(({ asset, analysis }) => {
          const status = worstStatus(analysis.checks.map((check) => check.status));
          return (
            <article className="panel report-card" key={asset.id}>
              <div className="rc-top">
                <div className="rc-thumb">
                  <img src={asset.src} alt={`${asset.name} reviewed creative`} />
                </div>
                <div className="rc-meta">
                  <div className="rc-title-row">
                    <h3>{asset.name}</h3>
                    <StatusTag status={status} />
                  </div>
                  <p className="rc-spec mono">
                    {asset.width} × {asset.height} px · {channelLabel(asset.channelId)}
                  </p>
                  <div className="meter" aria-hidden="true">
                    <span
                      className={`meter-fill ${status}`}
                      style={{ width: `${Math.max(2, analysis.score ?? 0)}%` }}
                    />
                  </div>
                </div>
                <div className="rc-score">
                  <span>{analysis.score ?? '—'}</span>
                  <em>/100</em>
                </div>
              </div>

              <ul className="checks">
                {analysis.checks.map((check) => (
                  <li className={`check ${check.status}`} key={check.id}>
                    <span className="check-icon">
                      <Icon name={CHECK_ICON[check.status]} size={12} strokeWidth={2.4} />
                    </span>
                    <div className="check-text">
                      <p className="check-label">{check.label}</p>
                      <p className="check-detail">{check.detail}</p>
                    </div>
                    <span className="check-value">{check.value}</span>
                  </li>
                ))}
              </ul>

              <div className="coverage">
                <div className="coverage-head">
                  <p className="eyebrow">Brand colour coverage</p>
                  {kit.allowNeutrals && analysis.neutralShare > 0.01 && (
                    <span className="micro-note">neutrals {pct(analysis.neutralShare)}</span>
                  )}
                </div>
                {analysis.coverage.map((colour) => (
                  <div className="coverage-row" key={colour.hex}>
                    <span className="coverage-swatch" style={{ background: colour.hex }} />
                    <span className="mono">{colour.hex.toUpperCase()}</span>
                    <span className="coverage-bar">
                      <span
                        style={{
                          width: `${Math.max(colour.share > 0 ? 2 : 0, colour.share * 100)}%`,
                          background: colour.hex,
                        }}
                      />
                    </span>
                    <span className="coverage-value">{sharePct(colour.share)}</span>
                  </div>
                ))}
              </div>

              {analysis.offBrand.length > 0 && (
                <div className="offbrand">
                  <p className="eyebrow">Colours outside the system</p>
                  <div className="offbrand-chips">
                    {analysis.offBrand.map((item) => (
                      <span className="offbrand-chip" key={item.hex}>
                        <i style={{ background: item.hex }} />
                        {item.hex.toUpperCase()} · {pct(item.share)}
                      </span>
                    ))}
                  </div>
                  <p className="micro-note">
                    Photography, shadows and texture often read as stray colour. Judge these against the
                    artwork, not the swatch alone.
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {kit.rules.length > 0 && (
        <div className="panel guideline-review">
          <div className="section-head">
            <div>
              <p className="eyebrow">Human review</p>
              <h3>Rules TrueMark cannot verify</h3>
            </div>
            <span className="mono review-progress">
              {reviewed.length}/{kit.rules.length} reviewed
            </span>
          </div>
          <ul className="rule-list">
            {kit.rules.map((rule, index) => (
              <li key={rule}>
                <label>
                  <input
                    type="checkbox"
                    checked={reviewed.includes(index)}
                    onChange={() => onToggleRule(index)}
                  />
                  <span>{rule}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
