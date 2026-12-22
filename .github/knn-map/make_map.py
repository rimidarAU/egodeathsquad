"""Builds the map of the Kessari Republic for the KNN 24 opening titles: relief worn down by its own rivers, land use,
towns and roads. Writes kessari.jpg (colour) and kessari.png (height, shelter, water, towns, woods).
Usage: python make_map.py <output folder>     Needs numpy, scipy, numba, scikit-image, pillow."""
import sys, heapq, numpy as np
from numba import njit
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.graph import MCP_Geometric
from skimage.draw import polygon
from PIL import Image
out = sys.argv[1]
W, H = 960, 640                 # height grid; the country is 450 x 300 units, y up
CW, CH = 2400, 1600             # colour
rng = np.random.default_rng(24)

def spec(w, h, cell, octs, seed, gain=0.5, ridged=False):
    """fractal noise, 0 to 1, cell = size of the largest feature as a share of the height of the map"""
    r = np.random.default_rng(seed); o = np.zeros((h, w)); a = 1; s = 0
    for i in range(octs):
        n = max(2, int(np.ceil(1 / cell * 2 ** i)));  g = r.random((n + 4, int(n * 1.5) + 5))
        if n > h: break
        yy = np.linspace(1, n + 1, h); xx = np.linspace(1, n * 1.5 + 1, w)
        v = nd.map_coordinates(nd.spline_filter(g, 2), np.meshgrid(yy, xx, indexing='ij'), order=2, prefilter=False)
        if ridged: v = 1 - np.abs(2 * v - 1)
        o += v * a; s += a; a *= gain
    return o / s
def sm(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)

# ---- the outline, in units of 1/14.4 of the width; x east, z south
LAND = [(-6.0,-1.0),(-5.0,-2.7),(-3.0,-3.0),(-1.4,-3.75),(0.6,-3.5),(1.7,-3.9),(3.4,-3.0),(4.2,-1.9),(5.9,-2.0),(6.3,-0.5),(5.2,0.6),(4.9,1.5),(5.1,2.9),(3.5,3.3),(2.3,2.3),(1.2,2.9),(0.3,3.9),(-1.9,3.6),(-3.2,2.6),(-3.3,1.5),(-5.2,1.7),(-6.1,0.6),(-4.9,-0.1)]
SITE = dict(quillmarsh=(0.2,0.75),orrin=(5.6,-0.7),tessing=(-0.7,-1.95),dunlow=(2.6,-0.9),pale=(-5.7,0.4),harrow=(-1.7,1.9),caster=(2.4,3.3))
def px(p, w=W, h=H): return ((p[0] * .84 / 14.4 + 0.5) * w, (p[1] * .84 / 9.6 + 0.5) * h)
w0, h0 = W, H
yy, xx = np.mgrid[0:H, 0:W].astype(float)
warp = lambda c, o, s, a: (spec(W, H, c, o, s) - 0.5) * a
X = xx + warp(.3, 7, 1, 210) + warp(.09, 6, 3, 78); Y = yy + warp(.3, 7, 2, 210) + warp(.09, 6, 4, 78)
def sdf(poly):
    m = np.zeros((H, W), bool); p = np.array([px(q) for q in poly]); r, c = polygon(p[:, 1], p[:, 0], (H, W)); m[r, c] = True
    return nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)
base = nd.map_coordinates(sdf(LAND), [Y, X], order=1, mode='nearest')
isl = np.full((H, W), -99.)
for i, (x, z, r) in enumerate([(-6.1,-2.1,20),(-6.35,1.55,17),(-5.4,2.6,24),(-6.5,-0.3,11),(-4.6,2.75,10),(5.9,1.7,18),(6.4,2.4,10),(-2.9,-3.95,13),(4.9,-3.35,17),(5.4,-2.9,9),(2.1,3.95,12)]):
    cx, cy = px((x, z)); isl = np.maximum(isl, r - np.hypot((X - cx) * (0.8 + 0.5 * (i % 3) / 2), Y - cy))
