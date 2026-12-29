/**
 * Pure simulation for the JourneySky canvas. No DOM, no canvas, no globals:
 * everything is seeded or takes its inputs as arguments, so it is unit-tested
 * in journeySky.test.ts. Star state lives in typed arrays (no per-frame
 * allocations in the hot loops).
 */

export type Rgb = readonly [number, number, number];

export const BONE: Rgb = [243, 235, 216]; // #f3ebd8
export const AMBER: Rgb = [255, 176, 74]; // #ffb04a
export const EARTH_BLUE: Rgb = [159, 192, 255]; // #9fc0ff

export const SEED = 0x6d617721;
export const PHONE_MAX_WIDTH = 600;
export const PHONE_STARS = 110;
export const MAX_STARS = 300;

/** Scroll parallax per depth layer (far, mid, near), fraction of scrollY. */
export const PARALLAX = [0.04, 0.1, 0.22] as const;
/** Streak length per px/s of scroll velocity, per layer. */
export const STREAK_PER_SPEED = [0.008, 0.02, 0.04] as const;
export const MAX_STREAK = 28;

export const SPRING_K = 26;
export const SPRING_C = 6.4;
export const RIPPLE_RADIUS = 150;
export const RIPPLE_PUSH = 9;
export const RIPPLE_MS = 700;
/**
 * Initial outward velocity (px/s) that peaks at RIPPLE_PUSH px for the spring
 * above (underdamped: peak = v0 / wd * e^(-s*tp) * sin(wd*tp) ~= 0.0955 * v0).
 */
export const RIPPLE_IMPULSE = RIPPLE_PUSH / 0.0955;

export const EMBER_COUNT = 14;
/** Legs: 0 Work, 1 Platform, 2 Harness, 3 Experience, 4 About, 5 Contact, 6 footer. */
export const EMBER_END_LEG = 1.6;
/** Photon colour is fully bone from this leg (between Harness and Experience). */
export const BONE_LEG = 2.5;
export const SHOOT_FAST_SCROLL = 600;

export const IGNORE_SELECTOR =
  'a, button, input, textarea, select, label, [role="dialog"], [data-easter]';

const clamp = (v: number, lo: number, hi: number) =>
  v < lo ? lo : v > hi ? hi : v;
export const clamp01 = (v: number) => clamp(v, 0, 1);

/** Seeded RNG (mulberry32): same seed, same sequence. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Star budget for a viewport (CSS px): 110 on phones, up to 300 on desktop. */
export function starCountFor(width: number, height: number) {
  if (width < PHONE_MAX_WIDTH) return PHONE_STARS;
  return clamp(Math.round((width * height) / 6500), 140, MAX_STARS);
}

export interface StarField {
  count: number;
  /** Normalised 0..1 resting position. */
  x: Float32Array;
  y: Float32Array;
  /** Depth layer: 0 far, 1 mid, 2 near. */
  layer: Uint8Array;
  /** CSS px. */
  size: Float32Array;
  /** Peak alpha. */
  base: Float32Array;
  phase: Float32Array;
  speed: Float32Array;
  /** 1 = sharp scintillator. */
  scint: Uint8Array;
  /** 0 bone, 1 amber. */
  tint: Uint8Array;
}

/**
 * Deterministic star field. Generated sequentially, so a smaller count is
 * always a prefix of a larger one (resizing keeps the sky recognisable).
 */
export function makeStars(count: number, seed = SEED): StarField {
  const rnd = mulberry32(seed);
  const f: StarField = {
    count,
    x: new Float32Array(count),
    y: new Float32Array(count),
    layer: new Uint8Array(count),
    size: new Float32Array(count),
    base: new Float32Array(count),
    phase: new Float32Array(count),
    speed: new Float32Array(count),
    scint: new Uint8Array(count),
    tint: new Uint8Array(count),
  };
  for (let i = 0; i < count; i += 1) {
    f.x[i] = rnd();
    f.y[i] = rnd();
    const d = rnd();
    const layer = d < 0.5 ? 0 : d < 0.82 ? 1 : 2;
    f.layer[i] = layer;
    const r = rnd();
    f.size[i] =
      layer === 0 ? 0.6 + r * 0.4 : layer === 1 ? 0.9 + r * 0.6 : 1.3 + r * 0.7;
    const a = rnd();
    f.base[i] =
      layer === 0
        ? 0.35 + a * 0.15
        : layer === 1
          ? 0.5 + a * 0.2
          : 0.7 + a * 0.2;
    f.phase[i] = rnd() * Math.PI * 2;
    const s = rnd();
    const scint = rnd() < 0.08 ? 1 : 0;
    f.scint[i] = scint;
    f.speed[i] = scint ? 3 + s * 4 : 0.6 + s * 2.2;
    f.tint[i] = rnd() < 0.28 ? 1 : 0;
  }
  return f;
}

