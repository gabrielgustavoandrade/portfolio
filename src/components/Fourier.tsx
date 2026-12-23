import { useRef } from 'react';
import { useReveal } from '../hooks/useReveal';
import { useSeekParam } from '../hooks/useSeekParam';
import { useI18n } from '../i18n/I18nProvider';
import { STAGES } from '../utils/fourier';
import { ThreeBodyTrigger } from './easter/ThreeBodyTrigger';
import { FourierCanvas } from './FourierCanvas';
import { SectionHead } from './SectionHead';
import './Fourier.css';

export function Fourier({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  // `?fourier=0.5` freezes the drawing halfway (screenshots, reviews).
  const seek = useSeekParam('fourier');
  const layoutRef = useRef<HTMLDivElement>(null);
  useReveal(layoutRef, { skip: reducedMotion });

  return (
    <section
      id="fourier"
      className="section tone-bone fourier"
      aria-labelledby="fourier-label"
    >
      <SectionHead
        id="fourier-label"
        log={t.fourier.log}
        kicker={t.fourier.label}
        title={t.fourier.heading}
        aside={<ThreeBodyTrigger />}
      />

      <div ref={layoutRef} className="section__body fourier__layout">
        <div className="fourier__copy">
          <h3 className="fourier__title r-m" data-r="mask">
            <span className="r-t">{t.fourier.title}</span>
          </h3>
          <p className="section__lede" data-r="rise">
            {t.fourier.lede}
          </p>

          <ul
            className="rows fourier__facts"
            data-r-group=""
            data-r-stagger="60"
          >
            <li data-r="wipe">
              <span className="rows__n">01</span>
              <span>
                <var>x</var>(<var>t</var>) = Σ (<var>a</var>
                <sub>k</sub> cos <var>kt</var> + <var>b</var>
                <sub>k</sub> sin <var>kt</var>)
              </span>
            </li>
            <li data-r="wipe">
              <span className="rows__n">02</span>
              <span>
                <var>y</var>(<var>t</var>) = Σ (<var>c</var>
                <sub>k</sub> cos <var>kt</var> + <var>d</var>
                <sub>k</sub> sin <var>kt</var>)
              </span>
            </li>
            <li data-r="wipe">
              <span className="rows__n">03</span>
              <span>
                {STAGES.join(' → ')} {t.fourier.stages}
              </span>
            </li>
          </ul>
        </div>

        <figure className="fourier__figure" data-r="rise">
          <FourierCanvas reducedMotion={reducedMotion} seek={seek} />
          <figcaption className="fourier__caption">
            {t.fourier.caption}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
