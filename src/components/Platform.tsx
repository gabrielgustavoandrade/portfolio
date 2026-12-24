import { type CSSProperties, useRef } from 'react';
import { useReveal } from '../hooks/useReveal';
import { useI18n } from '../i18n/I18nProvider';
import { ThreeBodyTrigger } from './easter/ThreeBodyTrigger';
import { SectionHead } from './SectionHead';
import './Platform.css';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Orbit: the InteractiveAI platform as one closed loop. Author -> Run ->
 * Evaluate -> Observe -> Improve, and the Copilot feeds back into Author.
 *
 * The schematic is an inline SVG hairline loop under real HTML labels (no
 * canvas, no WebGL, no rAF). Stages sit on equal grid tracks, so stage i is always at i/5 of the
 * forward run: a single CSS pulse crosses the track and lights each node in
 * sync, on any width. The pulse and nodes carry `.amb` (they only run while
 * the section is live) and only animate under no-preference.
 *
 * "What I build". The chapter is labelled ORBIT and the loop is one, so the
 * three-body egg (bodies in orbit) sits on this kicker row.
 */
export function Platform({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const copy = t.platform;
  const bodyRef = useRef<HTMLDivElement>(null);
  // The section head reveals itself; this covers the body only.
  useReveal(bodyRef, { skip: reducedMotion });

  return (
    <section
      id="platform"
      className="section tone-orbit platform"
      aria-labelledby="platform-label"
    >
      <SectionHead
        id="platform-label"
        kicker={copy.kicker}
        title={copy.label}
        aside={<ThreeBodyTrigger />}
      />

      <div ref={bodyRef} className="section__body platform__body">
        <div className="platform__intro" data-r-group="" data-r-stagger="80">
          <h3 className="platform__name">
            <span className="r-m" data-r="mask">
              <span className="r-t">{copy.name}</span>
            </span>
          </h3>
          <p className="section__lede platform__lede" data-r="rise">
            {copy.lede}
          </p>
        </div>

        <figure
          className="platform__panel"
          aria-labelledby="platform-loop-title"
          data-r="rise"
        >
          <figcaption id="platform-loop-title" className="platform__caption">
            {copy.loopTitle}
          </figcaption>

          <div className="loop">
            <div className="loop__body">
              {/* Hairline loop. Sized by CSS to the stage grid; the forward
                  edge is drawn on the straight part only (translate trims
                  the rounded corners). */}
              <svg className="loop__track" aria-hidden="true" focusable="false">
                <rect
                  className="loop__frame loop__frame--y"
                  x="0.5"
                  y="0.5"
                  width="100%"
                  height="100%"
                  rx="10"
                />
                <rect
                  className="loop__frame loop__frame--x"
                  x="0.5"
                  y="0.5"
                  width="100%"
                  height="100%"
                  rx="16"
                />
                <line
                  className="loop__edge loop__edge--y"
                  x1="100%"
                  x2="100%"
                  y1="20"
                  y2="100%"
                  transform="translate(0.5 -10)"
                />
                <line
                  className="loop__edge loop__edge--x"
                  x1="32"
                  x2="100%"
                  y1="0.5"
                  y2="0.5"
                  transform="translate(-16 0)"
                />
              </svg>
              <span className="loop__run loop__run--out amb" aria-hidden="true">
                <span className="loop__pulse" />
              </span>
              <span
                className="loop__run loop__run--back amb"
                aria-hidden="true"
              >
                <span className="loop__pulse" />
              </span>
              <ol className="loop__stages">
                {copy.stages.map((stage, index) => (
                  <li
                    key={stage.name}
                    className="loop__stage"
                    style={{ '--i': index } as CSSProperties}
                  >
                    <span className="loop__node amb" aria-hidden="true" />
                    <span className="loop__head">
                      <span className="loop__index" aria-hidden="true">
                        {pad(index + 1)}
                      </span>
                      <span className="loop__name">{stage.name}</span>
                    </span>
                    <span className="loop__detail">{stage.detail}</span>
                    <span className="loop__note">{stage.note}</span>
                  </li>
                ))}
              </ol>
              <p className="loop__return">
                <span className="loop__arrow loop__arrow--x" aria-hidden="true">
                  ←
                </span>
                {copy.loopBack}
                <span className="loop__arrow loop__arrow--y" aria-hidden="true">
                  →
                </span>
              </p>
            </div>
          </div>
        </figure>

        <ol className="platform__pillars" data-r-group="" data-r-stagger="80">
          {copy.pillars.map((pillar, index) => (
            <li key={pillar.title} className="platform__pillar" data-r="wipe">
              <span className="rows__n">{pad(index + 1)}</span>
              <div className="platform__pillar-text">
                <p className="platform__pillar-title">{pillar.title}</p>
                <p className="platform__pillar-body">{pillar.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
