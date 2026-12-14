/**
 * Renders the decorative spiral galaxy (public/space/galaxy-{1600,800}.webp)
 * with canvas 2D in headless Chromium. Black background, meant to be blended
 * with mix-blend-mode: screen.
 *
 *   flock /tmp/pw.lock node scripts/render-space-art.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { launchBrowser } from './lib/captureEarth.mjs';

const OUT = new URL('../public/space/', import.meta.url);

function draw({ size, particles }) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  let s = 1337;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 2;
  const R = size * 0.46;
  const tilt = 0.52;
  const rot = -0.45;
  const cx = size / 2;
  const cy = size / 2;
  const k0 = size / 1600;
  const proj = (x, y) => {
    const yy = y * tilt;
    return [
      cx + x * Math.cos(rot) - yy * Math.sin(rot),
      cy + x * Math.sin(rot) + yy * Math.cos(rot),
    ];
  };
  g.globalCompositeOperation = 'lighter';
  const arms = 2;
  const wind = 3.1;
  const lerp = (a, b, t) => a + (b - a) * t;
  const col = (t) => {
    const warm = [255, 196, 120];
    const mid = [200, 210, 255];
    const blue = [110, 150, 255];
    const a = t < 0.35 ? warm : mid;
    const b = t < 0.35 ? mid : blue;
    const u = t < 0.35 ? t / 0.35 : (t - 0.35) / 0.65;
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  };
  const glow = (r, rgba) => {
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, rgba);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    g.scale(1, tilt);
    g.translate(-cx, -cy);
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    g.restore();
  };
  glow(R, 'rgba(70,80,170,0.16)');
  glow(R * 0.3, 'rgba(255,190,110,0.30)');
  for (let i = 0; i < particles; i++) {
    const t = rnd() ** 1.7;
    const r = 0.03 + t * 0.97;
    const arm = Math.floor(rnd() * arms);
    const base = (arm / arms) * Math.PI * 2 + Math.log(1 + r * 6) * wind;
    const spread = lerp(0.55, 0.22, Math.min(1, r * 1.2)) * gauss() * 1.6;
    const a = base + spread;
    const x = Math.cos(a) * r * R + gauss() * R * 0.025;
    const y = Math.sin(a) * r * R + gauss() * R * 0.025;
    const dust = spread < -0.05 && spread > -0.22 && r > 0.15 ? 0.25 : 1;
    const [px, py] = proj(x, y);
    const [cr, cg, cb] = col(r);
    const alpha = (0.1 + rnd() * 0.5) * dust * (1 - r * 0.35);
    const sz = (0.5 + rnd() * rnd() * 2.2) * k0 * 1.4;
    g.fillStyle = `rgba(${cr | 0},${cg | 0},${cb | 0},${alpha})`;
    g.beginPath();
    g.arc(px, py, sz, 0, 6.283);
    g.fill();
  }
  for (let i = 0; i < particles * 0.25; i++) {
    const r = Math.abs(gauss()) * R * 0.2;
    const a = rnd() * 6.283;
    const [px, py] = proj(Math.cos(a) * r, Math.sin(a) * r * 1.2);
    g.fillStyle = `rgba(255,${200 + ((rnd() * 40) | 0)},${140 + ((rnd() * 60) | 0)},${0.12 + rnd() * 0.3})`;
    g.fillRect(px, py, 1.3 * k0 + 0.5, 1.3 * k0 + 0.5);
  }
  for (let i = 0; i < 260; i++) {
    const r = 0.25 + rnd() * 0.7;
    const a =
      (Math.floor(rnd() * arms) / arms) * 6.283 + Math.log(1 + r * 6) * wind + gauss() * 0.3;
    const [px, py] = proj(Math.cos(a) * r * R, Math.sin(a) * r * R);
    const k = (1 + rnd() * 2.5) * k0 * 2;
    const gr = g.createRadialGradient(px, py, 0, px, py, k * 3);
    gr.addColorStop(0, rnd() < 0.3 ? 'rgba(255,150,190,0.5)' : 'rgba(170,200,255,0.55)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(px - k * 3, py - k * 3, k * 6, k * 6);
  }
  glow(R * 0.09, 'rgba(255,240,215,0.8)');
  // Fade the edges to black so the square never shows.
  g.globalCompositeOperation = 'destination-in';
  const m = g.createRadialGradient(cx, cy, size * 0.36, cx, cy, size * 0.5);
  m.addColorStop(0, 'rgba(0,0,0,1)');
  m.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = m;
  g.fillRect(0, 0, size, size);
  return c.toDataURL('image/webp', 0.8);
}

const browser = await launchBrowser();
try {
  await mkdir(OUT, { recursive: true });
  const page = await browser.newPage();
  for (const size of [1600, 800]) {
    const url = await page.evaluate(`(${draw.toString()})(${JSON.stringify({ size, particles: 52000 })})`);
    const buf = Buffer.from(url.split(',')[1], 'base64');
    await writeFile(new URL(`galaxy-${size}.webp`, OUT), buf);
    console.log(`galaxy-${size}.webp`, buf.length, 'bytes');
  }
} finally {
  await browser.close();
}
