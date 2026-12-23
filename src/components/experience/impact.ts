/**
 * Pure geometry + particle maths for the Experience approach: the trajectory
 * ends on the planet's limb and a fiery burst sprays from that point.
 * Coordinates are CSS px, y down.
 */

export interface Vec {
  x: number;
  y: number;
}

export interface Rim {
  /** Point on the rim. */
  x: number;
  y: number;
  /** Unit vector pointing away from the planet centre. */
  nx: number;
  ny: number;
  /** Unit tangent along the limb, pointing up and to the right. */
  tx: number;
  ty: number;
}

/**
 * The point where the rim circle (centre `cx, cy`, radius `r`) crosses the
 * horizontal line `y = targetY`, on its left side (the side the trajectory
 * arrives from). The target is clamped so the point always exists.
 */
export function rimAtY(
  cx: number,
  cy: number,
  r: number,
  targetY: number,
): Rim {
  const s = Math.max(-0.995, Math.min(0.2, (targetY - cy) / (r || 1)));
  const c = -Math.sqrt(1 - s * s);
  const nx = c;
  const ny = s;
  // Perpendicular to the normal; flip so it heads up/right along the limb.
  let tx = -ny;
  let ty = nx;
  if (tx < 0 || (tx === 0 && ty > 0)) {
    tx = -tx;
    ty = -ty;
  }
  return { x: cx + nx * r, y: cy + ny * r, nx, ny, tx, ty };
}

/** Cubic path: straight drop from the rail end, bending into the impact. */
export function curvePath(ex: number, ey: number) {
  const x = Math.max(ex, 1);
  const y = Math.max(ey, 1);
  return `M0 0 C0 ${(y * 0.72).toFixed(1)} ${(x * 0.2).toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
}

/** Draw progress: leaves quickly, then slows into the planet. */
export function approachEase(p: number) {
  const c = p < 0 ? 0 : p > 1 ? 1 : p;
  return 1 - (1 - c) ** 1.55;
}

/** Hysteresis so scroll jitter around the threshold cannot retrigger. */
export function impactReached(d: number, was: boolean) {
  return was ? d >= 0.9 : d >= 0.98;
}

export type ParticleKind = 'spark' | 'ember' | 'plume';

export interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  drag: number;
  /** Acceleration toward the planet (px/s^2), curves debris along the limb. */
  pull: number;
  nx: number;
  ny: number;
}

type Rng = () => number;

/** Spray from the origin: tangent to the limb, biased away from the planet. */
export function spawnBurst(rim: Rim, rnd: Rng, scale = 1): Particle[] {
  const out: Particle[] = [];
  const dir = (spread: number, along: number) => {
    // `along` in -1..1: where on the tangent line; `spread` adds outward lift.
    const sign = along < 0 ? -1 : 1;
    const lift = spread * (0.15 + rnd() * 0.85);
    const dx = rim.tx * sign * (0.55 + rnd() * 0.45) + rim.nx * lift;
    const dy = rim.ty * sign * (0.55 + rnd() * 0.45) + rim.ny * lift;
    const m = Math.hypot(dx, dy) || 1;
    return { x: dx / m, y: dy / m };
  };
  const base = { x: 0, y: 0, age: 0, nx: rim.nx, ny: rim.ny };
  const sparks = Math.round(34 * scale);
  for (let i = 0; i < sparks; i += 1) {
    const d = dir(0.9, rnd() - 0.4);
    const v = 150 + rnd() * 330;
    out.push({
      ...base,
      kind: 'spark',
      vx: d.x * v,
      vy: d.y * v,
      life: 0.4 + rnd() * 0.6,
      size: 1.1 + rnd() * 1.6,
      drag: 1.7,
      pull: 40,
    });
  }
  const embers = Math.round(22 * scale);
  for (let i = 0; i < embers; i += 1) {
    const d = dir(1.2, rnd() - 0.45);
    const v = 28 + rnd() * 120;
    out.push({
      ...base,
      kind: 'ember',
      vx: d.x * v,
      vy: d.y * v,
      life: 1.3 + rnd() * 1.4,
      size: 1.2 + rnd() * 1.9,
      drag: 0.7,
      pull: 70,
    });
  }
  const puffs = Math.round(14 * scale);
  for (let i = 0; i < puffs; i += 1) {
    const d = dir(1.4, rnd() - 0.5);
    const v = 14 + rnd() * 70;
    out.push({
      ...base,
      kind: 'plume',
      vx: d.x * v,
      vy: d.y * v,
      life: 0.8 + rnd() * 0.8,
      size: 14 + rnd() * 18,
      drag: 1.2,
      pull: 0,
    });
  }
  return out;
}

/** Advance in place; returns the survivors. */
export function stepParticles(list: Particle[], dt: number): Particle[] {
  const out: Particle[] = [];
  for (const p of list) {
    p.age += dt;
    if (p.age >= p.life) continue;
    const k = Math.exp(-p.drag * dt);
    p.vx = p.vx * k - p.nx * p.pull * dt;
    p.vy = p.vy * k - p.ny * p.pull * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    out.push(p);
  }
  return out;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Hot white -> amber -> deep red as a particle ages (t 0..1). */
export function heat(t: number): [number, number, number] {
  if (t < 0.25) {
    const k = t / 0.25;
    return [255, mix(250, 190, k), mix(225, 90, k)];
  }
  const k = Math.min(1, (t - 0.25) / 0.75);
  return [mix(255, 190, k), mix(190, 50, k), mix(90, 10, k)];
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  list: Particle[],
  ox: number,
  oy: number,
  w: number,
  h: number,
) {
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  for (const p of list) {
    const t = p.age / p.life;
    const [r, g, b] = heat(t);
    const x = ox + p.x;
    const y = oy + p.y;
    if (p.kind === 'plume') {
      const rad = p.size * (0.6 + t * 1.6);
      const a = (1 - t) ** 1.6 * 0.5;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, `rgba(${r | 0},${g | 0},${b | 0},${a})`);
      grad.addColorStop(1, `rgba(${r | 0},${(g * 0.4) | 0},0,0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    } else if (p.kind === 'spark') {
      const a = 1 - t ** 2;
      ctx.strokeStyle = `rgba(${r | 0},${g | 0},${b | 0},${a})`;
      ctx.lineWidth = p.size * (1 - t * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - p.vx * 0.045, y - p.vy * 0.045);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else {
      const flick = 0.75 + 0.25 * Math.sin(p.age * 40 + p.size * 9);
      const a = (1 - t) ** 1.2 * flick;
      const rad = p.size * 4;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, `rgba(255,${(g + 40) | 0},${b | 0},${a})`);
      grad.addColorStop(0.35, `rgba(${r | 0},${g | 0},${b | 0},${a * 0.6})`);
      grad.addColorStop(1, `rgba(${r | 0},${(g * 0.5) | 0},0,0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}
