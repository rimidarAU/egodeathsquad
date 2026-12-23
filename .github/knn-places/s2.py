from s1 import *
def sample(Z, x0, x1, y0, y1, x, y):
    from scipy.ndimage import map_coordinates as mc
    ny, nx = Z.shape; x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); one = x.ndim == 0; x, y = np.atleast_1d(x, y); r = mc(Z, [np.clip((y1 - y) / (y1 - y0) * (ny - 1), 0, ny - 1), np.clip((x - x0) / (x1 - x0) * (nx - 1), 0, nx - 1)], order=1); return r[0] if one else r
def tilt(Z, dx): a, b = np.gradient(Z, dx); return 1 / np.sqrt(1 + a * a + b * b)
def merge(b, h):
    M = b.M; n = len(b.v); b.v += [tuple(M @ Vector(v)) for v in h.v]; mi = [b.mi(m) for m in h.mats]; b.f += [[n + i for i in f] for f in h.f]; b.m += [mi[i] for i in h.m]; b.sm += h.sm
def put(o, *pl):
    """pl: x, y, z, turn, size; the first moves the object, the rest are linked copies"""
    for i, (x, y, z, r, k) in enumerate(pl): q = o if i == 0 else o.copy(); (i and C.collection.objects.link(q)); q.location = (x, y, z); q.rotation_euler = (0, 0, r); q.scale = (k,) * 3
def ship(name='ship'):
    navy = plain('navy', '#16233f', .4, 0, .15); red = plain('boot', '#8e2219', .5); wh = plain('sw', '#e8e6df', .45); wood = plain('deck', '#7a5a3a', .7); gl = panes('sg'); dk = plain('sd', '#23262b', .5); b = B(); n = 40; S_ = []
    for i in range(n + 1):
        t = i / n; w = 6.2 * (1 - max(0, (t - .66) / .34) ** 2.2) * (1 - .35 * max(0, (.10 - t) / .10) ** 2); sh = 5.2 + 2.6 * max(0, t - .6) ** 1.5 * 4 + .8 * max(0, .25 - t); S_.append((-32 + 64 * t + (3 * max(0, t - .8) * 5 * 0), w, sh))
    for q in (-1, 1):
        for a, c in zip(S_, S_[1:]):
            for z0, z1, m, f0, f1 in ((-2, .7, red, .72, .84), (.7, 1, navy, .84, 1.)):
                za = (z0, a[2]) if z1 == 1 else (z0, .7); zc = (z0, c[2]) if z1 == 1 else (z0, .7); b.put([(a[0], q * a[1] * f0, za[0]), (c[0], q * c[1] * f0, zc[0]), (c[0], q * c[1] * f1, zc[1]), (a[0], q * a[1] * f1, za[1])], [(0, 1, 2, 3)], m, True)
            b.put([(a[0], q * a[1], a[2]), (c[0], q * c[1], c[2]), (c[0], q * c[1] * 1.01, c[2] + .28), (a[0], q * a[1] * 1.01, a[2] + .28)], [(0, 1, 2, 3)], wh)
    b.poly([(a[0], a[1] * .98, a[2] - .9) for a in S_] + [(a[0], -a[1] * .98, a[2] - .9) for a in reversed(S_)], wood); b.poly([(S_[0][0], q * S_[0][1] * f, z) for q, f, z in ((-1, .8, -2), (1, .8, -2), (1, 1, S_[0][2]), (-1, 1, S_[0][2]))], navy)
    for x, w, d, z, h in ((-14, 24, 10.4, 4.3, 3.0), (-14, 21, 9.4, 7.3, 2.8), (-10, 10, 8.6, 10.1, 2.8)):
        b.box(x, 0, z, w, d, h, wh); b.box(x, 0, z + h, w + 1.2, d + 1.0, .16, wh)
        for q in (-1, 1): [b.win(x - w / 2 + 1.2 + i * 1.55, q * d / 2, z + h * .42, .8, .85, q * math.pi / 2, gl, wh, (0, 0), False) for i in range(int((w - 1.6) / 1.55))]
        [b.win(x + w / 2, -d / 2 + .9 + i * 1.3, z + h * .42, .95, .95, 0, gl, wh, (0, 0), False) for i in range(int((d - 1) / 1.3))]
        for q in (-1, 1): b.tube([(x - w / 2 - .4, q * (d / 2 + .4), z + h + 1.1), (x + w / 2 + .4, q * (d / 2 + .4), z + h + 1.1)], .04, wh, 4)
    b.lathe([(1.7, 10), (1.6, 14.4)], red, 32, -19, 0); b.lathe([(1.62, 14.4), (1.6, 16)], dk, 32, -19, 0); b.tube([(-8, 0, 12), (-8, 0, 21)], .14, wh); b.tube([(20, 0, 4.5), (20, 0, 15)], .18, wh); b.tube([(20, 0, 6), (9, 0, 13)], .1, wh); b.box(12, 0, 4.4, 7, 6, 1.2, dk); b.box(22, 0, 4.6, 5, 5, 1.1, dk)
    for q in (-1, 1): [b.box(-20 + i * 6, q * 5.1, 10.3, 4.2, 1.3, 1.1, plain('lb', '#c96a1f', .5)) for i in range(2)]
    return b.build(name)
