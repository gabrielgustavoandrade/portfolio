import { type RefObject, useEffect } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { RICH_QUERY } from './query';

type RichMotion = typeof import('./richMotion');

let modulePromise: Promise<RichMotion> | null = null;
let moduleLoaded = false;

const load = () => {
  modulePromise ??= import('./richMotion').then((module) => {
    moduleLoaded = true;
    return module;
  });
  return modulePromise;
};

/**
 * Starts the GSAP layer on rich desktop only: a fine pointer, 769px or wider
 * and no reduced-motion preference. The chunk loads when the browser is idle
 * and is reverted on cleanup. Re-runs on language change so tweens never
 * point at stale text.
 */
export function useRichMotion(
  rootRef: RefObject<HTMLElement | null>,
  lang: string,
  reducedMotion: boolean,
) {
  const rich = useMediaQuery(RICH_QUERY);

  // biome-ignore lint/correctness/useExhaustiveDependencies: lang re-runs the layer
  useEffect(() => {
    if (!rich || reducedMotion) return;
    const root = rootRef.current;
    if (!root) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;
    let idle = 0;
    let timer = 0;

    const start = () => {
      load()
        .then((module) => {
          if (!cancelled) dispose = module.initRichMotion(root);
        })
        .catch(() => {
          // Content is visible without the layer; nothing to recover.
        });
    };

    if (moduleLoaded) {
      start();
    } else if (typeof window.requestIdleCallback === 'function') {
      idle = window.requestIdleCallback(start, { timeout: 2000 });
    } else {
      timer = window.setTimeout(start, 300);
    }

    return () => {
      cancelled = true;
      if (idle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
      dispose?.();
    };
  }, [rich, reducedMotion, lang, rootRef]);
}
