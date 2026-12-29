import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { motionPaused, onMotionPause } from '../../utils/live';
import { onScrollUpdate } from '../../utils/scrollDriver';
import { craft } from './craft';
import { type CraftGl, createCraft } from './craftGl';
import {
  type FlightPlan,
  headingAt,
  landingAt,
  pointAt,
  trailColor,
  trailPath,
  type Waypoint,
  yAt,
} from './flight';
import { lightsAt, type Scene } from './lights';
import './Ship.css';

/** The hero's own opening comes first; the ship joins once the name is up. */
const ENTER_MS = 2900;
/** `size` is the width of a frame this many metres across. */
const FRAME_M = 9.8;
/** Resting roll beside text: booms toward the reader, whips off the page. */
const TUCKED = 270;

const $ = (s: string) => document.querySelector<HTMLElement>(s);

interface Lamp {
  /** Centre in the document, px. */
  x: number;
  y: number;
  r: number;
}
export interface Route extends FlightPlan {
  saturn: Lamp | null;
  galaxy: Lamp | null;
  dawn: Lamp | null;
}

/** Reads the flight plan off the page as it is laid out right now. */
export function measurePlan(): Route | null {
  const hero = $('#top');
  const first = $('main section');
  const footer = $('footer');
  const pin = [...document.querySelectorAll('footer [data-madrid]')]
    .map((el) => el.getBoundingClientRect())
    .find((r) => r.width > 0);
  if (!hero || !first || !footer || !pin) return null;
  const scroll = window.scrollY;
  const w = document.documentElement.clientWidth;
  // On phones the hero is one small viewport tall whatever the browser bars
  // do, so the craft does not jump when they slide away.
  const vh =
    w < 900
      ? Math.min(window.innerHeight, hero.offsetHeight)
      : window.innerHeight;
  const box = (el: Element | null | undefined) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return {
      top: r.top + scroll,
      bottom: r.bottom + scroll,
      left: r.left,
      width: r.width,
      mid: r.left + r.width / 2,
    };
  };
  const wide = w >= 900;

  // Beside the text column: half way into the page margin, never further
  // than 28px from the column on wide screens.
  const inset = Number.parseFloat(getComputedStyle(first).paddingLeft) || 18;
  const column = Math.max(inset, (w - 1240) / 2);
  const side = column - Math.min(28, Math.max(9, inset * 0.5));
  // no larger than the margin it flies in
  const small = wide ? Math.min(84, Math.max(40, column * 1.8)) : 34;
  const at = (y: number, x = side, size = small, free = 0): Waypoint => ({
    y,
    x,
    size,
    free,
  });

  const heroH = hero.offsetHeight;
  // On phones it waits above the surname, also on short screens.
  const surname = box($('#top .maw-nline-b'))?.top ?? heroH;
  const startAt = wide ? 0.74 : Math.min(0.69, (surname - 62) / heroH);
  const firstHead = box(first.querySelector('.section-head'));
  const loop = box($('#platform .loop'));
  const planet = box($('#platform .planet'));
  const harness = box($('#harness'));
  const harnessHead = box($('#harness .section-head'));
  const rail = box($('.experience__rail'));
  const credit = box(footer.querySelector('.footer__meta'));

  const points: Waypoint[] = [
    at(heroH * startAt, w * (wide ? 0.36 : 0.62), wide ? 220 : 136, 1),
  ];
  // Off the hero, across the open stretch, into the margin before the title.
  if (firstHead) {
    points.push(
      at(heroH * 1.02, w * (wide ? 0.32 : 0.58), wide ? 330 : 210, 1),
      at(firstHead.top - 30),
    );
  }
  // Out in front of Saturn, where it throws a shadow, and down past the names.
  if (loop && planet) {
    const cy = (planet.top + planet.bottom) / 2;
    if (wide) {
      points.push(
        at(loop.top - 90),
        at(cy - loop.width * 0.012, loop.left + loop.width * 0.57, 200, 1),
        at(loop.bottom - 60, loop.left + loop.width * 0.43, 150, 1),
      );
    } else {
      points.push(
        at(loop.top - 6),
        at(cy - 24, w * 0.8, 160, 1),
        at(loop.top + w * 0.88 + 24),
      );
    }
  }
  // Past the galaxy, in the gap above the title.
  if (harness && harnessHead) {
    const room = harnessHead.top - harness.top;
    points.push(
      ...(wide ? [] : [at(harness.top - 60)]),
      at(
        harness.top + room * 0.46,
        w * (wide ? 0.64 : 0.62),
        wide ? 330 : 210,
        1,
      ),
      at(harnessHead.top - 24),
    );
  }
  // Down the career rail and out again.
  if (rail) {
    points.push(
      at(rail.top - 24),
      at(rail.top + 6, rail.mid),
      at(rail.bottom, rail.mid),
      at(rail.bottom + 120),
    );
  }
  const pinY = pin.top + pin.height / 2 + scroll;
  points.push(at(Math.min((credit?.bottom ?? pinY - 300) + 14, pinY - 80)));

  const dawn = [...document.querySelectorAll('footer [data-dawn]')]
    .map((el) => box(el))
    .find((b) => b);
  return {
    points: points.sort((a, b) => a.y - b.y),
    pin: {
      y: pinY,
      x: pin.left + pin.width / 2,
      size: wide ? 46 : 34,
      free: 0,
    },
    vh,
    end: document.documentElement.scrollHeight - window.innerHeight,
    startAt: (heroH * startAt) / vh,
    swell: wide ? 190 : 120,
    saturn: planet && {
      x: planet.mid,
      y: (planet.top + planet.bottom) / 2,
      // the box is 5.14 globe radii wide; its bounds grow a little with the roll
      r: ($('#platform .planet')?.offsetWidth ?? 0) / 5.135,
    },
    galaxy: harness &&
      harnessHead && {
        x: w * 0.5,
        y: (harness.top + harnessHead.top) / 2,
        r: vh * 0.4,
      },
    dawn: dawn
      ? { x: dawn.mid, y: (dawn.top + dawn.bottom) / 2, r: vh * 0.6 }
      : null,
  };
}

