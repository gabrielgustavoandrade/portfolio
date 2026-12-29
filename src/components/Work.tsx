import { useRef } from 'react';
import { projects } from '../data/projects';
import { useReveal } from '../hooks/useReveal';
import { useI18n } from '../i18n/I18nProvider';
import { SectionHead } from './SectionHead';
import { WorkRow } from './WorkRow';
import './Work.css';

export function Work({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);
  useReveal(sectionRef, { skip: reducedMotion });

  return (
    <section
      ref={sectionRef}
      id="work"
      className="section tone-approach work"
      aria-labelledby="work-label"
    >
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
    </section>
  );
}
