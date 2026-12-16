(function () {
  'use strict';

  var STORE_KEY = 'ga-lang';
  var DICT = {
    en: {
      work: 'Work', experience: 'Experience', contact: 'Contact',
      r1: 'Senior Full Stack Engineer',
      r2: 'AI agents in production',
      r3: 'React, TypeScript, Next.js, Python',
      pause: 'Pause motion', resume: 'Resume motion',
      navLabel: 'Primary', langLabel: 'Language'
    },
    pt: {
      work: 'Trabalhos', experience: 'Experiência', contact: 'Contato',
      r1: 'Engenheiro Full Stack Sênior',
      r2: 'Agentes de IA em produção',
      r3: 'React, TypeScript, Next.js, Python',
      pause: 'Pausar movimento', resume: 'Retomar movimento',
      navLabel: 'Principal', langLabel: 'Idioma'
    }
  };

  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var lang = 'en';
  var paused = false;
  var intro = null;
  var swap = null;
  var introDone = false;

  var els = {
    chA: $$('.nline-a .ch'),
    chB: $$('.nline-b .ch'),
    roles: $$('.role .t'),
    cueT: $('.cue .t'),
    cueLine: $('.cue-line'),
    arrow: $('.arrow'),
    ga: $('.ga-t'),
    navT: $$('.nl .t'),
    lang: $('.lang'),
    pause: $('#pause'),
    swapTs: $$('.nl .t, .role .t, .cue .t'),
    pills: $$('.lb .pill'),
    langBtns: $$('.lb'),
    nav: $('.nav')
  };

  /* ---------- language ---------- */
  function readInitialLang() {
    var q = null;
    try { q = new URLSearchParams(window.location.search).get('lang'); } catch (e) {}
    if (q === 'en' || q === 'pt') return q;
    try {
      var s = window.localStorage.getItem(STORE_KEY);
      if (s === 'en' || s === 'pt') return s;
    } catch (e) {}
    var nl = (navigator.language || '').toLowerCase();
    return nl.indexOf('pt') === 0 ? 'pt' : 'en';
  }

  function setText(el, l) {
    var v = DICT[l][el.getAttribute('data-i')];
    if (v != null && el.textContent !== v) el.textContent = v;
  }

  function applyAllText(l) {
    els.swapTs.forEach(function (el) { setText(el, l); });
    var d = DICT[l];
    if (els.nav) els.nav.setAttribute('aria-label', d.navLabel);
    if (els.lang) els.lang.setAttribute('aria-label', d.langLabel);
    updatePauseLabel();
  }

  function updatePills(animate) {
    els.langBtns.forEach(function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var pill = $('.pill', b);
      var to = { opacity: on ? 1 : 0, scale: on ? 1 : 0.7 };
      if (animate) {
        gsap.to(pill, { opacity: to.opacity, scale: to.scale, duration: 0.3, ease: 'power3.out', overwrite: 'auto' });
      } else {
        gsap.set(pill, to);
      }
    });
  }

  function setLang(next, opts) {
    if (next !== 'en' && next !== 'pt') return;
    var animate = !!(opts && opts.animate);
    var changed = next !== lang;
    lang = next;
    try { window.localStorage.setItem(STORE_KEY, lang); } catch (e) {}
    root.setAttribute('lang', lang);
    updatePills(animate);
    if (!changed && !(opts && opts.force)) return;

    if (swap) { swap.kill(); swap = null; }

    // do not fight the intro for the same elements
    if (intro && !introDone && intro.progress() < 1) animate = false;

    var d = DICT[lang];
    if (els.nav) els.nav.setAttribute('aria-label', d.navLabel);
    if (els.lang) els.lang.setAttribute('aria-label', d.langLabel);
    updatePauseLabel();

    if (!animate) {
      applyAllText(lang);
      if (introDone) gsap.set(els.swapTs, { clearProps: 'transform' });
      return;
    }

    swap = gsap.timeline({
      onComplete: function () {
        swap = null;
        gsap.set(els.swapTs, { clearProps: 'transform' });
      }
    });
    els.swapTs.forEach(function (el, i) {
      var at = i * 0.03;
      var cur = gsap.getProperty(el, 'yPercent') || 0;
      if (cur >= 100) {
        // already hidden below from an interrupted swap
        setText(el, lang);
        swap.to(el, { yPercent: 0, duration: 0.22, ease: 'power3.out' }, at + 0.06);
        return;
      }
      swap.to(el, { yPercent: -115, duration: 0.13, ease: 'power2.in' }, at);
      swap.call(function () { setText(el, lang); }, null, at + 0.13);
      swap.fromTo(el, { yPercent: 115 }, { yPercent: 0, duration: 0.22, ease: 'power3.out', immediateRender: false }, at + 0.13);
    });
  }

  /* ---------- pause ---------- */
  function updatePauseLabel() {
    var d = DICT[lang];
    els.pause.setAttribute('aria-label', paused ? d.resume : d.pause);
  }

  function setPaused(p, opts) {
    paused = !!p;
    var animate = !(opts && opts.animate === false);
    els.pause.setAttribute('aria-pressed', paused ? 'true' : 'false');
    updatePauseLabel();
    var gp = $('.ic-pause', els.pause);
    var gl = $('.ic-play', els.pause);
    var show = paused ? gl : gp;
    var hide = paused ? gp : gl;
    if (!animate) {
      gsap.set(show, { opacity: 1, scale: 1, rotation: 0, transformOrigin: '50% 50%' });
      gsap.set(hide, { opacity: 0, scale: 0.4, rotation: paused ? 40 : -40, transformOrigin: '50% 50%' });
      return;
    }
    gsap.to(hide, { opacity: 0, scale: 0.4, rotation: paused ? 40 : -40, transformOrigin: '50% 50%', duration: 0.2, ease: 'power2.in', overwrite: 'auto' });
    gsap.fromTo(show, { opacity: 0, scale: 0.4, rotation: paused ? -40 : 40, transformOrigin: '50% 50%' },
      { opacity: 1, scale: 1, rotation: 0, duration: 0.35, ease: 'back.out(2)', delay: 0.05, overwrite: 'auto' });
  }

  /* ---------- intro ---------- */
  function resetCam() {
    if (window.MAW && MAW.cam) {
      MAW.cam.zoom = 1; MAW.cam.el = 0; MAW.cam.az = 0;
    }
  }

  function buildIntro() {
    if (intro) { intro.kill(); intro = null; }
    introDone = false;
    var hasCam = window.MAW && MAW.cam;

    // hidden start state (set immediately, then drop the CSS hiding class)
    gsap.set(els.chA.concat(els.chB), { yPercent: 115, rotation: 7, skewX: -12, scaleX: 0.55 });
    gsap.set(els.roles.concat([els.cueT]), { yPercent: 115 });
    gsap.set(els.navT, { yPercent: -135 }); gsap.set(els.ga, { yPercent: -240 });
    gsap.set(els.cueLine, { scaleX: 0 });
    gsap.set(els.arrow, { opacity: 0, x: -10 });
    gsap.set([els.lang, els.pause], { autoAlpha: 0, scale: 0.8 });
    if (hasCam) { MAW.cam.zoom = 0.86; MAW.cam.el = 7; MAW.cam.az = -7; }
    root.classList.remove('no-motion-yet');

    var tl = gsap.timeline({
      paused: true,
      onComplete: function () { introDone = true; finishClear(); }
    });

    if (hasCam) {
      tl.to(MAW.cam, { zoom: 1, duration: 3.2, ease: 'expo.out' }, 0);
      tl.to(MAW.cam, { el: 0, duration: 3.2, ease: 'power4.out' }, 0);
      tl.to(MAW.cam, { az: 0, duration: 3.2, ease: 'power4.out' }, 0);
    }

    var letterTo = { yPercent: 0, rotation: 0, skewX: 0, scaleX: 1, duration: 1.05, ease: 'expo.out', clearProps: 'transform' };
    tl.to(els.chA, Object.assign({ stagger: 0.045 }, letterTo), 0.1);
    tl.to(els.chB, Object.assign({ stagger: { each: 0.045, from: 'end' } }, letterTo), 0.35);

    tl.to(els.roles, { yPercent: 0, duration: 0.85, ease: 'power4.out', stagger: 0.1, clearProps: 'transform' }, 1.15);
    tl.to(els.cueT, { yPercent: 0, duration: 0.8, ease: 'power4.out', clearProps: 'transform' }, 1.5);
    tl.to(els.arrow, { opacity: 1, x: 0, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity' }, 1.65);
    tl.to(els.cueLine, { scaleX: 1, duration: 0.8, ease: 'expo.inOut', clearProps: 'transform' }, 1.75);

    tl.to(els.navT.concat([els.ga]), { yPercent: 0, duration: 0.7, ease: 'power4.out', stagger: 0.06, clearProps: 'transform' }, 1.7);
    tl.to([els.lang, els.pause], { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'power3.out', stagger: 0.08, clearProps: 'transform,opacity,visibility' }, 2.2);

    intro = tl;
    return tl;
  }

  function finishClear() {
    gsap.set(els.chA.concat(els.chB, els.roles, els.navT, [els.cueT, els.ga, els.cueLine, els.arrow, els.lang, els.pause]),
      { clearProps: 'transform,opacity,visibility' });
  }

  function showStatic() {
    if (intro) { intro.kill(); intro = null; }
    if (swap) { swap.kill(); swap = null; }
    introDone = true;
    gsap.set(els.chA.concat(els.chB, els.roles, els.navT, els.swapTs, [els.cueT, els.ga, els.cueLine, els.arrow, els.lang, els.pause]),
      { clearProps: 'transform,opacity,visibility' });
    applyAllText(lang);
    resetCam();
    root.classList.remove('no-motion-yet');
    updatePills(false);
    setPaused(paused, { animate: false });
  }

  /* ---------- wiring ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) e.preventDefault();
  });

  els.langBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      setLang(b.getAttribute('data-lang'), { animate: true });
    });
  });

  els.pause.addEventListener('click', function () {
    var next = !paused;
    setPaused(next);
    if (window.MAW && MAW.setPaused) MAW.setPaused(next);
  });

  // initial state, no animation, nothing stored
  lang = readInitialLang();
  root.setAttribute('lang', lang);
  applyAllText(lang);
  updatePills(false);
  setPaused(false, { animate: false });

  window.UI = {
    buildIntro: buildIntro,
    showStatic: showStatic,
    setLang: setLang,
    setPaused: setPaused,
    get lang() { return lang; },
    get paused() { return paused; }
  };
})();
