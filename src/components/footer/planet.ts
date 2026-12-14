/**
 * Ink-line planet horizon for the footer scene. Everything is generated
 * deterministically (no Math.random) so SSR and the client match byte for byte.
 * ViewBox is 1600 x 400; the crest of the horizon sits at y = 250.
 */
export const VB_W = 1600;
export const VB_H = 400;
const CX = 800;
const R = 2400;
const CY = 2650;

const r1 = (n: number) => Math.round(n * 10) / 10;

/** y of a circle of radius `radius` (same centre as the planet) at x. */
const circleY = (radius: number, x: number) =>
  CY - Math.sqrt(radius * radius - (x - CX) * (x - CX));

function arc(radius: number, x1: number, x2: number) {
  return `M${r1(x1)} ${r1(circleY(radius, x1))}A${radius} ${radius} 0 0 1 ${r1(x2)} ${r1(circleY(radius, x2))}`;
}

function lcg(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export const HORIZON_PATH = arc(R, -40, VB_W + 40);
/** Closed shape that fills the planet body to cover the poster below it. */
export const BODY_PATH = `${HORIZON_PATH}L${VB_W + 40} ${VB_H + 20}L-40 ${VB_H + 20}Z`;

export interface Stroke {
  d: string;
  opacity: number;
}

/** Contour hatching: broken arcs concentric with the horizon. */
export const CONTOURS: Stroke[] = (() => {
  const rand = lcg(7);
  const out: Stroke[] = [];
  for (let i = 0; i < 15; i++) {
    const depth = 9 + i ** 1.5 * 4.2;
    const radius = R - depth;
    if (circleY(radius, CX) > VB_H + 6) break;
    const pieces = 2 + Math.floor(rand() * 3);
    let x = -40 - rand() * 120;
    const span = (VB_W + 80) / pieces;
    for (let p = 0; p < pieces; p++) {
      const start = x + rand() * span * 0.2;
      const end = x + span * (0.55 + rand() * 0.4);
      x += span;
      if (end - start < 60) continue;
      out.push({
        d: arc(radius, start, end),
        opacity: r1(0.46 - i * 0.025 - rand() * 0.08),
      });
    }
  }
  return out;
})();

/** Foreshortened crater ellipses plus a short inner shadow stroke each. */
const CRATERS: [number, number, number, number][] = [
  [470, 318, 74, 14],
  [640, 352, 46, 9],
  [820, 305, 38, 7],
  [1090, 338, 84, 15],
  [1250, 300, 50, 8],
  [330, 372, 58, 10],
];

function ellipse(cx: number, cy: number, rx: number, ry: number) {
  return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}Z`;
}

export const CRATER_PATHS: string[] = CRATERS.flatMap(([cx, cy, rx, ry]) => [
  ellipse(cx, cy, rx, ry),
  // shadow lip on the far wall
  `M${r1(cx - rx * 0.78)} ${r1(cy - ry * 0.2)}A${r1(rx * 0.8)} ${r1(ry * 0.8)} 0 0 1 ${r1(cx + rx * 0.7)} ${r1(cy - ry * 0.35)}`,
]);

/** A lone observatory dome standing on the horizon. */
const DX = 1010;
const DY = r1(circleY(R, DX));
export const DOME = {
  body: `M${DX - 15} ${DY + 1}V${DY - 4}A15 15 0 0 1 ${DX + 15} ${DY - 4}V${DY + 1}Z`,
  slit: `M${DX + 2} ${DY - 18}L${DX + 4} ${DY - 4}`,
  mast: `M${DX - 26} ${DY + 1}V${r1(DY - 11)}`,
  base: `M${DX - 34} ${DY + 2}H${DX + 34}`,
  window: { x: DX + 8, y: r1(DY - 8) },
};

/** Faint orbit / lensing arcs over the black hole (viewBox -600 -300 1200 600). */
export const LENS_ARCS: Stroke[] = [
  { d: 'M-540 18A540 72 -8 0 1 40 -66', opacity: 0.22 },
  { d: 'M60 -68A540 72 -8 0 1 530 -2', opacity: 0.14 },
  { d: 'M-420 60A420 56 -8 0 0 330 40', opacity: 0.18 },
  { d: 'M-290 -22A300 40 -8 0 1 220 -52', opacity: 0.2 },
  { d: 'M-250 116A290 38 -8 0 0 270 98', opacity: 0.1 },
];
