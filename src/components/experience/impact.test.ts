import { describe, expect, it } from 'vitest';
import {
  approachEase,
  curvePath,
  impactReached,
  type Particle,
  rimAtX,
  spawnBurst,
  stepParticles,
} from './impact';

describe('rimAtX', () => {
  it('lands exactly on top of the rim, with unit vectors', () => {
    const rim = rimAtX(195, 900, 526, 240);
    expect(Math.hypot(rim.x - 195, rim.y - 900)).toBeCloseTo(526, 6);
    expect(rim.x).toBeCloseTo(240, 6);
    expect(rim.y).toBeLessThan(900);
    expect(Math.hypot(rim.nx, rim.ny)).toBeCloseTo(1, 6);
    expect(rim.nx * rim.tx + rim.ny * rim.ty).toBeCloseTo(0, 6);
    expect(rim.tx).toBeGreaterThan(0);
  });

  it('clamps targets beside the planet so the point still exists', () => {
    const rim = rimAtX(100, 500, 200, 2000);
    expect(Math.hypot(rim.x - 100, rim.y - 500)).toBeCloseTo(200, 6);
    expect(rim.y).toBeLessThan(500);
  });
});

describe('curve helpers', () => {
  it('ends the path at the requested point', () => {
    expect(curvePath(257, 120)).toMatch(/257\.0 120\.0$/);
  });

  it('eases 0 -> 1 and slows near the end', () => {
    expect(approachEase(0)).toBe(0);
    expect(approachEase(1)).toBe(1);
    expect(approachEase(0.9) - approachEase(0.8)).toBeLessThan(
      approachEase(0.2) - approachEase(0.1),
    );
  });

  it('has hysteresis on the impact trigger', () => {
    expect(impactReached(0.97, false)).toBe(false);
    expect(impactReached(0.985, false)).toBe(true);
    expect(impactReached(0.95, true)).toBe(true);
    expect(impactReached(0.85, true)).toBe(false);
  });
});

describe('particles', () => {
  const rim = rimAtX(195, 900, 526, 240);
  const seq = () => {
    let s = 7;
    return () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
  };

  it('sprays outward from the planet and skims along the limb', () => {
    const list = spawnBurst(rim, seq());
    expect(list.length).toBeGreaterThan(40);
    for (const p of list) {
      expect(p.vx * rim.nx + p.vy * rim.ny).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it('removes expired particles', () => {
    const list: Particle[] = spawnBurst(rim, seq());
    expect(stepParticles(list, 10)).toHaveLength(0);
  });
});
