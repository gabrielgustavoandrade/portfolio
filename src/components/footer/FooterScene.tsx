import {
  type CSSProperties,
  lazy,
  type Ref,
  Suspense,
  useState,
} from 'react';
import {
  BLACK_HOLE_POSTERS,
  BLACK_HOLE_TALL_QUERY,
} from '../blackhole/posters';
import {
  BODY_PATH,
  CONTOURS,
  CRATER_PATHS,
  DOME,
  HORIZON_PATH,
  VB_H,
  VB_W,
} from './planet';

const BlackHoleCanvas = lazy(() =>
  import('../blackhole/BlackHoleCanvas').then((m) => ({
    default: m.BlackHoleCanvas,
  })),
);

interface FooterSceneProps {
  caption: string;
  sceneRef: Ref<HTMLDivElement>;
  live: boolean;
}

const idx = (i: number) => ({ '--i': i }) as CSSProperties;
const grp = (d: number) => ({ '--d': `${d}ms` }) as CSSProperties;

/**
 * The signature scene: black-hole poster rising over a planet horizon drawn
 * as ink linework (crisp strokes + soft radial washes). Pure SVG/CSS, no
 * runtime dependencies. Draw-in is driven by `.is-armed` / `.is-in` classes
 * on the footer root (see Footer.css).
 */
export function FooterScene({ caption, sceneRef, live }: FooterSceneProps) {
  const { wide, tall } = BLACK_HOLE_POSTERS;
  const [ready, setReady] = useState(false);
  return (
    <div className="footer-scene" ref={sceneRef}>
      <picture className="footer-scene__art">
        <source
          media={BLACK_HOLE_TALL_QUERY}
          srcSet={tall.srcSet}
          sizes={tall.sizes}
          width={tall.width}
          height={tall.height}
        />
        <img
          src={wide.src}
          srcSet={wide.srcSet}
          sizes={wide.sizes}
          width={wide.width}
          height={wide.height}
          alt=""
          loading="lazy"
          decoding="async"
        />
      </picture>

      {/* Live desktop canvas, cross-fades in over the poster. */}
      <div
        className={`footer-scene__live${ready ? ' is-ready' : ''}`}
        aria-hidden="true"
      >
        {live ? (
          <Suspense fallback={null}>
            <BlackHoleCanvas
              className="footer-scene__canvas"
              onReady={() => setReady(true)}
            />
          </Suspense>
        ) : null}
      </div>

      <div className="footer-scene__wash" aria-hidden="true" />

      <svg
        className="footer-scene__planet"
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="fs-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#05060c" />
            <stop offset="1" stopColor="#000" />
          </linearGradient>
          <linearGradient id="fs-rim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#9fc0ff" stopOpacity="0" />
            <stop offset="0.22" stopColor="#9fc0ff" stopOpacity="0.55" />
            <stop offset="0.5" stopColor="#ffb04a" stopOpacity="1" />
            <stop offset="0.78" stopColor="#9fc0ff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#9fc0ff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path d={BODY_PATH} fill="url(#fs-body)" />

        {/* Rim light: a wide soft pass under a hairline pass */}
        <g className="fs-glow fs-g" style={grp(200)}>
          <path
            d={HORIZON_PATH}
            fill="none"
            stroke="url(#fs-rim)"
            strokeWidth="14"
            strokeOpacity="0.14"
          />
          <path
            d={HORIZON_PATH}
            fill="none"
            stroke="url(#fs-rim)"
            strokeWidth="5"
            strokeOpacity="0.28"
          />
        </g>
        <g className="fs-draw fs-g" style={grp(0)}>
          <path
            d={HORIZON_PATH}
            pathLength={1}
            fill="none"
            stroke="url(#fs-rim)"
            strokeWidth="1.6"
          />
        </g>

        <g className="fs-draw fs-ink fs-g" style={grp(250)}>
          {CONTOURS.map((c, i) => (
            <path
              key={c.d}
              d={c.d}
              pathLength={1}
              style={{ ...idx(i % 12), strokeOpacity: c.opacity }}
            />
          ))}
        </g>

        <g className="fs-draw fs-ink fs-g" style={grp(700)}>
          {CRATER_PATHS.map((d, i) => (
            <path
              key={d}
              d={d}
              pathLength={1}
              style={{ ...idx(i), strokeOpacity: i % 2 ? 0.5 : 0.34 }}
            />
          ))}
        </g>

        <g className="fs-dome fs-g" style={grp(1000)}>
          <path d={DOME.body} fill="#000" stroke="#eceef6" strokeOpacity="0.7" />
          <path d={DOME.slit} fill="none" stroke="#eceef6" strokeOpacity="0.5" />
          <path d={DOME.mast} fill="none" stroke="#eceef6" strokeOpacity="0.5" />
          <path d={DOME.base} fill="none" stroke="#eceef6" strokeOpacity="0.4" />
          <circle cx={DOME.window.x} cy={DOME.window.y} r="1.6" fill="#ffb04a" />
        </g>
      </svg>

      <p className="footer-scene__caption micro">{caption}</p>
    </div>
  );
}
