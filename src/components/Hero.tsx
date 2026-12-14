import {
  type CSSProperties,
  Fragment,
  lazy, Suspense,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useEarthDock } from '../hooks/useEarthDock';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useI18n } from '../i18n/I18nProvider';
import { EXIT_MAX_WIDTH, MOBILE_MAX_WIDTH } from '../utils/earthDock';
import { LanguageToggle } from './LanguageToggle';
import './Hero.css';

// Three.js stays out of the entry chunk: the poster paints first, the live
// scene loads after first paint and cross-fades in once its textures land.
const EarthCanvas = lazy(() =>
  import('./earth/EarthCanvas').then((module) => ({
    default: module.EarthCanvas,
  })),
);
const HeroDustCanvas = lazy(() =>
  import('./earth/HeroDustCanvas').then((module) => ({
    default: module.HeroDustCanvas,
  })),
);

/** Rendered from the live scene by scripts/render-earth-poster.mjs. */
export const EARTH_POSTER = {
  src: '/earth/poster-1600.webp',
  srcSet: '/earth/poster-800.webp 800w, /earth/poster-1600.webp 1600w',
  sizes: '(max-width: 720px) 184vw, 1030px',
} as const;

const NAME_WORDS = ['Gabriel', 'Andrade'] as const;

const SCENE_IDLE_TIMEOUT_MS = 1200;
/** Matches the `.earth__canvas` opacity transition in Hero.css. */
const CROSSFADE_MS = 600;

function useAfterFirstPaint() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idle = 0;
    let timer = 0;
    const frame = window.requestAnimationFrame(() => {
      if (typeof window.requestIdleCallback === 'function') {
        idle = window.requestIdleCallback(() => setReady(true), {
          timeout: SCENE_IDLE_TIMEOUT_MS,
        });
      } else {
        timer = window.setTimeout(() => setReady(true), 0);
      }
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (idle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, []);
  return ready;
}

export function Hero({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const earthRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const paceRef = useRef<'full' | 'idle'>('full');
  const [compact] = useState(
    () =>
      typeof window !== 'undefined' && window.innerWidth <= MOBILE_MAX_WIDTH,
  );
  const sceneAllowed = useAfterFirstPaint();
  const [earthLive, setEarthLive] = useState(false);
  const [posterGone, setPosterGone] = useState(false);

  const exit = useMediaQuery(`(max-width: ${EXIT_MAX_WIDTH}px)`);

  useEarthDock({ earthRef, heroRef, paceRef, reducedMotion, exit });

  // The canvas fades in over the poster; drop the poster once it's covered.
  useEffect(() => {
    if (!earthLive) return;
    const timer = window.setTimeout(
      () => setPosterGone(true),
      reducedMotion ? 0 : CROSSFADE_MS + 50,
    );
    return () => window.clearTimeout(timer);
  }, [earthLive, reducedMotion]);

  // Phones: the globe is plain hero content (absolute, clipped by the
  // hero, framed in CSS) and scrolls away with the page. Desktop keeps the
  // fixed, scroll-docked globe.
  const earthNode = (
    <div className="earth" ref={earthRef} aria-hidden="true">
      <div className="earth__intro">
        {!posterGone ? (
          <img
            className="earth__poster"
            src={EARTH_POSTER.src}
            srcSet={EARTH_POSTER.srcSet}
            sizes={EARTH_POSTER.sizes}
            alt=""
            decoding="async"
            fetchPriority="high"
            draggable={false}
          />
        ) : null}
        {sceneAllowed ? (
          <Suspense fallback={null}>
            <EarthCanvas
              paceRef={paceRef}
              spin={reducedMotion ? 0 : 1}
              onReady={() => setEarthLive(true)}
              className={earthLive ? 'is-live' : undefined}
            />
          </Suspense>
        ) : null}
      </div>
    </div>
  );

  return (
    <>
      <header
        ref={heroRef}
        className={`hero${reducedMotion ? ' hero--reduced' : ''}`}
      >
        <div className="hero__backdrop" aria-hidden="true" />
        {!reducedMotion && sceneAllowed && !exit ? (
          <Suspense fallback={null}>
            <HeroDustCanvas paceRef={paceRef} compact={compact} />
          </Suspense>
        ) : null}

        <div className="hero__orbits" aria-hidden="true">
          <svg
            className="hero__orbits-svg"
            viewBox="-1000 -1000 2000 2000"
            fill="none"
            focusable="false"
          >
            <g transform="rotate(-20)">
              <ellipse className="hero__orbit hero__orbit--a" rx="540" ry="190" pathLength="1" />
              <ellipse className="hero__orbit hero__orbit--b" rx="780" ry="290" pathLength="1" />
              <circle className="hero__moon" r="8" />
            </g>
            <g transform="rotate(8)">
              <ellipse className="hero__orbit hero__orbit--c" rx="900" ry="320" pathLength="1" />
              <circle className="hero__moon hero__moon--b" r="4" />
            </g>
          </svg>
        </div>

        {/* Phones: static linework around the framed globe (1 unit = 1px at 390). */}
        <div className="hero__orbits hero__orbits--phone" aria-hidden="true">
          <svg
            className="hero__orbits-svg"
            viewBox="-1000 -1000 2000 2000"
            fill="none"
            focusable="false"
          >
            <g transform="rotate(-40)">
              <ellipse className="hero__orbit hero__orbit--a" rx="560" ry="150" pathLength="1" />
              <circle className="hero__dot" cx="355" cy="-116" r="5" />
            </g>
            <g transform="rotate(-28)">
              <ellipse className="hero__orbit hero__orbit--b" rx="640" ry="120" pathLength="1" />
            </g>
          </svg>
        </div>

        <div className="hero__chrome">
          <nav className="hero__nav micro" aria-label={t.nav.label}>
            <a href="#work">{t.nav.work}</a>
            <a className="hero__nav-wide" href="#harness">
              {t.nav.harness}
            </a>
            <a className="hero__nav-wide" href="#projects">
              {t.nav.projects}
            </a>
            <a href="#experience">{t.nav.experience}</a>
            <a href="#contact">{t.nav.contact}</a>
          </nav>
          <LanguageToggle />
        </div>

        <div className="hero__copy">
          <h1 className="hero__name" aria-label="Gabriel Andrade">
            {NAME_WORDS.map((word, wordIndex) => (
              <Fragment key={word}>
                {wordIndex > 0 ? ' ' : null}
                <span className="hero__word" aria-hidden="true">
                  {Array.from(word, (letter, index) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: static letters
                      key={index}
                      className="hero__letter"
                      style={
                        {
                          '--i': wordIndex * 7 + index,
                        } as CSSProperties
                      }
                    >
                      {letter}
                    </span>
                  ))}
                </span>
              </Fragment>
            ))}
          </h1>
          {/* One segment per line; the pipes stay in the text for copy/paste. */}
          <p className="hero__headline hero__rise">
            {t.hero.headline.map((segment, index) => (
              <Fragment key={segment}>
                {index > 0 ? <span className="hero__sep"> | </span> : null}
                <span className="hero__segment">{segment}</span>
              </Fragment>
            ))}
          </p>
        </div>

        {exit ? earthNode : null}

        <a className="hero__cue micro" href="#work">
          <span className="hero__cue-line" aria-hidden="true" />
          <span>{t.nav.cue}</span>
        </a>
      </header>

      {exit ? null : earthNode}
    </>
  );
}
