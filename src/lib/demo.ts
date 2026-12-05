import type { BrandKit } from './brandkit';

export type DemoCreative = {
  name: string;
  src: string;
  width: number;
  height: number;
  channelId: string;
};

const DEEP = '#1e3f33';
const SAGE = '#bfd0b4';
const CREAM = '#f4efe6';
const CLAY = '#c0673d';

function make(width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  ctx.textBaseline = 'alphabetic';
  paint(ctx);
  return canvas.toDataURL('image/jpeg', 0.92);
}

export function demoKit(): BrandKit {
  return {
    name: 'Aster & Vine',
    palette: [
      { hex: DEEP, label: 'Deep forest' },
      { hex: SAGE, label: 'Soft sage' },
      { hex: CREAM, label: 'Ivory cream' },
      { hex: CLAY, label: 'Clay' },
    ],
    allowNeutrals: true,
    tolerance: 10,
    fonts: ['GT Sectra Display — headlines and pull quotes', 'Söhne Buch — body copy and labels'],
    rules: [
      'The wordmark always sits in the top-left with clear space equal to the height of the letter A.',
      'Never set body copy over the clay accent colour; use deep forest on cream instead.',
      'Headlines use GT Sectra Display. Body copy uses Söhne Buch, never below 14 px.',
      'Minimum wordmark width is 120 px on screen and 24 mm in print.',
      'Keep the cream background dominant — at least 40% of the canvas.',
    ],
    note: 'Aster & Vine is a fictional botanical skincare brand used for the TrueMark demo.',
  };
}

export function demoCreatives(): DemoCreative[] {
  const post = make(1080, 1080, (ctx) => {
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.fillStyle = SAGE;
    ctx.beginPath();
    ctx.arc(880, 820, 330, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = CLAY;
    ctx.fillRect(92, 150, 78, 8);

    ctx.fillStyle = DEEP;
    ctx.font = '600 26px Inter, Helvetica, Arial, sans-serif';
    ctx.fillText('ASTER & VINE', 92, 116);

    ctx.font = '132px "Instrument Serif", Georgia, serif';
    ctx.fillText('Rooted', 88, 520);
    ctx.fillText('in ritual', 88, 652);

    ctx.font = '400 28px Inter, Helvetica, Arial, sans-serif';
    ctx.fillText('Cold-pressed botanical oil · 30 ml', 92, 764);

    ctx.font = '500 24px Inter, Helvetica, Arial, sans-serif';
    ctx.fillText('asterandvine.com', 92, 1004);
  });

  const carousel = make(1080, 1350, (ctx) => {
    ctx.fillStyle = '#e8489b';
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(770, 900, 300, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = DEEP;
    ctx.font = '600 26px Inter, Helvetica, Arial, sans-serif';
    ctx.fillText('ASTER & VINE', 90, 120);

    ctx.fillStyle = '#fff8d6';
    ctx.font = '700 156px Inter, Helvetica, Arial, sans-serif';
    ctx.fillText('GLOW', 84, 620);
    ctx.fillText('UP', 84, 780);

    ctx.fillStyle = '#2b1330';
    ctx.font = '500 34px Inter, Helvetica, Arial, sans-serif';
    ctx.fillText('Spring sale · 20% off everything', 86, 920);
  });

  const banner = make(1200, 628, (ctx) => {
    ctx.fillStyle = DEEP;
    ctx.fillRect(0, 0, 1200, 628);

    ctx.fillStyle = SAGE;
    ctx.font = '600 22px Inter, Helvetica, Arial, sans-serif';
    ctx.fillText('ASTER & VINE', 80, 88);

    ctx.fillStyle = CREAM;
    ctx.font = '96px "Instrument Serif", Georgia, serif';
    ctx.fillText('First harvest', 76, 320);

    ctx.font = '400 30px Inter, Helvetica, Arial, sans-serif';
    ctx.fillText('Use code HARVEST20 at checkout', 80, 404);

    ctx.fillStyle = SAGE;
    ctx.fillRect(80, 452, 760, 6);

    ctx.fillStyle = CLAY;
    ctx.beginPath();
    ctx.arc(1074, 314, 168, 0, Math.PI * 2);
    ctx.fill();
  });

  return [
    { name: 'Spring ritual — feed post', src: post, width: 1080, height: 1080, channelId: 'social-square' },
    { name: 'Glow up sale — carousel slide', src: carousel, width: 1080, height: 1350, channelId: 'carousel' },
    { name: 'First harvest — display banner', src: banner, width: 1200, height: 628, channelId: 'display' },
  ];
}
