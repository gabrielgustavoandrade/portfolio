import { type CSSProperties, useRef } from 'react';
import { contactLinks, EMAIL } from '../data/contact';
import { useInView } from '../hooks/useInView';
import { useI18n } from '../i18n/I18nProvider';
import { SectionHead } from './SectionHead';
import './Contact.css';

export function Contact({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const bodyRef = useRef<HTMLDivElement>(null);
  const inView = useInView(bodyRef, { skip: reducedMotion });

  return (
    <section
      id="contact"
      className="section tone-landing contact"
      aria-labelledby="contact-label"
    >
      <SectionHead
        id="contact-label"
        kicker={t.contact.kicker}
        title={t.contact.label}
      />
      <div
        ref={bodyRef}
        className={`section__body contact__body${inView ? ' is-in' : ''}`}
      >
        <p className="section__lede">{t.contact.lede}</p>
        <a
          className="contact__email"
          href={`mailto:${EMAIL}`}
          aria-label={EMAIL}
        >
          {EMAIL}
        </a>
        <ul className="contact__links">
          {contactLinks.map((link, order) => (
            <li key={link.url} style={{ '--i': order } as CSSProperties}>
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
