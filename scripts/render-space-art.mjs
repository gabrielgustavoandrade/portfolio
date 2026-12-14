/**
 * Renders the decorative spiral galaxy (public/space/galaxy-{1600,800}.webp)
 * with canvas 2D in headless Chromium. Fully opaque black background (no
 * alpha) that fades to black inside the art; blend with mix-blend-mode: screen.
 *
 *   flock /tmp/pw.lock node scripts/render-space-art.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { launchBrowser } from './lib/captureEarth.mjs';

const OUT = new URL('../public/space/', import.meta.url);

function draw({ size, stars }) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  let s = 90210;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const k0 = size / 1600;
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.43;
  const tilt = 0.54; // ~57 degrees inclination
  const rot = -0.5;
  const proj = (x, y) => {
    const yy = y * tilt;
    return [
      cx + x * Math.cos(rot) - yy * Math.sin(rot),
      cy + x * Math.sin(rot) + yy * Math.cos(rot),
    ];
  };
  // Soft round sprite, pre-rendered once per colour.
  const sprite = (rgb) => {
    const n = 64;
    const sc = document.createElement('canvas');
    sc.width = sc.height = n;
    const sg = sc.getContext('2d');
    const gr = sg.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    gr.addColorStop(0, `rgba(${rgb},1)`);
    gr.addColorStop(0.4, `rgba(${rgb},0.35)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    sg.fillStyle = gr;
    sg.fillRect(0, 0, n, n);
    return sc;
  };
  const SP = {
    haze: sprite('80,120,255'),
    hazeLilac: sprite('130,110,255'),
    warm: sprite('255,190,110'),
    white: sprite('225,235,255'),
    pink: sprite('255,130,180'),
    dust: sprite('0,0,0'),
  };
  const put = (img, x, y, r, a) => {
    g.globalAlpha = a;
    g.drawImage(img, x - r, y - r, r * 2, r * 2);
  };
  const armAngle = (arm, r, arms) =>
    (arm / arms) * Math.PI * 2 + Math.log(1 + r * 7) * 2.9;

  g.globalCompositeOperation = 'lighter';

  // 1. Big diffuse disk glow.
  g.save();
  g.translate(cx, cy);
  g.rotate(rot);
  g.scale(1, tilt);
  const disk = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.05);
  disk.addColorStop(0, 'rgba(120,130,200,0.30)');
  disk.addColorStop(0.45, 'rgba(70,90,190,0.16)');
  disk.addColorStop(1, 'rgba(30,40,120,0)');
  g.fillStyle = disk;
  g.fillRect(-size, -size, size * 2, size * 2);
  g.restore();
  g.globalAlpha = 1;
  for (let i = 0; i < 5000; i++) {
    const r = Math.sqrt(rnd()) * 0.95;
    const a = rnd() * Math.PI * 2;
    const [px, py] = proj(Math.cos(a) * r * R, Math.sin(a) * r * R);
    put(SP.haze, px, py, (30 + rnd() * 60) * k0 * 1.5, 0.018);
  }

  // 2. Arm haze: 2 grand-design arms + 2 weaker spurs.
  const layers = [
    { arms: 2, n: 14000, w: 0.2, a: 0.03, sz: [18, 46] },
    { arms: 2, n: 5000, w: 0.28, a: 0.02, sz: [24, 60], off: Math.PI / 2 },
  ];
  for (const L of layers) {
    for (let i = 0; i < L.n; i++) {
      const r = 0.06 + rnd() ** 1.35 * 0.94;
      const arm = Math.floor(rnd() * L.arms);
      const a = armAngle(arm, r, L.arms) + (L.off ?? 0) + gauss() * L.w * (0.6 + r * 0.6);
      const [px, py] = proj(Math.cos(a) * r * R, Math.sin(a) * r * R);
      const fall = 1 - r * 0.55;
      put(rnd() < 0.18 ? SP.hazeLilac : SP.haze, px, py, lerp(L.sz[0], L.sz[1], rnd()) * k0 * 1.5, L.a * fall);
    }
  }

  // 3. Star dust: fine points along the arms (bulk of the particle count).
  const dot = (x, y, r, rgb, a) => {
    g.globalAlpha = a;
    g.fillStyle = `rgb(${rgb})`;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (let i = 0; i < stars; i++) {
    const r = 0.04 + rnd() ** 1.5 * 0.96;
    const strong = rnd() < 0.78;
    const arm = Math.floor(rnd() * 2);
    const a = strong
      ? armAngle(arm, r, 2) + gauss() * 0.32 * (0.6 + r * 0.6)
      : rnd() * Math.PI * 2; // inter-arm disk
    const [px, py] = proj(Math.cos(a) * r * R, Math.sin(a) * r * R);
    const warm = r < 0.25 ? 1 - r / 0.25 : 0;
    const rgb = rnd() < warm ? '255,215,160' : rnd() < 0.5 ? '190,210,255' : '150,180,255';
    dot(px, py, (0.4 + rnd() * rnd() * 1.5) * k0 * 1.3, rgb, (0.15 + rnd() * 0.6) * (1 - r * 0.4));
  }

  // 4. Bright blue-white knots on the arms, sparse pink HII dots.
  for (let i = 0; i < 700; i++) {
    const r = 0.18 + rnd() * 0.78;
    const arm = Math.floor(rnd() * 2);
    const a = armAngle(arm, r, 2) + gauss() * 0.22;
    const [px, py] = proj(Math.cos(a) * r * R, Math.sin(a) * r * R);
    const k = (3 + rnd() * 9) * k0 * 1.4;
    put(SP.white, px, py, k, 0.35 + rnd() * 0.4);
    dot(px, py, 0.8 * k0 + 0.3, '255,255,255', 0.9);
  }
  for (let i = 0; i < 90; i++) {
    const r = 0.3 + rnd() * 0.65;
    const a = armAngle(Math.floor(rnd() * 2), r, 2) + gauss() * 0.2;
    const [px, py] = proj(Math.cos(a) * r * R, Math.sin(a) * r * R);
    put(SP.pink, px, py, (4 + rnd() * 6) * k0 * 1.3, 0.45);
  }

  // 5. Warm yellow bulge with a soft halo.
  g.globalAlpha = 1;
  g.save();
  g.translate(cx, cy);
  g.rotate(rot);
  g.scale(1, tilt * 1.25);
  const halo = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.42);
  halo.addColorStop(0, 'rgba(255,205,140,0.55)');
  halo.addColorStop(0.3, 'rgba(255,170,100,0.22)');
  halo.addColorStop(1, 'rgba(255,150,90,0)');
  g.fillStyle = halo;
  g.fillRect(-R, -R, R * 2, R * 2);
  g.restore();
  for (let i = 0; i < stars * 0.12; i++) {
    const r = Math.abs(gauss()) * R * 0.2;
    const a = rnd() * Math.PI * 2;
    const [px, py] = proj(Math.cos(a) * r, Math.sin(a) * r * 1.3);
    dot(px, py, (0.5 + rnd()) * k0 * 1.2, `255,${200 + ((rnd() * 40) | 0)},${140 + ((rnd() * 70) | 0)}`, 0.2 + rnd() * 0.5);
  }
  put(SP.warm, cx, cy, R * 0.16, 0.9);
  put(SP.white, cx, cy, R * 0.06, 0.9);

  // 6. Dark dust lanes along the inner edge of each arm.
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 9000; i++) {
    const r = 0.14 + rnd() ** 1.2 * 0.8;
    const arm = Math.floor(rnd() * 2);
    const a = armAngle(arm, r, 2) - 0.2 * (0.7 + r * 0.5) + gauss() * 0.05;
    const [px, py] = proj(Math.cos(a) * r * R, Math.sin(a) * r * R);
    put(SP.dust, px, py, (6 + rnd() * 16) * k0 * 1.4, 0.07 + rnd() * 0.09);
  }

  // 7. Smooth fade to opaque black at the edges, in the art itself.
  g.globalAlpha = 1;
  const m = g.createRadialGradient(cx, cy, size * 0.3, cx, cy, size * 0.5);
  m.addColorStop(0, 'rgba(0,0,0,0)');
  m.addColorStop(0.55, 'rgba(0,0,0,0.55)');
  m.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = m;
  g.fillRect(0, 0, size, size);
  return c.toDataURL('image/webp', 0.82);
}

const browser = await launchBrowser();
try {
  await mkdir(OUT, { recursive: true });
  const page = await browser.newPage();
  for (const [size, stars] of [
    [1600, 120000],
    [800, 60000],
  ]) {
    const url = await page.evaluate(`(${draw.toString()})(${JSON.stringify({ size, stars })})`);
    const buf = Buffer.from(url.split(',')[1], 'base64');
    await writeFile(new URL(`galaxy-${size}.webp`, OUT), buf);
    console.log(`galaxy-${size}.webp`, buf.length, 'bytes');
  }
} finally {
  await browser.close();
}