def autumn():
    return leafmat('au1', '#6e3410', '#c8892a', .45), leafmat('au2', '#5a4a14', '#b79a34', .45), leafmat('au3', '#33431c', '#77803a', .4)
def woods(name, pts, protos):
    pts = np.asarray(pts); q = np.arange(len(pts)) % len(protos)
    for i, o in enumerate(protos): scatter('%s%d' % (name, i), pts[q == i], o)
def scene_islands():
    sky(38, 118, .10, .7, clouds=.70, seed=3.4, cscale=(.6, .8, 1), cpow=9., sunpow=6.5, suncol=(1., .93, .82)); C.scene.view_settings.exposure = .1
    sea('#07313c', .55, scale=.09); z = np.load('isles.npy'); X0, X1, Y0, Y1 = -1000, 1000, -700, 2700; z = np.where(z > 0, z * .52, z); n = z.shape[0]; grid('isles', X0, X1, Y0, Y1, z, earth('ig', ('#364a20', '#6e7a3a'), ('#4a4742', '#a39c8e'), .03, (.60, .74), damp=6., bd=5.)); st = tilt(z, 3.2); rng = np.random.default_rng(1)
    k = 260000; x, y = rng.uniform(X0, X1, k), rng.uniform(Y0, Y1, k); q = sample(z, X0, X1, Y0, Y1, x, y); s = sample(st, X0, X1, Y0, Y1, x, y); w = fbm(x * .004, y * .004, 0, 4); m = (q > 4) & (q < 175 + 90 * w) & (s > .70) & (w > -.12); lf, tr = leaves(); lb = leafmat('lv', '#2c4a1e', '#6d8238', .35); print('trees', m.sum()); P = np.c_[x, y, q - .5, rng.uniform(7, 14, k), rng.random(k) * 6][m]; woods('w', P, [conifer(1, lf, tr, 22), leafy(1, lb, tr, 22, 90, size=.026), leafy(2, lb, tr, 22, 90, size=.026)])
    sh = ship(); put(sh, (52, 210, 0, -1.95, 1.3)); so = sailboat(plain('hr', '#7a1f1a', .4), plain('sail', '#eee8dc', .9, 0, .03), plain('wd', '#6b4a2e', .6)).build(); put(so, (-38, 78, 0, .7, 1.4), (-110, 420, 0, 2.7, 1.5), (120, 560, 0, .4, 1.5), (-30, 700, 0, 1.0, 1.5))
    haze(.00016, rgb('#c8dcf2'), 9000, 500); return dict(w=((0, -60, 21), (10, 900, 75), 54), t=((14, -60, 21), (40, 500, 60), 34))
