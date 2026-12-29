/**
 * Draws Voyager 1 (public/deep/voyager.bin, from scripts/voyager/model.py) in
 * a small transparent WebGL2 canvas: lit by whatever is near it, shadowing
 * itself, with an engine plume. Returns null when WebGL2 is missing.
 */
import type { Light, Vec3 } from './lights';

export interface Pose {
  /** Degrees clockwise from up the page: where the dish points. */
  heading: number;
  /** Degrees the dish leans away from the reader. */
  tilt: number;
  /** Degrees about the dish axis. */
  roll: number;
  /** Canvas px per metre. */
  scale: number;
  /** Sub-pixel offset of the bus from the canvas centre, canvas px, y up. */
  dx: number;
  dy: number;
  /** 0..1 */
  thrust: number;
  /** Seconds, for the plume's flicker. */
  time: number;
}

export interface CraftGl {
  resize(side: number): void;
  draw(pose: Pose, lights: Light[]): void;
  destroy(): void;
}

export type Mat3 = [
  ...[number, number, number],
  ...[number, number, number],
  ...[number, number, number],
];

const RAD = Math.PI / 180;

/** Body axes to view axes, column major: Rz(-heading) Rx(-tilt) Ry(roll). */
export function poseMatrix(heading: number, tilt: number, roll: number): Mat3 {
  const ch = Math.cos(-heading * RAD);
  const sh = Math.sin(-heading * RAD);
  const ct = Math.cos(-tilt * RAD);
  const st = Math.sin(-tilt * RAD);
  const cr = Math.cos(roll * RAD);
  const sr = Math.sin(roll * RAD);
  const col = (x: number, y: number, z: number): Vec3 => {
    const x1 = cr * x + sr * z;
    const z1 = -sr * x + cr * z;
    const y2 = ct * y - st * z1;
    const z2 = st * y + ct * z1;
    return [ch * x1 - sh * y2, sh * x1 + ch * y2, z2];
  };
  return [...col(1, 0, 0), ...col(0, 1, 0), ...col(0, 0, 1)];
}

const VERT = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aInfo; layout(location=2) in vec3 aNor;
uniform mat3 uRot; uniform mat3 uSun; uniform vec3 uView; // px per m, dx, dy in clip
uniform float uSide;
out vec3 vN; out vec3 vS; out vec3 vB; out float vAo; flat out int vMat;
void main(){
  vec3 b = aPos * (32767. / 2500.);
  vec3 p = uRot * b;
  vN = uRot * aNor; vB = b; vAo = aInfo.x; vMat = int(aInfo.y * 255. + .5);
  vS = uSun * p / 6.6 * .5 + .5;
  gl_Position = vec4(p.xy * uView.x * 2. / uSide + uView.yz, -p.z / 8., 1.);
}`;

const FRAG = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vN; in vec3 vS; in vec3 vB; in float vAo; flat in int vMat;
uniform vec3 uL[4]; uniform vec3 uC[4]; uniform sampler2DShadow uShadow; uniform float uThrust;
out vec4 o;
// colour, metalness; roughness apart. Same order as MATS in model.py.
const vec4 M[6] = vec4[6](vec4(.82,.80,.75,0.), vec4(.075,.073,.082,.55), vec4(.66,.66,.69,1.),
  vec4(.11,.11,.12,.5), vec4(1.,.60,.17,1.), vec4(.015,.015,.025,.2));
const float R[6] = float[6](.55, .38, .34, .5, .24, .1);
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  // foil blankets: crumple the normal in small facets
  if (vMat == 1) { vec3 c = floor(vB * 9.); n = normalize(n + (vec3(hash(c), hash(c + 7.1), hash(c + 13.7)) - .5) * .75); }
  vec3 base = M[vMat].rgb; float metal = M[vMat].a, rough = R[vMat];
  const vec3 v = vec3(0., 0., 1.);
  float nv = max(n.z, .02), a = rough * rough, a2 = a * a;
  vec3 f0 = mix(vec3(.04), base, metal), diff = base * (1. - metal);
  float s = 0.;
  vec2 t = vec2(1. / 1024.);
  float bias = .0035;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++)
    s += texture(uShadow, vec3(vS.xy + vec2(i, j) * t, vS.z - bias));
  s /= 9.;
  vec3 c = vec3(0.), refl = reflect(-v, n);
  for (int i = 0; i < 4; i++) {
    float nl = dot(n, uL[i]);
    float sh = i == 0 ? s : 1.;
    float wrap = clamp(nl, 0., 1.);
    vec3 h = normalize(uL[i] + v);
    float nh = max(dot(n, h), 0.), d = nh * nh * (a2 - 1.) + 1.;
    float spec = a2 / (3.14 * d * d) * .25 / mix(nv, 1., a) ;
    vec3 fr = f0 + (1. - f0) * pow(1. - max(dot(h, v), 0.), 5.);
    c += uC[i] * sh * wrap * (diff * .62 + fr * min(spec, 6.));
    // the source is large and near: a broad sheen on metal, a glow round edges
    c += uC[i] * f0 * pow(max(dot(refl, uL[i]), 0.), mix(14., 3., rough)) * .28 * mix(1., sh, .6);
    c += uC[i] * pow(1. - nv, 3.) * max(0., dot(n, uL[i]) * .5 + .5) * .07;
  }
  c += (diff + f0 * .5) * vec3(.040, .046, .062);
  c *= mix(.30, 1., vAo * vAo);
  // the engine lights its own underside
  c += (diff + f0) * vec3(1., .55, .22) * uThrust * 1.6 * smoothstep(.3, -.6, vB.y) * exp(-length(vB.xz) * 1.3) * max(0., .4 - n.y * 0.);
  if (vMat == 5) c += vec3(.05, .07, .12) * pow(1. - nv, 2.);
  c *= .92;
  c = clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0., 1.);
  o = vec4(pow(c, vec3(1. / 2.2)), 1.);
}`;

