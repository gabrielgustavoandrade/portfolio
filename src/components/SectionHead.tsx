import { type ReactNode, useRef } from 'react';
import { useInView } from '../hooks/useInView';
import { useRevealSkip } from '../hooks/useRevealSkip';

interface SectionHeadProps {
  /** Id of the h2; the section points at it with aria-labelledby. */
  id: string;
  /** The h2 text: the region name. */
  label: string;
  /**
   * `chapter`: the h2 is the big display line.
   * `project`: the children (an h3, optionally with a badge) take the big
   * style and the h2 becomes a small label at the right.
   */
  variant?: 'chapter' | 'project';
  skip?: boolean;
  children?: ReactNode;
}

/** `<span class="mask">` pair: clips a line so it can rise into place. */
export function Mask({ children }: { children: ReactNode }) {
  return (
    <span className="mask">
      <span className="mask__inner">{children}</span>
    </span>
  );
}

/**
 * Hairline plus the section's one big line. Reveals once on entry; the
 * markup is rendered here (never split at runtime) so React owns the text.
 */
export function SectionHead({
  id,
  label,
  variant = 'chapter',
  skip: reducedMotion = false,
  children,
}: SectionHeadProps) {
  const ref = useRef<HTMLElement>(null);
  const skip = useRevealSkip(reducedMotion);
  const inView = useInView(ref, { skip, threshold: 0.4 });

  return (
    <header
      ref={ref}
      className={`section__head section__head--${variant}${inView ? ' is-in' : ''}`}
    >
      <span className="section__rule" aria-hidden="true" />
      {variant === 'chapter' ? (
        <h2 id={id} className="section__label">
          <Mask>{label}</Mask>
        </h2>
      ) : (
        <>
          <h2 id={id} className="section__label section__label--side">
            <span className="section__label-text">{label}</span>
          </h2>
          {children}
        </>
      )}
    </header>
  );
}