shore = np.maximum(base, isl) + (spec(W, H, .05, 6, 5, .6) - 0.5) * 26 - 30 * sm(.80, .97, spec(W, H, .16, 3, 6, .4, True)) * sm(60, 0, base) + 3
shore -= 60 * sm(46, 6, np.minimum(np.minimum(xx, W - xx), np.minimum(yy, H - yy)))     # open sea all round
lab, n = nd.label(shore > 0); sz = nd.sum(shore > 0, lab, range(n + 1)); land = (shore > 0) & (sz[lab] > 40)
land = nd.binary_fill_holes(land); d = nd.distance_transform_edt(land); sea = nd.distance_transform_edt(~land)

# ---- what pushes the ground up: a main range across the north, a spur to the east, downs in the south-west
def line(pts, width):
    m = np.ones((H, W), bool); p = [px(q) for q in pts]
    for a, b in zip(p, p[1:]):
        for t in np.linspace(0, 1, 400): x = int(a[0] + (b[0] - a[0]) * t); y = int(a[1] + (b[1] - a[1]) * t); m[y, x] = False
    q = nd.distance_transform_edt(m); q = nd.map_coordinates(q, [Y, X], order=1, mode='nearest'); return np.exp(-(q / width) ** 2)
up = 1.0 * line([(-4.6,-1.9),(-3.0,-2.0),(-1.4,-2.7),(0.4,-2.4),(1.8,-2.8),(3.0,-2.2)], 74) + 0.5 * line([(3.0,-2.2),(4.2,-0.9),(4.3,0.6),(4.3,1.9)], 46) + 0.28 * line([(-4.4,0.8),(-2.8,0.6)], 40) + 0.22 * line([(-0.4,3.0),(0.9,2.3)], 34)
up = (up * (0.25 + 1.5 * spec(W, H, .13, 5, 8, .55, True) ** 1.5) + 0.035 + 0.05 * spec(W, H, .1, 4, 9)) * sm(0, 26, d)

@njit(cache=True)
def route(h, land):
    H, W = h.shape; n = H * W; rec = np.arange(n); order = np.empty(n, np.int64); k = 0; f = h.copy(); seen = np.zeros(n, np.bool_); heap = [(0.0, 0)]; heap.pop()
    for y in range(H):
        for x in range(W):
            if not land[y, x]:
                i = y * W + x; seen[i] = True; near = False
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        a = y + dy; b = x + dx
                        if 0 <= a < H and 0 <= b < W and land[a, b]: near = True
                if near: heapq.heappush(heap, (0.0, i))
    while heap:
        v, i = heapq.heappop(heap); order[k] = i; k += 1; y = i // W; x = i % W
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                a = y + dy; b = x + dx
                if 0 <= a < H and 0 <= b < W:
                    j = a * W + b
                    if not seen[j]:
                        seen[j] = True; rec[j] = i; f[a, b] = max(h[a, b], v + 1e-5); heapq.heappush(heap, (f[a, b], j))
    # steepest way down over the filled ground
    for q in range(k):
        i = order[q]; y = i // W; x = i % W
        if not land[y, x]: continue
        best = 0.0
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                a = y + dy; b = x + dx
                if (dy or dx) and 0 <= a < H and 0 <= b < W:
                    s = (f[y, x] - (f[a, b] if land[a, b] else 0.0)) / (1.41421 if dy and dx else 1.0)
                    if s > best: best = s; rec[i] = a * W + b
    return rec, order[:k], f
