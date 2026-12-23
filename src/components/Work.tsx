import { useRef } from 'react';
import { projects } from '../data/projects';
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
        log={t.work.log}
        kicker={t.work.kicker}
        title={t.work.label}
      />
      <div className="section__body work__list">
        {projects.map((project) => (
          <WorkRow key={project.slug} project={project} />
        ))}
      </div>
    </section>
  );
}
