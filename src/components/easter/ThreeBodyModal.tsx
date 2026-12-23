import {
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useI18n } from '../../i18n/I18nProvider';
import type { ThreeBodyMode } from '../../i18n/messages';
import {
  advance,
  type Body,
  FIGURE8_PERIOD,
  LAGRANGE_PERIOD,
  MODE_SOFTENING,
  presets,
  recenter,
  samplePath,
} from '../../utils/threeBody';
import './ThreeBodyModal.css';

/** Fixed integrator step (sim units). */
const DT = 3e-4;
/** Sim time units per real second: figure-8 period is about 6.3 s on screen. */
const TIME_SCALE = 1;
/** Softening applied after the user has dragged a body. */
const DRAG_SOFTENING = 0.04;
const MAX_STEPS_PER_FRAME = 300;
const TRAIL_LENGTH = 240;
const HIT_RADIUS = 24;
const MAX_RELEASE_SPEED = 2.5;
const ESCAPE_DISTANCE = 12;

const MODES: ThreeBodyMode[] = ['figure8', 'lagrange', 'chaos'];
const BODY_COLORS = ['#FF7A1A', '#F3EBD8', '#FFB04A'];
const TRAIL_COLORS = ['255,122,26', '243,235,216', '255,176,74'];
const GHOST_SPAN: Record<ThreeBodyMode, number> = {
  figure8: FIGURE8_PERIOD,
  lagrange: LAGRANGE_PERIOD,
  chaos: 8,
};

type Pt = [number, number];

interface Sim {
  bodies: Body[];
  mode: ThreeBodyMode;
  time: number;
  acc: number;
  softened: boolean;
  pinned: number;
  trails: Pt[][];
  baseR: number;
  viewR: number;
  running: boolean;
  dirty: boolean;
  ghost: Pt[][] | null;
  view: { w: number; h: number; scale: number };
}

const maxRadius = (bodies: Body[]) =>
  bodies.reduce((r, b) => Math.max(r, Math.hypot(b.x, b.y)), 0);

function makeSim(mode: ThreeBodyMode, ghost: boolean, running: boolean): Sim {
  const bodies = presets(mode);
  const baseR = Math.max(maxRadius(bodies), 0.5);
  return {
    bodies,
    mode,
    time: 0,
    acc: 0,
    softened: false,
    pinned: -1,
    trails: bodies.map(() => []),
    baseR,
    viewR: baseR * 1.3,
    running,
    dirty: true,
    ghost: ghost ? samplePath(mode, GHOST_SPAN[mode], 1e-3, 8) : null,
    view: { w: 1, h: 1, scale: 1 },
  };
}