const DEPTH_VERT = `#version 300 es
layout(location=0) in vec3 aPos; uniform mat3 uRot; uniform mat3 uSun;
void main(){ vec3 p = uSun * (uRot * aPos * (32767. / 2500.)); gl_Position = vec4(p / 6.6, 1.); }`;
const DEPTH_FRAG = `#version 300 es
precision mediump float; void main(){}`;

// The plume: a quad along the body's axis that always faces the reader.
const FIRE_VERT = `#version 300 es
layout(location=3) in vec2 aQ; uniform mat3 uRot; uniform vec3 uView; uniform float uSide; uniform float uThrust; out vec2 q;
void main(){
  q = aQ;
  vec3 axis = uRot * vec3(0., -1., 0.);
  vec2 along = axis.xy; float l = max(length(along), .35);
  vec2 dir = normalize(along + 1e-4), side = vec2(-dir.y, dir.x);
  float len = (.8 + 4.6 * uThrust) * l;
  vec2 p = (uRot * vec3(0., -.42, 0.)).xy + dir * aQ.y * len + side * aQ.x * .62;
  gl_Position = vec4(p * uView.x * 2. / uSide + uView.yz, .2 * axis.z, 1.);
}`;
const FIRE_FRAG = `#version 300 es
precision highp float; in vec2 q; uniform float uThrust; uniform float uTime; out vec4 o;
float h(float n){ return fract(sin(n) * 43758.5453); }
float noise(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h(i), h(i+1.), f); }
void main(){
  float y = q.y, w = mix(.22, .95, pow(y, .7));
  float flick = .82 + .18 * noise(uTime * 34.) ;
  float x = q.x / w + (noise(y * 5. - uTime * 16.) - .5) * .30 * y;
  float body = exp(-x * x * 4.5) * pow(1. - y, 1.7) * smoothstep(0., .03, y);
  float core = exp(-x * x * 30.) * pow(max(0., 1. - y * 1.9), 1.4);
  float shock = .75 + .25 * cos(y * 34. - uTime * 3.) * exp(-y * 4.);
  vec3 c = (vec3(1., .50, .16) * body * .95 + vec3(.75, .85, 1.) * core * 1.5 * shock) * flick * smoothstep(0., .18, uThrust);
  c *= smoothstep(1., .72, abs(q.x));
  o = vec4(min(c, 1.), 0.);   // adds light, covers nothing
}`;

const SHADOW = 1024;

