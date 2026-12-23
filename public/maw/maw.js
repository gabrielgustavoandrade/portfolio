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
  // gal: cell, x, y, half-size, roll (deg), squash, gain, near (0 = far, full lensing; 1 = nearer, gentle bend), share of the camera swing it ignores
  // earth: x, y, r in shadow radii. With `edge` the centre follows the right page edge, that far inside it, between x and `far`: the globe keeps
  // clear of the ring on any wide page. `hold` = share of the camera swing it ignores, so the gap to the ring holds while the sky drifts.
  // tide: the galaxy being pulled into the hole. `at` is where its core sits for the camera at rest (shadow radii from the hole), `depth` how far
  // toward the camera (negative: behind the hole). With `hang` the core is hung from the first name line instead, so it stays clear of the text:
  // px from the left edge and below the name, on a 390 px page (they scale with the hole). The rest is explained at bakeTide.
  var LAYOUT = {
    phone: {
      cy: .455, shadow: .3, shadowH: .165, skyK: 1, outer: 8.25, dust: 1.05, shadowBy: 'w', incl: 6.8, roll: 8, lensK: .31, earthK: .085, milky: [-34, -10, 24],
      earth: { x: 1.62, y: -3.42, r: 1.15, lon: -62, lat: 14, tilt: -18 },
      gal: [
        [0, .31, .25, .44, -24, 1, 1.4, 0, .7], [5, .5, -2.2, .20, 30, 1, .9, 0], [4, .9, 2.9, .30, 0, 1, 1.0, 0],
        [6, -1.5, 2.6, .30, -40, 1, .8, 1], [5, -1.6, -3.5, .16, 80, 1, .7, 1], [6, 1.2, .5, .14, 60, 1, .8, 0]
      ],
      tide: { hang: [50, 54], at: [-1.24, 1.37], depth: -3.5, size: .95, incl: 30, turn: 70, pitch: [17, 58], open: [.6, 1.2], exit: 1.05, tail: 2.2,
        sweep: 100, rin: 3.9, fall: 1.4, land: .4, dive: 1.2, va: .16, wide: [.15, .04, .06], dust: 1, boost: 1, feed: 1.2, melt: .15, puff: 1.8, oval: .2, reach: 2.2, gain: 1.25 }
    },
    desk: {
      cy: .5, shadow: .19, skyK: 1, outer: 8.25, dust: 1.2, shadowBy: 'h', incl: 6.8, roll: 8, lensK: .72, earthK: .08, milky: [-34, 17, 24],
      earth: { x: 4.05, edge: .4, far: 4.6, hold: .75, y: 1.0, r: .85, lon: -62, lat: 14, tilt: -18 },
      // Only far galaxies here, so each one goes through the full lens: the big one behind the hole is drawn into the ring, the small one
      // just off the axis into a thin arc beside it, with its mirrored twin across the hole. No unlensed galaxies near the hole or the Earth.
      gal: [
        [0, .36, .42, .92, 24, 1, 1.35, 0], [3, .7, -.2, .22, 0, 1, 1.1, 0, .5]
      ],
      tide: { at: [-3.35, 1.0], depth: -3.5, size: .78, incl: 48, turn: 70, pitch: [17, 58], open: [.6, 1.2], exit: 1.05, tail: 2.2,
        sweep: 125, rin: 3.9, fall: 1.4, land: .4, dive: 1.2, va: .16, wide: [.17, .04, .06], dust: 1, boost: 1, feed: 1.2, melt: .15, puff: 1.8, oval: .2, reach: 2.2, gain: 1 }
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
    compile('TIDE', S.TIDE[1], S.TIDE[0], ['a', 'b']);

    var L = MAW._lut || (MAW._lut = buildLUTs());
    log('luts');
    buildTide(); log('tide');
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
  /* ---------- the pulled galaxy: one cloud of points, built once. Its two arms are streams of stars on paths baked per layout ---------- */
  var SPIN = .46;                               // the disk's pattern turns at SPIN rad/s at 3 Rs (OMEGA0 in the shader)
  var LN = 192;                                 // time steps along a stream
  var LENS = { np: 128, nr: 64, r0: 2.6, r1: 18 };
  var tide = { bakes: new WeakMap(), cur: null, at: [0, 0], s: 117 };
  function lcg(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  function step3(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function mesh(data, sizes) {
    var v = gl.createVertexArray(), n = sizes.reduce(function (a, b) { return a + b; }), off = 0;
    gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    sizes.forEach(function (s, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, n * 4, off * 4); off += s; });
    gl.bindVertexArray(null); return { v: v, n: data.length / n };
  }
  // Where the first image of a point lands: screen radius (in shadow radii) by angle from the camera axis and by distance from the hole.
  // Read off the same orbit table the disk is drawn with, so the stream bends over the hole exactly as the gas does.
  function buildLens(L) {
    var N = L.N, o = new Float32Array(LENS.np * LENS.nr), K = Math.tan(Math.asin(BC * Math.sqrt(1 - 1 / D) / D)), i, j, k;
    function U(x, phi) {
      var fx = phi / (3 * PI) * (N - 1), fy = x * (N - 1), i = Math.min(Math.floor(fx), N - 2), j = Math.min(Math.floor(fy), N - 2); fx -= i; fy -= j;
      return (L.orbit[j * N + i] * (1 - fx) + L.orbit[j * N + i + 1] * fx) * (1 - fy) + (L.orbit[(j + 1) * N + i] * (1 - fx) + L.orbit[(j + 1) * N + i + 1] * fx) * fy;
    }
    for (j = 0; j < LENS.nr; j++) for (i = 0; i < LENS.np; i++) {
      var u = 1 / (LENS.r0 + (LENS.r1 - LENS.r0) * j / (LENS.nr - 1)), phi = PI * i / (LENS.np - 1), lo = 0, hi = 1;
      for (k = 0; k < 26; k++) { var m = (lo + hi) / 2; if (U(m, phi) > u) lo = m; else hi = m; }   // a wider ray passes farther out
      o[j * LENS.np + i] = Math.tan(Math.asin(Math.min(.999, bOf((lo + hi) / 2) * Math.sqrt(1 - 1 / D) / D))) / K;
    }
    return o;
  }
  function lensAt(P, C, R, U) {   // the same as `lens` in the shader
    var T = tide.lens, r = Math.hypot(P[0], P[1], P[2]), qx = dot(P, R), qy = dot(P, U), ql = Math.hypot(qx, qy) || 1e-5;
    var x = Math.acos(Math.max(-1, Math.min(1, dot(P, C) / r))) / PI * (LENS.np - 1), y = Math.max(0, Math.min(1, (r - LENS.r0) / (LENS.r1 - LENS.r0))) * (LENS.nr - 1);
    var i = Math.min(Math.floor(x), LENS.np - 2), j = Math.min(Math.floor(y), LENS.nr - 2), fx = x - i, fy = y - j, n = LENS.np;
    var rp = (T[j * n + i] * (1 - fx) + T[j * n + i + 1] * fx) * (1 - fy) + (T[(j + 1) * n + i] * (1 - fx) + T[(j + 1) * n + i + 1] * fx) * fy;
    return [qx / ql * rp, qy / ql * rp];
  }
  var REST = [[0, 0, 1], [1, 0, 0], [0, 1, 0]];   // the camera at rest: toward it, screen right, screen up
  function unlens(at, z) {   // the point at depth z (toward the camera) whose image sits at `at` (shadow radii from the hole) for the camera at rest
    var K = Math.tan(Math.asin(BC * Math.sqrt(1 - 1 / D) / D)), P = [at[0] * K * (D - z), at[1] * K * (D - z), z], want = Math.hypot(at[0], at[1]);
    for (var i = 0; i < 16; i++) { var q = lensAt(P, REST[0], REST[1], REST[2]), f = want / Math.hypot(q[0], q[1]); P[0] *= f; P[1] *= f; }
    return P;
  }
  function buildTide() {
    var rnd = lcg(7), gauss = function () { return Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * PI * rnd()); }, o = [], i, r, c;
    var young = function () { var c = rnd(); return c < .05 ? 2 : c < .32 ? .1 + .3 * rnd() : .6 + .4 * rnd(); };
    // Most stars are too faint to see one by one: they only add up to light. A few stand out.
    var star = function (k) { return rnd() < k ? [.8 + .3 * rnd(), .12 + .5 * Math.pow(rnd(), 3)] : [.70, .030 * (.5 + rnd()) * (k > .01 ? 1.5 : 1)]; };
    // the body: a = radius, angle, height, seed; b = 0, size, brightness, colour
    for (i = 0; i < 2600; i++) { r = Math.min(.45, Math.abs(gauss()) * .085 + .004); o.push(r, rnd() * 2 * PI, gauss() * .55 * r, rnd(), 0, .72, .045 * (.5 + rnd()), .12 * rnd()); }   // bulge: old, warm
    for (i = 0; i < 10000; i++) { do r = -.25 * Math.log(rnd() * rnd() + 1e-9); while (r > 1.15 || r < .05); c = star(.012); o.push(r, rnd() * 2 * PI, gauss() * .018, rnd(), 0, c[0], c[1], young()); }   // disc
    for (i = 0; i < 30; i++) { r = Math.abs(gauss()) * .05; o.push(r, rnd() * 2 * PI, 0, rnd(), 0, 3.2 + 2.2 * rnd(), .016, .1); }   // the core's glow
    for (i = 0; i < 240; i++) { r = .1 + .8 * Math.pow(rnd(), 1.3); o.push(r, rnd() * 2 * PI, 0, rnd(), 0, 2.4 + 1.6 * rnd(), .006, .75); }   // haze in the disc
    // the arms: a = across, start time, thickness, seed; b = 1 or 2, size, brightness, colour. Strands and knots, so the flow shows.
    var STR = [[-1.0, .2, .5], [-.42, .2, 1], [.08, .17, 1.5], [.6, .2, 1], [1.15, .2, .4]], sw = STR.reduce(function (s, q) { return s + q[2]; }, 0);
    var strand = function () { var x = rnd() * sw, j = 0; while (x > STR[j][2]) x -= STR[j++][2]; return STR[j]; };
    var arm = function (kind, n, nc, haze) {
      var cl = [], j, q, k, u, ou, ph, col;
      for (j = 0; j < nc; j++) { q = strand(); cl.push([rnd(), .0015 + .005 * rnd(), q[0] + gauss() * .12, rnd() < .22 ? 2 : rnd() < .7 ? .75 + .25 * rnd() : .2]); }
      for (j = 0; j < n; j++) {
        u = rnd(); c = star(.006); col = c[1] > .1 ? young() : .3 + .6 * rnd(); if (c[1] < .1) c[1] *= 2.3;
        if (u < .30) { k = cl[Math.floor(rnd() * nc)]; ph = k[0] + gauss() * k[1]; ou = k[2] + gauss() * .13; if (rnd() < .7) col = k[3]; }
        else if (u < .80) { q = strand(); ph = rnd(); ou = q[0] + gauss() * q[1]; }
        else { ph = rnd(); ou = gauss() * 1.05; }
        if (c[1] < .1) col = .12 + .55 * Math.min(1, Math.abs(ou) / 1.1) + .2 * rnd();
        o.push(ou, ph, gauss(), rnd(), kind, c[0], c[1], col);
      }
      for (j = 0; j < haze; j++) o.push(gauss() * .7, rnd(), gauss() * .6, rnd(), kind, 2.4 + 1.4 * rnd(), .026, .2 + .3 * rnd());
    };
    arm(1, 36000, 200, 2200); arm(2, 7000, 40, 400);
    tide.pts = mesh(new Float32Array(o), [4, 4]);
    // dust: dark threads between the strands. Drawn after the light, and it takes light away. b.z = how much.
    var LANE = [-.72, -.17, .34, .88], dust = function (kind, n, nc) {
      var cl = [], j, k;
      for (j = 0; j < nc; j++) cl.push([rnd(), .004 + .012 * rnd(), LANE[Math.floor(rnd() * 4)] + gauss() * .06, .5 + rnd()]);
      for (j = 0; j < n; j++) { k = cl[Math.floor(rnd() * nc)]; o.push(k[2] + gauss() * .07, k[0] + gauss() * k[1], gauss() * .5, rnd(), kind, 1.1 + .7 * rnd(), .30 * k[3], 0); }
    };
    o = []; dust(1, 5000, 220); dust(2, 1000, 50);
    tide.dust = mesh(new Float32Array(o), [4, 4]);
    tide.lens = buildLens(MAW._lut || (MAW._lut = buildLUTs()));
    tide.tLens = mkTex(LENS.np, LENS.nr, gl.R32F, gl.RED, gl.FLOAT, tide.lens, gl.NEAREST);
    tide.tPath = mkTex(LN, 6, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, gl.NEAREST); tide.cur = null;
  }
  function basis(L) {   // the disk: its normal and two directions in its plane (E1 to the right, E2 away from the camera at rest)
    var i0 = L.incl * RAD, ro = L.roll * RAD, N = [-Math.sin(ro) * Math.cos(i0), Math.cos(ro) * Math.cos(i0), Math.sin(i0)], E1 = norm(mad([1, 0, 0], N, -N[0]));
    return { N: N, E1: E1, E2: cross(N, E1) };
  }
  // The two arms for one layout, as paths at even time steps. Disk coordinates: x right, y behind the hole, z up out of the disk; the gas turns
  // clockwise seen from above. Arm 1: a star rides the spiral arm outward while the arm opens up, lets go at `exit`, and from there spirals in
  // around the hole the way the gas turns (`sweep` degrees, down to `rin`), sinking into the disk's plane by `land` (share of the way). It moves at
  // the arm's pace at first and at the gas's own orbital speed once it is in the disk, so it runs with the strands there. Arm 2 is the same arm on
  // the far side of the galaxy: it opens up, slows and fades. A prescribed way in, not a simulation: it is the picture of tidal stripping that
  // has to hold, at any page size.
  // g: size = galaxy radius (Rs), incl = tip of its plane, turn = seconds per turn of the body, pitch = the arm's pitch inside and outside
  // (deg), opening between the two `open` radii, exit = where the arm lets go (galaxy radii), tail = how far the far arm runs, sweep, rin,
  // fall = the way in (degrees around the hole, last radius, how early it drops), land, dive = when and how it settles into the disk, va = the
  // arm's pace, wide = half width (Rs) once free, on landing, at the end, boost = how fully the light makes up for speed, feed = extra light
  // where it meets the disk, melt = how soon after that it is gone, puff = how far its points swell into gas, oval = the body's tidal stretch,
  // reach = how far from the core (Rs) `hang` carries the stream along, dust, gain.
  function bakeTide(g, Bz) {
    var i, k, q, r, u, pp, toW = function (p) { return mad(mad(scl(Bz.E1, p[0]), Bz.E2, p[1]), Bz.N, p[2]); }, toD = function (p) { return [dot(p, Bz.E1), dot(p, Bz.E2), dot(p, Bz.N)]; };
    var Gc = unlens(g.at, g.depth);
    // one arm in the galaxy's plane, in galaxy radii: the pitch grows on the way out. Turned so that it lets go along +x.
    var pitch = function (r) { return mix(g.pitch[0], g.pitch[1], step3(g.open[0], g.open[1], r)) * RAD; }, arm = [], a = 0, ds = .004, ke = -1;
    for (r = .06; r < g.tail;) { arm.push([r, a]); if (ke < 0 && r >= g.exit) ke = arm.length - 1; pp = pitch(r); r += Math.sin(pp) * ds; a -= Math.cos(pp) * ds / r; }
    var xy = function (q) { return [q[0] * Math.cos(q[1]), q[0] * Math.sin(q[1])]; }, e0 = xy(arm[ke]), e1 = xy(arm[ke + 1]), turn = Math.atan2(e1[1] - e0[1], e1[0] - e0[0]);
    arm.forEach(function (q) { q[1] -= turn; }); e0 = xy(arm[ke]);
    var armAt = function (rr) { var j = 0; while (j < arm.length - 1 && arm[j][0] < rr) j++; return arm[j][1]; }, pat = [];
    for (i = 0; i <= 16; i++) pat.push(armAt(Math.max(.06, i / 16 * 1.5)));
    // the way in, from the point where the arm lets go
    var spiral = function (d0) {
      var rho0 = Math.hypot(d0[0], d0[1]), th0 = Math.atan2(d0[1], d0[0]);
      return function (u) {
        var rho = g.rin + (rho0 - g.rin) * Math.pow(1 - u, g.fall), th = th0 - g.sweep * RAD * u;
        return [toW([rho * Math.cos(th), rho * Math.sin(th), d0[2] * Math.pow(Math.max(0, 1 - u / g.land), g.dive)]), rho];
      };
    };
    // The galaxy's plane holds the direction the stream leaves in, and is tipped `incl` from face-on around it. That direction depends on where
    // the arm lets go, which depends on the plane: a few rounds settle it.
    var gx = [1, 0, 0], gy, gn, E, way, ci = Math.cos(g.incl * RAD), si = Math.sin(g.incl * RAD);
    for (k = 0; k < 7; k++) {
      var up = norm(mad([0, 1, 0], gx, -gx[1])), n0 = cross(gx, up);
      gy = mad(scl(up, ci), n0, si); gn = cross(gx, gy);
      E = mad(mad(Gc, gx, e0[0] * g.size), gy, e0[1] * g.size); way = spiral(toD(E));
      if (k < 6) gx = norm(mad(way(.004)[0], E, -1));
    }
    var Nn = dot(gn, Bz.N) < 0 ? scl(Bz.N, -1) : Bz.N;
    var vK = function (rho) { return SPIN * Math.pow(3, 1.5) / Math.sqrt(rho); };   // Rs per second on a circular orbit, at the disk's own rate
    var vArm = function (r) { return g.va * (.45 + r); }, wArm = function (r) { return g.size * (.04 + .075 * r + .06 * step3(.7, g.exit, r)); }, thin = .028 * g.size;
    var inPlane = function (q, sg) { q = xy(q); return mad(mad(Gc, gx, q[0] * sg * g.size), gy, q[1] * sg * g.size); };
    // points along each arm: place, the stream's flat side, half width, half thickness, speed, heat, brightness, size
    var one = [], two = [], M = 520;
    for (i = 0; i <= ke; i += 5) { r = arm[i][0]; if (r < .09) continue; one.push({ P: inPlane(arm[i], 1), n: gn, s1: wArm(r), s2: thin, v: vArm(r), h: 0, br: 1, gas: 1 }); }
    var vE = vArm(g.exit), wE = wArm(g.exit), n0 = one.length - 1;
    for (i = 1; i <= M; i++) {
      u = i / M; var W = way(u), e = step3(0, g.land, u), s1 = mix(mix(mix(wE, g.wide[0], step3(0, .25 * g.land, u)), g.wide[1], step3(.2 * g.land, .8 * g.land, u)), g.wide[2], step3(g.land, 1, u));
      one.push({
        P: W[0], n: norm(mad(scl(gn, 1 - e), Nn, e)), s1: s1, s2: mix(mix(thin, .9 * s1, step3(0, .2 * g.land, u)), .025, step3(.7 * g.land, g.land + .1, u)),
        v: mix(vE, vK(W[1]), e), h: .45 * step3(.1 * g.land, .55 * g.land, u) + .55 * step3(.6 * g.land, g.land + .2, u),
        br: (1 + g.feed * step3(.5 * g.land, g.land, u) * (1 - step3(g.land, g.land + .25, u))) * (1 - step3(.7 * g.land, g.land + g.melt, u)),
        gas: 1 + g.puff * step3(.15 * g.land, .7 * g.land, u)
      });
    }
    for (i = 0; i < arm.length; i += 5) {
      r = arm[i][0]; if (r < .09) continue; var f = step3(g.exit, g.tail, r);
      two.push({ P: inPlane(arm[i], -1), n: gn, s1: wArm(Math.min(r, g.exit)) * (1 + 1.3 * f), s2: thin * (1 + 2 * f), v: vArm(Math.min(r, g.exit)) * (1 - .6 * f), h: 0, br: 1 - step3(g.exit * .8, g.tail, r), gas: 1 + .4 * f });
    }
    var out = new Float32Array(LN * 6 * 4), life = [], line = [];
    [one, two].forEach(function (pts, row) {
      var n = pts.length, t = [0], j = 0, i, k;
      for (i = 1; i < n; i++) t.push(t[i - 1] + Math.hypot(pts[i].P[0] - pts[i - 1].P[0], pts[i].P[1] - pts[i - 1].P[1], pts[i].P[2] - pts[i - 1].P[2]) * 2 / (pts[i].v + pts[i - 1].v));
      life.push(t[n - 1]);
      // Over the hole the stream races and its image is drawn out, so the same stars cover far more of the page: make up for it, so the light
      // per length of stream holds (`boost` = how fully) until the stream melts into the disk.
      if (!row) {
        var sc = pts.map(function (p) { return lensAt(p.P, REST[0], REST[1], REST[2]); }), sp = [], ref;
        for (i = 0; i < n - 1; i++) sp.push(Math.hypot(sc[i + 1][0] - sc[i][0], sc[i + 1][1] - sc[i][1]) / Math.max(1e-6, t[i + 1] - t[i]));
        sp.push(sp[n - 2]); ref = sp[n0];
        for (i = n0; i < n; i++) pts[i].br *= Math.pow(Math.min(40, Math.max(1, sp[i] / ref)), g.boost);
      }
      for (k = 0; k < LN; k++) {
        var tt = t[n - 1] * k / (LN - 1); while (j < n - 2 && t[j + 1] < tt) j++;
        var A = pts[j], B = pts[j + 1], fr = Math.min(1, Math.max(0, (tt - t[j]) / (t[j + 1] - t[j]))), L = function (key) { return mix(A[key], B[key], fr); };
        var P = mad(scl(A.P, 1 - fr), B.P, fr), T = norm(mad(B.P, A.P, -1)), nn = mad(scl(A.n, 1 - fr), B.n, fr); nn = norm(mad(nn, T, -dot(nn, T)));
        var W1 = scl(norm(cross(nn, T)), L('s1')), W2 = scl(nn, L('s2')), br = L('br') * step3(0, .035, k / (LN - 1)) * (k < LN - 1 ? 1 : 0);
        out.set([P[0], P[1], P[2], L('h')], ((row * 3) * LN + k) * 4); out.set([W1[0], W1[1], W1[2], br], ((row * 3 + 1) * LN + k) * 4); out.set([W2[0], W2[1], W2[2], L('gas')], ((row * 3 + 2) * LN + k) * 4);
        if (k % 6 === 0) line.push([row, +(tt).toFixed(1), P, L('h')]);
      }
    });
    return { path: out, life: life, line: line, Gc: Gc, gx: scl(gx, g.size), gy: scl(gy, g.size), gn: scl(gn, g.size), pat: pat, rest: lensAt(Gc, REST[0], REST[1], REST[2]) };
  }
  function drawTide(t, L, C, R, U, sCss, s, cx, cy) {
    var g = L.tide, B = tide.bakes.get(g); if (!g.gain) return;
    if (!B) { B = bakeTide(g, basis(L)); tide.bakes.set(g, B); }
    if (tide.cur !== B) { gl.bindTexture(gl.TEXTURE_2D, tide.tPath); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, LN, 6, gl.RGBA, gl.FLOAT, B.path); tide.cur = B; }
    // The galaxy's core hangs from the first name line, so it stays clear of the text at any page height; the stream is drawn out to follow,
    // less and less toward the hole.
    var now = lensAt(B.Gc, C, R, U), want = B.rest, nm = MAW.rects[2], f = sCss / 117;
    if (g.hang && nm) want = [(g.hang[0] * f - size.cssW / 2) / sCss, (L.cy * size.cssH - nm.y - nm.h - g.hang[1] * f) / sCss];
    tide.at = [want[0] + now[0] - B.rest[0], want[1] + now[1] - B.rest[1]]; tide.s = sCss; tide.shift = [want[0] - B.rest[0], want[1] - B.rest[1]];
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.f); gl.viewport(0, 0, rt.w, rt.h);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, half ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    var u = use('TIDE');
    bind(u, 'uPath', 0, tide.tPath); bind(u, 'uLens', 1, tide.tLens);
    gl.uniform3fv(u.uC, C); gl.uniform3fv(u.uR, R); gl.uniform3fv(u.uU, U); gl.uniform3fv(u.uGc, B.Gc); gl.uniform3fv(u.uGx, B.gx); gl.uniform3fv(u.uGy, B.gy); gl.uniform3fv(u.uGn, B.gn);
    gl.uniform2f(u.uMid, 2 * cx - 1, 2 * cy - 1); gl.uniform2f(u.uToClip, 2 * s / rt.w, 2 * s / rt.h); gl.uniform2f(u.uShift, tide.at[0] - now[0], tide.at[1] - now[1]);
    gl.uniform1f(u.uLn, LN); gl.uniform4f(u.uLt, LENS.np, LENS.nr, LENS.r0, LENS.r1); gl.uniform1fv(u.uArm, B.pat);
    gl.uniform2f(u.uT, (t / B.life[0]) % 1, (t / B.life[1]) % 1); gl.uniform1f(u.uSpin, t * 2 * PI * Math.sqrt(1.07) / g.turn); gl.uniform1f(u.uStar, Math.max(.8, s / 270) * (g.star || 1));
    gl.uniform1f(u.uGain, g.gain * fade.gal); gl.uniform1f(u.uReach, g.reach); gl.uniform1f(u.uOval, g.oval); gl.uniform1f(u.uEnc, half ? 0 : 1);
    gl.uniform1f(u.uDark, 0); gl.bindVertexArray(tide.pts.v); gl.drawArrays(gl.POINTS, 0, tide.pts.n);
    if (g.dust) {
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);   // dust multiplies what is behind it
      gl.uniform1f(u.uDark, fade.gal * g.dust); gl.bindVertexArray(tide.dust.v); gl.drawArrays(gl.POINTS, 0, tide.dust.n);
    }
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
  // For the tools: where the galaxy sits, how long a star takes, and the stream's centre line on the page (css px, camera at rest): seconds, x, y, heat.
  MAW.tideInfo = function () {
    var B = tide.cur; if (!B) return '';
    var L = MAW.layout(), px = function (P) {
      var q = lensAt(P, REST[0], REST[1], REST[2]), d = mad(P, B.Gc, -1), w = Math.exp(-dot(d, d) / (L.tide.reach * L.tide.reach));
      return [Math.round(size.cssW / 2 + (q[0] + tide.shift[0] * w) * tide.s), Math.round(L.cy * size.cssH - (q[1] + tide.shift[1] * w) * tide.s)];
    };
    return 'galaxy at ' + px(B.Gc) + ' px (' + tide.at.map(function (v) { return v.toFixed(2); }) + ', rest ' + B.rest.map(function (v) { return v.toFixed(2); }) + '), 3D ' + B.Gc.map(function (v) { return v.toFixed(1); }) +
      ', life s ' + B.life.map(function (v) { return v.toFixed(1); }) + ', line ' + B.line.map(function (q) { return (q[0] ? 'T' : 'B') + q[1] + ':' + px(q[2]) + (q[3] > 0 ? 'h' + q[3].toFixed(2) : ''); }).join(' ');
  };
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
    var base = '/maw/sky/';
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
    var Bz = basis(L), N = Bz.N, E1 = Bz.E1, E2 = Bz.E2;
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
      var sk = g[7] ? L.skyK : 1, fo = (g[8] || 0) / K, d = dir(g[1] * sk - fo * A, g[2] * sk - fo * E), f = frame(d, g[4]), sz = g[3] * K * sk, c = CELLS[g[0]];
      gd.push.apply(gd, d); gx.push.apply(gx, scl(f[0], 1 / sz)); gy.push.apply(gy, scl(f[1], 1 / (sz * g[5]))); gr.push.apply(gr, c); gg.push(g[6]); gk.push(g[7]);
    });
    for (var gi = L.gal.length; gi < 6; gi++) { gd.push(0, 0, 0); gx.push(0, 0, 0); gy.push(0, 0, 0); gr.push(0, 0, 0, 0); gg.push(0); gk.push(0); }   // a layout may use fewer than the shader's six
    gl.uniform3fv(u.uGd, gd); gl.uniform3fv(u.uGx, gx); gl.uniform3fv(u.uGy, gy); gl.uniform4fv(u.uGr, gr); gl.uniform1fv(u.uGg, gg); gl.uniform1fv(u.uGk, gk);
    // Milky Way: tilted so the bright bulge passes behind the hole
    var mw = L.milky || [-38, 6, -10], ra = mw[0] * RAD, rb = mw[1] * RAD, rc = mw[2] * RAD;
    var ca = Math.cos(ra), sa = Math.sin(ra), cbb = Math.cos(rb), sb = Math.sin(rb), cc = Math.cos(rc), sc = Math.sin(rc);
    var rows = [[ca, -sa, 0], [sa, ca, 0], [0, 0, 1]];
    var m1 = function (v) { return [v[0], cbb * v[1] - sb * v[2], sb * v[1] + cbb * v[2]]; }, m2 = function (v) { return [cc * v[0] + sc * v[2], v[1], -sc * v[0] + cc * v[2]]; };
    var col = [0, 1, 2].map(function (c) { return m2(m1([rows[0][c], rows[1][c], rows[2][c]])); });
    gl.uniformMatrix3fv(u.uMW, false, [].concat(col[0], col[1], col[2]));
    // Earth: lit from the hole, so the day side always faces the disk
    var e = L.earth, es = L.skyK * (1 + (L.skyK - 1) * .06), eh = (e.hold || 0) / K;
    var ex = e.edge == null ? e.x : Math.min(e.far, Math.max(e.x, size.cssW / 2 / (shadowCss / cam.zoom) - e.edge));
    var ed = dir(ex * es - eh * A, e.y * es - eh * E), ef = frame(ed, 0), el2 = Math.hypot(ex, e.y);
    gl.uniform3fv(u.uEd, ed); gl.uniform3fv(u.uEx, ef[0]); gl.uniform3fv(u.uEy, ef[1]); gl.uniform1f(u.uErad, e.r * K * (1 + (L.skyK - 1) * .65));
    gl.uniform3fv(u.uEl, norm([-ex / el2, -e.y / el2, -.16]));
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
    drawTide(t, L, C, R, U, shadowCss / cam.zoom, shadowCss * k, cx, cy);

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
