# pack.py outdir name... : finished pictures -> webp, and a small png holding nearness, water and sky
import sys, json, os, re, numpy as np
from PIL import Image
from scipy import ndimage as nd
out = sys.argv[1]; os.makedirs(out, exist_ok=True); WET = dict(lighthouse=1, harbour=1, bridge=1, coast=1, islands=1, valley=1, lake=1, terraces=1)
CAMS = dict(lake=dict(w=((-60, -330, 7.2), (30, 2200, 300), 50), t=((-60, -330, 7.2), (-300, 2200, 430), 32)), tower=dict(w=((-24, -70, 36), (9, 0, 38.), 56), t=((-20, -78, 33), (1, 0, 37.), 38)), lighthouse=dict(w=((34, -150, 13.), (-14, 0, 25.), 46), t=((20, -170, 13.), (-3, 0, 28.), 26)))
for f in sys.argv[2:]:
    name, v = f.split('-'); im = Image.open('full/%s.png' % f).convert('RGB'); im = im.resize((1600, 900), Image.LANCZOS) if im.width > 1600 else im; z = np.load('full/%s.npy' % f); H, W = z.shape; c = json.load(open('full/%s.json' % f)) if os.path.exists('full/%s.json' % f) else dict(zip(('eye', 'at', 'fov'), CAMS[name][v])); T = np.tan(np.radians(c['fov']) / 2); sky = z > 9e5
    near = float(np.percentile(z[~sky], 1.5)); d = np.clip(near / z, 0, 1); d[sky] = 0; wet = np.zeros_like(z)
    if name in WET:
        e, a = np.array(c['eye'], float), np.array(c['at'], float); F = a - e; F /= np.linalg.norm(F); R = np.cross(F, (0, 0, 1.)); R /= np.linalg.norm(R); U = np.cross(R, F); sx = (np.arange(W) + .5) / W * 2 - 1; sy = 1 - (np.arange(H) + .5) / H * 2; h = e[2] + z * (F[2] + U[2] * sy[:, None] * T * H / W + R[2] * sx[None] * T); wet = ((abs(h) < .02 + z * 2e-5) & ~sky).astype(float); wet = nd.gaussian_filter(nd.minimum_filter(wet, 5), 2)
    e = max(H, W) / 1600; r = int(11 * e); yy, xx = np.ogrid[-r:r + 1, -r:r + 1]; d = nd.grey_dilation(d[::2, ::2], footprint=(yy * yy + xx * xx <= r * r)); d = np.array(Image.fromarray(nd.gaussian_filter(d, 5.5 * e).astype('f4')).resize((W, H), Image.BILINEAR)); w, h = (480, 270) if v == 'w' else (270, 480); sm = lambda q: np.array(Image.fromarray((np.clip(q, 0, 1) * 255).astype('u1')).resize((w, h), Image.BOX)); 
    m = np.stack([sm(d), sm(wet), sm(nd.gaussian_filter(sky.astype(float), 1.5))], -1); Image.fromarray(m).save('%s/%s.png' % (out, f), optimize=True); im.save('%s/%s.webp' % (out, f), quality=82, method=6)
    print('%-16s near %6.1f tan %.4f water %.2f sky %.2f  %d + %d KB' % (f, near, T, wet.mean(), sky.mean(), os.path.getsize('%s/%s.webp' % (out, f)) // 1024, os.path.getsize('%s/%s.png' % (out, f)) // 1024))
