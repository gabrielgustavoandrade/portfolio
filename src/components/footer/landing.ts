/**
 * The last leg of the trajectory: down the side of the footer, then a glide
 * over the limb to Madrid. Pure geometry in footer px, y down.
 */

export interface LandingGeometry {
  /** The line's x while it runs down the side. */
  x: number;
  /** Where it leaves the side and starts to glide. */
  turnY: number;
  /** Touchdown. */
  px: number;
  py: number;
}

/** Straight down, then one long glide that flattens before it touches down. */
export function landingPath({ x, turnY, px, py }: LandingGeometry): string {
  const h = py - turnY;
  const w = px - x;
  const n = (v: number) => v.toFixed(1);
  return `M${n(x)} 0V${n(turnY)}C${n(x)} ${n(turnY + h * 0.52)} ${n(x + w * 0.4)} ${n(turnY + h * 0.72)} ${n(px)} ${n(py)}`;
}

/**
 * How much of the line is drawn, px. `headY` is the reading line (the height
 * at which every other leg draws) in footer px; `endY` is where it stands at
 * the end of the page. The straight part follows it one to one, the glide
 * spends what is left and slows into the ground.
 */
export function drawnLength(
  headY: number,
  endY: number,
  turnY: number,
  total: number,
): number {
  if (headY <= 0) return 0;
  // a short page end must still leave some scroll for the glide
  const turn = Math.min(turnY, endY * 0.6);
  if (headY <= turn) return (headY / turn) * turnY;
  const t = Math.min(1, (headY - turn) / Math.max(1, endY - turn));
  return turnY + (total - turnY) * (1 - (1 - t) ** 1.7);
}

/** Hysteresis, so jitter at the end of the page cannot land twice. */
export function hasLanded(drawn: number, total: number, was: boolean) {
  return drawn >= total * (was ? 0.93 : 0.995);
}
