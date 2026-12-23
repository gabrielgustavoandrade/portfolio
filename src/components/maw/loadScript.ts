/**
 * Sequential, de-duplicated loader for the Maw runtime scripts. React
 * StrictMode runs effects twice in dev, so a script that is already on the
 * page (loaded or loading) is reused, never injected again.
 */

const pending = new Map<string, Promise<void>>();

export function loadScript(src: string): Promise<void> {
  const known = pending.get(src);
  if (known) return known;

  const promise = new Promise<void>((resolve, reject) => {
    let script = document.querySelector<HTMLScriptElement>(
      `script[data-maw-src="${src}"]`,
    );
    if (script?.dataset.state === 'loaded') {
      resolve();
      return;
    }
    if (script?.dataset.state === 'error') {
      script.remove();
      script = null;
    }
    const el = script ?? document.createElement('script');
    el.addEventListener('load', () => {
      el.dataset.state = 'loaded';
      resolve();
    });
    el.addEventListener('error', () => {
      el.dataset.state = 'error';
      reject(new Error(`maw: failed to load ${src}`));
    });
    if (!script) {
      el.src = src;
      el.async = false;
      el.dataset.mawSrc = src;
      el.dataset.state = 'loading';
      document.head.appendChild(el);
    }
  });

  pending.set(src, promise);
  promise.catch(() => pending.delete(src));
  return promise;
}

/** gsap, then the shaders, then the engine. Resolves at once if they exist. */
export async function loadMawScripts(): Promise<void> {
  if (!window.gsap) await loadScript('/maw/vendor/gsap.min.js');
  if (!window.MAW_SHADERS && !window.MAW) await loadScript('/maw/shaders.js');
  if (!window.MAW) await loadScript('/maw/maw.js');
}
