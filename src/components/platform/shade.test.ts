import { describe, expect, it } from 'vitest';
import { shadeFrom } from './Planet';

const box = { x: 500, y: 400, width: 800 };

describe('shade of the craft on Saturn', () => {
  it('is centred when the craft is', () => {
    const [x, y, , power] = shadeFrom(
      { x: 500, y: 400, size: 200, on: true },
      box,
      11,
    );
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
    expect(power).toBeGreaterThan(0.5);
  });

  it('is off far away, and before the craft has arrived', () => {
    const away = { x: 5000, y: 400, size: 200, on: true };
    expect(shadeFrom(away, box, 11)[3]).toBe(0);
    expect(shadeFrom({ ...away, x: 500, on: false }, box, 11)[3]).toBe(0);
  });
});
