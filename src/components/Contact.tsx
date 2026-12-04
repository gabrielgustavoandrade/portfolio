import { type CSSProperties, useRef } from 'react';
import { contactLinks, EMAIL } from '../data/contact';
import { useInView } from '../hooks/useInView';
import { useRevealSkip } from '../hooks/useRevealSkip';
import { useI18n } from '../i18n/I18nProvider';
import { Mask, SectionHead } from './SectionHead';
import './Contact.css';

const [emailUser, emailDomain] = EMAIL.split('@');

export function Contact({ reducedMotion }: { reducedMotion: boolean }) {
  const { t } = useI18n();
  const bodyRef = useRef<HTMLDivElement>(null);
  const skip = useRevealSkip(reducedMotion);
  const inView = useInView(bodyRef, { skip });

  return (
    <section
      id="contact"
      className="section contact"
      aria-labelledby="contact-label"
    >
      <div className="contact__backdrop" aria-hidden="true" />
      <SectionHead id="contact-label" label={t.contact.label} skip={skip} />
      <div
        ref={bodyRef}
        className={`section__body contact__body${inView ? ' is-in' : ''}`}
      >
        <div className="contact__lead">
          <p className="section__lede">{t.contact.lede}</p>
          <a
            className="contact__email"
            href={`mailto:${EMAIL}`}
            aria-label={EMAIL}
          >
            <span>
              <Mask>{emailUser}</Mask>
            </span>
            <span>
              <Mask>@{emailDomain}</Mask>
            </span>
          </a>
        </div>
        <ul className="contact__links">
          {contactLinks.map((link, order) => (
            <li key={link.url} style={{ '--i': order } as CSSProperties}>
              <a href={link.url} target="_blank" rel="noreferrer">
                <span className="contact__link-label">{link.label}</span>
                <span className="contact__link-url">{link.display}</span>
                <span className="link-arrow" aria-hidden="true">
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
