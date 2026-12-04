import { useRef } from 'react';
import { projects } from '../data/projects';
import { useStaggerReveal } from '../hooks/useStaggerReveal';
import { useI18n } from '../i18n/I18nProvider';
import { ProjectCard } from './ProjectCard';
import { SectionHead } from './SectionHead';
import './Work.css';

export function Work({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const gridRef = useRef<HTMLDivElement>(null);
  useStaggerReveal(gridRef, {
    selector: '.work-card',
    skip: reducedMotion,
    stagger: 60,
  });

  return (
    <section
      id="work"
      className="section section--frame work"
      aria-labelledby="work-label"
    >
      <SectionHead id="work-label" label={t.work.label} skip={reducedMotion} />
      <div ref={gridRef} className="section__body work__grid">
        {projects.map((project) => (
          <ProjectCard key={project.slug} project={project} />
        ))}
      </div>
    </section>
  );
}
