import { describe, expect, it, vi } from 'vitest';
import { programsReady } from './glReady';

const DONE = 0x91b1;
const LINK = 0x8b82;

/** A driver that needs `frames` looks before each program is compiled. */
function driver({ frames = 0, ext = true, linked = true, lost = false }) {
  let looks = 0;
  const asked: number[] = [];
  const gl = {
    LINK_STATUS: LINK,
    getExtension: () => (ext ? { COMPLETION_STATUS_KHR: DONE } : null),
    isContextLost: () => lost,
    getProgramParameter: vi.fn((_: unknown, what: number) => {
      asked.push(what);
      if (what === DONE) {
        looks += 1;
        return looks > frames;
      }
      return linked;
    }),
  } as unknown as WebGLRenderingContext;
  return { gl, asked };
}

describe('programsReady', () => {
  it('never asks for the link result before the driver is done', async () => {
    const { gl, asked } = driver({ frames: 5 });
    expect(await programsReady(gl, [{}])).toBe(true);
    expect(asked).toEqual([...Array(6).fill(DONE), LINK]);
  });

  it('waits a while, then asks, where the driver cannot tell', async () => {
    const { gl, asked } = driver({ ext: false });
    expect(await programsReady(gl, [{}, {}])).toBe(true);
    expect(asked).toEqual([LINK, LINK]);
  });

  it('reports a failed link and a lost context instead of hanging', async () => {
    expect(await programsReady(driver({ linked: false }).gl, [{}])).toBe(false);
    const lost = driver({ frames: Number.POSITIVE_INFINITY, lost: true });
    expect(await programsReady(lost.gl, [{}])).toBe(false);
  });
});
