/**
 * Shared "is this alive right now?" state for everything below the hero.
 *
 * - `watchLive(el)`: one IntersectionObserver (rootMargin 12% 0px) plus one
 *   `visibilitychange` listener for the whole page. Mirrors the state as
 *   `el.dataset.live = 'on' | 'off'`. CSS loops (`.amb`) only run under
 *   `[data-live="on"]`.
 * - `onFrame(el, fn)`: ONE requestAnimationFrame for the whole page below the
 *   hero. `fn(dt, t)` only runs while `el` is live and motion is allowed; `dt`
 *   is in seconds, clamped to 0.05; `t` is the loop's own clock (seconds) and
 *   only advances while it runs. State is mirrored as
 *   `el.dataset.loop = 'running' | 'paused'`. The rAF stops completely when no
 *   loop is running.
 * - `setMotionPaused(paused)`: the visitor's own pause (the button in the
 *   hero). Stops every loop, and the CSS ones through `html[data-motion]`.
 */

type LiveListener = (live: boolean) => void;

interface Watched {
  intersecting: boolean;
  live: boolean;
  listeners: Set<LiveListener>;
  refs: number;
}

interface Loop {
  el: HTMLElement;
  fn: (dt: number, t: number) => void;
  t: number;
  running: boolean;
}

const watched = new Map<Element, Watched>();
const loops = new Set<Loop>();
let io: IntersectionObserver | null = null;
let globalsBound = false;
let raf = 0;
let lastTime = 0;

const hasWindow = () => typeof window !== 'undefined';

export const pageVisible = () =>
  typeof document === 'undefined' || document.visibilityState !== 'hidden';

/**
 * Live reduced-motion state (false on the server). Queried fresh each call;
 * it is only read on state changes, never per frame.
 */
export function motionReduced() {
  if (!hasWindow() || typeof window.matchMedia !== 'function') return false;
  return Boolean(
    window.matchMedia('(prefers-reduced-motion: reduce)')?.matches,
  );
}

let paused = false;
const pauseListeners = new Set<() => void>();

export const motionPaused = () => paused;

export function setMotionPaused(next: boolean) {
  if (next === paused) return;
  paused = next;
  if (hasWindow())
    document.documentElement.dataset.motion = next ? 'paused' : 'on';
  syncLoops();
  for (const listener of pauseListeners) listener();
}

/** Called whenever the visitor pauses or resumes. Returns a cleanup. */
export function onMotionPause(listener: () => void) {
  pauseListeners.add(listener);
  return () => {
    pauseListeners.delete(listener);
  };
}

function apply(el: Element, entry: Watched) {
  const live = entry.intersecting && pageVisible();
  const value = live ? 'on' : 'off';
  if ((el as HTMLElement).dataset && (el as HTMLElement).dataset.live !== value)
    (el as HTMLElement).dataset.live = value;
  if (live === entry.live) return;
  entry.live = live;
  for (const listener of entry.listeners) listener(live);
}

function applyAll() {
  for (const [el, entry] of watched) apply(el, entry);
  syncLoops();
}

function bindGlobals() {
  if (globalsBound || !hasWindow()) return;
  globalsBound = true;
  document.addEventListener('visibilitychange', applyAll);
  window
    .matchMedia?.('(prefers-reduced-motion: reduce)')
    ?.addEventListener?.('change', syncLoops);
}

function observer() {
  if (io || typeof IntersectionObserver === 'undefined') return io;
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const entry = watched.get(e.target);
        if (!entry) continue;
        entry.intersecting = e.isIntersecting;
        apply(e.target, entry);
      }
      syncLoops();
    },
    { rootMargin: '12% 0px' },
  );
  return io;
}

/**
 * Track whether `el` is on screen (with a 12% margin) and the tab is visible.
 * Several callers may watch the same element. Returns a cleanup.
 */
export function watchLive(el: HTMLElement, onChange?: LiveListener) {
  if (!hasWindow()) return () => {};
  bindGlobals();
  let entry = watched.get(el);
  if (!entry) {
    const obs = observer();
    entry = {
      // Without IntersectionObserver everything counts as on screen.
      intersecting: !obs,
      live: false,
      listeners: new Set(),
      refs: 0,
    };
    watched.set(el, entry);
    el.dataset.live = 'off';
    if (obs) obs.observe(el);
    else apply(el, entry);
  }
  entry.refs += 1;
  if (onChange) {
    entry.listeners.add(onChange);
    if (entry.live) onChange(true);
  }
  const current = entry;
  return () => {
    if (onChange) current.listeners.delete(onChange);
    current.refs -= 1;
    if (current.refs <= 0) {
      watched.delete(el);
      io?.unobserve(el);
    }
  };
}

/** Current live state of a watched element (false if not watched). */
export function isLive(el: Element) {
  return Boolean(watched.get(el)?.live);
}

function syncLoops() {
  const still = paused || motionReduced();
  let any = false;
  for (const loop of loops) {
    const running = !still && isLive(loop.el);
    if (running !== loop.running) {
      loop.running = running;
      loop.el.dataset.loop = running ? 'running' : 'paused';
    }
    if (running) any = true;
  }
  if (any && !raf && hasWindow()) {
    lastTime = 0;
    raf = window.requestAnimationFrame(tick);
  } else if (!any && raf) {
    window.cancelAnimationFrame(raf);
    raf = 0;
  }
}

function tick(now: number) {
  raf = 0;
  const dt = lastTime
    ? Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
    : 0;
  lastTime = now;
  let any = false;
  for (const loop of loops) {
    if (!loop.running) continue;
    any = true;
    loop.t += dt;
    try {
      loop.fn(dt, loop.t);
    } catch (error) {
      console.warn('[live] frame callback failed', error);
    }
  }
  if (any) raf = window.requestAnimationFrame(tick);
}

/**
 * Run `fn(dt, t)` on the shared frame while `el` is live and motion is
 * allowed. Never runs under `prefers-reduced-motion: reduce`. Returns a
 * cleanup that also stops the loop.
 */
export function onFrame(el: HTMLElement, fn: (dt: number, t: number) => void) {
  if (!hasWindow()) return () => {};
  const loop: Loop = { el, fn, t: 0, running: false };
  el.dataset.loop = 'paused';
  const unwatch = watchLive(el, syncLoops);
  loops.add(loop);
  syncLoops();
  return () => {
    loops.delete(loop);
    unwatch();
    el.dataset.loop = 'paused';
    syncLoops();
  };
}

/** Test helper: number of loops currently running. */
export function runningLoops() {
  let n = 0;
  for (const loop of loops) if (loop.running) n += 1;
  return n;
}
