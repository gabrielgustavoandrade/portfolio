/**
 * Maw hero runtime: a TypeScript port of the approved prototype's main.js
 * (loop, camera spring, pointer, adaptive resolution, ?capture=1 hook) and
 * ui.js (intro timeline, pause button, pills, text swap).
 *
 * Differences from the prototype are intentional: everything is scoped to the
 * hero root, the scene stays fixed behind Work and scroll flies the camera
 * (shot.ts), the loop sleeps once that shot has gone black, language state
 * lives in React, and start() is idempotent and fully reversible (destroy).
 */
import type { Lang } from '../../i18n/messages';
import type { GsapTimeline, GsapTween } from '../../types/maw';
import { hasRoom, pixelBudget, refreshOf, tooSlow } from './quality';
import { heroTextAlpha, REST, shotAt, shotEnd } from './shot';

export interface MawRuntimeOptions {
  /** The text is already on screen: start the scene without the entrance. */
  skipIntro?: boolean;
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  /** Current language, used for the initial pill state. */
  lang: Lang;
  /** Called when the runtime changes the pause state by itself. */
  onPausedChange: (paused: boolean) => void;
}

export interface MawRuntime {
  /** Pause button: animates the icon and pauses/resumes the engine. */
  setPaused(paused: boolean): void;
  /** Moves the language pill. Animated only after the intro. */
  setLang(lang: Lang, animate: boolean): void;
  /** True once the intro finished and motion is allowed. */
  canSwapAnimate(): boolean;
  /**
   * Text swap: slide the labels out, await `commit` (React re-renders the new
   * strings), then slide them back in.
   */
  swapText(commit: () => Promise<void>): void;
  destroy(): void;
}

/** The poster shows and the text is final: no WebGL, no motion. */
export function showStaticFallback(root: HTMLElement): void {
  root.removeAttribute('data-intro');
  root.dataset.webgl = 'false';
  root.dataset.mawRunning = 'false';
}

// MAW.init attaches context listeners to the canvas: do it once per element.
const initialised = new WeakMap<HTMLCanvasElement, boolean>();

type Cam = {
  az: number;
  el: number;
  vaz: number;
  vel: number;
  taz: number;
  tel: number;
};

const soft = (v: number, m: number) => m * Math.tanh(v / m);
const drift = (t: number): [number, number] => [
  2.6 * Math.sin((t * 2 * Math.PI) / 44),
  0.9 * Math.sin((t * 2 * Math.PI) / 29),
];