/** Wrap `y` into [0, h). */
export function wrap(y: number, h: number) {
  if (h <= 0) return 0;
  const m = y % h;
  return m < 0 ? m + h : m;
}

/** Twinkle multiplier 0..1: soft sine for most stars, sharp spikes for scintillators. */
export function twinkle(
  t: number,
  phase: number,
  speed: number,
  scint: number,
) {
  const s = Math.sin(t * speed + phase);
  if (scint) {
    const v = s > 0 ? s : 0;
    const v2 = v * v;
    const v4 = v2 * v2;
    return 0.22 + 0.78 * v4 * v4;
  }
  return 0.62 + 0.38 * s;
}

/** Stars thin toward the bottom of the viewport from leg 4, About (alpha multiplier). */
export function thinning(leg: number, yFrac: number) {
  const amount = clamp01(leg - 4);
  if (amount <= 0) return 1;
  return 1 - amount * 0.85 * clamp01((yFrac - 0.3) / 0.7);
}

/** Streak length (CSS px) for a scroll speed (px/s, any sign) on a layer factor. */
export function streakLength(velocity: number, factor: number) {
  const len = Math.abs(velocity) * factor;
  return len > MAX_STREAK ? MAX_STREAK : len;
}

/**
 * Smoothed scroll speed used for streaks: snaps up instantly, eases back to 0
 * (about 250 ms to a dot together with the driver's own velocity decay).
 */
export function easeStreak(current: number, target: number, dt: number) {
  if (target >= current) return target;
  return current + (target - current) * (1 - Math.exp(-dt / 0.07));
}

/**
 * Photon / ripple colour for a leg: amber (0, Work) > dark amber (1, Platform)
 * > warm bone (2, Harness) > bone (2.5-3, into Experience) > earth blue (5+,
 * Contact and the footer).
 */
export function photonColor(leg: number, out: number[]) {
  let from: Rgb;
  let to: Rgb;
  let k: number;
  if (leg <= BONE_LEG) {
    from = AMBER;
    to = BONE;
    k = clamp01(leg / BONE_LEG);
  } else if (leg < 3) {
    from = BONE;
    to = BONE;
    k = 0;
  } else {
    from = BONE;
    to = EARTH_BLUE;
    k = clamp01((leg - 3) / 2);
  }
  out[0] = Math.round(from[0] + (to[0] - from[0]) * k);
  out[1] = Math.round(from[1] + (to[1] - from[1]) * k);
  out[2] = Math.round(from[2] + (to[2] - from[2]) * k);
  return out;
}

/** Semi-implicit Euler step of x'' = -k x - c x'. Returns the new [x, v]. */
export function springStep(
  x: number,
  v: number,
  dt: number,
  k = SPRING_K,
  c = SPRING_C,
): [number, number] {
  const nv = v + (-k * x - c * v) * dt;
  return [x + nv * dt, nv];
}

const SUBSTEP = 1 / 120;

/** In-place spring step of every offset in `pos` / `vel` (length `n`). */
export function springStepAll(
  pos: Float32Array,
  vel: Float32Array,
  n: number,
  dt: number,
) {
  const steps = Math.max(1, Math.ceil(dt / SUBSTEP));
  const h = dt / steps;
  for (let s = 0; s < steps; s += 1) {
    for (let i = 0; i < n; i += 1) {
      const nv = vel[i] + (-SPRING_K * pos[i] - SPRING_C * vel[i]) * h;
      vel[i] = nv;
      pos[i] += nv * h;
    }
  }
}

/** Outward impulse (px/s) for a star `dist` px from a tap; 0 outside the radius. */
export function rippleImpulse(dist: number, radius = RIPPLE_RADIUS) {
  if (dist >= radius) return 0;
  return RIPPLE_IMPULSE * (1 - dist / radius);
}

/**
 * Give every star within `radius` of (tx, ty) an outward velocity impulse.
 * `sx`/`sy` are the stars' current screen positions. Returns how many moved.
 */
export function applyRipple(
  sx: Float32Array,
  sy: Float32Array,
  vx: Float32Array,
  vy: Float32Array,
  n: number,
  tx: number,
  ty: number,
  radius = RIPPLE_RADIUS,
) {
  let moved = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = sx[i] - tx;
    const dy = sy[i] - ty;
    const d2 = dx * dx + dy * dy;
    if (d2 >= radius * radius) continue;
    const d = Math.sqrt(d2);
    const imp = rippleImpulse(d, radius);
    if (d < 0.5) vx[i] += imp;
    else {
      vx[i] += (dx / d) * imp;
      vy[i] += (dy / d) * imp;
    }
    moved += 1;
  }
  return moved;
}

