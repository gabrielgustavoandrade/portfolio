import { Fragment, useRef } from 'react';
import { useInView } from '../hooks/useInView';
import { useRevealSkip } from '../hooks/useRevealSkip';
import { useI18n } from '../i18n/I18nProvider';
import { SectionHead } from './SectionHead';
import './About.css';

export function About({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const textRef = useRef<HTMLParagraphElement>(null);
  const skip = useRevealSkip(reducedMotion);
  const inView = useInView(textRef, { skip });
  const words = t.about.text.split(' ');

  return (
    <section
      id="about"
      className="section section--frame about"
      aria-labelledby="about-label"
    >
      <SectionHead id="about-label" label={t.about.label} skip={skip} />
      <p
        ref={textRef}
        className={`section__body about__text${inView ? ' is-in' : ''}`}
      >
        {/* One span per word (text content is unchanged) so the desktop
            layer can light the statement up as it scrolls. */}
        {words.map((word, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static, ordered text
          <Fragment key={index}>
            {index > 0 ? ' ' : null}
            <span className="about__word">{word}</span>
          </Fragment>
        ))}
      </p>
    </section>
  );
}
