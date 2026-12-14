import type { CSSProperties } from 'react';
import type { Project } from '../data/projects';
import { useI18n } from '../i18n/I18nProvider';

export function ProjectCard({ project }: { project: Project }) {
  const { t } = useI18n();
  const copy = t.work.projects[project.slug];
  const { image } = project;
  const imageStyle = {
    '--pos': image.position ?? '50% 50%',
    '--pos-mobile': image.mobilePosition ?? image.position ?? '50% 50%',
  } as CSSProperties;

  return (
    <article
      className={`work-card card${project.lead ? ' work-card--lead' : ''} work-card--${project.slug}`}
      aria-labelledby={`work-${project.slug}`}
    >
      <div className="work-card__frame">
        <span
          className="work-card__tick work-card__tick--tl"
          aria-hidden="true"
        />
        <span
          className="work-card__tick work-card__tick--tr"
          aria-hidden="true"
        />
        <span
          className="work-card__tick work-card__tick--bl"
          aria-hidden="true"
        />
        <span
          className="work-card__tick work-card__tick--br"
          aria-hidden="true"
        />
        <div
          className={`work-card__shot work-card__shot--${image.fit}`}
          style={imageStyle}
        >
          <picture>
            <source srcSet={`${image.src}.webp`} type="image/webp" />
            <img
              src={`${image.src}.png`}
              alt={copy.imageAlt}
              width={image.width}
              height={image.height}
              loading="lazy"
              decoding="async"
            />
          </picture>
        </div>
      </div>

      <div className="work-card__body">
        <div className="work-card__head">
          <span className="work-card__tag micro">{copy.tag}</span>
          <h3
            className={`work-card__title${project.nowrapTitle ? ' work-card__title--nowrap' : ''}`}
            id={`work-${project.slug}`}
          >
            {project.name}
          </h3>
        </div>
        <p className="work-card__descriptor">{copy.descriptor}</p>
        {copy.summary ? (
          <p className="work-card__summary">{copy.summary}</p>
        ) : null}

        <div className="work-card__foot">
          {copy.highlights ? (
            <ul className="work-card__pills" aria-label={t.work.highlights}>
              {copy.highlights.map((item) => (
                <li key={item} className="tag">
                  {item}
                </li>
              ))}
            </ul>
          ) : null}

          {project.links ? (
            <div className="work-card__links">
              {project.links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {link.label}
                </a>
              ))}
            </div>
          ) : null}

          {project.metrics ? (
            <dl className="work-card__metrics">
              {project.metrics.map((metric) => (
                <div key={metric.label}>
                  <dt>{metric.label}</dt>
                  <dd>{metric.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>
    </article>
  );
}
