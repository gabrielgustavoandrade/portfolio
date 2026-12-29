import { describe, expect, it } from 'vitest';
import { cellPosition, FRAMES, frameAt } from './voyager';

describe('voyager sheet', () => {
  it('wraps any roll onto the sheet', () => {
    expect(frameAt(0)).toBe(0);
    expect(frameAt(360)).toBe(0);
    expect(frameAt(90)).toBe(FRAMES / 4);
    expect(frameAt(-90)).toBe((FRAMES * 3) / 4);
    expect(frameAt(359.9)).toBe(0);
  });

  it('addresses the first and last cells exactly', () => {
    expect(cellPosition(0)).toBe('0.000% 0.000%');
    expect(cellPosition(FRAMES - 1)).toBe('100.000% 100.000%');
  });
});
