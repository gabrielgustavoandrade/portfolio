/**
 * Pixel budget and pacing for the hero scene. Pure, tested in quality.test.ts.
 *
 * Two costs scale with the window: the output canvas (bloom, film curve) and
 * the scene buffer behind it (lens, disk, stars). Both are capped in absolute
 * pixels, so a large external display never asks for more than a laptop does.
 */

/** Output canvas, px. A 14" laptop at 2x sits just above it. */
export const OUTPUT_CAP = 5e6;
/** Scene buffer, px. */
export const SCENE_CAP = 3.4e6;

export interface Budget {
  /** Output density actually used. */
  dpr: number;
  /** Scene buffer relative to the output. */
  start: number;
  /** Lowest scene scale the adaptive step may reach. */
  floor: number;
}

export function pixelBudget(w: number, h: number, deviceDpr: number): Budget {
  const area = Math.max(1, w * h);
  const dpr = Math.min(
    2,
    deviceDpr || 1,
    Math.max(1, Math.sqrt(OUTPUT_CAP / area)),
  );
  const out = area * dpr * dpr;
  const start = Math.min(1, Math.sqrt(SCENE_CAP / out));
  return { dpr, start, floor: Math.min(0.8, start * 0.75) };
}

/**
 * The display's frame time, from the fastest frames seen so far. 60 Hz until
 * proven faster: a phone in Low Power Mode or a slow GPU never looks like a
 * slower display here.
 */
export function refreshOf(frames: number[], known: number): number {
  if (frames.length < 8) return known;
  const sorted = [...frames].sort((a, b) => a - b);
  return Math.max(6.5, Math.min(known, sorted[3]));
}

/** Mean frame time that calls for fewer pixels (21 ms at 60 Hz). */
export const tooSlow = (mean: number, refresh: number) => mean > refresh * 1.26;
/** Mean frame time with room to spare (18 ms at 60 Hz). */
export const hasRoom = (mean: number, refresh: number) => mean < refresh * 1.08;