def dome(b, x, y, z, r, cu, stone, gl, gold, drum=True):
    """drum with columns and arched windows, ribbed copper dome, lantern and finial"""
    H = r * 1.05; b.lathe([(r * 1.22, z), (r * 1.22, z + r * .16), (r * 1.12, z + r * .2), (r * .9, z + r * .2)], stone, 72, x, y); b.lathe([(r * .9, z + r * .2), (r * .9, z + H)], stone, 72, x, y); n = 16
    for i in range(n):
        a = (i + .5) / n * 6.283; b.lathe([(r * .055, z + r * .2), (r * .048, z + H * .93)], stone, 14, x + math.cos(a) * r * 1.05, y + math.sin(a) * r * 1.05); a = i / n * 6.283; b.win(x + math.cos(a) * r * .895, y + math.sin(a) * r * .895, z + r * .36, r * .17, r * .5, a, gl, stone, (1, 2), False, arch=True)
    b.lathe([(r * .9, z + H * .93), (r * 1.13, z + H * .93), (r * 1.16, z + H * .97), (r * 1.18, z + H * 1.02), (r * 1.02, z + H * 1.06), (r * 1.0, z + H * 1.14)], stone, 72, x, y); zz = z + H * 1.14; b.lathe([(math.cos(t) * r, zz + math.sin(t) * r * 1.02) for t in np.linspace(0, 1.38, 20)], cu, 96, x, y, curve=True)
    for i in range(24): a = i / 24 * 6.283; b.tube([(x + math.cos(a) * math.cos(t) * r * 1.004, y + math.sin(a) * math.cos(t) * r * 1.004, zz + math.sin(t) * r * 1.024) for t in np.linspace(0, 1.38, 12)], r * .012, cu, 5)
    zt = zz + r * 1.0; b.lathe([(r * .24, zt - r * .02), (r * .24, zt + r * .05), (r * .16, zt + r * .05), (r * .16, zt + r * .36), (r * .22, zt + r * .38), (r * .22, zt + r * .42)], stone, 32, x, y); [b.win(x + math.cos(i / 8 * 6.283) * r * .158, y + math.sin(i / 8 * 6.283) * r * .158, zt + r * .09, r * .07, r * .22, i / 8 * 6.283, gl, stone, (0, 0), False, arch=True) for i in range(8)]
    b.lathe([(r * .2 * math.cos(t), zt + r * .42 + r * .2 * math.sin(t)) for t in np.linspace(0, 1.5, 8)], cu, 32, x, y, curve=True); b.lathe([(r * .05 * math.sin(t), zt + r * .67 - r * .05 * math.cos(t)) for t in np.linspace(0, 3.14, 8)], gold, 16, x, y, curve=True); b.tube([(x, y, zt + r * .6), (x, y, zt + r * .95)], r * .012, gold)
def copper(): return mat('copper', lambda n, l, p: (l.new(ramp(n, l, noise(n, l, 1., 9, .65, sc(n, l, pos(n), (.8, .8, .16))), [(.3, rgb('#2f5a50')), (.5, rgb('#5d9485')), (.7, rgb('#86b3a2'))]), p.inputs['Base Color']), setattr(p.inputs['Roughness'], 'default_value', .6)))
def gilt(): return plain('gold', '#d8a441', .28, 1., .05)
def portico(b, x, y, z, n, gap, h, r, depth, stone, ped=True):
    """columns in front, facing -y, with entablature and pediment"""
    w = (n - 1) * gap; [b.column(x - w / 2 + i * gap, y, z, h, r, stone) for i in range(n)]; [b.column(x + q * w / 2, y + gap, z, h, r, stone, 24) for q in (-1, 1)]; W = w + r * 3.4; e = z + h; b.box(x, y + depth / 2 - r * 1.5, e, W, depth, r * .9, stone); b.box(x, y + depth / 2 - r * 1.5, e + r * .9, W * .995, depth - .1, r * 1.5, stone); b.box(x, y + depth / 2 - r * 1.5, e + r * 2.4, W + r * 1.4, depth + r * .7, r * .5, stone)
    for i in range(int(W / (r * .7))): b.box(x - W / 2 + (i + .5) * r * .7, y - r * 1.62, e + r * 2.1, r * .35, r * .4, r * .3, stone)
    if ped:
        t = e + r * 2.9; H = W * .17; Y0 = y - r * 1.5; b.put([(x - W / 2, Y0 + r * .5, t), (x + W / 2, Y0 + r * .5, t), (x, Y0 + r * .5, t + H)], [(0, 1, 2)], stone); b.gable(x, y + depth / 2 - r * 1.5, t, W, depth, H, stone, stone, r * .7, 'y', r * .55); return t + H
