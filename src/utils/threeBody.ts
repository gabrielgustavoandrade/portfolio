import type { ThreeBodyMode } from '../i18n/messages';

/** Pure planar three-body physics. G = 1, no DOM. */

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  m: number;
}

/** Period of the Moore / Chenciner–Montgomery figure-eight (G = m = 1). */
export const FIGURE8_PERIOD = 6.32591398;
/** Period of the Lagrange triangle (side 1, m = 1): 2π / √3. */
export const LAGRANGE_PERIOD = (2 * Math.PI) / Math.sqrt(3);

const clone = (bodies: Body[]): Body[] => bodies.map((b) => ({ ...b }));

/** Move the centre of mass to the origin and the total momentum to zero. */
export function recenter(bodies: Body[]): void {
  let m = 0;
  let cx = 0;
  let cy = 0;
  let px = 0;
  let py = 0;
  for (const b of bodies) {
    m += b.m;
    cx += b.m * b.x;
    cy += b.m * b.y;
    px += b.m * b.vx;
    py += b.m * b.vy;
  }
  if (m === 0) return;
  for (const b of bodies) {
    b.x -= cx / m;
    b.y -= cy / m;
    b.vx -= px / m;
    b.vy -= py / m;
  }
}

export function kinetic(bodies: Body[]): number {
  let k = 0;
  for (const b of bodies) k += 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy);
  return k;
}

export function potential(bodies: Body[], softening = 0): number {
  const e2 = softening * softening;
  let u = 0;
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const dx = bodies[j].x - bodies[i].x;
      const dy = bodies[j].y - bodies[i].y;
      u -= (bodies[i].m * bodies[j].m) / Math.sqrt(dx * dx + dy * dy + e2);
    }
  }
  return u;
}

export function energy(bodies: Body[], softening = 0): number {
  return kinetic(bodies) + potential(bodies, softening);
}

export function presets(mode: ThreeBodyMode): Body[] {
  if (mode === 'figure8') {
    const x = 0.97000436;
    const y = 0.24308753;
    const v3x = -0.93240737;
    const v3y = -0.86473146;
    return [
      { x: -x, y, vx: -v3x / 2, vy: -v3y / 2, m: 1 },
      { x, y: -y, vx: -v3x / 2, vy: -v3y / 2, m: 1 },
      { x: 0, y: 0, vx: v3x, vy: v3y, m: 1 },
    ];
  }
  if (mode === 'lagrange') {
    const r = 1 / Math.sqrt(3);
    const omega = Math.sqrt(3); // sqrt(M / a^3), M = 3, a = 1
    return [0, 1, 2].map((i) => {
      const a = (i * 2 * Math.PI) / 3 + Math.PI / 2;
      return {
        x: r * Math.cos(a),
        y: r * Math.sin(a),
        vx: -omega * r * Math.sin(a),
        vy: omega * r * Math.cos(a),
        m: 1,
      };
    });
  }
  // Chaos: lopsided masses and positions, then scaled to a bound state.
  const bodies: Body[] = [
    { x: -0.9, y: 0.1, vx: 0.25, vy: -0.35, m: 1 },
    { x: 0.8, y: -0.2, vx: -0.1, vy: 0.4, m: 1.2 },
    { x: 0.1, y: 0.9, vx: -0.3, vy: -0.2, m: 0.8 },
  ];
  recenter(bodies);
  const k = kinetic(bodies);
  const target = 0.4 * -potential(bodies, 0.03);
  const s = k > 0 ? Math.sqrt(target / k) : 1;
  for (const b of bodies) {
    b.vx *= s;
    b.vy *= s;
  }
  return bodies;
}

/** Softening used by default for each mode. */
export const MODE_SOFTENING: Record<ThreeBodyMode, number> = {
  figure8: 0,
  lagrange: 0,
  chaos: 0.03,
};

/**
 * Accelerations (G = 1). A `pinned` body (being dragged) gets zero
 * acceleration but still pulls on the others.
 */
export function accelerations(
  bodies: Body[],
  softening = 0,
  pinned = -1,
): Array<[number, number]> {
  const e2 = softening * softening;
  const out: Array<[number, number]> = bodies.map(() => [0, 0]);
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const dx = bodies[j].x - bodies[i].x;
      const dy = bodies[j].y - bodies[i].y;
      const r2 = dx * dx + dy * dy + e2;
      const inv = 1 / (r2 * Math.sqrt(r2));
      out[i][0] += bodies[j].m * dx * inv;
      out[i][1] += bodies[j].m * dy * inv;
      out[j][0] -= bodies[i].m * dx * inv;
      out[j][1] -= bodies[i].m * dy * inv;
    }
  }
  if (pinned >= 0 && out[pinned]) {
    out[pinned][0] = 0;
    out[pinned][1] = 0;
  }
  return out;
}

/** One velocity-Verlet step (symplectic). Mutates `bodies`. */
export function step(
  bodies: Body[],
  dt: number,
  softening = 0,
  pinned = -1,
): void {
  const a0 = accelerations(bodies, softening, pinned);
  for (let i = 0; i < bodies.length; i++) {
    if (i === pinned) continue;
    const b = bodies[i];
    b.x += b.vx * dt + 0.5 * a0[i][0] * dt * dt;
    b.y += b.vy * dt + 0.5 * a0[i][1] * dt * dt;
  }
  const a1 = accelerations(bodies, softening, pinned);
  for (let i = 0; i < bodies.length; i++) {
    if (i === pinned) continue;
    const b = bodies[i];
    b.vx += 0.5 * (a0[i][0] + a1[i][0]) * dt;
    b.vy += 0.5 * (a0[i][1] + a1[i][1]) * dt;
  }
}

/** `substeps` Verlet steps of size `dt`. Mutates `bodies`. */
export function advance(
  bodies: Body[],
  dt: number,
  substeps: number,
  softening = 0,
  pinned = -1,
): void {
  for (let i = 0; i < substeps; i++) step(bodies, dt, softening, pinned);
}

/** Sample a path of `duration` sim time (for the reduced-motion static line). */
export function samplePath(
  mode: ThreeBodyMode,
  duration: number,
  dt = 5e-4,
  every = 20,
): Array<Array<[number, number]>> {
  const bodies = clone(presets(mode));
  const paths: Array<Array<[number, number]>> = bodies.map((b) => [[b.x, b.y]]);
  const n = Math.ceil(duration / dt);
  const soft = MODE_SOFTENING[mode];
  for (let s = 1; s <= n; s++) {
    step(bodies, dt, soft);
    if (s % every === 0 || s === n) {
      bodies.forEach((b, i) => {
        paths[i].push([b.x, b.y]);
      });
    }
  }
  return paths;
}
