/**
 * Renders the decorative spiral galaxy (public/space/galaxy-{1600,800}.webp)
 * from a GLSL fragment shader in headless Chromium (SwiftShader WebGL),
 * in scissored strips like render-blackhole.mjs. Opaque black background that
 * fades to black inside the art; blend with mix-blend-mode: screen.
 *
 *   flock /tmp/pw.lock node scripts/render-space-art.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './lib/captureEarth.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public/space');

const VERT = `attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 uRes;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
vec2 hash22(vec2 p) {
  float n = hash21(p);
  return vec2(n, hash21(p + n * 17.17));
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x),
             mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = m * p; a *= 0.5; }
  return s;
}
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec2 uv = (gl_FragCoord.xy / uRes - 0.5) * 2.0;
  float inc = radians(57.0);
  float pa = radians(-30.0);
  mat2 rot = mat2(cos(pa), -sin(pa), sin(pa), cos(pa));
  vec2 p = rot * uv;
  vec2 q = vec2(p.x, p.y / cos(inc));
  float r = length(q);
  float th = atan(q.y, q.x);

  float pitch = 0.32;
  float warp = fbm(q * 3.0 + 7.0);
  float ph = 2.0 * (th - log(max(r, 1e-3)) / tan(pitch)) + warp * 0.8;
  float armsT = pow(0.5 + 0.5 * cos(ph), 3.0) * smoothstep(0.04, 0.22, r);

  float disk = exp(-r / 0.28);
  float tex = 0.75 + 0.5 * fbm(q * 6.0);
  float bright = disk * (0.22 + 1.7 * armsT) * tex;

  // Dust: phase-shifted arm term on the inner edge, patchy, only on bright arms.
  float dph = ph + 0.9;
  float lane = smoothstep(0.72, 0.98, 0.5 + 0.5 * cos(dph));
  float dust = lane * smoothstep(0.35, 0.7, fbm(q * 14.0)) * smoothstep(0.08, 0.2, r);
  bright *= 1.0 - 0.55 * dust * smoothstep(0.1, 0.5, armsT + 0.25);

  vec3 warm = vec3(1.0, 0.886, 0.69);
  vec3 armC = vec3(0.81, 0.88, 1.0);
  vec3 outerC = vec3(0.56, 0.69, 1.0);
  vec3 col = mix(armC, outerC, smoothstep(0.3, 0.9, r));
  // Bluer crests (#a9c4ff), warmer inter-arm.
  col = mix(col, vec3(0.663, 0.769, 1.0), 0.6 * armsT);
  col = mix(col, vec3(1.0, 0.9, 0.76), 0.35 * (1.0 - armsT) * exp(-r / 0.5));
  col = mix(col, warm, 0.7 * exp(-r / 0.12));
  vec3 c = col * bright * 0.95;

  // Bulge: rounder than the disk, plus a soft halo.
  vec2 qb = vec2(p.x, p.y / mix(cos(inc), 1.0, 0.55));
  float rb = length(qb);
  c += warm * (1.6 * exp(-pow(rb / 0.06, 1.2)) + 0.32 * exp(-rb / 0.15));

  // Resolved-star grain: ~1px hashed points, denser where the arms are bright.
  vec2 gc = gl_FragCoord.xy / 1.15;
  vec2 gid = floor(gc);
  float gh = hash21(gid + 41.7);
  float gdens = clamp(bright * 2.2, 0.0, 1.0);
  float gp = step(1.0 - 0.32 * gdens, gh);
  float gI = pow(hash21(gid + 8.3), 2.0);
  vec3 gcol = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.92, 0.8), hash21(gid + 2.9) * (1.0 - armsT));
  c += gcol * gp * gI * (0.35 + 0.9 * armsT) * (0.5 + gdens);

  // HII knots (pinkish) and blue-white clusters on arm crests.
  vec2 cell = q * 60.0;
  vec2 id = floor(cell);
  vec2 hp = hash22(id);
  float chance = hash21(id + 3.7);
  float on = step(chance, 0.12 * smoothstep(0.5, 0.9, armsT) * smoothstep(0.1, 0.3, r) * disk * 3.0);
  float dk = length(fract(cell) - hp);
  float knot = on * exp(-dk * dk * 90.0);
  vec3 kc = hash21(id + 9.1) < 0.35 ? vec3(1.0, 0.55, 0.72) : vec3(0.8, 0.9, 1.0);
  c += kc * knot * 0.9;

  // Sparse foreground stars (screen space).
  vec2 sc = uv * 140.0;
  vec2 sid = floor(sc);
  float sh = hash21(sid + 21.3);
  float star = step(0.992, sh) * exp(-pow(length(fract(sc) - hash22(sid + 5.5)), 2.0) * 160.0);
  c += mix(vec3(0.85, 0.9, 1.0), vec3(1.0, 0.9, 0.75), hash21(sid)) * star * pow(hash21(sid + 2.2), 3.0) * 1.2;

  c = aces(c * 1.1);
  c = pow(c, vec3(1.0 / 1.05));
  float vig = 1.0 - smoothstep(0.55, 0.97, length(uv));
  c *= vig * vig * (3.0 - 2.0 * vig) ;
  c += (hash21(gl_FragCoord.xy) - 0.5) * 0.006 * vig;
  gl_FragColor = vec4(max(c, 0.0), 1.0);
}
`;

/** Runs inside the page. */
async function renderInPage({ vert, frag, size, outs }) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, alpha: false });
  if (!gl) throw new Error('WebGL unavailable');
  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error(`Shader compile failed:\n${gl.getShaderInfoLog(s)}`);
    }
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vert));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Link failed: ${gl.getProgramInfoLog(program)}`);
  }
  gl.useProgram(program);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, size, size);
  gl.uniform2f(gl.getUniformLocation(program, 'uRes'), size, size);

  gl.enable(gl.SCISSOR_TEST);
  const STRIP = 48;
  const px = new Uint8Array(4);
  for (let y = 0; y < size; y += STRIP) {
    gl.scissor(0, y, size, Math.min(STRIP, size - y));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  }

  const results = [];
  for (const out of outs) {
    let src = canvas;
    let w = size;
    while (w > out) {
      const next = Math.max(out, Math.round(w / 2));
      const c = document.createElement('canvas');
      c.width = c.height = next;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(src, 0, 0, next, next);
      src = c;
      w = next;
    }
    results.push({ size: out, data: src.toDataURL('image/webp', 0.82).split(',')[1] });
  }
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return results;
}

const browser = await launchBrowser();
try {
  await mkdir(outDir, { recursive: true });
  const page = await browser.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') console.log(`[page ${m.type()}] ${m.text()}`);
  });
  page.on('pageerror', (e) => console.log(`[page error] ${e.message}`));
  await page.setContent('<!doctype html><body style="margin:0"></body>');
  const results = await page.evaluate(renderInPage, { vert: VERT, frag: FRAG, size: 1600, outs: [1600, 800] });
  for (const r of results) {
    const buf = Buffer.from(r.data, 'base64');
    await writeFile(path.join(outDir, `galaxy-${r.size}.webp`), buf);
    console.log(`galaxy-${r.size}.webp`, buf.length, 'bytes');
  }
} finally {
  await browser.close();
}
