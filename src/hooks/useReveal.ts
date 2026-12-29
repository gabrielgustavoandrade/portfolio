import type { RefObject } from 'react';
import { motionReduced } from '../utils/live';
import { playReveal } from '../utils/reveal';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';

interface RevealOptions {
  /** Reveal everything at once, no animation (reduced motion). */
  skip?: boolean;
  /** Delay between units (groups or lone items) entering together, ms. */
  stagger?: number;
  rootMargin?: string;
}

/**
 * Per-element, one-shot entrances for every `[data-r]` inside the container
 * (kinds and markup contract in utils/reveal.ts).
 *
 * Units: each `[data-r-group]` (a row, an article, a section head) is
 * observed as one unit and reveals all of its `[data-r]` items in DOM order,
 * `data-r-stagger` ms apart (default 70). Any `[data-r]` outside a group is
 * its own unit. Units crossing in the same batch are `stagger` ms apart.
 *
 * State lives in `data-reveal="pending|in"` on every item and group.
 * `pending` is only ever set here (never in SSR markup), so the prerendered
 * page and the no-JS page show everything.
 */
export function useReveal(
  containerRef: RefObject<HTMLElement | null>,
  {
    skip = false,
    stagger = 90,
    rootMargin = '0px 0px -12% 0px',
  }: RevealOptions = {},
) {
  useIsomorphicLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const all = (selector: string) => {
      const found = Array.from(
        container.querySelectorAll<HTMLElement>(selector),
      );
      if (container.matches(selector)) found.unshift(container);
      return found;
    };
    const items = all('[data-r]');
    const groups = all('[data-r-group]');
    const markIn = (el: HTMLElement) => {
      el.dataset.reveal = 'in';
    };

    if (
      skip ||
      motionReduced() ||
      typeof IntersectionObserver === 'undefined' ||
      typeof Element.prototype.animate !== 'function'
    ) {
      for (const el of groups) markIn(el);
      for (const el of items) markIn(el);
      return;
    }

    // Only hide what is still below the fold; anything already revealed by a
    // previous mount (language switch) stays put.
    const fresh = (el: HTMLElement) => el.dataset.reveal !== 'in';
    for (const el of groups) if (fresh(el)) el.dataset.reveal = 'pending';
    for (const el of items) if (fresh(el)) el.dataset.reveal = 'pending';

    const groupOf = (item: HTMLElement) => {
      const group = item.parentElement?.closest<HTMLElement>('[data-r-group]');
      return group && (group === container || container.contains(group))
        ? group
        : null;
    };
    const units = [
      ...groups,
      ...items.filter(
        (item) => !item.hasAttribute('data-r-group') && !groupOf(item),
      ),
    ].sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    const itemsOf = (unit: HTMLElement) =>
      unit.hasAttribute('data-r-group')
        ? items.filter((item) => item !== unit && groupOf(item) === unit)
        : [unit];

    const cancels: Array<() => void> = [];
    const play = (el: HTMLElement, delay: number) => {
      if (el.dataset.reveal === 'in') return;
      markIn(el);
      const extra = Number(el.dataset.rDelay) || 0;
      cancels.push(playReveal(el, delay + extra));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target as HTMLElement)
          .sort((a, b) => units.indexOf(a) - units.indexOf(b));
        entering.forEach((unit, order) => {
          observer.unobserve(unit);
          const base = order * stagger;
          if (unit.hasAttribute('data-r-group')) {
            const each = Number(unit.dataset.rStagger ?? 70) || 0;
            const own = unit.hasAttribute('data-r');
            if (own) play(unit, base);
            else markIn(unit);
            itemsOf(unit).forEach((item, i) => {
              play(item, base + i * each);
            });
          } else {
            play(unit, base);
          }
        });
      },
      { threshold: 0, rootMargin },
    );
    for (const unit of units) observer.observe(unit);
    return () => {
      observer.disconnect();
      for (const cancel of cancels) cancel();
    };
  }, [containerRef, skip, stagger, rootMargin]);
}
