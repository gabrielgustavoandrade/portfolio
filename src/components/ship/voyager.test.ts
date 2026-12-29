import { describe, expect, it } from 'vitest';
import { CELL, cellOrigin, FRAMES, frameAt } from './voyager';

describe('voyager sheet', () => {
  it('wraps any roll onto the sheet', () => {
    expect(frameAt(0)).toBe(0);
    expect(frameAt(360)).toBe(0);
    expect(frameAt(90)).toBe(FRAMES / 4);
    expect(frameAt(-90)).toBe((FRAMES * 3) / 4);
    expect(frameAt(359.9)).toBe(0);
  });

  it('addresses the first and last cells exactly', () => {
    expect(cellOrigin(0)).toEqual([0, 0]);
    expect(cellOrigin(FRAMES - 1)).toEqual([7 * CELL, 4 * CELL]);
  });
});
