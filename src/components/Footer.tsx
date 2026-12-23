import { useRef } from 'react';
import { contactLinks, EMAIL } from '../data/contact';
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

  const nav = [
    { href: '#work', label: t.nav.work },
    { href: '#harness', label: t.nav.harness },
    { href: '#projects', label: t.nav.projects },
    { href: '#experience', label: t.nav.experience },
    { href: '#contact', label: t.nav.contact },
  ];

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
        <p className="footer__log" data-r="rise">
          {t.footer.log}
        </p>

        <nav className="footer__cols" aria-label={t.footer.label}>
          <div className="footer__col">
            <p className="footer__h micro">{t.footer.sections}</p>
            <ul data-r-group="" data-r-stagger="50">
              {nav.map((item) => (
                <li key={item.href} data-r="wipe">
                  <a href={item.href}>{item.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div className="footer__col">
            <p className="footer__h micro">{t.footer.contact}</p>
            <ul data-r-group="" data-r-stagger="50">
              <li data-r="wipe">
                <a href={`mailto:${EMAIL}`}>{t.footer.email}</a>
              </li>
              {contactLinks.map((link) => (
                <li key={link.url} data-r="wipe">
                  <a href={link.url} target="_blank" rel="noreferrer">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="footer__meta micro" data-r="rise">
          <span>{t.footer.built}</span>
          {/* The prerender bakes in the build year; the client may be newer. */}
          <span suppressHydrationWarning>
            Gabriel Andrade © {new Date().getFullYear()}
          </span>
        </div>

        <div className="footer__ascend">
          <a className="footer__top" href="#top">
            {t.footer.top} ↑
          </a>
          <HawkingDot />
        </div>
      </div>

      <div className="footer__earth" ref={earthRef}>
        <NightEarth />
        <p className="footer__caption micro r-m" data-r="mask">
          <span className="r-t">{t.footer.caption}</span>
        </p>
      </div>
    </footer>
  );
}
