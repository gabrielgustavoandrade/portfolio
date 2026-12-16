/* Loop, camera spring, pointer, adaptive resolution and the ?capture=1 hook. */
(function () {
  'use strict';
  var MAW = window.MAW, UI = window.UI, gsap = window.gsap;
  var q = new URLSearchParams(location.search), capture = q.has('capture');
  var canvas = document.getElementById('maw'), root = document.documentElement;
  if (capture) root.classList.add('capture');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var coarse = window.matchMedia('(pointer: coarse)').matches;

  var ok = false;
  try { ok = MAW.init(canvas, { preserve: capture }); } catch (e) { console.error(e); }
  if (!ok) {   // a failed context stays opaque black, so swap the canvas: the CSS poster shows through the clean one
    root.classList.add('no-webgl'); MAW.ready = Promise.resolve();
    var clean = canvas.cloneNode(false); canvas.replaceWith(clean); canvas = clean;
  }

  /* ---------- camera: spring toward the pointer offset, plus a slow idle drift ---------- */
  var cam = { az: 0, el: 0, vaz: 0, vel: 0, taz: 0, tel: 0 }, simT = 0, held = false, sx = 0, sy = 0, hx = 0, hy = 0;
  function soft(v, m) { return m * Math.tanh(v / m); }
  function spring(dt) {
    var n = Math.max(1, Math.ceil(dt / .008)), h = dt / n, k = held ? 90 : 26, c = held ? 17 : 6.4;   // releases with one soft overshoot
    for (var i = 0; i < n; i++) {
      cam.vaz += (k * (cam.taz - cam.az) - c * cam.vaz) * h; cam.az += cam.vaz * h;
      cam.vel += (k * (cam.tel - cam.el) - c * cam.vel) * h; cam.el += cam.vel * h;
    }
    if (!held && Math.abs(cam.taz - cam.az) + Math.abs(cam.tel - cam.el) + (Math.abs(cam.vaz) + Math.abs(cam.vel)) * .2 < .012) { cam.az = cam.taz; cam.el = cam.tel; cam.vaz = cam.vel = 0; }
  }
  function restTarget() { cam.taz = hx; cam.tel = hy; }
  function drift(t) { return [2.6 * Math.sin(t * 2 * Math.PI / 44), .9 * Math.sin(t * 2 * Math.PI / 29)]; }

  function grab(x, y) { held = true; sx = x; sy = y; root.classList.add('is-dragging'); kick(); }
  function pull(x, y) { var m = Math.min(window.innerWidth, window.innerHeight); cam.taz = soft(-(x - sx) / m * 16, 6); cam.tel = soft((y - sy) / m * 14, 4.5); kick(); }
  window.addEventListener('pointerdown', function (e) {
    if (e.target.closest && e.target.closest('a,button')) return;
    grab(e.clientX, e.clientY);
  });
  window.addEventListener('pointermove', function (e) {
    var w = window.innerWidth, h = window.innerHeight;
    if (held) {
      pull(e.clientX, e.clientY);
    } else if (e.pointerType === 'mouse' && !reduce.matches) {
      hx = -(e.clientX / w - .5) * 3.2; hy = (e.clientY / h - .5) * 1.8; if (!MAW.paused) restTarget();
    }
  });
  function release() { if (!held) return; held = false; root.classList.remove('is-dragging'); if (MAW.paused) { hx = hy = 0; } restTarget(); kick(); }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('blur', release);
  document.addEventListener('pointerleave', function () { hx = hy = 0; restTarget(); });

  /* ---------- size and resolution ---------- */
  var scale = 1, maxScale = 1, dpr = 1;
  function pickScale() {
    dpr = Math.min(window.devicePixelRatio || 1, capture ? 3 : 2);   // capture may render true 3x stills
    if (q.has('scale')) return +q.get('scale');
    if (capture) return 1;
    return coarse || window.innerWidth < 900 ? .62 : (dpr > 1.5 ? .62 : 1);
  }
  function fit() {
    var r = canvas.getBoundingClientRect();
    MAW.resize(r.width, r.height, dpr, scale);
    measure();
  }
  function measure() {   // sky is dimmed under small text only; the text itself is never touched
    var rects = [], o = canvas.getBoundingClientRect();
    [['[data-quiet="roles"]', .62], ['[data-quiet="nav"]', .5], ['.nline-a', .34], ['.nline-b', .34]].forEach(function (d) {
      var el = document.querySelector(d[0]); if (!el) return; var r = el.getBoundingClientRect();
      rects.push({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, k: d[1] });
    });
    MAW.rects = rects;
  }
  MAW.measure = measure;
  window.addEventListener('resize', function () { dpr = Math.min(window.devicePixelRatio || 1, capture ? 3 : 2); if (ok) { fit(); kick(); } });

  function frame(dt, moving) {
    if (moving) simT += dt;
    spring(dt);
    var d = drift(simT);
    if (ok) MAW.render(simT, cam.az + d[0], cam.el + d[1], dt);
  }

  /* ---------- real-time loop ---------- */
  var raf = 0, last = 0, acc = [], settle = 0;
  function adapt(ms) {     // trade scene resolution for frame rate, with hysteresis
    if (q.has('scale') || document.hidden) return;
    acc.push(ms); if (acc.length < 24) return;
    var m = acc.sort(function (a, b) { return a - b; })[12]; acc = [];
    if (m > 21 && scale > .42) { scale = Math.max(.42, scale * (m > 34 ? .72 : .86)); maxScale = scale; fit(); }
  }
  function busy() { return held || MAW.fading() || Math.abs(cam.taz - cam.az) + Math.abs(cam.tel - cam.el) + Math.abs(cam.vaz) + Math.abs(cam.vel) > .01; }
  function tick(now) {
    raf = 0;
    var ms = last ? now - last : 16.7; last = now;
    var dt = Math.min(.05, ms / 1000);
    frame(dt, !MAW.paused);
    if (!MAW.paused) { adapt(ms); kick(); }
    else if (busy()) kick();
    else last = 0;
  }
  function kick() { if (!capture && !raf && !document.hidden) raf = requestAnimationFrame(tick); }
  document.addEventListener('visibilitychange', function () { last = 0; kick(); });
  MAW.onPause = function (p) { if (!p && reduce.matches && scale === 1) { scale = pickScale(); if (ok) fit(); } if (p) { hx = hy = 0; restTarget(); } last = 0; kick(); };
  MAW.onRestore = function () { if (ok) { fit(); kick(); } };

  /* ---------- start ---------- */
  scale = pickScale();
  if (ok) fit();
  var fonts = document.fonts && document.fonts.load ? document.fonts.load('900 64px Archivo').catch(function () {}) : Promise.resolve();

  if (capture) {
    // Deterministic stepping: nothing below reads the clock.
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.remove(gsap.updateRoot);
    var T = 0, t0 = gsap.ticker.time;
    gsap.updateRoot(t0);
    var tl = UI.buildIntro();
    window.sceneReady = false;
    var ready = Promise.all([MAW.ready, fonts]).then(function () {
      if (ok) { fit(); MAW.snapFades(); } tl.play(0); gsap.updateRoot(t0); frame(0, false); MAW.finish();
      window.sceneReady = ok;   // stays false on the poster fallback
    });
    // Absolute time: the same t (and __maw.script) always gives the same frame. The spring is replayed in fixed
    // steps, so going backwards restarts from zero. Do not mix with step() on one page load.
    // __maw.script(t) may return the finger position [x, y] in CSS px, or null when it is up.
    var H = 1 / 120, N = 0;
    window.renderAt = function (t) {
      var n = Math.round(t / H), script = window.__maw.script;
      if (n < N) { N = 0; held = false; root.classList.remove('is-dragging'); hx = hy = 0; for (var k in cam) cam[k] = 0; }
      while (N < n) {
        N++;
        var p = script && script(N * H);
        if (p) { if (!held) grab(p[0], p[1]); pull(p[0], p[1]); } else if (held) release();
        spring(H);
      }
      T = simT = t;
      tl.pause(); tl.totalTime(Math.min(t, tl.duration()), true);
      var d = drift(t);
      if (ok) MAW.render(t, cam.az + d[0], cam.el + d[1], 0);
      MAW.finish();
    };
    window.__maw = {
      ready: ready,
      webgl: ok,              // false = poster fallback, do not record
      hdr: ok && MAW.isHDR(),  // false = RGBA8 buffers
      get time() { return T; },
      step: function (dt) { dt = +dt || 0; T += dt; gsap.updateRoot(t0 + T); frame(dt, !MAW.paused); MAW.finish(); return T; }
    };
    return;
  }

  if (reduce.matches) {     // still frame, settled composition; the button can still start the motion
    UI.showStatic(); UI.setPaused(true); MAW.paused = true; scale = 1; if (ok) fit();   // one frame, so full resolution
    simT = 6; if (ok) frame(0, false);
    if (ok) MAW.ready.then(function () { fit(); MAW.snapFades(); frame(0, false); });
    fonts.then(measure);
    return;
  }
  var intro = UI.buildIntro();
  kick();
  Promise.race([fonts, new Promise(function (r) { gsap.delayedCall(.9, r); })]).then(function () { measure(); intro.play(0); });
})();
