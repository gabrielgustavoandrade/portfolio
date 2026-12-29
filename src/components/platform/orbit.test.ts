import { describe, expect, it } from 'vitest';
import {
  CENTER,
  FRAME,
  HIDDEN,
  lapAt,
  orbitArc,
  orbitPoint,
  planetBox,
  RADIUS,
  STAGE_AT,
  sidePath,
  sideX,
  stagePosition,
} from './orbit';

describe('orbit (wide)', () => {
  it('keeps every stage inside the frame', () => {
    for (const deg of STAGE_AT) {
      const p = orbitPoint(deg);
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(FRAME.w);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(FRAME.h);
    }
  });

  it('meets the stages in order, once per lap', () => {
    const laps = STAGE_AT.map((_, i) => lapAt(i));
    expect(laps[0]).toBe(0);
    for (let i = 1; i < laps.length; i += 1) {
      expect(laps[i]).toBeGreaterThan(laps[i - 1]);
    }
    expect(laps[4]).toBeLessThan(1);
  });

  it('starts and ends arcs exactly on the orbit', () => {
    const a = orbitPoint(180);
    const b = orbitPoint(0);
    const d = orbitArc(180, 0);
    expect(d.startsWith(`M${a.x} ${a.y}`)).toBe(true);
    expect(d.endsWith(`L${b.x} ${b.y}`)).toBe(true);
  });

  it('hides the runner only where the planet covers it', () => {
    const off = (deg: number) => {
      const p = orbitPoint(deg);
      return Math.hypot(p.x - CENTER.x, p.y - CENTER.y);
    };
    for (const deg of HIDDEN) {
      expect(Math.abs(off(deg) - RADIUS)).toBeLessThan(8);
    }
    expect(off(-90)).toBeLessThan(RADIUS);
  });

  it('gives CSS boxes in percent', () => {
    expect(stagePosition(0).left).toMatch(/^\d+(\.\d+)?%$/);
    expect(planetBox().left).toBe('50%');
  });
});

describe('orbit (narrow)', () => {
  it('puts the node of every row on the drawn curve', () => {
    // rows are equal and nodes sit at their centre: 10, 30, 50, 70, 90 %
    const d = sidePath();
    for (const i of [0, 1, 2, 3, 4]) {
      const y = (i + 0.5) * 20;
      expect(d).toContain(`L${sideX(y / 100)} ${y}`);
    }
  });
});