/** Ring radius and alpha for a ripple of `age` seconds (0 alpha once finished). */
export function rippleRing(age: number) {
  const k = clamp01(age / (RIPPLE_MS / 1000));
  const e = 1 - (1 - k) * (1 - k) * (1 - k);
  return { radius: RIPPLE_RADIUS * e, alpha: (1 - k) * 0.6 };
}

/* ------------------------------ embers ------------------------------ */

export interface Embers {
  /** Progress 0..1 of each ember's life. */
  p: Float32Array;
  rate: Float32Array;
  /** Normalised spawn point (upper right) and drift vector (toward lower left). */
  ox: Float32Array;
  oy: Float32Array;
  dx: Float32Array;
  dy: Float32Array;
  size: Float32Array;
}

function respawnEmber(e: Embers, i: number, rnd: () => number, fresh: boolean) {
  e.p[i] = fresh ? rnd() : 0;
  e.rate[i] = 1 / (6 + rnd() * 7);
  e.ox[i] = 0.62 + rnd() * 0.45;
  e.oy[i] = -0.08 + rnd() * 0.42;
  e.dx[i] = -(0.18 + rnd() * 0.3);
  e.dy[i] = 0.12 + rnd() * 0.3;
  e.size[i] = 0.5 + rnd() * 0.9;
}

export function makeEmbers(seed = SEED ^ 0x9e3779b9): Embers {
  const rnd = mulberry32(seed);
  const e: Embers = {
    p: new Float32Array(EMBER_COUNT),
    rate: new Float32Array(EMBER_COUNT),
    ox: new Float32Array(EMBER_COUNT),
    oy: new Float32Array(EMBER_COUNT),
    dx: new Float32Array(EMBER_COUNT),
    dy: new Float32Array(EMBER_COUNT),
    size: new Float32Array(EMBER_COUNT),
  };
  for (let i = 0; i < EMBER_COUNT; i += 1) respawnEmber(e, i, rnd, true);
  return e;
}

export function stepEmbers(e: Embers, dt: number, rnd: () => number) {
  for (let i = 0; i < EMBER_COUNT; i += 1) {
    e.p[i] += e.rate[i] * dt;
    if (e.p[i] >= 1) respawnEmber(e, i, rnd, false);
  }
}

/** Share of embers alive at a leg: 1 at leg 0 (Work), 0 from leg 1.6 (past Platform). */
export function emberAmount(leg: number) {
  return clamp01(1 - leg / EMBER_END_LEG);
}

/** Alpha of one ember at life progress `p` (fade in, then out). */
export function emberAlpha(p: number) {
  return Math.sin(Math.PI * clamp01(p)) * 0.85;
}

/* --------------------------- shooting star --------------------------- */

export interface Shooter {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  len: number;
}

export function makeShooter(): Shooter {
  return {
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    age: 0,
    life: 0.8,
    len: 110,
  };
}

/** Next shooting star in 7-12 s. */
export function shootDelay(rnd: () => number) {
  return 7 + rnd() * 5;
}

/**
 * Shooting stars only cross legs 1.5-4 (Harness to Experience): the Platform
 * schematic keeps a calm sky, deep space gets the streaks.
 */
export function shootZone(leg: number) {
  return leg >= 1.5 && leg < 4;
}

export function spawnShooter(
  s: Shooter,
  w: number,
  h: number,
  rnd: () => number,
) {
  const dir = rnd() < 0.5 ? -1 : 1;
  const speed = 760 + rnd() * 240;
  const angle = 0.42 + rnd() * 0.25; // radians below horizontal
  s.active = true;
  s.age = 0;
  s.life = 0.75 + rnd() * 0.2;
  s.len = 90 + rnd() * 50;
  s.vx = Math.cos(angle) * speed * dir;
  s.vy = Math.sin(angle) * speed;
  s.x = dir > 0 ? w * (0.05 + rnd() * 0.4) : w * (0.55 + rnd() * 0.4);
  s.y = h * (0.04 + rnd() * 0.3);
}

export function stepShooter(s: Shooter, dt: number) {
  if (!s.active) return;
  s.age += dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.age >= s.life) s.active = false;
}

/** Brightness envelope of a shooting star at `age` of `life`. */
export function shooterAlpha(age: number, life: number) {
  const k = clamp01(age / life);
  return Math.sin(Math.PI * k) * 0.95;
}

/** True if a pointer target should not disturb the sky. */
export function isIgnoredTarget(target: EventTarget | null) {
  const el = target as { closest?: (s: string) => unknown } | null;
  return Boolean(
    el && typeof el.closest === 'function' && el.closest(IGNORE_SELECTOR),
  );
}
