/**
 * Renders the black-hole posters from the live shader.
 *
 *   flock /tmp/pw.lock node scripts/render-blackhole.mjs
 *
 * Reads src/components/blackhole/blackHoleShader.ts as text (so the shader has
 * one source of truth), renders in headless Chromium on SwiftShader at 2x
 * supersampling in scissored strips, and writes the WebP posters to
 * public/space/ plus debug PNGs to /workspace/design-review/space/art/.
 * Optional arg: poster name to render only that one (wide | tall).
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './lib/captureEarth.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public/space');
const debugDir = process.env.BH_DEBUG_DIR ?? '/workspace/design-review/space/art';
const MAX_BYTES = 250 * 1024;

async function readShader() {
  const text = await readFile(
    path.join(root, 'src/components/blackhole/blackHoleShader.ts'),
    'utf8',
  );
  const found = {};
  for (const m of text.matchAll(/export const (\w+) = `([^`]*)`;/g)) found[m[1]] = m[2];
  for (const k of ['BLACK_HOLE_VERT', 'BLACK_HOLE_FRAG', 'BLACK_HOLE_FRAMING_JSON']) {
    if (!found[k]) throw new Error(`Could not extract ${k} from blackHoleShader.ts`);
  }
  return {
    vert: found.BLACK_HOLE_VERT,
    frag: found.BLACK_HOLE_FRAG,
    framing: JSON.parse(found.BLACK_HOLE_FRAMING_JSON),
  };
}

const SS = 2;
const POSTERS = [
  {
    key: 'wide',
    width: 2400,
    height: 1200,
    outputs: [
      { file: 'blackhole-wide-2400.webp', width: 2400 },
      { file: 'blackhole-wide-1200.webp', width: 1200 },
    ],
  },
  {
    key: 'tall',
    width: 900,
    height: 1200,
    outputs: [{ file: 'blackhole-tall-900.webp', width: 900 }],
  },
];

/** Runs inside the page. */
async function renderInPage({ vert, frag, job, framing, ss, maxBytes }) {
  const W = job.width * ss;
  const H = job.height * ss;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const gl = canvas.getContext('webgl', {
    preserveDrawingBuffer: true,
    antialias: false,
    alpha: false,
  });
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

  const f = framing[job.key];
  gl.viewport(0, 0, W, H);
  gl.uniform2f(gl.getUniformLocation(program, 'uRes'), W, H);
  gl.uniform1f(gl.getUniformLocation(program, 'uTime'), framing.time);
  gl.uniform2f(gl.getUniformLocation(program, 'uCenter'), f.center[0], f.center[1]);
  gl.uniform1f(gl.getUniformLocation(program, 'uScale'), f.scale);
  gl.uniform1f(gl.getUniformLocation(program, 'uInc'), framing.inc);
  // Grain is applied at supersampled res, so it softens on downscale: push it.
  gl.uniform1f(gl.getUniformLocation(program, 'uGrain'), 0.05);
  gl.uniform1f(gl.getUniformLocation(program, 'uSteps'), 150);
  gl.uniform1f(gl.getUniformLocation(program, 'uStarScale'), ss);

  gl.enable(gl.SCISSOR_TEST);
  const STRIP = 48;
  const px = new Uint8Array(4);
  for (let y = 0; y < H; y += STRIP) {
    const h = Math.min(STRIP, H - y);
    gl.scissor(0, y, W, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // forces completion
  }

  const resample = (src, w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, w, h);
    return c;
  };
  const b64 = (url) => url.slice(url.indexOf(',') + 1);

  // Halve step by step for clean box filtering.
  let current = canvas;
  let cw = W;
  let ch = H;
  const stages = {};
  while (cw > job.width) {
    cw = Math.max(job.width, Math.round(cw / 2));
    ch = Math.round((cw / job.width) * job.height);
    current = resample(current, cw, ch);
    stages[cw] = current;
  }
  stages[job.width] = stages[job.width] ?? resample(canvas, job.width, job.height);
  // Make sure every requested output width exists.
  const results = [];
  for (const out of job.outputs) {
    const src = stages[out.width] ?? resample(stages[job.width], out.width, Math.round((out.width / job.width) * job.height));
    let q = 0.82;
    let url = src.toDataURL('image/webp', q);
    while (url.length * 0.75 > maxBytes && q > 0.55) {
      q -= 0.05;
      url = src.toDataURL('image/webp', q);
    }
    results.push({ file: out.file, quality: Number(q.toFixed(2)), data: b64(url) });
  }
  const debug = b64(stages[job.width].toDataURL('image/png'));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return { results, debug };
}

async function main() {
  const only = process.argv[2];
  const { vert, frag, framing } = await readShader();
  await mkdir(outDir, { recursive: true });
  await mkdir(debugDir, { recursive: true });

  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.type() === 'warning') {
        console.log(`[page ${msg.type()}] ${msg.text()}`);
      }
    });
    page.on('pageerror', (err) => console.log(`[page error] ${err.message}`));
    await page.setContent('<!doctype html><body style="margin:0"></body>');

    for (const job of POSTERS) {
      if (only && only !== job.key) continue;
      const started = Date.now();
      console.log(`Rendering ${job.key} ${job.width}x${job.height} at ${SS}x ...`);
      const { results, debug } = await page.evaluate(renderInPage, {
        vert,
        frag,
        job,
        framing,
        ss: SS,
        maxBytes: MAX_BYTES,
      });
      for (const r of results) {
        const buf = Buffer.from(r.data, 'base64');
        await writeFile(path.join(outDir, r.file), buf);
        const kb = (buf.length / 1024).toFixed(1);
        const flag = buf.length > MAX_BYTES ? '  (OVER 250 KB)' : '';
        console.log(`  ${r.file}: ${kb} KB (q=${r.quality})${flag}`);
      }
      const png = path.join(debugDir, `blackhole-${job.key}.png`);
      await writeFile(png, Buffer.from(debug, 'base64'));
      console.log(`  debug png: ${png}  (${((Date.now() - started) / 1000).toFixed(0)}s)`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
