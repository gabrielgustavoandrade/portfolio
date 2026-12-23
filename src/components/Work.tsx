import { useRef } from 'react';
import { projects } from '../data/projects';
import { useStaggerReveal } from '../hooks/useStaggerReveal';
import { useI18n } from '../i18n/I18nProvider';
import { SectionHead } from './SectionHead';
import { WorkRow } from './WorkRow';
import './Work.css';

export function Work({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const listRef = useRef<HTMLDivElement>(null);
  useStaggerReveal(listRef, {
    selector: '.work-row',
    skip: reducedMotion,
    stagger: 100,
  });

  return (
    <section
      id="work"
      className="section tone-departure work"
      aria-labelledby="work-label"
    >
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
      <SectionHead
        id="work-label"
        kicker={t.work.kicker}
        title={t.work.label}
      />
      <div ref={listRef} className="section__body work__list">
        {projects.map((project) => (
          <WorkRow key={project.slug} project={project} />
        ))}
      </div>
    </section>
  );
}
