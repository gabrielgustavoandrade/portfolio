/**
 * The trip home as one flight path, from the black hole to Madrid. Pure
 * geometry in document px (y down), tested in flight.test.ts.
 *
 * x is a function of y, so the path is a list of points the ship passes with
 * its nose straight down, eased in between. Scroll decides y.
 */

export interface Waypoint {
  y: number;
  x: number;
  /** Width of the drawn frame in px: small beside text, large in the open. */
  size: number;
  /** 1 in open space, where it spins freely; 0 beside text, booms tucked in. */
  free: number;
}

export interface FlightPlan {
  /** Sorted by y. The last one is where the glide starts. */
  points: Waypoint[];
  /** Touchdown. */
  pin: Waypoint;
  /** Viewport height and the last scroll position of the page. */
  vh: number;
  end: number;
  /** Where the ship waits in the hero, as a fraction of the viewport. */
  startAt: number;
  /** Extra size half way down the glide, px. */
  swell: number;
}

/** Beside the text the ship holds this height of the viewport. */
export const READ_AT = 0.6;
/** Touch down this many px before the very end of the page. */
const EARLY = 20;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Scroll range of the glide. */
export function glideRange(plan: FlightPlan): [number, number] {
  const to = Math.max(1, plan.end - EARLY);
  const turn = plan.points[plan.points.length - 1]?.y ?? 0;
  return [
    Math.max(0, Math.min(turn - plan.vh * READ_AT, to - plan.vh * 0.3)),
    to,
  ];
}

/** The ship's document y at a scroll position. Never goes backwards. */
export function yAt(scroll: number, plan: FlightPlan): number {
  const s = Math.max(0, scroll);
  const { vh, startAt, pin } = plan;
  const cruise = (v: number) =>
    v +
    vh *
      (READ_AT + (startAt - READ_AT) * (1 - smooth(clamp01(v / (vh * 0.6)))));
  const [from, to] = glideRange(plan);
  if (s <= from) return cruise(s);
  if (s >= to) return pin.y;
  // Cubic from cruise speed to almost standing still.
  const h = to - from;
  const t = (s - from) / h;
  const y0 = cruise(from);
  const rise = pin.y - y0;
  const m0 = Math.min(h, rise * 2.4);
  const m1 = Math.min(h * 0.3, rise * 0.4);
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * y0 +
    (t3 - 2 * t2 + t) * m0 +
    (3 * t2 - 2 * t3) * pin.y +
    (t3 - t2) * m1
  );
}

/** Position and size on the path at document y. */
export function pointAt(y: number, plan: FlightPlan): Waypoint {
  const { points, pin } = plan;
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return pin;
  if (y <= first.y) return { ...first, y };
  if (y >= pin.y) return { ...pin };
  if (y >= last.y) {
    // The glide leaves the margin gently and comes in at an angle.
    const t = clamp01((y - last.y) / Math.max(1, pin.y - last.y));
    return {
      y: Math.min(y, pin.y),
      x: last.x + (pin.x - last.x) * t ** 1.9,
      // comes out large over the Earth, then sinks away toward the ground
      size:
        last.size +
        (pin.size - last.size) * t +
        // once it has moved in from the edge of the screen
        Math.sin(Math.PI * clamp01((t - 0.12) * 1.27)) * plan.swell,
      free: smooth(clamp01(t * 5)) * (1 - smooth(clamp01((t - 0.62) / 0.3))),
    };
  }
  let i = 0;
  while (y > points[i + 1].y) i += 1;
  const a = points[i];
  const b = points[i + 1];
  const t = smooth((y - a.y) / Math.max(1, b.y - a.y));
  return {
    y,
    x: a.x + (b.x - a.x) * t,
    size: a.size + (b.size - a.size) * t,
    free: a.free + (b.free - a.free) * t,
  };
}

/** Degrees for a ship drawn nose up; 180 is straight down the page. */
export function headingAt(y: number, plan: FlightPlan): number {
  const d = 6;
  const a = pointAt(Math.min(y, plan.pin.y - d) - d, plan);
  const b = pointAt(Math.min(y, plan.pin.y - d) + d, plan);
  return (Math.atan2(b.x - a.x, -(b.y - a.y)) * 180) / Math.PI + 0;
}

export interface Landing {
  /** Degrees added to the heading: half a turn, then upright. */
  heading: number;
  /** Braking burn, 0..1. */
  burn: number;
}

/**
 * The last part of the glide: it turns its engine to the ground, brakes, and
 * settles with the dish up. Null before that.
 */
export function landingAt(y: number, plan: FlightPlan): Landing | null {
  const last = plan.points[plan.points.length - 1];
  if (!last || y <= last.y) return null;
  const t = clamp01((y - last.y) / Math.max(1, plan.pin.y - last.y));
  if (t < 0.4) return null;
  const flip = smooth(clamp01((t - 0.4) / 0.3));
  const from = headingAt(y, plan);
  return {
    heading: from + (360 - from) * flip,
    burn:
      smooth(clamp01((t - 0.66) / 0.1)) * (1 - clamp01((t - 0.985) / 0.015)),
  };
}

/** The trail behind the ship, `length` px of page, in viewport px. */
export function trailPath(
  y: number,
  length: number,
  scroll: number,
  plan: FlightPlan,
): string {
  const top = Math.max(plan.points[0]?.y ?? 0, y - length);
  if (y - top < 2) return '';
  const n = 120;
  let d = '';
  for (let i = 0; i <= n; i += 1) {
    const p = pointAt(top + ((y - top) * i) / n, plan);
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${(p.y - scroll).toFixed(1)}`;
  }
  return d;
}

type Rgb = readonly [number, number, number];
const TRAIL: ReadonlyArray<readonly [number, Rgb]> = [
  [0, [255, 176, 74]],
  [0.5, [255, 227, 176]],
  [0.72, [159, 192, 255]],
  [0.93, [120, 176, 255]],
  [1, [255, 200, 120]],
];

/** Trail colour along the trip (0..1): amber, bone, blue, home lights. */
export function trailColor(t: number): string {
  const p = clamp01(t);
  let i = 0;
  while (i < TRAIL.length - 2 && p > TRAIL[i + 1][0]) i += 1;
  const [ta, a] = TRAIL[i];
  const [tb, b] = TRAIL[i + 1];
  const f = (p - ta) / (tb - ta);
  const c = a.map((v, k) => Math.round(v + (b[k] - v) * f));
  return `rgb(${c.join(' ')})`;
}