function build(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const program = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const shader = gl.createShader(type);
    if (!program || !shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  if (!program) return null;
  gl.linkProgram(program);
  return program;
}

/** View basis looking along a light, so depth runs away from the light. */
export function sunBasis(l: Vec3): Mat3 {
  const up: Vec3 = Math.abs(l[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let x: Vec3 = [
    up[1] * l[2] - up[2] * l[1],
    up[2] * l[0] - up[0] * l[2],
    up[0] * l[1] - up[1] * l[0],
  ];
  const n = Math.hypot(...x);
  x = [x[0] / n, x[1] / n, x[2] / n];
  const y: Vec3 = [
    l[1] * x[2] - l[2] * x[1],
    l[2] * x[0] - l[0] * x[2],
    l[0] * x[1] - l[1] * x[0],
  ];
  // rows x, y, -l
  return [x[0], y[0], -l[0], x[1], y[1], -l[1], x[2], y[2], -l[2]];
}

export async function createCraft(
  canvas: HTMLCanvasElement,
): Promise<CraftGl | null> {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: 'low-power',
  });
  if (!gl) return null;
  const res = await fetch('/deep/voyager.bin');
  if (!res.ok) return null;
  const file = await res.arrayBuffer();
  const view = new DataView(file);
  const nv = view.getUint32(4, true);
  const ni = view.getUint32(8, true);

  const main = build(gl, VERT, FRAG);
  const depth = build(gl, DEPTH_VERT, DEPTH_FRAG);
  const fire = build(gl, FIRE_VERT, FIRE_FRAG);
  if (!main || !depth || !fire) return null;
  // let the driver compile before asking how it went (asking blocks)
  for (let i = 0; i < 10; i += 1)
    await new Promise((next) => requestAnimationFrame(next));
  for (const p of [main, depth, fire])
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;

  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Uint8Array(file, 12, nv * 12),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.SHORT, true, 12, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.UNSIGNED_BYTE, true, 12, 6);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 3, gl.BYTE, true, 12, 8);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint8Array(file, 12 + nv * 12, ni * 2),
    gl.STATIC_DRAW,
  );
  const craftVao = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
  const fireVao = gl.createVertexArray();
  gl.bindVertexArray(fireVao);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0);

  const map = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_COMPARE_MODE,
    gl.COMPARE_REF_TO_TEXTURE,
  );
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.TEXTURE_2D,
    map,
    0,
  );
  gl.drawBuffers([gl.NONE]);
  gl.enable(gl.DEPTH_TEST);

  let side = 1;
  const at = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
  const dirs = new Float32Array(12);
  const cols = new Float32Array(12);
  return {
    resize(next) {
      side = next;
      canvas.width = next;
      canvas.height = next;
    },
    draw(pose, lights) {
      const rot = poseMatrix(pose.heading, pose.tilt, pose.roll);
      dirs.fill(0);
      cols.fill(0);
      lights.slice(0, 4).forEach((l, i) => {
        dirs.set(l.dir, i * 3);
        cols.set(l.color, i * 3);
      });
      const sun = sunBasis(lights[0]?.dir ?? [0, 0, 1]);

      gl.bindVertexArray(craftVao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, SHADOW, SHADOW);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL call, not a hook
      gl.useProgram(depth);
      gl.uniformMatrix3fv(at(depth, 'uRot'), false, rot);
      gl.uniformMatrix3fv(at(depth, 'uSun'), false, sun);
      gl.drawElements(gl.TRIANGLES, ni, gl.UNSIGNED_SHORT, 0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, side, side);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const place: [number, number, number] = [
        pose.scale,
        (pose.dx * 2) / side,
        (pose.dy * 2) / side,
      ];
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL call, not a hook
      gl.useProgram(main);
      gl.uniformMatrix3fv(at(main, 'uRot'), false, rot);
      gl.uniformMatrix3fv(at(main, 'uSun'), false, sun);
      gl.uniform3f(at(main, 'uView'), ...place);
      gl.uniform1f(at(main, 'uSide'), side);
      gl.uniform1f(at(main, 'uThrust'), pose.thrust);
      gl.uniform3fv(at(main, 'uL'), dirs);
      gl.uniform3fv(at(main, 'uC'), cols);
      gl.uniform1i(at(main, 'uShadow'), 0);
      gl.drawElements(gl.TRIANGLES, ni, gl.UNSIGNED_SHORT, 0);

      if (pose.thrust > 0.01) {
        gl.bindVertexArray(fireVao);
        // biome-ignore lint/correctness/useHookAtTopLevel: WebGL call, not a hook
        gl.useProgram(fire);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.depthMask(false);
        gl.uniformMatrix3fv(at(fire, 'uRot'), false, rot);
        gl.uniform3f(at(fire, 'uView'), ...place);
        gl.uniform1f(at(fire, 'uSide'), side);
        gl.uniform1f(at(fire, 'uThrust'), pose.thrust);
        gl.uniform1f(at(fire, 'uTime'), pose.time);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    },
    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
