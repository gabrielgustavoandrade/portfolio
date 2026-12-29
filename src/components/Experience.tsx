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
 * stops at the height the ship flies (Ship.tsx), so the rail lights up behind it.
 */
export function Experience({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const listRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  useReveal(listRef, { skip: reducedMotion });
  useScrollProgress(railRef, { mode: { anchor: 0.6 }, skip: reducedMotion });

  return (
    <section
      id="experience"
      className="section tone-atmosphere experience"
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
        <p className="section__note experience__studied">
          {t.experience.studied}
        </p>
      </div>
    </section>
  );
}