def scene_harbour():
    sky(36, 128, .11, .8, clouds=.66, seed=6.3, cscale=(.7, .9, 1), cpow=8.5, sunpow=6.5, suncol=(1., .92, .8)); C.scene.view_settings.exposure = .1
    sea('#0b2f3a', .30, scale=.35, stretch=(1, 2.2, 1)); st = masonry('hst', '#c9b896', '#d8caa9', 1.3, .55, .012, .3, grime=.35); q = masonry('quay', '#7b7468', '#8f887a', 1.6, .7, .03, .8, grime=.7); gl = panes('hg'); cu = copper(); go = gilt(); slate = tiles('slate', ('#39424f', '#46505e', '#2a2f38')); fr = plain('fr', '#e9e4d8', .5); b = B()
    b.box(0, 60, -6, 420, 90, 8.4, q); pav = masonry('pave', '#8c8475', '#a0988a', .5, .5, .03, .4); b.box(0, 60.3, 2.4, 420, 90, .12, pav); [b.box(-205 + i * 2.05, 15.4, 2.4, 2., .9, .25, q) for i in range(200)]
    # the customs house
    W, D, H = 46, 22, 15.; cx, cy = 8, 48; b.box(cx, cy, 2.4, W + 1.4, D + 1.4, 1.6, st); b.box(cx, cy, 4., W, D, H, st); b.box(cx, cy, 11.2, W + .5, D + .5, .45, st); b.box(cx, cy, 19., W + 1.5, D + 1.5, .7, st); b.box(cx, cy, 19.7, W + .4, D + .4, 1.0, st); b.hip(cx, cy, 20.7, W - 1, D - 1, 5.2, slate, 0.)
    for f, (z, h, a) in enumerate(((5.6, 3.9, True), (12.6, 3.9, False))):
        for i in range(13):
            x = cx - W / 2 + (i + .5) * W / 13
            if abs(x - cx) > 8.6: b.win(x, cy - D / 2, z, 1.6, h, -math.pi / 2, gl, st, (1, 3), True, arch=a)
        for q_ in (0, math.pi): [b.win(cx + math.cos(q_) * W / 2, cy - D / 2 + (i + .5) * D / 6, z, 1.6, h, q_, gl, st, (1, 3), True, arch=a) for i in range(6)]
    [b.box(cx + s * W / 2, cy - D / 2, 4., 1.6, 1.6, 15., st) for s in (-1, 1)]; pf = cy - D / 2 - 5.2; portico(b, cx, pf, 4., 6, 3.3, 12.6, .72, 7.4, st); [b.box(cx, pf - 1.6 - i * .45, 2.4, 22 + i * .5, 3 + i * .9 - 1, 1.6 - i * .27, st) for i in range(6)]
    for i in range(5): b.win(cx - 6.6 + i * 3.3, cy - D / 2, 4.1, 1.7, 5. if i == 2 else 4.6, -math.pi / 2, plain('door', '#3a2418', .4) if i == 2 else gl, st, (1, 3), False, arch=True)
    b.box(cx, cy, 20.5, 12, 12, 5., st); dome(b, cx, cy, 25.5, 4.6, cu, st, gl, go)
    # gabled merchants' houses either side
    rng = random.Random(5); cols = ['#c4604a', '#d99a5b', '#e0c48c', '#8fa9a6', '#e8dfca', '#a9473a', '#d3b06a', '#7f9bb0', '#d8a99a', '#c9cdb8']; rf = tiles('hr', ('#8a3a26', '#9c4a30', '#4a2a20')); 
    for sg in (-1, 1):
        x = cx + sg * (W / 2 + 2.5); i = 0
        while abs(x) < 190: w = rng.uniform(7.5, 11); h = rng.uniform(11, 16.5); c = plaster('pl%d%d' % (sg, i), [rng.choice(cols)], .45); b.at(x + sg * w / 2, 44 + rng.uniform(-.6, .6), 2.4); hh = house(i, w, 12, h, 4 if h > 13 else 3, c, rng.choice((rf, rf, slate)), gl, fr, 1.25, None, 'y', masonry('chm', '#8a4a34', '#9b5a40', .25, .09), cols=3); merge(b, hh); x += sg * (w + .02); i += 1
    b.at(); iron = plain('iron', '#20262b', .45, .6)
    for i in range(15): x = -98 + i * 14; b.tube([(x, 18.5, 2.4), (x, 18.5, 7)], .07, iron); b.lathe([(.1, 7), (.32, 7.2), (.36, 7.9), (.05, 8.3)], glow('lm', '#fff1d0', .6), 10, x, 18.5); b.lathe([(.28, 2.4), (.2, 2.7), (.3, 3.0), (0, 3.1)], iron, 14, x + 6, 16.2)
    # a quayside crane
    ye = plain('crane', '#2d5f7c', .45); rd = plain('crane2', '#b5542a', .5); X = -26
    for a in (-2.6, 2.6):
        for d in (20, 25.2): b.tube([(X + a, d, 2.4), (X + a * .8, 22.6 + (d - 22.6) * .8, 12)], .28, ye)
        b.tube([(X + a, 20, 3), (X + a * .8, 24.6, 12)], .12, ye); b.tube([(X + a, 25.2, 3), (X + a * .8, 20.5, 12)], .12, ye)
    b.box(X, 22.6, 12, 6, 6, .5, ye); b.box(X + .5, 22.6, 12.5, 4.4, 3.8, 3.4, rd); b.gable(X + .5, 22.6, 15.9, 4.4, 3.8, 1.2, slate, rd, .2); tip = Vector((X - 13, 10.5, 27)); ro = Vector((X - 1, 21.6, 13.4))
    for o in ((-.7, .7, 0), (.7, -.7, 0), (0, 0, 1.3)): b.tube([ro + Vector(o), tip], .13, rd)
    for i in range(12): t0, t1 = i / 12, (i + 1) / 12; f = lambda t, o: ro + Vector(o) * (1 - t) + (tip - ro) * t; b.tube([f(t0, (-.7, .7, 0)), f(t1, (0, 0, 1.3)), f(t1, (.7, -.7, 0)), f(t0, (-.7, .7, 0))], .05, rd, 4)
    b.tube([tip, (X, 23, 17.5)], .05, iron, 4); b.tube([tip, tip - Vector((0, 0, 11))], .04, iron, 4); b.box(tip.x, tip.y, tip.z - 13, 3, 2.2, 1.9, plain('crate', '#8a6236', .8)); cr = plain('crate', '#8a6236', .8); r2 = random.Random(1); [b.box(r2.choice((-1, 1)) * r2.uniform(20, 60) + 6, r2.uniform(19, 26), 2.5, 1.5, 1.4, r2.uniform(.9, 2.4), cr, r2.uniform(-.3, .3)) for i in range(26)]; b.build('quay')
    so = sailboat(plain('hr', '#22405c', .4), plain('sail', '#eee8dc', .9, 0, .03), plain('wd', '#6b4a2e', .6)); s2 = B(); wd = plain('wd', '#6b4a2e', .6)
    # moored fishing boats: hull, wheelhouse and bare masts
    def smack(c, nm):
        f = sailboat(plain(nm, c, .45), wd, wd); keep = [i for i in range(len(f.f)) if not (f.mats[f.m[i]].name.startswith('wd') and f.sm[i] and len(f.f[i]) == 4 and max(f.v[j][2] for j in f.f[i]) > 3 and min(abs(f.v[j][0] - .6) for j in f.f[i]) > .3)]; f.f = [f.f[i] for i in keep]; f.m = [f.m[i] for i in keep]; f.sm = [f.sm[i] for i in keep]; f.box(-1.6, 0, 1., 2., 1.6, 2.1, plain('wh', '#e6e1d4', .5)); f.box(-1.6, 0, 3.1, 2.4, 2., .14, plain(nm, c, .45)); f.win(-.6, 0, 2.1, 1.1, .7, 0, gl, wd, (1, 0), False); f.win(-1.6, -.8, 2.1, 1.1, .7, -math.pi / 2, gl, wd, (1, 0), False); return f.build(nm)
    put(smack('#9c2f22', 'bo1'), (-12, 9, 0, .15, 1.5), (52, 11, 0, 3.3, 1.35), (-62, 10, 0, .05, 1.4)); put(smack('#1f5a6b', 'bo2'), (30, 9, 0, 3.05, 1.5), (-40, 11, 0, 3.2, 1.3), (74, 9, 0, .1, 1.5)); put(so.build(), (-4, -14, 0, .5, 1.15)); haze(.00025, rgb('#cfe0f2'), 3000, 200)
    return dict(w=((-12, -66, 9.5), (2, 40, 16.5), 54), t=((4, -84, 9), (7, 40, 20), 32))
