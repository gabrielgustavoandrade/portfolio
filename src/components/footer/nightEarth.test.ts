// @ts-expect-error The app has no Node types; Vitest runs in Node.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DESKTOP,
  limbPoint,
  MADRID,
  PHONE,
  pivot,
  project,
  stillBox,
} from './nightEarth';

const num = (s: string) => Number.parseFloat(s);

/** Size from a WebP header (extended VP8X, which alpha images use). */
function webpSize(src: string) {
  const file = `public${src}`;
  expect(existsSync(file)).toBe(true);
  const b = readFileSync(file);
  expect(b.toString('ascii', 12, 16)).toBe('VP8X');
  return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
}

describe('nightEarth projection', () => {
  it('keeps Madrid inside the frame with room for the label', () => {
    const d = project(MADRID.lat, MADRID.lon, DESKTOP.view);
    expect(d.visible).toBe(true);
    expect(d.x).toBeLessThan(900);
    const p = project(MADRID.lat, MADRID.lon, PHONE.view);
    expect(p.visible).toBe(true);
    expect(p.x).toBeGreaterThan(120);
    expect(p.x).toBeLessThan(320);
    expect(p.y).toBeLessThan(PHONE.view.h);
  });

  it('hides points on the far side of the globe', () => {
    expect(project(-40, 178, DESKTOP.view).visible).toBe(false);
    expect(project(40, 176, PHONE.view).visible).toBe(false);
  });

  it('gives the pivot as percentages of the frame', () => {
    const p = pivot(PHONE.view);
    expect(p.cx).toBe('50%');
    expect(num(p.cy)).toBeGreaterThan(100);
    expect(num(p.sweep)).toBeGreaterThan(17);
    expect(num(pivot(DESKTOP.view).sweep)).toBeGreaterThan(num(p.sweep));
  });

  it('puts the limb straight above the globe centre at angle 0', () => {
    const lp = limbPoint(DESKTOP.view, 0);
    expect(lp.x).toBe(DESKTOP.view.cx);
    expect(lp.y).toBe(DESKTOP.view.cy - DESKTOP.view.r);
  });
});

describe('nightEarth stills', () => {
  it('match the size of the files, so the pin stays on Madrid', () => {
    for (const { still } of [DESKTOP, PHONE]) {
      expect(webpSize(still.src)).toEqual({
        width: still.width,
        height: still.height,
      });
    }
  });

  it('cover the frame on both sides, above and below', () => {
    for (const framing of [DESKTOP, PHONE]) {
      const { view, still } = framing;
      const box = stillBox(framing);
      expect(num(box.left)).toBeLessThan(0);
      expect(num(box.top)).toBeLessThan(0);
      expect(num(box.left) + num(box.width)).toBeGreaterThan(100);
      expect(
        still.height / still.scale + (num(box.top) / 100) * view.h,
      ).toBeGreaterThan(view.h);
    }
  });
});
