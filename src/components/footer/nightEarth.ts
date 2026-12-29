/**
 * Geometry of the footer Earth: one orthographic projection shared by the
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
  /** Where the Madrid callout leader ends, and where the label text starts. */
  leader: { x: number; y: number; labelX: number };
  /** Dawn glow: angle on the limb (degrees clockwise from up) and radius. */
  dawn: { angle: number; radius: number };
  still: Still;
};

/*
  Both framings look from slightly south of the equator, so Iberia sits near
  the limb (the way it does in an orbital photograph) and the limb arcs across
  the top of the band while Spain stays large.
*/
export const DESKTOP: Framing = {
  view: {
    lat0: -12,
    lon0: 4,
    roll: 0,
    cx: 800,
    cy: 1407,
    r: 1400,
    w: 1600,
    h: 500,
  },
  leader: { x: 722, y: 392, labelX: 738 },
  dawn: { angle: 27.1, radius: 340 },
  still: {
    src: '/deep/earth-night-desk.webp',
    width: 3300,
    height: 1400,
    scale: 2,
    x: 50,
    y: 200,
  },
};

export const PHONE: Framing = {
  view: {
    lat0: -12,
    lon0: 0,
    roll: 0,
    cx: 260,
    cy: 914,
    r: 900,
    w: 520,
    h: 320,
  },
  leader: { x: 240, y: 276, labelX: 250 },
  dawn: { angle: 11.3, radius: 210 },
  still: {
    src: '/deep/earth-night-phone.webp',
    width: 1690,
    height: 1680,
    scale: 3,
    x: 65,
    y: 300,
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
