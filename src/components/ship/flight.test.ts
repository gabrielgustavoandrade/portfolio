import { describe, expect, it } from 'vitest';
import {
  type FlightPlan,
  glideRange,
  headingAt,
  landingAt,
  pointAt,
  trailColor,
  trailPath,
  yAt,
} from './flight';

const PLAN: FlightPlan = {
  points: [
    { y: 560, x: 250, size: 1.5, free: 0 },
    { y: 1290, x: 9, size: 1, free: 0 },
    { y: 4000, x: 9, size: 1, free: 0 },
    { y: 4400, x: 270, size: 1.9, free: 0 },
    { y: 4800, x: 9, size: 1, free: 0 },
    { y: 9050, x: 9, size: 1, free: 0 },
  ],
  swell: 60,
  pin: { y: 9500, x: 150, size: 0.6, free: 0 },
  vh: 844,
  end: 8930,
  startAt: 0.66,
};

describe('flight: scroll to position', () => {
  it('waits by the black hole at the top of the page', () => {
    expect(yAt(0, PLAN)).toBeCloseTo(844 * 0.66);
    expect(yAt(-80, PLAN)).toBeCloseTo(844 * 0.66);
  });

  it('holds one height of the screen while you read', () => {
    for (const s of [900, 2500, 6000]) {
      expect(yAt(s, PLAN) - s).toBeCloseTo(844 * 0.6);
    }
  });

  it('stands on Madrid just before the page ends, and stays there', () => {
    expect(yAt(8910, PLAN)).toBe(9500);
    expect(yAt(8930, PLAN)).toBe(9500);
    expect(pointAt(9500, PLAN)).toEqual(PLAN.pin);
  });

  it('never flies backwards or jumps while you scroll down', () => {
    let prev = yAt(0, PLAN);
    for (let s = 5; s <= 8930; s += 5) {
      const y = yAt(s, PLAN);
      expect(y).toBeGreaterThanOrEqual(prev);
      expect(y - prev).toBeLessThan(16);
      prev = y;
    }
  });

  it('slows down into the landing', () => {
    const [from, to] = glideRange(PLAN);
    const early = yAt(from + 60, PLAN) - yAt(from + 40, PLAN);
    const late = yAt(to, PLAN) - yAt(to - 20, PLAN);
    expect(late).toBeLessThan(early);
  });
});

describe('flight: the path', () => {
  it('passes every waypoint', () => {
    for (const p of PLAN.points) {
      const at = pointAt(p.y, PLAN);
      expect(at.x).toBeCloseTo(p.x);
      expect(at.size).toBeCloseTo(p.size);
    }
  });

  it('is one continuous line, joints included', () => {
    let prev = pointAt(560, PLAN).x;
    for (let y = 562; y <= 9500; y += 2) {
      const { x } = pointAt(y, PLAN);
      expect(Math.abs(x - prev)).toBeLessThan(4);
      prev = x;
    }
  });

  it('points the nose where it flies', () => {
    expect(headingAt(2500, PLAN)).toBeCloseTo(180);
    // heading right, then left again, around the galaxy
    expect(headingAt(4200, PLAN)).toBeLessThan(180);
    expect(headingAt(4200, PLAN)).toBeGreaterThan(90);
    expect(headingAt(4600, PLAN)).toBeLessThan(-90);
    expect(headingAt(9500, PLAN)).toBeLessThan(180);
  });

  it('draws the trail up to the ship, and none before take-off', () => {
    expect(trailPath(560, 400, 0, PLAN)).toBe('');
    expect(trailPath(2506, 400, 2000, PLAN)).toMatch(/L9\.0 506\.0$/);
  });
});

describe('trailColor', () => {
  it('goes from the disk to the lights of home', () => {
    expect(trailColor(0)).toBe('rgb(255 176 74)');
    expect(trailColor(-1)).toBe(trailColor(0));
    expect(trailColor(2)).toBe(trailColor(1));
  });
});

describe('flight: landing', () => {
  it('turns its engine to the ground, brakes and stands dish up', () => {
    const last = PLAN.points[PLAN.points.length - 1];
    const y = (t: number) => last.y + (PLAN.pin.y - last.y) * t;
    expect(landingAt(y(0.2), PLAN)).toBeNull();
    expect(landingAt(y(0.5), PLAN)?.burn).toBe(0);
    expect(landingAt(y(0.85), PLAN)?.burn).toBeGreaterThan(0.9);
    const home = landingAt(PLAN.pin.y, PLAN);
    expect(home?.burn).toBe(0);
    expect(home?.heading).toBeCloseTo(360);
  });
});
