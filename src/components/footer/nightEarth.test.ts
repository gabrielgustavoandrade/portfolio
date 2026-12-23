import { describe, expect, it } from 'vitest';
import {
  bounds,
  buildScene,
  CITIES,
  DESKTOP,
  IBERIA,
  inPolygon,
  limbPoint,
  onLand,
  PHONE,
  pathD,
  pivot,
  project,
  REGIONS,
  TOWNS,
  TWINKLE_GROUPS,
  twinkleOf,
} from './nightEarth';

describe('nightEarth projection', () => {
  it('projects Madrid as visible and inside the Iberian bounding box', () => {
    for (const { view } of [DESKTOP, PHONE]) {
      const m = project(40.42, -3.7, view);
      expect(m.visible).toBe(true);
      const pts = IBERIA.points.map(([lat, lon]) => project(lat, lon, view));
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      expect(m.x).toBeGreaterThan(Math.min(...xs));
      expect(m.x).toBeLessThan(Math.max(...xs));
      expect(m.y).toBeGreaterThan(Math.min(...ys));
      expect(m.y).toBeLessThan(Math.max(...ys));
    }
  });

  it('keeps Madrid inside the viewBox with room for the label', () => {
    expect(project(40.42, -3.7, DESKTOP.view).x).toBeLessThan(900);
    const p = project(40.42, -3.7, PHONE.view);
    expect(p.x).toBeGreaterThan(120);
    expect(p.x).toBeLessThan(320);
    expect(p.y).toBeLessThan(PHONE.view.h);
  });

  it('hides points on the far side of the globe', () => {
    expect(project(-40, 178, DESKTOP.view).visible).toBe(false);
    expect(project(40, 176, PHONE.view).visible).toBe(false);
  });

  it('lists Madrid at 40.4 N, 3.7 W', () => {
    const madrid = CITIES.find((c) => c.name === 'Madrid');
    expect(madrid).toBeDefined();
    expect(madrid?.lat).toBeCloseTo(40.4, 1);
    expect(madrid?.lon).toBeCloseTo(-3.7, 1);
  });

  it('places Madrid inside the Iberian polygon', () => {
    expect(inPolygon(40.42, -3.7, IBERIA.points)).toBe(true);
    expect(inPolygon(40.42, -20, IBERIA.points)).toBe(false);
    const b = bounds(IBERIA.points);
    expect(b.minLat).toBeLessThan(36.1);
    expect(b.maxLat).toBeGreaterThan(43.5);
  });

  it('is deterministic', () => {
    expect(buildScene(DESKTOP.view)).toEqual(buildScene(DESKTOP.view));
    expect(buildScene(PHONE.view).dots).toEqual(buildScene(PHONE.view).dots);
    expect(TOWNS.length).toBeGreaterThan(150);
  });

  it('splits the lights into deterministic shimmer thirds', () => {
    const count = (tiers: readonly string[]) =>
      tiers.reduce((n, d) => n + (d.match(/h0/g)?.length ?? 0), 0);
    for (const { view } of [DESKTOP, PHONE]) {
      const scene = buildScene(view, 110);
      const total = count(scene.dots);
      const parts = TWINKLE_GROUPS.map((g) => count(scene.dotsBy[g]));
      expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
      for (const n of parts) expect(n).toBeGreaterThan(total / 5);
      expect(buildScene(view, 110).dotsBy).toEqual(scene.dotsBy);
      for (const c of scene.cities) {
        expect(TWINKLE_GROUPS).toContain(c.group);
      }
    }
    expect([0, 1, 2, 3, 4, 5].map(twinkleOf)).toEqual([
      'a',
      'b',
      'steady',
      'a',
      'b',
      'steady',
    ]);
  });

  it('only widens the scene when asked to keep spill-over lights', () => {
    const tight = buildScene(PHONE.view);
    const wide = buildScene(PHONE.view, 110);
    expect(wide.dots.join('').length).toBeGreaterThanOrEqual(
      tight.dots.join('').length,
    );
    expect(wide.cities.length).toBeGreaterThanOrEqual(tight.cities.length);
    expect(wide.madrid).toEqual(tight.madrid);
  });

  it('covers the whole visible hemisphere, not just Western Europe', () => {
    for (const [lat, lon] of [
      [59.9, 10.7], // Oslo
      [62.5, 15.0], // central Sweden
      [55.76, 37.62], // Moscow
      [52.2, 21.0], // Warsaw
      [44.4, 26.1], // Bucharest
      [37.98, 23.73], // Athens
      [39.9, 32.9], // Ankara
      [30.04, 31.24], // Cairo
      [24.7, 46.7], // Riyadh
      [20.0, 0.0], // Sahara
      [8.0, -2.0], // West Africa
      [64.5, -19.0], // Iceland
    ] as const) {
      expect(onLand(lat, lon)).toBe(true);
    }
    for (const [lat, lon] of [
      [43.0, 34.0], // Black Sea
      [42.0, 50.5], // Caspian
      [35.0, 18.0], // Mediterranean
      [45.0, -20.0], // Atlantic
    ] as const) {
      expect(onLand(lat, lon)).toBe(false);
    }
  });

  it('keeps the edge of Africa below both frames, with the bottom spill', () => {
    const africa = REGIONS.find((r) => r.id === 'africa');
    expect(africa).toBeDefined();
    const south = Math.min(...(africa?.points.map(([lat]) => lat) ?? [0]));
    for (const { view } of [DESKTOP, PHONE]) {
      for (const lon of [-15, 0, 15]) {
        const p = project(south, lon, view);
        expect(p.y).toBeGreaterThan(view.h + 200);
      }
    }
  });

  it('lights the Nile and its Delta', () => {
    const near = (lat: number, lon: number, d: number) =>
      TOWNS.filter((t) => Math.hypot(t.lat - lat, t.lon - lon) < d).length;
    expect(near(27.18, 31.18, 0.5)).toBeGreaterThan(8); // Asyut on the Nile
    expect(near(30.9, 31.1, 0.7)).toBeGreaterThan(40); // the Delta
    expect(near(25.0, 20.0, 2)).toBe(0); // the Libyan desert stays dark
    for (const name of ['Cairo', 'Istanbul', 'Moscow', 'Riyadh']) {
      expect(CITIES.some((c) => c.name === name)).toBe(true);
    }
    expect(CITIES[0].name).toBe('Madrid');
  });

  it('gives the pivot as percentages of the frame', () => {
    const p = pivot(PHONE.view);
    expect(p.cx).toBe('50%');
    expect(Number.parseFloat(p.cy)).toBeGreaterThan(100);
    expect(Number.parseFloat(p.sweep)).toBeGreaterThan(17);
    const d = pivot(DESKTOP.view);
    expect(Number.parseFloat(d.sweep)).toBeGreaterThan(
      Number.parseFloat(p.sweep),
    );
  });

  it('builds compact path strings', () => {
    expect(
      pathD([
        { x: 1, y: 2 },
        { x: 3.5, y: 4 },
      ]),
    ).toBe('M1 2 3.5 4Z');
    const lp = limbPoint(DESKTOP.view, 0);
    expect(lp.x).toBe(DESKTOP.view.cx);
  });
});
