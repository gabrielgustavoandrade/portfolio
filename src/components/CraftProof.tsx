import { useRef } from 'react';
import { SMART_DATE_INPUT_LINKS } from '../data/projects';
import { useReveal } from '../hooks/useReveal';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useI18n } from '../i18n/I18nProvider';
import { LiveSmartDateInput } from './LiveSmartDateInput';
import { SectionHead } from './SectionHead';
import './CraftProof.css';

const KEYS = ['↑', '↓', 'Enter', 'Tab'];

export function CraftProof({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const skyRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // First light: --p drives the band's slide and brightening (craft__sky).
  useScrollProgress(skyRef, { mode: 'transit', skip: reducedMotion });
  useReveal(copyRef, { skip: reducedMotion });
  useReveal(stageRef, { skip: reducedMotion });
  return (
    <section
      id="projects"
      className="section tone-light craft"
      aria-labelledby="craft-label"
    >
      <div ref={skyRef} className="craft__sky" aria-hidden="true">
        <div className="craft__parallax">
          <div className="craft__drift amb">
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
        </div>
      </div>

      <SectionHead
        id="craft-label"
        log={t.craft.log}
        kicker={t.craft.kicker}
        title={t.craft.label}
      />

      <div
        ref={copyRef}
        className="section__body craft__copy"
        data-r-group=""
        data-r-stagger="80"
      >
        <h3 className="craft__title r-m" data-r="mask">
          <span className="r-t">smart-date-input</span>
        </h3>
        <p className="section__lede" data-r="rise">
          {t.craft.lede}
        </p>
        <p className="craft__package" data-r="rise">
          {SMART_DATE_INPUT_LINKS.packageName}
        </p>

        <div className="craft__keys" data-r="rise">
          <span className="micro">{t.craft.keyboard}</span>
          <div className="craft__keys-row">
            {KEYS.map((key) => (
              <kbd key={key} className="amb">
                {key}
              </kbd>
            ))}
            <span className="craft__keys-hint">{t.craft.keysHint}</span>
          </div>
        </div>

        <div className="craft__links" data-r="rise">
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

      <div ref={stageRef} className="craft__stage">
        <span className="craft__glow amb" aria-hidden="true" />
        <figure id="sdi-demo" className="craft__panel" data-r="slit">
          <div className="craft__panel-inner">
            <LiveSmartDateInput
              autoType={!reducedMotion}
              instant={reducedMotion}
            />
            <figcaption className="craft__caption">
              {t.craft.caption}
            </figcaption>
          </div>
        </figure>
      </div>

      <p className="craft__credit">{t.craft.imageCredit}</p>
    </section>
  );
}
