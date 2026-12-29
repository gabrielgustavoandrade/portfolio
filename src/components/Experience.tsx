import { type CSSProperties, Fragment, useRef } from 'react';
import { experience } from '../data/experience';
import { useReveal } from '../hooks/useReveal';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useI18n } from '../i18n/I18nProvider';
import { splitMetrics } from '../utils/metrics';
import { SectionHead } from './SectionHead';
import './Experience.css';

/** `text` with its metric substrings in bold. */
function withMetrics(text: string, metrics: string[]) {
  return splitMetrics(text, metrics).map((part, index) => (
    <Fragment key={`${index}-${part.text}`}>
      {part.metric ? (
        <strong className="metric">{part.text}</strong>
      ) : (
        part.text
      )}
    </Fragment>
  ));
}

/**
 * Approach: a lean career timeline on the way home. Each role is company,
 * dates, one scope line and one takeaway that is told nowhere else on the page
 * (the big numbers already own the stage in Work). The rail runs down the
 * stops, then steps out into the page margin, where RouteLine carries it past
 * About and Contact to the landing in the footer.
 */
export function Experience({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const listRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const exitRef = useRef<HTMLDivElement>(null);
  useReveal(listRef, { skip: reducedMotion });
  useScrollProgress(railRef, { mode: { anchor: 0.6 }, skip: reducedMotion });
  useScrollProgress(exitRef, { mode: { anchor: 0.6 }, skip: reducedMotion });

  return (
    <section
      id="experience"
      className="section tone-approach experience"
      aria-labelledby="experience-label"
    >
      <SectionHead
        id="experience-label"
        kicker={t.experience.kicker}
        title={t.experience.label}
      />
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
            const copy = t.experience.items[entry.company];
            if (!copy) return null;
            const scope = copy.scope ?? entry.clients;
            const current = order === 0;
            return (
              <article
                key={entry.company}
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
                    <span className="r-t">{entry.company}</span>
                  </h3>
                  <p className="experience__when" data-r="rise">
                    <span className="experience__period micro">
                      {copy.period}
                    </span>
                    {current ? (
                      <span className="experience__current">
                        {t.experience.current}
                      </span>
                    ) : null}
                  </p>
                </div>
                <div className="experience__body">
                  {scope ? (
                    <p className="experience__scope" data-r="rise">
                      {withMetrics(scope, copy.metrics)}
                    </p>
                  ) : null}
                  <p className="experience__takeaway" data-r="rise">
                    {withMetrics(copy.takeaway, copy.metrics)}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
        {/* The step into the margin. x is a smoothstep of y, so the CSS that
            moves the head follows the drawn curve exactly. */}
        <div className="experience__exit" ref={exitRef} aria-hidden="true">
          <svg
            className="experience__exit-svg"
            viewBox="0 0 1 1"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M1 0C1 0.3333 0 0.6667 0 1"
              fill="none"
              stroke="#4a9bff"
              strokeOpacity="0.85"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <span className="experience__exit-head" />
        </div>
      </div>
    </section>
  );
}
