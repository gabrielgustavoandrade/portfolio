import { type CSSProperties, Fragment, useRef } from 'react';
import { experience } from '../data/experience';
import { useReveal } from '../hooks/useReveal';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useI18n } from '../i18n/I18nProvider';
import { splitMetrics } from '../utils/metrics';
import { SectionHead } from './SectionHead';
import './Experience.css';

export function Experience({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const listRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const curveRef = useRef<HTMLDivElement>(null);
  const limbRef = useRef<HTMLDivElement>(null);
  useReveal(listRef, { skip: reducedMotion });
  useScrollProgress(railRef, { mode: { anchor: 0.6 }, skip: reducedMotion });
  useScrollProgress(curveRef, { mode: { anchor: 0.6 }, skip: reducedMotion });
  useScrollProgress(limbRef, { mode: { anchor: 1 }, skip: reducedMotion });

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
      />
      <div className="experience__limb" ref={limbRef} aria-hidden="true">
        <span className="experience__limb-glow amb" />
        <span className="experience__limb-disc" />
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
          <svg
            className="experience__curve-svg"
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
              pathLength="1"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
