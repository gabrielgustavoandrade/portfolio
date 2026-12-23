import { useEffect, useRef, useState } from 'react';
import { useFrame } from '../hooks/useLive';
import { useI18n } from '../i18n/I18nProvider';
import {
  buildCapybaraSeries,
  evaluate,
  type FourierSeries,
  frameAt,
  STAGES,
  TOTAL_SECONDS,
} from '../utils/fourier';

/** Logical canvas units; the canvas scales to fit its box. */
const W = 1280;
const H = 1120;
/** Drawing center, x-chain row, y-chain column (see the study's layout). */
const OX = 840;
const OY = 860;
const XCY = 330;
const YCX = 230;
const TRACE_STEPS = 600;

const BONE = '#f3ebd8';
const AMBER = '#ff7a1a';
const AMBER_SOFT = '#ffb04a';
/** Trailing steps of the trace that glow amber before cooling to bone. */
const TAIL_STEPS = 120;
const TAIL_BANDS = 6;

type Trace = Float32Array;

function hexAlpha(hex: string, alpha: number) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Counter pop on each stage change: scale 1.12 -> 1 over 160 ms. */
function popCounter(el: HTMLElement) {
  if (typeof el.animate !== 'function') return;
  el.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], {
    duration: 160,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
  });
}

/** Phasor chain; rotation 0 → the horizontal component is the signal. */
function drawChain(
  g: CanvasRenderingContext2D,
  terms: number,
  t: number,
  cos: Float64Array,
  sin: Float64Array,
  ox: number,
  oy: number,
  rotation: number,
  color: string,
) {
  let x = ox;
  let y = oy;
  g.lineWidth = 1.4;
  const ring = hexAlpha(color, 0.16);
  const arm = hexAlpha(color, 0.5);
  for (let k = 1; k <= terms; k++) {
    const r = Math.hypot(cos[k], sin[k]);
    if (r < 0.3 && k > 12) continue;
    const phase = k * t - Math.atan2(sin[k], cos[k]);
    const dx = r * Math.cos(phase + rotation);
    const dy = r * Math.sin(phase + rotation);
    g.strokeStyle = ring;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = arm;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + dx, y + dy);
    g.stroke();
    x += dx;
    y += dy;
  }
  return [x, y] as const;
}

function traceFor(
  series: FourierSeries,
  terms: number,
  cache: Map<number, Trace>,
) {
  let trace = cache.get(terms);
  if (!trace) {
    trace = new Float32Array((TRACE_STEPS + 1) * 2);
    for (let i = 0; i <= TRACE_STEPS; i++) {
      const [x, y] = evaluate(series, terms, (2 * Math.PI * i) / TRACE_STEPS);
      trace[i * 2] = x;
      trace[i * 2 + 1] = y;
    }
    cache.set(terms, trace);
  }
  return trace;
}

function drawFrame(
  g: CanvasRenderingContext2D,
  series: FourierSeries,
  cache: Map<number, Trace>,
  seconds: number,
) {
  const { terms, angle, orbit } = frameAt(seconds);
  g.clearRect(0, 0, W, H);

  // Target silhouette
  g.beginPath();
  series.outline.forEach(([x, y], i) => {
    if (i) g.lineTo(OX + x, OY + y);
    else g.moveTo(OX + x, OY + y);
  });
  g.closePath();
  g.fillStyle = hexAlpha(BONE, 0.05);
  g.fill();

  // Trace so far: bone behind, amber at the moving tip. In orbit the whole
  // outline is drawn and the amber tail wraps around its start.
  const trace = traceFor(series, terms, cache);
  const [px, py] = evaluate(series, terms, angle);
  const last = Math.floor((angle / (2 * Math.PI)) * TRACE_STEPS);
  const tailStart = orbit ? last - TAIL_STEPS : Math.max(0, last - TAIL_STEPS);
  const at = (i: number) => ((i % TRACE_STEPS) + TRACE_STEPS) % TRACE_STEPS;
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.lineWidth = 4;
  g.strokeStyle = hexAlpha(BONE, 0.7);
  g.beginPath();
  g.moveTo(OX + trace[0], OY + trace[1]);
  const baseEnd = orbit ? TRACE_STEPS : tailStart;
  for (let i = 1; i <= baseEnd; i++) {
    g.lineTo(OX + trace[i * 2], OY + trace[i * 2 + 1]);
  }
  g.stroke();
  // Tail: bands warm from bone to amber toward the tip.
  const bandLen = Math.ceil((last - tailStart) / TAIL_BANDS) || 1;
  g.shadowColor = hexAlpha(AMBER, 0.6);
  for (let b = 0; b < TAIL_BANDS; b++) {
    const from = tailStart + b * bandLen;
    const to = Math.min(last, from + bandLen);
    if (from >= last && b > 0) break;
    const warm = (b + 1) / TAIL_BANDS;
    g.strokeStyle = hexAlpha(
      warm > 0.66 ? AMBER_SOFT : BONE,
      0.55 + warm * 0.45,
    );
    g.shadowBlur = warm > 0.66 ? 14 : 0;
    g.beginPath();
    g.moveTo(OX + trace[at(from) * 2], OY + trace[at(from) * 2 + 1]);
    for (let i = from + 1; i <= to; i++) {
      g.lineTo(OX + trace[at(i) * 2], OY + trace[at(i) * 2 + 1]);
    }
    if (to >= last) g.lineTo(OX + px, OY + py);
    g.stroke();
  }
  g.restore();

  const sx = OX + px;
  const sy = OY + py;
  const [ex, ey] = drawChain(
    g,
    terms,
    angle,
    series.a,
    series.b,
    OX + series.a[0],
    XCY,
    0,
    BONE,
  );
  const [fx, fy] = drawChain(
    g,
    terms,
    angle,
    series.c,
    series.d,
    YCX,
    OY + series.c[0],
    Math.PI / 2,
    BONE,
  );

  g.setLineDash([10, 10]);
  g.lineWidth = 1.6;
  g.strokeStyle = hexAlpha(BONE, 0.3);
  g.beginPath();
  g.moveTo(ex, ey);
  g.lineTo(sx, sy);
  g.moveTo(fx, fy);
  g.lineTo(sx, sy);
  g.stroke();
  g.setLineDash([]);

  g.fillStyle = hexAlpha(BONE, 0.8);
  for (const [x, y] of [
    [ex, ey],
    [fx, fy],
  ] as const) {
    g.beginPath();
    g.arc(x, y, 6, 0, Math.PI * 2);
    g.fill();
  }

  // The tracing point, with a soft amber glow.
  g.save();
  g.fillStyle = AMBER;
  g.shadowColor = hexAlpha(AMBER, 0.9);
  g.shadowBlur = 26;
  g.beginPath();
  g.arc(sx, sy, 9, 0, Math.PI * 2);
  g.fill();
  g.restore();

  return terms;
}

