import { useState, type ChangeEvent } from 'react';
import type { BrandKit } from '../lib/brandkit';
import { Icon } from './bits';

type Props = {
  kit: BrandKit;
  busy: boolean;
  notice: string | null;
  onPatch: (patch: Partial<BrandKit>) => void;
  onGuidelines: (file: File) => void;
  onText: (text: string) => void;
  onColourChange: (index: number, hex: string) => void;
  onColourRemove: (index: number) => void;
  onAddColour: () => void;
  onDemo: () => void;
};

const TOLERANCES: Array<[string, number]> = [
  ['Loose', 16],
  ['Standard', 10],
  ['Strict', 6],
];

export function BrandPanel({
  kit,
  busy,
  notice,
  onPatch,
  onGuidelines,
  onText,
  onColourChange,
  onColourRemove,
  onAddColour,
  onDemo,
}: Props) {
  const [showPaste, setShowPaste] = useState(false);
  const [text, setText] = useState('');

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (file) onGuidelines(file);
    event.currentTarget.value = '';
  };

  return (
    <aside className="rail">
      <section className="panel kit-panel">
        <header className="panel-head">
          <p className="eyebrow">01 · Brand reference</p>
          <input
            className="kit-name"
            value={kit.name}
            onChange={(event) => onPatch({ name: event.target.value })}
            aria-label="Brand name"
            spellCheck={false}
          />
          <p className="panel-sub">
            The guidelines every creative is measured against. Colours, type notes and rules are read
            automatically where possible.
          </p>
        </header>

        <label className={`mini-drop ${busy ? 'is-busy' : ''}`}>
          <input
            type="file"
            accept=".pdf,.txt,.md,image/png,image/jpeg,image/webp"
            onChange={handleFile}
            hidden
          />
          <span className="mini-drop-icon">
            <Icon name="upload" size={16} />
          </span>
          <span className="mini-drop-copy">
            <strong>{busy ? 'Reading guidelines…' : 'Upload guidelines'}</strong>
            <em>PDF, brand sheet, TXT or MD</em>
          </span>
        </label>

        <button type="button" className="link-btn" onClick={() => setShowPaste((value) => !value)}>
          {showPaste ? 'Hide text entry' : 'or paste guidelines text'}
        </button>

        {showPaste && (
          <div className="paste">
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={4}
              placeholder="Paste your colour values, type rules and usage guidance…"
            />
            <button
              type="button"
              className="btn ghost small"
              onClick={() => {
                if (!text.trim()) return;
                onText(text);
                setText('');
                setShowPaste(false);
              }}
            >
              Read text
            </button>
          </div>
        )}

        {notice && <p className="notice">{notice}</p>}

        {kit.reference && (
          <figure className="reference">
            <img src={kit.reference} alt="Uploaded brand sheet" />
            <figcaption>Brand sheet reference</figcaption>
          </figure>
        )}

        <div className="section-head">
          <h3>
            Palette <span className="count">{kit.palette.length}</span>
          </h3>
          <button
            type="button"
            className="icon-btn text"
            onClick={onAddColour}
            disabled={kit.palette.length >= 8}
          >
            <Icon name="plus" size={13} />
            Add
          </button>
        </div>

        {kit.palette.length === 0 ? (
          <p className="empty-note">
            No colours yet. Upload guidelines, paste a palette or add one by hand to start checking.
          </p>
        ) : (
          <ul className="palette-list">
            {kit.palette.map((colour, index) => (
              <li className="palette-row" key={`${colour.hex}-${index}`}>
                <label
                  className="swatch-input"
                  style={{ background: colour.hex }}
                  title={`Edit ${colour.label}`}
                >
                  <input
                    type="color"
                    value={colour.hex}
                    onChange={(event) => onColourChange(index, event.currentTarget.value)}
                    aria-label={`Change ${colour.label}`}
                  />
                </label>
                <div className="palette-meta">
                  <span className="hex">{colour.hex.toUpperCase()}</span>
                  <span className="palette-label">{colour.label}</span>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => onColourRemove(index)}
                  aria-label={`Remove ${colour.label}`}
                >
                  <Icon name="trash" size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {kit.palette.length > 0 && (
          <p className="micro-note">
            The first four are treated as required colours; at least 75% should appear in an approved
            creative.
          </p>
        )}

        <div className="control">
          <div className="control-head">
            <span>Colour tolerance</span>
            <span className="mono">ΔE {kit.tolerance}</span>
          </div>
          <div className="segmented" role="group" aria-label="Colour tolerance">
            {TOLERANCES.map(([label, value]) => (
              <button
                key={label}
                type="button"
                className={kit.tolerance === value ? 'is-active' : ''}
                onClick={() => onPatch({ tolerance: value })}
                aria-pressed={kit.tolerance === value}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <label className="switch-row">
          <input
            type="checkbox"
            checked={kit.allowNeutrals}
            onChange={(event) => onPatch({ allowNeutrals: event.currentTarget.checked })}
          />
          <span className="switch" aria-hidden="true" />
          <span>Treat black, white and grey as on-brand</span>
        </label>

        {kit.fonts.length > 0 && (
          <div className="kit-notes">
            <h3>Typography</h3>
            <ul>
              {kit.fonts.map((font) => (
                <li key={font}>{font}</li>
              ))}
            </ul>
          </div>
        )}

        {kit.rules.length > 0 && (
          <div className="kit-notes">
            <h3>
              Guideline rules <span className="count">{kit.rules.length}</span>
            </h3>
            <ul>
              {kit.rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        )}

        <button type="button" className="btn ghost wide" onClick={onDemo}>
          <Icon name="sparkle" size={14} />
          Load the demo brand
        </button>
      </section>

      <section className="rail-foot">
        <p className="eyebrow">What gets checked</p>
        <ul>
          <li>Palette coverage and required colours</li>
          <li>Placement size and aspect ratio</li>
          <li>Stray colours outside the system</li>
          <li>Consistency across a carousel set</li>
          <li>Guideline rules you sign off by hand</li>
        </ul>
        <p className="micro-note">Everything runs in your browser. No files are uploaded anywhere.</p>
      </section>
    </aside>
  );
}
