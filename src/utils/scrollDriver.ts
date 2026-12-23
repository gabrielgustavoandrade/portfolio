/**
 * One passive scroll listener for the page below the hero.
 *
 * - `trackScroll(el, { mode })` writes `--p` (0..1, 3 decimals, only when it
 *   changes) on `el` while `el` is live. Geometry is cached: measured from the
 *   offsetParent chain (ignores transforms, so an element may transform
 *   itself with its own `--p`) and refreshed by a ResizeObserver, on window
 *   resize, on load and when fonts are ready. Never per frame.
 *     transit   : 0 when the top meets the viewport bottom, 1 when the bottom
 *                 leaves the viewport top.
 *     anchor: a : (scrollY + a * vh - top) / height, clamped.
 * - `registerLeg(el, index)` + `addLegTarget(el)` write `--leg` (continuous
 *   section index at the viewport centre) on every leg target.
 * - `getScrollVelocity()` returns the smoothed scroll velocity in px/s
 *   (signed; positive = scrolling down), decaying to 0 when scrolling stops.
 * Track small wrappers, never a whole <section>: a custom property write
 * restyles the subtree.
 */
import { watchLive } from './live';

export type ScrollMode = 'transit' | { anchor: number };

export interface TrackOptions {
  mode?: ScrollMode;
  /** Custom property to write. Default `--p`. */
  prop?: string;
  /** Also called with every new value (after the write). */
  onProgress?: (p: number) => void;
}

interface Tracked {
  el: HTMLElement;
  mode: ScrollMode;
  prop: string;
  onProgress?: (p: number) => void;
  top: number;
  height: number;
  last: string;
  live: boolean;
}

interface Leg {
  el: HTMLElement;
  index: number;
  top: number;
  height: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Pure: progress for a box at `top`/`height` (document px). */
export function progressFor(
  mode: ScrollMode,
  top: number,
  height: number,
  scrollY: number,
  vh: number,
) {
  if (mode === 'transit') {
    const span = vh + height;
    return span > 0 ? clamp01((scrollY + vh - top) / span) : 0;
  }
  return height > 0 ? clamp01((scrollY + mode.anchor * vh - top) / height) : 0;
}

/**
 * Pure: continuous section index at document y `center`. Sections are sorted
 * by top; before the first it is the first index, past the last it clamps to
 * the last index.
 */
export function legAt(
  center: number,
  legs: ReadonlyArray<{ index: number; top: number; height: number }>,
) {
  if (!legs.length) return 0;
  const sorted = [...legs].sort((a, b) => a.top - b.top);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first || !last) return 0;
  if (center <= first.top) return first.index;
  for (const leg of sorted) {
    if (center >= leg.top && center < leg.top + leg.height) {
      const frac = leg.height > 0 ? (center - leg.top) / leg.height : 0;
      return Math.min(last.index, leg.index + frac);
    }
  }
  return last.index;
}

const tracked = new Set<Tracked>();
const legs = new Set<Leg>();
const legTargets = new Set<HTMLElement>();
const scrollListeners = new Set<() => void>();
let bound = false;
let raf = 0;
let resizeObs: ResizeObserver | null = null;
let lastLeg = '';
let leg = 0;
let vh = 0;
let lastY = 0;
let lastT = 0;
let velocity = 0;

const hasWindow = () => typeof window !== 'undefined';

