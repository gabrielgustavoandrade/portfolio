import { SMART_DATE_INPUT_LINKS } from '../data/projects';
import { useI18n } from '../i18n/I18nProvider';
import { LiveSmartDateInput } from './LiveSmartDateInput';
import { SectionHead } from './SectionHead';
import './CraftProof.css';

const KEYS = ['↑', '↓', 'Enter', 'Tab'];

export function CraftProof({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  return (
    <section
      id="projects"
      className="section tone-light craft"
      aria-labelledby="craft-label"
    >
      <div className="craft__sky" aria-hidden="true">
        <img
          className="craft__band"
          src="/deep/milkyway-band.webp"
          alt=""
          width={1600}
          height={292}
          loading="lazy"
          decoding="async"
        />
      </div>

      <SectionHead
        id="craft-label"
        kicker={t.craft.kicker}
        title={t.craft.label}
      />

      <div className="section__body craft__copy">
        <h3 className="craft__title">smart-date-input</h3>
        <p className="section__lede">{t.craft.lede}</p>
        <p className="craft__package">{SMART_DATE_INPUT_LINKS.packageName}</p>

        <div className="craft__keys">
          <span className="micro">{t.craft.keyboard}</span>
          <div className="craft__keys-row">
            {KEYS.map((key) => (
              <kbd key={key}>{key}</kbd>
            ))}
            <span className="craft__keys-hint">{t.craft.keysHint}</span>
          </div>
        </div>

        <div className="craft__links">
          <a
            className="text-link"
            href={SMART_DATE_INPUT_LINKS.npm}
            target="_blank"
            rel="noreferrer"
          >
            npm <span aria-hidden="true">↗</span>
          </a>
          <a
            className="text-link"
            href={SMART_DATE_INPUT_LINKS.github}
            target="_blank"
            rel="noreferrer"
          >
            GitHub <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      <figure id="sdi-demo" className="craft__panel">
        <div className="craft__panel-inner">
          <LiveSmartDateInput
            autoType={!reducedMotion}
            instant={reducedMotion}
          />
          <figcaption className="craft__caption">{t.craft.caption}</figcaption>
        </div>
      </figure>

      <p className="craft__credit">{t.craft.imageCredit}</p>
    </section>
  );
}
