import { describe, expect, it } from 'vitest';
import {
  bounds,
  buildScene,
  CITIES,
  DESKTOP,
  IBERIA,
  inPolygon,
  limbPoint,
  PHONE,
  pathD,
  project,
  TOWNS,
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