def dale(X, Y, bend, w, hl, hr, wide=7.):
    """a valley: signed distance from the river, floor and hills"""
    r = bend(Y); d = X - r; a = abs(d); k = np.where(d < 0, hl, hr); f = fbm(X * .0035, Y * .0035, 1, 5); return d, k * ss(w * 1.3, w * wide + 40 * f, a) ** 1.1 * (1 + .55 * f) + 3.2 * ss(w * .9, w * 1.35, a) - 4 + 1.6 * fbm(X * .03, Y * .03, 2, 5)
def viaduct(b, x0, x1, y, top, st, n=None, z0=-6, w=8, pier=3.2, bay=16.):
    n = n or int((x1 - x0) / bay); bay = (x1 - x0) / n; r = (bay - pier) / 2; b.at(x0, y, 0); b.arcade(n, bay, pier, top - 3.2 - r, top, w, st, z0=z0, seg=18); b.box((x1 - x0) / 2, 0, top, x1 - x0, w + 1.1, .55, st); b.box((x1 - x0) / 2, 0, top + .55, x1 - x0, w + .3, .1, plain('ballast', '#5f5850', .95, 0, .3, .8, 9.))
    for q in (-1, 1): b.box((x1 - x0) / 2, q * (w / 2 + .1), top + .55, x1 - x0, .55, 1.25, st); b.box((x1 - x0) / 2, q * (w / 2 + .1), top + 1.8, x1 - x0, .8, .2, st)
    for i in range(n + 1):
        for q in (-1, 1): b.box(i * bay, q * (w / 2 + .35), z0, pier * .62, .9, top - z0, st); b.box(i * bay, q * (w / 2 + .5), z0, pier * .95, 1.6, top - 3.2 - r - z0 - .4, st, taper=.94); b.box(i * bay, q * (w / 2 + .5), top - 3.6 - r, pier * 1.05, 1.9, .5, st)
    b.at()
