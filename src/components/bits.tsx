import type { Status } from '../lib/analyze';

const PATHS: Record<string, string> = {
  check: 'M20 6 9 17l-5-5',
  alert: 'M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z',
  x: 'M18 6 6 18M6 6l12 12',
  dot: 'M12 12h.01',
  upload: 'M12 16V4m0 0L7 9m5-5 5 5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2',
  trash: 'M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14',
  copy: 'M8 8V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2M6 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z',
  print: 'M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M6 14h12v7H6z',
  sparkle: 'M12 3v4m0 10v4M5 12H1m22 0h-4M6.3 6.3 3.5 3.5m17 17-2.8-2.8m0-11.4 2.8-2.8m-17 17 2.8-2.8',
  image: 'M3 5h18v14H3zM3 15l5-5 4 4 3-3 5 5',
  plus: 'M12 5v14M5 12h14',
  refresh: 'M3 12a9 9 0 0 1 15.5-6.2M21 12a9 9 0 0 1-15.5 6.2M21 4v5h-5M3 20v-5h5',
  compass: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm4-14-2.4 5.6L8 16l2.4-5.6L16 8Z',
};

export function Icon({
  name,
  size = 16,
  strokeWidth = 1.7,
}: {
  name: string;
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name] ?? PATHS.dot} />
    </svg>
  );
}

export const STATUS_LABEL: Record<Status, string> = {
  pass: 'Pass',
  warn: 'Review',
  fail: 'Fail',
  note: 'Note',
};

const STATUS_ICON: Record<Status, string> = {
  pass: 'check',
  warn: 'alert',
  fail: 'x',
  note: 'dot',
};

export function StatusTag({ status }: { status: Status }) {
  return (
    <span className={`status-tag ${status}`}>
      <Icon name={STATUS_ICON[status]} size={12} strokeWidth={2.4} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function worstStatus(statuses: Status[]): Status {
  if (statuses.includes('fail')) return 'fail';
  if (statuses.includes('warn')) return 'warn';
  return 'pass';
}

export function ScoreRing({ score, size = 104 }: { score: number | null; size?: number }) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const value = score == null ? 0 : Math.max(0, Math.min(100, score));
  const colour =
    score == null ? '#a6a294' : score >= 80 ? '#2e7d53' : score >= 60 ? '#a8730a' : '#bf3a29';

  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e8e5d7" strokeWidth="8" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={colour}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <text
          x="50%"
          y="50%"
          dy="0.34em"
          textAnchor="middle"
          fill={colour}
          style={{
            font: `600 ${Math.round(size * 0.3)}px "Inter", system-ui, sans-serif`,
            letterSpacing: '-0.03em',
          }}
        >
          {score ?? '—'}
        </text>
      </svg>
    </div>
  );
}
