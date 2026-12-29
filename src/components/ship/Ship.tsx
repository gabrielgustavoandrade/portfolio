import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { onScrollUpdate } from '../../utils/scrollDriver';
import {
  type FlightPlan,
  headingAt,
  pointAt,
  trailColor,
  trailPath,
  type Waypoint,
  yAt,
} from './flight';
import { CELL, cellOrigin, frameAt, loadSheet } from './voyager';
import './Ship.css';

/** The hero's own opening comes first; the ship joins once the name is up. */
const ENTER_MS = 2900;

const $ = (s: string) => document.querySelector<HTMLElement>(s);

/** Reads the flight plan off the page as it is laid out right now. */
export function measurePlan(): FlightPlan | null {
  const hero = $('#top');
  const work = $('#work');
  const footer = $('footer');
  const pin = [...document.querySelectorAll('footer [data-madrid]')]
    .map((el) => el.getBoundingClientRect())
    .find((r) => r.width > 0);
  if (!hero || !work || !footer || !pin) return null;
  const scroll = window.scrollY;
  const vh = window.innerHeight;
  const w = document.documentElement.clientWidth;
  const box = (el: Element | null | undefined) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      top: r.top + scroll,
      bottom: r.bottom + scroll,
      mid: r.left + r.width / 2,
    };
  };
  const wide = w >= 900;

  // Beside the text column: half way into the page margin, never further
  // than 28px from the column on wide screens.
  const inset = Number.parseFloat(getComputedStyle(work).paddingLeft) || 18;
  const column = Math.max(inset, (w - 1240) / 2);
  const side = column - Math.min(28, Math.max(9, inset * 0.5));
  // Beside text the booms point at the reader and away from the words (EDGE);
  // in the open the craft rolls round to show itself.
  const small = wide ? 92 : 42;
  const EDGE = 270;
  const at = (y: number, x = side, size = small, roll = EDGE): Waypoint => ({
    y,
    x,
    size,
    roll,
  });

  const startAt = wide ? 0.74 : 0.69;
  const heroH = hero.offsetHeight;
  const workHead = box(work.querySelector('.section-head'));
  const harness = box($('#harness'));
  const harnessHead = box($('#harness .section-head'));
  const rail = box($('.experience__rail'));
  const credit = box(footer.querySelector('.footer__meta'));

  const points: Waypoint[] = [
    at(heroH * startAt, w * (wide ? 0.36 : 0.62), wide ? 210 : 132, 20),
  ];
  // Off the hero, across the open stretch, into the margin before the title.
  if (workHead) {
    points.push(
      at(heroH * 1.02, w * (wide ? 0.32 : 0.58), wide ? 290 : 190, 170),
      at(workHead.top - 30),
    );
  }
  // Past the galaxy, once around.
  if (harness && harnessHead && harnessHead.top - harness.top > vh * 0.5) {
    const room = harnessHead.top - harness.top;
    points.push(
      at(harness.top - 20),
      at(
        harness.top + room * 0.5,
        w * (wide ? 0.6 : 0.68),
        wide ? 320 : 210,
        EDGE + 130,
      ),
      at(harnessHead.top - 30, side, small, EDGE + 360),
    );
  }
  const roll = points[points.length - 1].roll;
  // Down the career rail and out again.
  if (rail) {
    points.push(
      at(rail.top - 24, side, small, roll),
      at(rail.top + 6, rail.mid, small, roll),
      at(rail.bottom, rail.mid, small, roll),
      at(rail.bottom + 120, side, small, roll),
    );
  }
  const pinY = pin.top + pin.height / 2 + scroll;
  points.push(
    at(
      Math.min((credit?.bottom ?? pinY - 300) + 14, pinY - 80),
      side,
      small,
      roll,
    ),
  );

  return {
    points: points.sort((a, b) => a.y - b.y),
    pin: {
      y: pinY,
      x: pin.left + pin.width / 2,
      size: wide ? 58 : 44,
      roll: roll + 110,
    },
    vh,
    end: document.documentElement.scrollHeight - vh,
    startAt: (heroH * startAt) / vh,
  };
}

/**
 * Voyager 1, flying the trip home: it waits by the black hole, flies beside
 * the page as you read, swings out through the open scenes and lands on Madrid
 * at the very end, where the footer lights up (`data-landed`). Decorative and
 * fixed to the viewport, so it stays steady however fast the page moves.
 */
