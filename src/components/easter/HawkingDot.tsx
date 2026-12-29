import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import './HawkingDot.css';

const REVEAL_AT = 5;
const EDGE = 18;
const LINE_MAX = 320;
/** Left edge of the dot inside the 44px button. */
const DOT_OFFSET = 19;

export function HawkingDot({ className = '' }: { className?: string }) {
  const { t } = useI18n();
  const [taps, setTaps] = useState(0);
  const [shift, setShift] = useState(0);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const revealed = taps >= REVEAL_AT;
  // Taps 1-4 visibly "charge" the dot (bigger, hotter glow) before tap 5
  // reveals the line, so the dot reads as alive and worth one more tap.
  const charge = Math.min(taps, REVEAL_AT);

  // Another tap, Escape or a press anywhere else puts it away.
  useEffect(() => {
    if (!revealed) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTaps(0);
    };
    const onPress = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setTaps(0);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPress);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPress);
    };
  }, [revealed]);

  // Keep the revealed line inside the viewport wherever the dot sits.
  useEffect(() => {
    if (!revealed) return;
    const place = () => {
      const wrap = wrapRef.current;
      if (!wrap) return;
      const vw = document.documentElement.clientWidth;
      const width = Math.min(LINE_MAX, vw - 2 * EDGE);
      const left = wrap.getBoundingClientRect().left + DOT_OFFSET;
      const clamped = Math.min(Math.max(left, EDGE), vw - EDGE - width);
      setShift(clamped - left);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [revealed]);

  return (
    <span ref={wrapRef} className={`egg-hawking ${className}`.trim()}>
      <button
        type="button"
        className="egg-hawking__button"
        data-easter="hawking"
        aria-label={t.eggs.hawking.trigger}
        data-charge={charge}
        style={{ '--charge': charge / REVEAL_AT } as CSSProperties}
        onClick={() => setTaps((n) => (n >= REVEAL_AT ? 0 : n + 1))}
      >
        {taps > 0 && taps < REVEAL_AT ? (
          <span key={taps} className="egg-hawking__ring" aria-hidden="true" />
        ) : null}
        <span className="egg-hawking__dot" aria-hidden="true" />
      </button>
      {revealed ? (
        <p
          className="egg-hawking__line"
          data-easter-line="hawking"
          role="status"
          aria-live="polite"
          style={{ '--shift': `${shift}px` } as CSSProperties}
        >
          {t.eggs.hawking.line}
        </p>
      ) : null}
    </span>
  );
}
