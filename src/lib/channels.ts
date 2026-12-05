export type ChannelSpec = {
  id: string;
  label: string;
  short: string;
  width: number;
  height: number;
  minLong: number;
  note: string;
};

export const CHANNELS: ChannelSpec[] = [
  {
    id: 'social-square',
    label: 'Social post · 1:1',
    short: 'Social 1:1',
    width: 1080,
    height: 1080,
    minLong: 1080,
    note: 'Feed post for Instagram or LinkedIn.',
  },
  {
    id: 'carousel',
    label: 'Carousel slide · 4:5',
    short: 'Carousel 4:5',
    width: 1080,
    height: 1350,
    minLong: 1080,
    note: 'Vertical carousel slide — keep the logo in the same place across the set.',
  },
  {
    id: 'story',
    label: 'Story / reel · 9:16',
    short: 'Story 9:16',
    width: 1080,
    height: 1920,
    minLong: 1080,
    note: 'Full-screen vertical placement.',
  },
  {
    id: 'display',
    label: 'Display banner · 1200×628',
    short: 'Display',
    width: 1200,
    height: 628,
    minLong: 1200,
    note: 'Programmatic and retargeting banner.',
  },
  {
    id: 'email',
    label: 'Email header · 600×300',
    short: 'Email',
    width: 600,
    height: 300,
    minLong: 600,
    note: 'Header artwork for newsletters.',
  },
  {
    id: 'print',
    label: 'Print ad · A4 300 dpi',
    short: 'Print A4',
    width: 2480,
    height: 3508,
    minLong: 2000,
    note: 'A4 portrait at 300 dpi. Supply as RGB; the printer handles CMYK conversion.',
  },
  {
    id: 'other',
    label: 'Other / uncategorised',
    short: 'Other',
    width: 0,
    height: 0,
    minLong: 0,
    note: 'No placement spec — visual checks only.',
  },
];

export function getChannel(id: string): ChannelSpec {
  return CHANNELS.find((channel) => channel.id === id) ?? CHANNELS[0];
}

export function channelLabel(id: string): string {
  return getChannel(id).label;
}

export function formatRatio(width: number, height: number): string {
  if (!width || !height) return '—';
  const ratio = width / height;
  const known: Array<[number, string]> = [
    [1, '1:1'],
    [4 / 5, '4:5'],
    [9 / 16, '9:16'],
    [16 / 9, '16:9'],
    [1.91, '1.91:1'],
    [2, '2:1'],
    [3 / 2, '3:2'],
    [2 / 3, '2:3'],
    [210 / 297, 'A4'],
  ];
  for (const [value, label] of known) {
    if (Math.abs(ratio - value) / value < 0.02) return label;
  }
  return `${ratio.toFixed(2)}:1`;
}
