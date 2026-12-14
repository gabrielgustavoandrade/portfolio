import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { contactLinks, EMAIL } from '../data/contact';
import { useInView } from '../hooks/useInView';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { useI18n } from '../i18n/I18nProvider';
import './Footer.css';
import { FooterScene } from './footer/FooterScene';

const WORDMARK = ['GABRIEL', 'ANDRADE'];

export function Footer() {
  const { t } = useI18n();
  const reduced = usePrefersReducedMotion();
  const bandRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Live shader: desktop only, no reduced motion, once the footer is ~600px away.
  const desktop = useMediaQuery('(min-width: 1025px)');
  const [near, setNear] = useState(false);
  const canLive = desktop && !reduced;
  useEffect(() => {
    if (!canLive || near) return;
    const el = sceneRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: '600px 0px 600px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [canLive, near]);

  const bandIn = useInView(bandRef, {
    skip: reduced,
    threshold: 0.2,
    rootMargin: '0px 0px -5% 0px',
  });
  const sceneIn = useInView(sceneRef, {
    skip: reduced,
    threshold: 0.12,
    rootMargin: '0px 0px -12% 0px',
  });

  // Server HTML and the first client render show the final state; the hidden
  // "armed" state only applies after mount, so no-JS and reduced motion are safe.
  const armed = mounted && !reduced;
  const state = [
    armed ? 'is-armed' : '',
    armed && bandIn ? 'is-band-in' : '',
    armed && sceneIn ? 'is-in' : '',
  ]
    .filter(Boolean)
    .join(' ');

  let letter = 0;
  const nav = [
    { href: '#work', label: t.nav.work },
    { href: '#harness', label: t.nav.harness },
    { href: '#projects', label: t.nav.projects },
    { href: '#experience', label: t.nav.experience },
    { href: '#contact', label: t.nav.contact },
  ];

  return (
    <footer className={`footer ${state}`}>
      <div className="footer__band" ref={bandRef}>
        <div className="footer__wordmark" aria-hidden="true">
          {WORDMARK.map((word) => (
            <span className="footer__word" key={word}>
              {word.split('').map((ch) => {
                const i = letter++;
                return (
                  <span className="footer__mask" key={`${word}-${i}`}>
                    <span
                      className="footer__ch"
                      style={{ '--i': i } as CSSProperties}
                    >
                      {ch}
                    </span>
                  </span>
                );
              })}
            </span>
          ))}
        </div>

        <div className="footer__grid">
        <div className="footer__lede">
          <p className="footer__h micro">{t.contact.lede}</p>
          <a className="footer__email" href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
        </div>
        <nav className="footer__cols" aria-label={t.footer.label}>
          <div className="footer__col">
            <p className="footer__h micro">{t.footer.sections}</p>
            <ul>
              {nav.map((item) => (
                <li key={item.href}>
                  <a href={item.href}>{item.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div className="footer__col">
            <p className="footer__h micro">{t.footer.contact}</p>
            <ul>
              <li>
                <a href={`mailto:${EMAIL}`}>{t.footer.email}</a>
              </li>
              {contactLinks.map((link) => (
                <li key={link.url}>
                  <a href={link.url} target="_blank" rel="noreferrer">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="footer__col footer__col--top">
            <ul>
              <li>
                <a href="#">{t.footer.top} ↑</a>
              </li>
            </ul>
          </div>
        </nav>
        </div>

        <div className="footer__meta micro">
          <span>{t.footer.built}</span>
          {/* The prerender bakes in the build year; the client may be newer. */}
          <span suppressHydrationWarning>
            Gabriel Andrade © {new Date().getFullYear()}
          </span>
        </div>
      </div>

      <FooterScene
        caption={t.footer.caption}
        sceneRef={sceneRef}
        live={canLive && near}
      />
    </footer>
  );
}
