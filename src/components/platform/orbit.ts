/**
 * Agent Platform's loop as an orbit. Pure geometry, tested in orbit.test.ts.
 *
 * Wide screens: five stages on one ellipse around the planet, in the plane of
 * its ring (same tilt as scripts/planet/render.py), so the back half passes
 * behind it. Narrow screens: the orbit runs down beside a plain list.
 */

/** Frame of the wide layout, in its own units. */
export const FRAME = { w: 1240, h: 570 } as const;
export const CENTER = { x: 620, y: 278 } as const;
const A = 432;
/** Tilt of the ring plane, and roll of the whole system (deg, clockwise). */
const TILT = 16;
export const ROLL = 11;
/** Planet radius in frame units; its image is 1900x1010 for a 370px radius. */
export const RADIUS = 157;
const IMAGE = { w: 1900, h: 1010, r: 370 } as const;

const D = Math.PI / 180;
const FLAT = Math.sin(TILT * D);
const r1 = (n: number) => Math.round(n * 10) / 10;
const pct = (n: number) => `${(Math.round(n * 1000) / 1000).toString()}%`;

/** Where each stage sits: degrees on the orbit, 0 right, 90 front. */
export const STAGE_AT = [180, 118, 62, 8, -72] as const;
/** The runner is behind the planet between these two angles (see
    loop-upright in Platform.css, which hides it for that part of the lap). */
export const HIDDEN = [-76, -104] as const;

/** Point on the orbit at `deg`, frame units, y down. */
export function orbitPoint(deg: number) {
  const x = A * Math.cos(deg * D);
  const y = A * FLAT * Math.sin(deg * D);
  const c = Math.cos(ROLL * D);
  const s = Math.sin(ROLL * D);
  return { x: r1(CENTER.x + x * c - y * s), y: r1(CENTER.y + x * s + y * c) };
}

/** Arc of the orbit as a path, from one angle to another. */
export function orbitArc(from: number, to: number): string {
  const steps = Math.max(8, Math.round(Math.abs(to - from) / 4));
  let d = '';
  for (let i = 0; i <= steps; i += 1) {
    const p = orbitPoint(from + ((to - from) * i) / steps);
    d += `${i ? 'L' : 'M'}${p.x} ${p.y}`;
  }
  return d;
}

/** Share of one lap (0..1) at which the runner reaches stage `i`. */
export function lapAt(i: number): number {
  return Math.round(((180 - STAGE_AT[i]) / 360) * 1000) / 1000;
}

/** Stage `i` as CSS percentages of the frame. */
export function stagePosition(i: number) {
  const p = orbitPoint(STAGE_AT[i]);
  return { left: pct((p.x / FRAME.w) * 100), top: pct((p.y / FRAME.h) * 100) };
}

/** The planet image as CSS percentages of the frame. */
export function planetBox() {
  const w = (IMAGE.w / IMAGE.r) * RADIUS;
  return {
    left: pct((CENTER.x / FRAME.w) * 100),
    top: pct((CENTER.y / FRAME.h) * 100),
    width: pct((w / FRAME.w) * 100),
  };
}

/** Runner geometry: orbit radius (share of the frame width) and flatness. */
export const RUNNER = {
  radius: Math.round((A / FRAME.w) * 1e4) / 100,
  flat: Math.round(FLAT * 1e4) / 1e4,
};

/** Narrow layout: x (px) of the orbit beside the list at `t` (0..1) of it. */
export function sideX(t: number): number {
  return r1(10 + 40 * Math.sin(Math.PI * t));
}

/** The same curve as a path in a 60 x 100 box (its ends fade in CSS). */
export function sidePath(): string {
  let d = '';
  for (let i = 0; i <= 100; i += 5) {
    d += `${d ? 'L' : 'M'}${sideX(i / 100)} ${i}`;
  }
  return d;
}
