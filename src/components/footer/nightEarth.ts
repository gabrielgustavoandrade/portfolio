/**
 * Geometry of the Earth at the end of the page: one orthographic projection shared by the
 * stills in public/deep (rendered with these same views, see scripts/earth)
 * and by what the page draws on top of them (Madrid, dawn, satellite). Pure,
 * no DOM access.
 */

export type LatLon = readonly [lat: number, lon: number];

export type View = {
  /** Latitude of the sub-viewer point (negative = looking from the south). */
  lat0: number;
  lon0: number;
  /** Screen roll in degrees, clockwise. */
  roll: number;
  /** Globe centre and radius in viewBox units (centre may be below the box). */
  cx: number;
  cy: number;
  r: number;
  /** viewBox size, used to drop geometry that cannot be seen. */
  w: number;
  h: number;
};

export type Projected = { x: number; y: number; visible: boolean };

const D = Math.PI / 180;
const round1 = (n: number) => Math.round(n * 10) / 10;

type Planar = { px: number; py: number; visible: boolean };

function planar(lat: number, lon: number, v: View): Planar {
  const phi = lat * D;
  const lam = (lon - v.lon0) * D;
  const phi0 = v.lat0 * D;
  const cosc =
    Math.sin(phi0) * Math.sin(phi) +
    Math.cos(phi0) * Math.cos(phi) * Math.cos(lam);
  return {
    px: Math.cos(phi) * Math.sin(lam),
    py:
      Math.cos(phi0) * Math.sin(phi) -
      Math.sin(phi0) * Math.cos(phi) * Math.cos(lam),
    visible: cosc > 0,
  };
}

function toScreen(px: number, py: number, v: View) {
  const rho = v.roll * D;
  const rx = px * Math.cos(rho) + py * Math.sin(rho);
  const ry = -px * Math.sin(rho) + py * Math.cos(rho);
  return { x: round1(v.cx + rx * v.r), y: round1(v.cy - ry * v.r) };
}

/** Orthographic projection of a lat/lon (degrees) into viewBox units. */
export function project(lat: number, lon: number, v: View): Projected {
  const p = planar(lat, lon, v);
  return { ...toScreen(p.px, p.py, v), visible: p.visible };
}

/** The one place on the map with a name. */
export const MADRID = { lat: 40.4168, lon: -3.7038 } as const;

/**
 * A still that carries a view: its file, its size in px, how many px one
 * viewBox unit takes, and where the viewBox origin falls in it.
 */
export type Still = {
  src: string;
  width: number;
  height: number;
  scale: number;
  x: number;
  y: number;
};

export type Framing = {
  view: View;
  /** Where the label hangs, from Madrid. */
  leader: { dx: number; dy: number };
  /** Dawn glow: angle on the limb (degrees clockwise from up) and radius. */
  dawn: { angle: number; radius: number };
  still: Still;
};

/*
  Both framings look from near the equator, so Europe sits between the limb
  and the bottom of the frame: night over Iberia, sunrise far to the right.
*/
export const DESKTOP: Framing = {
  view: {
    lat0: -2,
    lon0: 7,
    roll: -6,
    cx: 800,
    cy: 1214,
    r: 1200,
    w: 1600,
    h: 640,
  },
  leader: { dx: 34, dy: 56 },
  dawn: { angle: 27.6, radius: 330 },
  still: {
    src: '/deep/earth-home-desk.webp',
    width: 2592,
    height: 1584,
    scale: 1.6,
    x: 16,
    y: 400,
  },
};

export const PHONE: Framing = {
  view: {
    lat0: 5,
    lon0: 0,
    roll: -4,
    cx: 260,
    cy: 716,
    r: 702,
    w: 520,
    h: 560,
  },
  leader: { dx: 30, dy: 62 },
  dawn: { angle: 17.5, radius: 190 },
  still: {
    src: '/deep/earth-home-phone.webp',
    width: 1206,
    height: 2070,
    scale: 2.25,
    x: 18,
    y: 495,
  },
};

/**
 * Percent-of-frame geometry for the layers that turn about the globe centre
 * (ground tilt, satellite): the centre as a CSS transform-origin, the
 * satellite's height above the limb, and the sweep (degrees either side of
 * straight up) that carries it just past both frame edges.
 */
export function pivot(view: View, altitude = 14) {
  const pct = (n: number) => `${(Math.round(n * 1000) / 1000).toString()}%`;
  const orbitR = view.r + altitude;
  const half = Math.asin(Math.min(1, view.w / 2 / orbitR)) / D;
  return {
    cx: pct((view.cx / view.w) * 100),
    cy: pct((view.cy / view.h) * 100),
    satY: pct(((view.cy - orbitR) / view.h) * 100),
    sweep: `${Math.round((half + 3) * 10) / 10}deg`,
  };
}

/** Point on the globe's limb at `angle` degrees clockwise from straight up. */
export function limbPoint(view: View, angle: number) {
  const a = angle * D;
  return {
    x: round1(view.cx + view.r * Math.sin(a)),
    y: round1(view.cy - view.r * Math.cos(a)),
  };
}

/** The still's box as percentages of the frame, so both register exactly. */
export function stillBox({ view, still }: Framing) {
  const pct = (n: number) => `${(Math.round(n * 1000) / 1000).toString()}%`;
  return {
    left: pct((-still.x / still.scale / view.w) * 100),
    top: pct((-still.y / still.scale / view.h) * 100),
    width: pct((still.width / still.scale / view.w) * 100),
  };
}
