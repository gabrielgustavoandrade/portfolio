"""Renders Saturn (public/deep/orbit-planet.webp).

    python3 scripts/planet/render.py public/deep          # the still
    python3 scripts/planet/render.py public/deep --maps   # for the live one

Needs numpy, scipy and Pillow. Entirely procedural: no source images. Ring radii,
in equatorial radii: C 1.24-1.53, B 1.53-1.95, Cassini Division to 2.03, A to 2.27
with the Encke Gap at 2.21; the globe is flattened by a tenth. The ring
plane (TILT) is shared with src/components/platform/orbit.ts, so the orbit
drawn by the page lies in the plane of the ring.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates

F = np.float32
W, H, R = 1900, 1010, 370.0
CX, CY = W / 2, H / 2
TILT = np.radians(16)
SUN = np.array([.86, .38, -.30])
K = 2          # supersampling
STRIP = 126    # output rows per strip, to stay small in memory
R0, R1, N = 1.22, 2.30, 4096


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def n1(n, seed, s):
    r = np.random.default_rng(seed).standard_normal(n + 8 * int(s) + 8)
    g = gaussian_filter1d(r, s)
    return (g / g.std())[4 * int(s):4 * int(s) + n]


def tile(w, h, seed, sx, sy):
    g = gaussian_filter(np.random.default_rng(seed).standard_normal((h, w)), (sy, sx), mode=('nearest', 'wrap'))
    return g / g.std()


TW, TH = 4096, 2048
# broad, quiet belts; a bright equatorial zone; little turbulence
_b = n1(TH, 5, 22) * .42 + n1(TH, 6, 58) * .62 + n1(TH, 8, 7) * .16 + 1.15 * np.exp(-((np.arange(TH) - TH / 2) / 95) ** 2)
_d = tile(TW, TH, 1, 150, 12) * 5 + tile(TW, TH, 2, 46, 7) * 2.6 + tile(TW, TH, 4, 14, 3) * 1.0
TEX = (np.interp((np.arange(TH)[:, None] + _d).ravel(), np.arange(TH), _b).reshape(TH, TW) + tile(TW, TH, 3, 52, 3.2) * .10).astype(F)
U = np.linspace(R0, R1, N)
fine, mid, wide = n1(N, 11, 5), n1(N, 12, 30), n1(N, 13, 120)
C = (.13 + .10 * ss(1.24, 1.52, U) + np.clip(mid, 0, 3) * .07 + fine * .02) * ss(1.238, 1.246, U)
B = .90 + fine * .07 + mid * .07 - .22 * (1 - ss(1.53, 1.66, U))
CD = .10 + np.clip(mid, 0, 3) * .06
A = .62 + fine * .04 + mid * .03 + .08 * (1 - ss(2.03, 2.10, U))
A = A * (1 - np.exp(-((U - 2.214) / .0045) ** 2) * .95) * (1 - ss(2.262, 2.270, U))
f1, f2, f3 = ss(1.522, 1.530, U), ss(1.948, 1.953, U), ss(2.022, 2.028, U)
DEN = np.clip(((C * (1 - f1) + B * f1) * (1 - f2) + CD * f2) * (1 - f3) + A * f3, 0, .97)
COL = np.stack([np.interp(U, [1.24, 1.5, 1.6, 1.8, 1.95, 2.03, 2.27], q) for q in (
    [.44, .54, .86, 1.0, .97, .77, .72], [.35, .43, .67, .81, .78, .63, .59], [.27, .34, .49, .62, .61, .54, .51])], -1)
COL *= (1 + .10 * mid + .06 * fine)[:, None].clip(.6, 1.3)
# one screen pixel of the foreshortened ring covers many strands: pre-average
DENS = gaussian_filter1d(DEN, 4)

# the same maps for the live version (platform/planetGl.ts)
if '--maps' in sys.argv:
    # storms: the bands curl around them, so the turning can be followed
    yy, xx = np.mgrid[0:TH, 0:TW].astype(F)
    sx, sy, add = xx.copy(), yy.copy(), np.zeros_like(xx)
    rng = np.random.default_rng(21)
    # one of Saturn's great white spots, with its trail, and a few small ovals
    storms = [(900, 640, 150, 46, 1.5), (1180, 650, 90, 30, 1.0), (1400, 640, 70, 24, .9), (1600, 652, 60, 20, .7)]
    storms += [(rng.uniform(0, TW), rng.uniform(700, 1420), 46, 18, rng.choice([-.8, .8])) for _ in range(14)]
    for cx, cy, rx, ry, v in storms:
        dx = (xx - cx + TW / 2) % TW - TW / 2
        dy = yy - cy
        e = np.sqrt((dx / rx) ** 2 + (dy / ry) ** 2)
        a = 4.2 * np.exp(-(e / .85) ** 2)
        ca, sa = np.cos(a), np.sin(a)
        u, w = dx / rx, dy / ry
        sx += (u * ca - w * sa - u) * rx
        sy += (u * sa + w * ca - w) * ry
        add += v * np.exp(-(e / .72) ** 4) - v * .55 * np.exp(-((e - 1.12) / .2) ** 2)
    T2 = map_coordinates(TEX, [sy, sx % TW], order=1, mode='nearest') * (1 - .35 * np.clip(np.abs(add), 0, 1)) + add
    b = np.clip(ss(-1.7, 1.7, T2.reshape(TH // 2, 2, TW // 2, 2).mean((1, 3))) * 255, 0, 255).astype(np.uint8)
    Image.fromarray(b, 'L').save(os.path.join(sys.argv[1], 'planet-bands.webp'), quality=80, method=6)
    r = np.concatenate([COL, DENS[:, None]], -1)[::2]
    # colour and density on two rows: alpha would premultiply the colour away
    rows = np.stack([r[:, :3], np.repeat(r[:, 3:], 3, 1)])
    Image.fromarray(np.clip(rows * 255 + .5, 0, 255).astype(np.uint8), 'RGB').save(os.path.join(sys.argv[1], 'planet-ring.png'))


def ring(rr):
    i = np.clip((rr - R0) / (R1 - R0) * (N - 1), 0, N - 1).astype(int)
    return np.where((rr > R0) & (rr < R1), DENS[i], 0), COL[i]


def strip(y0, y1):
    yy, xx = np.mgrid[y0 * K:y1 * K, 0:W * K].astype(F)
    x = (xx + .5 - CX * K) / (R * K)
    y = -(yy + .5 - CY * K) / (R * K)
    S = SUN / np.linalg.norm(SUN)
    ct, st = np.cos(TILT), np.sin(TILT)
    P, A = np.array([0, ct, st]), np.array([0, -st, ct])
    ob = .902
    q2 = x * x + (y / ob) ** 2
    cov = 1 - ss(1 - 1.5 / R, 1 + 1.5 / R, np.sqrt(q2))
    z = np.sqrt(np.maximum(0, 1 - q2))
    nx, ny, nz = x, y / ob, z
    lat = np.arcsin(np.clip(ny * P[1] + nz * P[2], -1, 1))
    lon = np.arctan2(nx, ny * A[1] + nz * A[2])
    t = map_coordinates(TEX, [(.5 - lat / np.pi) * TH - .5, (lon / (2 * np.pi) % 1) * TW], order=1, mode='grid-wrap')
    t = ss(-1.7, 1.7, t)[..., None]
    c0, c1, c2 = np.array([.50, .29, .15]), np.array([.82, .55, .32]), np.array([1., .82, .61])
    alb = np.where(t < .5, c0 + (c1 - c0) * t * 2, c1 + (c2 - c1) * (t - .5) * 2)
    nl = nx * S[0] + ny * S[1] + nz * S[2]
    lit = ss(-.06, .35, nl) * (.12 + .88 * np.maximum(nl, 0))
    pn = ny * P[1] * ob + nz * P[2]
    sn = S @ P
    tt = -pn / (sn if abs(sn) > 1e-3 else 1e-3)
    hx, hy, hz = nx + tt * S[0], ny * ob + tt * S[1], nz + tt * S[2]
    sd, _ = ring(np.sqrt(hx * hx + hy * hy + hz * hz))
    shade = 1 - np.where(tt > 0, sd, 0) * .82
    sunc = np.array([1, .86, .68])
    body = alb * (lit * shade * 2.3)[..., None] * sunc
    body += (np.clip(1 - nz, 0, 1) ** 3.2 * ss(-.25, .6, nl))[..., None] * np.array([1.0, .70, .38]) * .42
    body += alb * np.array([.5, .7, 1.0]) * .012
    zr = -(y * P[1]) / P[2]
    rad = np.sqrt(x * x + y * y + zr * zr)
    dr, cr = ring(rad)
    dp = x * S[0] + y * S[1] + zr * S[2]
    perp = np.sqrt(np.maximum(0, rad ** 2 - dp ** 2))
    sh = 1 - (1 - ss(.93, 1.03, perp)) * (dp < 0)
    fwd = .55 + .45 * np.clip(-(x * S[0] + y * S[1]) / np.maximum(rad, 1e-3), 0, 1)
    rc = cr * (sh * .50 * (.45 + .75 * fwd) + .010)[..., None] * sunc
    fr = dr * .94 * np.where((zr > z) | (cov <= 0), 1, 1 - cov)
    img = body * cov[..., None] * (1 - fr[..., None]) + rc * fr[..., None]
    al = 1 - (1 - cov) * (1 - fr)
    o = np.concatenate([img, al[..., None]], -1).astype(F)
    return o.reshape(y1 - y0, K, W, K, 4).mean((1, 3))


out = np.concatenate([strip(a, min(H, a + STRIP)) for a in range(0, H, STRIP)], 0)
img, al = out[..., :3], out[..., 3]
if '--maps' in sys.argv:   # the live planet draws no bloom: keep only that
    img, al = img * 0, al * 0
for s, w in ((14, .30), (60, .16)):
    img = img + gaussian_filter(np.clip(out[..., :3] - .5, 0, 4), (s, s, 0)) * w
v = img * .85
v = np.clip(v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14), 0, 1)
v = np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-7) ** (1 / 2.4) - .055)
yy, xx = np.mgrid[0:H, 0:W]
edge = ss(0, 40, np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)))
al = np.maximum(al, np.clip(v.max(-1) * 1.05, 0, 1) * edge)
rgb = np.where(al[..., None] > 1e-3, np.minimum(1, v / np.maximum(al, 1e-3)[..., None]), 0)
im = Image.fromarray((np.clip(np.concatenate([rgb, al[..., None]], -1), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
if '--maps' in sys.argv:
    im.resize((W // 2, H // 2), Image.LANCZOS).save(os.path.join(sys.argv[1], 'planet-glow.webp'), quality=80, alpha_quality=90, method=6)
else:
    im.save(os.path.join(sys.argv[1], 'orbit-planet.webp'), quality=82, alpha_quality=85, method=6)
print(im.size)
