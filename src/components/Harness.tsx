import { useRef } from 'react';
import { HARNESS, HARNESS_SESSION } from '../data/harness';
import { SMART_DATE_INPUT_LINKS } from '../data/projects';
import { useReveal } from '../hooks/useReveal';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useSeekParam } from '../hooks/useSeekParam';
import { useI18n } from '../i18n/I18nProvider';
import { starTile } from '../utils/stars';
import { BananaStar } from './easter/BananaStar';
import { SectionHead } from './SectionHead';
import { TerminalReplay } from './TerminalReplay';
import './Harness.css';

/** Without JS nothing types: show the last command and its result. */
const NOSCRIPT_CSS =
  '<style>.terminal__sizer{visibility:visible!important}.terminal__live,.terminal__replay{display:none!important}</style>';

const SMART_DATE_LINKS = [
  { label: 'npm', url: SMART_DATE_INPUT_LINKS.npm },
  { label: 'GitHub', url: SMART_DATE_INPUT_LINKS.github },
];

// A quiet, sparse sky: the darkest stretch of the trip.
const SKY_FAR = starTile({
  size: 700,
  count: 34,
  minR: 0.35,
  maxR: 0.7,
  seed: 71,
  tint: 0.1,
});
const SKY_NEAR = starTile({
  size: 1100,
  count: 9,
  minR: 0.6,
  maxR: 1.2,
  seed: 83,
  tint: 0.3,
});
const STARS_STYLE = {
  backgroundImage: `${SKY_NEAR}, ${SKY_FAR}`,
  backgroundSize: '1100px 1100px, 700px 700px',
};

/**
 * Deep space: my own projects, with a galaxy behind the title (a still that
 * scroll pushes toward you): Holdout with a recorded session, and
 * smart-date-input.
 */
export function Harness({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  // `?replay=end` (or 0–1) freezes the terminal for screenshots.
  const seek = useSeekParam('replay');
  const stageRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  useScrollProgress(stageRef, { mode: 'transit', skip: reducedMotion });
  // The section head reveals itself; this covers the body only.
  useReveal(bodyRef, { skip: reducedMotion });

  return (
    <section
      id="harness"
      className="section tone-deep harness"
      aria-labelledby="harness-label"
    >
      <div className="harness__sky" aria-hidden="true">
        <div className="static-stars harness__stars" style={STARS_STYLE} />
        <div ref={stageRef} className="harness__stage">
          <div className="harness__frame">
            <img
              className="harness__galaxy"
              src="/deep/ngc1300-large.webp"
              width={1600}
              height={1600}
              alt=""
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </div>

      <SectionHead
        id="harness-label"
        kicker={t.harness.kicker}
        title={t.harness.label}
        className="section-head--minor"
      />

      <div ref={bodyRef} className="section__body harness__layout">
        <div className="harness__copy">
          <div className="harness__heading">
            <h3 className="harness__name">
              <span className="r-m" data-r="mask">
                <span className="r-t">{HARNESS.name}</span>
              </span>
            </h3>
            <span className="harness__badges" data-r="rise">
              <span className="status-badge micro">
                <span className="status-badge__dot amb" aria-hidden="true" />
                {t.harness.status}
              </span>
            </span>
          </div>
          <p className="section__lede harness__lede" data-r="rise">
            {t.harness.lede}
          </p>
          <p className="section__note" data-r="rise">
            {t.harness.note}
          </p>

          <ol
            className="rows harness__facts"
            data-r-group=""
            data-r-stagger="60"
          >
            {t.harness.facts.map((fact, index) => (
              <li key={fact} data-r="wipe">
                <span className="rows__n">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span>{fact}</span>
              </li>
            ))}
          </ol>
        </div>

        <figure className="harness__figure">
          <TerminalReplay
            steps={HARNESS_SESSION}
            title={HARNESS.binary}
            reducedMotion={reducedMotion}
            seek={seek}
          />
          <figcaption>{t.harness.caption}</figcaption>
        </figure>

        <div className="harness__more" data-r-group="">
          <h3 className="harness__name">
            <span className="r-m" data-r="mask">
              <span className="r-t">smart-date-input</span>
            </span>
          </h3>
          <p className="section__lede harness__lede" data-r="rise">
            {t.harness.dateInput}
          </p>
          <p className="harness__links" data-r="rise">
            {SMART_DATE_LINKS.map((link) => (
              <a
                key={link.url}
                className="harness__link"
                href={link.url}
                target="_blank"
                rel="noreferrer"
              >
                {link.label} <span aria-hidden="true">↗</span>
              </a>
            ))}
          </p>
        </div>
      </div>

      {/* after the content, where they sit on screen */}
      <BananaStar className="harness__banana" />
      <p className="harness__credit">{t.harness.imageCredit}</p>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static, trusted CSS */}
      <noscript dangerouslySetInnerHTML={{ __html: NOSCRIPT_CSS }} />
    </section>
  );
}
