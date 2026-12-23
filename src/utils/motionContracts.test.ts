import { vi } from 'vitest';
import { isLive, onFrame, runningLoops, watchLive } from './live';
import { countAt, expoOut, isKind, itemDelay, KINDS } from './reveal';
import { legAt, progressFor } from './scrollDriver';

describe('scrollDriver math', () => {
  it('transit runs 0 -> 1 from entering the bottom to leaving the top', () => {
    // box at 2000..2500, viewport 800
    expect(progressFor('transit', 2000, 500, 1200, 800)).toBe(0);
    expect(progressFor('transit', 2000, 500, 2500, 800)).toBe(1);
    expect(progressFor('transit', 2000, 500, 1850, 800)).toBeCloseTo(0.5);
    expect(progressFor('transit', 2000, 500, 0, 800)).toBe(0);
    expect(progressFor('transit', 2000, 500, 9000, 800)).toBe(1);
  });

  it('anchor measures where the anchor line crosses the box', () => {
    // anchor 0.6 of 800 = 480 px below the viewport top
    expect(progressFor({ anchor: 0.6 }, 1000, 1000, 520, 800)).toBe(0);
    expect(progressFor({ anchor: 0.6 }, 1000, 1000, 1020, 800)).toBeCloseTo(
      0.5,
    );
    expect(progressFor({ anchor: 0.6 }, 1000, 1000, 5000, 800)).toBe(1);
    expect(progressFor({ anchor: 1 }, 1000, 0, 5000, 800)).toBe(0);
  });

  it('legAt is a continuous, clamped section index', () => {
    const legs = [
      { index: 0, top: 800, height: 1000 },
      { index: 1, top: 1800, height: 500 },
      { index: 2, top: 2300, height: 500 },
    ];
    expect(legAt(100, legs)).toBe(0);
    expect(legAt(1300, legs)).toBeCloseTo(0.5);
    expect(legAt(2050, legs)).toBeCloseTo(1.5);
    expect(legAt(2799, legs)).toBeLessThanOrEqual(2);
    expect(legAt(99999, legs)).toBe(2);
    expect(legAt(0, [])).toBe(0);
    // Monotonic down the page.
    let prev = -1;
    for (let y = 0; y < 3200; y += 50) {
      const leg = legAt(y, legs);
      expect(leg).toBeGreaterThanOrEqual(prev);
      prev = leg;
    }
  });
});

describe('reveal grammar', () => {
  it('uses the hero letter rise and easing', () => {
    expect(KINDS.chars.duration).toBe(1050);
    expect(String(KINDS.chars.frames[0]?.transform)).toContain(
      'rotate(7deg) skewX(-12deg) scaleX(0.55)',
    );
    expect(KINDS.chars.easing).toBe('cubic-bezier(0.16, 1, 0.3, 1)');
    expect(KINDS.mask.duration).toBe(850);
    expect(KINDS.rule.easing).toBe('cubic-bezier(0.87, 0, 0.13, 1)');
  });

  it('counts up with an expo ease and lands exactly', () => {
    expect(expoOut(0)).toBe(0);
    expect(expoOut(1)).toBe(1);
    expect(countAt(12, 0)).toBe(0);
    expect(countAt(12, 1)).toBe(12);
    expect(countAt(12, 0.3)).toBeGreaterThan(6);
    expect(countAt(12, 2)).toBe(12);
  });

  it('knows its kinds and stacks delays', () => {
    for (const kind of [
      'chars',
      'mask',
      'rise',
      'rule',
      'rule-y',
      'wipe',
      'count',
      'fade',
      'slit',
      'pop',
    ]) {
      expect(isKind(kind)).toBe(true);
    }
    expect(isKind('nope')).toBe(false);
    expect(isKind(undefined)).toBe(false);
    expect(itemDelay(2, 90, 3, 60, 120)).toBe(2 * 90 + 3 * 60 + 120);
  });
});

describe('live + shared frame', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('marks watched elements live and runs one shared loop', () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const a = document.createElement('div');
    const b = document.createElement('div');
    document.body.append(a, b);
    const stopWatch = watchLive(a);
    // The jsdom IntersectionObserver mock reports intersecting on observe.
    expect(a.dataset.live).toBe('on');
    expect(isLive(a)).toBe(true);

    const calls: Array<[number, number]> = [];
    const stopA = onFrame(a, (dt, t) => calls.push([dt, t]));
    const stopB = onFrame(b, () => {});
    expect(a.dataset.loop).toBe('running');
    expect(runningLoops()).toBe(2);
    // One rAF for both loops.
    expect(frames).toHaveLength(1);

    frames.shift()?.(1000);
    frames.shift()?.(1016);
    frames.shift()?.(1400); // long gap is clamped to 50 ms
    expect(calls).toHaveLength(3);
    expect(calls[1]?.[0]).toBeCloseTo(0.016);
    expect(calls[2]?.[0]).toBeCloseTo(0.05);
    expect(calls[2]?.[1]).toBeCloseTo(0.066);

    stopA();
    stopB();
    expect(a.dataset.loop).toBe('paused');
    expect(runningLoops()).toBe(0);
    stopWatch();
    a.remove();
    b.remove();
  });

  it('pauses everything while the tab is hidden', () => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1);
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const el = document.createElement('div');
    document.body.append(el);
    const stop = onFrame(el, () => {});
    expect(el.dataset.live).toBe('on');

    const state = vi
      .spyOn(document, 'visibilityState', 'get')
      .mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(el.dataset.live).toBe('off');
    expect(el.dataset.loop).toBe('paused');

    state.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(el.dataset.live).toBe('on');
    expect(el.dataset.loop).toBe('running');
    stop();
    el.remove();
  });

  it('never runs a frame loop under reduced motion', () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia;
    try {
      const el = document.createElement('div');
      document.body.append(el);
      const fn = vi.fn();
      const stop = onFrame(el, fn);
      expect(el.dataset.live).toBe('on');
      expect(el.dataset.loop).toBe('paused');
      expect(runningLoops()).toBe(0);
      expect(fn).not.toHaveBeenCalled();
      stop();
      el.remove();
    } finally {
      window.matchMedia = original;
    }
  });
});