function docTop(el: HTMLElement) {
  let y = 0;
  let node: HTMLElement | null = el;
  while (node) {
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return y;
}

function viewportHeight() {
  return window.innerHeight || document.documentElement.clientHeight || 0;
}

function measure() {
  vh = viewportHeight();
  for (const t of tracked) {
    t.top = docTop(t.el);
    t.height = t.el.offsetHeight;
  }
  for (const l of legs) {
    l.top = docTop(l.el);
    l.height = l.el.offsetHeight;
  }
}

function write(t: Tracked, y: number) {
  const p = progressFor(t.mode, t.top, t.height, y, vh);
  const value = p.toFixed(3);
  if (value === t.last) return;
  t.last = value;
  t.el.style.setProperty(t.prop, value);
  t.onProgress?.(p);
}

function update() {
  raf = 0;
  const y = window.scrollY;
  const now = performance.now();
  if (lastT) {
    const dt = (now - lastT) / 1000;
    if (dt > 0) {
      const instant = (y - lastY) / dt;
      // Light smoothing; large gaps reset instead of averaging stale data.
      velocity = dt > 0.2 ? instant : velocity * 0.6 + instant * 0.4;
    }
  }
  lastY = y;
  lastT = now;

  for (const t of tracked) if (t.live) write(t, y);

  if (legs.size && legTargets.size) {
    leg = legAt(y + vh / 2, [...legs]);
    const value = leg.toFixed(3);
    if (value !== lastLeg) {
      lastLeg = value;
      for (const el of legTargets) el.style.setProperty('--leg', value);
    }
  }
  for (const fn of scrollListeners) fn();
}

function schedule() {
  if (!raf && hasWindow()) raf = window.requestAnimationFrame(update);
}

function remeasure() {
  measure();
  // Force rewrite after geometry changes.
  for (const t of tracked) t.last = '';
  lastLeg = '';
  schedule();
}

let lastWidth = 0;
function onResize() {
  // iOS toolbar show/hide changes height only; still re-measure vh cheaply.
  const w = window.innerWidth;
  if (w !== lastWidth) {
    lastWidth = w;
    remeasure();
  } else {
    vh = viewportHeight();
    schedule();
  }
}

function bind() {
  if (bound || !hasWindow()) return;
  bound = true;
  lastWidth = window.innerWidth;
  vh = viewportHeight();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('load', remeasure);
  document.fonts?.ready.then(remeasure).catch(() => {});
  if (typeof ResizeObserver !== 'undefined') {
    resizeObs = new ResizeObserver(() => remeasure());
    resizeObs.observe(document.body);
  }
}

/** Write `--p` (or `prop`) on `el` from scroll position. Returns cleanup. */
export function trackScroll(el: HTMLElement, options: TrackOptions = {}) {
  if (!hasWindow()) return () => {};
  bind();
  const t: Tracked = {
    el,
    mode: options.mode ?? 'transit',
    prop: options.prop ?? '--p',
    onProgress: options.onProgress,
    top: docTop(el),
    height: el.offsetHeight,
    last: '',
    live: false,
  };
  tracked.add(t);
  resizeObs?.observe(el);
  // Initial value even before the element is live, so CSS has a real start.
  write(t, window.scrollY);
  const unwatch = watchLive(el, (live) => {
    t.live = live;
    if (live) {
      t.top = docTop(el);
      t.height = el.offsetHeight;
      write(t, window.scrollY);
    }
  });
  return () => {
    unwatch();
    tracked.delete(t);
    resizeObs?.unobserve(el);
  };
}

/** Register a section for `--leg`. Returns cleanup. */
export function registerLeg(el: HTMLElement, index: number) {
  if (!hasWindow()) return () => {};
  bind();
  const l: Leg = { el, index, top: docTop(el), height: el.offsetHeight };
  legs.add(l);
  resizeObs?.observe(el);
  lastLeg = '';
  schedule();
  return () => {
    legs.delete(l);
    resizeObs?.unobserve(el);
  };
}

/** Element that receives `--leg`. Returns cleanup. */
export function addLegTarget(el: HTMLElement) {
  if (!hasWindow()) return () => {};
  bind();
  legTargets.add(el);
  lastLeg = '';
  schedule();
  return () => {
    legTargets.delete(el);
  };
}

/** Current `--leg` value (0..7). */
export function getLeg() {
  return leg;
}

/** Smoothed scroll velocity, px/s, decaying to 0 ~120 ms after scrolling stops. */
export function getScrollVelocity() {
  if (!lastT || !hasWindow()) return 0;
  const idle = (performance.now() - lastT) / 1000;
  return velocity * Math.exp(-idle / 0.12);
}

/** Called after every scroll-driven update (scrollY already applied). */
export function onScrollUpdate(fn: () => void) {
  if (!hasWindow()) return () => {};
  bind();
  scrollListeners.add(fn);
  return () => {
    scrollListeners.delete(fn);
  };
}
