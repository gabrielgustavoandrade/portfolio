/**
 * One entrance grammar for the page, taken from the Maw hero (mawRuntime):
 * masked letter rise, expo ease, stagger. WAAPI only, `fill: 'backwards'`,
 * so the resting state is plain CSS and no inline styles are left behind.
 *
 * Markup contract (see hooks/useReveal):
 *   data-r="chars"  on an element whose `.ch` descendants rise one by one
 *                   (each `.w` word wrapper is the clip mask; see App.css).
 *   data-r="mask"   on a `.r-m` clip wrapper; its `.r-t` child rises 115%.
 *   data-r="rise"   opacity 0 + translateY(18px) (multi-line text).
 *   data-r="rule"   scaleX(0) from the left (hairlines).
 *   data-r="rule-y" scaleY(0) from the top (vertical rails).
 *   data-r="wipe"   clip-path inset(0 100% 0 0) + fade (rows with a rule).
 *   data-r="count"  numeric text counts up from 0 inside a `.r-m` mask;
 *                   non-numeric text falls back to `mask`.
 *   data-r="fade"   opacity only.
 *   data-r="slit"   clip-path inset(50% 0) -> inset(0) (a panel opening).
 *   data-r="pop"    scale(0.4) + fade (nodes, dots).
 *   data-r-delay="120"  extra delay in ms.
 */

export const EASE = {
  expo: 'cubic-bezier(0.16, 1, 0.3, 1)',
  quart: 'cubic-bezier(0.25, 1, 0.5, 1)',
  inout: 'cubic-bezier(0.87, 0, 0.13, 1)',
} as const;

export type RevealKind =
  | 'chars'
  | 'mask'
  | 'rise'
  | 'rule'
  | 'rule-y'
  | 'wipe'
  | 'count'
  | 'fade'
  | 'slit'
  | 'pop';

interface KindSpec {
  duration: number;
  easing: string;
  frames: Keyframe[];
}

const REST: Keyframe = { opacity: 1, transform: 'none' };

export const KINDS: Record<Exclude<RevealKind, 'count'>, KindSpec> = {
  chars: {
    duration: 1050,
    easing: EASE.expo,
    frames: [
      {
        transform: 'translateY(115%) rotate(7deg) skewX(-12deg) scaleX(0.55)',
      },
      { transform: 'none' },
    ],
  },
  mask: {
    duration: 850,
    easing: EASE.quart,
    frames: [{ transform: 'translateY(115%)' }, { transform: 'none' }],
  },
  rise: {
    duration: 800,
    easing: EASE.expo,
    frames: [{ opacity: 0, transform: 'translateY(18px)' }, REST],
  },
  rule: {
    duration: 800,
    easing: EASE.inout,
    frames: [{ transform: 'scaleX(0)' }, { transform: 'none' }],
  },
  'rule-y': {
    duration: 900,
    easing: EASE.inout,
    frames: [{ transform: 'scaleY(0)' }, { transform: 'none' }],
  },
  wipe: {
    duration: 700,
    easing: EASE.expo,
    frames: [
      { opacity: 0, clipPath: 'inset(0 100% 0 0)' },
      { opacity: 1, clipPath: 'inset(0 0% 0 0)' },
    ],
  },
  fade: {
    duration: 700,
    easing: EASE.quart,
    frames: [{ opacity: 0 }, { opacity: 1 }],
  },
  slit: {
    duration: 900,
    easing: EASE.expo,
    frames: [
      { clipPath: 'inset(50% 0 50% 0)' },
      { clipPath: 'inset(0% 0 0% 0)' },
    ],
  },
  pop: {
    duration: 650,
    easing: EASE.expo,
    frames: [{ opacity: 0, transform: 'scale(0.4)' }, REST],
  },
};

export const CHAR_STAGGER = 45;
export const COUNT_MS = 900;

export const isKind = (value: string | undefined): value is RevealKind =>
  value === 'count' || (value !== undefined && value in KINDS);

/** Pure: expo-out progress used by the counter. */
export const expoOut = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));

/** Pure: the number shown at progress `x` (0..1) when counting to `target`. */
export function countAt(target: number, x: number) {
  return Math.round(target * expoOut(Math.max(0, Math.min(1, x))));
}

/** Pure: total delay for an item. */
export function itemDelay(
  unitOrder: number,
  unitStagger: number,
  itemOrder: number,
  itemStagger: number,
  extra: number,
) {
  return unitOrder * unitStagger + itemOrder * itemStagger + extra;
}

function firstTextNode(el: Element): Text | null {
  const walker = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node && !node.nodeValue?.trim()) node = walker.nextNode();
  return (node as Text | null) ?? null;
}

const animate = (el: Element, spec: KindSpec, delay: number) =>
  el.animate(spec.frames, {
    duration: spec.duration,
    delay,
    easing: spec.easing,
    fill: 'backwards',
  });

/**
 * Play the entrance for one `[data-r]` element after `delay` ms.
 * Returns a cancel function (only the counter needs one).
 */
export function playReveal(el: HTMLElement, delay: number): () => void {
  const kind = el.dataset.r;
  if (kind === 'chars') {
    const chars = el.querySelectorAll<HTMLElement>('.ch');
    if (!chars.length) animate(el, KINDS.rise, delay);
    chars.forEach((ch, i) => {
      animate(ch, KINDS.chars, delay + i * CHAR_STAGGER);
    });
    return () => {};
  }
  if (kind === 'mask' || kind === 'count') {
    const target = el.querySelector<HTMLElement>('.r-t') ?? el;
    animate(target, target === el ? KINDS.rise : KINDS.mask, delay);
    if (kind !== 'count') return () => {};
    const text = firstTextNode(target);
    const original = text?.nodeValue ?? '';
    const match = /^(\s*)(\d{1,6})(\s*)$/.exec(original);
    if (!text || !match) return () => {};
    const [, lead = '', digits = '0', trail = ''] = match;
    const goal = Number(digits);
    let raf = 0;
    let start = 0;
    const step = (now: number) => {
      if (!start) start = now + delay;
      const x = (now - start) / COUNT_MS;
      if (x >= 1) {
        text.nodeValue = original;
        raf = 0;
        return;
      }
      text.nodeValue = `${lead}${countAt(goal, x)}${trail}`;
      raf = requestAnimationFrame(step);
    };
    text.nodeValue = `${lead}0${trail}`;
    raf = requestAnimationFrame(step);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      text.nodeValue = original;
    };
  }
  const spec =
    isKind(kind) && kind in KINDS
      ? KINDS[kind as keyof typeof KINDS]
      : KINDS.rise;
  animate(el, spec, delay);
  return () => {};
}
