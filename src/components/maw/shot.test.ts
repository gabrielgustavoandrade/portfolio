import { describe, expect, it } from 'vitest';
import {
  heroTextAlpha,
  monotone,
  REST,
  type ShotPose,
  shotAt,
  shotEnd,
  shotKeys,
} from './shot';

const GEO = { hero: 844, work: 1317 };
const KEYS = Object.keys(REST) as (keyof ShotPose)[];

/** Largest step per 4 px of scroll. The Earth (`push`) is out of frame when it moves fast. */
const LIMIT: Record<keyof ShotPose, number> = {
  zoom: 0.01,
  el: 0.3,
  az: 0.1,
  x: 0.01,
  y: 0.01,
  sky: 0.01,
  push: 0.25,
  expo: 0.01,
};

describe('shot path', () => {
  it('leaves the hero untouched at the top, and above it', () => {
    for (const phone of [true, false]) {
      expect(shotAt(0, GEO, phone)).toEqual(REST);
      expect(shotAt(-120, GEO, phone)).toEqual(REST);
    }
  });

  it('stays on the hero until the page has been measured', () => {
    expect(shotAt(500, { hero: 0, work: 0 }, true)).toEqual(REST);
    expect(shotAt(500, { hero: 844, work: 0 }, true)).toEqual(REST);
  });

  it('shows the hole at full light when the Work title lands', () => {
    // #work has a 50svh scroll margin (maw.css): the cue stops here
    const landing = shotAt(GEO.work - GEO.hero * 0.5, GEO, true);
    expect(landing.expo).toBeCloseTo(1);
    expect(landing.el).toBeGreaterThan(20);
    expect(landing.y).toBeLessThan(0);
  });

  it('is black at the end, so the scene can sleep', () => {
    const end = shotEnd(GEO);
    expect(shotAt(end, GEO, true).expo).toBe(0);
    expect(shotAt(end + 5000, GEO, false).expo).toBe(0);
  });

  it('is gone before the next section when the first one is short', () => {
    for (const room of [500, 640, 900, 2000]) {
      const g = { ...GEO, room };
      const end = shotEnd(g);
      expect(end).toBeLessThanOrEqual(
        GEO.work + Math.max(room, GEO.hero * 0.6),
      );
      expect(end).toBeLessThanOrEqual(GEO.work + GEO.hero * 1.05);
      expect(shotAt(end, g, true).expo).toBe(0);
      const keys = shotKeys(g);
      expect([...keys].sort((a, b) => a - b)).toEqual(keys);
    }
  });

  it('puts its poses in page order', () => {
    const keys = shotKeys(GEO);
    expect([...keys].sort((a, b) => a - b)).toEqual(keys);
  });

  it('only pulls away and never brightens again', () => {
    for (const phone of [true, false]) {
      let prev = shotAt(shotKeys(GEO)[1], GEO, phone);
      for (let y = shotKeys(GEO)[1]; y <= shotEnd(GEO); y += 10) {
        const pose = shotAt(y, GEO, phone);
        expect(pose.zoom).toBeLessThanOrEqual(prev.zoom + 1e-9);
        expect(pose.expo).toBeLessThanOrEqual(prev.expo + 1e-9);
        expect(pose.el).toBeGreaterThanOrEqual(prev.el - 1e-9);
        prev = pose;
      }
    }
  });

  it('has no jumps: 4 px of scroll never moves a value much', () => {
    for (const phone of [true, false]) {
      for (let y = 0; y < shotEnd(GEO); y += 4) {
        const a = shotAt(y, GEO, phone);
        const b = shotAt(y + 4, GEO, phone);
        for (const k of KEYS) {
          expect(Math.abs(b[k] - a[k])).toBeLessThan(LIMIT[k]);
        }
      }
    }
  });
});

describe('monotone', () => {
  it('goes through its points and clamps outside them', () => {
    const xs = [0, 1, 3];
    const ys = [2, 5, 4];
    xs.forEach((x, i) => {
      expect(monotone(xs, ys, x)).toBeCloseTo(ys[i]);
    });
    expect(monotone(xs, ys, -1)).toBe(2);
    expect(monotone(xs, ys, 9)).toBe(4);
  });
});

describe('heroTextAlpha', () => {
  it('fades the name before it crosses the ring', () => {
    expect(heroTextAlpha(0, 844)).toBe(1);
    expect(heroTextAlpha(844 * 0.3, 844)).toBeCloseTo(0.5);
    expect(heroTextAlpha(844 * 0.5, 844)).toBe(0);
    expect(heroTextAlpha(100, 0)).toBe(1);
  });
});
