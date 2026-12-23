import type { CSSProperties, ReactNode } from 'react';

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
};

/** Width (em) of the widest word in `title`, plus a little air. */
export function fitWidth(title: string) {
  const words = title
    .toUpperCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  const width = (word: string) =>
    Array.from(word).reduce((sum, ch) => sum + (ADVANCE[ch] ?? 0.95), 0);
  return Math.max(4, ...words.map(width)) + 0.08;
}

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

/** Photon hairline, kicker row and the expanded uppercase section title. */
export function SectionHead({
  id,
  kicker,
  title,
  index,
  aside,
  maxSize,
  className = '',
}: SectionHeadProps) {
  const style = {
    '--fit': fitWidth(title).toFixed(2),
    ...(maxSize ? { '--title-max': `${maxSize}px` } : null),
  } as CSSProperties;

  return (
    <header className={`section-head ${className}`.trim()}>
      <div className="section-head__row">
        <p className="section-head__kicker">
          {index ? (
            <span className="section-head__index" aria-hidden="true">
              {index}
            </span>
          ) : null}
          <span>{kicker}</span>
        </p>
        {aside}
      </div>
      <h2 id={id} className="section-head__title" style={style}>
        {title}
      </h2>
    </header>
  );
}
