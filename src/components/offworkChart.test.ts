import { describe, expect, it } from 'vitest';
import { EDGES, NARROW, STAR_IDS, WIDE } from './offworkChart';

describe('off-work chart', () => {
  it('joins every star into one figure', () => {
    const seen = new Set([STAR_IDS[0] as string]);
    for (let i = 0; i < EDGES.length; i++) {
      for (const [a, b] of EDGES) {
        if (seen.has(a) || seen.has(b)) {
          seen.add(a);
          seen.add(b);
        }
      }
    }
    expect([...seen].sort()).toEqual([...STAR_IDS].sort());
  });

  it('keeps the left of wide screens free for the craft', () => {
    for (const id of STAR_IDS) expect(WIDE[id].x).toBeGreaterThan(44);
  });

  it('gives each star its own line on phones, in reading order', () => {
    const ys = STAR_IDS.map((id) => NARROW[id].y);
    for (let i = 1; i < ys.length; i++) {
      expect(ys[i] - ys[i - 1]).toBeGreaterThan(12);
    }
  });
});
