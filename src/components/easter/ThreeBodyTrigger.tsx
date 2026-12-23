import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import './ThreeBodyTrigger.css';

const ThreeBodyModal = lazy(() => import('./ThreeBodyModal'));

export function ThreeBodyTrigger({ className = '' }: { className?: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Hand focus back to the trigger once the dialog has closed.
  useEffect(() => {
    if (wasOpen.current && !open) buttonRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`egg-3body-trigger ${className}`.trim()}
        data-easter="three-body"
        aria-label={t.eggs.threeBody.trigger}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <svg
          className="egg-3body-trigger__glyph"
          viewBox="0 0 18 18"
          width="18"
          height="18"
          aria-hidden="true"
          focusable="false"
        >
          <circle
            cx="9"
            cy="9"
            r="6.5"
            fill="none"
            stroke="rgba(243,235,216,0.28)"
            strokeWidth="0.75"
          />
          <circle cx="9" cy="2.5" r="1.5" fill="#FF7A1A" />
          <circle cx="14.6" cy="12.2" r="1.3" fill="#F3EBD8" />
          <circle cx="3.4" cy="12.2" r="1.1" fill="#FFB04A" />
        </svg>
      </button>
      {open ? (
        <Suspense fallback={null}>
          <ThreeBodyModal onClose={() => setOpen(false)} />
        </Suspense>
      ) : null}
    </>
  );
}