def scene_valley():
    sky(23, 74, .17, 1.6, clouds=.58, seed=1.7, cscale=(.5, .8, 1), ctint=(1., .88, .74), cpow=5.5, sunpow=6., suncol=(1., .74, .46)); C.scene.view_settings.exposure = .3
    n = 900; X0, X1, Y0, Y1 = -800, 800, -160, 1700; X, Y = np.meshgrid(np.linspace(X0, X1, n), np.linspace(Y1, Y0, n)); bend = lambda y: 60 * np.sin(y / 230. + .5) + 26 + y * .06; d, Z = dale(X, Y, bend, 27, 150, 135, 15.); grid('dale', X0, X1, Y0, Y1, Z, earth('dg', ('#59592a', '#a08f48'), ('#5a4c3a', '#a08b6c'), .05, (.60, .74), bd=2.)); sea('#16302f', .16, scale=.3, size=6000)
    rng = np.random.default_rng(3); k = 120000; x, y = rng.uniform(X0, X1, k), rng.uniform(Y0, Y1, k); q = sample(Z, X0, X1, Y0, Y1, x, y); dd = sample(d, X0, X1, Y0, Y1, x, y); w = fbm(x * .012, y * .012, 4, 4); e = np.where(dd < 0, -.18, .10); m = (q > 3.) & (w > e) & (abs(dd) > 40) & (rng.random(k) < .55) & ~((abs(x - 12) < 26) & (y < 0)) & (np.hypot(x - 30, y + 130) > 45); A, Bq, G = autumn(); tr = bark(); print('trees', m.sum()); P = np.c_[x, y, q - .4, rng.uniform(9, 17, k), rng.random(k) * 6][m]; lf, _ = leaves(); woods('w', P, [leafy(1, A, tr, 30, 170), leafy(2, Bq, tr, 30, 170), leafy(3, G, tr, 30, 170), leafy(4, A, tr, 26, 170), leafy(5, Bq, tr, 34, 170), conifer(3, lf, tr, 26)])
    b = B(); st = masonry('vst', '#a8987c', '#bbab8d', 1.6, .7, .015, .5); viaduct(b, -190, 330, 640, 62, st, 20, w=10, pier=5.2); wl = plaster('vw', ['#e6dcc6'], .4); rf = tiles('vr', ('#8c3b26', '#a04a2e', '#4b2a20')); gl = panes('vg'); fr = plain('vf', '#e9e4d8')
    for i, (hx, hy, r) in enumerate([(float(bend(yy)) + dx, yy, rr) for dx, yy, rr in ((64, 120, .4), (76, 175, -.5), (62, 262, .2), (84, 300, .9), (-66, 330, 1.2), (70, 420, .1), (-72, 210, .3))]): hz = float(sample(Z, X0, X1, Y0, Y1, np.array(hx), np.array(hy))); b.at(hx, hy, hz + .3, r); merge(b, house(i, 11, 7, 5.6, 2, wl, rf, gl, fr, .85, None, 'x', st))
    b.at(); b.build('v'); gm = leafmat('blades', '#6a6530', '#b7a55a', .4); x, y = rng.uniform(-60, 120, 70000), rng.uniform(-155, 40, 70000); q = sample(Z, X0, X1, Y0, Y1, x, y); m = q > 1.; scatter('g', np.c_[x[m], y[m], q[m] - .1, rng.uniform(.6, 1.5, m.sum()), rng.random(m.sum()) * 6], tuft(1, gm))
    haze(.00034, rgb('#ffe2b8'), 5000, 330); ez = float(sample(Z, X0, X1, Y0, Y1, np.array(-34.), np.array(-150.))); print('eye ground', ez); return dict(w=((-14, -150, 58), (50, 420, 22), 54), t=((14, -150, 58), (62, 420, 30), 34))