function draw(ctx: CanvasRenderingContext2D, s: Sim) {
  const { w, h } = s.view;
  const scale = Math.min(w, h) / 2 / s.viewR;
  s.view.scale = scale;
  const px = (x: number) => w / 2 + x * scale;
  const py = (y: number) => h / 2 + y * scale;

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);

  if (s.ghost) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(243,235,216,0.34)';
    for (const path of s.ghost) {
      ctx.beginPath();
      path.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(px(x), py(y));
        else ctx.lineTo(px(x), py(y));
      });
      ctx.stroke();
    }
  }

  ctx.lineCap = 'round';
  ctx.lineWidth = 1.6;
  s.trails.forEach((trail, bi) => {
    const n = trail.length;
    for (let i = 1; i < n; i++) {
      const a = (i / n) ** 1.6 * 0.55;
      ctx.strokeStyle = `rgba(${TRAIL_COLORS[bi]},${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(px(trail[i - 1][0]), py(trail[i - 1][1]));
      ctx.lineTo(px(trail[i][0]), py(trail[i][1]));
      ctx.stroke();
    }
  });

  s.bodies.forEach((b, i) => {
    const x = px(b.x);
    const y = py(b.y);
    const r = 3 + 2.2 * Math.sqrt(b.m);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
    glow.addColorStop(0, `${BODY_COLORS[i]}aa`);
    glow.addColorStop(1, `${BODY_COLORS[i]}00`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = BODY_COLORS[i];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (s.pinned === i) {
      ctx.strokeStyle = 'rgba(243,235,216,0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}

function useFocusTrap(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const el = ref.current;
    el?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !el) return;
      const items = Array.from(
        el.querySelectorAll<HTMLElement>('button:not([disabled])'),
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === el)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      } else if (!el.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [ref]);
}

export default function ThreeBodyModal({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const copy = t.eggs.threeBody;
  const reduced = usePrefersReducedMotion();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<Sim | null>(null);
  if (simRef.current === null) {
    simRef.current = makeSim('figure8', reduced, !reduced);
  }
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  const [mode, setMode] = useState<ThreeBodyMode>('figure8');
  const [running, setRunning] = useState(!reduced);

  useFocusTrap(panelRef, onClose);

  // Lock page scroll while the dialog is open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const reset = useCallback((next: ThreeBodyMode) => {
    const wasRunning = simRef.current?.running ?? false;
    const keepRunning = reducedRef.current ? false : wasRunning;
    const fresh = makeSim(next, reducedRef.current, keepRunning);
    if (simRef.current) fresh.view = { ...simRef.current.view };
    simRef.current = fresh;
    setRunning(keepRunning);
  }, []);

  const selectMode = (next: ThreeBodyMode) => {
    setMode(next);
    reset(next);
  };

  const toggleRunning = () => {
    const s = simRef.current;
    if (!s) return;
    s.running = !s.running;
    if (s.running) s.ghost = null;
    s.dirty = true;
    setRunning(s.running);
  };

  // Simulation loop, resizing and pointer dragging.
  useEffect(() => {
    const canvas = canvasRef.current;
    const panel = panelRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !panel || !ctx) return;
    const stage = canvas.parentElement ?? canvas;
    let raf = 0;
    let last = 0;
    let lastReport = 0;
    let dpr = 1;

    const resize = () => {
      const s = simRef.current;
      if (!s) return;
      const rect = stage.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      s.view.w = w;
      s.view.h = h;
      s.dirty = true;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const s = simRef.current;
      if (!s) return;
      const dtReal = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;

      if (s.running && dtReal > 0) {
        s.acc += dtReal * TIME_SCALE;
        const n = Math.min(Math.floor(s.acc / DT), MAX_STEPS_PER_FRAME);
        s.acc = n === MAX_STEPS_PER_FRAME ? 0 : s.acc - n * DT;
        if (n > 0) {
          const soft = s.softened ? DRAG_SOFTENING : MODE_SOFTENING[s.mode];
          advance(s.bodies, DT, n, soft, s.pinned);
          s.time += n * DT;
          s.bodies.forEach((b, i) => {
            const trail = s.trails[i];
            trail.push([b.x, b.y]);
            if (trail.length > TRAIL_LENGTH) trail.shift();
          });
        }
        s.dirty = true;

        const far = maxRadius(s.bodies);
        if (!Number.isFinite(far) || far > ESCAPE_DISTANCE * s.baseR) {
          const keep = s.running;
          const fresh = makeSim(s.mode, false, keep);
          fresh.view = { ...s.view };
          simRef.current = fresh;
          return;
        }
        const target = Math.max(s.baseR * 1.3, far * 1.25);
        s.viewR += (target - s.viewR) * (target > s.viewR ? 0.12 : 0.01);
      }

      if (s.dirty) {
        draw(ctx, s);
        s.dirty = false;
      }

      if (now - lastReport > 250) {
        lastReport = now;
        panel.setAttribute(
          'data-sim-time',
          (Math.round(s.time * 10) / 10).toFixed(1),
        );
      }
    };

    const start = () => {
      cancelAnimationFrame(raf);
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else start();
    };

    // Pointer dragging.
    let dragId = -1;
    let samples: Array<{ t: number; x: number; y: number }> = [];
    const toSim = (e: PointerEvent): Pt => {
      const s = simRef.current as Sim;
      const rect = canvas.getBoundingClientRect();
      return [
        (e.clientX - rect.left - s.view.w / 2) / s.view.scale,
        (e.clientY - rect.top - s.view.h / 2) / s.view.scale,
      ];
    };
    const onDown = (e: PointerEvent) => {
      const s = simRef.current;
      if (!s || dragId !== -1) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let best = -1;
      let bestD = HIT_RADIUS;
      s.bodies.forEach((b, i) => {
        const d = Math.hypot(
          s.view.w / 2 + b.x * s.view.scale - mx,
          s.view.h / 2 + b.y * s.view.scale - my,
        );
        if (d <= bestD) {
          best = i;
          bestD = d;
        }
      });
      if (best < 0) return;
      e.preventDefault();
      dragId = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      s.pinned = best;
      s.softened = true;
      s.ghost = null;
      const [x, y] = toSim(e);
      const b = s.bodies[best];
      b.x = x;
      b.y = y;
      b.vx = 0;
      b.vy = 0;
      samples = [{ t: performance.now(), x, y }];
      s.dirty = true;
    };
    const onMove = (e: PointerEvent) => {
      const s = simRef.current;
      if (!s || e.pointerId !== dragId || s.pinned < 0) return;
      const [x, y] = toSim(e);
      const b = s.bodies[s.pinned];
      b.x = x;
      b.y = y;
      const nowMs = performance.now();
      samples.push({ t: nowMs, x, y });
      samples = samples.filter((p) => nowMs - p.t <= 100);
      s.dirty = true;
    };
    const onUp = (e: PointerEvent) => {
      const s = simRef.current;
      if (!s || e.pointerId !== dragId) return;
      dragId = -1;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      if (s.pinned >= 0) {
        const b = s.bodies[s.pinned];
        const first = samples[0];
        const lastS = samples[samples.length - 1];
        if (first && lastS && lastS.t - first.t > 8) {
          const dt = (lastS.t - first.t) / 1000;
          let vx = (lastS.x - first.x) / dt / TIME_SCALE;
          let vy = (lastS.y - first.y) / dt / TIME_SCALE;
          const speed = Math.hypot(vx, vy);
          if (speed > MAX_RELEASE_SPEED) {
            vx *= MAX_RELEASE_SPEED / speed;
            vy *= MAX_RELEASE_SPEED / speed;
          }
          b.vx = vx;
          b.vy = vy;
        }
        s.pinned = -1;
        recenter(s.bodies);
        s.dirty = true;
      }
      samples = [];
    };

    resize();
    start();
    const ro =
      typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    ro?.observe(stage);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }, []);

  return createPortal(
    <div
      className="egg-3body"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="egg-3body__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-mode={mode}
        data-running={running ? 'true' : 'false'}
        data-sim-time="0.0"
      >
        <header className="egg-3body__head">
          <h2 id={titleId} className="egg-3body__title">
            {copy.title}
          </h2>
          <button
            type="button"
            className="egg-3body__close"
            aria-label={copy.close}
            onClick={onClose}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>

        <div className="egg-3body__stage">
          <canvas
            ref={canvasRef}
            className="egg-3body__canvas"
            data-easter-canvas="three-body"
            role="img"
            aria-label={copy.canvasLabel}
          />
        </div>

        <div className="egg-3body__controls">
          <div
            className="egg-3body__modes"
            role="group"
            aria-label={copy.modesLabel}
          >
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                className="egg-3body__btn"
                aria-pressed={mode === m}
                onClick={() => selectMode(m)}
              >
                {copy.modes[m]}
              </button>
            ))}
          </div>
          <div className="egg-3body__actions">
            <button
              type="button"
              className="egg-3body__btn"
              onClick={toggleRunning}
            >
              {running ? copy.pause : copy.play}
            </button>
            <button
              type="button"
              className="egg-3body__btn"
              onClick={() => reset(mode)}
            >
              {copy.reset}
            </button>
          </div>
        </div>

        <div className="egg-3body__text">
          <p className="egg-3body__note">{copy.notes[mode]}</p>
          <p className="egg-3body__hint">{copy.drag}</p>
          <p className="egg-3body__caption">{copy.caption}</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
