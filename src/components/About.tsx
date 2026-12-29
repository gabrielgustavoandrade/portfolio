import { type CSSProperties, useRef } from 'react';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useI18n } from '../i18n/I18nProvider';
import { RouteLine } from './RouteLine';
import { SectionHead } from './SectionHead';
import './About.css';

export function About({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const textRef = useRef<HTMLParagraphElement>(null);
  const limbRef = useRef<HTMLDivElement>(null);
  useScrollProgress(textRef, { mode: { anchor: 0.75 }, skip: reducedMotion });
  useScrollProgress(limbRef, { mode: { anchor: 1 }, skip: reducedMotion });

  // Words in markup (spaces stay text nodes, so textContent is unchanged).
  const parts = t.about.text.split(/(\s+)/);
  const count = parts.filter((part) => part.trim() !== '').length || 1;
  let index = 0;

  return (
    <section
      id="about"
      className="section tone-atmosphere about"
      aria-labelledby="about-label"
    >
      <RouteLine reducedMotion={reducedMotion} />
      <SectionHead
        id="about-label"
        kicker={t.about.kicker}
        title={t.about.label}
      />
      <div className="about__limb amb" ref={limbRef} aria-hidden="true">
        <span className="about__limb-glow" />
        <span className="about__limb-line" />
        <span className="about__photon amb" />
      </div>
      <div className="section__body">
        <p ref={textRef} className="about__text">
          {parts.map((part) => {
            if (part.trim() === '') return part;
            const w = index / count;
            index += 1;
            return (
              <span
                key={index}
                className="about__word"
                style={{ '--w': w.toFixed(3) } as CSSProperties}
              >
                {part}
              </span>
            );
          })}
        </p>
      </div>
    </section>
  );
}
