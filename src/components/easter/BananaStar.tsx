import type { CSSProperties } from 'react';

// STUB — replaced by the easter-egg agent. Keep the export name and props.
export function BananaStar({
  className = '',
  style,
}: {
  className?: string;
  /** Position inside the (position: relative) starfield parent. */
  style?: CSSProperties;
}) {
  return (
    <button
      type="button"
      className={`egg-banana ${className}`.trim()}
      style={style}
      data-easter="banana"
      aria-label="A small yellow star"
    />
  );
}
