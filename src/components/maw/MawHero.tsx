import { useEffect, useRef, useState } from 'react';
import { EMAIL } from '../../data/contact';
import { useI18n } from '../../i18n/I18nProvider';
import { type Lang, MESSAGES } from '../../i18n/messages';
import { setMotionPaused } from '../../utils/live';
import { loadMawScripts } from './loadScript';
import './maw.css';
import { type MawRuntime, showStaticFallback, startMaw } from './mawRuntime';

const LOAD_TIMEOUT_MS = 6000;

/** Without JS the intro never runs: show everything. */
const NOSCRIPT_CSS =
  '<style>.maw[data-intro="pending"] :is(.maw-ch,.maw-t,.maw-reveal,.maw-arrow,.maw-cue-line){visibility:visible!important}</style>';

const textShown = (root: HTMLElement) => {
  const letter = root.querySelector('.maw-ch');
  return (
    Boolean(letter) &&
    getComputedStyle(letter as Element).visibility === 'visible'
  );
};

const LINE_A = ['G', 'A', 'B', 'R', 'I', 'E', 'L'];
const LINE_B = ['A', 'N', 'D', 'R', 'A', 'D', 'E'];

/**
 * The Maw hero: the live black hole, the farthest point of the trip home.
 * The runtime (WebGL, GSAP, camera) is started in an effect so prerendering
 * only ever sees the static markup. `data-intro="pending"` hides the text
 * until the intro builds (or the still frame shows).
 */
