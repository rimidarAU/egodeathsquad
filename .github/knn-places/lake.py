import sys, time; sys.path.insert(0, '.'); from lib import *
W, H, N, out = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
t0 = time.time(); reset(W, H, N); C.scene.view_settings.exposure = .42; sky(23, 122, sunpow=8., strength=.14, dust=.8, clouds=.72, seed=2.3, cscale=(.55, .8, 1), cpow=8.5)
from numpy import load
def sc(n, l, v, k): m = n.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = k; l.new(v, m.inputs[0]); return m.outputs[0]
h = load('lake.npy'); n = h.shape[0]; X0, X1, Y0, Y1 = -2600, 2600, 250, 5450; z = h * 1250 - 16 
rng = np.random.default_rng(1); gy, gx = np.gradient(z, (X1 - X0) / n); st = 1 / np.sqrt(1 + gx ** 2 + gy ** 2)
def ground(nn, l, p):
    g = nn.new('ShaderNodeNewGeometry'); s = nn.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'], s.inputs[0]); u = nn.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'], u.inputs[0]); P = g.outputs['Position']
    a, b = noise(nn, l, .004, 9, .6, P), math_(nn, l, 'ADD', math_(nn, l, 'MULTIPLY', noise(nn, l, .022, 12, .68, P), .45), math_(nn, l, 'MULTIPLY', noise(nn, l, .16, 12, .72, sc(nn, l, P, (1, 1, .45))), .55)); rock = ramp(nn, l, b, [(.3, rgb('#26262a')), (.5, rgb('#565250')), (.72, rgb('#77726c'))]); grass = ramp(nn, l, b, [(.3, rgb('#2f3a1c')), (.7, rgb('#66663a'))])
    steep = ramp(nn, l, math_(nn, l, 'ADD', u.outputs[2], math_(nn, l, 'MULTIPLY', math_(nn, l, 'SUBTRACT', b, .5), .35)), [(.70, (1, 1, 1)), (.80, (0, 0, 0))]); c = mixc(nn, l, steep, grass, rock)
    hi = math_(nn, l, 'ADD', math_(nn, l, 'DIVIDE', s.outputs[2], 1250.), math_(nn, l, 'MULTIPLY', math_(nn, l, 'SUBTRACT', a, .5), .35)); c = mixc(nn, l, ramp(nn, l, hi, [(.33, (0, 0, 0)), (.45, (1, 1, 1))]), c, rock)
    sn = math_(nn, l, 'MULTIPLY', ramp(nn, l, hi, [(.40, (0, 0, 0)), (.52, (1, 1, 1))]), ramp(nn, l, math_(nn, l, 'ADD', u.outputs[2], math_(nn, l, 'MULTIPLY', math_(nn, l, 'SUBTRACT', b, .5), .5)), [(.44, (0, 0, 0)), (.56, (1, 1, 1))])); c = mixc(nn, l, sn, c, rgb('#eef3f8')); l.new(c, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .9; bump(nn, l, p, math_(nn, l, 'ADD', b, math_(nn, l, 'MULTIPLY', noise(nn, l, .018, 12, .7, P), 1.6)), 1., 26.)
grid('land', X0, X1, Y0, Y1, z, mat('ground', ground))
water('#0b2a30', .5, .05, .02, 14000)
leaf = leafmat('needles', '#22381f', '#56692f', .35); tr = bark()
iy = rng.integers(2, n - 2, 400000); ix = rng.integers(2, n - 2, 400000); zz = z[iy, ix]; from numpy import sin
clump = np.sin(ix * .09 + 3 * np.sin(iy * .05)) * np.sin(iy * .08 + 2 * np.sin(ix * .06)); ok = (zz > 1.5) & (zz < 430 + 130 * clump) & (st[iy, ix] > .70) & (rng.random(400000) < .75 + .5 * clump); iy, ix, zz = iy[ok], ix[ok], zz[ok]; print('trees', len(zz))
px = X0 + (ix + rng.random(len(ix)) - .5) / (n - 1) * (X1 - X0); py = Y1 - (iy + rng.random(len(ix)) - .5) / (n - 1) * (Y1 - Y0); sz = rng.uniform(13, 27, len(ix)) * np.clip(1.25 - zz / 800, .5, 1)
for k in range(4): s = np.arange(len(ix)) % 4 == k; scatter('wood%d' % k, np.c_[px[s], py[s], zz[s] - .6, sz[s], rng.random(s.sum()) * 6.28], conifer(k, leaf, tr))
# the near shore: grass, stones and two tall pines
from mathutils import noise as mn
nx, ny = 300, 240; X, Y = np.meshgrid(np.linspace(-190, 130, nx), np.linspace(-150, -345, ny)); f2 = np.vectorize(lambda a, b: mn.fractal(Vector((a * .03, b * .03, 4.)), 1., 2., 6)); nz = f2(X, Y); f3 = np.vectorize(lambda a, b: mn.fractal(Vector((a * .25, b * .25, 1.)), 1., 2., 4)); fine = f3(X, Y)
edge_ = -254 + 95 * np.clip((-X - 62) / 45, 0, 1.4) - 34 * np.clip((X + 40) / 60, 0, 2) + nz * 12; sh = np.clip((edge_ - Y) / 30, -1, 1.5); Z = sh * 2.3 + nz * .7 * (sh > 0) + fine * .35
grid('shore', -190, 130, -345, -150, Z, mat('turf', lambda n_, l, p: (l.new(ramp(n_, l, noise(n_, l, .35, 10, .7, n_.new('ShaderNodeNewGeometry').outputs['Position']), [(.35, rgb('#3b3324')), (.5, rgb('#565a30')), (.7, rgb('#74723f'))]), p.inputs['Base Color']), setattr(p.inputs['Roughness'], 'default_value', .95))))
def at(x, y): j = np.clip(((-150 - y) / 195 * (ny - 1)).astype(int), 0, ny - 1); i = np.clip(((x + 190) / 320 * (nx - 1)).astype(int), 0, nx - 1); return Z[j, i]
def some(k, lo, hi): x = rng.uniform(-185, 125, k); y = rng.uniform(-340, -155, k); q = at(x, y); m = (q > lo) & (q < hi); return x[m], y[m], q[m]
gm = leafmat('blades', '#3f5226', '#8f8c4c', .4)
for k in range(3): x, y, q = some(60000, .35, 9); scatter('grass%d' % k, np.c_[x, y, q - .05, rng.uniform(.7, 1.7, len(x)), rng.random(len(x)) * 6.28], tuft(k, gm))
rm = rockmat()
for k in range(4): x, y, q = some(900 if k else 260, -.9, 1.3); scatter('stone%d' % k, np.c_[x, y, q, rng.gamma(2., .55 if k else 1.3, len(x)) + .3, rng.random(len(x)) * 6.28], rock(k, rm))
tall = np.array([(-92, -246), (-101, -232), (-84, -238), (-97, -262), (-88, -226), (-106, -218), (-79, -231), (-95, -216), (-99, -248)], float); hs = np.array([31, 27, 24, 33, 19, 30, 13, 28, 22.])
for k in range(3): q = np.arange(9) % 3 == k; scatter('pines%d' % k, np.c_[tall[q], at(tall[q, 0], tall[q, 1]) - .3, hs[q], rng.random(3) * 6], pine(20 + k, leaf, tr))
camera((-60, -330, 7.2), *(((-300, 2200, 430), 32) if len(sys.argv) > 5 and sys.argv[5] == 't' else ((30, 2200, 300), 50))); haze(.00006, rgb('#c3d6ee'), 14000, 900)
print('built', flush=True); print('t', time.time() - t0); shoot(out); print('done', time.time() - t0)
