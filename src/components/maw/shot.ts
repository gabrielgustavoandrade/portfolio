/**
 * The continuous shot: one camera move from the hero into the page, driven by
 * scroll. Pure (no DOM), so the path is unit-tested in shot.test.ts.
 *
 * Four poses sit at fixed document positions; between them every value follows
 * a monotone cubic, so the camera never stops, overshoots or jumps at a pose.
 */

/** Applied on top of the hero layout and the intro camera. */
export interface ShotPose {
  /** Scale of the hole (multiplies). */
  zoom: number;
  /** Camera angles added, degrees. More `el` opens the disk. */
  el: number;
  az: number;
  /** Hole centre moved, as a fraction of the viewport (right, down). */
  x: number;
  y: number;
  /** Star and Milky Way gain. */
  sky: number;
  /** Pushes the hero's Earth away from the hole and out of frame. */
  push: number;
  /** Exposure of the whole frame, 0 = black. */
  expo: number;
}

export interface ShotGeometry {
  /** Hero height, px. */
  hero: number;
  /** Top of the first section under the hero in the document, px. */
  work: number;
  /** Height of that section, px: the hole is gone before the next one. */
  room?: number;
}

export const REST: ShotPose = {
  zoom: 1,
  el: 0,
  az: 0,
  x: 0,
  y: 0,
  sky: 1,
  push: 1,
  expo: 1,
};

type Path = readonly [ShotPose, ShotPose, ShotPose, ShotPose];

const PHONE: Path = [
  REST,
  // Leaving: seen from above, over the Work title
  {
    zoom: 0.72,
    el: 24,
    az: 0,
    x: 0.02,
    y: -0.185,
    sky: 0.55,
    push: 3,
    expo: 1,
  },
  // Receding: upper right, behind the rows
  {
    zoom: 0.3,
    el: 38,
    az: 5,
    x: 0.34,
    y: -0.33,
    sky: 0.3,
    push: 12,
    expo: 0.42,
  },
  // Gone
  {
    zoom: 0.18,
    el: 46,
    az: 8,
    x: 0.44,
    y: -0.42,
    sky: 0.12,
    push: 21,
    expo: 0,
  },
];

const DESK: Path = [
  REST,
  {
    zoom: 1.05,
    el: 22,
    az: 0,
    x: 0.17,
    y: -0.1,
    sky: 0.55,
    push: 2.4,
    expo: 1,
  },
  {
    zoom: 0.5,
    el: 36,
    az: 5,
    x: 0.34,
    y: -0.28,
    sky: 0.3,
    push: 6.5,
    expo: 0.36,
  },
  { zoom: 0.3, el: 46, az: 8, x: 0.42, y: -0.42, sky: 0.12, push: 17, expo: 0 },
];

/** Scroll positions (px) of the four poses. */
export function shotKeys({ hero, work, room }: ShotGeometry): number[] {
  const end = Math.min(
    hero * 1.05,
    Math.max(hero * 0.6, (room ?? Infinity) - hero * 0.05),
  );
  return [0, work - hero * 0.5, work + end * 0.476, work + end];
}

/** Past this scroll position the scene is black and can sleep. */
export function shotEnd(g: ShotGeometry): number {
  return shotKeys(g)[3] ?? 0;
}

/** Monotone cubic (Fritsch-Carlson) through (xs, ys), clamped at both ends. */
export function monotone(xs: number[], ys: number[], x: number): number {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  const d: number[] = [];
  for (let i = 0; i < n - 1; i += 1)
    d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  const slope = (i: number) => {
    // flat at both ends: the hero eases out of rest, the black eases in
    if (i === 0 || i === n - 1) return 0;
    const a = d[i - 1];
    const b = d[i];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  let i = 0;
  while (x > xs[i + 1]) i += 1;
  const h = xs[i + 1] - xs[i];
  const t = (x - xs[i]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * ys[i] +
    (t3 - 2 * t2 + t) * h * slope(i) +
    (3 * t2 - 2 * t3) * ys[i + 1] +
    (t3 - t2) * h * slope(i + 1)
  );
}

/** Camera pose at scroll position `y`. */
export function shotAt(y: number, g: ShotGeometry, phone: boolean): ShotPose {
  const path = phone ? PHONE : DESK;
  const keys = shotKeys(g);
  // geometry not ready (or a page without Work): stay on the hero
  if (!(g.hero > 0) || !(keys[1] > 0)) return { ...REST };
  const at = (k: keyof ShotPose) =>
    monotone(
      keys,
      path.map((p) => p[k]),
      y,
    );
  return {
    zoom: at('zoom'),
    el: at('el'),
    az: at('az'),
    x: at('x'),
    y: at('y'),
    sky: at('sky'),
    push: at('push'),
    expo: at('expo'),
  };
}

/** Hero text opacity: gone before it would cross the bright ring. */
export function heroTextAlpha(y: number, hero: number): number {
  if (!(hero > 0)) return 1;
  const t = Math.min(1, Math.max(0, (y / hero - 0.12) / 0.36));
  return 1 - t * t * (3 - 2 * t);
}
