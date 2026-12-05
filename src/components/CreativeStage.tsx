import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import type { AssetAnalysis } from '../lib/analyze';
import { CHANNELS, formatRatio } from '../lib/channels';
import type { Asset } from '../lib/image';
import { Icon, StatusTag, worstStatus } from './bits';

type Props = {
  assets: Asset[];
  analyses: Record<string, AssetAnalysis>;
  pending: number;
  busy: boolean;
  paletteReady: boolean;
  defaultChannel: string;
  onFiles: (files: File[]) => void;
  onDefaultChannel: (id: string) => void;
  onChannel: (id: string, channel: string) => void;
  onRemove: (id: string) => void;
  onDemo: () => void;
};

export function CreativeStage({
  assets,
  analyses,
  pending,
  busy,
  paletteReady,
  defaultChannel,
  onFiles,
  onDefaultChannel,
  onChannel,
  onRemove,
  onDemo,
}: Props) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.currentTarget.files;
    if (files?.length) onFiles(Array.from(files));
    event.currentTarget.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files?.length) onFiles(Array.from(event.dataTransfer.files));
  };

  return (
    <section className="stage-top">
      <header className="stage-head">
        <p className="eyebrow">02 · Creatives</p>
        <h1>Check creatives against the brand.</h1>
        <p className="stage-intro">
          Drop ad creatives, banners, emails, carousel slides or print artwork. TrueMark measures each
          one against your palette and placement spec, then shows what a reviewer should fix before it
          ships.
        </p>
      </header>

      <div
        className={`drop ${dragging ? 'is-over' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input ref={inputRef} type="file" accept="image/*" multiple onChange={handleInput} hidden />
        <span className="drop-icon">
          <Icon name="image" size={22} />
        </span>
        <p className="drop-title">{paletteReady ? 'Drop creatives here' : 'Drop creatives here'}</p>
        <p className="drop-sub">
          {paletteReady
            ? 'PNG, JPG, WebP or SVG · up to 20 files · nothing leaves this browser'
            : 'TrueMark still needs a brand palette. Add colours in the panel on the left, or load the demo.'}
        </p>
        <div className="drop-actions">
          <button type="button" className="btn primary" onClick={() => inputRef.current?.click()}>
            <Icon name="upload" size={15} />
            {busy ? 'Reading files…' : 'Choose files'}
          </button>
          {assets.length === 0 && (
            <button type="button" className="btn ghost" onClick={onDemo}>
              Try the demo
            </button>
          )}
        </div>
      </div>

      <div className="toolbar">
        <label className="field">
          <span>Treat new uploads as</span>
          <select value={defaultChannel} onChange={(event) => onDefaultChannel(event.currentTarget.value)}>
            {CHANNELS.map((channel) => (
              <option key={channel.id} value={channel.id}>
                {channel.label}
              </option>
            ))}
          </select>
        </label>
        <span className="toolbar-meta mono">
          {assets.length}/20 files{pending > 0 ? ` · checking ${pending}` : ''}
        </span>
      </div>

      {assets.length > 0 && (
        <ul className="asset-grid">
          {assets.map((asset) => {
            const analysis = analyses[asset.id];
            const status = analysis ? worstStatus(analysis.checks.map((check) => check.status)) : null;
            return (
              <li className="asset-card" key={asset.id}>
                <div className="asset-thumb">
                  <img src={asset.src} alt={`${asset.name} preview`} />
                  <span className="asset-ratio mono">
                    {formatRatio(asset.width, asset.height)}
                  </span>
                </div>
                <div className="asset-body">
                  <div className="asset-title">
                    <h3 title={asset.name}>{asset.name}</h3>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onRemove(asset.id)}
                      aria-label={`Remove ${asset.name}`}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                  <p className="asset-dims mono">
                    {asset.width} × {asset.height} px
                  </p>
                  <select
                    className="channel-select"
                    value={asset.channelId}
                    onChange={(event) => onChannel(asset.id, event.currentTarget.value)}
                    aria-label={`Placement for ${asset.name}`}
                  >
                    {CHANNELS.map((channel) => (
                      <option key={channel.id} value={channel.id}>
                        {channel.label}
                      </option>
                    ))}
                  </select>
                  <div className="asset-foot">
                    {analysis ? (
                      <span className={`score-chip ${status ?? 'pass'}`}>
                        {analysis.score ?? '—'}
                        <em>/100</em>
                      </span>
                    ) : (
                      <span className="score-chip idle">{pending ? 'Checking…' : 'Queued'}</span>
                    )}
                    {status && <StatusTag status={status} />}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
