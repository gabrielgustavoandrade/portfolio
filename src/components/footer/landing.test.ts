import { describe, expect, it } from 'vitest';
import { drawnLength, hasLanded, landingPath } from './landing';

describe('landingPath', () => {
  it('runs down the side and ends exactly on Madrid', () => {
    const d = landingPath({ x: 9, turnY: 220, px: 152.3, py: 640 });
    expect(d).toMatch(/^M9\.0 0V220\.0C/);
    expect(d).toMatch(/152\.3 640\.0$/);
  });

  it('comes in from above: no part of the glide dips under the pin', () => {
    const d = landingPath({ x: 9, turnY: 220, px: 152, py: 640 });
    const ys = (d.split('C')[1].match(/[\d.]+/g) ?? [])
      .map(Number)
      .filter((_, i) => i % 2 === 1);
    expect(Math.max(...ys)).toBe(640);
  });
});

describe('drawnLength', () => {
  it('follows the reading line, then slows into the ground', () => {
    expect(drawnLength(-50, 500, 220, 900)).toBe(0);
    expect(drawnLength(110, 500, 220, 900)).toBeCloseTo(110);
    expect(drawnLength(220, 500, 220, 900)).toBeCloseTo(220);
    const early =
      drawnLength(300, 500, 220, 900) - drawnLength(260, 500, 220, 900);
    const late =
      drawnLength(495, 500, 220, 900) - drawnLength(455, 500, 220, 900);
    expect(late).toBeLessThan(early);
  });

  it('is complete at the end of the page, also when the footer is short', () => {
    expect(drawnLength(500, 500, 220, 900)).toBe(900);
    expect(drawnLength(150, 150, 220, 900)).toBe(900);
    expect(drawnLength(80, 150, 220, 900)).toBeLessThan(400);
  });

  it('never runs backwards', () => {
    let prev = 0;
    for (let y = 0; y <= 520; y += 5) {
      const now = drawnLength(y, 500, 220, 900);
      expect(now).toBeGreaterThanOrEqual(prev);
      prev = now;
    }
  });
});

describe('hasLanded', () => {
  it('lands once and only lifts off after a clear scroll back', () => {
    expect(hasLanded(890, 900, false)).toBe(false);
    expect(hasLanded(900, 900, false)).toBe(true);
    expect(hasLanded(870, 900, true)).toBe(true);
    expect(hasLanded(700, 900, true)).toBe(false);
  });
});