const near = (y: number, lamp: Lamp, reach: number) => {
  const t = Math.max(0, 1 - Math.abs(y - lamp.y) / reach);
  return t * t * (3 - 2 * t);
};

/** Everything that shines on the craft at document `y`, in viewport px. */
export function sceneAt(y: number, scroll: number, plan: Route): Scene {
  const { saturn, galaxy, dawn, vh } = plan;
  const hole = window.MAW?.hole;
  const lamp = (l: Lamp, power: number) => ({
    x: l.x,
    y: l.y - scroll,
    r: l.r,
    power,
  });
  return {
    hole: hole && hole.power > 0 ? { ...hole } : undefined,
    saturn: saturn ? lamp(saturn, near(y, saturn, vh * 0.95)) : undefined,
    galaxy: galaxy ? lamp(galaxy, near(y, galaxy, vh * 0.85)) : undefined,
    dawn: dawn
      ? lamp(dawn, near(y, { ...dawn, y: dawn.y + vh * 0.2 }, vh))
      : undefined,
  };
}

/**
 * Voyager 1, flying the trip home. A live 3D model: it takes its light from
 * the black hole, Saturn, the galaxy and the sunrise as it passes them, spins
 * in the open, tucks in beside the text, burns its engine with speed, and
 * turns around to land on Madrid, where the footer lights up (`data-landed`).
 * Decorative and fixed to the viewport, so it stays steady however fast the
 * page moves.
 */
