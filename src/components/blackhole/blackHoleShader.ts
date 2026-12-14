/**
 * Black-hole fragment shader, shared by BlackHoleCanvas (live) and
 * scripts/render-blackhole.mjs (posters). The script reads this file as text
 * and pulls out the template literals below, so keep every export as
 * `export const NAME = \`...\`;` with no backticks, backslashes or dollar-brace
 * sequences inside.
 *
 * Method: cheap real geodesic. Each pixel casts a ray from a camera 60 rs
 * away (rs = 1) and bends it with the Schwarzschild photon acceleration
 * a = -1.5 h^2 x / r^5. The thin disk (y = 0, 3..15 rs) is hit wherever the
 * ray crosses the plane, so the lensed far side over the top and under the
 * bottom, plus the near-side band, fall out of the same march. Rays that
 * escape sample a direction-hashed starfield, so stars lens for free.
 * GLSL ES 1.0 (WebGL1) so it runs everywhere.
 */

/** Shared framing/animation numbers (JSON so the node script can read them). */
export const BLACK_HOLE_FRAMING_JSON = `{
  "time": 14,
  "inc": 11,
  "wide": { "center": [0.5, 0.42], "scale": 0.108 },
  "tall": { "center": [0.5, 0.54], "scale": 0.062 }
}`;

