import { useRef } from 'react';
import { HARNESS, HARNESS_SESSION } from '../data/harness';
import { useReveal } from '../hooks/useReveal';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useSeekParam } from '../hooks/useSeekParam';
import { useI18n } from '../i18n/I18nProvider';
import { starTile } from '../utils/stars';
import { BananaStar } from './easter/BananaStar';
import { SectionHead } from './SectionHead';
import { TerminalReplay } from './TerminalReplay';
import './Harness.css';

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
 * Deep space: "how I work". Holdout is a personal project, so the chapter is
 * framed as one (badge next to the name) and set visibly smaller than the
 * Platform chapter: a capped title, tighter type and spacing.
 */
export function Harness({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  // `?replay=end` (or 0–1) freezes the terminal for screenshots.
  const seek = useSeekParam('replay');
  const skyRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  useScrollProgress(skyRef, { mode: 'transit', skip: reducedMotion });
  // The section head reveals itself; this covers the body only.
  useReveal(bodyRef, { skip: reducedMotion });

  return (
    <section
      id="harness"
      className="section tone-deep harness"
      aria-labelledby="harness-label"
    >
      <div ref={skyRef} className="harness__sky" aria-hidden="true">
        <div className="static-stars harness__stars" style={STARS_STYLE} />
        <div className="harness__galaxy">
          <div className="harness__galaxy-clip">
            <div className="harness__galaxy-breath amb">
              <img
                className="harness__galaxy-img amb"
                src="/deep/ngc1300.webp"
                width={720}
                height={720}
                alt=""
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </div>
      <BananaStar className="harness__banana" />

      <SectionHead
        id="harness-label"
        kicker={t.harness.kicker}
        title={t.harness.label}
        maxSize={84}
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
              <span className="harness__personal micro">
                {t.harness.personal}
              </span>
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
      </div>

      <p className="harness__credit">{t.harness.imageCredit}</p>
    </section>
  );
}
