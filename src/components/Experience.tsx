import {
  type CSSProperties,
  Fragment,
  useCallback,
  useRef,
  useState,
} from 'react';
import { experience } from '../data/experience';
import { useImpactBurst } from '../hooks/useImpactBurst';
import { useIsomorphicLayoutEffect } from '../hooks/useIsomorphicLayoutEffect';
import { useReveal } from '../hooks/useReveal';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useI18n } from '../i18n/I18nProvider';
import { splitMetrics } from '../utils/metrics';
import {
  approachEase,
  curvePath,
  impactReached,
  type Rim,
  rimAtY,
} from './experience/impact';
import { ThreeBodyTrigger } from './easter/ThreeBodyTrigger';
import { SectionHead } from './SectionHead';
import './Experience.css';

/** Where the bright atmosphere band sits inside the disc (0..1 of radius). */
const RIM_AT = 0.962;
/** The trajectory ends this far down its own box. */
const END_AT = 0.8;

interface Geometry {
  w: number;
  h: number;
  ex: number;
  ey: number;
  /** Impact point, planet box coordinates. */
  ix: number;
  iy: number;
  cx: number;
  cy: number;
  rd: number;
  rim: Rim;
}

const FALLBACK_RIM: Rim = { x: 0, y: 0, nx: -0.8, ny: -0.6, tx: 0.6, ty: -0.8 };

