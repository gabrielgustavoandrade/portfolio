import { type RefObject, useEffect, useRef } from 'react';
import { onFrame, watchLive } from '../utils/live';

/**
 * Mirror "on screen and tab visible" as `data-live` on the element, so CSS
 * `.amb` loops inside it run only while it is live.
 */
export function useLive<T extends HTMLElement>(
  ref: RefObject<T | null>,
  onChange?: (live: boolean) => void,
) {
  const cb = useRef(onChange);
  cb.current = onChange;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return watchLive(el, (live) => cb.current?.(live));
  }, [ref]);
}

/**
 * Run `fn(dt, t)` on the page's single shared rAF while `ref` is live and
 * motion is allowed (never under reduced motion). `dt`/`t` in seconds.
 * `fn` may change between renders; the latest one is called.
 * Pass `enabled: false` to stop the loop (e.g. a frozen `?seek=` still).
 */
export function useFrame<T extends HTMLElement>(
  ref: RefObject<T | null>,
  fn: (dt: number, t: number) => void,
  enabled = true,
) {
  const cb = useRef(fn);
  cb.current = fn;
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    return onFrame(el, (dt, t) => cb.current(dt, t));
  }, [ref, enabled]);
}
