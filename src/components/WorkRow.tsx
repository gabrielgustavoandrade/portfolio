import type { Project } from '../data/projects';
import { useI18n } from '../i18n/I18nProvider';

/** One project as a bold editorial row: no image, type and outcomes only. */
export function WorkRow({ project }: { project: Project }) {
  const { t } = useI18n();
  const copy = t.work.projects[project.slug];
  if (!copy) return null;
  const titleId = `work-${project.slug}`;
  const hasLinks = Boolean(project.links?.length || project.demo);

  return (
    <article className="work-row" aria-labelledby={titleId}>
      <span className="work-row__index" aria-hidden="true">
        {project.index}
      </span>

      <div className="work-row__main">
        <p className="work-row__tag">{copy.tag}</p>
        <h3
          id={titleId}
          className={`work-row__title${project.nowrapTitle ? ' work-row__title--nowrap' : ''}`}
        >
          {project.name}
        </h3>
        <p className="work-row__descriptor">{copy.descriptor}</p>
        {copy.summary ? (
          <p className="work-row__summary">{copy.summary}</p>
        ) : null}
      </div>

      <p className="work-row__figure">
        <span className="work-row__value">{copy.figure.value}</span>
        <span className="work-row__label">{copy.figure.label}</span>
      </p>

      {copy.highlights?.length || hasLinks ? (
        <div className="work-row__aside">
          {copy.highlights?.length ? (
            <ul className="work-row__highlights" aria-label={t.work.highlights}>
              {copy.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          {hasLinks ? (
            <div className="work-row__links">
              {project.links?.map((link) => (
                <a
                  key={link.url}
                  className="text-link"
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {link.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
              {project.demo ? (
                <a className="text-link" href={project.demo}>
                  {t.work.tryLive}
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
