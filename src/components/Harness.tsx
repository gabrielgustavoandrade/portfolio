import { HARNESS, HARNESS_SESSION } from '../data/harness';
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
const SKY_STYLE = {
  backgroundImage: `${SKY_NEAR}, ${SKY_FAR}`,
  backgroundSize: '1100px 1100px, 700px 700px',
};

export function Harness({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  // `?replay=end` (or 0–1) freezes the terminal for screenshots.
  const seek = useSeekParam('replay');

  return (
    <section
      id="harness"
      className="section tone-deep harness"
      aria-labelledby="harness-label"
    >
      <div className="harness__sky" style={SKY_STYLE} aria-hidden="true">
        <img
          className="harness__galaxy"
          src="/deep/ngc1300.webp"
          width={720}
          height={720}
          alt=""
          loading="lazy"
          decoding="async"
        />
      </div>
      <BananaStar className="harness__banana" />

      <SectionHead
        id="harness-label"
        kicker={t.harness.kicker}
        title={t.harness.label}
      />

      <div className="section__body harness__layout">
        <div className="harness__copy">
          <div className="harness__heading">
            <h3 className="harness__name">{HARNESS.name}</h3>
            <span className="status-badge micro">
              <span className="status-badge__dot" aria-hidden="true" />
              {t.harness.status}
            </span>
          </div>
          <p className="section__lede">{t.harness.lede}</p>
          <p className="section__note">{t.harness.note}</p>

          <ol className="rows harness__facts">
            {t.harness.facts.map((fact, index) => (
              <li key={fact}>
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
