import { type CSSProperties, useRef } from 'react';
import { useReveal } from '../hooks/useReveal';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useI18n } from '../i18n/I18nProvider';
import { SectionHead } from './SectionHead';
import './About.css';

/** `_A Title_` becomes `<em>A Title</em>`. */
function withTitles(text: string) {
  return text.split('_').map((part, i) =>
    // odd parts sit between a pair of underscores
    i % 2 ? <em key={part}>{part}</em> : part,
  );
}

/** Who I am, first thing after the hero: one statement, then life off work. */
export function About({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const textRef = useRef<HTMLParagraphElement>(null);
  const artRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  useScrollProgress(textRef, { mode: { anchor: 0.75 }, skip: reducedMotion });
  useScrollProgress(artRef, { mode: 'transit', skip: reducedMotion });
  useReveal(moreRef, { skip: reducedMotion });

  // Words in markup (spaces stay text nodes, so textContent is unchanged).
  const parts = t.about.text.split(/(\s+)/);
  const count = parts.filter((part) => part.trim() !== '').length || 1;
  let index = 0;

  return (
    <section
      id="about"
      className="section tone-departure about"
      aria-labelledby="about-label"
    >
      <div ref={artRef} className="about__art" aria-hidden="true">
        <div className="about__drift">
          <div className="about__halo amb" />
          <div className="about__flicker amb">
            <img
              className="about__lookback"
              src="/deep/lookback-hole.webp"
              width={480}
              height={480}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </div>
      <SectionHead
        id="about-label"
        kicker={t.about.kicker}
        title={t.about.label}
      />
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
        <div ref={moreRef}>
          {t.about.more.map((paragraph) => (
            <p key={paragraph} className="about__more" data-r="rise">
              {withTitles(paragraph)}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
