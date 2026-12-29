import { type CSSProperties, useRef } from 'react';
import { useReveal } from '../hooks/useReveal';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useI18n } from '../i18n/I18nProvider';
import {
  type Chart,
  EDGES,
  NARROW,
  STAR_IDS,
  type StarId,
  WIDE,
} from './offworkChart';
import './Offwork.css';

function Lines({ chart, name }: { chart: Chart; name: string }) {
  return (
    <svg
      className={`offwork__lines offwork__lines--${name}`}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {EDGES.map(([a, b]) => (
        <line
          key={`${a}-${b}`}
          x1={chart[a].x}
          y1={chart[a].y}
          x2={chart[b].x}
          y2={chart[b].y}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

const place = (id: StarId) =>
  ({
    '--nx': `${NARROW[id].x}%`,
    '--ny': `${NARROW[id].y}%`,
    '--wx': `${WIDE[id].x}%`,
    '--wy': `${WIDE[id].y}%`,
  }) as CSSProperties;

/**
 * What I do off work, as a constellation over the galaxy: the lines draw
 * themselves down the chart as it scrolls in (`--p`), each star lights with
 * its label. Without motion the whole chart is simply there.
 */
export function Offwork({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const rootRef = useRef<HTMLElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  useReveal(rootRef, { skip: reducedMotion });
  useScrollProgress(chartRef, { mode: 'transit', skip: reducedMotion });

  return (
    <section ref={rootRef} className="offwork" aria-labelledby="offwork-label">
      <h2 id="offwork-label" className="offwork__title">
        <span className="r-m" data-r="mask">
          <span className="r-t">{t.offwork.label}</span>
        </span>
      </h2>
      <div ref={chartRef} className="offwork__chart">
        <Lines chart={NARROW} name="narrow" />
        <Lines chart={WIDE} name="wide" />
        <ul className="offwork__stars">
          {STAR_IDS.map((id) => {
            const star = t.offwork.stars[id];
            return (
              <li
                key={id}
                className="offwork__star"
                data-star={id}
                style={place(id)}
              >
                <span
                  className="offwork__dot"
                  data-r="pop"
                  aria-hidden="true"
                />
                <span className="offwork__label" data-r="rise">
                  <span className="offwork__name">{star.name}</span>
                  {star.text ? (
                    <span className="offwork__text">{star.text}</span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="offwork__credit">{t.harness.imageCredit}</p>
    </section>
  );
}