export function Ship() {
  const reducedMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const groundRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const gradRef = useRef<SVGLinearGradientElement>(null);

  // A passive effect: the page around this component must be mounted, and
  // refs of ancestors are only attached after layout effects have run.
  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ground = groundRef.current;
    const trail = trailRef.current;
    const grad = gradRef.current;
    const footer = $('footer');
    if (reducedMotion || !root || !canvas || !ground || !trail || !grad) return;

    let plan = measurePlan();
    let gl: CraftGl | null = null;
    let gone = false;
    let side = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let time = 0;
    let lastScroll = window.scrollY;
    let way = 1; // 1 flying down the page, -1 back up
    let turn = 1; // eased `way`
    let thrust = 0;
    let roll = TUCKED + 60;
    let landed = false;

    const setLanded = (next: boolean) => {
      landed = next;
      const v = next ? 'true' : 'false';
      if (footer && footer.dataset.landed !== v) footer.dataset.landed = v;
      if (root.dataset.landed !== v) root.dataset.landed = v;
    };

    const fitCanvas = () => {
      if (!plan) return;
      const largest = Math.max(
        plan.pin.size + plan.swell,
        ...plan.points.map((p) => p.size),
      );
      side = Math.ceil(largest * 1.32);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = `${side}px`;
      canvas.style.height = `${side}px`;
      gl?.resize(Math.round(side * dpr));
    };

    const frame = (now: number) => {
      raf = 0;
      if (!plan) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      time += dt;
      const scroll = window.scrollY;
      const moved = scroll - lastScroll;
      lastScroll = scroll;
      if (Math.abs(moved) > 0.5) way = moved > 0 ? 1 : -1;
      const y = yAt(scroll, plan);
      // it waits dish down at the top, and lands facing home
      if (y >= plan.pin.y - 0.5 || scroll < 6) way = 1;
      turn += (way - turn) * (1 - Math.exp(-dt * 6));
      if (Math.abs(way - turn) < 0.004) turn = way;

      const p = pointAt(y, plan);
      const landing = landingAt(y, plan);
      const flying = headingAt(y, plan) + (1 - turn) * 90;
      const heading = landing ? landing.heading : flying;

      // Speed opens the engine; the braking burn holds it open to the ground.
      const speed = Math.min(1, Math.abs(moved) / Math.max(dt, 0.004) / 1500);
      const wanted = Math.max(landing ? landing.burn * 0.8 : speed, 0);
      thrust +=
        (wanted - thrust) * (1 - Math.exp(-dt * (wanted > thrust ? 9 : 3)));
      if (thrust < 0.004) thrust = 0;

      // Free, it spins; beside text it settles where the booms are tucked in.
      const still = motionPaused();
      const spin = still ? 0 : (24 + speed * 150) * way * p.free;
      roll += spin * dt;
      const rest = Math.round((roll - TUCKED) / 360) * 360 + TUCKED;
      const pull = (rest - roll) * (1 - Math.exp(-dt * 5)) * (1 - p.free) ** 2;
      roll += pull;
      const settled = still || (p.free < 0.01 && Math.abs(rest - roll) < 0.2);

      const vx = p.x;
      const vy = p.y - scroll;
      craft.x = vx;
      craft.y = vy;
      craft.size = p.size;
      craft.on = root.dataset.in === 'true';

      const left = Math.round(vx - side / 2);
      const top = Math.round(vy - side / 2);
      canvas.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      if (gl) {
        gl.draw(
          {
            heading,
            tilt: 30 + (landing ? 14 : 0) * (1 - (landing?.burn ?? 0)),
            roll,
            scale: (p.size / FRAME_M) * dpr,
            dx: (vx - left - side / 2) * dpr,
            dy: -(vy - top - side / 2) * dpr,
            thrust,
            time,
          },
          lightsAt({ x: vx, y: vy }, sceneAt(y, scroll, plan)),
        );
      }

      // The burn lights the ground it is coming down on.
      const glow = landing ? landing.burn : 0;
      ground.style.opacity = glow.toFixed(3);
      if (glow > 0) {
        const close = 1 + (plan.pin.y - y) / 160;
        ground.style.transform = `translate3d(${plan.pin.x.toFixed(1)}px, ${(plan.pin.y - scroll).toFixed(1)}px, 0) scale(${close.toFixed(3)})`;
      }

      // The trail is what lies behind: it folds away when you turn back.
      const length = plan.vh * 0.4 * Math.max(0, turn);
      trail.setAttribute('d', trailPath(y, length, scroll, plan));
      root.style.setProperty(
        '--trail',
        trailColor((y - plan.points[0].y) / (plan.pin.y - plan.points[0].y)),
      );
      grad.setAttribute('y1', (vy - length).toFixed(1));
      grad.setAttribute('y2', vy.toFixed(1));

      setLanded(y >= plan.pin.y - (landed ? 40 : 1.5));
      const busy = turn !== way || thrust > 0 || !settled || moved !== 0;
      if (busy && !document.hidden) kick();
      else last = 0;
    };
    const kick = () => {
      if (!raf) raf = window.requestAnimationFrame(frame);
    };
    const remeasure = () => {
      plan = measurePlan();
      fitCanvas();
      kick();
    };

    const enter = () => {
      root.dataset.in = 'true';
      kick();
    };
    const timer = window.setTimeout(enter, ENTER_MS);
    if (window.scrollY > 40) enter();

    void createCraft(canvas)
      .catch(() => null)
      .then((made) => {
        if (gone) return made?.destroy();
        gl = made;
        fitCanvas();
        kick();
      });
    remeasure();
    const off = onScrollUpdate(() => {
      if (window.scrollY > 40 && !root.dataset.in) enter();
      kick();
    });
    window.addEventListener('resize', remeasure, { passive: true });
    document.addEventListener('visibilitychange', kick);
    const offPause = onMotionPause(kick);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(remeasure);
      ro.observe(document.body);
    }
    return () => {
      gone = true;
      gl?.destroy();
      craft.on = false;
      off();
      offPause();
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
            <stop offset="0.75" stopColor="var(--trail)" stopOpacity="0.45" />
            <stop offset="1" stopColor="var(--trail)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path ref={trailRef} className="ship__trail" />
      </svg>
      <div className="ship__ground" ref={groundRef} />
      <canvas className="ship__craft" ref={canvasRef} />
    </div>
  );
}
