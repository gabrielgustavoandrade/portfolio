import { describe, expect, it } from 'vitest';
import { poseMatrix, sunBasis } from './craftGl';
import { lightsAt } from './lights';

const at = { x: 200, y: 600 };

describe('lights on the craft', () => {
  it('keeps starlight when nothing else is near', () => {
    const lights = lightsAt(at, {});
    expect(lights).toHaveLength(1);
    expect(lights[0].color[2]).toBeGreaterThan(lights[0].color[0]);
  });

  it('is lit amber from the side the black hole is on', () => {
    const [key] = lightsAt(at, { hole: { x: 200, y: 300, r: 120, power: 1 } });
    expect(key.dir[1]).toBeGreaterThan(0.9); // above it on screen, y up
    expect(key.color[0]).toBeGreaterThan(key.color[2] * 4);
  });

  it('fades with distance from the hole', () => {
    const lit = (y: number) =>
      lightsAt(at, { hole: { x: 200, y, r: 100, power: 1 } })[0].color[0];
    expect(lit(450)).toBeGreaterThan(lit(-600));
  });

  it('adds blue earthshine from below at the end', () => {
    const lights = lightsAt(at, { dawn: { x: 350, y: 500, power: 1 } });
    expect(lights.some((l) => l.dir[1] < -0.8 && l.color[2] > 1)).toBe(true);
  });

  it('never hands over more lights than the shader takes', () => {
    const all = { x: 100, y: 100, r: 90, power: 1 };
    expect(
      lightsAt(at, { hole: all, saturn: all, galaxy: all, dawn: all }).length,
    ).toBeLessThanOrEqual(4);
  });
});

describe('craft pose', () => {
  it('points the dish along the heading', () => {
    const [, , , x, y] = poseMatrix(90, 0, 0);
    expect(x).toBeCloseTo(1);
    expect(y).toBeCloseTo(0);
    expect(poseMatrix(180, 0, 35)[4]).toBeCloseTo(-1);
  });

  it('builds an orthonormal light basis with depth away from the light', () => {
    const m = sunBasis([0, 0, 1]);
    expect(m[8]).toBe(-1);
    for (const r of [0, 1, 2])
      expect(Math.hypot(m[r], m[r + 3], m[r + 6])).toBeCloseTo(1);
  });
});
