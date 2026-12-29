import { useEffect, useRef } from 'react';
import { onFrame, watchLive } from '../../utils/live';
import { createPlanet, type PlanetGl } from './planetGl';

/** Drawing budget: past this the planet only costs time, not detail. */
const MAX_PIXELS = 1.5e6;

/**
 * The ringed planet: a still, with the turning version faded in over it once
 * its section comes near. Without WebGL, or under reduced motion, the still is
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
        if (odd) planet?.draw(t);
      });
    };
    const unwatch = watchLive(box, (live) => {
      if (live) void start();
    });
    window.addEventListener('resize', fitCanvas, { passive: true });
    return () => {
      gone = true;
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