@njit(cache=True)
def wear(h, land, up, K, dt, scale):
    H, W = h.shape; rec, order, f = route(h, land); A = np.ones(H * W) * scale * scale; z = f.copy().ravel()
    for q in range(len(order) - 1, -1, -1):
        i = order[q]
        if rec[i] != i: A[rec[i]] += A[i]
    for q in range(len(order)):
        i = order[q]; y = i // W; x = i % W
        if not land[y, x]: z[i] = 0; continue
        r = rec[i]; dx = scale * (1.41421 if (r // W != y and r % W != x) else 1.0); F = K * dt * A[i] ** 0.45 / dx
        z[i] = (z[i] + up[y, x] * dt + F * z[r]) / (1 + F)
    return z.reshape(H, W), A.reshape(H, W), rec
def fit(a, w, h, o=1): return nd.zoom(a, (h / a.shape[0], w / a.shape[1]), order=o)
h = None
for div, steps in ((4, 110), (2, 50), (1, 40)):
    w1, h1 = W // div, H // div; L = fit(land.astype(float), w1, h1) > 0.5; U = fit(up, w1, h1)
    h = (np.random.default_rng(3).random((h1, w1)) * 0.4 if h is None else np.maximum(fit(h, w1, h1), 0) + np.random.default_rng(div).random((h1, w1)) * 0.12) * L
    for i in range(steps):
        h, A, rec = wear(h, L, U, 0.055, 1.0, float(div)); h += (nd.gaussian_filter(h, 1) - h) * 0.025 * L
h *= land; print('height', h.max(), np.percentile(h[land], [50, 90, 99]))
h = h / np.percentile(h[land], 99.8)
h = np.where(h > 0, h ** 1.0, 0)
# ---- the mountain lake under Tessing Heights, and two more
lake = np.zeros((H, W), bool)
for (x, z), r, a in (((-0.75,-1.72), 15, 2.6), ((1.35,-1.75), 9, 1.8), ((-2.9,-1.35), 8, 2.2)):
    cx, cy = px((x, z)); e = np.hypot((X - warp(.22,7,1,190)*0 - cx) / a, (Y - cy)); e = np.hypot((xx - cx + (spec(W,H,.07,6,11)-.5)*46) / a, yy - cy + (spec(W,H,.07,6,12)-.5)*46)
    m = e < r; lv = np.percentile(h[m & land], 12); k = sm(r * 2.1, r * 0.95, e); h = h * (1 - k) + np.minimum(h, lv + (e / r > 1) * 0.02 * (e / r - 1)) * k; h[m] = lv; lake |= m
rec, order, f = route(h, land); _, A, _ = wear(h, land, up * 0, 0.0, 1.0, 1.0)
rock = h + (spec(W, H, .035, 5, 14, .6, True) - 0.5) * 0.07 * sm(0.12, 0.5, h) * land
h = np.where(lake, h, rock); h = np.maximum(h, 0.004 * land)
depth = -np.minimum(sea / 70, 1) * (0.7 + 0.6 * spec(W, H, .12, 5, 15)) * 0.4
full = np.where(land, h, depth)

# ---- colour, at twice and a half the detail
s = CW / W; up2 = lambda a, o=1: nd.zoom(a, (CH / H, CW / W), order=o, mode='nearest', grid_mode=True)
fy, fx = np.mgrid[0:CH, 0:CW].astype(float)
soft = nd.gaussian_filter(np.where(land, d, -sea), 0.8); coast = up2(soft, 3) + (spec(CW, CH, .012, 4, 20) - 0.5) * 2.4; onland = coast > 0
hh = up2(h, 1); lk = up2(nd.gaussian_filter(lake.astype(float), 0.7), 3) + (spec(CW, CH, .02, 3, 21) - .5) * 0.25 > 0.5
gy, gx = np.gradient(nd.gaussian_filter(h, 0.7)); slope = up2(np.hypot(gx, gy)) * 100
gup = up2(gy) * 100       # which way the slope faces: snow lies longer on the shaded side
n1 = spec(CW, CH, .11, 7, 30); n2 = spec(CW, CH, .02, 6, 31, .6); n3 = spec(CW, CH, .3, 5, 32); grain = nd.gaussian_filter(rng.random((CH, CW)), 0.7); grain = (grain - .5) / grain.std() * .5
def col(c): return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def lay(img, c, k): c = np.asarray(c); return img + (c - img) * np.clip(k, 0, 1)[..., None]
wet = nd.gaussian_filter(np.log1p(A) * land, 4); wet = up2(wet / wet.max())
# fields: thousands of small uneven plots
def plots(num, seed):
    r = np.random.default_rng(seed); p = r.random((num, 2)) * [CW, CH]; q = np.c_[(fx + (n2 - .5) * 26).ravel(), (fy + (n1 - .5) * 26).ravel()]
    ang = n3.ravel() * 5; dd, ii = cKDTree(p).query(q, k=2, p=1, workers=-1); return ii[:, 0].reshape(CH, CW), (dd[:, 1] - dd[:, 0]).reshape(CH, CW), r
idx, edge, r = plots(190000, 40); pal = np.array([col(c) for c in ('#7f7a50','#8f8657','#6c7447','#747c4c','#626e44','#9a8f62','#857353','#697548','#7b7755','#5a6742')]); tone = 0.9 + 0.2 * r.random(190000)
fields = pal[r.integers(0, len(pal), 190000)][idx] * tone[idx][..., None]; fields = lay(fields, col('#46552f'), (edge < 1.1) * 0.35)
fields = lay(fields, col('#77754c'), .25 + .3 * n1); fields = lay(fields, col('#a08f60'), sm(.5, .75, n3) * .35)
img = np.zeros((CH, CW, 3)) + col('#636c42'); img = lay(img, col('#8a8356'), sm(.42, .62, n1) * .6)                 # rough grass
farm = sm(.17, .07, hh) * sm(2.4, 1.0, slope) * sm(.34, .47, n3 * .6 + n1 * .4 + wet * .08); img = img + (fields - img) * farm[..., None]
wood = sm(.485, .56, n1 * .45 + n2 * .47 + sm(.5, 2.6, slope) * .17 - farm * .06 + sm(.05, .25, hh) * .08) * sm(.42, .28, hh + (n2 - .5) * .2)
img = lay(img, col('#33432c'), wood * .88); img *= (1 + grain * .10 * (0.4 + wood))[..., None]
high = sm(.30, .48, hh + (n2 - .5) * .22); img = lay(img, col('#7f7a5c'), high * .85)
bare = np.clip(sm(3.2, 5.6, slope + (n2 - .5) * 3) * sm(.12, .4, hh) + sm(.58, .74, hh + (n2 - .5) * .2), 0, 1); rockc = col('#6e665c') * (0.72 + .56 * n2)[..., None]; img = img + (rockc - img) * (bare * .9)[..., None]
snow = sm(.52, .66, hh + (n2 - .5) * .24 + (n1 - .5) * .1 - (gup * .035)) * sm(11, 6.5, slope + (n2 - .5) * 5); img = lay(img, col('#eef2f6'), snow * .95)
cliff = sm(3.2, 1.0, coast) * sm(.8, 2.2, slope); beach = sm(2.0, .5, coast) * sm(.53, .60, n3 * .5 + n1 * .5) ; img = lay(img, col('#c9bb95'), beach * .85); img = lay(img, col('#8d8371'), cliff * .5)
# ---- rivers, wider as they gather
riv = np.zeros((CH, CW)); order2 = np.argsort(-A.ravel()); lim = 420
cand = np.flatnonzero((A.ravel() > lim) & land.ravel()); sx = CW / W
from skimage.draw import line_aa
wob = (n2 - .5) * 34
@njit(cache=True)
def stamp(riv, x0, y0, x1, y1, r):
    H, W = riv.shape; n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
    for i in range(n + 1):
        cx = x0 + (x1 - x0) * i / n; cy = y0 + (y1 - y0) * i / n
        for y in range(max(0, int(cy - r - 1)), min(H, int(cy + r + 2))):
            for x in range(max(0, int(cx - r - 1)), min(W, int(cx + r + 2))):
                v = min(1.0, max(0.0, r + 0.5 - ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5)) * min(1.0, r * 1.5)
                if v > riv[y, x]: riv[y, x] = v
def wobble(i):
    y, x = divmod(int(i), W); X_, Y_ = (x + .5) * sx, (y + .5) * sx; a, b = min(CH - 1, int(Y_)), min(CW - 1, int(X_)); return X_ + wob[a, b], Y_ + wob[a, (b + 400) % CW]
for i in cand:
    j = rec[i]; a = wobble(i); b = wobble(j); stamp(riv, a[0], a[1], b[0], b[1], min(2.3, 0.22 + (A.ravel()[i] / 9000) ** .5 * .95))
riv = np.where(onland & ~lk, riv, 0); img = lay(img, col('#35502c'), nd.gaussian_filter(riv, 3) * .7 * (1 - snow))
# ---- towns and the roads between them
town = np.zeros((CH, CW)); T = [px(SITE[k], CW, CH) + (r_,) for k, r_ in (('quillmarsh', 62), ('pale', 30), ('caster', 28), ('dunlow', 24), ('harrow', 24), ('orrin', 19), ('tessing', 11))]
lowr = sm(.16, .03, hh) * sm(2, .7, slope) * (coast > 4) * ~lk
bigriv = nd.gaussian_filter((riv > .9).astype(float), 6)
PLACE = dict(quillmarsh=lambda: sm(.05, .3, bigriv), pale=lambda: sm(26, 9, coast), caster=lambda: sm(26, 9, coast), orrin=lambda: sm(30, 10, coast))
def snap(x, y, R=230, by=None):
    x, y = int(x), int(y); a, b = max(0, y - R), max(0, x - R); q = (lowr if by is None else lowr * by)[a:y + R, b:x + R] * np.exp(-np.hypot(*(np.mgrid[a:min(CH, y + R), b:min(CW, x + R)] - np.array([y, x])[:, None, None])) / 110); j = np.unravel_index(q.argmax(), q.shape); return b + j[1], a + j[0]
NAMES = ('quillmarsh', 'pale', 'caster', 'dunlow', 'harrow', 'orrin', 'tessing'); T = [snap(x, y, by=PLACE[k]() if k in PLACE else None) + (r_,) for k, (x, y, r_) in zip(NAMES, T)]; print(dict(zip(NAMES, T)))
wgt = lowr * (0.15 + nd.gaussian_filter(riv, 14) * 6 + sm(40, 6, coast)) * sm(.2, .5, farm + .2)
for i in range(170):
    q = np.flatnonzero(np.cumsum(wgt.ravel()) >= rng.random() * wgt.sum())[0] if i < 1 else rng.choice(len(flat), p=flat) if False else None
    if i == 0: cs = np.cumsum(wgt.ravel())
    q = np.searchsorted(cs, rng.random() * cs[-1]); y, x = divmod(int(q), CW)
    if min(np.hypot(x - t[0], y - t[1]) - t[2] for t in T) < 24: continue
    T.append((x, y, 3 + rng.exponential(3.2)))
for x, y, r_ in T:
    R = int(r_ * 2.4) + 4; a, b = max(0, y - R), max(0, x - R); s_ = np.s_[a:min(CH, y + R), b:min(CW, x + R)]
    q = np.hypot(fx[s_] - x, fy[s_] - y) / r_; ang = np.arctan2(fy[s_] - y, fx[s_] - x); town[s_] = np.maximum(town[s_], sm(1.35, .35, q + (n2[s_] - .5) * 2.4 + (n1[s_] - .5) * 1.5 + .16 * np.cos(ang * 5 + x)))
town *= onland & ~lk
cost = 1 + 30 * (fit(slope, 600, 400) / 6) ** 1.5 + 60 * (fit(onland.astype(float), 600, 400) < .5) + 25 * (fit(lk.astype(float), 600, 400) > .3) + 2.5 * fit(n1, 600, 400)
road = np.zeros((CH, CW)); done = np.zeros_like(cost, bool)
P = [(min(399, int(y / 4)), min(599, int(x / 4))) for x, y, _ in T]
for i, p in enumerate(P[1:110], 1):
    m = MCP_Geometric(np.where(done, cost * .35, cost)); prev = P[:7] if i < 7 else P[:i]; j = min((q for q in prev if q != p), key=lambda q: np.hypot(q[0] - p[0], q[1] - p[1])); m.find_costs([p], [j]); tr = np.array(m.traceback(j), float)
    done[tuple(tr.astype(int).T)] = True; tr = np.c_[nd.gaussian_filter1d(tr[:, 0], 2, mode='nearest'), nd.gaussian_filter1d(tr[:, 1], 2, mode='nearest')] * 4 + 2
    for a, b in zip(tr, tr[1:]): stamp(road, a[1], a[0], b[1], b[0], .85 if i < 7 else .5)
road *= onland & ~lk; img = lay(img, col('#b9ae93'), road * .6)
g1 = np.random.default_rng(50); tw = n3 * 6; bx = ((fx * np.cos(tw) + fy * np.sin(tw)) // 2); by = ((fy * np.cos(tw) - fx * np.sin(tw)) // 2); blk = (np.sin(bx * 12.9898 + by * 78.233) * 43758.5453) % 1
tc = np.array([col(c) for c in ('#a79b8c','#8f867c','#b9ab98','#9a7f6c','#7d786f','#c4bcae')])[(blk * 6).astype(int)]; street = ((bx % 6 == 0) | (by % 7 == 0)); tc = np.where(street[..., None], col('#6f6a64'), tc); dens = np.clip(town * 1.25 - blk * .45 + (blk > .8) * 0, 0, 1); img = img + (tc - img) * (sm(.1, .5, dens) * .88)[..., None]
img = lay(img, col('#33505a'), riv * .85)
# ---- the sea: pale over the sand, then green, then dark
dp = np.clip(-coast / s * 0 + -coast, 0, None); dd = dp * (0.55 + .9 * n1) ; seac = lay(np.zeros((CH, CW, 3)) + col('#123f5c'), col('#1e6a7c'), sm(46, 8, dd)); seac = lay(seac, col('#4d9c98'), sm(13, 1, dd) * .75); seac = lay(seac, col('#0d3049'), sm(50, 170, dd))
rim = np.minimum(np.minimum(fx, CW - fx), np.minimum(fy, CH - fy)); seac = lay(seac, col('#0f3650'), sm(150, 6, rim))
img = np.where(onland[..., None], img, seac); foam = sm(1.1, .1, np.abs(coast + .5)) * sm(.45, .62, n2 + .1 * n1); img = lay(img, col('#dfe6e2'), foam * .55 * ~onland)
img = np.where(lk[..., None], col('#1f5667'), img)
print('land', land.mean(), 'towns', len(T))
Image.fromarray((np.clip(img, 0, 1) * 255).astype('uint8')).save(out + '/kessari.jpg', quality=82, optimize=True, progressive=True)
# ---- data: high byte, low byte, shelter; and below it water, towns, woods
ao = np.ones((H, W)); hz = np.maximum(full, 0)
for sg in (3, 8, 20): ao -= np.clip((nd.gaussian_filter(hz, sg) - hz) * 3.2, 0, .3)
v = np.clip((full + 0.5) / 1.8, 0, 1) * 65535; v = v.astype(int); dn = lambda a: nd.zoom(nd.gaussian_filter(a, 1.0), (H / CH, W / CW), order=1, grid_mode=True, mode='nearest')
water = np.clip(np.maximum(dn((~onland | lk).astype(float)), dn(riv) * .8), 0, 1); b8 = lambda a: (np.clip(a, 0, 1) * 255).astype('uint8')
top = np.dstack([(v >> 8).astype('uint8'), (v & 255).astype('uint8'), b8(ao)]); bot = np.dstack([b8(water), b8(dn(np.clip(town + road * .25, 0, 1))), b8(dn(wood * onland * (1 - bare)))])
Image.fromarray(np.vstack([top, bot])).save(out + '/kessari.png', optimize=True)
