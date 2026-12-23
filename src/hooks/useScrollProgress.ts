import { type RefObject, useEffect, useRef } from 'react';
import { type ScrollMode, trackScroll } from '../utils/scrollDriver';

interface ScrollProgressOptions {
  /** 'transit' (default) or { anchor: a }; see utils/scrollDriver. */
  mode?: ScrollMode;
  /** Custom property to write; default `--p`. */
  prop?: string;
  /** Skip tracking entirely (CSS then uses its `var(--p, x)` fallback). */
  skip?: boolean;
  onProgress?: (p: number) => void;
}

/**
 * Write scroll progress (0..1) as `--p` on the element while it is live.
 * Track a small art wrapper, never a whole section.
 */
export function useScrollProgress<T extends HTMLElement>(
  ref: RefObject<T | null>,
  {
    mode = 'transit',
    prop = '--p',
    skip = false,
    onProgress,
  }: ScrollProgressOptions = {},
) {
  const cb = useRef(onProgress);
  cb.current = onProgress;
  const anchor = typeof mode === 'object' ? mode.anchor : null;
  useEffect(() => {
    const el = ref.current;
    if (!el || skip) return;
    return trackScroll(el, {
      mode: anchor === null ? 'transit' : { anchor },
      prop,
      onProgress: (p) => cb.current?.(p),
    });
  }, [ref, anchor, prop, skip]);
}
