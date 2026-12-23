import { type RefObject, useCallback, useEffect, useRef } from 'react';
import {
  drawParticles,
  type Particle,
  type Rim,
  spawnBurst,
  stepParticles,
} from '../components/experience/impact';
import { watchLive } from '../utils/live';

/** Canvas box (CSS px) centred on the impact point. */
export const BURST_W = 420;
export const BURST_H = 340;

const BURST_MS = 2200;
const REPLAY_MIN_MS = 4000;
const REPLAY_SPAN_MS = 2000;

interface ImpactBurstOptions {
  /** Element that receives `data-impact="idle|burst|after"`. */
  host: RefObject<HTMLElement | null>;
  /** Small box around the impact point; its on-screen state gates the loop. */
  fx: RefObject<HTMLElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  reducedMotion: boolean;
}

const noop = () => {};

/**
 * Fires a canvas particle burst (plus CSS flash/shockwave via the host's
 * `data-impact` state) when the trajectory reaches the planet, replays it
 * every ~4-6 s while the impact is on screen, and resets on reverse scroll.
 * The rAF loop exists only while particles are alive and the box is on
 * screen. Returns `setReached` and `setRim` for the scroll driver. Declare it
 * before the scroll hooks so its effect is bound before the first write.
 */
export function useImpactBurst({
  host,
  fx,
  canvas,
  reducedMotion,
}: ImpactBurstOptions) {
  const api = useRef({
    setReached: noop as (reached: boolean) => void,
    setRim: noop as (rim: Rim) => void,
  });

  useEffect(() => {
    const hostEl = host.current;
    const fxEl = fx.current;
    if (!hostEl || !fxEl) return;
    if (reducedMotion) {
      // Static: full line, warm limb and a halo, no timers, no loops.
      hostEl.dataset.impact = 'after';
      api.current = { setReached: noop, setRim: noop };
      return;
    }

    let reached = false;
    let live = false;
    let pending = false;
    let rim: Rim = { x: 0, y: 0, nx: -0.8, ny: -0.6, tx: 0.6, ty: -0.8 };
    let particles: Particle[] = [];
    let raf = 0;
    let last = 0;
    let endTimer = 0;
    let replayTimer = 0;
    let ctx: CanvasRenderingContext2D | null = null;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const setState = (state: 'idle' | 'burst' | 'after') => {
      if (hostEl.dataset.impact !== state) hostEl.dataset.impact = state;
    };

    const clearCanvas = () => {
      ctx?.clearRect(0, 0, BURST_W, BURST_H);
    };

    const stopLoop = () => {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      particles = stepParticles(particles, dt);
      if (ctx) {
        drawParticles(
          ctx,
          particles,
          BURST_W / 2,
          BURST_H / 2,
          BURST_W,
          BURST_H,
        );
      }
      if (particles.length && live) {
        raf = window.requestAnimationFrame(frame);
      } else {
        last = 0;
        if (!live) {
          particles = [];
          clearCanvas();
        }
      }
    };

    const ensureCtx = () => {
      const el = canvas.current;
      if (!el || ctx) return;
      el.width = Math.round(BURST_W * dpr);
      el.height = Math.round(BURST_H * dpr);
      ctx = el.getContext('2d');
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const clearTimers = () => {
      window.clearTimeout(endTimer);
      window.clearTimeout(replayTimer);
      endTimer = 0;
      replayTimer = 0;
    };

    const fire = () => {
      pending = false;
      clearTimers();
      ensureCtx();
      setState('burst');
      particles = spawnBurst(rim, Math.random);
      stopLoop();
      raf = window.requestAnimationFrame(frame);
      endTimer = window.setTimeout(() => setState('after'), BURST_MS);
      replayTimer = window.setTimeout(
        () => {
          if (!reached) return;
          if (live) fire();
          else pending = true;
        },
        REPLAY_MIN_MS + Math.random() * REPLAY_SPAN_MS,
      );
    };

    const reset = () => {
      clearTimers();
      stopLoop();
      particles = [];
      pending = false;
      clearCanvas();
      setState('idle');
    };

    api.current = {
      setReached: (next) => {
        if (next === reached) return;
        reached = next;
        if (!next) reset();
        else if (live) fire();
        else pending = true;
      },
      setRim: (next) => {
        rim = next;
      },
    };

    setState('idle');
    const unwatch = watchLive(fxEl, (isLive) => {
      live = isLive;
      if (!isLive) {
        stopLoop();
        particles = [];
        clearCanvas();
      } else if (reached && pending) {
        fire();
      }
    });

    return () => {
      unwatch();
      clearTimers();
      stopLoop();
      api.current = { setReached: noop, setRim: noop };
    };
  }, [host, fx, canvas, reducedMotion]);

  const setReached = useCallback((next: boolean) => {
    api.current.setReached(next);
  }, []);
  const setRim = useCallback((rim: Rim) => {
    api.current.setRim(rim);
  }, []);
  return { setReached, setRim };
}
