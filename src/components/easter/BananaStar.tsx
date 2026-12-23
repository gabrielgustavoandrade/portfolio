import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../../i18n/I18nProvider';
import './BananaStar.css';

interface Burst {
  id: number;
  x: number;
  y: number;
  angle: number;
}

const BURST_MS = 1500;

function Ray({ angle, label }: { angle: number; label: string }) {
  // Keep the label upright on the left half of the circle.
  const flip = Math.cos((angle * Math.PI) / 180) < 0;
  return (
    <div
      className="egg-banana__ray"
      data-ray="511"
      style={{ '--angle': `${angle}deg` } as CSSProperties}
    >
      <div className="egg-banana__photon">
        <span className="egg-banana__streak" />
        <span
          className={`egg-banana__label${flip ? ' egg-banana__label--flip' : ''}`}
        >
          {label}
        </span>
      </div>
    </div>
  );
}

export function BananaStar({
  className = '',
  style,
}: {
  className?: string;
  /** Position inside the (position: relative) starfield parent. */
  style?: CSSProperties;
}) {
  const { t } = useI18n();
  const copy = t.eggs.banana;
  const titleId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [burst, setBurst] = useState<Burst | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const idRef = useRef(0);

  const closeCard = () => {
    setCardOpen(false);
    buttonRef.current?.focus();
  };

  const onClick = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
    idRef.current += 1;
    setBurst({ id: idRef.current, x, y, angle: Math.random() * 360 });
    setCardOpen(true);
  };

  // The flash and rays only live for a moment.
  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(null), BURST_MS);
    return () => window.clearTimeout(timer);
  }, [burst]);

  // Esc dismisses the card; focus moves to its close button when it opens.
  useEffect(() => {
    if (!cardOpen) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCardOpen(false);
        buttonRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cardOpen]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`egg-banana ${className}`.trim()}
        style={style}
        data-easter="banana"
        aria-label={copy.trigger}
        onClick={onClick}
      >
        <svg
          className="egg-banana__glyph"
          viewBox="0 0 12 12"
          width="9"
          height="9"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M2.2 2.4C2.4 7.6 6.2 10.6 10.6 9.2C7.2 8.8 4.6 6.4 4.2 2.2Z"
            fill="#FFE14D"
          />
          <circle cx="3.2" cy="2.3" r="0.85" fill="#6B4A1E" />
          <circle cx="10.6" cy="9.2" r="0.85" fill="#6B4A1E" />
        </svg>
      </button>

      {burst
        ? createPortal(
            <div className="egg-banana__layer" aria-hidden="true">
              <div
                key={burst.id}
                className="egg-banana__origin"
                style={{ left: burst.x, top: burst.y }}
              >
                <span className="egg-banana__flash" />
                <Ray angle={burst.angle} label={copy.rays} />
                <Ray angle={burst.angle + 180} label={copy.rays} />
              </div>
            </div>,
            document.body,
          )
        : null}

      {cardOpen
        ? createPortal(
            <div
              className="egg-banana__card"
              role="dialog"
              aria-modal="false"
              aria-labelledby={titleId}
              data-easter-card="banana"
            >
              <div className="egg-banana__card-head">
                <h2 id={titleId} className="egg-banana__card-title">
                  {copy.title}
                </h2>
                <button
                  ref={closeRef}
                  type="button"
                  className="egg-banana__close"
                  aria-label={copy.close}
                  onClick={closeCard}
                >
                  <span aria-hidden="true">×</span>
                </button>
              </div>
              <ul className="egg-banana__facts">
                {copy.facts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