export function startMaw(opts: MawRuntimeOptions): MawRuntime {
  const { root, canvas, onPausedChange } = opts;
  if (!window.MAW || !window.gsap) {
    throw new Error('maw: runtime scripts are not loaded');
  }
  // Bound after the guard so closures below see non-optional types.
  const MAW: NonNullable<Window['MAW']> = window.MAW;
  const gsap: NonNullable<Window['gsap']> = window.gsap;

  const q = new URLSearchParams(window.location.search);
  const capture = q.has('capture');
  if (capture) root.dataset.capture = 'true';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  let destroyed = false;
  const cleanups: Array<() => void> = [];
  const tweens: GsapTween[] = [];

  /* ---------- elements (all inside the hero root) ---------- */
  const $ = (s: string) => root.querySelector<HTMLElement>(s);
  const $$ = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s));
  const list = (...xs: Array<Element | Element[] | null>): Element[] =>
    xs.flatMap((x) => (x === null ? [] : Array.isArray(x) ? x : [x]));

  const chA = $$('.maw-nline-a .maw-ch');
  const chB = $$('.maw-nline-b .maw-ch');
  const roles = $$('.maw-role .maw-t');
  const cueT = $('.maw-cue .maw-t');
  const cueLine = $('.maw-cue-line');
  const arrow = $('.maw-arrow');
  const ga = $('.maw-ga-t');
  const mailEl = $('.maw-mail');
  const langEl = $('.maw-lang');
  const pauseEl = $('.maw-pause');
  const swapTs = $$('.maw-role .maw-t, .maw-cue .maw-t');
  const langBtns = $$('.maw-lb');
  const icPause = pauseEl?.querySelector('.maw-ic-pause') ?? null;
  const icPlay = pauseEl?.querySelector('.maw-ic-play') ?? null;
  const singles: Element[] = [
    cueT,
    ga,
    cueLine,
    arrow,
    mailEl,
    langEl,
    pauseEl,
  ].filter((e): e is HTMLElement => e !== null);
  const pills = $$('.maw-pill');
  const allAnimated = list(
    chA,
    chB,
    roles,
    swapTs,
    singles,
    pills,
    icPause,
    icPlay,
  );

  /* ---------- UI state ---------- */
  let lang: Lang = opts.lang;
  let paused = false;
  let intro: GsapTimeline | null = null;
  let swap: GsapTimeline | null = null;
  let swapToken = 0;
  let introDone = false;

  function updatePills(animate: boolean) {
    for (const b of langBtns) {
      const on = b.dataset.lang === lang;
      const pill = b.querySelector('.maw-pill');
      if (!pill) continue;
      const to = { opacity: on ? 1 : 0, scale: on ? 1 : 0.7 };
      if (animate) {
        gsap.to(pill, {
          ...to,
          duration: 0.3,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      } else {
        gsap.set(pill, to);
      }
    }
  }

  function setPausedUI(p: boolean, animate: boolean) {
    paused = p;
    const show = p ? icPlay : icPause;
    const hide = p ? icPause : icPlay;
    if (!show || !hide) return;
    if (!animate) {
      gsap.set(show, {
        opacity: 1,
        scale: 1,
        rotation: 0,
        transformOrigin: '50% 50%',
      });
      gsap.set(hide, {
        opacity: 0,
        scale: 0.4,
        rotation: p ? 40 : -40,
        transformOrigin: '50% 50%',
      });
      return;
    }
    gsap.to(hide, {
      opacity: 0,
      scale: 0.4,
      rotation: p ? 40 : -40,
      transformOrigin: '50% 50%',
      duration: 0.2,
      ease: 'power2.in',
      overwrite: 'auto',
    });
    gsap.fromTo(
      show,
      {
        opacity: 0,
        scale: 0.4,
        rotation: p ? -40 : 40,
        transformOrigin: '50% 50%',
      },
      {
        opacity: 1,
        scale: 1,
        rotation: 0,
        duration: 0.35,
        ease: 'back.out(2)',
        delay: 0.05,
        overwrite: 'auto',
      },
    );
  }

  function resetCam() {
    MAW.cam.zoom = 1;
    MAW.cam.el = 0;
    MAW.cam.az = 0;
    MAW.cam.x = 0;
    MAW.cam.y = 0;
    MAW.cam.expo = 1;
  }

  function buildIntro(): GsapTimeline {
    intro?.kill();
    introDone = false;

    // hidden start state (set immediately, then drop the pending attribute)
    gsap.set([...chA, ...chB], {
      yPercent: 115,
      rotation: 7,
      skewX: -12,
      scaleX: 0.55,
    });
    gsap.set(list(roles, cueT), { yPercent: 115 });
    gsap.set(ga, { yPercent: -240 });
    gsap.set(cueLine, { scaleX: 0 });
    gsap.set(arrow, { opacity: 0, x: -10 });
    gsap.set(list(mailEl, langEl, pauseEl), { autoAlpha: 0, scale: 0.8 });
    // right up against the ring, in the dark
    MAW.cam.zoom = 2.1;
    MAW.cam.el = -4.5;
    MAW.cam.az = 0;
    MAW.cam.x = 0.12;
    MAW.cam.y = 0.065;
    MAW.cam.expo = 0;
    root.removeAttribute('data-intro');

    const tl = gsap.timeline({
      paused: true,
      onComplete: () => {
        introDone = true;
        gsap.set(list(chA, chB, roles, singles), {
          clearProps: 'transform,opacity,visibility',
        });
      },
    });

    // light comes up on the ring, then one pull-back; the name lands on it
    tl.to(MAW.cam, { expo: 1, duration: 0.8, ease: 'power2.out' }, 0);
    tl.to(
      MAW.cam,
      { zoom: 1, el: 0, x: 0, y: 0, duration: 3, ease: 'power3.inOut' },
      0.1,
    );

    const letterTo = {
      yPercent: 0,
      rotation: 0,
      skewX: 0,
      scaleX: 1,
      duration: 1.05,
      ease: 'expo.out',
      clearProps: 'transform',
    };
    tl.to(chA, { stagger: 0.045, ...letterTo }, 0.45);
    tl.to(chB, { stagger: { each: 0.045, from: 'end' }, ...letterTo }, 0.6);

    tl.to(
      roles,
      {
        yPercent: 0,
        duration: 0.85,
        ease: 'power4.out',
        stagger: 0.1,
        clearProps: 'transform',
      },
      1.05,
    );
    tl.to(
      cueT,
      {
        yPercent: 0,
        duration: 0.8,
        ease: 'power4.out',
        clearProps: 'transform',
      },
      1.3,
    );
    tl.to(
      arrow,
      {
        opacity: 1,
        x: 0,
        duration: 0.6,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      },
      1.45,
    );
    tl.to(
      cueLine,
      { scaleX: 1, duration: 0.8, ease: 'expo.inOut', clearProps: 'transform' },
      1.55,
    );

    tl.to(
      ga,
      {
        yPercent: 0,
        duration: 0.7,
        ease: 'power4.out',
        stagger: 0.06,
        clearProps: 'transform',
      },
      1.35,
    );
    tl.to(
      list(mailEl, langEl, pauseEl),
      {
        autoAlpha: 1,
        scale: 1,
        duration: 0.6,
        ease: 'power3.out',
        stagger: 0.08,
        clearProps: 'transform,opacity,visibility',
      },
      1.5,
    );

    intro = tl;
    return tl;
  }

  function showStatic() {
    intro?.kill();
    intro = null;
    swap?.kill();
    swap = null;
    introDone = true;
    gsap.set(list(chA, chB, roles, swapTs, singles), {
      clearProps: 'transform,opacity,visibility',
    });
    resetCam();
    root.removeAttribute('data-intro');
    updatePills(false);
    setPausedUI(paused, false);
  }

  /* ---------- camera: spring toward the pointer offset, plus a slow idle drift ---------- */
  const cam: Cam = { az: 0, el: 0, vaz: 0, vel: 0, taz: 0, tel: 0 };
  let simT = 0;
  let held = false;
  let sx = 0;
  let sy = 0;
  let hx = 0;
  let hy = 0;
  let inView = true;

  function spring(dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    const k = held ? 90 : 26;
    const c = held ? 17 : 6.4; // releases with one soft overshoot
    for (let i = 0; i < n; i++) {
      cam.vaz += (k * (cam.taz - cam.az) - c * cam.vaz) * h;
      cam.az += cam.vaz * h;
      cam.vel += (k * (cam.tel - cam.el) - c * cam.vel) * h;
      cam.el += cam.vel * h;
    }
    if (
      !held &&
      Math.abs(cam.taz - cam.az) +
        Math.abs(cam.tel - cam.el) +
        (Math.abs(cam.vaz) + Math.abs(cam.vel)) * 0.2 <
        0.012
    ) {
      cam.az = cam.taz;
      cam.el = cam.tel;
      cam.vaz = 0;
      cam.vel = 0;
    }
  }
  const restTarget = () => {
    cam.taz = hx;
    cam.tel = hy;
  };

  /* ---------- canvas init (once per canvas) ---------- */
  let ok = initialised.get(canvas);
  if (ok === undefined) {
    ok = false;
    try {
      ok = MAW.init(canvas, { preserve: capture });
    } catch (e) {
      console.error(e);
    }
    initialised.set(canvas, ok);
  }
  const webgl = ok;
  if (!webgl) {
    // The hero's CSS poster shows through once the canvas is hidden.
    root.dataset.webgl = 'false';
    MAW.ready = Promise.resolve();
  }

  /* ---------- loop state ---------- */
  let raf = 0;
  let last = 0;
  let acc: number[] = [];
  let skip = 0;
  let fast = 0;
  let base = 0;
  let adaptOn = true;
  let noClimb = false;
  let climbed = false;
  let readyAt = 0;
  let scale = 1;
  let start = 1;
  let floor = 1;
  let dpr = 1;
  let refresh = 16.7; // the display's frame time, learned (quality.ts)

  /* ---------- the continuous shot: scroll flies the camera from here into Work ---------- */
  const name = $('.maw-name');
  const meta = $('.maw-meta');
  const geo = { hero: 0, work: 0, room: 0 };
  let shotY = 0; // smoothed scroll position
  const shotOn = () => webgl && !reduce.matches;
  const scrollTarget = () =>
    Math.min(Math.max(0, window.scrollY), shotEnd(geo) || 0);
  function measureShot() {
    const work = document.querySelector('main section');
    geo.hero = root.offsetHeight;
    geo.work = work ? work.getBoundingClientRect().top + window.scrollY : 0;
    geo.room = work?.getBoundingClientRect().height ?? 0;
  }
  /** The scene still has something to show at this scroll position. */
  const active = () =>
    shotOn() && geo.work > 0
      ? Math.min(scrollTarget(), shotY) < shotEnd(geo) - 1
      : inView;
  function stepShot(dt: number, snap = false) {
    if (!shotOn() || !geo.work) {
      Object.assign(MAW.shot, REST);
      MAW.rectDy = 0;
      for (const el of [name, meta]) el?.style.removeProperty('opacity');
      return;
    }
    const to = scrollTarget();
    // Wheel steps are eased; a jump (reload, End key) is not flown through.
    if (snap || Math.abs(to - shotY) > geo.hero * 2) shotY = to;
    else shotY += (to - shotY) * (1 - Math.exp(-dt * 16));
    if (Math.abs(to - shotY) < 0.3) shotY = to;
    const phone = window.innerWidth / window.innerHeight < 0.95;
    Object.assign(MAW.shot, shotAt(shotY, geo, phone));
    MAW.rectDy = -window.scrollY;
    const a = heroTextAlpha(window.scrollY, geo.hero).toFixed(3);
    for (const el of [name, meta]) {
      if (el && el.style.opacity !== a) el.style.opacity = a;
    }
  }

  const setRunning = (v: boolean) => {
    const s = v ? 'true' : 'false';
    if (root.dataset.mawRunning !== s) root.dataset.mawRunning = s;
  };
  setRunning(false);

  function kick() {
    if (destroyed || capture || raf || document.hidden) return;
    // Past the shot the last frame is black and simply stays: hiding a canvas
    // this large stalled the compositor for ~450 ms on a Mac.
    if (!active()) return;
    raf = requestAnimationFrame(tick);
    setRunning(true);
  }
  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    setRunning(false);
  }

  function grab(x: number, y: number) {
    held = true;
    sx = x;
    sy = y;
    root.setAttribute('data-dragging', 'true');
    kick();
  }
  function pull(x: number, y: number) {
    const m = Math.min(window.innerWidth, window.innerHeight);
    cam.taz = soft((-(x - sx) / m) * 16, 6);
    cam.tel = soft(((y - sy) / m) * 14, 4.5);
    kick();
  }
  function release() {
    if (!held) return;
    held = false;
    root.removeAttribute('data-dragging');
    if (MAW.paused) {
      hx = 0;
      hy = 0;
    }
    restTarget();
    kick();
  }

  const on = <K extends keyof WindowEventMap>(
    t: Window,
    type: K,
    fn: (e: WindowEventMap[K]) => void,
  ) => {
    t.addEventListener(type, fn);
    cleanups.push(() => t.removeEventListener(type, fn));
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.target instanceof Element && e.target.closest('a,button')) return;
    grab(e.clientX, e.clientY);
  };
  root.addEventListener('pointerdown', onPointerDown);
  cleanups.push(() => root.removeEventListener('pointerdown', onPointerDown));

  on(window, 'pointermove', (e) => {
    if (held) {
      pull(e.clientX, e.clientY);
    } else if (e.pointerType === 'mouse' && !reduce.matches && inView) {
      hx = -(e.clientX / window.innerWidth - 0.5) * 3.2;
      hy = (e.clientY / window.innerHeight - 0.5) * 1.8;
      if (!MAW.paused) restTarget();
    }
  });
  on(window, 'pointerup', release);
  on(window, 'pointercancel', release);
  on(window, 'blur', release);
  const onLeave = () => {
    hx = 0;
    hy = 0;
    restTarget();
  };
  document.addEventListener('pointerleave', onLeave);
  cleanups.push(() => document.removeEventListener('pointerleave', onLeave));

  /* ---------- size and resolution ---------- */
  function pickScale(): number {
    dpr = Math.min(window.devicePixelRatio || 1, 3); // capture may render true 3x stills
    if (capture) return q.has('scale') ? Number(q.get('scale')) : 1;
    const r = canvas.getBoundingClientRect();
    const w = r.width || window.innerWidth;
    const h = r.height || window.innerHeight;
    const budget = pixelBudget(w, h, dpr);
    dpr = budget.dpr;
    start = budget.start;
    floor = budget.floor;
    const forced = q.get('scale');
    return forced === null ? start : +forced;
  }
  function measure() {
    // sky is dimmed under small text only; the text itself is never touched
    const rects: typeof MAW.rects = [];
    const o = canvas.getBoundingClientRect();
    // the fixed canvas does not scroll with the text: keep page positions
    const page = shotOn() ? window.scrollY : 0;
    const defs: Array<[string, number]> = [
      ['[data-quiet="roles"]', 0.62],
      ['[data-quiet="nav"]', 0.5],
      ['.maw-nline-a', 0.34],
      ['.maw-nline-b', 0.34],
    ];
    for (const [sel, k] of defs) {
      const el = $(sel);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      rects.push({
        x: r.left - o.left,
        y: r.top - o.top + page,
        w: r.width,
        h: r.height,
        k,
      });
    }
    MAW.rects = rects;
  }
  MAW.measure = measure;
  cleanups.push(() => {
    MAW.measure = null;
  });

  function fit() {
    const r = canvas.getBoundingClientRect();
    MAW.resize(r.width, r.height, dpr, scale);
    measureShot();
    skip = 6; // never judge the frames right after a resize
    acc = [];
    fast = 0;
    measure();
  }
  on(window, 'resize', () => {
    // the pixel cap depends on window size and dpr
    const was = start;
    const s = pickScale();
    if (!q.has('scale') && !capture)
      scale =
        !adaptOn || scale >= was - 0.001
          ? s
          : Math.min(s, Math.max(floor, scale));
    if (webgl) {
      fit();
      kick();
    }
  });

  function frame(dt: number, moving: boolean) {
    if (moving) simT += dt;
    spring(dt);
    stepShot(dt);
    const d = drift(simT);
    if (webgl) MAW.render(simT, cam.az + d[0], cam.el + d[1], dt);
  }

  /* ---------- real-time loop ---------- */
  MAW.ready.then(() => {
    readyAt = performance.now();
  });
  function resetAdapt() {
    adaptOn = true;
    noClimb = false;
    climbed = false;
    base = 0;
    fast = 0;
    skip = 6;
    acc = [];
  }
  // Trade scene resolution for frame rate between floor and start (steps of .1); below the floor we accept a lower fps.
  function adapt(ms: number, now: number) {
    if (q.has('scale') || capture || !adaptOn || document.hidden) return;
    if (!readyAt || MAW.fading() || now - readyAt < 1000) {
      acc = []; // warm-up: compile, uploads, fade-in
      return;
    }
    if (skip > 0) {
      skip--;
      return;
    }
    acc.push(ms);
    if (acc.length < 30) return;
    const span = acc.reduce((a, b) => a + b, 0);
    // mean without the four worst frames: a median would jump between 16 and 33 ms with the display refresh
    const m =
      acc
        .sort((a, b) => a - b)
        .slice(0, 26)
        .reduce((a, b) => a + b, 0) / 26;
    refresh = refreshOf(acc, refresh);
    acc = [];
    if (base && scale <= floor + 0.001) {
      // reached the floor: a capped rAF (Low Power Mode) is no faster here, so give the pixels back
      const b = base;
      base = 0;
      if (m > b * 0.92) {
        scale = start;
        adaptOn = false;
        fit();
        return;
      }
    }
    if (tooSlow(m, refresh) && scale > floor + 0.001) {
      if (climbed)
        noClimb = true; // the climb did not hold: never try again
      else if (!base) base = m;
      scale = Math.max(floor, +(scale - 0.1).toFixed(2));
      fit();
    } else if (hasRoom(m, refresh) && scale < start - 0.001 && !noClimb) {
      fast += span;
      if (fast >= 6000) {
        scale = Math.min(start, +(scale + 0.1).toFixed(2));
        climbed = true;
        fit();
      }
    } else fast = 0;
  }
  const busy = () =>
    held ||
    (shotOn() && geo.work > 0 && scrollTarget() !== shotY) ||
    MAW.fading() ||
    Math.abs(cam.taz - cam.az) +
      Math.abs(cam.tel - cam.el) +
      Math.abs(cam.vaz) +
      Math.abs(cam.vel) >
      0.01;

  function tick(now: number) {
    raf = 0;
    const ms = last ? now - last : 16.7;
    last = now;
    const dt = Math.min(0.05, ms / 1000);
    frame(dt, !MAW.paused);
    if (!MAW.paused) {
      adapt(ms, now);
      kick();
    } else if (busy()) kick();
    else last = 0;
    setRunning(raf !== 0);
  }

  const onVisibility = () => {
    last = 0;
    skip = 6;
    acc = [];
    fast = 0;
    kick();
  };
  document.addEventListener('visibilitychange', onVisibility);
  cleanups.push(() =>
    document.removeEventListener('visibilitychange', onVisibility),
  );

  MAW.onPause = (p) => {
    if (!p && reduce.matches) {
      scale = pickScale();
      resetAdapt();
      if (webgl) fit();
    }
    if (p) {
      hx = 0;
      hy = 0;
      restTarget();
    }
    last = 0;
    skip = 6;
    acc = [];
    fast = 0;
    kick();
  };
  MAW.onRestore = () => {
    if (webgl) {
      fit();
      kick();
    }
  };
  cleanups.push(() => {
    MAW.onPause = null;
    MAW.onRestore = null;
  });

  // Sleep while the hero is off screen; never in capture mode.
  if (!capture && typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      const was = inView;
      inView = entry.isIntersecting;
      if (inView && !was) {
        last = 0;
        skip = 6;
        acc = [];
        fast = 0;
        kick();
      } else if (!inView && was) {
        if (!active()) stopLoop();
        hx = 0;
        hy = 0;
        restTarget();
      }
    });
    io.observe(root);
    cleanups.push(() => io.disconnect());
  }

  // The tick also stops by itself once the shot has gone black (see kick).
  if (!capture) on(window, 'scroll', kick);
  cleanups.push(() => {
    Object.assign(MAW.shot, REST);
    MAW.rectDy = 0;
    for (const el of [name, meta]) el?.style.removeProperty('opacity');
  });

  /* ---------- start ---------- */
  scale = pickScale();
  if (webgl) fit();
  const fonts: Promise<unknown> = document.fonts?.load
    ? document.fonts.load('900 64px Archivo').catch(() => undefined)
    : Promise.resolve();

  const api: MawRuntime = {
    setPaused(p) {
      setPausedUI(p, true);
      MAW.setPaused(p);
    },
    setLang(next, animate) {
      lang = next;
      updatePills(animate);
    },
    canSwapAnimate: () => introDone && !reduce.matches && !capture,
    swapText(commit) {
      swap?.kill();
      swap = null;
      const token = ++swapToken;
      const slideIn = () => {
        void commit().then(() => {
          if (destroyed || token !== swapToken) return;
          measure();
          const tl = gsap.timeline({
            onComplete: () => {
              if (swap === tl) swap = null;
              gsap.set(swapTs, { clearProps: 'transform' });
            },
          });
          swapTs.forEach((el, i) => {
            tl.fromTo(
              el,
              { yPercent: 115 },
              {
                yPercent: 0,
                duration: 0.22,
                ease: 'power3.out',
                immediateRender: false,
              },
              i * 0.03,
            );
          });
          swap = tl;
        });
      };
      // an interrupted swap leaves the labels hidden: go straight to the swap
      const hidden = swapTs.some(
        (el) => Math.abs(Number(gsap.getProperty(el, 'yPercent')) || 0) >= 100,
      );
      if (hidden) {
        slideIn();
        return;
      }
      const out = gsap.timeline({ onComplete: slideIn });
      swapTs.forEach((el, i) => {
        out.to(
          el,
          { yPercent: -115, duration: 0.13, ease: 'power2.in' },
          i * 0.03,
        );
      });
      swap = out;
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      swapToken++;
      stopLoop();
      for (const fn of cleanups.splice(0)) fn();
      intro?.kill();
      intro = null;
      swap?.kill();
      swap = null;
      for (const t of tweens) t.kill();
      gsap.killTweensOf(allAnimated);
      gsap.killTweensOf(MAW.cam);
      root.removeAttribute('data-dragging');
      if (capture) {
        window.renderAt = undefined;
        window.__maw = undefined;
        window.sceneReady = undefined;
        gsap.ticker.add(gsap.updateRoot);
      }
    },
  };

  /* ---------- capture: deterministic stepping, nothing reads the clock ---------- */
  if (capture) {
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.remove(gsap.updateRoot);
    let T = 0;
    const t0 = gsap.ticker.time;
    gsap.updateRoot(t0);
    const tl = buildIntro();
    window.sceneReady = false;
    const ready = Promise.all([MAW.ready, fonts]).then(() => {
      if (webgl) {
        fit();
        MAW.snapFades();
      }
      tl.play(0);
      gsap.updateRoot(t0);
      frame(0, false);
      MAW.finish();
      window.sceneReady = webgl; // stays false on the poster fallback
    });
    // Absolute time: the same t (and __maw.script) always gives the same frame. The spring is replayed in fixed
    // steps, so going backwards restarts from zero. Do not mix with step() on one page load.
    const H = 1 / 120;
    let N = 0;
    window.renderAt = (t: number) => {
      const n = Math.round(t / H);
      const script = window.__maw?.script;
      if (n < N) {
        N = 0;
        held = false;
        root.removeAttribute('data-dragging');
        hx = 0;
        hy = 0;
        cam.az = 0;
        cam.el = 0;
        cam.vaz = 0;
        cam.vel = 0;
        cam.taz = 0;
        cam.tel = 0;
      }
      while (N < n) {
        N++;
        const p = script?.(N * H);
        if (p) {
          if (!held) grab(p[0], p[1]);
          pull(p[0], p[1]);
        } else if (held) release();
        spring(H);
      }
      T = t;
      simT = t;
      tl.pause();
      tl.totalTime(Math.min(t, tl.duration()), true);
      stepShot(0, true); // the frame matches the scroll position
      const d = drift(t);
      if (webgl) MAW.render(t, cam.az + d[0], cam.el + d[1], 0);
      MAW.finish();
    };
    window.__maw = {
      ready: ready.then(() => undefined),
      webgl,
      hdr: webgl && MAW.isHDR(), // false = RGBA8 buffers
      get time() {
        return T;
      },
      step(dt: number) {
        const d = +dt || 0;
        T += d;
        gsap.updateRoot(t0 + T);
        frame(d, !MAW.paused);
        MAW.finish();
        return T;
      },
    };
    updatePills(false);
    setPausedUI(false, false);
    return api;
  }

  updatePills(false);
  setPausedUI(false, false);

  if (reduce.matches) {
    // still frame, settled composition; the button can still start the motion
    showStatic();
    setPausedUI(true, true);
    MAW.paused = true;
    onPausedChange(true);
    scale = 1;
    if (webgl) fit();
    simT = 6;
    if (webgl) frame(0, false);
    if (webgl) {
      void MAW.ready.then(() => {
        if (destroyed) return;
        fit();
        MAW.snapFades();
        frame(0, false);
      });
    }
    void fonts.then(() => {
      if (!destroyed) measure();
    });
    return api;
  }

  // Reloaded further down the page: no intro to play off screen.
  if (webgl && (opts.skipIntro || window.scrollY > geo.hero * 0.5)) {
    showStatic();
    stepShot(0, true);
    kick();
    return api;
  }

  const tl = buildIntro();
  kick();
  void Promise.race([
    fonts,
    new Promise<void>((resolve) => {
      tweens.push(gsap.delayedCall(0.9, () => resolve()));
    }),
  ]).then(() => {
    if (destroyed) return;
    measure();
    tl.play(0);
  });
  return api;
}