def train(b, x, z, y, n=4):
    gr = plain('tgr', '#1f4a33', .35, 0, .08); cr = plain('tcr', '#d9cfae', .5); rf = plain('trf', '#4a4d50', .6); blk = plain('tbk', '#17191b', .4, .4); rd = plain('trd', '#8f1d17', .3, 0, .06); br = plain('tbr', '#b98f3e', .25, 1.); gl = panes('tg')
    for i in range(n):
        c = x - 9 - i * 16.4 - 9.5; b.box(c, y, z + 1.0, 15.4, 2.8, 1.35, gr); b.box(c, y, z + 2.35, 15.4, 2.8, 1.05, cr); b.box(c, y, z + 3.4, 15.4, 2.8, .25, gr); 
        prv = None
        for t in np.linspace(0, math.pi, 9): p = (math.cos(t) * 1.55, z + 3.65 + math.sin(t) * .6); (prv and b.put([(c - 7.8, y + prv[0], prv[1]), (c + 7.8, y + prv[0], prv[1]), (c + 7.8, y + p[0], p[1]), (c - 7.8, y + p[0], p[1])], [(0, 1, 2, 3)], rf, True)); prv = p
        for q in (-1, 1): [b.win(c - 6.6 + j * 1.65, y + q * 1.4, z + 2.42, 1.1, .85, q * math.pi / 2, gl, gr, (0, 0), False) for j in range(9)]
        for w in (-5.6, -3.6, 3.6, 5.6): [b.put(*wheel(c + w, y + q * 1.1, z + .5, .5), blk) for q in (-1, 1)]
        b.box(c, y, z + .6, 13, 2., .4, blk)
    e = x - 9; pts = [(e + a, y, z + 2.55) for a in (0, 9.6)]; b.tube([(e + 1, y, z + 2.5), (e + 9, y, z + 2.5)], 1.02, rd, 28); b.tube([(e + 9, y, z + 2.5), (e + 10.6, y, z + 2.5)], 1.06, blk, 28); b.put(*wheel(e + 10.6, y, z + 2.5, 1.0, 'x'), blk); b.box(e, y, z + 1.1, 3.2, 2.8, 2.9, rd); b.box(e, y, z + 4.0, 3.9, 3.1, .18, blk); [b.win(e, y + q * 1.4, z + 2.5, 1.3, 1.0, q * math.pi / 2, gl, br, (0, 0), False) for q in (-1, 1)]; b.box(e + 5, y, z + .9, 12, 2.4, .55, rd); b.lathe([(.36, z + 3.4), (.36, z + 4.5), (.5, z + 4.55), (.5, z + 4.75)], blk, 20, e + 9.8, y); b.lathe([(.5, z + 3.4), (.5, z + 3.7), (.3, z + 4.05), (0, z + 4.1)], br, 20, e + 6.4, y); b.lathe([(.42, z + 3.4), (.42, z + 3.75), (0, z + 4.)], rd, 20, e + 3.6, y)
    for w, r in ((2.6, .95), (4.9, .95), (7.2, .95), (9.6, .55)): [b.put(*wheel(e + w, y + q * 1.2, z + r, r), rd) for q in (-1, 1)]
