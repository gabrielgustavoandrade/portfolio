import { useRef } from 'react';
import { contactLinks, EMAIL } from '../data/contact';
import { useReveal } from '../hooks/useReveal';
import { useI18n } from '../i18n/I18nProvider';
import { RouteLine } from './RouteLine';
import { SectionHead } from './SectionHead';
import './Contact.css';

// Three contiguous segments (no whitespace between them): name, @domain, tld.
const AT = EMAIL.indexOf('@');
const DOT = EMAIL.lastIndexOf('.');
const EMAIL_PARTS = [
  EMAIL.slice(0, AT),
  EMAIL.slice(AT, DOT),
  EMAIL.slice(DOT),
];

export function Contact({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const bodyRef = useRef<HTMLDivElement>(null);
  useReveal(bodyRef, { skip: reducedMotion });

  return (
    <section
      id="contact"
      className="section tone-landing contact"
      aria-labelledby="contact-label"
    >
      <RouteLine reducedMotion={reducedMotion} />
      <SectionHead
        id="contact-label"
        kicker={t.contact.kicker}
        title={t.contact.label}
      />
      <div ref={bodyRef} className="section__body contact__body">
        <p className="section__lede" data-r="rise">
          {t.contact.lede}
        </p>
        <a
          className="contact__email"
          href={`mailto:${EMAIL}`}
          aria-label={EMAIL}
          data-r-group=""
          data-r-stagger="110"
        >
          {EMAIL_PARTS.map((part) => (
            <span key={part} className="r-m r-m--inline" data-r="mask">
              <span className="r-t">{part}</span>
            </span>
          ))}
          <span className="contact__email-rule" data-r="rule" />
          <span className="contact__email-glint amb" />
        </a>
        <ul className="contact__links" data-r-group="" data-r-stagger="60">
          {contactLinks.map((link) => (
            <li key={link.url} data-r="wipe">
              <a href={link.url} target="_blank" rel="noreferrer">
                <span className="contact__link-label">{link.label}</span>
                <span className="contact__link-url">{link.display}</span>
                <span className="contact__link-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
