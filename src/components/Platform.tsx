import { type CSSProperties, useRef } from 'react';
import { useReveal } from '../hooks/useReveal';
import { useI18n } from '../i18n/I18nProvider';
import { ThreeBodyTrigger } from './easter/ThreeBodyTrigger';
import {
  FRAME,
  lapAt,
  orbitArc,
  planetBox,
  ROLL,
  RUNNER,
  sidePath,
  sideX,
  stagePosition,
} from './platform/orbit';
import { SectionHead } from './SectionHead';
import './Platform.css';

const VIEW_BOX = `0 0 ${FRAME.w} ${FRAME.h}`;
const FRONT = orbitArc(186, -6);
// drawn whole: the planet lies over it and hides its own part
const BACK = orbitArc(-6, -174);
const SIDE = sidePath();
const PLANET = planetBox();
const LOOP_VARS = {
  '--planet-x': PLANET.left,
  '--planet-y': PLANET.top,
  '--planet-w': PLANET.width,
  '--roll': `${ROLL}deg`,
  '--orbit-r': `${RUNNER.radius}cqw`,
  '--flat': RUNNER.flat,
} as CSSProperties;

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Orbit: the InteractiveAI platform as one closed loop around a ringed planet.
 * Author -> Run -> Evaluate -> Observe -> Improve, and the Copilot feeds back
 * into Author.
 *
 * The planet is a still with transparency (scripts/planet): the back of the
 * orbit is drawn under it and the front over it, so the loop really goes
 * around. The stages are a real list; geometry lives in platform/orbit.ts.
 * The runner is composited transforms only and carries `.amb` (it runs while
 * the section is live) under no-preference.
 *
 * "What I build". The chapter is labelled ORBIT, so the three-body egg (bodies
 * in orbit) sits on this kicker row.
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
        maxSize={96}
        aside={<ThreeBodyTrigger />}
      />

      <div ref={bodyRef} className="section__body platform__body">
        <figure
          className="platform__orbit"
          aria-labelledby="platform-loop-title"
        >
          <figcaption id="platform-loop-title" className="platform__caption">
            {copy.loopTitle}
          </figcaption>

          <div className="loop" style={LOOP_VARS}>
            <svg
              className="loop__path loop__path--back"
              viewBox={VIEW_BOX}
              aria-hidden="true"
              focusable="false"
            >
              <path d={BACK} />
            </svg>
            <div className="loop__planet" data-r="rise">
              <img
                src="/deep/orbit-planet.webp"
                width={1900}
                height={1010}
                alt=""
                loading="lazy"
                decoding="async"
              />
            </div>
            <svg
              className="loop__path loop__path--front"
              viewBox={VIEW_BOX}
              aria-hidden="true"
              focusable="false"
            >
              <path d={FRONT} />
            </svg>
            <span className="loop__runner" aria-hidden="true">
              <span className="loop__spin amb">
                <span className="loop__bead">
                  <span className="loop__bead-back amb">
                    <span className="loop__pulse" />
                  </span>
                </span>
              </span>
            </span>

            <div className="loop__list">
              <svg
                className="loop__side"
                viewBox="0 0 60 100"
                preserveAspectRatio="none"
                aria-hidden="true"
                focusable="false"
              >
                <path d={SIDE} />
              </svg>
              <ol className="loop__stages">
                {copy.stages.map((stage, index) => (
                  <li
                    key={stage.name}
                    className="loop__stage"
                    style={
                      {
                        '--x': stagePosition(index).left,
                        '--y': stagePosition(index).top,
                        '--lap': lapAt(index),
                        '--side': `${sideX((index + 0.5) / 5)}px`,
                      } as CSSProperties
                    }
                  >
                    <span className="loop__node amb" aria-hidden="true" />
                    <span className="loop__text">
                      <span className="loop__head">
                        <span className="loop__index" aria-hidden="true">
                          {pad(index + 1)}
                        </span>
                        <span className="loop__name">{stage.name}</span>
                      </span>
                      <span className="loop__detail">{stage.detail}</span>
                      <span className="loop__note">{stage.note}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <p className="loop__return">
              <span className="loop__arrow" aria-hidden="true">
                ←
              </span>
              {copy.loopBack}
            </p>
          </div>
        </figure>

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
