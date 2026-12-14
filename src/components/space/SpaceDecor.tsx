import { GasGiant, IceMoon, RustWorld } from './Planets';
import './SpaceDecor.css';

export type DecorSpot = 'harness' | 'proof' | 'craft' | 'experience';

/**
 * Zero-height, aria-hidden wrapper dropped between sections. Its art is
 * absolutely positioned so it never changes layout; the wrapper clips
 * horizontally so edge-hugging bodies cannot cause sideways scroll.
 */
export function SpaceDecor({ at }: { at: DecorSpot }) {
  return (
    <div className={`space-decor space-decor--${at}`} aria-hidden="true">
      {at === 'harness' && (
        <>
          <img
            className="space-decor__galaxy"
            src="/space/galaxy-800.webp"
            srcSet="/space/galaxy-800.webp 800w, /space/galaxy-1600.webp 1600w"
            sizes="(max-width: 1024px) 260px, 1600px"
            alt=""
            width={1600}
            height={1600}
            loading="lazy"
            decoding="async"
          />
        </>
      )}
      {at === 'proof' && (
        <div className="space-decor__body space-decor__body--gas space-decor__body--desk">
          <GasGiant uid="ggd" />
        </div>
      )}
      {at === 'craft' && (
        <div className="space-decor__body space-decor__body--rust">
          <RustWorld />
        </div>
      )}
      {at === 'experience' && (
        <div className="space-decor__body space-decor__body--ice">
          <IceMoon />
        </div>
      )}
    </div>
  );
}
