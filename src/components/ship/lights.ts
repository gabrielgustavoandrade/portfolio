/**
 * What lights Voyager along the way. Pure: positions in, up to four
 * directional lights out, strongest first (that one casts its shadow).
 * View space: x right, y up, z toward the reader.
 */
export type Vec3 = [number, number, number];

export interface Light {
  dir: Vec3;
  color: Vec3;
}

/** A source on screen, viewport px. */
export interface Source {
  x: number;
  y: number;
  /** 0..1, how present it is right now. */
  power: number;
}

export interface Scene {
  /** The black hole; `r` is the radius of its shadow. */
  hole?: Source & { r: number };
  saturn?: Source & { r: number };
  galaxy?: Source;
  /** Sunrise on the Earth's limb, and the globe below it. */
  dawn?: Source;
}

const unit = ([x, y, z]: Vec3): Vec3 => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const times = (c: Vec3, k: number): Vec3 => [c[0] * k, c[1] * k, c[2] * k];

/** Direction from the craft to a source, `z` of depth per unit across. */
function toward(craft: { x: number; y: number }, s: Source, z: number): Vec3 {
  const dx = s.x - craft.x;
  const dy = craft.y - s.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  return unit([dx / d, dy / d, z]);
}

/** Direction of the sun at Saturn, as in scripts/planet, tipped to the reader. */
export const SATURN_SUN: Vec3 = unit([0.55, 0.38, 0.74]);

export function lightsAt(
  craft: { x: number; y: number },
  scene: Scene,
): Light[] {
  // starlight: always there, so the craft never goes black beside the text
  const { hole, saturn, galaxy, dawn } = scene;
  const busy = Math.min(
    1,
    Math.max(...[hole, saturn, galaxy, dawn].map((s) => s?.power ?? 0)),
  );
  const out: Light[] = [
    {
      dir: unit([-0.5, 0.55, 0.7]),
      color: times([0.62, 0.72, 0.95], 1 - busy * 0.62),
    },
  ];
  if (hole && hole.power > 0.01) {
    const d = Math.hypot(hole.x - craft.x, hole.y - craft.y);
    const near = Math.min(1, (hole.r * 1.9) / Math.max(1, d)) ** 1.1;
    out.push({
      dir: toward(craft, hole, 0.3),
      color: times([6.4, 2.7, 0.8], near * hole.power),
    });
  }
  if (saturn && saturn.power > 0.01) {
    out.push({
      dir: SATURN_SUN,
      color: times([2.7, 2.3, 1.75], saturn.power),
    });
    const d = Math.hypot(saturn.x - craft.x, saturn.y - craft.y);
    const near = Math.min(1, (saturn.r * 1.3) / Math.max(1, d));
    // light coming back off the globe and the rings, from behind
    out.push({
      dir: d < saturn.r ? [0, 0, -1] : toward(craft, saturn, -0.5),
      color: times([1.5, 1.1, 0.6], near * saturn.power),
    });
  }
  if (galaxy && galaxy.power > 0.01) {
    out.push({
      dir: toward(craft, galaxy, 0.25),
      color: times([2.9, 2.2, 1.95], galaxy.power),
    });
  }
  if (dawn && dawn.power > 0.01) {
    out.push({
      dir: toward(craft, dawn, 0.18),
      color: times([3.8, 2.75, 1.6], dawn.power),
    });
    out.push({
      dir: unit([0.1, -1, 0.35]),
      color: times([0.42, 0.72, 1.45], dawn.power),
    });
  }
  const weight = (l: Light) => l.color[0] + l.color[1] + l.color[2];
  return out.sort((a, b) => weight(b) - weight(a)).slice(0, 4);
}
