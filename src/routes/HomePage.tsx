import { type CSSProperties, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { About } from '../components/About';
import { JourneySky } from '../components/atmosphere/JourneySky';
import { Contact } from '../components/Contact';
import { Experience } from '../components/Experience';
import { Footer } from '../components/Footer';
import { Harness } from '../components/Harness';
import { MawHero } from '../components/maw/MawHero';
import { Platform } from '../components/Platform';
import { widestFit } from '../components/SectionHead';
import { Ship } from '../components/ship/Ship';
import { Work } from '../components/Work';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useI18n } from '../i18n/I18nProvider';
import { watchLive } from '../utils/live';
import { registerLeg } from '../utils/scrollDriver';

/** Legs of the trip, in page order; `--leg` is the continuous index. */
const LEGS = [
  '#about',
  '#platform',
  '#harness',
  '#work',
  '#experience',
  '#contact',
  'footer',
];

/**
 * Direction B, "Volta pra casa": the black hole is the farthest point and
 * scrolling is the trip home. Section order is the route; App.css holds the
 * tone of each leg (amber -> black + bone -> Earth blue).
 */
export function HomePage() {
  const { hash } = useLocation();
  const reducedMotion = usePrefersReducedMotion();
  const { t } = useI18n();
  const voyageRef = useRef<HTMLDivElement>(null);

  // Every leg mirrors `data-live` (its `.amb` loops run only while on screen
  // and the tab is visible) and feeds `--leg` to the sky.
  useEffect(() => {
    const voyage = voyageRef.current;
    if (!voyage) return;
    const cleanups: Array<() => void> = [];
    LEGS.forEach((selector, index) => {
      const el = voyage.querySelector<HTMLElement>(selector);
      if (!el) return;
      cleanups.push(watchLive(el), registerLeg(el, index));
    });
    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  }, []);

  useEffect(() => {
    if (!hash) return;

    const id = hash.slice(1);
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [hash, reducedMotion]);

  return (
    <div className="home">
      <a href="#main-content" className="skip-link">
        {t.skipLink}
      </a>
      <MawHero reducedMotion={reducedMotion} />
      <div
        ref={voyageRef}
        className="voyage"
        style={
          {
            '--fit-main': widestFit([
              t.about.label,
              t.work.label,
              t.experience.label,
              t.contact.label,
            ]),
          } as CSSProperties
        }
      >
        <JourneySky />
        <main id="main-content" className="journey">
          <About reducedMotion={reducedMotion} />
          <Platform reducedMotion={reducedMotion} />
          <Harness reducedMotion={reducedMotion} />
          <Work reducedMotion={reducedMotion} />
          <Experience reducedMotion={reducedMotion} />
          <Contact reducedMotion={reducedMotion} />
        </main>
        <Footer />
      </div>
      <Ship />
    </div>
  );
}
