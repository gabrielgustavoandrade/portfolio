import { describe, expect, it } from 'vitest';
import {
  hasRoom,
  OUTPUT_CAP,
  pixelBudget,
  refreshOf,
  SCENE_CAP,
  tooSlow,
} from './quality';

describe('pixelBudget', () => {
  it('leaves a phone at full resolution', () => {
    expect(pixelBudget(402, 874, 3)).toMatchObject({ dpr: 2, start: 1 });
  });

  it('holds both caps on every desktop window, external displays included', () => {
    for (const [w, h] of [
      [1440, 900],
      [1512, 982],
      [1920, 1080],
      [2560, 1440],
    ]) {
      const b = pixelBudget(w, h, 2);
      const out = w * h * b.dpr * b.dpr;
      expect(out).toBeLessThanOrEqual(OUTPUT_CAP * 1.001);
      expect(out * b.start * b.start).toBeLessThanOrEqual(SCENE_CAP * 1.001);
      expect(b.floor).toBeLessThan(b.start);
    }
  });

  it('never goes under one pixel per CSS pixel', () => {
    expect(pixelBudget(3840, 2160, 2).dpr).toBe(1);
  });
});

describe('pacing', () => {
  it('learns a 120 Hz display from its fastest frames', () => {
    const mixed = [8.3, 8.4, 8.3, 8.3, 16.6, 16.7, 16.6, 25, 16.7, 16.6];
    const refresh = refreshOf(mixed, 16.7);
    expect(refresh).toBeCloseTo(8.4, 1);
    // half the frames missed: act, although 60 fps would have been fine at 60 Hz
    expect(tooSlow(14, refresh)).toBe(true);
    expect(tooSlow(14, 16.7)).toBe(false);
  });

  it('never mistakes a slow GPU for a slow display', () => {
    expect(refreshOf(Array(12).fill(33.3), 16.7)).toBe(16.7);
  });

  it('keeps the 60 Hz thresholds', () => {
    expect(tooSlow(21.5, 16.7)).toBe(true);
    expect(tooSlow(20, 16.7)).toBe(false);
    expect(hasRoom(17.5, 16.7)).toBe(true);
  });
});
