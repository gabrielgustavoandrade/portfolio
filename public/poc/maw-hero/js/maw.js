/* Maw engine: geodesic lookup tables, WebGL2 passes, scene layout. No dependencies. */
(function () {
  'use strict';
  var S = window.MAW_SHADERS, PI = Math.PI, BC = 1.5 * Math.sqrt(3), RAD = PI / 180;

  var MAW = window.MAW = {
    cam: { zoom: 1, el: 0, az: 0, glow: 1 },   // offsets tweened by the intro timeline
    paused: false, onPause: null,
    setPaused: function (v) { MAW.paused = !!v; if (MAW.onPause) MAW.onPause(MAW.paused); }
  };

  var dbg = /[?&]debug/.test(location.search), T0 = performance.now();
  function log(m) { if (dbg) { if (gl) gl.finish(); console.log('maw ' + Math.round(performance.now() - T0) + 'ms ' + m); } }

  /* ---------- small vector kit ---------- */
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mad(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function scl(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }

  /* ---------- scene layout, in shadow radii from the hole (unlensed positions) ---------- */
  // gal: cell, x, y, half-size, roll (deg), squash, gain, near (0 = far, full lensing; 1 = nearer, gentle bend)
  // tide: the galaxy being pulled into the hole. Its core is `at` (or, with `hang`, hung from the last name line so it stays clear of the
  // text: px from the right edge and below the name, on a 390 px page). `via` are the stream's way points, [x, y, depth toward the viewer].
  var LAYOUT = {
    phone: {
      cy: .455, shadow: .3, shadowH: .165, skyK: 1, outer: 8.25, dust: 1.05, shadowBy: 'w', incl: 6.8, roll: 8, lensK: .31, earthK: .085, milky: [-34, -10, 24],
      earth: { x: 1.80, y: -3.95, r: 1.15, lon: -62, lat: 14, tilt: -18, follow: .65 },   // follow: share of the camera swing it ignores, so it never slides behind the galaxy
      gal: [
        [0, -.17, .22, .44, 24, 1, 1.4, 0], [1, 1.20, 1.80, .46, -24, 1, 1.0, 1], [4, .9, 2.9, .30, 0, 1, 1.0, 0],
        [6, -1.5, 2.6, .30, -40, 1, .8, 1], [5, -1.6, -3.5, .16, 80, 1, .7, 1], [6, 1.2, .5, .14, 60, 1, .8, 0]
      ],
      tide: { hang: [79, 37], at: [.98, -2.6], size: .62, roll: 24, squash: .62, flip: 1, spin: 1, phase: 200, wide: 1, gain: 1.5, z: -.5,
        via: [[.40, .16, -.4, 1], [1.49, -1.95, 0, .5], [1.49, -1.30, .5], [1.24, -.66, .9], [.78, -.32, 1.3], [.10, -.33, 1.5], [-.66, -.42, 1.5]] }
    },
    desk: {
      cy: .5, shadow: .19, skyK: 1, outer: 8.25, dust: 1.2, shadowBy: 'h', incl: 6.8, roll: 8, lensK: .72, earthK: .08, milky: [-34, 17, 24],
      earth: { x: 3.85, y: .72, r: 1.2, lon: -62, lat: 14, tilt: -18 },
      gal: [
        [0, .36, .42, .92, 24, 1, 1.35, 0], [1, -3.15, 1.02, .42, -16, 1, .8, 1], [4, -2.0, 1.6, .5, 0, 1, 1.0, 0], [5, -4.3, 1.0, .26, 30, 1, .9, 1],
        [6, .3, -2.25, .42, -14, 1, .8, 1], [6, -1.1, .9, .2, 10, 1, .8, 0]
      ],
      tide: { at: [3.05, -.98], size: .72, roll: -20, squash: .6, flip: -1, spin: -1, phase: 20, wide: 1.15, gain: 1.4, z: -.5,
        via: [[-.55, -.22, -.4, 1], [1.95, -1.20, 0], [1.45, -.84, .5], [1.0, -.42, 1.1], [.40, -.32, 1.5], [-.40, -.41, 1.5]] }
    }
  };
  var CELLS = [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .25, .25], [.75, .5, .25, .25], [.5, .75, .25, .25], [.75, .75, .25, .25]];
  MAW.LAYOUT = LAYOUT;

  /* ---------- geodesics: u'' = -u + 3/2 u^2 with u = Rs/r, integrated once per impact parameter ---------- */
  var D = 18;                                   // camera distance in Rs
  var BMAX = .97 * D / Math.sqrt(1 - 1 / D);
  function cb(x) { return Math.sign(x) * Math.cbrt(Math.abs(x)); }
  function bOf(x) { var s0 = cb(-BC), s1 = cb(BMAX - BC), s = s0 + (s1 - s0) * x; return BC + s * s * s; }
  function trace(b, dphi, out, n, off) {
    var u0 = 1 / D, u = u0, v = Math.sqrt(Math.max(0, 1 / (b * b) - u0 * u0 * (1 - u0))), end = -1, dead = 0;
    for (var i = 0; i < n; i++) {
      if (out) out[off + i] = dead || u;
      if (dead) { if (!out) break; continue; }
      var f = function (x) { return -x + 1.5 * x * x; };
      var k1 = v, l1 = f(u), k2 = v + .5 * dphi * l1, l2 = f(u + .5 * dphi * k1), k3 = v + .5 * dphi * l2, l3 = f(u + .5 * dphi * k2), k4 = v + dphi * l3, l4 = f(u + dphi * k3);
      var nu = u + dphi / 6 * (k1 + 2 * k2 + 2 * k3 + k4), nv = v + dphi / 6 * (l1 + 2 * l2 + 2 * l3 + l4);
      if (nu <= 0 && end < 0) end = (i + u / (u - nu)) * dphi;
      if (nu > 1.1) dead = 1.1; else if (nu < -.12) dead = -.12;
      u = nu; v = nv;
    }
    return end;
  }
  function buildLUTs() {
    var N = 512, orbit = new Float32Array(N * N), dphi = 3 * PI / (N - 1), j;
    for (j = 0; j < N; j++) trace(Math.max(1e-3, bOf(j / (N - 1))), dphi, orbit, N, j * N);
    var M = 2048, bend = new Float32Array(M), last = 0;
    for (j = M - 1; j >= 0; j--) {
      var b = bOf(j / (M - 1));
      if (b > BC) { var e = trace(b, .02, null, 900, 0); if (e > 0) last = e; }
      bend[j] = last;
    }
    return { orbit: orbit, N: N, bend: bend, M: M };
  }
  /* Planck spectrum -> CIE 1931 (Wyman fit) -> linear sRGB, normalised to its brightest channel */
  function buildRamp() {
    var n = 256, a = new Float32Array(n * 4);
    function g(x, m, s1, s2) { var t = (x - m) / (x < m ? s1 : s2); return Math.exp(-.5 * t * t); }
    for (var i = 0; i < n; i++) {
      var T = 1000 + 15000 * i / (n - 1), X = 0, Y = 0, Z = 0;
      for (var l = 380; l <= 780; l += 5) {
        var p = 1 / (Math.pow(l / 500, 5) * (Math.exp(1.4388e7 / (l * T)) - 1));
        X += p * (1.056 * g(l, 599.8, 37.9, 31) + .362 * g(l, 442, 16, 26.7) - .065 * g(l, 501.1, 20.4, 26.2));
        Y += p * (.821 * g(l, 568.8, 46.9, 40.5) + .286 * g(l, 530.9, 16.3, 31.1));
        Z += p * (1.217 * g(l, 437, 11.8, 36) + .681 * g(l, 459, 26, 13.8));
      }
      var r = Math.max(0, 3.2406 * X - 1.5372 * Y - .4986 * Z), q = Math.max(0, -.9689 * X + 1.8758 * Y + .0415 * Z), b = Math.max(0, .0557 * X - .204 * Y + 1.057 * Z);
      var m = Math.max(r, q, b); a[i * 4] = r / m; a[i * 4 + 1] = q / m; a[i * 4 + 2] = b / m; a[i * 4 + 3] = 1;
    }
    return a;
  }

  /* ---------- GL plumbing ---------- */
  var gl, prog = {}, tex = {}, quad, rt = null, chain = [], half = true, canvas, opt, size = { w: 0, h: 0, sw: 0, sh: 0 };
  function compile(name, fs, vs, attrs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs || S.VERT], [gl.FRAGMENT_SHADER, fs]].forEach(function (d) {
      var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(name + ': ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    (attrs || ['p']).forEach(function (a, i) { gl.bindAttribLocation(p, i, a); }); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(name + ': ' + gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[nm] = gl.getUniformLocation(p, nm); }
    prog[name] = { p: p, u: u };
  }
  function mkTex(w, h, ifmt, fmt, type, data, filt, wrap) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE);
    return t;
  }
  function mkRT(w, h) {
    var t = half ? mkTex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR) : mkTex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR);
    var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t: t, f: f, w: w, h: h };
  }
  function rmRT(r) { if (r) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); } }
  function use(name) { gl.useProgram(prog[name].p); return prog[name].u; }
  function bind(u, name, unit, t) { if (!u[name]) return; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[name], unit); }
  function draw(target, w, h) { gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  function setup() {
    half = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    if (half) { var probe = mkRT(4, 4); half = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; rmRT(probe); }
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ['BAKE', 'SCENE', 'DOWN', 'UP', 'COMP'].forEach(function (n) { compile(n, S[n]); log('compiled ' + n); });
    compile('GAL', S.GAL[1], S.GAL[0]); compile('GAS', S.GAS[1], S.GAS[0]); compile('STAR', S.STAR[1], S.STAR[0], ['a', 'k']);
    buildTide(); log('tide');

    var L = MAW._lut || (MAW._lut = buildLUTs());
    log('luts');
    tex.orbit = mkTex(L.N, L.N, gl.R32F, gl.RED, gl.FLOAT, L.orbit, gl.NEAREST);
    tex.bend = mkTex(L.M, 1, gl.R32F, gl.RED, gl.FLOAT, L.bend, gl.NEAREST);
    tex.ramp = mkTex(256, 1, gl.RGBA16F, gl.RGBA, gl.FLOAT, buildRamp(), gl.LINEAR);

    var bw = 1024, bh = 2048;                     // the fine detail is radial
    tex.turb = mkTex(bw, bh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR, gl.REPEAT);
    var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.turb, 0);
    use('BAKE'); draw(f, bw, bh); gl.deleteFramebuffer(f); log('turbulence baked');
    gl.bindTexture(gl.TEXTURE_2D, tex.turb); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); aniso(8);

    var black = new Uint8Array([0, 0, 0, 255]);
    ['milky', 'atlas', 'day', 'night', 'cs'].forEach(function (k) { tex[k] = mkTex(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, black, gl.LINEAR); });
  }
  /* ---------- the pulled galaxy: two strips of triangles and one list of points, built once ---------- */
  var tide = {};
  function grid(nx, ny, x0) {   // nx by ny cells over [x0, 1] x [-1, 1], as one triangle list
    var o = [], c = [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]];
    for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) c.forEach(function (d) { o.push(x0 + (1 - x0) * (i + d[0]) / nx, -1 + 2 * (j + d[1]) / ny); });
    return new Float32Array(o);
  }
  function mesh(data, sizes) {
    var v = gl.createVertexArray(), n = sizes.reduce(function (a, b) { return a + b; }), off = 0;
    gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    sizes.forEach(function (s, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, n * 4, off * 4); off += s; });
    gl.bindVertexArray(null); return { v: v, n: data.length / n };
  }
  function buildTide() {
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, st = [];
    [[3200, 0], [160, 1], [700, 2]].forEach(function (g) { for (var i = 0; i < g[0]; i++) st.push(rnd(), rnd(), rnd(), rnd(), g[1]); });
    tide.gal = mesh(grid(24, 24, -1), [2]); tide.gas = mesh(grid(128, 2, 0), [2]); tide.star = mesh(new Float32Array(st), [4, 1]);
  }
  // Centre line of the stream: Catmull-Rom through the way points, 65 evenly spaced samples. The camera swing moves each point by its depth.
  function tidePath(g, s, A, E) {
    var at = g.at, nm = MAW.rects[3], f = size.cssW / 390;
    if (g.hang && nm) at = [(size.cssW / 2 - g.hang[0] * f) / s, (MAW.layout().cy * size.cssH - nm.y - nm.h - g.hang[1]) / s];
    var pts = [[at[0], at[1], g.z]].concat(g.via.map(function (v) {   // 4th value: 1 = relative to the core, .5 = halfway up from it
      return v[3] === 1 ? [at[0] + v[0], at[1] + v[1], v[2]] : v[3] ? [v[0], at[1] + (g.via[2][1] - at[1]) * v[3], v[2]] : v;
    })).map(function (p) { return [p[0] * Math.cos(A) - p[2] * Math.sin(A), p[1] * Math.cos(E) - p[2] * Math.sin(E)]; });
    var raw = [], len = [0], n = pts.length, i, k;
    for (i = 0; i < n - 1; i++) for (k = 0; k < 24; k++) {
      var a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)], x = k / 24;
      raw.push([0, 1].map(function (j) { return .5 * (2 * b[j] + (c[j] - a[j]) * x + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * x * x + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * x * x * x); }));
    }
    raw.push(pts[n - 1]);
    for (i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    var out = new Float32Array(130), total = len[len.length - 1];
    for (i = 0, k = 0; i < 65; i++) {
      var t = total * i / 64; while (k < raw.length - 2 && len[k + 1] < t) k++;
      var w = Math.min(1, (t - len[k]) / (len[k + 1] - len[k]));
      out[i * 2] = raw[k][0] + (raw[k + 1][0] - raw[k][0]) * w; out[i * 2 + 1] = raw[k][1] + (raw[k + 1][1] - raw[k][1]) * w;
    }
    return out;
  }
  var FALL = 26, TURN = 150;   // seconds from the galaxy to the disk, and for one turn of the galaxy
  function drawTide(t, g, P, s, cx, cy, glow) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.f); gl.viewport(0, 0, rt.w, rt.h);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var ro = g.roll * RAD, T = t / FALL;
    ['GAL', 'GAS', 'STAR'].forEach(function (n) {
      var u = use(n);
      gl.uniform2fv(u.uP, P); gl.uniform2f(u.uMid, 2 * cx - 1, 2 * cy - 1); gl.uniform2f(u.uToClip, 2 * s / rt.w, 2 * s / rt.h);
      gl.uniform4f(u.uGal, P[0], P[1], g.size, (g.phase * RAD + g.spin * t * 2 * PI / TURN) % (2 * PI)); gl.uniform3f(u.uTilt, Math.cos(ro), Math.sin(ro), g.squash);
      gl.uniform1f(u.uT, T % 1); gl.uniform1f(u.uWide, g.wide); gl.uniform1f(u.uStar, Math.max(.8, s / 270)); gl.uniform1f(u.uEnc, half ? 0 : 1);
      gl.uniform1f(u.uGain, g.gain * fade.gal * (n === 'GAL' ? 1 : glow));
      if (n === 'GAL') { bind(u, 'uAtlas', 0, tex.atlas); gl.uniform4fv(u.uCell, CELLS[0]); gl.uniform1f(u.uFlip, g.flip); }
      if (n === 'GAS') { bind(u, 'uTurb', 0, tex.turb); gl.uniform2f(u.uFlow, (.6 * T) % 1, T % 1); }
      var m = tide[n.toLowerCase()]; gl.bindVertexArray(m.v); gl.drawArrays(n === 'STAR' ? gl.POINTS : gl.TRIANGLES, 0, m.n);
    });
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
  function aniso(n) {
    var e = gl.getExtension('EXT_texture_filter_anisotropic');
    if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(n, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }

  var fade = { sky: 0, gal: 0, earth: 0 }, images = {};
  function upload(key) {
    var im = images[key]; if (!im) return;
    gl.bindTexture(gl.TEXTURE_2D, tex[key]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (key !== 'atlas') gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    aniso(key === 'atlas' ? 8 : 4);
  }
  function load(key, url) {
    return new Promise(function (res) {
      var im = new Image(); im.decoding = 'async';
      im.onload = function () {
        (im.decode ? im.decode().catch(function () {}) : Promise.resolve()).then(function () {
          images[key] = im; if (gl && !gl.isContextLost()) upload(key); log('loaded ' + key); res(true);
        });
      };
      im.onerror = function () { console.warn('maw: missing ' + url); res(false); };
      im.src = url;
    });
  }

  MAW.init = function (cv, o) {
    canvas = cv; opt = o || {};
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.preserve });
    if (!gl) return false;
    setup();
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    canvas.addEventListener('webglcontextrestored', function () { rt = null; chain = []; size.sw = 0; setup(); Object.keys(images).forEach(upload); if (MAW.onRestore) MAW.onRestore(); });
    var base = 'assets/sky/';
    MAW.ready = Promise.all([
      load('milky', base + 'milkyway.webp').then(function (k) { fade.skyOn = k; }),
      load('atlas', base + 'atlas.webp').then(function (k) { fade.galOn = k; }),
      Promise.all([load('day', base + 'earth_day.webp'), load('night', base + 'earth_night.webp'), load('cs', base + 'earth_cs.webp')]).then(function (a) { fade.earthOn = a[0]; })
    ]);
    return true;
  };

  /* cssW/H: layout size. dpr: output density. scale: scene buffer relative to output (phones render the hole small, then upscale). */
  MAW.resize = function (cssW, cssH, dpr, scale) {
    var w = Math.round(cssW * dpr), h = Math.round(cssH * dpr), sw = Math.max(2, Math.round(w * scale)), sh = Math.max(2, Math.round(h * scale));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    size.cssW = cssW; size.cssH = cssH; size.w = w; size.h = h; size.dpr = dpr;
    if (sw === size.sw && sh === size.sh && rt) return;
    size.sw = sw; size.sh = sh;
    rmRT(rt); chain.forEach(function (c) { rmRT(c.d); rmRT(c.u); }); chain = [];
    rt = mkRT(sw, sh);
    var cw = Math.max(2, w >> 1), ch = Math.max(2, h >> 1), short = Math.min(w, h);
    if (short > 1000) { cw >>= 1; ch >>= 1; }
    for (var i = 0; i < 7 && Math.min(cw, ch) > 5; i++) { chain.push({ d: mkRT(cw, ch), u: mkRT(cw, ch) }); cw = Math.max(1, cw >> 1); ch = Math.max(1, ch >> 1); }
  };
  MAW.rects = [];   // css-px rects of small text; the sky is dimmed behind them

  function fadeStep(dt) {
    [['sky', 'skyOn'], ['gal', 'galOn'], ['earth', 'earthOn']].forEach(function (k) { if (fade[k[1]]) fade[k[0]] = Math.min(1, fade[k[0]] + dt / .7); });
  }
  MAW.snapFades = function () { fadeStep(10); };
  MAW.fading = function () { return (fade.skyOn && fade.sky < 1) || (fade.galOn && fade.gal < 1) || (fade.earthOn && fade.earth < 1); };
  MAW.layout = function () { return size.cssW / size.cssH < .95 ? LAYOUT.phone : LAYOUT.desk; };

  /* t: simulation seconds. az, el: camera offsets in degrees (drift + pointer spring). */
  MAW.render = function (t, az, el, dt) {
    if (!gl || gl.isContextLost() || !rt) return;
    fadeStep(dt || 0);
    var L = MAW.layout(), cam = MAW.cam, A = (az + cam.az) * RAD, E = (el + cam.el) * RAD;
    var sA = Math.sin(A), cA = Math.cos(A), sE = Math.sin(E), cE = Math.cos(E);
    var C = [sA * cE, sE, cA * cE], R = [cA, 0, -sA], U = cross(C, R);
    var i0 = L.incl * RAD, ro = L.roll * RAD;
    var N = [-Math.sin(ro) * Math.cos(i0), Math.cos(ro) * Math.cos(i0), Math.sin(i0)];
    var E1 = norm(mad([1, 0, 0], N, -N[0])), E2 = cross(N, E1);
    var K = Math.tan(Math.asin(BC * Math.sqrt(1 - 1 / D) / D));
    var shadowCss = (L.shadowBy === 'w' ? Math.min(size.cssW * L.shadow, size.cssH * L.shadowH) : Math.min(size.cssH * L.shadow, size.cssW * .125)) * cam.zoom;
    var cx = .5, cy = 1 - L.cy, k = size.sh / size.cssH, kOut = size.h / size.cssH;

    gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.enableVertexAttribArray(0);
    var u = use('SCENE');
    gl.uniform2f(u.uCenter, cx * size.sw, cy * size.sh); gl.uniform1f(u.uS, shadowCss * k);
    gl.uniform1f(u.uK, K); gl.uniform1f(u.uD, D); gl.uniform1f(u.uBmax, BMAX);
    gl.uniform3fv(u.uC, C); gl.uniform3fv(u.uR, R); gl.uniform3fv(u.uU, U);
    gl.uniform3fv(u.uN, N); gl.uniform3fv(u.uE1, E1); gl.uniform3fv(u.uE2, E2);
    // two shear phases: each winds up for T seconds, then resets while invisible
    var T = 13, f0 = (t / T + .25) % 1, f1 = (t / T + .75) % 1, n0 = Math.floor(t / T + .25), n1 = Math.floor(t / T + .75);
    gl.uniform4f(u.uPh, 2 + T * f0, 2 + T * f1, 1 - Math.abs(2 * f0 - 1), 1 - Math.abs(2 * f1 - 1));
    gl.uniform4f(u.uPo, (n0 * .381) % 1, (n0 * .618) % 1, (n1 * .381 + .5) % 1, (n1 * .618 + .37) % 1);
    gl.uniform1f(u.uTime, t); gl.uniform1f(u.uOut, L.outer); gl.uniform1f(u.uDust, L.dust); gl.uniform1f(u.uLensK, L.lensK); gl.uniform1f(u.uEarthK, L.earthK);
    gl.uniform1f(u.uGlow, cam.glow); gl.uniform1f(u.uEnc, half ? 0 : 1); gl.uniform1f(u.uStarGain, Math.pow(Math.min(1, size.sh / size.h), 1.3)); // smaller buffer, bigger star image: keep the flux
    gl.uniform1f(u.uSkyOn, fade.sky); gl.uniform1f(u.uGalOn, fade.gal); gl.uniform1f(u.uEarthOn, fade.earth);
    // sky placement
    var dir = function (x, y) { return norm([x * K, y * K, -1]); };
    var frame = function (d, roll) {
      var x = norm(mad([1, 0, 0], d, -d[0])), y = cross(x, d); y = y[1] < 0 ? scl(y, -1) : y;
      var c = Math.cos(roll * RAD), s = Math.sin(roll * RAD);
      return [mad(scl(x, c), y, s), mad(scl(x, -s), y, c)];
    };
    var gd = [], gx = [], gy = [], gr = [], gg = [], gk = [];
    L.gal.forEach(function (g) {
      var sk = g[7] ? L.skyK : 1, d = dir(g[1] * sk, g[2] * sk), f = frame(d, g[4]), sz = g[3] * K * sk, c = CELLS[g[0]];
      gd.push.apply(gd, d); gx.push.apply(gx, scl(f[0], 1 / sz)); gy.push.apply(gy, scl(f[1], 1 / (sz * g[5]))); gr.push.apply(gr, c); gg.push(g[6]); gk.push(g[7]);
    });
    gl.uniform3fv(u.uGd, gd); gl.uniform3fv(u.uGx, gx); gl.uniform3fv(u.uGy, gy); gl.uniform4fv(u.uGr, gr); gl.uniform1fv(u.uGg, gg); gl.uniform1fv(u.uGk, gk);
    // Milky Way: tilted so the bright bulge passes behind the hole
    var mw = L.milky || [-38, 6, -10], ra = mw[0] * RAD, rb = mw[1] * RAD, rc = mw[2] * RAD;
    var ca = Math.cos(ra), sa = Math.sin(ra), cbb = Math.cos(rb), sb = Math.sin(rb), cc = Math.cos(rc), sc = Math.sin(rc);
    var rows = [[ca, -sa, 0], [sa, ca, 0], [0, 0, 1]];
    var m1 = function (v) { return [v[0], cbb * v[1] - sb * v[2], sb * v[1] + cbb * v[2]]; }, m2 = function (v) { return [cc * v[0] + sc * v[2], v[1], -sc * v[0] + cc * v[2]]; };
    var col = [0, 1, 2].map(function (c) { return m2(m1([rows[0][c], rows[1][c], rows[2][c]])); });
    gl.uniformMatrix3fv(u.uMW, false, [].concat(col[0], col[1], col[2]));
    // Earth: lit from the hole, so the day side always faces the disk
    var e = L.earth, eo = (e.follow || 0) / K, es = L.skyK * (1 + (L.skyK - 1) * .06), ed = dir(e.x * es - eo * A, e.y * es - eo * E), ef = frame(ed, 0), el2 = Math.hypot(e.x, e.y);
    gl.uniform3fv(u.uEd, ed); gl.uniform3fv(u.uEx, ef[0]); gl.uniform3fv(u.uEy, ef[1]); gl.uniform1f(u.uErad, e.r * K * (1 + (L.skyK - 1) * .65));
    gl.uniform3fv(u.uEl, norm([-e.x / el2, -e.y / el2, -.16]));
    var lon = (e.lon + t * .9) * RAD, lat = e.lat * RAD, ti = e.tilt * RAD;
    var rot = function (v) { // view -> tilt -> latitude -> longitude
      var x = Math.cos(ti) * v[0] + Math.sin(ti) * v[1], y = -Math.sin(ti) * v[0] + Math.cos(ti) * v[1], z = v[2];
      var y2 = Math.cos(lat) * y + Math.sin(lat) * z, z2 = -Math.sin(lat) * y + Math.cos(lat) * z;
      return [Math.cos(lon) * x + Math.sin(lon) * z2, y2, -Math.sin(lon) * x + Math.cos(lon) * z2];
    };
    gl.uniformMatrix3fv(u.uErot, false, [].concat(rot([1, 0, 0]), rot([0, 1, 0]), rot([0, 0, 1])));
    bind(u, 'uOrbit', 0, tex.orbit); bind(u, 'uBend', 1, tex.bend); bind(u, 'uRamp', 2, tex.ramp); bind(u, 'uTurb', 3, tex.turb);
    bind(u, 'uMilky', 4, tex.milky); bind(u, 'uAtlas', 5, tex.atlas); bind(u, 'uDay', 6, tex.day); bind(u, 'uNight', 7, tex.night); bind(u, 'uCS', 8, tex.cs);
    draw(rt.f, rt.w, rt.h);
    drawTide(t, L.tide, tidePath(L.tide, shadowCss / cam.zoom, A, E), shadowCss * k, cx, cy, cam.glow);

    // bloom pyramid
    var src = rt, i;
    u = use('DOWN'); gl.uniform1f(u.uEnc, half ? 0 : 1);
    for (i = 0; i < chain.length; i++) {
      var tx = i === 0 ? [1 / size.w, 1 / size.h] : [1 / src.w, 1 / src.h];
      bind(u, 'uT', 0, src.t); gl.uniform2f(u.uPx, tx[0], tx[1]); gl.uniform1f(u.uFirst, i === 0 ? 1 : 0);
      draw(chain[i].d.f, chain[i].d.w, chain[i].d.h); src = chain[i].d;
    }
    u = use('UP'); gl.uniform1f(u.uEnc, half ? 0 : 1);
    var up = chain[chain.length - 1].d;
    for (i = chain.length - 2; i >= 0; i--) {
      bind(u, 'uT', 0, up.t); bind(u, 'uB', 1, chain[i].d.t); gl.uniform2f(u.uPx, 1 / up.w, 1 / up.h); gl.uniform1f(u.uMix, .82);
      draw(chain[i].u.f, chain[i].u.w, chain[i].u.h); up = chain[i].u;
    }
    u = use('COMP');
    bind(u, 'uT', 0, rt.t); bind(u, 'uB', 1, up.t);
    gl.uniform2f(u.uRes, size.w, size.h); gl.uniform2f(u.uTRes, rt.w, rt.h); gl.uniform2f(u.uCenter, cx * size.w, cy * size.h);
    gl.uniform1f(u.uS, shadowCss * kOut); gl.uniform1f(u.uEnc, half ? 0 : 1); gl.uniform1f(u.uBloom, .12); gl.uniform1f(u.uExpo, 1);
    gl.uniform1f(u.uSeed, Math.floor(t * 24) % 97); gl.uniform1f(u.uFeather, 70 * kOut);
    var rc4 = new Float32Array(16), rk = new Float32Array(4);
    MAW.rects.slice(0, 4).forEach(function (q, j) { rc4.set([(q.x + q.w / 2) * kOut, size.h - (q.y + q.h / 2) * kOut, q.w / 2 * kOut, q.h / 2 * kOut], j * 4); rk[j] = q.k; });
    gl.uniform4fv(u.uRect, rc4); gl.uniform1fv(u.uRectK, rk);
    draw(null, size.w, size.h); log('frame ' + t.toFixed(2));
  };
  MAW.finish = function () { if (gl) gl.finish(); };
  MAW.size = size;
  MAW.isHDR = function () { return half; };
})();
