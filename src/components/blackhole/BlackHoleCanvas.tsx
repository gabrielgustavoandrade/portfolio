import { useEffect, useRef } from 'react';
import {
  BLACK_HOLE_FRAG,
  BLACK_HOLE_FRAMING_JSON,
  BLACK_HOLE_VERT,
} from './blackHoleShader';

type Framing = { center: [number, number]; scale: number };
const FRAMING = JSON.parse(BLACK_HOLE_FRAMING_JSON) as {
  time: number;
  inc: number;
  wide: Framing;
};

/** The wide poster is 2:1 and is shown object-fit: cover, centered. */
const POSTER_ASPECT = 2;
const MAX_PIXEL_RATIO = 1.5;
/** Poster height in px: star kernels are sized in poster pixels. */
const POSTER_H = 1200;
const SCROLL_RESUME_MS = 150;
/**
 * Quality ladder, walked down when frames are slow. Pixel ratio never drops
 * below 1; after that the march budget shrinks, then every other frame is
 * skipped.
 */
const LEVELS = [
  { pr: 1.5, steps: 150, skip: 1 },
  { pr: 1.25, steps: 150, skip: 1 },
  { pr: 1, steps: 150, skip: 1 },
  { pr: 1, steps: 110, skip: 1 },
  { pr: 1, steps: 80, skip: 1 },
  { pr: 1, steps: 80, skip: 2 },
] as const;
const SLOW_FRAME_MS = 24;
const SAMPLE_FRAMES = 20;
const GRAIN = 0.03;
/** Disk time runs at real speed from the poster's frozen time. */
const TIME_SPEED = 1;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function BlackHoleCanvas({
  className,
  onReady,
  still,
}: {
  className?: string;
  onReady?: () => void;
  still?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readyRef = useRef(onReady);
  readyRef.current = onReady;
  const stillRef = useRef(still);
  stillRef.current = still;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, BLACK_HOLE_VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, BLACK_HOLE_FRAG);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(program));
      return;
    }
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL call, not a hook
    gl.useProgram(program);

    // One oversized triangle covers the viewport.
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uRes = u('uRes');
    const uTime = u('uTime');
    const uCenter = u('uCenter');
    const uScale = u('uScale');
    const uInc = u('uInc');
    const uGrain = u('uGrain');
    const uSteps = u('uSteps');
    const uStarScale = u('uStarScale');
    gl.uniform1f(uInc, FRAMING.inc);
    gl.uniform1f(uGrain, GRAIN);

    const startPr = Math.max(
      1,
      Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO),
    );
    let level = Math.max(
      0,
      LEVELS.findIndex((l) => l.pr <= startPr),
    );
    let pixelRatio = LEVELS[level].pr;
    let frameCount = 0;
    let animTime = 0;
    let lastScrollAt = Number.NEGATIVE_INFINITY;
    let boxW = 0;
    let boxH = 0;
    let visible = false;
    let raf = 0;
    let running = false;
    let announced = false;
    let disposed = false;
    let lastFrameAt = 0;
    let sampleSum = 0;
    let sampleCount = 0;
    let skipSamples = 8;

    const applySize = () => {
      boxW = canvas.clientWidth;
      boxH = canvas.clientHeight;
      if (boxW === 0 || boxH === 0) return false;
      const w = Math.max(1, Math.round(boxW * pixelRatio));
      const h = Math.max(1, Math.round(boxH * pixelRatio));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);

      // Frame exactly like the wide poster under object-fit: cover.
      const frameH = Math.max(boxH, boxW / POSTER_ASPECT);
      const [cx, cyGL] = FRAMING.wide.center;
      gl.uniform2f(
        uCenter,
        0.5 + ((cx - 0.5) * frameH * POSTER_ASPECT) / boxW,
        0.5 + ((cyGL - 0.5) * frameH) / boxH,
      );
      gl.uniform1f(uScale, (FRAMING.wide.scale * frameH) / boxH);
      // Buffer px per poster px, so star size matches the poster.
      gl.uniform1f(uStarScale, (pixelRatio * frameH) / POSTER_H);
      gl.uniform1f(uSteps, LEVELS[level].steps);
      return true;
    };

    const draw = (seconds: number) => {
      if (disposed || gl.isContextLost()) return;
      gl.uniform1f(uTime, FRAMING.time + seconds * TIME_SPEED);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!announced) {
        announced = true;
        // Report after the frame has actually reached the compositor.
        requestAnimationFrame(() => {
          if (!disposed) readyRef.current?.();
        });
      }
    };

    const adapt = (frameMs: number) => {
      if (skipSamples > 0) {
        skipSamples -= 1;
        return;
      }
      sampleSum += frameMs;
      sampleCount += 1;
      if (sampleCount < SAMPLE_FRAMES) return;
      const avg = sampleSum / sampleCount;
      sampleSum = 0;
      sampleCount = 0;
      if (avg > SLOW_FRAME_MS && level < LEVELS.length - 1) {
        level += 1;
        pixelRatio = LEVELS[level].pr;
        skipSamples = 8;
        applySize();
      }
    };

    const tick = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(tick);
      // Hold the last frame while the page scrolls; resume shortly after.
      if (now - lastScrollAt < SCROLL_RESUME_MS) {
        lastFrameAt = 0;
        return;
      }
      frameCount += 1;
      const dt = lastFrameAt ? Math.min(0.1, (now - lastFrameAt) / 1000) : 0;
      if (lastFrameAt) adapt(now - lastFrameAt);
      lastFrameAt = now;
      if (frameCount % LEVELS[level].skip !== 0) return;
      animTime += dt * LEVELS[level].skip;
      draw(animTime);
    };

    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const sync = () => {
      const shouldRun = visible && !document.hidden && !gl.isContextLost();
      if (stillRef.current) {
        stop();
        if (shouldRun && applySize()) draw(0);
        return;
      }
      if (shouldRun && !running) {
        if (!applySize()) return;
        running = true;
        lastFrameAt = 0;
        skipSamples = 8;
        sampleSum = 0;
        sampleCount = 0;
        raf = requestAnimationFrame(tick);
      } else if (!shouldRun && running) {
        stop();
      }
    };

    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry?.isIntersecting ?? false;
            sync();
          });
    if (observer) observer.observe(canvas);
    else visible = true;

    const resizeObserver =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            if (!visible) return;
            if (applySize() && !running) draw(0);
          });
    resizeObserver?.observe(canvas);

    const onScroll = () => {
      lastScrollAt = performance.now();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    const onVisibility = () => sync();
    const onContextLost = (event: Event) => {
      event.preventDefault();
      stop();
    };
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onContextLost);

    sync();

    return () => {
      disposed = true;
      stop();
      observer?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ display: 'block', width: '100%', height: '100%' }}
    />
  );
}