// The page is one linear trip: the bar holds only GA (back to #top), the
// language switch and the motion toggle; the single way down is the "Work ↓"
// cue. Smooth scrolling (and its reduced-motion opt-out) lives in tokens.css.
export function MawHero(_props: { reducedMotion: boolean }) {
  const { lang, t, setLang } = useI18n();
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtimeRef = useRef<MawRuntime | null>(null);
  const langRef = useRef<Lang>(lang);
  langRef.current = lang;

  const [paused, setPaused] = useState(false);
  // The visible strings follow `shownLang`, which trails `lang` during the swap.
  const [shownLang, setShownLang] = useState<Lang>(lang);
  const shownLangRef = useRef<Lang>(shownLang);
  const commitRef = useRef<(() => void) | null>(null);
  const shown = MESSAGES[shownLang];

  // The button in the bar stops the whole page, not only the hero.
  useEffect(() => setMotionPaused(paused), [paused]);

  // Start the runtime once the scripts are in; fall back to the still.
  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    // No WebGL2 (jsdom, old browsers): static text over the CSS poster.
    // No probe context is created; the page owns exactly one.
    if (typeof WebGL2RenderingContext === 'undefined') {
      showStaticFallback(root);
      return;
    }

    let cancelled = false;
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      showStaticFallback(root);
    }, LOAD_TIMEOUT_MS);

    loadMawScripts()
      .then(() => {
        if (cancelled || settled) return;
        settled = true;
        window.clearTimeout(timer);
        runtimeRef.current = startMaw({
          root,
          // On a slow line the CSS has shown the text by now (maw.css): bring
          // the scene in behind it, without a second entrance.
          skipIntro: textShown(root),
          canvas,
          lang: langRef.current,
          onPausedChange: setPaused,
        });
      })
      .catch(() => {
        if (cancelled || settled) return;
        settled = true;
        window.clearTimeout(timer);
        showStaticFallback(root);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      runtimeRef.current?.destroy();
      runtimeRef.current = null;
    };
  }, []);

  // Language pill.
  useEffect(() => {
    const rt = runtimeRef.current;
    rt?.setLang(lang, rt.canSwapAnimate());
  }, [lang]);

  // Text swap: slide out, re-render the strings, slide in. Instant when the
  // intro is not done, motion is reduced or there is no runtime.
  useEffect(() => {
    if (lang === shownLangRef.current) return;
    const rt = runtimeRef.current;
    if (!rt || !rt.canSwapAnimate()) {
      setShownLang(lang);
      return;
    }
    rt.swapText(() => {
      if (shownLangRef.current === lang) return Promise.resolve();
      return new Promise<void>((resolve) => {
        commitRef.current = resolve;
        setShownLang(lang);
      });
    });
  }, [lang]);

  useEffect(() => {
    shownLangRef.current = shownLang;
    commitRef.current?.();
    commitRef.current = null;
  }, [shownLang]);

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    runtimeRef.current?.setPaused(next);
  };

  const { role, stack } = shown.hero;

  return (
    <header id="top" className="maw" data-intro="pending" ref={rootRef}>
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: decorative canvas, never focusable */}
      <canvas className="maw-canvas" ref={canvasRef} aria-hidden="true" />

      <div className="maw-overlay">
        <div className="maw-bar">
          <nav className="maw-nav" aria-label={t.nav.label} data-quiet="nav">
            <a
              className="maw-ga maw-reveal"
              href="#top"
              aria-label="Gabriel Andrade"
            >
              <span className="maw-ga-t">GA</span>
            </a>
          </nav>
          <div className="maw-tools">
            <a className="maw-mail maw-reveal" href={`mailto:${EMAIL}`}>
              {t.nav.email}
            </a>
            <div
              className="maw-lang maw-reveal"
              role="group"
              aria-label={t.language.group}
            >
              <button
                type="button"
                className="maw-lb"
                data-lang="en"
                lang="en"
                aria-pressed={lang === 'en'}
                aria-label={t.language.en}
                onClick={() => setLang('en')}
              >
                <span className="maw-pill" aria-hidden="true" />
                EN
              </button>
              <button
                type="button"
                className="maw-lb"
                data-lang="pt"
                lang="pt-BR"
                aria-pressed={lang === 'pt'}
                aria-label={t.language.pt}
                onClick={() => setLang('pt')}
              >
                <span className="maw-pill" aria-hidden="true" />
                PT
              </button>
            </div>
            <button
              type="button"
              className="maw-pause maw-reveal"
              data-paused={paused}
              aria-label={paused ? t.hero.resume : t.hero.pause}
              onClick={togglePause}
            >
              <svg
                viewBox="0 0 20 20"
                width="20"
                height="20"
                aria-hidden="true"
                focusable="false"
              >
                <g className="maw-ic-pause">
                  <rect x="5.5" y="4.5" width="3" height="11" rx="0.5" />
                  <rect x="11.5" y="4.5" width="3" height="11" rx="0.5" />
                </g>
                <g className="maw-ic-play">
                  <path d="M6.5 4.5 15 10 6.5 15.5Z" />
                </g>
              </svg>
            </button>
          </div>
        </div>

        <h1 className="maw-name" aria-label="Gabriel Andrade">
          <span className="maw-nline maw-nline-a" aria-hidden="true">
            {LINE_A.map((c, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed letters
              <span className="maw-ch" key={i}>
                {c}
              </span>
            ))}
          </span>
          <span className="maw-nline maw-nline-b" aria-hidden="true">
            {LINE_B.map((c, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed letters
              <span className="maw-ch" key={i}>
                {c}
              </span>
            ))}
          </span>
        </h1>

        <div className="maw-meta" data-quiet="roles">
          <p className="maw-role maw-role-1">
            <span className="maw-mask">
              <span className="maw-t">{role}</span>
            </span>
          </p>
          <p className="maw-role maw-role-2">
            <span className="maw-mask">
              <span className="maw-t">{stack}</span>
            </span>
          </p>
          <a className="maw-cue" href="#work">
            <span className="maw-cue-in">
              <span className="maw-mask">
                <span className="maw-t">{shown.nav.work}</span>
              </span>
              <svg
                className="maw-arrow"
                viewBox="0 0 16 16"
                width="15"
                height="15"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M8 2.5v11M3 8.8 8 13.8l5-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="square"
                />
              </svg>
            </span>
            <span className="maw-cue-line" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static, trusted CSS */}
      <noscript dangerouslySetInnerHTML={{ __html: NOSCRIPT_CSS }} />
    </header>
  );
}