export const BLACK_HOLE_VERT = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const BLACK_HOLE_FRAG = `
precision highp float;

uniform vec2 uRes;      // drawing buffer size in px
uniform float uTime;    // seconds (disk rotation)
uniform vec2 uCenter;   // hole center, fraction of buffer (GL origin bottom-left)
uniform float uScale;   // shadow radius as a fraction of buffer height
uniform float uInc;     // inclination above the disk plane, degrees
uniform float uGrain;   // grain amplitude
uniform float uSteps;   // march step budget (<= STEPS), lowered when slow
uniform float uStarScale; // buffer px per poster px (poster render: 2)

#define STEPS 150
#define PI 3.14159265
#define RIN 3.0
#define ROUT 22.0
#define CAMD 60.0
#define SHADOW 2.598
#define OMEGA 0.5
#define PERIOD 80.0

float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 hash33(vec3 p3) {
  p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yxz + 33.33);
  return fract((p3.xxy + p3.yxx) * p3.zyx);
}

float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash13(i);
  float b = hash13(i + vec3(1.0, 0.0, 0.0));
  float c = hash13(i + vec3(0.0, 1.0, 0.0));
  float d = hash13(i + vec3(1.0, 1.0, 0.0));
  float e = hash13(i + vec3(0.0, 0.0, 1.0));
  float g = hash13(i + vec3(1.0, 0.0, 1.0));
  float h = hash13(i + vec3(0.0, 1.0, 1.0));
  float k = hash13(i + vec3(1.0, 1.0, 1.0));
  return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y),
             mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z);
}

float fbm(vec3 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + vec3(1.7, 9.2, 3.1);
    a *= 0.5;
  }
  return s;
}

// Blackbody-ish ramp: ember -> #ff6a2b -> #ffb04a -> white-hot -> blue-white.
vec3 ramp(float t) {
  vec3 c = vec3(0.02, 0.0, 0.0);
  c = mix(c, vec3(0.5, 0.09, 0.02), smoothstep(0.05, 0.25, t));
  c = mix(c, vec3(1.0, 0.42, 0.17), smoothstep(0.25, 0.45, t));
  c = mix(c, vec3(1.0, 0.69, 0.29), smoothstep(0.45, 0.65, t));
  c = mix(c, vec3(1.0, 0.92, 0.76), smoothstep(0.65, 0.95, t));
  c = mix(c, vec3(0.85, 0.92, 1.0), smoothstep(1.0, 1.5, t));
  return c;
}

// Streaks: fbm stretched along the orbit, sheared by Keplerian rotation.
float diskNoise(float rd, float ang, float t) {
  float a = ang + OMEGA * pow(rd, -1.5) * t;
  vec3 p = vec3(cos(a) * 2.4, sin(a) * 2.4, rd * 4.5);
  return fbm(p);
}

// Emission (rgb) and opacity (a) of the disk at plane point P, seen along ray dir vel.
vec4 diskShade(vec3 P, vec3 vel) {
  float rd = length(P.xz);
  float edge = smoothstep(RIN, RIN + 0.12, rd) * (1.0 - smoothstep(11.0, ROUT, rd));
  if (edge < 0.002) return vec4(0.0);

  float ang = atan(P.z, P.x);
  float t1 = mod(uTime, PERIOD);
  float t2 = mod(uTime + PERIOD * 0.5, PERIOD);
  float w1 = 1.0 - abs(2.0 * t1 / PERIOD - 1.0);
  float n = w1 * diskNoise(rd, ang, t1) + (1.0 - w1) * diskNoise(rd, ang, t2);
  float streak = smoothstep(0.28, 0.72, n);

  // Orbit is clockwise from above: the left side approaches the camera.
  vec3 tang = normalize(vec3(P.z, 0.0, -P.x));
  float beta = 1.2 * sqrt(0.5 / rd);
  float bn = beta * dot(tang, -vel);
  float dop = sqrt(1.0 - beta * beta) / (1.0 - bn);
  float g = dop * sqrt(max(1.0 - 1.0 / rd, 0.1));

  float t = pow(RIN / rd, 0.75);
  float teff = 1.15 * t * g;
  float inten = 1.8 * pow(t, 2.0) * pow(g, 1.8) * mix(0.3, 1.7, streak);
  inten *= 1.0 + 2.4 * exp(-(rd - RIN) * 2.5);

  vec3 c = ramp(teff) * inten;
  float alpha = edge * mix(0.5, 0.95, streak);
  return vec4(c, alpha);
}

// sigmaP: kernel radius in cell units. Capped and windowed so a star never
// reaches its cell edge (no square clipped fragments at any resolution).
vec3 starLayer(vec3 d, float K, float dens, float sigmaP, float bright) {
  vec3 p = d * K;
  vec3 c = floor(p);
  vec3 h = hash33(c);
  if (h.x > dens) return vec3(0.0);
  vec3 sp = c + 0.2 + 0.6 * hash33(c + 7.1);
  vec3 fc3 = abs(p - c - 0.5);
  float win = 1.0 - smoothstep(0.34, 0.5, max(fc3.x, max(fc3.y, fc3.z)));
  float dd = length(p - sp);
  float mag = hash13(c + 3.3);
  float sg = min(sigmaP * (0.8 + 1.2 * mag * mag), 0.075);
  float inten = bright * (0.2 + 3.0 * mag * mag * mag) * exp(-0.5 * dd * dd / (sg * sg)) * win;
  vec3 tint = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.82, 0.58), hash13(c + 5.5));
  return tint * inten;
}

void main() {
  vec2 fc = gl_FragCoord.xy;
  vec2 uv = fc / uRes;
  vec2 q = (uv - uCenter) * vec2(uRes.x / uRes.y, 1.0) / uScale; // 1.0 = shadow radius
  vec2 qs = q * SHADOW;
  float rl = length(q);

  float inc = radians(uInc);
  vec3 camdir = vec3(0.0, sin(inc), cos(inc));
  vec3 right = vec3(1.0, 0.0, 0.0);
  vec3 up = vec3(0.0, cos(inc), -sin(inc));

  vec3 pos = camdir * CAMD;
  vec3 target = right * qs.x + up * qs.y;
  vec3 vel = normalize(target - pos);

  vec3 col = vec3(0.0);
  float trans = 1.0;
  bool escaped = false;
  bool opaque = false;
  float rmin = 1000.0;

  for (int i = 0; i < STEPS; i++) {
    if (float(i) >= uSteps) break;
    float r = length(pos);
    rmin = min(rmin, r);
    if (r < 1.0) break;
    if (r > 45.0 && dot(pos, vel) > 0.0) {
      escaped = true;
      break;
    }
    float dt = clamp(0.05 * r, 0.03, 1.2) + max(0.0, r - 25.0) * 0.08;
    vec3 hv = cross(pos, vel);
    float h2 = dot(hv, hv);
    vec3 acc = -1.5 * h2 * pos / (r * r * r * r * r);
    vec3 nv = normalize(vel + acc * dt);
    vec3 np = pos + nv * dt;

    if (pos.y * np.y < 0.0) {
      float f = pos.y / (pos.y - np.y);
      vec3 P = mix(pos, np, f);
      vec4 d = diskShade(P, nv);
      col += trans * d.rgb * d.a;
      trans *= 1.0 - d.a;
      if (trans < 0.02) {
        opaque = true;
        break;
      }
    }
    pos = np;
    vel = nv;
  }

  // Dark top so footer copy stays readable: only stars and haze are dimmed.
  float topFade = mix(0.3, 1.0, smoothstep(0.0, 0.4, 1.0 - uv.y));

  // Rays that fell in (or ran out of steps orbiting) show black.
  bool dead = !escaped && !opaque;
  float side = 1.0 - 0.3 * q.x / max(rl, 0.01);

  if (escaped) {
    float pixAng = SHADOW / (uRes.y * uScale) / CAMD; // radians per buffer px
    // Kernel sizes are in poster pixels, so stars match the poster at any
    // buffer resolution; never thinner than ~0.65 buffer px.
    float s1 = max(0.65, 0.75 * uStarScale);
    float s2 = max(0.65, 0.8 * uStarScale);
    float s3 = max(0.65, 0.9 * uStarScale);
    vec3 s = starLayer(vel, 150.0, 0.12, 150.0 * pixAng * s1, 0.7)
           + starLayer(vel, 90.0, 0.16, 90.0 * pixAng * s2, 1.4)
           + starLayer(vel, 40.0, 0.09, 40.0 * pixAng * s3, 2.4);
    col += trans * s * topFade;

    // Faint galactic haze band, lensed with the rays (blue-violet, dusty).
    vec3 bandN = normalize(vec3(0.35, 0.85, -0.2));
    float bs = dot(vel, bandN);
    float band = exp(-0.5 * bs * bs / (0.075 * 0.075));
    float dust = 0.35 + 1.3 * fbm(vel * 14.0 + 3.0);
    col += trans * vec3(0.34, 0.36, 0.62) * 0.075 * band * dust * topFade;
  }

  // Photon ring from the march itself: rays that graze the photon sphere
  // (closest approach near 1.5 rs) glow, so it hugs the integrated shadow.
  float gr = (rmin - 1.5) / 0.17;
  float gw = (rmin - 1.5) / 0.7;
  float ring = exp(-gr * gr) + 0.22 * exp(-gw * gw);
  ring *= step(1.2, rmin);
  col += vec3(1.0, 0.9, 0.7) * ring * side * (0.4 + 0.6 * trans) * 1.5;

  // Cheap bloom: amber glow around the hole and along the disk plane.
  float aboveHole = exp(-max(rl - 1.0, 0.0) * 1.6);
  vec2 e = vec2(q.x / 6.0, (q.y + 0.3) / 0.9);
  float plane = exp(-pow(length(e), 1.4) * 2.2);
  float halo = (0.13 * aboveHole + 0.12 * plane) * (dead ? 0.0 : 1.0);
  col += vec3(1.0, 0.58, 0.22) * halo * (1.0 - 0.3 * q.x / 6.0) * mix(topFade, 1.0, 0.4);

  col = 1.0 - exp(-col * 1.25);

  vec2 v = uv - 0.5;
  col *= 1.0 - 0.45 * dot(v, v);

  float grain = hash13(vec3(fc, uTime * 37.0)) - 0.5;
  col += grain * uGrain * (0.35 + col.r + col.g);

  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;
