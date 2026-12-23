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
    id: 'north-africa',
    name: 'North Africa',
    points: [
      [20.8, -17.05],
      [23.7, -15.95],
      [27.15, -13.2],
      [27.9, -12.9],
      [30.4, -9.65],
      [31.5, -9.8],
      [32.3, -9.25],
      [33.6, -7.65],
      [34.0, -6.85],
      [35.2, -6.15],
      [35.8, -5.8],
      [35.9, -5.3],
      [35.25, -3.9],
      [35.3, -2.95],
      [35.7, -0.65],
      [35.95, 0.1],
      [36.8, 3.05],
      [36.75, 5.1],
      [36.9, 7.75],
      [37.3, 9.85],
      [37.05, 11.05],
      [36.4, 10.6],
      [35.8, 10.65],
      [34.7, 10.75],
      [33.9, 10.1],
      [33.7, 11.0],
      [33.2, 11.5],
      [32.9, 13.2],
      [20.0, 13.0],
      [20.0, -17.0],
    ],
  },
];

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
  const allLand = REGIONS.filter((r) => r.id !== 'north-africa');

  // Scatter inside the main land masses.
  const fill: [string, number][] = [
    ['iberia', 80],
    ['france', 70],
    ['italy', 28],
    ['britain', 50],
    ['ireland', 8],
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
      towns.push({ lat, lon, tier: tier() });
      placed++;
    }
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
      const onLand = REGIONS.some((r) => inPolygon(lat, lon, r.points));
      if (!onLand) continue;
      towns.push({ lat, lon, tier: tier() });
      placed++;
    }
  }

  // Coastal strings of lights.
  for (const r of [...allLand, region('north-africa')]) {
    for (const [lat, lon] of r.points) {
      if (rnd() < 0.34) {
        towns.push({
          lat: lat + (rnd() - 0.5) * 0.12,
          lon: lon + (rnd() - 0.5) * 0.12,
          tier: rnd() < 0.8 ? 0 : 1,
        });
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

  const land: string[] = [];
  for (const r of REGIONS) {
    const pts = r.points.map(([lat, lon]) => projectClamped(lat, lon, view));
    const seen = pts.some(
      (p) =>
        p.x > -view.w && p.x < view.w * 2 && p.y > -view.h && p.y < view.h * 2,
    );
    if (seen) land.push(pathD(pts));
  }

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
