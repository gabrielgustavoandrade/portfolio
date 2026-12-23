import { describe, expect, it } from 'vitest';
import {
  advance,
  type Body,
  energy,
  FIGURE8_PERIOD,
  LAGRANGE_PERIOD,
  presets,
  step,
} from './threeBody';

const DT = 2e-4;

function run(bodies: Body[], duration: number) {
  const n = Math.floor(duration / DT);
  advance(bodies, DT, n);
  const rest = duration - n * DT;
  if (rest > 0) step(bodies, rest);
}

const dist = (a: Body, b: Body) => Math.hypot(a.x - b.x, a.y - b.y);

describe('three-body physics', () => {
  it('figure-8 returns to its start after one period', () => {
    const start = presets('figure8');
    const b = presets('figure8');
    run(b, FIGURE8_PERIOD);
    b.forEach((body, i) => {
      expect(Math.hypot(body.x - start[i].x, body.y - start[i].y)).toBeLessThan(
        1e-3,
      );
    });
  });

  it('figure-8 conserves energy over one period', () => {
    const b = presets('figure8');
    const e0 = energy(b);
    let worst = 0;
    const chunks = 20;
    for (let i = 0; i < chunks; i++) {
      run(b, FIGURE8_PERIOD / chunks);
      worst = Math.max(worst, Math.abs((energy(b) - e0) / e0));
    }
    expect(worst).toBeLessThan(1e-6);
  });

  it('lagrange keeps an equilateral triangle of side 1', () => {
    const b = presets('lagrange');
    const chunks = 10;
    for (let i = 0; i < chunks; i++) {
      run(b, LAGRANGE_PERIOD / chunks);
      expect(Math.abs(dist(b[0], b[1]) - 1)).toBeLessThan(1e-4);
      expect(Math.abs(dist(b[1], b[2]) - 1)).toBeLessThan(1e-4);
      expect(Math.abs(dist(b[0], b[2]) - 1)).toBeLessThan(1e-4);
    }
  });

  it('keeps the centre of mass at the origin', () => {
    for (const mode of ['figure8', 'lagrange', 'chaos'] as const) {
      const b = presets(mode);
      run(b, 3);
      const m = b.reduce((s, x) => s + x.m, 0);
      const cx = b.reduce((s, x) => s + x.m * x.x, 0) / m;
      const cy = b.reduce((s, x) => s + x.m * x.y, 0) / m;
      expect(Math.abs(cx)).toBeLessThan(1e-9);
      expect(Math.abs(cy)).toBeLessThan(1e-9);
    }
  });

  it('chaos starts bound', () => {
    expect(energy(presets('chaos'), 0.03)).toBeLessThan(0);
  });
});
