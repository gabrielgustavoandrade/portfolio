import { type CSSProperties, type ReactNode, useRef } from 'react';
import { useReveal } from '../hooks/useReveal';

/**
 * Advance widths (em) of Archivo 900 at 125% width, uppercase, measured in
 * Chromium with the title's own letter-spacing. Only used to fit the longest
 * word of a title to the measure. Accented capitals share their base letter.
 */
const ADVANCE: Record<string, number> = {
  A: 0.94,
  B: 0.915,
  C: 0.925,
  D: 0.92,
  E: 0.845,
  F: 0.795,
  G: 1,
  H: 0.995,
  I: 0.38,
  J: 0.75,
  K: 0.975,
  L: 0.775,
  M: 1.165,
  N: 0.995,
  O: 0.995,
  P: 0.85,
  Q: 0.995,
  R: 0.93,
  S: 0.87,
  T: 0.865,
  U: 0.975,
  V: 0.925,
  W: 1.215,
  X: 0.95,
  Y: 0.955,
  Z: 0.865,
  '&': 1.05,
  '-': 0.4,
  '’': 0.31,
  // A no-break space glues two words into one unbreakable unit.
  '\u00a0': 0.3,
};

/** Breakable spaces only: a no-break space (U+00A0) keeps its words as one
 *  unit, both for line breaking and for fitting. */
const BREAKABLE = /[ \t\n]+/;

/** Width (em) of the widest unbreakable run in `title`, plus a little air. */
export function fitWidth(title: string) {
  const words = title
    .toUpperCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(BREAKABLE)
    .filter(Boolean);
  const width = (word: string) =>
    Array.from(word).reduce((sum, ch) => sum + (ADVANCE[ch] ?? 0.95), 0);
  return Math.max(4, ...words.map(width)) + 0.08;
}

/** The widest of several titles: they share one size from tablets up. */
export const widestFit = (titles: string[]) =>
  Math.max(...titles.map(fitWidth)).toFixed(2);

interface SectionHeadProps {
  /** id of the h2; the section is aria-labelledby it. */
  id: string;
  /** Small travel-stage label above the title ("Departure"). */
  kicker: string;
  /** The h2 text (rendered uppercase by CSS). */
  title: string;
  /** Optional index shown beside the kicker ("01"). */
  index?: string;
  /** Extra controls on the kicker row (e.g. an easter-egg trigger). */
  aside?: ReactNode;
  /** Cap on the fitted size, px. */
  maxSize?: number;
  className?: string;
}

/**
 * Title split for the masked letter rise (same move as the hero name): each
 * word is a clip mask (`.w`), each character a `.ch`. Spaces stay plain text
 * nodes, so `textContent` is unchanged and line breaking still happens only
 * between words. Done in markup (SSR) so hydration never shifts layout.
 */
function splitTitle(title: string) {
  const parts = title.split(/([ \t\n]+)/);
  return parts.map((part, wi) => {
    if (!part) return null;
    if (/^[ \t\n]+$/.test(part)) return part;
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: static split of a string
      <span className="w" key={wi}>
        {Array.from(part).map((ch, ci) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static split of a string
          <span className="ch" key={ci}>
            {ch}
          </span>
        ))}
      </span>
    );
  });
}

/**
 * Photon hairline, kicker row and the expanded uppercase section title.
 * The header is one reveal group (hooks/useReveal): the rule draws in, the
 * kicker rises out of its mask (+120 ms), the title letters rise (+200 ms),
 * the aside fades in (+500 ms). A glint then travels the rule every 7 s.
 */
export function SectionHead({
  id,
  kicker,
  title,
  index,
  aside,
  maxSize,
  className = '',
}: SectionHeadProps) {
  const headRef = useRef<HTMLElement>(null);
  useReveal(headRef);
  const style = {
    '--fit': fitWidth(title).toFixed(2),
    ...(maxSize ? { '--title-max': `${maxSize}px` } : null),
  } as CSSProperties;

  return (
    <header
      ref={headRef}
      className={`section-head ${className}`.trim()}
      data-r-group=""
      data-r-stagger="0"
    >
      <span className="section-head__rule" data-r="rule" aria-hidden="true">
        <span className="section-head__glint amb" />
      </span>
      <div className="section-head__row">
        <p
          className="section-head__kicker r-m"
          data-r="mask"
          data-r-delay="120"
        >
          <span className="r-t section-head__kicker-t">
            {index ? (
              <span className="section-head__index" aria-hidden="true">
                {index}
              </span>
            ) : null}
            <span>{kicker}</span>
          </span>
        </p>
        {aside ? (
          <div className="section-head__aside" data-r="fade" data-r-delay="500">
            {aside}
          </div>
        ) : null}
      </div>
      <h2
        id={id}
        className="section-head__title"
        style={style}
        aria-label={title.replace(/\u00a0/g, ' ')}
        data-r="chars"
        data-r-delay="200"
      >
        {splitTitle(title)}
      </h2>
    </header>
  );
}
