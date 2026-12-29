import { useEffect, useRef } from 'react';
import { onFrame, watchLive } from '../../utils/live';
import { craft } from '../ship/craft';
import { ROLL } from './orbit';
import { createPlanet, type PlanetGl } from './planetGl';

/** Width of the drawn box in globe radii (scripts/planet: 1900 / 370). */
const BOX = 1900 / 370;

type Shade = [number, number, number, number];

/** Voyager in the planet's own frame: globe radii from its centre, y up. */
export function shadeFrom(
  at: { x: number; y: number; size: number; on: boolean },
  box: { x: number; y: number; width: number },
  roll: number,
): Shade {
  const unit = box.width / BOX;
  const dx = (at.x - box.x) / unit;
  const dy = -(at.y - box.y) / unit;
  const a = (roll * Math.PI) / 180;
  const x = dx * Math.cos(a) - dy * Math.sin(a);
  const y = dx * Math.sin(a) + dy * Math.cos(a);
  // the dish is 1.85 m of a frame 9.8 m wide
  const near = Math.max(0, Math.min(1, (3.4 - Math.hypot(x, y)) / 0.8));
  return [x, y, ((at.size / 9.8) * 1.85) / unit, at.on ? near * 0.82 : 0];
}

/** Quiet time given to the hero before Saturn starts getting ready, ms. */
const HEAD_START = 1800;

/** Drawing budget: past this the planet only costs time, not detail. */
const MAX_PIXELS = 1.5e6;

/**
 * Saturn: a still, with the turning version faded in over it. It gets ready
 * while the visitor is still on the hero, or as soon as its section is near. Without WebGL, or under reduced motion, the still is
 * the planet.
 */
export function Planet({ reducedMotion }: { reducedMotion: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || reducedMotion) return;
    let planet: PlanetGl | null = null;
    let canvas: HTMLCanvasElement | null = null;
    let started = false;
    let gone = false;
    let odd = false;
    let stopFrames = () => {};

    const fitCanvas = () => {
      if (!planet) return;
      const w = box.offsetWidth;
      const h = box.offsetHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const k = Math.min(dpr, Math.sqrt(MAX_PIXELS / Math.max(1, w * h)));
      planet.resize(Math.round(w * k), Math.round(h * k));
    };
    const start = async () => {
      if (started) return;
      started = true;
      canvas = document.createElement('canvas');
      canvas.className = 'planet__live';
      planet = await createPlanet(canvas).catch(() => null);
      if (!planet) return;
      if (gone) return planet.destroy();
      box.append(canvas);
      canvas.addEventListener('webglcontextlost', () => {
        box.dataset.turning = 'false';
      });
      fitCanvas();
      planet.draw(0);
      box.dataset.turning = 'true';
      // it turns slowly: every other frame is enough
      stopFrames = onFrame(box, (_, t) => {
        odd = !odd;
        const r = box.getBoundingClientRect();
        const roll = window.innerWidth >= 900 ? ROLL : 24;
        const shade = shadeFrom(
          craft,
          {
            x: r.left + r.width / 2,
            y: r.top + r.height / 2,
            width: box.offsetWidth,
          },
          roll,
        );
        if (odd || shade[3] > 0) planet?.draw(t, shade);
      });
    };
    const unwatch = watchLive(box, (live) => {
      if (live) void start();
    });
    const early = window.setTimeout(() => void start(), HEAD_START);
    window.addEventListener('resize', fitCanvas, { passive: true });
    return () => {
      gone = true;
      window.clearTimeout(early);
      stopFrames();
      unwatch();
      window.removeEventListener('resize', fitCanvas);
      planet?.destroy();
      canvas?.remove();
      delete box.dataset.turning;
    };
  }, [reducedMotion]);

  return (
    <div className="planet" ref={boxRef}>
      <img
        src="/deep/orbit-planet.webp"
        width={1900}
        height={1010}
        alt=""
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}
