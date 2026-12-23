from lib import *
import sys
from mathutils import Matrix
np.seterr(all='ignore')
def hsh(a, b, c, s): h = (a * 374761393 + b * 668265263 + c * 2147483647 + s * 1274126177) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; return ((h ^ (h >> 16)) & 0xffff) / 65535.
def vn(x, y, z=0., s=0):
    x, y, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float), np.asarray(z, float)); i, j, k = (np.floor(q).astype('i8') for q in (x, y, z)); u, v, w = x - i, y - j, z - k; u, v, w = (q * q * q * (q * (q * 6 - 15) + 10) for q in (u, v, w)); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + hsh(i + a, j + b, k + c, s) * (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w)
    return o * 2 - 1
def fbm(x, y, z=0., o=6, g=.5, s=0, ridge=False):
    t = 0; a = 1.; n = 0
    for i in range(o): q = vn(np.asarray(x) * 2 ** i + i * 7.7, np.asarray(y) * 2 ** i - i * 3.1, np.asarray(z) * 2 ** i, s + i); t = t + a * ((1 - 2 * abs(q)) if ridge else q); n += a; a *= g
    return t / n
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
class B:
    """collects faces of many materials into one object"""
    def __init__(s): s.v = []; s.f = []; s.m = []; s.sm = []; s.mats = []; s.M = Matrix.Identity(4)
    def mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def at(s, x=0, y=0, z=0, rz=0, k=1.): s.M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(k, 4); return s
    def put(s, vs, fs, m, smooth=False):
        n = len(s.v); s.v += [tuple(s.M @ Vector(p)) for p in vs]; k = s.mi(m)
        for f in fs: s.f.append([n + i for i in f]); s.m.append(k); s.sm.append(smooth)
    def poly(s, p, m): s.put(p, [range(len(p))], m)
    def box(s, x, y, z, w, d, h, m, rz=0., taper=1.):
        c, q = math.cos(rz), math.sin(rz); vs = []
        for zz, k in ((z, 1.), (z + h, taper)):
            for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): u, v = a * w / 2 * k, b * d / 2 * k; vs.append((x + u * c - v * q, y + u * q + v * c, zz))
        s.put(vs, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m)
    def lathe(s, pr, m, seg=48, x=0, y=0, curve=False, a0=0., a1=6.28319, flute=0.):
        full = abs(a1 - a0 - 6.28319) < 1e-3; n = seg if full else seg + 1; A = [a0 + (a1 - a0) * i / seg for i in range(n)]
        def ring(r, z): return [(x + math.cos(a) * r * (1 - flute * (i % 2)), y + math.sin(a) * r * (1 - flute * (i % 2)), z) for i, a in enumerate(A)]
        def join(p, q, b): return [(b + i, b + (i + 1) % n, b + q + (i + 1) % n, b + q + i) for i in range(seg)]
        if curve: s.put(sum((ring(*p) for p in pr), []), sum((join(0, n, j * n) for j in range(len(pr) - 1)), []), m, True)
        else:
            for p, q in zip(pr, pr[1:]): s.put(ring(*p) + ring(*q), join(0, n, 0), m, not flute)
    def tube(s, pts, r, m, seg=6):
        for a, b in zip(pts, pts[1:]):
            a, b = Vector(a), Vector(b); d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); vs = [tuple(p + (u * math.cos(i / seg * 6.283) + w * math.sin(i / seg * 6.283)) * r) for p in (a, b) for i in range(seg)]; s.put(vs, [(i, (i + 1) % seg, seg + (i + 1) % seg, seg + i) for i in range(seg)], m, True)
    def gable(s, x, y, z, w, d, h, roof, wall, over=.35, along='x', t=.14):
        """pitched roof whose ridge runs along x or y"""
        R = (lambda a, b, c: (x + a, y + b, z + c)) if along == 'x' else (lambda a, b, c: (x - b, y + a, z + c))
        if along != 'x': w, d = d, w
        k = h / (d / 2); e = over
        for q in (-1, 1): s.put([R(-w / 2 - e, q * (d / 2 + e), -e * k), R(w / 2 + e, q * (d / 2 + e), -e * k), R(w / 2 + e, 0, h), R(-w / 2 - e, 0, h), R(-w / 2 - e, q * (d / 2 + e), -e * k + t), R(w / 2 + e, q * (d / 2 + e), -e * k + t), R(w / 2 + e, 0, h + t), R(-w / 2 - e, 0, h + t)], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], roof)
        for q in (-1, 1): s.put([R(q * w / 2, -d / 2, 0), R(q * w / 2, d / 2, 0), R(q * w / 2, 0, h)], [(0, 1, 2)], wall)
    def hip(s, x, y, z, w, d, h, m, over=.4, t=.12):
        w2, d2 = w / 2 + over, d / 2 + over; r = max(w2 - d2, 0); q = max(d2 - w2, 0); s.box(x, y, z - t, w2 * 2, d2 * 2, t, m); s.put([(x - w2, y - d2, z), (x + w2, y - d2, z), (x + w2, y + d2, z), (x - w2, y + d2, z), (x - r, y - q, z + h), (x + r, y + q, z + h)], [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)] if q == 0 else [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)], m)
    def win(s, x, y, z, w, h, n, glass, frame, bars=(1, 2), sill=True, shut=None, arch=False):
        """a window on a wall, n is the direction the wall faces (angle)"""
        u = (-math.sin(n), math.cos(n)); o = (math.cos(n), math.sin(n)); P = lambda a, b, c: (x + u[0] * a + o[0] * b, y + u[1] * a + o[1] * b, z + c); f = .09 + w * .02
        if arch: s.poly([P(-w / 2, .03, 0), P(w / 2, .03, 0)] + [P(math.cos(i / 8 * math.pi) * w / 2, .03, h - w / 2 + math.sin(i / 8 * math.pi) * w / 2) for i in range(9)], glass)
        else: s.poly([P(-w / 2, .03, 0), P(w / 2, .03, 0), P(w / 2, .03, h), P(-w / 2, .03, h)], glass)
        def bar(a, c, ww, hh, dp): s.put([P(a - ww / 2, 0, c), P(a + ww / 2, 0, c), P(a + ww / 2, 0, c + hh), P(a - ww / 2, 0, c + hh), P(a - ww / 2, dp, c), P(a + ww / 2, dp, c), P(a + ww / 2, dp, c + hh), P(a - ww / 2, dp, c + hh)], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], frame)
        hh = h - (w / 2 if arch else 0); bar(-w / 2 - f / 2, 0, f, hh, .14); bar(w / 2 + f / 2, 0, f, hh, .14)
        if arch:
            for i in range(8):
                a, b = i / 8 * math.pi, (i + 1) / 8 * math.pi; q = [(math.cos(t) * r, math.sin(t) * r + hh) for t in (a, b) for r in (w / 2, w / 2 + f)]; s.put([P(q[j][0], .14, q[j][1]) for j in (0, 1, 3, 2)] + [P(q[j][0], .0, q[j][1]) for j in (0, 1, 3, 2)], [(0, 1, 2, 3), (1, 2, 6, 5), (0, 3, 7, 4)], frame)
        else: bar(0, h, w + 2 * f, f * 1.2, .18)
        if sill: bar(0, -f, w + 2.6 * f, f, .24)
        for i in range(bars[0]): bar(-w / 2 + w * (i + 1) / (bars[0] + 1), 0, .05, h * (.98 if not arch else .97), .06)
        for i in range(bars[1]): bar(0, h * (i + 1) / (bars[1] + 1), w, .05, .06)
        if shut:
            for q in (-1, 1): m0 = frame; s.put([P(q * (w / 2 + f + .02), .05, 0), P(q * (w * .98 + f), .05, 0), P(q * (w * .98 + f), .05, h), P(q * (w / 2 + f + .02), .05, h), P(q * (w / 2 + f + .02), .12, 0), P(q * (w * .98 + f), .12, 0), P(q * (w * .98 + f), .12, h), P(q * (w / 2 + f + .02), .12, h)], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], shut)
    def arcade(s, n, bay, pier, spring, top, depth, m, soffit=None, z0=0., seg=14):
        """a run of round arches along x from 0, front at y = -depth/2"""
        for i in range(n):
            x0 = i * bay; r = (bay - pier) / 2; cx = x0 + bay / 2
            for y, _ in ((-depth / 2, 0), (depth / 2, 1)):
                s.poly([(x0, y, z0), (x0 + pier / 2, y, z0), (x0 + pier / 2, y, top), (x0, y, top)], m); s.poly([(x0 + bay - pier / 2, y, z0), (x0 + bay, y, z0), (x0 + bay, y, top), (x0 + bay - pier / 2, y, top)], m)
                for j in range(seg): a, b = (math.pi * (1 - q / seg) for q in (j, j + 1)); s.poly([(cx + math.cos(a) * r, y, spring + math.sin(a) * r), (cx + math.cos(b) * r, y, spring + math.sin(b) * r), (cx + math.cos(b) * r, y, top), (cx + math.cos(a) * r, y, top)], m)
            pr = [(x0 + pier / 2, z0)] + [(cx + math.cos(math.pi * (1 - q / seg)) * r, spring + math.sin(math.pi * q / seg) * r) for q in range(seg + 1)] + [(x0 + bay - pier / 2, z0)]
            for a, b in zip(pr, pr[1:]): s.poly([(a[0], -depth / 2, a[1]), (b[0], -depth / 2, b[1]), (b[0], depth / 2, b[1]), (a[0], depth / 2, a[1])], soffit or m)
    def column(s, x, y, z, h, r, m, seg=40):
        s.box(x, y, z, r * 2.7, r * 2.7, r * .35, m); s.lathe([(r * 1.3, z + r * .35), (r * 1.3, z + r * .6), (r * 1.08, z + r * .75)], m, 32, x, y); s.lathe([(r, z + r * .75), (r * 1.0, z + h * .33), (r * .86, z + h - r * 1.1)], m, seg, x, y, flute=.06); s.lathe([(r * .9, z + h - r * 1.1), (r * .95, z + h - r * .9), (r * 1.3, z + h - r * .45)], m, 32, x, y); s.box(x, y, z + h - r * .45, r * 2.9, r * 2.9, r * .45, m)
    def build(s, name='b', link=True):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], [list(f) for f in s.f]); [me.materials.append(m) for m in s.mats]; me.polygons.foreach_set('material_index', s.m); me.polygons.foreach_set('use_smooth', s.sm); me.update(); import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); C.collection.objects.link(o); return o
