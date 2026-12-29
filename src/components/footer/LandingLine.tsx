import { type RefObject, useEffect, useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from '../../hooks/useIsomorphicLayoutEffect';
import { onScrollUpdate } from '../../utils/scrollDriver';
import {
  drawnLength,
  hasLanded,
  type LandingGeometry,
  landingPath,
} from './landing';

/** Every leg of the trajectory draws at this height of the viewport. */
const READ_AT = 0.6;
/** Touch down this many px before the very end of the page. */
const EARLY = 20;

interface LandingLineProps {
  /** The footer: receives `data-landed`, and is what everything is measured in. */
  host: RefObject<HTMLElement | null>;
  reducedMotion: boolean;
}

/**
 * The trip's line on its way home: it comes down the side of the page and
 * glides onto Madrid. No crash: the pin and its name light up on touchdown.
 */
export function LandingLine({ host, reducedMotion }: LandingLineProps) {
  const sideRef = useRef<HTMLSpanElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const glowRef = useRef<SVGPathElement>(null);
  const headRef = useRef<SVGGElement>(null);
  const [geo, setGeo] = useState<LandingGeometry | null>(null);

  // Measured from the page itself: the side line's x is CSS, Madrid is
  // wherever the projection put it in the frame that is showing. A passive
  // effect on purpose: `host` is an ancestor, and React attaches its ref after
  // the layout effects of its children have run.
  useEffect(() => {
    const el = host.current;
    const side = sideRef.current;
    if (!el || !side) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const pin = [...el.querySelectorAll('[data-madrid]')]
        .map((node) => node.getBoundingClientRect())
        .find((r) => r.width > 0);
      if (!pin || !(box.width > 0)) return;
      const s = side.getBoundingClientRect();
      // it leaves the side once it is clear of the last line of text
      const text = el.querySelector('.footer__meta')?.getBoundingClientRect();
      const next = {
        x: s.left + s.width / 2 - box.left,
        turnY: (text ? text.bottom + 16 : s.top) - box.top,
        px: pin.left + pin.width / 2 - box.left,
        py: pin.top + pin.height / 2 - box.top,
      };
      setGeo((prev) =>
        prev &&
        Math.abs(prev.x - next.x) < 0.5 &&
        Math.abs(prev.turnY - next.turnY) < 0.5 &&
        Math.abs(prev.px - next.px) < 0.5 &&
        Math.abs(prev.py - next.py) < 0.5
          ? prev
          : next,
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [host]);

  useIsomorphicLayoutEffect(() => {
    const el = host.current;
    const line = lineRef.current;
    const glow = glowRef.current;
    const head = headRef.current;
    if (!el || !line || !glow || !head || !geo) return;
    if (typeof line.getTotalLength !== 'function') return;
    const total = line.getTotalLength();
    let landed = false;
    let last = -1;
    const paint = (d: number) => {
      if (Math.abs(d - last) < 0.2) return;
      last = d;
      for (const path of [line, glow]) {
        path.style.strokeDasharray = `${total}`;
        path.style.strokeDashoffset = `${total - d}`;
      }
      const pt = line.getPointAtLength(d);
      head.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
      head.style.opacity = d > 1 && d < total - 1 ? '1' : '0';
      landed = hasLanded(d, total, landed);
      const state = landed ? 'true' : 'false';
      if (el.dataset.landed !== state) el.dataset.landed = state;
    };
    if (reducedMotion) {
      paint(total);
      return;
    }
    const update = () => {
      const top = el.getBoundingClientRect().top;
      const vh = window.innerHeight;
      const left =
        document.documentElement.scrollHeight - vh - window.scrollY - EARLY;
      const headY = vh * READ_AT - top;
      paint(drawnLength(headY, headY + left, geo.turnY, total));
    };
    update();
    const off = onScrollUpdate(update);
    return () => {
      off();
      delete el.dataset.landed;
    };
  }, [geo, host, reducedMotion]);

  const d = geo ? landingPath(geo) : 'M0 0';
  return (
    <div className="landing" aria-hidden="true">
      <span className="landing__side" ref={sideRef} />
      <svg className="landing__svg" focusable="false" aria-hidden="true">
        <defs>
          <linearGradient
            id="landing-line"
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1={geo?.turnY ?? 0}
            y2={geo?.py ?? 1}
          >
            <stop offset="0" stopColor="#4a9bff" stopOpacity="0.85" />
            <stop offset="0.45" stopColor="#9fc0ff" />
            <stop offset="0.8" stopColor="#ffe3b0" />
            <stop offset="1" stopColor="#ffb04a" />
          </linearGradient>
          {/* the glow only comes in with the glide */}
          <linearGradient
            id="landing-glow"
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1={geo?.turnY ?? 0}
            y2={geo?.py ?? 1}
          >
            <stop offset="0" stopColor="#4a9bff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#9fc0ff" stopOpacity="0.2" />
            <stop offset="1" stopColor="#ffb04a" stopOpacity="0.3" />
          </linearGradient>
          <radialGradient id="landing-head">
            <stop offset="0" stopColor="#fff7e6" stopOpacity="0.95" />
            <stop offset="0.35" stopColor="#ffd9a0" stopOpacity="0.5" />
            <stop offset="1" stopColor="#ffb04a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path ref={glowRef} className="landing__glow" d={d} />
        <path ref={lineRef} className="landing__line" d={d} />
        <g ref={headRef} className="landing__head">
          <circle r="11" fill="url(#landing-head)" />
          <circle r="2.4" fill="#fff7e6" />
        </g>
      </svg>
    </div>
  );
}
