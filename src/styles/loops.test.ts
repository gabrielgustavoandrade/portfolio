import { describe, expect, it } from 'vitest';

/** Every stylesheet under src, as text. */
const sheets = import.meta.glob<string>('../**/*.css', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/**
 * Chrome draws nothing for a layer that is fully transparent while it moves.
 * After a few such frames it slows the whole page to one frame a second, so
 * scrolling froze for 1-2 s in Side projects. Loops fade to 0.01 instead.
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
