import { IMAGES } from './images';

export type Line = { d: string; color: string; sx: number; sy: number };
export type Route = {
  id: string; name: string; grade: string; color: string; stars: number; status: string | null;
  description: string | null; image: (typeof IMAGES)[number]; lines: Line[]; n: number;
};
export type Block = { id: string; title: string; data: Route[] };

// Deterministic generator, so every run and every list sees the same rows.
let seed = 42;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

const GRADES = ['4', '5', '5+', '6A', '6A+', '6B', '6B+', '6C', '7A', '7A+', '7B', '7C', '8A'];
const COLORS = ['#22c55e', '#22c55e', '#22c55e', '#eab308', '#eab308', '#eab308', '#eab308', '#ef4444', '#ef4444', '#ef4444', '#a855f7', '#a855f7', '#a855f7'];
const WORDS = ['Granit', 'Kante', 'Dach', 'Riss', 'Platte', 'Wolke', 'Sturm', 'Feuer', 'Mond', 'Traverse', 'Direkt', 'Links', 'Rechts', 'Sit', 'Low', 'Arete'];
const TEXT = 'Start sitting at the obvious rail, move right to the sloper and top out over the bulge. ';

function line(color: string): Line {
  const pts = Array.from({ length: 5 }, (_, i) => [0.15 + rnd() * 0.7, 0.9 - i * 0.2 + rnd() * 0.05]);
  // Smooth-ish cubic through the points, like the PWA's Catmull-Rom output.
  let d = `M ${pts[0][0].toFixed(3)},${pts[0][1].toFixed(3)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    d += ` C ${x0.toFixed(3)},${((y0 + y1) / 2).toFixed(3)} ${x1.toFixed(3)},${((y0 + y1) / 2).toFixed(3)} ${x1.toFixed(3)},${y1.toFixed(3)}`;
  }
  return { d, color, sx: pts[0][0], sy: pts[0][1] };
}

export const BLOCKS: Block[] = (() => {
  const blocks: Block[] = [];
  let n = 0;
  for (let b = 0; n < 2000; b++) {
    const count = Math.min(2000 - n, 4 + Math.floor(rnd() * 22));
    const data: Route[] = [];
    for (let r = 0; r < count; r++, n++) {
      const g = Math.floor(rnd() * GRADES.length);
      const kind = rnd();
      data.push({
        id: `r${n}`, n: r + 1,
        name: `${pick(WORDS)} ${pick(WORDS)}`, grade: GRADES[g], color: COLORS[g],
        stars: Math.floor(rnd() * 4), status: rnd() < 0.2 ? pick(['Sent', 'Flash', 'Attempt']) : null,
        description: kind < 0.4 ? null : kind < 0.8 ? TEXT : TEXT + TEXT,
        image: IMAGES[b % IMAGES.length],
        // The highlighted line plus the block's other lines, dimmed, as RouteRow shows them.
        lines: [line(COLORS[g]), line('#ffffff'), line('#ffffff')],
      });
    }
    blocks.push({ id: `b${b}`, title: `Block ${b + 1}`, data });
  }
  return blocks;
})();

export type FlatItem = { type: 'header'; block: Block } | { type: 'route'; route: Route };
export const FLAT: FlatItem[] = BLOCKS.flatMap((block) => [
  { type: 'header' as const, block },
  ...block.data.map((route) => ({ type: 'route' as const, route })),
]);
export const STICKY = FLAT.flatMap((item, i) => (item.type === 'header' ? [i] : []));
