/**
 * Procedural night Earth: pure geometry and data, no DOM access.
 * An orthographic projection, hand-entered simplified coastlines and a
 * deterministic set of city and town lights. Everything is a function of
 * the view, so SSR and the browser produce identical markup.
 */
import { mulberry } from '../../utils/stars';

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
const fmt = (n: number) => String(round1(n));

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

/** Like `project`, but far-side points are pushed onto the limb. */
export function projectClamped(lat: number, lon: number, v: View): Projected {
  const p = planar(lat, lon, v);
  if (p.visible) return { ...toScreen(p.px, p.py, v), visible: true };
  const len = Math.hypot(p.px, p.py) || 1;
  return { ...toScreen(p.px / len, p.py / len, v), visible: false };
}

export function bounds(points: readonly LatLon[]) {
  let minLat = 90;
  let maxLat = -90;
  let minLon = 180;
  let maxLon = -180;
  for (const [lat, lon] of points) {
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
    minLon = Math.min(minLon, lon);
    maxLon = Math.max(maxLon, lon);
  }
  return { minLat, maxLat, minLon, maxLon };
}

/** Planar point-in-polygon in lat/lon space (fine at this scale). */
export function inPolygon(lat: number, lon: number, poly: readonly LatLon[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    if (
      yi > lat !== yj > lat &&
      lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** SVG path `d` from screen points: "M x y x y ... Z". */
export function pathD(
  points: readonly { x: number; y: number }[],
  close = true,
) {
  if (points.length === 0) return '';
  const body = points.map((p) => `${fmt(p.x)} ${fmt(p.y)}`).join(' ');
  return `M${body}${close ? 'Z' : ''}`;
}

/** A run of tiny round dots as one path: pair with stroke-linecap="round". */
export function dotsD(points: readonly { x: number; y: number }[]) {
  return points.map((p) => `M${fmt(p.x)} ${fmt(p.y)}h0`).join('');
}

// ---------------------------------------------------------------- coastlines

export type Region = { id: string; name: string; points: readonly LatLon[] };

export const REGIONS: readonly Region[] = [
  {
    id: 'iberia',
    name: 'Iberian Peninsula',
    points: [
      [42.9, -9.3],
      [43.4, -8.4],
      [43.8, -7.7],
      [43.55, -5.7],
      [43.45, -3.8],
      [43.4, -3.0],
      [43.35, -1.8],
      [42.8, -0.3],
      [42.7, 1.0],
      [42.45, 2.0],
      [42.45, 3.17],
      [42.32, 3.32],
      [41.8, 3.0],
      [41.4, 2.2],
      [41.1, 1.25],
      [40.7, 0.85],
      [40.35, 0.4],
      [39.45, -0.3],
      [38.7, 0.2],
      [38.3, -0.5],
      [37.6, -0.7],
      [36.8, -2.4],
      [36.7, -4.4],
      [36.1, -5.35],
      [36.0, -5.6],
      [36.5, -6.3],
      [37.2, -7.0],
      [37.0, -7.9],
      [37.0, -8.99],
      [37.95, -8.9],
      [38.78, -9.5],
      [39.35, -9.4],
      [40.15, -8.9],
      [40.65, -8.7],
      [41.15, -8.7],
      [41.9, -8.87],
      [42.2, -8.8],
    ],
  },
  {
    id: 'france',
    name: 'France',
    points: [
      [43.35, -1.78],
      [43.5, -1.55],
      [44.65, -1.2],
      [45.6, -1.1],
      [46.15, -1.2],
      [46.5, -1.8],
      [47.25, -2.2],
      [47.5, -3.1],
      [47.75, -3.4],
      [48.0, -4.7],
      [48.4, -4.5],
      [48.75, -4.0],
      [48.8, -3.4],
      [48.55, -2.7],
      [48.65, -2.0],
      [48.65, -1.5],
      [49.4, -1.15],
      [49.7, -1.95],
      [49.7, -1.25],
      [49.35, -0.3],
      [49.5, 0.1],
      [49.9, 1.1],
      [50.95, 1.85],
      [51.05, 2.4],
      [50.5, 3.6],
      [49.5, 5.8],
      [48.9, 8.2],
      [47.6, 7.6],
      [46.2, 6.1],
      [45.9, 7.0],
      [44.1, 7.6],
      [43.7, 7.3],
      [43.2, 6.65],
      [43.1, 5.9],
      [43.3, 5.35],
      [43.4, 4.7],
      [43.4, 3.7],
      [43.0, 3.1],
      [42.5, 3.1],
      [42.45, 2.0],
      [42.7, 1.0],
      [42.8, -0.3],
    ],
  },
  {
    id: 'britain',
    name: 'Great Britain',
    points: [
      [50.07, -5.7],
      [50.35, -4.1],
      [50.55, -2.4],
      [50.8, -0.1],
      [51.1, 1.3],
      [51.5, 0.9],
      [52.5, 1.7],
      [52.9, 0.4],
      [53.6, 0.1],
      [54.1, -0.1],
      [55.0, -1.4],
      [56.0, -3.0],
      [57.15, -2.05],
      [57.6, -3.8],
      [58.65, -3.0],
      [58.6, -5.0],
      [57.9, -5.2],
      [56.5, -5.9],
      [55.3, -5.7],
      [54.9, -5.0],
      [54.9, -3.5],
      [54.0, -3.0],
      [53.4, -3.1],
      [53.35, -4.5],
      [52.8, -4.5],
      [52.1, -4.8],
      [51.9, -5.3],
      [51.55, -3.8],
      [51.45, -2.7],
      [51.0, -4.5],
    ],
  },
  {
    id: 'ireland',
    name: 'Ireland',
    points: [
      [55.4, -7.3],
      [54.6, -5.7],
      [53.35, -6.1],
      [52.2, -6.35],
      [51.6, -8.2],
      [51.45, -9.8],
      [52.1, -10.3],
      [53.2, -9.3],
      [54.2, -10.0],
      [54.7, -8.5],
    ],
  },
  {
    id: 'italy',
    name: 'Italy',
    points: [
      [43.8, 7.5],
      [44.4, 8.9],
      [44.1, 9.8],
      [43.55, 10.3],
      [42.9, 10.5],
      [42.1, 11.8],
      [41.7, 12.3],
      [41.2, 13.5],
      [40.8, 14.2],
      [40.6, 14.8],
      [40.0, 15.3],
      [39.0, 16.0],
      [38.0, 15.65],
      [37.9, 16.05],
      [39.1, 17.1],
      [40.45, 17.2],
      [39.8, 18.35],
      [40.65, 17.95],
      [41.1, 16.9],
      [41.9, 16.2],
      [42.45, 14.2],
      [43.6, 13.5],
      [44.1, 12.5],
      [44.95, 12.5],
      [45.4, 12.35],
      [45.65, 13.75],
      [46.3, 13.5],
      [46.5, 10.5],
      [46.1, 8.9],
      [45.9, 7.0],
      [44.1, 7.6],
    ],
  },
  {
    id: 'sicily',
    name: 'Sicily',
    points: [
      [38.25, 15.65],
      [38.15, 13.35],
      [37.95, 12.5],
      [37.6, 12.6],
      [37.25, 13.5],
      [37.05, 14.25],
      [36.7, 15.1],
      [37.05, 15.3],
      [37.5, 15.1],
    ],
  },
  {
    id: 'sardinia',
    name: 'Sardinia',
    points: [
      [41.25, 9.2],
      [40.9, 9.6],
      [40.1, 9.75],
      [39.2, 9.6],
      [39.1, 9.0],
      [39.0, 8.4],
      [39.8, 8.4],
      [40.6, 8.2],
      [41.1, 8.2],
    ],
  },
  {
    id: 'corsica',
    name: 'Corsica',
    points: [
      [43.0, 9.4],
      [42.3, 9.55],
      [41.4, 9.2],
      [41.5, 8.7],
      [42.4, 8.55],
      [42.75, 8.65],
    ],
  },
  {
    id: 'mallorca',
    name: 'Mallorca',
    points: [
      [39.95, 3.1],
      [39.7, 3.45],
      [39.3, 3.15],
      [39.5, 2.7],
      [39.65, 2.4],
      [39.8, 2.7],
    ],
  },
  {
    id: 'menorca',
    name: 'Menorca',
    points: [
      [40.05, 3.85],
      [39.95, 4.3],
      [39.85, 3.95],
    ],
  },
  {
    id: 'ibiza',
    name: 'Ibiza',
    points: [
      [39.1, 1.4],
      [39.0, 1.55],
      [38.9, 1.45],
    ],
  },
  {
    id: 'africa',
    name: 'Africa',
    // Runs well south of anything either framing shows (the far edge sits
    // below the clearance spill), so no straight edge ever reaches the frame.
    points: [
      [29.95, 32.55],
      [31.25, 32.3],
      [31.5, 31.85],
      [31.55, 31.1],
      [31.2, 29.9],
      [30.9, 29.0],
      [31.1, 27.4],
      [31.6, 25.2],
      [32.0, 24.0],
      [32.6, 23.0],
      [32.9, 21.8],
      [32.4, 20.3],
      [31.4, 20.0],
      [30.4, 19.4],
      [30.9, 18.2],
      [31.4, 16.5],
      [32.3, 15.2],
      [32.9, 13.2],
      [33.2, 11.5],
      [33.7, 11.0],
      [33.9, 10.1],
      [34.7, 10.75],
      [35.8, 10.65],
      [36.4, 10.6],
      [37.05, 11.05],
      [37.3, 9.85],
      [36.9, 7.75],
      [36.75, 5.1],
      [36.8, 3.05],
      [35.95, 0.1],
      [35.7, -0.65],
      [35.3, -2.95],
      [35.25, -3.9],
      [35.9, -5.3],
      [35.8, -5.8],
      [35.2, -6.15],
      [34.0, -6.85],
      [33.6, -7.65],
      [32.3, -9.25],
      [31.5, -9.8],
      [30.4, -9.65],
      [28.6, -11.2],
      [27.9, -12.9],
      [27.15, -13.2],
      [26.0, -14.5],
      [24.5, -15.2],
      [23.7, -15.95],
      [22.6, -16.4],
      [20.8, -17.05],
      [19.5, -16.3],
      [17.9, -16.0],
      [16.0, -16.5],
      [14.7, -17.5],
      [13.6, -16.75],
      [12.4, -16.75],
      [11.0, -15.2],
      [9.5, -13.6],
      [8.4, -13.2],
      [6.8, -11.4],
      [5.6, -9.9],
      [4.4, -7.5],
      [5.1, -4.0],
      [4.8, -1.9],
      [5.6, 0.2],
      [6.2, 1.6],
      [6.45, 3.4],
      [6.0, 4.8],
      [4.3, 6.1],
      [4.5, 8.0],
      [4.0, 9.5],
      [1.0, 9.5],
      [-6.0, 12.0],
      [-6.0, 39.3],
      [-2.0, 41.0],
      [2.0, 45.3],
      [6.0, 49.0],
      [10.4, 51.0],
      [11.8, 51.2],
      [11.3, 49.0],
      [10.6, 45.5],
      [11.0, 43.9],
      [11.6, 43.2],
      [12.7, 43.3],
      [13.9, 41.9],
      [15.5, 39.6],
      [17.0, 38.9],
      [18.5, 38.0],
      [19.6, 37.3],
      [22.0, 36.8],
      [24.0, 35.6],
      [25.6, 34.6],
      [27.2, 33.8],
      [28.2, 33.0],
    ],
  },
  {
    id: 'eurasia',
    name: 'Continental Europe and Western Asia',
    // One land mass from the Low Countries round the Baltic and Fennoscandia,
    // over Russia, down to the Gulf, Arabia, the Levant, Anatolia and the
    // Balkans, closing along the Italian and French borders. The Black Sea
    // and Caspian are cut out of it (WATERS). Vertices past ~70 E sit on the
    // far side of the globe and are clamped onto the limb.
    points: [
      [51.05, 2.4],
      [51.4, 3.4],
      [51.9, 4.1],
      [52.5, 4.6],
      [53.2, 5.0],
      [53.45, 6.9],
      [53.6, 8.1],
      [54.4, 8.6],
      [55.0, 8.6],
      [55.6, 8.1],
      [56.5, 8.1],
      [57.1, 8.6],
      [57.6, 9.9],
      [57.75, 10.6],
      [57.1, 10.4],
      [56.5, 10.9],
      [56.0, 10.2],
      [55.5, 9.7],
      [54.8, 9.9],
      [54.4, 10.9],
      [54.0, 11.2],
      [54.2, 12.3],
      [54.5, 13.4],
      [54.0, 14.3],
      [54.3, 16.0],
      [54.6, 17.5],
      [54.8, 18.4],
      [54.4, 18.7],
      [54.4, 19.6],
      [54.95, 20.2],
      [55.3, 21.1],
      [56.1, 21.05],
      [57.0, 21.4],
      [57.6, 21.7],
      [57.7, 22.6],
      [57.0, 23.4],
      [57.2, 24.3],
      [58.3, 24.4],
      [58.4, 23.5],
      [59.0, 23.5],
      [59.45, 24.7],
      [59.45, 26.5],
      [59.45, 28.0],
      [59.95, 30.2],
      [60.5, 28.7],
      [60.4, 26.5],
      [60.15, 25.0],
      [60.0, 23.5],
      [60.4, 22.2],
      [60.8, 21.4],
      [61.5, 21.5],
      [62.5, 21.1],
      [63.2, 21.5],
      [64.0, 22.7],
      [64.8, 24.6],
      [65.6, 25.3],
      [65.8, 24.1],
      [65.6, 22.2],
      [64.8, 21.2],
      [63.8, 20.4],
      [63.0, 18.6],
      [62.3, 17.4],
      [61.0, 17.2],
      [60.6, 17.4],
      [60.2, 18.6],
      [59.3, 18.4],
      [58.6, 16.8],
      [57.8, 16.6],
      [56.7, 16.4],
      [56.2, 15.8],
      [56.1, 14.7],
      [55.4, 14.2],
      [55.4, 13.0],
      [56.0, 12.6],
      [56.6, 12.8],
      [57.7, 11.9],
      [58.9, 11.2],
      [59.2, 10.5],
      [59.9, 10.7],
      [59.0, 10.0],
      [58.6, 8.8],
      [58.0, 7.4],
      [58.1, 6.6],
      [58.9, 5.6],
      [59.4, 5.3],
      [60.4, 5.0],
      [61.1, 4.9],
      [62.0, 5.1],
      [62.6, 6.2],
      [63.4, 8.3],
      [63.9, 9.9],
      [64.6, 10.9],
      [65.5, 12.2],
      [66.5, 13.0],
      [67.3, 14.5],
      [68.3, 15.0],
      [68.9, 16.5],
      [69.6, 18.2],
      [70.1, 20.0],
      [70.3, 22.5],
      [70.9, 25.7],
      [70.9, 27.5],
      [70.1, 30.0],
      [69.6, 31.2],
      [69.2, 33.0],
      [69.0, 36.0],
      [68.2, 39.8],
      [67.1, 41.1],
      [66.2, 40.0],
      [66.4, 37.5],
      [66.8, 34.0],
      [66.0, 33.5],
      [64.5, 34.8],
      [64.5, 36.5],
      [64.9, 37.8],
      [64.6, 40.5],
      [65.5, 40.5],
      [66.1, 42.5],
      [66.6, 44.0],
      [67.8, 44.2],
      [68.5, 46.0],
      [67.7, 47.5],
      [68.0, 53.0],
      [68.8, 55.0],
      [68.6, 59.0],
      [69.6, 61.0],
      [69.0, 66.0],
      [72.0, 72.0],
      [72.0, 95.0],
      [50.0, 100.0],
      [30.0, 100.0],
      [25.3, 66.5],
      [25.2, 61.6],
      [25.4, 59.0],
      [26.6, 57.2],
      [27.2, 56.3],
      [27.0, 54.0],
      [28.0, 51.3],
      [29.5, 50.3],
      [30.0, 48.9],
      [29.4, 48.0],
      [28.0, 48.6],
      [26.6, 50.0],
      [25.0, 50.8],
      [25.0, 51.2],
      [26.1, 51.4],
      [25.4, 51.6],
      [24.2, 52.0],
      [24.3, 54.0],
      [25.0, 55.0],
      [25.6, 55.9],
      [26.3, 56.4],
      [25.0, 56.4],
      [24.0, 57.0],
      [23.6, 58.5],
      [22.5, 59.8],
      [20.5, 58.8],
      [18.9, 57.6],
      [17.0, 55.0],
      [15.5, 52.0],
      [14.0, 48.8],
      [12.7, 45.0],
      [12.6, 43.5],
      [15.0, 42.8],
      [17.0, 42.3],
      [20.0, 40.5],
      [22.0, 39.0],
      [24.0, 38.0],
      [26.0, 36.5],
      [28.0, 35.0],
      [29.5, 34.95],
      [28.6, 34.6],
      [27.75, 34.25],
      [28.6, 33.1],
      [29.95, 32.55],
      [31.25, 32.3],
      [31.1, 33.8],
      [31.5, 34.5],
      [32.5, 34.9],
      [33.9, 35.5],
      [35.0, 35.9],
      [36.0, 35.8],
      [36.6, 36.2],
      [36.8, 35.5],
      [36.3, 34.0],
      [36.2, 32.5],
      [36.8, 30.7],
      [36.3, 29.5],
      [36.7, 28.0],
      [37.5, 27.2],
      [38.4, 26.3],
      [39.0, 26.8],
      [40.0, 26.2],
      [40.6, 26.6],
      [40.85, 25.0],
      [40.6, 23.8],
      [40.2, 23.4],
      [40.6, 22.9],
      [39.5, 22.9],
      [38.9, 23.2],
      [38.0, 24.0],
      [37.7, 23.2],
      [36.5, 23.0],
      [36.8, 22.1],
      [37.5, 21.6],
      [38.3, 21.1],
      [39.2, 20.4],
      [40.0, 19.6],
      [40.5, 19.4],
      [41.3, 19.5],
      [42.0, 19.1],
      [42.5, 18.4],
      [43.3, 16.6],
      [44.1, 15.3],
      [44.9, 14.0],
      [45.3, 14.4],
      [45.65, 13.75],
      [46.3, 13.5],
      [46.5, 10.5],
      [46.1, 8.9],
      [45.9, 7.0],
      [46.2, 6.1],
      [47.6, 7.6],
      [48.9, 8.2],
      [49.5, 5.8],
      [50.5, 3.6],
    ],
  },
  {
    id: 'zealand',
    name: 'Zealand and Funen',
    points: [
      [56.1, 12.5],
      [55.6, 12.6],
      [55.0, 12.3],
      [55.0, 11.7],
      [55.2, 10.6],
      [55.6, 10.5],
      [55.75, 11.1],
      [55.95, 11.6],
    ],
  },
  {
    id: 'iceland',
    name: 'Iceland',
    points: [
      [66.4, -16.0],
      [65.7, -13.6],
      [64.6, -14.3],
      [63.8, -16.8],
      [63.4, -19.0],
      [63.8, -22.6],
      [64.4, -22.0],
      [65.0, -24.0],
      [65.6, -24.4],
      [66.4, -22.6],
      [66.2, -20.0],
      [66.5, -18.0],
    ],
  },
  {
    id: 'greenland',
    name: 'Greenland (south)',
    points: [
      [59.8, -43.9],
      [61.2, -42.2],
      [63.0, -41.0],
      [65.6, -37.5],
      [66.5, -34.5],
      [68.2, -31.0],
      [70.2, -24.0],
      [74.0, -20.0],
      [80.0, -20.0],
      [80.0, -60.0],
      [68.0, -53.5],
      [64.2, -52.0],
      [61.0, -48.0],
    ],
  },
  {
    id: 'svalbard',
    name: 'Svalbard',
    points: [
      [80.0, 16.0],
      [79.7, 22.0],
      [78.5, 23.0],
      [77.0, 17.0],
      [78.0, 13.5],
      [79.6, 10.8],
    ],
  },
  {
    id: 'crete',
    name: 'Crete',
    points: [
      [35.55, 23.55],
      [35.35, 25.0],
      [35.2, 26.3],
      [35.0, 26.1],
      [34.95, 24.8],
      [35.25, 23.5],
    ],
  },
  {
    id: 'cyprus',
    name: 'Cyprus',
    points: [
      [35.7, 34.6],
      [35.2, 33.9],
      [34.6, 33.0],
      [34.7, 32.4],
      [35.15, 32.3],
      [35.35, 33.2],
    ],
  },
  {
    id: 'malta',
    name: 'Malta',
    points: [
      [36.08, 14.2],
      [35.9, 14.55],
      [35.8, 14.45],
    ],
  },
  {
    id: 'canaries',
    name: 'Canary Islands',
    points: [
      [28.6, -17.9],
      [28.5, -16.2],
      [28.0, -15.4],
      [28.9, -13.5],
      [29.2, -13.45],
      [28.35, -14.0],
      [27.75, -15.6],
      [28.0, -16.9],
      [28.15, -17.3],
    ],
  },
  {
    id: 'madeira',
    name: 'Madeira',
    points: [
      [32.85, -17.25],
      [32.75, -16.7],
      [32.65, -16.95],
    ],
  },
  {
    id: 'azores',
    name: 'Azores',
    points: [
      [38.85, -28.4],
      [38.45, -27.6],
      [37.75, -25.15],
      [37.85, -25.85],
      [38.55, -28.75],
    ],
  },
];

/** Inland seas cut out of the land masses (drawn as ocean on top of land). */
export const WATERS: readonly Region[] = [
  {
    id: 'black-sea',
    name: 'Black Sea',
    points: [
      [41.1, 29.2],
      [41.6, 28.1],
      [42.5, 27.6],
      [43.2, 28.0],
      [44.2, 28.7],
      [45.2, 29.7],
      [45.9, 30.4],
      [46.5, 30.8],
      [46.4, 31.9],
      [46.1, 32.5],
      [45.5, 32.5],
      [44.4, 33.6],
      [44.4, 34.3],
      [45.0, 35.4],
      [45.2, 36.4],
      [44.9, 37.3],
      [44.6, 38.0],
      [43.6, 39.7],
      [42.5, 41.5],
      [41.6, 41.6],
      [41.0, 40.0],
      [41.0, 38.5],
      [41.3, 37.0],
      [41.7, 35.5],
      [42.0, 34.0],
      [41.6, 32.3],
      [41.2, 30.5],
    ],
  },
  {
    id: 'azov',
    name: 'Sea of Azov',
    points: [
      [45.4, 35.6],
      [46.0, 35.0],
      [46.7, 36.0],
      [47.1, 37.5],
      [47.2, 39.0],
      [46.6, 38.6],
      [46.2, 38.0],
      [45.6, 37.5],
      [45.3, 36.6],
    ],
  },
  {
    id: 'caspian',
    name: 'Caspian Sea',
    points: [
      [45.8, 47.7],
      [46.6, 49.2],
      [46.9, 51.6],
      [46.6, 53.0],
      [45.3, 53.1],
      [44.5, 51.0],
      [43.6, 51.3],
      [42.4, 52.6],
      [41.3, 52.9],
      [40.6, 53.0],
      [40.0, 53.5],
      [38.7, 53.9],
      [37.3, 53.9],
      [36.9, 53.0],
      [36.6, 51.5],
      [37.4, 49.5],
      [38.4, 48.9],
      [39.8, 49.3],
      [40.4, 50.0],
      [40.6, 49.6],
      [41.6, 48.6],
      [42.9, 47.5],
      [44.0, 47.3],
      [44.8, 47.0],
    ],
  },
];

/** On a land mass and not in an inland sea. */
export function onLand(lat: number, lon: number) {
  return (
    REGIONS.some((r) => inPolygon(lat, lon, r.points)) &&
    !WATERS.some((w) => inPolygon(lat, lon, w.points))
  );
}

const region = (id: string) => {
  const found = REGIONS.find((r) => r.id === id);
  if (!found) throw new Error(`Unknown region ${id}`);
  return found;
};

export const IBERIA = region('iberia');

// -------------------------------------------------------------------- cities

export type City = { name: string; lat: number; lon: number; weight: number };

export const CITIES: readonly City[] = [
  { name: 'Madrid', lat: 40.42, lon: -3.7, weight: 5 },
  { name: 'Barcelona', lat: 41.39, lon: 2.17, weight: 4.5 },
  { name: 'Valencia', lat: 39.47, lon: -0.38, weight: 3.5 },
  { name: 'Seville', lat: 37.39, lon: -5.98, weight: 3 },
  { name: 'Málaga', lat: 36.72, lon: -4.42, weight: 2.5 },
  { name: 'Bilbao', lat: 43.26, lon: -2.93, weight: 2.5 },
  { name: 'Zaragoza', lat: 41.65, lon: -0.89, weight: 2.5 },
  { name: 'Valladolid', lat: 41.65, lon: -4.72, weight: 2 },
  { name: 'Murcia', lat: 37.99, lon: -1.13, weight: 2.5 },
  { name: 'Alicante', lat: 38.35, lon: -0.48, weight: 2 },
  { name: 'Granada', lat: 37.18, lon: -3.6, weight: 2 },
  { name: 'A Coruña', lat: 43.36, lon: -8.41, weight: 2 },
  { name: 'Vigo', lat: 42.24, lon: -8.72, weight: 2 },
  { name: 'Gijón', lat: 43.54, lon: -5.66, weight: 2 },
  { name: 'Pamplona', lat: 42.8, lon: -1.64, weight: 1.5 },
  { name: 'Palma', lat: 39.57, lon: 2.65, weight: 2 },
  { name: 'Lisbon', lat: 38.72, lon: -9.14, weight: 4 },
  { name: 'Porto', lat: 41.15, lon: -8.61, weight: 3 },
  { name: 'Toulouse', lat: 43.6, lon: 1.44, weight: 3 },
  { name: 'Bordeaux', lat: 44.84, lon: -0.58, weight: 3 },
  { name: 'Marseille', lat: 43.3, lon: 5.37, weight: 3.5 },
  { name: 'Montpellier', lat: 43.61, lon: 3.88, weight: 2 },
  { name: 'Nice', lat: 43.7, lon: 7.26, weight: 2.5 },
  { name: 'Lyon', lat: 45.76, lon: 4.84, weight: 3.5 },
  { name: 'Nantes', lat: 47.22, lon: -1.55, weight: 3 },
  { name: 'Rennes', lat: 48.11, lon: -1.68, weight: 2 },
  { name: 'Paris', lat: 48.86, lon: 2.35, weight: 5 },
  { name: 'Lille', lat: 50.63, lon: 3.06, weight: 3 },
  { name: 'Strasbourg', lat: 48.57, lon: 7.75, weight: 2 },
  { name: 'London', lat: 51.5, lon: -0.12, weight: 5 },
  { name: 'Birmingham', lat: 52.48, lon: -1.9, weight: 3.5 },
  { name: 'Manchester', lat: 53.48, lon: -2.24, weight: 3.5 },
  { name: 'Dublin', lat: 53.35, lon: -6.26, weight: 3 },
  { name: 'Turin', lat: 45.07, lon: 7.69, weight: 3 },
  { name: 'Milan', lat: 45.46, lon: 9.19, weight: 4 },
  { name: 'Genoa', lat: 44.4, lon: 8.93, weight: 2.5 },
  { name: 'Rome', lat: 41.9, lon: 12.5, weight: 4 },
  { name: 'Naples', lat: 40.85, lon: 14.27, weight: 3.5 },
  { name: 'Palermo', lat: 38.12, lon: 13.36, weight: 2 },
  { name: 'Cagliari', lat: 39.22, lon: 9.12, weight: 1.5 },
  { name: 'Casablanca', lat: 33.57, lon: -7.59, weight: 4 },
  { name: 'Rabat', lat: 34.02, lon: -6.84, weight: 3 },
  { name: 'Tangier', lat: 35.77, lon: -5.8, weight: 2.5 },
  { name: 'Fez', lat: 34.03, lon: -5.0, weight: 2.5 },
  { name: 'Meknes', lat: 33.9, lon: -5.55, weight: 2 },
  { name: 'Marrakesh', lat: 31.63, lon: -8.0, weight: 3 },
  { name: 'Agadir', lat: 30.43, lon: -9.6, weight: 2 },
  { name: 'Oran', lat: 35.7, lon: -0.63, weight: 3 },
  { name: 'Algiers', lat: 36.75, lon: 3.06, weight: 4 },
  { name: 'Constantine', lat: 36.37, lon: 6.61, weight: 2 },
  { name: 'Tunis', lat: 36.8, lon: 10.18, weight: 3.5 },
  { name: 'Sfax', lat: 34.74, lon: 10.76, weight: 1.5 },
  // Low Countries, Rhine-Ruhr and Germany
  { name: 'Amsterdam', lat: 52.37, lon: 4.9, weight: 4 },
  { name: 'Rotterdam', lat: 51.92, lon: 4.48, weight: 3.5 },
  { name: 'Brussels', lat: 50.85, lon: 4.35, weight: 4 },
  { name: 'Antwerp', lat: 51.22, lon: 4.4, weight: 3 },
  { name: 'Cologne', lat: 50.94, lon: 6.96, weight: 3.5 },
  { name: 'Düsseldorf', lat: 51.23, lon: 6.78, weight: 3 },
  { name: 'Dortmund', lat: 51.51, lon: 7.47, weight: 3.5 },
  { name: 'Essen', lat: 51.46, lon: 7.01, weight: 3 },
  { name: 'Frankfurt', lat: 50.11, lon: 8.68, weight: 3.5 },
  { name: 'Stuttgart', lat: 48.78, lon: 9.18, weight: 3 },
  { name: 'Munich', lat: 48.14, lon: 11.58, weight: 3.5 },
  { name: 'Hamburg', lat: 53.55, lon: 9.99, weight: 3.5 },
  { name: 'Berlin', lat: 52.52, lon: 13.4, weight: 4.5 },
  { name: 'Leipzig', lat: 51.34, lon: 12.37, weight: 2.5 },
  { name: 'Zurich', lat: 47.37, lon: 8.54, weight: 2.5 },
  { name: 'Geneva', lat: 46.2, lon: 6.14, weight: 2 },
  { name: 'Leeds', lat: 53.8, lon: -1.55, weight: 3 },
  { name: 'Glasgow', lat: 55.86, lon: -4.25, weight: 2.5 },
  { name: 'Edinburgh', lat: 55.95, lon: -3.19, weight: 2 },
  { name: 'Belfast', lat: 54.6, lon: -5.93, weight: 1.5 },
  { name: 'Venice', lat: 45.44, lon: 12.32, weight: 2.5 },
  { name: 'Bologna', lat: 44.49, lon: 11.34, weight: 2.5 },
  { name: 'Florence', lat: 43.77, lon: 11.25, weight: 2.5 },
  { name: 'Bari', lat: 41.12, lon: 16.87, weight: 2 },
  { name: 'Catania', lat: 37.5, lon: 15.09, weight: 2 },
  // Nordics and Baltics
  { name: 'Copenhagen', lat: 55.68, lon: 12.57, weight: 3.5 },
  { name: 'Oslo', lat: 59.91, lon: 10.75, weight: 3 },
  { name: 'Stockholm', lat: 59.33, lon: 18.07, weight: 3.5 },
  { name: 'Gothenburg', lat: 57.71, lon: 11.97, weight: 2.5 },
  { name: 'Malmö', lat: 55.6, lon: 13.0, weight: 2 },
  { name: 'Bergen', lat: 60.39, lon: 5.32, weight: 1.5 },
  { name: 'Helsinki', lat: 60.17, lon: 24.94, weight: 3 },
  { name: 'Tampere', lat: 61.5, lon: 23.76, weight: 1.5 },
  { name: 'Tallinn', lat: 59.44, lon: 24.75, weight: 2 },
  { name: 'Riga', lat: 56.95, lon: 24.11, weight: 2.5 },
  { name: 'Vilnius', lat: 54.69, lon: 25.28, weight: 2 },
  // Central and Eastern Europe
  { name: 'Warsaw', lat: 52.23, lon: 21.01, weight: 4 },
  { name: 'Kraków', lat: 50.06, lon: 19.94, weight: 2.5 },
  { name: 'Katowice', lat: 50.26, lon: 19.02, weight: 3 },
  { name: 'Wrocław', lat: 51.11, lon: 17.03, weight: 2 },
  { name: 'Gdańsk', lat: 54.35, lon: 18.65, weight: 2 },
  { name: 'Prague', lat: 50.08, lon: 14.44, weight: 3.5 },
  { name: 'Vienna', lat: 48.21, lon: 16.37, weight: 3.5 },
  { name: 'Budapest', lat: 47.5, lon: 19.04, weight: 3.5 },
  { name: 'Bratislava', lat: 48.15, lon: 17.11, weight: 2 },
  { name: 'Ljubljana', lat: 46.06, lon: 14.51, weight: 1.5 },
  { name: 'Zagreb', lat: 45.81, lon: 15.98, weight: 2 },
  { name: 'Belgrade', lat: 44.79, lon: 20.45, weight: 3 },
  { name: 'Sarajevo', lat: 43.86, lon: 18.41, weight: 1.5 },
  { name: 'Sofia', lat: 42.7, lon: 23.32, weight: 2.5 },
  { name: 'Bucharest', lat: 44.43, lon: 26.1, weight: 3.5 },
  { name: 'Cluj', lat: 46.77, lon: 23.6, weight: 1.5 },
  { name: 'Chișinău', lat: 47.01, lon: 28.86, weight: 1.5 },
  { name: 'Thessaloniki', lat: 40.64, lon: 22.94, weight: 2.5 },
  { name: 'Athens', lat: 37.98, lon: 23.73, weight: 4 },
  { name: 'Tirana', lat: 41.33, lon: 19.82, weight: 1.5 },
  { name: 'Minsk', lat: 53.9, lon: 27.56, weight: 3 },
  { name: 'Kyiv', lat: 50.45, lon: 30.52, weight: 4 },
  { name: 'Kharkiv', lat: 49.99, lon: 36.23, weight: 3 },
  { name: 'Dnipro', lat: 48.46, lon: 35.05, weight: 2.5 },
  { name: 'Odesa', lat: 46.48, lon: 30.72, weight: 2.5 },
  { name: 'Lviv', lat: 49.84, lon: 24.03, weight: 2 },
  { name: 'Moscow', lat: 55.76, lon: 37.62, weight: 5 },
  { name: 'Saint Petersburg', lat: 59.94, lon: 30.31, weight: 4 },
  { name: 'Nizhny Novgorod', lat: 56.3, lon: 43.94, weight: 2.5 },
  { name: 'Kazan', lat: 55.8, lon: 49.11, weight: 2.5 },
  { name: 'Samara', lat: 53.2, lon: 50.15, weight: 2.5 },
  { name: 'Voronezh', lat: 51.67, lon: 39.18, weight: 2 },
  { name: 'Rostov-on-Don', lat: 47.24, lon: 39.71, weight: 2.5 },
  { name: 'Volgograd', lat: 48.71, lon: 44.51, weight: 2 },
  { name: 'Krasnodar', lat: 45.04, lon: 38.98, weight: 2 },
  { name: 'Yekaterinburg', lat: 56.84, lon: 60.6, weight: 2.5 },
  // Anatolia, Caucasus, Levant and the Gulf
  { name: 'Istanbul', lat: 41.01, lon: 28.98, weight: 5 },
  { name: 'Ankara', lat: 39.93, lon: 32.86, weight: 3.5 },
  { name: 'Izmir', lat: 38.42, lon: 27.14, weight: 3 },
  { name: 'Bursa', lat: 40.19, lon: 29.06, weight: 2.5 },
  { name: 'Antalya', lat: 36.9, lon: 30.7, weight: 2 },
  { name: 'Adana', lat: 37.0, lon: 35.32, weight: 2.5 },
  { name: 'Gaziantep', lat: 37.07, lon: 37.38, weight: 2 },
  { name: 'Tbilisi', lat: 41.72, lon: 44.79, weight: 2.5 },
  { name: 'Yerevan', lat: 40.18, lon: 44.51, weight: 2 },
  { name: 'Baku', lat: 40.41, lon: 49.87, weight: 3 },
  { name: 'Tehran', lat: 35.69, lon: 51.39, weight: 4.5 },
  { name: 'Tabriz', lat: 38.08, lon: 46.29, weight: 2.5 },
  { name: 'Isfahan', lat: 32.65, lon: 51.67, weight: 3 },
  { name: 'Shiraz', lat: 29.59, lon: 52.58, weight: 2 },
  { name: 'Tel Aviv', lat: 32.08, lon: 34.78, weight: 4 },
  { name: 'Jerusalem', lat: 31.77, lon: 35.21, weight: 2.5 },
  { name: 'Beirut', lat: 33.89, lon: 35.5, weight: 3 },
  { name: 'Damascus', lat: 33.51, lon: 36.28, weight: 3 },
  { name: 'Aleppo', lat: 36.2, lon: 37.13, weight: 2.5 },
  { name: 'Amman', lat: 31.95, lon: 35.93, weight: 3 },
  { name: 'Baghdad', lat: 33.31, lon: 44.36, weight: 4 },
  { name: 'Basra', lat: 30.5, lon: 47.81, weight: 2.5 },
  { name: 'Mosul', lat: 36.34, lon: 43.13, weight: 2 },
  { name: 'Kuwait City', lat: 29.38, lon: 47.98, weight: 3.5 },
  { name: 'Riyadh', lat: 24.71, lon: 46.68, weight: 4.5 },
  { name: 'Jeddah', lat: 21.49, lon: 39.19, weight: 3.5 },
  { name: 'Mecca', lat: 21.39, lon: 39.86, weight: 2.5 },
  { name: 'Medina', lat: 24.47, lon: 39.61, weight: 2.5 },
  { name: 'Dammam', lat: 26.42, lon: 50.09, weight: 3 },
  { name: 'Doha', lat: 25.29, lon: 51.53, weight: 3 },
  { name: 'Abu Dhabi', lat: 24.45, lon: 54.38, weight: 3 },
  { name: 'Dubai', lat: 25.2, lon: 55.27, weight: 4 },
  { name: 'Muscat', lat: 23.59, lon: 58.41, weight: 2.5 },
  { name: 'Sanaa', lat: 15.37, lon: 44.19, weight: 2 },
  // Nile, Maghreb and West Africa
  { name: 'Cairo', lat: 30.04, lon: 31.24, weight: 5 },
  { name: 'Alexandria', lat: 31.2, lon: 29.92, weight: 4 },
  { name: 'Port Said', lat: 31.26, lon: 32.3, weight: 2 },
  { name: 'Mansoura', lat: 31.04, lon: 31.38, weight: 2.5 },
  { name: 'Tanta', lat: 30.79, lon: 31.0, weight: 2.5 },
  { name: 'Asyut', lat: 27.18, lon: 31.18, weight: 2 },
  { name: 'Luxor', lat: 25.69, lon: 32.64, weight: 2 },
  { name: 'Aswan', lat: 24.09, lon: 32.9, weight: 1.5 },
  { name: 'Khartoum', lat: 15.5, lon: 32.56, weight: 3 },
  { name: 'Tripoli', lat: 32.89, lon: 13.19, weight: 3 },
  { name: 'Misrata', lat: 32.38, lon: 15.09, weight: 1.5 },
  { name: 'Benghazi', lat: 32.12, lon: 20.07, weight: 2.5 },
  { name: 'Annaba', lat: 36.9, lon: 7.77, weight: 2 },
  { name: 'Sétif', lat: 36.19, lon: 5.41, weight: 1.5 },
  { name: 'Batna', lat: 35.56, lon: 6.17, weight: 1.5 },
  { name: 'Biskra', lat: 34.85, lon: 5.73, weight: 1 },
  { name: 'Ghardaïa', lat: 32.49, lon: 3.67, weight: 1 },
  { name: 'Ouargla', lat: 31.95, lon: 5.32, weight: 1 },
  { name: 'Béchar', lat: 31.62, lon: -2.22, weight: 1 },
  { name: 'Sabha', lat: 27.04, lon: 14.43, weight: 1 },
  { name: 'Tamanrasset', lat: 22.79, lon: 5.52, weight: 0.8 },
  { name: 'Siwa', lat: 29.2, lon: 25.52, weight: 0.6 },
  { name: 'Kufra', lat: 24.18, lon: 23.3, weight: 0.6 },
  { name: 'Oujda', lat: 34.68, lon: -1.91, weight: 1.5 },
  { name: 'Laayoune', lat: 27.15, lon: -13.2, weight: 1 },
  { name: 'Nouakchott', lat: 18.08, lon: -15.98, weight: 2 },
  { name: 'Dakar', lat: 14.72, lon: -17.47, weight: 3 },
  { name: 'Bamako', lat: 12.64, lon: -8.0, weight: 2.5 },
  { name: 'Ouagadougou', lat: 12.37, lon: -1.52, weight: 2 },
  { name: 'Niamey', lat: 13.51, lon: 2.11, weight: 1.5 },
  { name: 'Kano', lat: 12.0, lon: 8.52, weight: 2.5 },
  { name: 'Abuja', lat: 9.06, lon: 7.5, weight: 2 },
  { name: 'Lagos', lat: 6.52, lon: 3.38, weight: 4.5 },
  { name: 'Accra', lat: 5.6, lon: -0.19, weight: 3 },
  { name: 'Abidjan', lat: 5.36, lon: -4.01, weight: 3 },
  { name: 'Conakry', lat: 9.64, lon: -13.58, weight: 2 },
  { name: 'Las Palmas', lat: 28.12, lon: -15.43, weight: 2 },
  { name: 'Santa Cruz de Tenerife', lat: 28.46, lon: -16.25, weight: 2 },
  { name: 'Funchal', lat: 32.65, lon: -16.91, weight: 1.2 },
  { name: 'Ponta Delgada', lat: 37.74, lon: -25.67, weight: 1 },
  { name: 'Reykjavík', lat: 64.15, lon: -21.94, weight: 1.5 },
  { name: 'Valletta', lat: 35.9, lon: 14.51, weight: 1.5 },
  { name: 'Nicosia', lat: 35.17, lon: 33.36, weight: 1.5 },
  { name: 'Heraklion', lat: 35.34, lon: 25.14, weight: 1.2 },
];

export const MADRID = CITIES[0];

// ---------------------------------------------------------------- town lights

export type Town = { lat: number; lon: number; tier: 0 | 1 | 2 };

function buildTowns(): Town[] {
  const rnd = mulberry(20260614);
  const towns: Town[] = [];
  const tier = (): 0 | 1 | 2 => {
    const t = rnd();
    return t < 0.68 ? 0 : t < 0.93 ? 1 : 2;
  };
  const push = (lat: number, lon: number, t: 0 | 1 | 2 = tier()) =>
    towns.push({ lat, lon, tier: t });

  // Scatter inside the detailed Western European land masses.
  const fill: [string, number][] = [
    ['iberia', 80],
    ['france', 70],
    ['italy', 28],
    ['britain', 50],
    ['ireland', 8],
    ['zealand', 6],
  ];
  for (const [id, count] of fill) {
    const poly = region(id).points;
    const b = bounds(poly);
    let placed = 0;
    let guard = 0;
    while (placed < count && guard++ < count * 40) {
      const lat = b.minLat + rnd() * (b.maxLat - b.minLat);
      const lon = b.minLon + rnd() * (b.maxLon - b.minLon);
      if (!inPolygon(lat, lon, poly)) continue;
      push(lat, lon);
      placed++;
    }
  }

  // Population zones over the big land masses: [minLat, maxLat, minLon,
  // maxLon, count]. Dense corridors first, then thin regional background,
  // so Benelux/Ruhr glows while the Sahara, Arabia and the far north stay
  // mostly dark.
  const zones: [number, number, number, number, number][] = [
    [50.3, 53.3, 3.0, 8.0, 70], // Benelux and Rhine-Ruhr
    [47.3, 51.5, 6.5, 12.5, 55], // south and west Germany
    [51.0, 54.2, 8.0, 14.5, 32], // north Germany
    [49.5, 54.5, 14.5, 24.0, 45], // Poland
    [48.0, 51.0, 12.0, 19.5, 30], // Czechia, Austria
    [45.5, 48.5, 13.5, 23.0, 30], // Hungary, Slovenia, Croatia
    [42.0, 46.0, 18.0, 29.0, 38], // Balkans, Romania, Bulgaria
    [37.0, 42.0, 19.5, 26.5, 22], // Greece, Albania, North Macedonia
    [46.0, 52.5, 23.0, 40.0, 70], // Ukraine
    [52.0, 56.0, 23.5, 32.0, 20], // Belarus
    [53.5, 58.5, 32.0, 44.0, 45], // Moscow corridor
    [48.0, 54.0, 38.0, 52.0, 30], // Volga
    [43.0, 47.5, 37.0, 47.0, 20], // North Caucasus
    [55.0, 61.0, 10.0, 31.0, 30], // southern Nordics and Baltics
    [61.0, 66.0, 10.0, 30.0, 8], // central Nordics
    [55.0, 62.0, 44.0, 62.0, 14], // Urals approach
    [36.5, 41.5, 26.0, 44.0, 75], // Anatolia
    [38.5, 42.0, 41.0, 50.0, 18], // Caucasus
    [30.5, 37.0, 34.5, 39.0, 35], // Levant
    [30.0, 37.0, 39.0, 48.5, 25], // Mesopotamia
    [27.0, 38.5, 46.0, 60.0, 35], // Iran
    [33.0, 37.0, -9.0, 11.0, 50], // Maghreb Tell and coast
    [16.0, 30.0, 36.0, 56.0, 14], // Arabian interior
    [5.0, 14.0, -17.0, 12.0, 70], // West Africa and the Sahel
    [9.0, 16.0, 30.0, 44.0, 18], // Sudan and Ethiopian highlands
  ];
  for (const [a, b, c, d, count] of zones) {
    let placed = 0;
    let guard = 0;
    while (placed < count && guard++ < count * 40) {
      const lat = a + rnd() * (b - a);
      const lon = c + rnd() * (d - c);
      if (!onLand(lat, lon)) continue;
      push(lat, lon);
      placed++;
    }
  }

  // The Nile: a bright continuous ribbon from Aswan to Cairo, then a fan of
  // lights over the Delta. The most recognisable light on the night side.
  const nile: LatLon[] = [
    [24.09, 32.9],
    [25.0, 32.85],
    [25.69, 32.64],
    [26.15, 32.72],
    [26.2, 32.25],
    [26.6, 31.7],
    [27.18, 31.18],
    [27.7, 30.85],
    [28.1, 30.75],
    [28.8, 30.9],
    [29.3, 31.1],
    [30.04, 31.24],
  ];
  for (let i = 0; i < nile.length - 1; i++) {
    const [la0, lo0] = nile[i];
    const [la1, lo1] = nile[i + 1];
    const steps = Math.ceil(Math.hypot(la1 - la0, lo1 - lo0) / 0.07);
    for (let s = 0; s < steps; s++) {
      const f = s / steps;
      push(
        la0 + (la1 - la0) * f + (rnd() - 0.5) * 0.08,
        lo0 + (lo1 - lo0) * f + (rnd() - 0.5) * 0.1,
        rnd() < 0.45 ? 1 : rnd() < 0.5 ? 2 : 0,
      );
    }
  }
  for (let i = 0; i < 140; i++) {
    // Fan from Cairo: spread grows with distance down the Delta.
    const f = rnd() ** 0.7;
    const lat = 30.1 + f * 1.35;
    const half = 0.15 + f * 1.15;
    const lon = 31.15 + (rnd() * 2 - 1) * half;
    if (!onLand(lat, lon)) continue;
    push(lat, lon, rnd() < 0.55 ? 1 : rnd() < 0.4 ? 2 : 0);
  }

  // Satellite towns around each city, kept on land.
  for (const c of CITIES) {
    const n = Math.round(c.weight * 5);
    let placed = 0;
    let guard = 0;
    while (placed < n && guard++ < n * 30) {
      const dist = rnd() ** 1.6 * (0.15 + 0.12 * c.weight);
      const a = rnd() * Math.PI * 2;
      const lat = c.lat + Math.sin(a) * dist;
      const lon = c.lon + (Math.cos(a) * dist) / Math.cos(c.lat * D);
      if (!onLand(lat, lon)) continue;
      push(lat, lon);
      placed++;
    }
  }

  // Coastal strings of lights: busy on the Mediterranean and Atlantic
  // Europe, thin on desert, Arctic and Red Sea coasts, none on the
  // made-up edges that only close the polygons beyond the limb.
  const coastOdds = (lat: number, lon: number) => {
    if (lat < 3 || lat > 71 || lon > 62) return 0;
    if (lat > 64) return 0.08;
    if (lat < 29 && lon < -10) return 0.12; // Saharan Atlantic
    if (lat < 30 && lon > 32) return 0.2; // Red Sea and Arabia
    if (lat < 32 && lon > 14 && lon < 30) return 0.14; // Gulf of Sidra
    return 0.34;
  };
  for (const r of REGIONS) {
    for (const [lat, lon] of r.points) {
      if (rnd() < coastOdds(lat, lon)) {
        push(
          lat + (rnd() - 0.5) * 0.12,
          lon + (rnd() - 0.5) * 0.12,
          rnd() < 0.8 ? 0 : 1,
        );
      }
    }
  }
  return towns;
}

export const TOWNS: readonly Town[] = buildTowns();

// ---------------------------------------------------------------- scene build

/**
 * Shimmer thirds: lights are split by data index (not by position, so a town
 * keeps its group in every framing). `a` and `b` twinkle on their own layers;
 * `steady` stays on the ground layer.
 */
export type Twinkle = 'steady' | 'a' | 'b';

export const TWINKLE_GROUPS: readonly Twinkle[] = ['steady', 'a', 'b'];

export function twinkleOf(index: number): Twinkle {
  const n = index % 3;
  return n === 0 ? 'a' : n === 1 ? 'b' : 'steady';
}

export type SceneCity = {
  name: string;
  x: number;
  y: number;
  weight: number;
  group: Twinkle;
};

export type DotTiers = [string, string, string];

export type Scene = {
  land: string[];
  /** Inland seas, painted as ocean over the land. */
  water: string[];
  /** Town dots as one path per brightness tier (dim, mid, bright). */
  dots: DotTiers;
  /** The same dots, split into shimmer thirds (see `twinkleOf`). */
  dotsBy: Record<Twinkle, DotTiers>;
  cities: SceneCity[];
  madrid: { x: number; y: number };
};

/**
 * Project the whole data set for one framing. `margin` keeps lights that sit
 * just outside the viewBox, so a rotating ground layer can slide them in.
 */
export function buildScene(view: View, margin = 6): Scene {
  const inside = (p: Projected) =>
    p.visible &&
    p.x > -margin &&
    p.x < view.w + margin &&
    p.y > -margin &&
    p.y < view.h + margin;

  // Same winding for every ring, so overlapping land never cancels out
  // under the nonzero fill rule.
  const rings = (list: readonly Region[]) => {
    const out: string[] = [];
    for (const r of list) {
      const pts = r.points.map(([lat, lon]) => projectClamped(lat, lon, view));
      const seen = pts.some(
        (p) =>
          p.visible &&
          p.x > -view.w &&
          p.x < view.w * 2 &&
          p.y > -view.h &&
          p.y < view.h * 2,
      );
      if (!seen) continue;
      let area = 0;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        area += (pts[j].x - pts[i].x) * (pts[j].y + pts[i].y);
      }
      out.push(pathD(area < 0 ? pts.reverse() : pts));
    }
    return out;
  };
  const land = rings(REGIONS);
  const water = rings(WATERS);

  const tiers: Projected[][] = [[], [], []];
  const split: Record<Twinkle, Projected[][]> = {
    steady: [[], [], []],
    a: [[], [], []],
    b: [[], [], []],
  };
  TOWNS.forEach((t, i) => {
    const p = project(t.lat, t.lon, view);
    if (!inside(p)) return;
    tiers[t.tier].push(p);
    split[twinkleOf(i)][t.tier].push(p);
  });
  const tierPaths = (g: Projected[][]): DotTiers => [
    dotsD(g[0]),
    dotsD(g[1]),
    dotsD(g[2]),
  ];

  const cities: SceneCity[] = [];
  CITIES.forEach((c, i) => {
    const p = project(c.lat, c.lon, view);
    if (inside(p))
      cities.push({
        name: c.name,
        x: p.x,
        y: p.y,
        weight: c.weight,
        group: twinkleOf(i),
      });
  });

  const m = project(MADRID.lat, MADRID.lon, view);
  return {
    land,
    water,
    dots: tierPaths(tiers),
    dotsBy: {
      steady: tierPaths(split.steady),
      a: tierPaths(split.a),
      b: tierPaths(split.b),
    },
    cities,
    madrid: { x: m.x, y: m.y },
  };
}

// -------------------------------------------------------------------- framings

export type Framing = {
  view: View;
  /** Where the Madrid callout leader ends, and where the label text starts. */
  leader: { x: number; y: number; labelX: number };
  /** Dawn glow centre angle (degrees clockwise from straight up) and span. */
  dawn: { angle: number; from: number; to: number; radius: number };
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
  dawn: { angle: 27, from: 14, to: 34, radius: 340 },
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
  dawn: { angle: 11, from: 3, to: 16.5, radius: 210 },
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
