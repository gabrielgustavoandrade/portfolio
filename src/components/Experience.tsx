import { type CSSProperties, Fragment, useRef } from 'react';
import { experience } from '../data/experience';
import { useInView } from '../hooks/useInView';
import { useI18n } from '../i18n/I18nProvider';
import { splitMetrics } from '../utils/metrics';
import { SectionHead } from './SectionHead';
import './Experience.css';

export function Experience({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const listRef = useRef<HTMLDivElement>(null);
  const inView = useInView(listRef, { skip: reducedMotion });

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
        <div
          ref={listRef}
          className={`experience__list${inView ? ' is-in' : ''}`}
        >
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
              >
                <span className="experience__node" aria-hidden="true" />
                <div className="experience__head">
                  <h3 className="experience__company">{item.company}</h3>
                  {current ? (
                    <p className="experience__current">
                      {t.experience.current}
                    </p>
                  ) : null}
                  {item.clients ? (
                    <p className="experience__clients">{item.clients}</p>
                  ) : null}
                  <p className="experience__engagement micro">
                    {item.engagement}
                    <span aria-hidden="true"> · </span>
                    {item.period}
                  </p>
                  {headline ? (
                    <p className="experience__headline" aria-hidden="true">
                      {headline}
                    </p>
                  ) : null}
                </div>
                <ul className="experience__points">
                  {item.points.map((point) => (
                    <li key={point}>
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
        <svg
          className="experience__curve"
          viewBox="0 0 1000 160"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient id="experience-curve" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#4a9bff" />
              <stop offset="1" stopColor="#9fc0ff" />
            </linearGradient>
          </defs>
          <path
            d="M0 0 C0 110 120 156 1000 156"
            fill="none"
            stroke="url(#experience-curve)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
    </section>
  );
}
