import type { Project } from '../data/projects';
import { useI18n } from '../i18n/I18nProvider';

/** One project as a bold editorial row: no image, type and outcomes only. */
export function WorkRow({ project }: { project: Project }) {
  const { t } = useI18n();
  const copy = t.work.projects[project.slug];
  if (!copy) return null;
  const titleId = `work-${project.slug}`;
  const hasLinks = Boolean(project.links?.length);
  const isCurrent = project.slug === 'interactive-ai';
  const { figure, since } = copy;

  return (
    <article
      className={`work-row${isCurrent ? ' work-row--current' : ''}`}
      aria-labelledby={titleId}
      data-r-group=""
    >
      <span className="work-row__index" aria-hidden="true">
        <span className="r-m" data-r="mask">
          <span className="r-t">{project.index}</span>
        </span>
      </span>

      <div className="work-row__main">
        <p className="work-row__tag">
          <span className="r-m" data-r="mask">
            <span className="r-t">{copy.tag}</span>
          </span>
        </p>
        <h3
          id={titleId}
          className={`work-row__title${project.nowrapTitle ? ' work-row__title--nowrap' : ''}`}
        >
          <span className="r-m" data-r="mask">
            <span className="r-t">{project.name}</span>
          </span>
        </h3>
        <p className="work-row__descriptor" data-r="rise">
          {copy.descriptor}
        </p>
        {copy.summary ? (
          <p className="work-row__summary" data-r="rise">
            {copy.summary}
          </p>
        ) : null}
      </div>

      {figure ? (
        <p className="work-row__figure">
          <span className="work-row__value r-m" data-r="count">
            <span className="r-t">{figure.value}</span>
          </span>
          <span className="work-row__label" data-r="rise">
            {figure.label}
          </span>
        </p>
      ) : since ? (
        // A start date is metadata, not an outcome: a quiet line, no numeral.
        <p className="work-row__since" data-r="rise">
          {isCurrent ? (
            <span className="work-row__beacon amb" aria-hidden="true" />
          ) : null}
          {since}
        </p>
      ) : null}

      {copy.highlights?.length || hasLinks ? (
        <div className="work-row__aside">
          {copy.highlights?.length ? (
            <ul
              className="work-row__highlights"
              aria-label={t.work.highlights}
              data-r-group=""
              data-r-stagger="60"
            >
              {copy.highlights.map((item) => (
                <li key={item} data-r="wipe">
                  {item}
                </li>
              ))}
            </ul>
          ) : null}
          {hasLinks ? (
            <div className="work-row__links" data-r-group="">
              {project.links?.map((link) => (
                <a
                  key={link.url}
                  className="text-link"
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  data-r="rise"
                >
                  {link.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
