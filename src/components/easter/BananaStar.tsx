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

/** Positron sparks: [angle in turns, phase in turns]. Each pair is two
 *  opposite flashes, like the back-to-back gamma rays. */
const SPARKS: Array<[number, number]> = [
  [0.08, 0],
  [0.58, 0],
  [0.3, 0.5],
  [0.8, 0.5],
];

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
  const cardRef = useRef<HTMLDivElement>(null);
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

  // The card never outstays its star: a press anywhere outside it (and the
  // trigger) or scrolling the star out of view closes it quietly, without
  // pulling focus or scroll back.
  useEffect(() => {
    if (!cardOpen) return;
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (buttonRef.current?.contains(target)) return;
      if (cardRef.current?.contains(target)) return;
      setCardOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);

    let io: IntersectionObserver | undefined;
    const star = buttonRef.current;
    if (star && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver((entries) => {
        if (entries.some((entry) => !entry.isIntersecting)) {
          setCardOpen(false);
        }
      });
      io.observe(star);
    }
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      io?.disconnect();
    };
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
        {/* Antimatter glow: a crisp pale halo plus tiny positron sparks that
            flash out in opposite pairs. Loops carry .amb (paused offscreen
            and in hidden tabs) and only run under no-preference. */}
        <span className="egg-banana__aura amb" aria-hidden="true" />
        <span className="egg-banana__sparks" aria-hidden="true">
          {SPARKS.map(([a, w]) => (
            <span
              key={a}
              className="egg-banana__spark amb"
              style={{ '--a': a, '--w': w } as CSSProperties}
            />
          ))}
        </span>
        <svg
          className="egg-banana__glyph"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
          focusable="false"
        >
          {/* Curved banana: stem up top, the body sweeping down to a brown
              tip, a pale ridge along the back and a deeper inner edge. */}
          <path
            d="M15.6 4.4C16.6 10.4 13 16.4 5 18.4C3.8 18.7 3.6 20.4 4.8 20.8C15.2 22.6 22.6 14.2 19.6 4.2C19.3 3.2 15.4 3.3 15.6 4.4Z"
            fill="#FFD93B"
            stroke="#A87A08"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
          <path
            d="M18.8 6.6C19.6 12.8 15.8 18.4 8.6 20.4"
            fill="none"
            stroke="#FFF3A6"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M16.4 6.4C16.8 11.6 13.6 16.2 7.2 18.6"
            fill="none"
            stroke="#D9A514"
            strokeWidth="0.8"
            strokeLinecap="round"
            opacity="0.8"
          />
          <path
            d="M17.6 4L18.6 1.2"
            stroke="#9C8A3A"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="4.4" cy="19.7" r="1.1" fill="#7A5A24" />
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
              ref={cardRef}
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