export function Ship() {
  const reducedMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const shipRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLCanvasElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const glowRef = useRef<SVGPathElement>(null);
  const gradRef = useRef<SVGLinearGradientElement>(null);

  // A passive effect: the page around this component must be mounted, and
  // refs of ancestors are only attached after layout effects have run.
  useEffect(() => {
    const root = rootRef.current;
    const ship = shipRef.current;
    const body = bodyRef.current;
    const trail = trailRef.current;
    const glow = glowRef.current;
    const grad = gradRef.current;
    const footer = $('footer');
    if (reducedMotion || !root || !ship || !body || !trail || !glow || !grad)
      return;

    let plan = measurePlan();
    let raf = 0;
    let last = 0;
    let lastScroll = window.scrollY;
    let way = 1; // 1 flying down the page, -1 back up
    let turn = 1; // eased `way`
    let drift = 0;
    let shown = -1;
    let sheet: CanvasImageSource | null = null;
    let gone = false;
    const pen = body.getContext('2d');
    let landed = false;

    const setLanded = (next: boolean) => {
      landed = next;
      const v = next ? 'true' : 'false';
      if (footer && footer.dataset.landed !== v) footer.dataset.landed = v;
      if (root.dataset.landed !== v) root.dataset.landed = v;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!plan) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const scroll = window.scrollY;
      const moved = scroll - lastScroll;
      lastScroll = scroll;
      if (Math.abs(moved) > 0.5) way = moved > 0 ? 1 : -1;
      const y = yAt(scroll, plan);
      if (y >= plan.pin.y - 0.5) way = 1;
      turn += (way - turn) * (1 - Math.exp(-dt * 7));
      if (Math.abs(way - turn) < 0.004) turn = way;

      const p = pointAt(y, plan);
      const heading = headingAt(y, plan) + (1 - turn) * 90;
      ship.style.transform = `translate3d(${p.x.toFixed(2)}px, ${(p.y - scroll).toFixed(2)}px, 0) rotate(${heading.toFixed(2)}deg) scale(${(p.size / CELL).toFixed(4)})`;
      // In the hero it rolls by itself, slowly; from there on scroll rolls it.
      const idle = Math.max(0, 1 - scroll / (plan.vh * 0.5));
      if (idle > 0) drift += dt;
      const cell = frameAt(p.roll + Math.sin(drift * 0.35) * 55 * idle);
      if (sheet && cell !== shown) {
        shown = cell;
        const [sx, sy] = cellOrigin(cell);
        pen?.clearRect(0, 0, CELL, CELL);
        pen?.drawImage(sheet, sx, sy, CELL, CELL, 0, 0, CELL, CELL);
      }

      // The trail is what lies behind: it folds away when you turn back.
      const length = plan.vh * 0.46 * Math.max(0, turn);
      const d = trailPath(y, length, scroll, plan);
      trail.setAttribute('d', d);
      glow.setAttribute('d', d);
      const color = trailColor(
        (y - plan.points[0].y) / (plan.pin.y - plan.points[0].y),
      );
      root.style.setProperty('--trail', color);
      grad.setAttribute('y1', (p.y - scroll - length).toFixed(1));
      grad.setAttribute('y2', (p.y - scroll).toFixed(1));

      setLanded(y >= plan.pin.y - (landed ? 40 : 1.5));
      if (turn !== way || (idle > 0 && !document.hidden)) kick();
      else last = 0;
    };
    const kick = () => {
      if (!raf) raf = window.requestAnimationFrame(frame);
    };
    const remeasure = () => {
      plan = measurePlan();
      kick();
    };

    const enter = () => {
      root.dataset.in = 'true';
    };
    const timer = window.setTimeout(enter, ENTER_MS);
    if (window.scrollY > 40) enter();

    void loadSheet().then((loaded) => {
      if (gone) return;
      sheet = loaded;
      kick();
    });
    remeasure();
    const off = onScrollUpdate(() => {
      if (window.scrollY > 40 && !root.dataset.in) enter();
      kick();
    });
    window.addEventListener('resize', remeasure, { passive: true });
    document.addEventListener('visibilitychange', kick);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(remeasure);
      ro.observe(document.body);
    }
    return () => {
      gone = true;
      off();
      ro?.disconnect();
      window.removeEventListener('resize', remeasure);
      document.removeEventListener('visibilitychange', kick);
      window.clearTimeout(timer);
      if (raf) window.cancelAnimationFrame(raf);
      delete root.dataset.in;
      if (footer) delete footer.dataset.landed;
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;
  return (
    <div className="ship" ref={rootRef} aria-hidden="true">
      <svg className="ship__sky" focusable="false" aria-hidden="true">
        <defs>
          <linearGradient
            ref={gradRef}
            id="ship-trail"
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1="0"
            y2="1"
          >
            <stop offset="0" stopColor="var(--trail)" stopOpacity="0" />
            <stop offset="0.7" stopColor="var(--trail)" stopOpacity="0.4" />
            <stop offset="1" stopColor="var(--trail)" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <path ref={glowRef} className="ship__trail ship__trail--glow" />
        <path ref={trailRef} className="ship__trail" />
      </svg>
      <div className="ship__craft" ref={shipRef}>
        <canvas
          className="ship__body"
          width={CELL}
          height={CELL}
          ref={bodyRef}
        />
      </div>
    </div>
  );
}
