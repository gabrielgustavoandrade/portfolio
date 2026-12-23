import { useEffect, useRef } from 'react';
import { addLegTarget } from '../../utils/scrollDriver';
import './JourneySky.css';

/**
 * STUB (coordinator). Builder A replaces the internals: one sticky 2D canvas
 * behind every section and the footer (stars, streaks, ripple, embers,
 * shooting stars) plus the `--leg`-driven light layers. Contract:
 * - root `.voyage__sky` is the first child of `.voyage`; it must not change
 *   document height (sticky, 100lvh, margin-bottom -100lvh).
 * - receives `--leg` via addLegTarget.
 * - sets `data-sky="on"` on `.voyage` once the first frame is drawn.
 */
export function JourneySky() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    return addLegTarget(root);
  }, []);

  return (
    <div ref={rootRef} className="voyage__sky" aria-hidden="true">
      <div className="sky__ember" />
      <div className="sky__earthshine" />
    </div>
  );
}
