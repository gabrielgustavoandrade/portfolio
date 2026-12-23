import { contactLinks, EMAIL } from '../data/contact';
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

  const nav = [
    { href: '#work', label: t.nav.work },
    { href: '#harness', label: t.nav.harness },
    { href: '#projects', label: t.nav.projects },
    { href: '#experience', label: t.nav.experience },
    { href: '#contact', label: t.nav.contact },
  ];

  return (
    <footer className="footer">
      <div
        className="footer__stars"
        aria-hidden="true"
        style={{ backgroundImage: SKY_STARS }}
      />

      <div className="footer__sky">
        <div className="footer__kicker">
          <span className="footer__rule" aria-hidden="true" />
          <span>{t.footer.kicker}</span>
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
        </nav>

        <div className="footer__meta micro">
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

      <div className="footer__earth">
        <NightEarth />
        <p className="footer__caption micro">{t.footer.caption}</p>
      </div>
    </footer>
  );
}
