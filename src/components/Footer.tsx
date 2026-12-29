import { useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useReveal } from '../hooks/useReveal';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { useI18n } from '../i18n/I18nProvider';
import { starTile } from '../utils/stars';
import './Footer.css';
import { HawkingDot } from './easter/HawkingDot';
import { NightEarth } from './footer/NightEarth';

// Sparse sky: bone and amber only (blue is reserved for Earth).
const SKY_STARS = [
  starTile({
    size: 700,
    count: 38,
    minR: 0.35,
    maxR: 0.75,
    seed: 101,
    tint: 0.1,
  }),
  starTile({
    size: 1100,
    count: 16,
    minR: 0.6,
    maxR: 1.3,
    seed: 131,
    tint: 0.2,
  }),
].join(', ');

export function Footer() {
  const { t } = useI18n();
  const reducedMotion = usePrefersReducedMotion();
  const footerRef = useRef<HTMLElement>(null);
  const earthRef = useRef<HTMLDivElement>(null);

  // The footer sits at the very bottom of the page, inside the reveal
  // trigger band of the other sections, so it observes with no bottom inset.
  useReveal(footerRef, { skip: reducedMotion, rootMargin: '0px' });
  // anchor 1: p reaches 1 exactly when the viewport bottom meets the Earth's
  // bottom, which is the end of the page.
  useScrollProgress(earthRef, { mode: { anchor: 1 }, skip: reducedMotion });

  return (
    <footer className="footer" ref={footerRef}>
      <div
        className="footer__stars static-stars"
        aria-hidden="true"
        style={{ backgroundImage: SKY_STARS }}
      />

      <div className="footer__sky">
        <div className="footer__kicker">
          <span className="footer__rule" data-r="rule" aria-hidden="true" />
          <span>{t.footer.kicker}</span>
        </div>

        {/* The landing: no second sitemap or contact list (Contact is right
            above), just the way back up, the dot and one quiet credit line. */}
        <div className="footer__ascend">
          <a className="footer__top" href="#top">
            {t.footer.top} ↑
          </a>
          <HawkingDot />
        </div>

        {/* The prerender bakes in the build year; the client may be newer. */}
        <p
          className="footer__meta micro"
          data-r="rise"
          suppressHydrationWarning
        >
          <span className="footer__built">{t.footer.built}</span>{' '}
          <span className="footer__line">
            © {new Date().getFullYear()} Gabriel Andrade ·{' '}
            <a
              className="footer__credits"
              href="/credits.txt"
              target="_blank"
              rel="noopener"
            >
              {t.footer.credits}
            </a>
          </span>
        </p>
      </div>

      <div className="footer__earth" ref={earthRef}>
        <NightEarth />
      </div>
    </footer>
  );
}
