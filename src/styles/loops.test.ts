import { describe, expect, it } from 'vitest';

/** Every stylesheet under src, as text. */
const sheets = import.meta.glob<string>('../**/*.css', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/**
 * Measured in Claude's built-in browser on a Mac (Dec 2026): scrolling Side
 * projects froze for 1-2 s while the banana's sparks moved at opacity 0. At
 * 0.01 the freeze was gone and the look is the same. Not reproduced in a
 * headless Chromium, so the exact cause is unknown.
 */
describe('looping animations', () => {
  it('never move something that is fully transparent', () => {
    const css = Object.values(sheets).join('\n');
    const looping = new Set(
      [...css.matchAll(/animation:\s*([^;]+);/g)]
        .filter(([, value]) => value.includes('infinite'))
        .flatMap(([, value]) => value.match(/[a-z][\w-]+/g) ?? []),
    );
    const frames = [
      ...css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)/g),
    ].filter(([, name]) => looping.has(name));

    expect(frames.length).toBeGreaterThan(8);
    const wrong = frames
      .filter(
        ([, , body]) =>
          body.includes('transform') && /opacity:\s*0\s*;/.test(body),
      )
      .map(([, name]) => name);
    expect(wrong).toEqual([]);
  });
});
