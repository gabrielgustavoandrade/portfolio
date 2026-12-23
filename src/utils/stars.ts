/**
 * Deterministic star tiles as SVG data URIs. Pure functions, no window
 * access, so they run identically during SSR prerender and in the browser.
 */

export type StarTile = {
  size: number;
  count: number;
  minR: number;
  maxR: number;
  seed: number;
  /** Share of stars tinted warm (0..1). */
  tint: number;
};

export function mulberry(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deep space is bone and amber only: blue is reserved for Earth.
const TINTS = ['#fff1d6', '#ffd9a0', '#ffb04a'];

/** SVG data-URI star tile for `background-image`. Deterministic per seed. */
export function starTile({
  size,
  count,
  minR,
  maxR,
  seed,
  tint,
}: StarTile): string {
  const rnd = mulberry(seed);
  let body = '';
  for (let i = 0; i < count; i++) {
    const x = (rnd() * size).toFixed(1);
    const y = (rnd() * size).toFixed(1);
    const bright = rnd() ** 2;
    const r = (minR + bright * (maxR - minR)).toFixed(2);
    const o = (0.35 + bright * 0.65).toFixed(2);
    const fill =
      rnd() < tint ? TINTS[Math.floor(rnd() * TINTS.length)] : '#f3ebd8';
    body += `<circle cx='${x}' cy='${y}' r='${r}' fill='${fill}' fill-opacity='${o}'/>`;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'>${body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const STAR_LAYERS = {
  far: {
    image: starTile({
      size: 640,
      count: 120,
      minR: 0.35,
      maxR: 0.7,
      seed: 11,
      tint: 0.12,
    }),
    size: 640,
  },
  mid: {
    image: starTile({
      size: 900,
      count: 55,
      minR: 0.5,
      maxR: 1.1,
      seed: 29,
      tint: 0.2,
    }),
    size: 900,
  },
  near: {
    image: starTile({
      size: 1300,
      count: 22,
      minR: 0.8,
      maxR: 1.7,
      seed: 47,
      tint: 0.3,
    }),
    size: 1300,
  },
} as const;
