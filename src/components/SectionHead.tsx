import type { CSSProperties, ReactNode } from 'react';

/**
 * Rough advance widths (em) of Archivo Black at 125% width, uppercase.
 * Only used to fit the longest word of a title to the measure.
 */
const WIDE: Record<string, number> = { M: 1.04, W: 1.26, Q: 0.9, O: 0.9 };
const NARROW: Record<string, number> = { I: 0.4, J: 0.66, L: 0.74, T: 0.76 };

/** Width (em) of the widest word in `title`, plus a little air. */
export function fitWidth(title: string) {
  const words = title.toUpperCase().split(/\s+/).filter(Boolean);
  const width = (word: string) =>
    Array.from(word).reduce(
      (sum, ch) => sum + (WIDE[ch] ?? NARROW[ch] ?? 0.84),
      0,
    );
  return Math.max(4, ...words.map(width)) + 0.1;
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