# ---------------------------------------------------------------- materials
def pos(n): return n.new('ShaderNodeNewGeometry').outputs['Position']
def sc(n, l, v, k): m = n.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = k; l.new(v, m.inputs[0]); return m.outputs[0]
def wallco(n, l):
    s = n.new('ShaderNodeSeparateXYZ'); l.new(pos(n), s.inputs[0]); c = n.new('ShaderNodeCombineXYZ'); l.new(math_(n, l, 'ADD', s.outputs[0], s.outputs[1]), c.inputs[0]); l.new(s.outputs[2], c.inputs[1]); return c.outputs[0], s
def plain(name, col, rough=.6, metal=0., vary=.12, bumpy=.0, scale=3.):
    def f(n, l, p):
        k = noise(n, l, scale, 8, .6, pos(n)); c = rgb(col); l.new(ramp(n, l, k, [(.3, tuple(q * (1 - vary * 2) for q in c)), (.7, tuple(min(1, q * (1 + vary)) for q in c))]), p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
        if bumpy: bump(n, l, p, k, bumpy, .05)
    return mat(name, f)
def masonry(name, a, b, w=1.1, h=.5, mortar=.018, deep=.5, dirt='#4a4338', grime=.55, bright=None):
    def f(n, l, p):
        v, s = wallco(n, l); t = n.new('ShaderNodeTexBrick'); l.new(v, t.inputs['Vector']); t.inputs['Color1'].default_value = (*rgb(a), 1); t.inputs['Color2'].default_value = (*rgb(b), 1); t.inputs['Mortar'].default_value = (*tuple(q * .45 for q in rgb(a)), 1); t.inputs['Scale'].default_value = 1.; t.inputs['Mortar Size'].default_value = mortar; t.inputs['Brick Width'].default_value = w; t.inputs['Row Height'].default_value = h
        P = pos(n); st = noise(n, l, 1., 8, .6, sc(n, l, P, (.55, .55, .10))); g = ramp(n, l, st, [(.42, (0, 0, 0)), (.72, (grime,) * 3)]); c = mixc(n, l, g, t.outputs[0], rgb(dirt)); k = noise(n, l, 6., 8, .65, P); hs = n.new('ShaderNodeHueSaturation'); l.new(c, hs.inputs['Color']); l.new(ramp(n, l, k, [(.25, (.72,) * 3), (.75, (1.15,) * 3)]), hs.inputs['Value']); l.new(hs.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .85
        bump(n, l, p, math_(n, l, 'SUBTRACT', math_(n, l, 'MULTIPLY', k, .35), t.outputs[1]), deep, .03)
    return mat(name, f)
def plaster(name, cols, grime=.4, rough=.85):
    """colour picked by the object, so every house differs"""
    def f(n, l, p):
        oi = n.new('ShaderNodeObjectInfo'); r = n.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; l.new(oi.outputs['Random'], r.inputs[0]); e = r.color_ramp.elements
        while len(e) < len(cols): e.new(.5)
        for i, (q, c) in enumerate(zip(e, cols)): q.position = i / len(cols); q.color = (*rgb(c), 1)
        P = pos(n); g = ramp(n, l, noise(n, l, 1., 8, .62, sc(n, l, P, (.6, .6, .12))), [(.45, (0, 0, 0)), (.8, (grime,) * 3)]); l.new(mixc(n, l, g, r.outputs[0], rgb('#6b5b48')), p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough; bump(n, l, p, noise(n, l, 9., 6, .6, P), .25, .02)
    return mat(name, f)
def tiles(name, cols, row=.32):
    def f(n, l, p):
        v, s = wallco(n, l); t = n.new('ShaderNodeTexBrick'); l.new(v, t.inputs['Vector']); t.inputs['Color1'].default_value = (*rgb(cols[0]), 1); t.inputs['Color2'].default_value = (*rgb(cols[1]), 1); t.inputs['Mortar'].default_value = (*tuple(q * .3 for q in rgb(cols[0])), 1); t.inputs['Scale'].default_value = 1.; t.inputs['Mortar Size'].default_value = .03; t.inputs['Brick Width'].default_value = .28; t.inputs['Row Height'].default_value = row * .6
        oi = n.new('ShaderNodeObjectInfo'); hs = n.new('ShaderNodeHueSaturation'); l.new(mixc(n, l, ramp(n, l, noise(n, l, .7, 7, .65, pos(n)), [(.45, (0, 0, 0)), (.75, (.6,) * 3)]), t.outputs[0], rgb(cols[2])), hs.inputs['Color']); l.new(math_(n, l, 'ADD', math_(n, l, 'MULTIPLY', oi.outputs['Random'], .5), .7), hs.inputs['Value']); l.new(hs.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .8; bump(n, l, p, math_(n, l, 'SUBTRACT', 1., t.outputs[1]), .7, .05)
    return mat(name, f)
def panes(name, lit=0., glow=('#ffb861', '#ffe2b0'), power=5., tint='#10161c'):
    def f(n, l, p):
        p.inputs['Base Color'].default_value = (*rgb(tint), 1); p.inputs['Roughness'].default_value = .06; p.inputs['Specular IOR Level'].default_value = .8
        if lit:
            g = n.new('ShaderNodeNewGeometry'); oi = n.new('ShaderNodeObjectInfo'); fr = math_(n, l, 'FRACT', math_(n, l, 'ADD', g.outputs['Random Per Island'], math_(n, l, 'MULTIPLY', oi.outputs['Random'], 7.31))); e = p.inputs['Emission Color']; l.new(ramp(n, l, fr, [(0., rgb(glow[0])), (lit, rgb(glow[1]))]), e); on = math_(n, l, 'LESS_THAN', fr, lit); l.new(math_(n, l, 'MULTIPLY', math_(n, l, 'MULTIPLY', on, power), math_(n, l, 'ADD', .35, math_(n, l, 'FRACT', math_(n, l, 'MULTIPLY', fr, 37.)))), p.inputs['Emission Strength'])
    return mat(name, f)
def glow(name, col, power):
    def f(n, l, p): p.inputs['Base Color'].default_value = (*rgb(col), 1); p.inputs['Emission Color'].default_value = (*rgb(col), 1); p.inputs['Emission Strength'].default_value = power
    return mat(name, f)
def earth(name, grass=('#46552a', '#7d8145'), stone=('#3b3631', '#8d8273'), scale=.06, slope=(.62, .78), strata=0., tint=None, damp=None, bd=6.):
    """grass where it's flat, rock where it's steep"""
    def f(n, l, p):
        g = n.new('ShaderNodeNewGeometry'); P = g.outputs['Position']; u = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'], u.inputs[0]); x = n.new('ShaderNodeSeparateXYZ'); l.new(P, x.inputs[0]); b = noise(n, l, scale, 13, .66, P); big = noise(n, l, scale * .16, 6, .55, P)
        r = ramp(n, l, b, [(.32, rgb(stone[0])), (.68, rgb(stone[1]))])
        if strata:
            z = math_(n, l, 'ADD', math_(n, l, 'MULTIPLY', x.outputs[2], strata), math_(n, l, 'MULTIPLY', big, 3.)); c = n.new('ShaderNodeCombineXYZ'); l.new(z, c.inputs[2]); q = noise(n, l, 1., 6, .7, c.outputs[0]); r = mixc(n, l, .5, r, ramp(n, l, q, [(.35, rgb(stone[0])), (.5, rgb(stone[1])), (.65, tuple(v * .8 for v in rgb(stone[1])))]))
        gr = ramp(n, l, math_(n, l, 'ADD', math_(n, l, 'MULTIPLY', b, .5), math_(n, l, 'MULTIPLY', big, .5)), [(.36, rgb(grass[0])), (.64, rgb(grass[1]))]); s = ramp(n, l, math_(n, l, 'ADD', u.outputs[2], math_(n, l, 'MULTIPLY', math_(n, l, 'SUBTRACT', b, .5), .4)), [(slope[0], (1, 1, 1)), (slope[1], (0, 0, 0))]); c = mixc(n, l, s, gr, r)
        if damp is not None: c = mixc(n, l, ramp(n, l, math_(n, l, 'ADD', math_(n, l, 'DIVIDE', x.outputs[2], damp), math_(n, l, 'MULTIPLY', b, .5)), [(.35, (1, 1, 1)), (.95, (0, 0, 0))]), c, rgb('#1d1a16'))
        l.new(c, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .92; bump(n, l, p, b, .9, bd)
    return mat(name, f)
# ---------------------------------------------------------------- growing things
def leafy(seed, leaf, trunk, clumps=34, per=230, wide=.34, base=.26, size=.017, tall=1.):
    r = np.random.default_rng(seed); d = r.normal(0, 1, (clumps, 3)); d /= np.linalg.norm(d, axis=1)[:, None]; d[:, 2] = np.where(d[:, 2] < -.35, -d[:, 2], d[:, 2]); k = r.uniform(.45, .85, clumps)[:, None]; cz = (base + 1) / 2; hz = (1 - base) / 2
    ct = d * k * np.array([wide, wide, hz]) + np.array([0, 0, cz]); cr = r.uniform(.09, .15, clumps) * (wide / .34); q = r.normal(0, 1, (clumps, per, 3)); q /= np.linalg.norm(q, axis=2)[..., None]; P = (ct[:, None] + q * cr[:, None, None] * r.uniform(.55, 1.08, (clumps, per, 1)) * np.array([1, 1, .75])).reshape(-1, 3); N = (q * .8 + r.normal(0, .6, q.shape)).reshape(-1, 3); N /= np.linalg.norm(N, axis=1)[:, None]
    u = np.cross(N, r.normal(0, 1, N.shape)); u /= np.linalg.norm(u, axis=1)[:, None]; w = np.cross(N, u); z = r.uniform(.6, 1.3, len(P))[:, None] * size; v = np.stack([P - u * z * .6, P - w * z, P + u * z * .6, P + w * z], 1).reshape(-1, 3); o = raw('leafy%d' % seed, v, np.arange(len(v)).reshape(-1, 4), leaf); b = B(); b.tube([(0, 0, -.03), (.008, 0, base * .7), (0, .006, cz)], .02, trunk, 8)
    for i in range(0, clumps, 2): b.tube([(0, 0, base * r.uniform(.5, 1.2)), tuple(ct[i])], .006, trunk, 5)
    t = b.build('lt%d' % seed); t.parent = o; return o
def cypress(seed, leaf, trunk, n=5200, wide=.085):
    r = np.random.default_rng(seed); t = r.random(n) ** .9; a = r.random(n) * 6.283; rad = wide * np.sin(np.clip(t * 1.02 + .03, 0, 1) ** .62 * np.pi) ** .8 * r.uniform(.72, 1.06, n) * (1 + .12 * np.sin(a * 3 + t * 19)); P = np.c_[np.cos(a) * rad, np.sin(a) * rad, .02 + t * .97]; up = np.c_[np.cos(a) * .25, np.sin(a) * .25, np.ones(n)] + r.normal(0, .25, (n, 3)); up /= np.linalg.norm(up, axis=1)[:, None]; s = np.cross(up, r.normal(0, 1, (n, 3))); s /= np.linalg.norm(s, axis=1)[:, None]; w = .009; v = np.stack([P - s * w, P + s * w, P + up * .035 + s * w * .3, P + up * .035 - s * w * .3], 1).reshape(-1, 3); return raw('cyp%d' % seed, v, np.arange(n * 4).reshape(-1, 4), leaf)
# ---------------------------------------------------------------- things that stand on their own
def house(seed, w, d, h, floors, wall, roof, glass, frame, pitch=.55, shut=None, along='x', chim=None, cols=None):
    r = random.Random(seed); b = B(); b.box(0, 0, -3, w, d, h + 3, wall); b.gable(0, 0, h, w, d, (d if along == 'x' else w) / 2 * pitch * 1.3, roof, wall, .35, along); fh = h / floors
    for n, L, off in ((-math.pi / 2, w, d / 2), (math.pi / 2, w, d / 2), (0, d, w / 2), (math.pi, d, w / 2)):
        k = cols or max(1, int(L / 2.6)); o = (math.cos(n), math.sin(n)); u = (-math.sin(n), math.cos(n))
        for f in range(floors):
            for i in range(k):
                a = (i - (k - 1) / 2) * L / k; door = f == 0 and i == k // 2 and n == -math.pi / 2; b.win(o[0] * off + u[0] * a, o[1] * off + u[1] * a, fh * f + (0.05 if door else fh * .30), min(1.15, L / k * .42), fh * (.72 if door else .50), n, shut or frame if door else glass, frame, (1, 1), not door, None if door else (shut if r.random() < .8 else None))
    if chim: b.box(w * r.uniform(.15, .32) * r.choice((-1, 1)), d * .12, h, .8, .7, (d / 2) * pitch * 1.3 + 1.0, chim)
    return b
def sailboat(hull, sail, wood, k=1.):
    b = B(); n = 14; pr = []
    for i in range(n + 1): t = i / n; wd = 1.25 * math.sin(math.pi * min(1, t * .62 + .36)) ** .8 * (1 if t < 1 else 0); pr.append((-4 + 8 * t, wd * (1 - t ** 6), .95 + .35 * (t - .4) ** 2 * 2))
    for q in (-1, 1):
        for a, c in zip(pr, pr[1:]): b.put([(a[0], 0, -.5), (c[0], 0, -.5), (c[0], q * c[1], c[2]), (a[0], q * a[1], a[2])], [(0, 1, 2, 3)], hull, True)
    b.poly([(a[0], a[1], a[2] - .08) for a in pr] + [(a[0], -a[1], a[2] - .08) for a in reversed(pr)], wood); b.box(-.6, 0, .9, 2.4, 1.3, .5, wood); b.tube([(.6, 0, .8), (.6, 0, 11)], .07, wood); b.tube([(.6, 0, 1.9), (-3.6, 0, 1.8)], .05, wood)
    def cloth(A, Bq, D): 
        A, Bq, D = map(Vector, (A, Bq, D)); m = 8; vs = []; 
        for i in range(m + 1):
            for j in range(m + 1): u, v = i / m, j / m; p = A.lerp(Bq, u).lerp(D, v); p.y += .55 * math.sin(math.pi * min(1, u * (1) + 0)) * math.sin(math.pi * v ** .7); vs.append(tuple(p))
        b.put(vs, [(i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1) for i in range(m) for j in range(m)], sail, True)
    cloth((.5, 0, 2.0), (-3.5, 0, 1.95), (.5, 0, 10.7)); cloth((3.7, 0, 1.4), (.9, 0, 1.9), (.65, 0, 9.6)); return b
def foam(name='foam'): return plain(name, '#dfe6ea', .8, 0, .05)
def sea(col='#0d3038', chop=.5, size=16000, scale=.16, stretch=(1, 1.9, 1), rough=.05):
    """real waves near the camera are bumps on a flat sheet, swell and chop together"""
    def f(n, l, p):
        P = pos(n); q = sc(n, l, P, stretch); h = math_(n, l, 'ADD', math_(n, l, 'MULTIPLY', noise(n, l, scale, 6, .58, q), 1.), math_(n, l, 'MULTIPLY', noise(n, l, scale * .22, 4, .5, q), 2.6)); l.new(ramp(n, l, noise(n, l, .004, 4, .5, P), [(.35, rgb(col)), (.65, tuple(v * 1.6 for v in rgb(col)))]), p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough; p.inputs['IOR'].default_value = 1.33; bump(n, l, p, h, chop, 1. / scale * .16)
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, size * .3, 0)); C.object.data.materials.append(mat('water', f)); return C.object
def cliff(path, top, m, base=-4., rough=7., seed=0, nz=130, ns=None, lean=.12, closed=False, capm=None, step=None):
    """a rock face following a path seen from above, pushed in and out by layered noise"""
    p = np.asarray(path, float); 
    if closed: p = np.vstack([p, p[:1]])
    sg = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; ns = ns or int(min(1500, sg[-1] / .5)); t = np.linspace(0, sg[-1], ns); x, y = np.interp(t, sg, p[:, 0]), np.interp(t, sg, p[:, 1])
    if closed: from scipy.ndimage import gaussian_filter1d as gf; x[-1] = x[0]; y[-1] = y[0]
    dx, dy = np.gradient(x), np.gradient(y); 
    k = max(3, ns // 60); ker = np.hanning(k * 2 + 1); ker /= ker.sum(); pad = lambda q: np.convolve(np.r_[q[-k - 1:-1], q, q[1:k + 1]] if closed else np.r_[[q[0]] * k, q, [q[-1]] * k], ker, 'valid'); x, y, dx, dy = map(pad, (x, y, dx, dy)); L = np.hypot(dx, dy); nx, ny = dy / L, -dx / L; H = top(x, y) if callable(top) else np.full(ns, float(top)); v = np.linspace(0, 1, nz)[:, None]; Z = base + (H - base) * v
    X = x + 0 * Z; Y = y + 0 * Z; f = rough * (fbm(X * .035, Y * .035, Z * .012, 4, .5, seed) * 1.1 + .55 * fbm(X * .12, Y * .12, Z * .025, 5, .55, seed + 9, True) + .28 * fbm(X * .3, Y * .3, Z * .35, 4, .55, seed + 4) + .16 * np.round(3 * fbm(X * .02, Y * .02, Z * .22, 2, .5, seed + 5))); f = f + (1 - v) * (H - base) * lean - ss(.93, 1., v) * rough * .5; X = X + nx * f; Y = Y + ny * f
    V = np.stack([X, Y, Z], -1).reshape(-1, 3); i = np.arange(nz * ns).reshape(nz, ns); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); o = raw('cliff', V, q, m, True)
    if capm: tp = i[-1]; c = V[tp].mean(0) + np.array([0, 0, rough * .25]); P = np.vstack([V[tp], c]); raw('cap', P, np.array([(a, a + 1, ns) for a in range(ns - 1)]), capm, True, k=3)
    return o
