import { useCallback, useEffect, useRef, useState } from 'react';
import { BrandPanel } from './components/BrandPanel';
import { CreativeStage } from './components/CreativeStage';
import { ReportView } from './components/ReportView';
import { Icon } from './components/bits';
import { analyzeAsset, type AssetAnalysis } from './lib/analyze';
import {
  EMPTY_KIT,
  loadBrandKit,
  makeColour,
  mergeGuidelines,
  saveBrandKit,
  type BrandKit,
} from './lib/brandkit';
import { demoCreatives, demoKit } from './lib/demo';
import { parseGuidelines, parseGuidelinesText } from './lib/guidelines';
import { readCreative, type Asset } from './lib/image';
import { buildReport } from './lib/report';

const ADD_COLOURS = ['#1e3f33', '#c0673d', '#bfd0b4', '#f4efe6', '#1b2a4a', '#d4a017'];

export default function App() {
  const [kit, setKit] = useState<BrandKit>(loadBrandKit);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [defaultChannel, setDefaultChannel] = useState('social-square');
  const [analyses, setAnalyses] = useState<Record<string, AssetAnalysis>>({});
  const [pending, setPending] = useState(0);
  const [busy, setBusy] = useState(false);
  const [kitNotice, setKitNotice] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [reviewed, setReviewed] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const cache = useRef(new Map<string, AssetAnalysis>());

  const paletteKey = kit.palette.map((colour) => colour.hex).join(',');

  useEffect(() => {
    saveBrandKit(kit);
  }, [kit]);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), 5200);
    return () => window.clearTimeout(timer);
  }, [flash]);

  useEffect(() => {
    let cancelled = false;

    if (!kit.palette.length) {
      setAnalyses({});
      setPending(0);
      return;
    }

    const run = async () => {
      const result: Record<string, AssetAnalysis> = {};
      let loading = 0;

      for (const asset of assets) {
        const signature = [
          asset.id,
          asset.channelId,
          paletteKey,
          kit.allowNeutrals ? 'neutrals' : 'strict',
          kit.tolerance,
        ].join('|');
        let analysis = cache.current.get(signature);

        if (!analysis) {
          loading += 1;
          setPending(loading);
          try {
            analysis = await analyzeAsset({
              src: asset.src,
              width: asset.width,
              height: asset.height,
              channelId: asset.channelId,
              palette: kit.palette,
              allowNeutrals: kit.allowNeutrals,
              tolerance: kit.tolerance,
            });
            cache.current.set(signature, analysis);
          } catch {
            loading -= 1;
            continue;
          }
        }

        if (cancelled) return;
        if (!analysis) continue;
        result[asset.id] = analysis;
        setAnalyses({ ...result });
      }

      if (!cancelled) setPending(0);
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [assets, paletteKey, kit.allowNeutrals, kit.tolerance]);

  const patchKit = useCallback((patch: Partial<BrandKit>) => {
    setKit((previous) => ({ ...previous, ...patch }));
  }, []);

  const handleGuidelines = async (file: File) => {
    setBusy(true);
    setKitNotice(null);
    try {
      const result = await parseGuidelines(file);
      setKit((previous) => {
        const merged = mergeGuidelines(previous, result);
        const named = file.name
          .replace(/\.[a-z0-9]+$/i, '')
          .replace(/[-_]+/g, ' ')
          .trim()
          .slice(0, 40);
        return {
          ...merged,
          name:
            previous.name === EMPTY_KIT.name && named
              ? named.charAt(0).toUpperCase() + named.slice(1)
              : previous.name,
        };
      });
      setKitNotice(result.message);
      setReviewed([]);
    } catch (error) {
      setKitNotice(
        error instanceof Error ? error.message : 'That file could not be read as brand guidelines.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleText = (text: string) => {
    const result = parseGuidelinesText(text);
    setKit((previous) => mergeGuidelines(previous, result));
    setKitNotice(result.message);
    setReviewed([]);
  };

  const addColour = () => {
    setKit((previous) => {
      if (previous.palette.length >= 8) return previous;
      const next =
        ADD_COLOURS.find((hex) => !previous.palette.some((colour) => colour.hex === hex)) ?? '#8a8a7c';
      return { ...previous, palette: [...previous.palette, makeColour(next)] };
    });
  };

  const changeColour = (index: number, hex: string) => {
    setKit((previous) => ({
      ...previous,
      palette: previous.palette.map((colour, position) =>
        position === index ? makeColour(hex) : colour,
      ),
    }));
  };

  const removeColour = (index: number) => {
    setKit((previous) => ({
      ...previous,
      palette: previous.palette.filter((_, position) => position !== index),
    }));
  };

  const handleFiles = async (files: File[]) => {
    const images = files.filter((file) => file.type.startsWith('image/'));
    if (!images.length) {
      setFlash('Creatives need to be images — PNG, JPG, WebP or SVG.');
      return;
    }

    const room = Math.max(0, 20 - assets.length);
    if (!room) {
      setFlash('You can check up to 20 creatives at a time. Remove one first.');
      return;
    }

    setBusy(true);
    const next: Asset[] = [];
    for (const file of images.slice(0, room)) {
      try {
        next.push(await readCreative(file, defaultChannel));
      } catch {
        setFlash(`Could not read ${file.name}. Try exporting it as PNG or JPG.`);
      }
    }
    if (next.length) setAssets((previous) => [...previous, ...next]);
    setBusy(false);
  };

  const changeChannel = (id: string, channel: string) => {
    setAssets((previous) =>
      previous.map((asset) => (asset.id === id ? { ...asset, channelId: channel } : asset)),
    );
  };

  const removeAsset = (id: string) => {
    setAssets((previous) => previous.filter((asset) => asset.id !== id));
  };

  const loadDemo = () => {
    const creatives = demoCreatives();
    setKit(demoKit());
    setAssets(
      creatives.map((creative) => ({
        id:
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `demo-${Math.random().toString(16).slice(2)}`,
        name: creative.name,
        src: creative.src,
        width: creative.width,
        height: creative.height,
        channelId: creative.channelId,
        bytes: 0,
      })),
    );
    setReviewed([]);
    setKitNotice('Demo brand loaded: Aster & Vine with three sample creatives.');
  };

  const reset = () => {
    if (!window.confirm('Clear the brand kit and every creative in this session?')) return;
    setKit(EMPTY_KIT);
    setAssets([]);
    setAnalyses({});
    setReviewed([]);
    setKitNotice(null);
    cache.current.clear();
  };

  const toggleRule = (index: number) => {
    setReviewed((previous) =>
      previous.includes(index) ? previous.filter((value) => value !== index) : [...previous, index],
    );
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildReport(kit, assets, analyses));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setFlash('Clipboard access is blocked here — use Print / PDF instead.');
    }
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brandmark">
          <span className="mark">
            <Icon name="check" size={17} strokeWidth={2.6} />
          </span>
          <span className="wordmark">TrueMark</span>
          <span className="tagline">Brand checks for ad creatives</span>
        </div>
        <div className="top-actions">
          <span className="privacy mono">
            <span className="dot" />
            Runs locally
          </span>
          <button type="button" className="btn ghost small" onClick={reset}>
            <Icon name="refresh" size={13} />
            Reset
          </button>
        </div>
      </header>

      <main className="shell">
        <BrandPanel
          kit={kit}
          busy={busy}
          notice={kitNotice}
          onPatch={patchKit}
          onGuidelines={handleGuidelines}
          onText={handleText}
          onColourChange={changeColour}
          onColourRemove={removeColour}
          onAddColour={addColour}
          onDemo={loadDemo}
        />

        <div className="stage">
          <CreativeStage
            assets={assets}
            analyses={analyses}
            pending={pending}
            busy={busy}
            paletteReady={kit.palette.length > 0}
            defaultChannel={defaultChannel}
            onFiles={handleFiles}
            onDefaultChannel={setDefaultChannel}
            onChannel={changeChannel}
            onRemove={removeAsset}
            onDemo={loadDemo}
          />

          {assets.length > 0 && !kit.palette.length && (
            <div className="panel inline-warn">
              <Icon name="alert" size={16} />
              <p>
                Add at least one brand colour on the left — or load the demo brand — to run the checks
                on these files.
              </p>
            </div>
          )}

          <ReportView
            kit={kit}
            assets={assets}
            analyses={analyses}
            reviewed={reviewed}
            onToggleRule={toggleRule}
            onCopy={copyReport}
            copied={copied}
          />

          <footer className="stage-foot">
            <p>
              TrueMark measures colour, contrast and placement — not meaning. Legal copy, claims and
              logo clear space still need a human sign-off.
            </p>
            <p className="micro-note">TrueMark · brand reviews without the spreadsheet</p>
          </footer>
        </div>
      </main>

      {flash && (
        <div className="toast" role="status">
          {flash}
        </div>
      )}
    </div>
  );
}
