# mountains worn down by water, for the scenes: python3 relief.py lake
import sys, re, numpy as np
src = open('../map/make_map.py').read(); a = src.index('@njit(cache=True)\ndef route'); b = src.index('def fit(', a)
import heapq
from numba import njit
from scipy import ndimage as nd
exec(src[src.index('def spec('):src.index('# ---- the outline')]); exec(src[a:b].replace('cache=True', 'cache=False'))
def grow(n, up, steps=(90, 45, 26), K=.055, seed=3):
    h = None
    for div, st in zip((4, 2, 1), steps):
        m = n // div; L = np.ones((m, m), bool); L[-1] = L[0] = False; L[:, 0] = L[:, -1] = False; U = nd.zoom(up, m / n, order=1); r = np.random.default_rng(seed + div).random((m, m))
        h = r * .4 if h is None else nd.zoom(h, 2, order=1) + r * .1
        h *= L
        for i in range(st): h, A, rec = wear(h, L, U, K, 1., float(div)); h += (nd.gaussian_filter(h, 1) - h) * .02
    return h, A
@njit(cache=False)
def slump(h, lim, it):
    # loose rock slides until no face is steeper than lim
    H, W = h.shape
    for k in range(it):
        d = np.zeros_like(h)
        for y in range(1, H - 1):
            for x in range(1, W - 1):
                for a, b, q in ((0, 1, 1.), (1, 0, 1.), (1, 1, 1.414), (1, -1, 1.414)):
                    e = h[y, x] - h[y + a, x + b]; o = abs(e) - lim[y, x] * q
                    if o > 0:
                        m = .16 * o * (1 if e > 0 else -1); d[y, x] -= m; d[y + a, x + b] += m
        h = h + d
    return h
if sys.argv[1] == 'lake':
    n = 640; y, x = np.mgrid[0:n, 0:n] / n      # y 0 far, 1 near
    up = (.25 + 1.3 * spec(n, n, .22, 5, 5, .55, True) ** 1.4) * (sm(.92, .35, y + .12 * (spec(n, n, .3, 3, 9) - .5)) * .9 + .06) * (1 - .55 * np.exp(-((x - .52) / .10) ** 2) * sm(.0, .5, y)) + .02
    h, A = grow(n, up); h = h / h.max(); h = h ** 1.05 * 1500; h = slump(h.astype('f8'), 8.14 * (.62 + .75 * spec(n, n, .12, 6, 21, .6)), 220) / 1500; h = h / h.max(); h += (spec(n, n, .03, 5, 14, .6, True) - .5) * .022 * sm(.05, .4, h); np.save('lake.npy', h.astype('f4')); print(h.max(), np.percentile(h, [10, 50, 90]))

if sys.argv[1] == 'isles':
    n = 800; y, x = np.mgrid[0:n, 0:n] / n; k = spec(n, n, .16, 4, 31, .55)
    m = np.zeros((n, n))
    for cx, cy, r, a in ((.10, .62, .20, 1.), (.28, .22, .13, 1.1), (.44, .10, .10, .9), (.60, .20, .09, .8), (.92, .50, .22, 1.15), (.80, .16, .14, 1.3), (.04, .20, .12, 1.)): m = np.maximum(m, a * sm(1.25, .35, np.hypot(x - cx, (y - cy)) / r + .7 * (k - .5)))
    up = m * (.35 + 1.1 * spec(n, n, .15, 5, 8, .55, True) ** 1.3); L = m > .02
    h = None
    for div, st in zip((4, 2, 1), (90, 45, 26)):
        q = n // div; Lz = nd.zoom(m, q / n, order=1)[:q, :q] > .03; Lz[0] = Lz[-1] = False; Lz[:, 0] = Lz[:, -1] = False; U = nd.zoom(up, q / n, order=1); h = np.random.default_rng(div).random((q, q)) * .4 if h is None else nd.zoom(h, 2, order=1); h = h * Lz
        for i in range(st): h, A, rec = wear(h, Lz, U, .055, 1., float(div)); h += (nd.gaussian_filter(h, 1) - h) * .02
    h = h / h.max() * 620; h = slump(h.astype('f8'), 6.25 * (.75 + .9 * spec(n, n, .12, 6, 21, .6)), 160); h += (spec(n, n, .02, 5, 14, .6, True) - .5) * 14 * sm(5, 60, h); d = nd.distance_transform_edt(h < 1); h = np.where(h < 1, -np.minimum(d * 2, 40) - 1, h); np.save('isles.npy', h.astype('f4')); print(h.max())
