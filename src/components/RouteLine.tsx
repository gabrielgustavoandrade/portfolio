import { useRef } from 'react';
import { useScrollProgress } from '../hooks/useScrollProgress';
import './RouteLine.css';

/**
 * The trajectory between Experience and the landing: a hairline beside the
 * text, as tall as its section, drawn at the same height of the viewport as
 * every other leg so it reads as one line. Two composited transforms, no SVG.
 */
export function RouteLine({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollProgress(ref, { mode: { anchor: 0.6 }, skip: reducedMotion });
  return (
    <div className="route" ref={ref} aria-hidden="true">
      <span className="route__lit" />
      <span className="route__carrier">
        <span className="route__head" />
      </span>
    </div>
  );
}
