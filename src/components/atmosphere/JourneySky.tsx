import { useEffect, useRef } from 'react';
import { motionReduced, onFrame } from '../../utils/live';
import {
  addLegTarget,
  getLeg,
  getScrollVelocity,
} from '../../utils/scrollDriver';
import { pixelBudget } from '../maw/quality';
import {
  AMBER,
  applyRipple,
  BONE,
  EMBER_COUNT,
  easeStreak,
  emberAlpha,
  emberAmount,
  isIgnoredTarget,
  makeEmbers,
  makeShooter,
  makeStars,
  mulberry32,
  PARALLAX,
  photonColor,
  type Rgb,
  rippleRing,
  SEED,
  SHOOT_FAST_SCROLL,
  STREAK_PER_SPEED,
  shootDelay,
  shooterAlpha,
  shootZone,
  spawnShooter,
  springStepAll,
  starCountFor,
  stepEmbers,
  stepShooter,
  streakLength,
  thinning,
  twinkle,
  wrap,
} from './journeySky';
import './JourneySky.css';

const BUCKETS = 8;
const RING_SLOTS = 4;
const SETTLE_SECONDS = 1.8;

/** One pre-rendered radial glow sprite (never shadowBlur). */
function makeGlow(rgb: Rgb) {
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  const base = `${rgb[0]}, ${rgb[1]}, ${rgb[2]}`;
  grad.addColorStop(0, `rgba(${base}, 1)`);
  grad.addColorStop(0.3, `rgba(${base}, 0.32)`);
  grad.addColorStop(1, `rgba(${base}, 0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 48, 48);
  return c;
}

const rgbOf = (rgb: Rgb) => `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;

/**
 * One continuous atmosphere behind every section and the footer: a single
 * sticky 2D canvas (stars with depth parallax, travel streaks, touch ripple,
 * embers, shooting stars) plus two `--leg`-driven light layers. Additive only:
 * it never changes document height.
 */
export function JourneySky() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    const cv = canvasRef.current;
    if (!el) return;
    const root: HTMLDivElement = el;
    const offLeg = addLegTarget(root);
    if (!cv) return offLeg;
    const canvas: HTMLCanvasElement = cv;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    // jsdom / no canvas support: lights still work, nothing else to do.
    if (!ctx) return offLeg;
    const c2 = ctx;
    const voyage = root.parentElement;
    const glowBone = makeGlow(BONE);
    const glowAmber = makeGlow(AMBER);
    const hoverPointer =
      typeof window.matchMedia === 'function' &&
      Boolean(window.matchMedia('(hover: hover) and (pointer: fine)')?.matches);

    // ---- state -------------------------------------------------------
    let W = 0;
    let H = 0;
    let lastWidth = -1;
    let stars = makeStars(0);
    let sx = new Float32Array(0);
    let sy = new Float32Array(0);
    let ox = new Float32Array(0);
    let oy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let alpha = new Float32Array(0);
    let key = new Uint8Array(0);

    const embers = makeEmbers();
    const rnd = mulberry32(SEED ^ 0x51ed270b);
    const shooter = makeShooter();
    const ringX = new Float32Array(RING_SLOTS);
    const ringY = new Float32Array(RING_SLOTS);
    const ringAge = new Float32Array(RING_SLOTS);
    const ringOn = new Uint8Array(RING_SLOTS);
    let ringNext = 0;
    const photon = [255, 176, 74];
    const lens = [0, 0, 0];

    let streak = 0;
    let dir = 1;
    let settle = 0;
    let mx = 0;
    let mxTarget = 0;
    let shootTimer = -1;
    let pending = 0;
    let skip = false;
    let force = true;
    let ready = false;

    // ---- layout ------------------------------------------------------
    /** Size the canvas. Only reacts to width changes (iOS toolbar jitter is ignored). */
    function layout() {
      const w = root.clientWidth || window.innerWidth;
      if (w === lastWidth) return false;
      lastWidth = w;
      const h = root.clientHeight || window.innerHeight;
      W = w;
      H = h;
      const dpr = pixelBudget(W, H, window.devicePixelRatio || 1).dpr;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = starCountFor(W, H);
      if (count !== stars.count) {
        stars = makeStars(count);
        sx = new Float32Array(count);
        sy = new Float32Array(count);
        ox = new Float32Array(count);
        oy = new Float32Array(count);
        vx = new Float32Array(count);
        vy = new Float32Array(count);
        alpha = new Float32Array(count);
        key = new Uint8Array(count);
      }
      return true;
    }

    // ---- draw --------------------------------------------------------
    function draw(t: number, dt: number, animate: boolean) {
      const n = stars.count;
      const leg = getLeg();
      const vel = animate ? getScrollVelocity() : 0;
      const speed = Math.abs(vel);
      if (speed > 1) dir = vel > 0 ? 1 : -1;
      streak = animate ? easeStreak(streak, speed, dt) : 0;
      photonColor(leg, photon);

      if (animate) {
        if (settle > 0) {
          springStepAll(ox, vx, n, dt);
          springStepAll(oy, vy, n, dt);
          settle -= dt;
          if (settle <= 0) {
            ox.fill(0);
            oy.fill(0);
            vx.fill(0);
            vy.fill(0);
          }
        }
        mx += (mxTarget - mx) * (1 - Math.exp(-dt * 6));
      }
      for (let l = 0; l < 3; l += 1) {
        lens[l] = animate ? streakLength(streak, STREAK_PER_SPEED[l]) : 0;
      }

      c2.clearRect(0, 0, W, H);
      c2.globalAlpha = 1;

      // Positions, alpha and bucket per star.
      const scrollY = window.scrollY;
      for (let i = 0; i < n; i += 1) {
        const l = stars.layer[i];
        const y = wrap(stars.y[i] * H - scrollY * PARALLAX[l], H);
        const x = stars.x[i] * W + (l === 2 ? mx : 0);
        sx[i] = x + ox[i];
        sy[i] = y + oy[i];
        const tw = animate
          ? twinkle(t, stars.phase[i], stars.speed[i], stars.scint[i])
          : 0.85;
        const a = stars.base[i] * tw * thinning(leg, y / H);
        alpha[i] = a;
        if (a < 0.03) key[i] = 255;
        else {
          const b = (a * BUCKETS) | 0;
          key[i] = stars.tint[i] * BUCKETS + (b >= BUCKETS ? BUCKETS - 1 : b);
        }
      }

      // Dots, batched per (tint, alpha bucket).
      for (let k = 0; k < BUCKETS * 2; k += 1) {
        const tint = k >= BUCKETS ? 1 : 0;
        if (k % BUCKETS === 0) c2.fillStyle = rgbOf(tint ? AMBER : BONE);
        c2.globalAlpha = ((k % BUCKETS) + 0.5) / BUCKETS;
        for (let i = 0; i < n; i += 1) {
          if (key[i] !== k) continue;
          const s = stars.size[i];
          c2.fillRect(sx[i] - s / 2, sy[i] - s / 2, s, s);
        }
      }

      // Travel streaks: short lines trailing opposite to the scroll.
      if (lens[2] > 1) {
        c2.lineWidth = 1;
        for (let k = 0; k < BUCKETS * 2; k += 1) {
          const tint = k >= BUCKETS ? 1 : 0;
          c2.strokeStyle = rgbOf(tint ? AMBER : BONE);
          c2.globalAlpha = (((k % BUCKETS) + 0.5) / BUCKETS) * 0.85;
          c2.beginPath();
          let any = false;
          for (let i = 0; i < n; i += 1) {
            if (key[i] !== k) continue;
            const len = lens[stars.layer[i]];
            if (len < 1) continue;
            c2.moveTo(sx[i], sy[i]);
            c2.lineTo(sx[i], sy[i] + len * dir);
            any = true;
          }
          if (any) c2.stroke();
        }
      }

      // Soft glow on the brightest near stars.
      if (glowBone && glowAmber) {
        for (let i = 0; i < n; i += 1) {
          if (stars.layer[i] !== 2 || stars.size[i] < 1.5 || key[i] === 255)
            continue;
          const r = stars.size[i] * 4.5;
          c2.globalAlpha = alpha[i] * 0.45;
          c2.drawImage(
            stars.tint[i] ? glowAmber : glowBone,
            sx[i] - r,
            sy[i] - r,
            r * 2,
            r * 2,
          );
        }
      }

      if (animate) {
        // Embers near the start of the trip.
        const amount = emberAmount(leg);
        if (amount > 0 && glowAmber) {
          stepEmbers(embers, dt, rnd);
          const active = Math.ceil(EMBER_COUNT * amount);
          for (let i = 0; i < active; i += 1) {
            const p = embers.p[i];
            const x = (embers.ox[i] + embers.dx[i] * p) * W;
            const y = (embers.oy[i] + embers.dy[i] * p) * H;
            const a = emberAlpha(p) * (0.55 + 0.45 * amount);
            const r = 7 + embers.size[i] * 9;
            c2.globalAlpha = a * 0.7;
            c2.drawImage(glowAmber, x - r, y - r, r * 2, r * 2);
            c2.globalAlpha = Math.min(1, a * 1.1);
            c2.fillStyle = rgbOf(AMBER);
            c2.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
          }
        }

        // Shooting star (legs 1.5-4, calm scroll only).
        if (!shootZone(leg)) shootTimer = -1;
        else if (shootTimer < 0) shootTimer = 1.2;
        if (shooter.active) stepShooter(shooter, dt);
        else if (shootTimer >= 0 && speed <= SHOOT_FAST_SCROLL) {
          shootTimer -= dt;
          if (shootTimer <= 0) {
            spawnShooter(shooter, W, H, rnd);
            shootTimer = shootDelay(rnd);
          }
        }
        if (shooter.active) {
          const sp = Math.hypot(shooter.vx, shooter.vy) || 1;
          const ux = shooter.vx / sp;
          const uy = shooter.vy / sp;
          const a = shooterAlpha(shooter.age, shooter.life);
          c2.strokeStyle = `rgb(${photon[0]}, ${photon[1]}, ${photon[2]})`;
          c2.lineWidth = 1.4;
          const seg = 8;
          const step = shooter.len / seg;
          for (let j = 0; j < seg; j += 1) {
            const f = 1 - j / seg;
            c2.globalAlpha = a * f * f;
            c2.beginPath();
            c2.moveTo(shooter.x - ux * step * j, shooter.y - uy * step * j);
            c2.lineTo(
              shooter.x - ux * step * (j + 1),
              shooter.y - uy * step * (j + 1),
            );
            c2.stroke();
          }
        }

        // Touch rings.
        c2.lineWidth = 1;
        c2.strokeStyle = `rgb(${photon[0]}, ${photon[1]}, ${photon[2]})`;
        for (let r = 0; r < RING_SLOTS; r += 1) {
          if (!ringOn[r]) continue;
          ringAge[r] += dt;
          const ring = rippleRing(ringAge[r]);
          if (ring.alpha <= 0.002 || ringAge[r] >= 0.7) {
            ringOn[r] = 0;
            continue;
          }
          c2.globalAlpha = ring.alpha;
          c2.beginPath();
          c2.arc(ringX[r], ringY[r], ring.radius, 0, Math.PI * 2);
          c2.stroke();
        }
      }
      c2.globalAlpha = 1;

      if (!ready) {
        ready = true;
        voyage?.setAttribute('data-sky', 'on');
      }
    }

    function isBusy() {
      if (shooter.active || settle > 0) return true;
      if (streak > 0.5 || Math.abs(getScrollVelocity()) > 8) return true;
      if (Math.abs(mxTarget - mx) > 0.05) return true;
      for (let r = 0; r < RING_SLOTS; r += 1) if (ringOn[r]) return true;
      return false;
    }

    // ---- events ------------------------------------------------------
    function onDown(e: PointerEvent) {
      if (motionReduced() || root.dataset.live !== 'on') return;
      if (isIgnoredTarget(e.target)) return;
      const box = canvas.getBoundingClientRect();
      const tx = e.clientX - box.left;
      const ty = e.clientY - box.top;
      applyRipple(sx, sy, vx, vy, stars.count, tx, ty);
      settle = SETTLE_SECONDS;
      ringX[ringNext] = tx;
      ringY[ringNext] = ty;
      ringAge[ringNext] = 0;
      ringOn[ringNext] = 1;
      ringNext = (ringNext + 1) % RING_SLOTS;
      force = true;
    }

    function onMove(e: PointerEvent) {
      if (e.pointerType !== 'mouse' || !W || motionReduced()) return;
      mxTarget = (e.clientX / W - 0.5) * 12;
    }

    function onResize() {
      if (!layout()) return;
      if (motionReduced()) draw(0, 0, false);
      else force = true;
    }

    // ---- boot --------------------------------------------------------
    layout();
    const reduced = motionReduced();
    draw(0, 0, !reduced);
    force = false;

    window.addEventListener('pointerdown', onDown, { passive: true });
    if (hoverPointer)
      window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    // Over the hero scene this sky is fully transparent (maw.css): two
    // full-screen canvases at once is what a large window cannot afford.
    const covered = () =>
      getLeg() < 0.3 &&
      Boolean(
        voyage?.previousElementSibling?.matches(
          '.maw:not([data-webgl="false"])',
        ),
      );

    const offFrame = onFrame(root, (dt, t) => {
      if (covered()) return;
      pending += dt;
      if (!force && !isBusy()) {
        skip = !skip;
        if (skip) return;
      }
      const step = pending;
      pending = 0;
      force = false;
      draw(t, step, true);
    });

    return () => {
      offFrame();
      offLeg();
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      voyage?.removeAttribute('data-sky');
    };
  }, []);

  return (
    <div ref={rootRef} className="voyage__sky" aria-hidden="true">
      <div className="sky__ember amb" />
      <div className="sky__earthshine amb" />
      <canvas ref={canvasRef} className="sky__canvas" />
    </div>
  );
}
