import { programsReady } from '../../utils/glReady';

/**
 * Saturn, turning. Same scene as the still (scripts/planet), as one
 * small fragment shader over a still-sized canvas: the bands drift at slightly
 * different speeds and the ring carries faint clumps around. Returns null when
 * WebGL is missing, and the still stays.
 */
export interface PlanetGl {
  /** `shade`: craft x, y and dish radius in globe radii, and strength. */
  draw(
    seconds: number,
    shade?: readonly [number, number, number, number],
  ): void;
  resize(width: number, height: number): void;
  destroy(): void;
}

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uT; uniform vec4 uCraft; // x, y, radius (globe radii), strength
uniform sampler2D uBands, uRing;
const float PI = 3.14159265, R0 = 1.22, R1 = 2.30, OB = .902;
const vec3 S = vec3(.87134, .38501, -.30396);       // sun
const float CT = .961262, ST = .275637;             // ring tilt, 16 deg
const vec3 SUNC = vec3(1., .86, .68);

vec4 ring(float r) {
  float u = clamp((r - R0) / (R1 - R0), 0., 1.);
  float on = step(R0, r) * step(r, R1);
  return vec4(texture2D(uRing, vec2(u, .25)).rgb, texture2D(uRing, vec2(u, .75)).r * on);
}
float bands(float lat, float lon) {
  // speeds differ by latitude; two copies cross-fade so the shear never builds up
  float spin = uT / 38., wind = sin(lat * 17.) * .5 + sin(lat * 7. + 1.) * .5;
  float a = fract(uT / 36.), b = fract(a + .5);
  float v = .5 - lat / PI;
  float u = lon / (2. * PI) - spin;
  float ta = texture2D(uBands, vec2(u + (a - .5) * wind * .02, v)).r;
  float tb = texture2D(uBands, vec2(u + (b - .5) * wind * .02, v)).r;
  return mix(ta, tb, abs(a * 2. - 1.));
}
float hash(float n) { return fract(sin(n * 91.17) * 43758.5453); }
float clumps(float r, float ang) {
  // strands go round at their own speed, in lanes, so nothing shears apart
  float lane = floor(r * 40.), turn = uT * .34 * pow(1.6 / r, 1.5);
  float x = (ang + turn + hash(lane) * 6.283) / 6.283 * 7.;
  float i = floor(x), f = smoothstep(0., 1., fract(x));
  return mix(hash(mod(i, 7.) + lane * 13.), hash(mod(i + 1., 7.) + lane * 13.), f);
}
float spokes(float r, float ang) {
  // the dark smudges Voyager found on the B ring: they turn with the planet,
  // all at one speed, and lean as they fade
  float band = smoothstep(1.56, 1.66, r) * (1. - smoothstep(1.86, 1.94, r));
  if (band <= 0.) return 0.;
  float a = (ang + uT * .30 + (r - 1.75) * .55) / 6.283 * 13.;
  float i = floor(a), k = mod(i, 13.), f = fract(a) - .5 + (hash(k) - .5) * .4;
  float w = .10 + .13 * hash(k + 5.), live = smoothstep(.25, .75, .5 + .5 * sin(uT * .21 + k * 2.4));
  return band * exp(-f * f / (w * w)) * live * step(.28, hash(k + 9.));
}
/** Shade of the craft on a point of the scene; it flies just in front. */
float eclipse(vec3 p) {
  if (uCraft.w <= 0.) return 1.;
  const vec3 L = vec3(.551, .381, .742);
  vec3 d = p - vec3(uCraft.xy, 1.55);
  float far = dot(d, -L);
  if (far < 0.) return 1.;
  vec3 e = d + L * far;
  float dish = length(e * vec3(1., 1.25, 1.)), soft = .018 + far * .030;
  float arm = max(abs(e.y + e.x * .2) - uCraft.z * .10, abs(e.x) - uCraft.z * 2.1);
  float k = max(1. - smoothstep(uCraft.z - soft, uCraft.z + soft, dish), .55 * (1. - smoothstep(-soft * .4, soft, arm)));
  return 1. - k * uCraft.w;
}
void main() {
  vec2 q = (gl_FragCoord.xy / uRes - .5) * vec2(1900., 1010.) / 370.;
  float px = 1900. / 370. / uRes.x;
  float x = q.x, y = q.y, q2 = x * x + (y / OB) * (y / OB);
  float cov = 1. - smoothstep(1. - px, 1. + px, sqrt(q2));
  float z = sqrt(max(0., 1. - q2));
  vec3 n = vec3(x, y / OB, z);
  float lat = asin(clamp(n.y * CT + n.z * ST, -1., 1.));
  float lon = atan(n.x, -n.y * ST + n.z * CT);
  float t = cov > 0. ? bands(lat, lon) : 0.;
  vec3 alb = t < .5 ? mix(vec3(.50, .29, .15), vec3(.82, .55, .32), t * 2.)
                    : mix(vec3(.82, .55, .32), vec3(1., .82, .61), t * 2. - 1.);
  float nl = dot(n, S);
  float lit = smoothstep(-.06, .35, nl) * (.12 + .88 * max(nl, 0.));
  float pn = n.y * CT * OB + n.z * ST, sn = S.y * CT + S.z * ST, tt = -pn / sn;
  vec3 h = vec3(n.x, n.y * OB, n.z) + tt * S;
  float shade = 1. - (tt > 0. ? ring(length(h)).a : 0.) * .82;
  shade *= eclipse(vec3(n.x, n.y * OB, n.z));
  vec3 body = alb * lit * shade * 2.3 * SUNC;
  body += pow(clamp(1. - n.z, 0., 1.), 3.2) * smoothstep(-.25, .6, nl) * vec3(1., .70, .38) * .42;
  body += alb * vec3(.5, .7, 1.) * .012;

  float zr = -(y * CT) / ST;
  vec3 rp = vec3(x, y, zr);
  float rad = length(rp);
  vec4 rg = ring(rad);
  float dp = dot(rp, S), perp = sqrt(max(0., rad * rad - dp * dp));
  float sh = 1. - (1. - smoothstep(.93, 1.03, perp)) * step(dp, 0.);
  float fwd = .55 + .45 * clamp(-(x * S.x + y * S.y) / max(rad, .001), 0., 1.);
  float ang = atan(-y * ST + zr * CT, x);
  float cl = rg.a > 0. ? (.80 + .40 * clumps(rad, ang)) * (1. - .42 * spokes(rad, ang)) : 1.;
  sh *= eclipse(rp);
  vec3 rc = rg.rgb * (sh * .50 * (.45 + .75 * fwd) * cl + .010) * SUNC;
  float fr = rg.a * .94 * ((zr > z || cov <= 0.) ? 1. : 1. - cov);
  vec3 c = (body * cov * (1. - fr) + rc * fr) * .90;
  float al = 1. - (1. - cov) * (1. - fr);
  c = clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0., 1.);
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c));
  gl_FragColor = vec4(min(c, vec3(al)), al);
}`;

const loadImage = async (src: string) => {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`could not load ${src}`);
  return createImageBitmap(await res.blob());
};

/** Setup is spread over frames, so no single one is held up. */
const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

export async function createPlanet(
  canvas: HTMLCanvasElement,
): Promise<PlanetGl | null> {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    powerPreference: 'low-power',
  });
  if (!gl) return null;
  const [bands, ring] = await Promise.all([
    loadImage('/deep/planet-bands.webp'),
    loadImage('/deep/planet-ring.png'),
  ]);
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  if (!(await programsReady(gl, [program]))) return null;
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL call, not a hook
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const texture = (unit: number, img: ImageBitmap, wrapX: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapX);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };
  await nextFrame();
  texture(0, bands, gl.REPEAT);
  await nextFrame();
  texture(1, ring, gl.CLAMP_TO_EDGE);
  const at = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform1i(at('uBands'), 0);
  gl.uniform1i(at('uRing'), 1);
  const uRes = at('uRes');
  const uT = at('uT');
  const uCraft = at('uCraft');
  // The first draw is slow whatever its size, so it is a tiny one, unseen.
  canvas.width = 16;
  canvas.height = 16;
  gl.viewport(0, 0, 16, 16);
  gl.uniform2f(uRes, 16, 16);
  gl.uniform4f(uCraft, 0, 0, 1, 0);
  await nextFrame();
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  await nextFrame();
  return {
    draw(seconds, shade = [0, 0, 1, 0]) {
      gl.uniform4f(uCraft, ...shade);
      gl.uniform1f(uT, seconds);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    resize(width, height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uRes, width, height);
    },
    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
