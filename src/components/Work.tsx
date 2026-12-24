import { useRef } from 'react';
import { projects, sideProjects } from '../data/projects';
import { useReveal } from '../hooks/useReveal';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useI18n } from '../i18n/I18nProvider';
import { SectionHead } from './SectionHead';
import { WorkRow } from './WorkRow';
import './Work.css';

export function Work({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  useReveal(sectionRef, { skip: reducedMotion });
  useScrollProgress(artRef, { mode: 'transit', skip: reducedMotion });

  return (
    <section
      ref={sectionRef}
      id="work"
      className="section tone-departure work"
      aria-labelledby="work-label"
    >
      <div ref={artRef} className="work__art" aria-hidden="true">
        <div className="work__drift">
          <div className="work__halo amb" />
          <div className="work__flicker amb">
            <img
              className="work__lookback"
              src="/deep/lookback-hole.webp"
              width={480}
              height={480}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </div>
      <SectionHead
        id="work-label"
        kicker={t.work.kicker}
        title={t.work.label}
      />
      <div className="section__body work__list">
        {projects.map((project) => (
          <WorkRow key={project.slug} project={project} />
        ))}
      </div>
      <aside
        className="work-side"
        aria-labelledby="work-side-label"
        data-r-group=""
        data-r-stagger="60"
      >
        <p id="work-side-label" className="work-side__kicker" data-r="rise">
          {t.work.side.kicker}
        </p>
        <ul className="work-side__list">
          {sideProjects.map((item) => {
            const copy = t.work.side.items[item.slug];
            if (!copy) return null;
            return (
              <li key={item.slug} className="work-side__item" data-r="rise">
                <span className="work-side__name">{item.name}</span>
                <span className="work-side__summary">{copy.summary}</span>
                {item.links?.length ? (
                  <span className="work-side__links">
                    {item.links.map((link) => (
                      <a
                        key={link.url}
                        className="work-side__link"
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {link.label} <span aria-hidden="true">↗</span>
                      </a>
                    ))}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </aside>
    </section>
  );
}