/**
 * Live epicycle drawing. Builds the capybara when scrolled into view, then
 * never stops: the epicycles keep orbiting the finished outline until the
 * section leaves the screen or the tab is hidden (useFrame pauses both).
 * `seek` (0–1) freezes the timeline for screenshots; reduced motion shows
 * the finished drawing.
 */
export function FourierCanvas({
  reducedMotion,
  seek = null,
}: {
  reducedMotion: boolean;
  seek?: number | null;
}) {
  const { t } = useI18n();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const paintRef = useRef<((seconds: number) => void) | null>(null);
  const secondsRef = useRef(0);
  const startedRef = useRef(false);
  const doneRef = useRef(false);
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(false);
  const frozen = reducedMotion || seek !== null;

  // `run` restarts the timeline (Replay).
  // biome-ignore lint/correctness/useExhaustiveDependencies: run is a restart key
  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;

    const series = buildCapybaraSeries();
    const cache = new Map<number, Trace>();

    const fitCanvas = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, canvas.clientWidth);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(((width * H) / W) * ratio);
      g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    };

    secondsRef.current = frozen ? (seek ?? 1) * TOTAL_SECONDS : 0;
    doneRef.current = frozen;
    let shownTerms = 0;
    const paint = (seconds: number) => {
      const terms = drawFrame(g, series, cache, seconds);
      const counter = counterRef.current;
      if (!counter) return;
      counter.textContent = String(terms);
      if (shownTerms && terms !== shownTerms && !frozen) popCounter(counter);
      shownTerms = terms;
    };
    paintRef.current = paint;

    fitCanvas();
    paint(secondsRef.current);
    const resize =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            fitCanvas();
            paint(secondsRef.current);
          });
    resize?.observe(canvas);

    setDone(frozen);
    return () => {
      paintRef.current = null;
      resize?.disconnect();
    };
  }, [frozen, seek, run]);

  // Start the build once the stage is well in view (the loop itself runs
  // whenever the stage is live, a little before that).
  useEffect(() => {
    const stage = stageRef.current;
    if (frozen || !stage) return;
    if (typeof IntersectionObserver === 'undefined') {
      startedRef.current = true;
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        startedRef.current = true;
        observer.disconnect();
      },
      { threshold: 0.35 },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, [frozen]);

  useFrame(
    stageRef,
    (dt) => {
      if (!startedRef.current) return;
      secondsRef.current += dt;
      paintRef.current?.(secondsRef.current);
      if (!doneRef.current && secondsRef.current >= TOTAL_SECONDS) {
        doneRef.current = true;
        setDone(true);
      }
    },
    !frozen,
  );

  return (
    <div ref={stageRef} className="fourier__stage">
      <canvas
        ref={canvasRef}
        className="fourier__canvas"
        role="img"
        aria-label={t.fourier.canvasLabel}
      />
      <div className="fourier__hud">
        <p className="fourier__count">
          N ={' '}
          <span ref={counterRef} className="fourier__count-n">
            {STAGES[STAGES.length - 1]}
          </span>
          <span className="fourier__count-unit"> {t.fourier.unit}</span>
        </p>
        {!frozen ? (
          <button
            type="button"
            className="fourier__replay"
            onClick={() => setRun((value) => value + 1)}
            disabled={!done}
          >
            {t.fourier.replay}
          </button>
        ) : null}
      </div>
    </div>
  );
}
