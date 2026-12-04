import { useSeekParam } from '../hooks/useSeekParam';
import { useI18n } from '../i18n/I18nProvider';
import { STAGES } from '../utils/fourier';
import { FourierCanvas } from './FourierCanvas';
import { Mask, SectionHead } from './SectionHead';
import './Fourier.css';

export function Fourier({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  // `?fourier=0.5` freezes the drawing halfway (screenshots, reviews).
  const seek = useSeekParam('fourier');

  return (
    <section
      id="fourier"
      className="section section--frame fourier"
      aria-labelledby="fourier-label"
    >
      <SectionHead
        id="fourier-label"
        label={t.fourier.label}
        variant="project"
        skip={reducedMotion}
      >
        <h3 className="section__title">
          <Mask>{t.fourier.title}</Mask>
        </h3>
      </SectionHead>

      <div className="section__body section__split fourier__layout">
        <div className="section__intro">
          <div className="section__copy">
            <p className="section__lede">{t.fourier.lede}</p>
          </div>

          <ul className="section__facts fourier__facts">
            <li>
              <var>x</var>(<var>t</var>) = Σ (<var>a</var>
              <sub>k</sub> cos <var>kt</var> + <var>b</var>
              <sub>k</sub> sin <var>kt</var>)
            </li>
            <li>
              <var>y</var>(<var>t</var>) = Σ (<var>c</var>
              <sub>k</sub> cos <var>kt</var> + <var>d</var>
              <sub>k</sub> sin <var>kt</var>)
            </li>
            <li>
              {STAGES.join(' → ')} {t.fourier.stages}
            </li>
          </ul>
        </div>

        <figure className="section__figure fourier__figure">
          <FourierCanvas reducedMotion={reducedMotion} seek={seek} />
          <figcaption>{t.fourier.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}