def wheel(x, y, z, r, ax='y'): n = 24; V = [((x + math.cos(i / n * 6.283) * r, y + s, z + math.sin(i / n * 6.283) * r) if ax == 'y' else (x + s, y + math.cos(i / n * 6.283) * r, z + math.sin(i / n * 6.283) * r)) for s in (-.08, .08) for i in range(n)]; return V, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
def scene_bridge():
    sky(30, 142, .12, 1., clouds=.62, seed=4.4, cscale=(.6, .9, 1), ctint=(1., .95, .88), cpow=7.5, sunpow=6.5, suncol=(1., .86, .68)); C.scene.view_settings.exposure = .12
    n = 900; X0, X1, Y0, Y1 = -520, 520, -190, 1500; X, Y = np.meshgrid(np.linspace(X0, X1, n), np.linspace(Y1, Y0, n)); bend = lambda y: 14 * np.sin(y / 120.) - 4 + 230 * ss(90, 800, y); d, Z = dale(X, Y, bend, 34, 105, 92); grid('dale', X0, X1, Y0, Y1, Z, earth('dg', ('#46561f', '#8f8d42'), ('#54493a', '#9c8a6e'), .08, (.60, .74), bd=1.4)); sea('#12302f', .2, scale=.4, size=5000)
    b = B(); st = masonry('vst', '#a08f73', '#b5a384', 1.3, .55, .016, .6, grime=.6); viaduct(b, -190, 190, 0, 35, st, 21, w=7.4, pier=3.6); train(b, 40, 35.65, 0, 4)
    [b.box(0, q, 35.62, 380, .09, .16, plain('rail', '#6d6660', .35, .9)) for q in (-.75, .75)]
    wl = plaster('vw', ['#e6dcc6'], .4); rf = tiles('vr', ('#8c3b26', '#a04a2e', '#4b2a20')); gl = panes('vg'); fr = plain('vf', '#e9e4d8')
    for i, (hx, hy, r) in enumerate(((62, -34, .5), (-64, 60, -.3), (74, 74, 1.1), (92, 40, .2))): hz = float(sample(Z, X0, X1, Y0, Y1, np.array(hx), np.array(hy))); b.at(hx, hy, hz + .3, r); merge(b, house(i, 10, 6.5, 5.4, 2, wl, rf, gl, fr, .85, None, 'x', st))
    b.at(); b.build('v'); rng = np.random.default_rng(3); k = 60000; x, y = rng.uniform(X0, X1, k), rng.uniform(Y0, Y1, k); q = sample(Z, X0, X1, Y0, Y1, x, y); dd = sample(d, X0, X1, Y0, Y1, x, y); w = fbm(x * .02, y * .02, 4, 4); m = (q > 2.) & (w > np.where(y < 14, .12, -.05)) & (abs(dd) > 44) & (abs(y) > 13) & (rng.random(k) < .5) & ~((y < 0) & (abs(x) < 90) & (y > -200)); A, Bq, G = autumn(); lf, tr = leaves(); g2 = leafmat('gr', '#2f4a1c', '#76863a', .4); P = np.c_[x, y, q - .3, rng.uniform(7, 14, k), rng.random(k) * 6][m]; print('trees', len(P)); woods('w', P, [leafy(1, G, tr, 30, 200), leafy(2, g2, tr, 30, 200), leafy(3, Bq, tr, 30, 200), leafy(4, g2, tr, 26, 200), conifer(3, lf, tr, 30)])
    gm = leafmat('blades', '#4c5c26', '#a29a52', .4); x, y = rng.uniform(-130, 130, 90000), rng.uniform(-180, 40, 90000); q = sample(Z, X0, X1, Y0, Y1, x, y); m = q > .5; scatter('g', np.c_[x[m], y[m], q[m] - .1, rng.uniform(.5, 1.3, m.sum()), rng.random(m.sum()) * 6], tuft(1, gm)); rm = rockmat('#4a4238', '#93846c'); y = rng.uniform(-170, 300, 900); x = bend(y) + rng.choice((-1, 1), 900) * rng.normal(36, 3, 900); scatter('rk', np.c_[x, y, sample(Z, X0, X1, Y0, Y1, x, y), rng.gamma(2., .6, 900) + .3, rng.random(900) * 6], rock(1, rm))
    so = sailboat(plain('hr', '#7a1f1a', .4), plain('sail', '#eee8dc', .9, 0, .03), plain('wd', '#6b4a2e', .6)).build(); put(so, (12, -46, 0, .7, .85)); haze(.0004, rgb('#e6e6dc'), 2600, 200); return dict(w=((-74, -122, 40), (20, 8, 24), 56), t=((-62, -140, 40), (4, 0, 27), 36))