export function Experience({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const listRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const curveRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLSpanElement>(null);
  const limbRef = useRef<HTMLDivElement>(null);
  const planetRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLSpanElement>(null);
  const fxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const glowRef = useRef<SVGPathElement>(null);
  const headRef = useRef<SVGGElement>(null);
  const drawRef = useRef(reducedMotion ? 1 : 0);
  const reachedRef = useRef(false);
  const [geom, setGeom] = useState<Geometry | null>(null);

  const { setReached, setRim } = useImpactBurst({
    host: limbRef,
    fx: fxRef,
    canvas: canvasRef,
    reducedMotion,
  });

  // Paint the line to `d` (0..1 of its length) and park the comet head.
  const paint = useCallback(
    (d: number) => {
      const line = lineRef.current;
      const glow = glowRef.current;
      if (!line || !glow || typeof line.getTotalLength !== 'function') return;
      const total = line.getTotalLength();
      if (!(total > 0)) return;
      for (const path of [line, glow]) {
        path.style.strokeDasharray = `${total}`;
        path.style.strokeDashoffset = `${total * (1 - d)}`;
      }
      const head = headRef.current;
      if (head) {
        const pt = line.getPointAtLength(total * d);
        head.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
        head.style.opacity =
          d > 0.01 && d < 0.985 && !reducedMotion ? '1' : '0';
      }
    },
    [reducedMotion],
  );

  // The end of the line is measured from the planet itself, so it lands on the
  // limb at every width (the SVG is pixel-sized, the disc is CSS-sized).
  const measure = useCallback(() => {
    const limb = limbRef.current;
    const curve = curveRef.current;
    const disc = discRef.current;
    if (!limb || !curve || !disc) return;
    const lb = limb.getBoundingClientRect();
    const cb = curve.getBoundingClientRect();
    const w = Math.max(1, Math.round(cb.width));
    const h = Math.max(1, Math.round(cb.height));
    const offX = cb.left - lb.left;
    const offY = cb.top - lb.top;
    const rd = disc.offsetWidth / 2;
    const cx = disc.offsetLeft + rd;
    const cy = disc.offsetTop + rd;
    let rim = FALLBACK_RIM;
    let ex = w * 0.7;
    let ey = h * END_AT;
    let ix = offX + ex;
    let iy = offY + ey;
    if (rd > 0) {
      const found = rimAtY(cx, cy, rd * RIM_AT, offY + h * END_AT);
      rim = found;
      ex = found.x - offX;
      ey = found.y - offY;
      ix = found.x;
      iy = found.y;
    }
    setGeom((prev) =>
      prev &&
      prev.w === w &&
      prev.h === h &&
      Math.abs(prev.ex - ex) < 0.5 &&
      Math.abs(prev.ey - ey) < 0.5 &&
      prev.cx === cx &&
      prev.cy === cy &&
      prev.rd === rd
        ? prev
        : { w, h, ex, ey, ix, iy, cx, cy, rd, rim },
    );
  }, []);

  useIsomorphicLayoutEffect(() => {
    measure();
    const el = limbRef.current;
    if (typeof ResizeObserver === 'undefined' || !el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (curveRef.current) ro.observe(curveRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  useIsomorphicLayoutEffect(() => {
    if (!geom) return;
    setRim(geom.rim);
    paint(drawRef.current);
  }, [geom, paint, setRim]);

  const onProgress = useCallback(
    (p: number) => {
      const d = approachEase(p);
      drawRef.current = d;
      paint(d);
      planetRef.current?.style.setProperty('--p', d.toFixed(3));
      const reached = impactReached(d, reachedRef.current);
      if (reached !== reachedRef.current) {
        reachedRef.current = reached;
        setReached(reached);
      }
    },
    [paint, setReached],
  );

  useReveal(listRef, { skip: reducedMotion });
  useScrollProgress(railRef, { mode: { anchor: 0.6 }, skip: reducedMotion });
  useScrollProgress(trackRef, {
    mode: { anchor: 0.6 },
    skip: reducedMotion,
    onProgress,
  });

  const w = geom?.w ?? 1000;
  const h = geom?.h ?? 160;
  const planetVars = geom
    ? ({
        '--ix': `${geom.ix}px`,
        '--iy': `${geom.iy}px`,
        '--cx': `${geom.cx}px`,
        '--cy': `${geom.cy}px`,
        '--rd': `${geom.rd}px`,
        '--nx': geom.rim.nx.toFixed(3),
        '--ny': geom.rim.ny.toFixed(3),
      } as CSSProperties)
    : undefined;

  return (
    <section
      id="experience"
      className="section tone-approach experience"
      aria-labelledby="experience-label"
    >
      <SectionHead
        id="experience-label"
        log={t.experience.log}
        kicker={t.experience.kicker}
        title={t.experience.label}
        aside={<ThreeBodyTrigger />}
      />
      <div
        className="experience__limb"
        ref={limbRef}
        aria-hidden="true"
        data-impact="idle"
        data-motion={reducedMotion ? 'reduced' : 'full'}
      >
        <div className="experience__planet" ref={planetRef} style={planetVars}>
          <span className="experience__limb-glow amb" />
          <span className="experience__limb-disc" ref={discRef} />
          <span className="experience__heat" />
          <span className="experience__ripple" />
          <span className="experience__ripple experience__ripple--late" />
          <div className="experience__impact" ref={fxRef}>
            <span className="experience__impact-halo" />
            <span className="experience__impact-ring" />
            <span className="experience__impact-ring experience__impact-ring--late" />
            <canvas className="experience__impact-canvas" ref={canvasRef} />
            <span className="experience__impact-flash" />
          </div>
        </div>
      </div>
      <div className="section__body experience__trail">
        <div ref={listRef} className="experience__list">
          <div className="experience__rail" ref={railRef} aria-hidden="true">
            <span className="experience__rail-track" />
            <span className="experience__rail-lit" />
            <span className="experience__rail-pulse">
              <span className="experience__rail-pulse-band amb" />
            </span>
            <span className="experience__rail-dot">
              <span className="experience__rail-craft" />
            </span>
          </div>
          {experience.map((entry, order) => {
            const item = { ...entry, ...t.experience.items[entry.company] };
            // Skip the big headline when it is already a whole point below.
            const headline = item.points.includes(item.metrics[0])
              ? undefined
              : item.metrics[0];
            const current = order === 0;
            return (
              <article
                key={item.company}
                className={`experience__item${current ? ' is-current' : ''}`}
                style={{ '--i': order } as CSSProperties}
                data-r-group=""
                data-r-stagger="60"
              >
                <span
                  className="experience__node"
                  aria-hidden="true"
                  data-r="pop"
                >
                  {current ? (
                    <span className="experience__node-ring amb" />
                  ) : null}
                </span>
                <div className="experience__head">
                  <h3 className="experience__company r-m" data-r="mask">
                    <span className="r-t">{item.company}</span>
                  </h3>
                  {current ? (
                    <p className="experience__current" data-r="rise">
                      {t.experience.current}
                    </p>
                  ) : null}
                  {item.clients ? (
                    <p className="experience__clients" data-r="rise">
                      {item.clients}
                    </p>
                  ) : null}
                  <p className="experience__engagement micro" data-r="rise">
                    {item.engagement}
                    <span aria-hidden="true"> · </span>
                    {item.period}
                  </p>
                  {headline ? (
                    <p
                      className="experience__headline r-m"
                      aria-hidden="true"
                      data-r="mask"
                    >
                      <span className="r-t">{headline}</span>
                    </p>
                  ) : null}
                </div>
                <ul className="experience__points">
                  {item.points.map((point) => (
                    <li key={point} data-r="wipe">
                      {splitMetrics(point, item.metrics).map((part, index) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: static split of a string
                        <Fragment key={`${index}-${part.text}`}>
                          {part.metric ? (
                            <strong className="metric">{part.text}</strong>
                          ) : (
                            part.text
                          )}
                        </Fragment>
                      ))}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
        <div className="experience__curve" ref={curveRef} aria-hidden="true">
          <span className="experience__curve-track" ref={trackRef} />
          <svg
            className="experience__curve-svg"
            viewBox={`0 0 ${w} ${h}`}
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <linearGradient id="experience-curve" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#4a9bff" />
                <stop offset="0.6" stopColor="#9fc0ff" />
                <stop offset="0.9" stopColor="#ffe3b0" />
                <stop offset="1" stopColor="#ffb04a" />
              </linearGradient>
              <radialGradient id="experience-head">
                <stop offset="0" stopColor="#fff7e6" stopOpacity="0.95" />
                <stop offset="0.35" stopColor="#ffb04a" stopOpacity="0.6" />
                <stop offset="1" stopColor="#ff7a1a" stopOpacity="0" />
              </radialGradient>
            </defs>
            <path
              ref={glowRef}
              className="experience__curve-glow"
              d={curvePath(geom?.ex ?? w * 0.7, geom?.ey ?? h * END_AT)}
              fill="none"
              stroke="url(#experience-curve)"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              ref={lineRef}
              className="experience__curve-line"
              d={curvePath(geom?.ex ?? w * 0.7, geom?.ey ?? h * END_AT)}
              fill="none"
              stroke="url(#experience-curve)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <g ref={headRef} className="experience__curve-head">
              <circle r="12" fill="url(#experience-head)" />
              <circle r="2.6" fill="#fff7e6" />
            </g>
          </svg>
        </div>
      </div>
    </section>
  );
}
