import bpy, math, random, numpy as np
from mathutils import Vector
C = bpy.context
def reset(w, h, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = C.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False
    s.render.resolution_x, s.render.resolution_y = w, h; s.render.film_transparent = False; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; return s
def nodes(idb):
    idb.use_nodes = True; t = idb.node_tree; return t, t.nodes, t.links
def sky(sun_el, sun_az, strength=.12, dust=1., sunsize=.545, clouds=0, seed=0., cscale=(.9, .9, 1), ctint=(1., .97, .93), cpow=7., sunpow=4., suncol=(1., .86, .68), lamp=None):
    w = bpy.data.worlds.new('w'); C.scene.world = w; t, n, l = nodes(w); n.clear(); o = n.new('ShaderNodeOutputWorld'); b = n.new('ShaderNodeBackground'); s = n.new('ShaderNodeTexSky')
    types = [i.identifier for i in s.bl_rna.properties['sky_type'].enum_items]; s.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in types else 'NISHITA'
    s.sun_elevation = math.radians(sun_el); s.sun_rotation = math.radians(sun_az); s.sun_size = math.radians(sunsize)
    s.sun_disc = False; L = bpy.data.lights.new('sun', 'SUN'); L.energy = sunpow; L.color = suncol; L.angle = math.radians(sunsize); lo = bpy.data.objects.new('sun', L); C.collection.objects.link(lo); e, a = map(math.radians, lamp or (sun_el, sun_az)); lo.rotation_euler = Vector((-math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))).to_track_quat('Z', 'Y').to_euler()
    for k in ('aerosol_density', 'dust_density'):
        if hasattr(s, k): setattr(s, k, dust)
    b.inputs[1].default_value = strength; 
    if clouds:
        g = n.new('ShaderNodeTexCoord'); x = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Generated'], x.inputs[0]); dn = math_(n, l, 'ADD', math_(n, l, 'MAXIMUM', x.outputs[2], 0.), .10); cb = n.new('ShaderNodeCombineXYZ')
        l.new(math_(n, l, 'DIVIDE', x.outputs[0], dn), cb.inputs[0]); l.new(math_(n, l, 'DIVIDE', x.outputs[1], dn), cb.inputs[1]); cb.inputs[2].default_value = seed
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = cscale; l.new(cb.outputs[0], mp.inputs[0]); f = noise(n, l, 1., 12, .56, mp.outputs[0]); d = ramp(n, l, f, [(.62 - clouds * .3, (0, 0, 0)), (.76 - clouds * .3, (1, 1, 1))])
        mp2 = n.new('ShaderNodeMapping'); mp2.inputs['Scale'].default_value = cscale; a = math.radians(sun_az); mp2.inputs['Location'].default_value = (.10 * math.sin(a), .10 * math.cos(a), .06); l.new(cb.outputs[0], mp2.inputs[0]); f2 = noise(n, l, 1., 12, .56, mp2.outputs[0])
        lit = ramp(n, l, math_(n, l, 'ADD', math_(n, l, 'MULTIPLY', math_(n, l, 'SUBTRACT', f, f2), 4.), .5), [(.2, tuple(v * .42 for v in ctint)), (.8, ctint)]); lm = n.new('ShaderNodeVectorMath'); lm.operation = 'SCALE'; l.new(lit, lm.inputs[0]); lm.inputs['Scale'].default_value = cpow
        k = math_(n, l, 'MULTIPLY', d, ramp(n, l, x.outputs[2], [(.0, (0, 0, 0)), (.14, (1, 1, 1))])); l.new(mixc(n, l, math_(n, l, 'MULTIPLY', k, .93), s.outputs[0], lm.outputs[0]), b.inputs[0])
    else: l.new(s.outputs[0], b.inputs[0])
    l.new(b.outputs[0], o.inputs[0]); return w
def mat(name, build):
    m = bpy.data.materials.new(name); t, n, l = nodes(m); p = n.get('Principled BSDF') or n.new('ShaderNodeBsdfPrincipled'); build(n, l, p); return m
def noise(n, l, scale, detail=8, rough=.55, vec=None):
    x = n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough
    if vec is not None: l.new(vec, x.inputs['Vector'])
    return x.outputs[0]
def ramp(n, l, f, stops):
    r = n.new('ShaderNodeValToRGB'); l.new(f, r.inputs[0]); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (p, c) in zip(e, stops): q.position = p; q.color = (*c, 1) if len(c) == 3 else c
    return r.outputs[0]
def rgb(h): return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5))
def math_(n, l, op, a, b=None, clamp=False):
    m = n.new('ShaderNodeMath'); m.operation = op; m.use_clamp = clamp
    for i, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): m.inputs[i].default_value = v
        else: l.new(v, m.inputs[i])
    return m.outputs[0]
def mixc(n, l, f, a, b):
    m = n.new('ShaderNodeMix'); m.data_type = 'RGBA'; 
    if isinstance(f, (int, float)): m.inputs[0].default_value = f
    else: l.new(f, m.inputs[0])
    for i, v in ((6, a), (7, b)):
        if isinstance(v, tuple): m.inputs[i].default_value = (*v, 1)
        else: l.new(v, m.inputs[i])
    return m.outputs[2]
def bump(n, l, p, h, strength, dist):
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist; l.new(h, b.inputs['Height']); l.new(b.outputs[0], p.inputs['Normal'])
def grid(name, x0, x1, y0, y1, z, m, attrs=None):
    ny, nx = z.shape; X, Y = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y1, y0, ny)); v = np.stack([X, Y, z], -1).reshape(-1, 3).astype('f4'); i = np.arange(nx * ny).reshape(ny, nx)
    q = np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]], -1).reshape(-1, 4); return raw(name, v, q, m, True, attrs)
def raw(name, v, q, m, smooth=False, attrs=None, k=4):
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, 'f4').ravel()); me.loops.add(q.size); me.loops.foreach_set('vertex_index', q.astype('i4').ravel()); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, q.size, k, dtype='i4'))
    me.update(calc_edges=True)
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(q), bool))
    for a, d in (attrs or {}).items(): t = me.attributes.new(a, 'FLOAT', 'POINT'); t.data.foreach_set('value', d.astype('f4').ravel())
    o = bpy.data.objects.new(name, me); C.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def scatter(name, pts, proto):
    """pts: x, y, z, size, turn. Every point becomes a small face, and the prototype stands on each"""
    p = np.asarray(pts, float); c, s = np.cos(p[:, 4]), np.sin(p[:, 4]); h = p[:, 3] / 2; v = np.zeros((len(p), 4, 3))
    for i, (a, b) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))): v[:, i, 0] = p[:, 0] + (a * c - b * s) * h; v[:, i, 1] = p[:, 1] + (a * s + b * c) * h; v[:, i, 2] = p[:, 2]
    o = raw(name, v.reshape(-1, 3), np.arange(len(p) * 4).reshape(-1, 4), None); o.instance_type = 'FACES'; o.use_instance_faces_scale = True; o.show_instancer_for_render = False; o.show_instancer_for_viewport = False; proto.parent = o; return o
def leafmat(name, a, b, trans=.35):
    def f(n, l, p):
        oi = n.new('ShaderNodeObjectInfo'); c = ramp(n, l, math_(n, l, 'ADD', math_(n, l, 'MULTIPLY', oi.outputs['Random'], .6), math_(n, l, 'MULTIPLY', noise(n, l, 4., 2), .4)), [(.15, rgb(a)), (.85, rgb(b))]); l.new(c, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .6; p.inputs['Specular IOR Level'].default_value = .25
        t = n.new('ShaderNodeBsdfTranslucent'); l.new(c, t.inputs[0]); m = n.new('ShaderNodeMixShader'); m.inputs[0].default_value = trans; l.new(p.outputs[0], m.inputs[1]); l.new(t.outputs[0], m.inputs[2]); l.new(m.outputs[0], n['Material Output'].inputs[0])
    return mat(name, f)
def bark(): return mat('bark', lambda n, l, p: (l.new(ramp(n, l, noise(n, l, 30.), [(.3, rgb('#2c2219')), (.7, rgb('#5c4a3a'))]), p.inputs['Base Color']), setattr(p.inputs['Roughness'], 'default_value', .95)))
def conifer(seed, leaf, trunk, whorls=34, wide=.17):
    """one unit tall: whorls of drooping boughs, each bough a fan of needle sprays"""
    r = random.Random(seed); v = []; q = []
    def quad(a, b, c, d): i = len(v); v.extend((a, b, c, d)); q.append((i, i + 1, i + 2, i + 3))
    for w in range(whorls):
        f = w / whorls; z = .07 + f ** .92 * .92; L = wide * (1 - f) ** .82 * r.uniform(.78, 1.12) + .008; nb = 7 if f < .8 else 5; a0 = r.random() * 6.28
        for b in range(nb):
            a = a0 + b / nb * 6.283 + r.uniform(-.25, .25); l = L * r.uniform(.7, 1.12); up = .25 * f - .12; ns = 9
            for k in range(1, ns + 1):
                t = k / ns; rad = l * t; zz = z + rad * up - l * .42 * t * t + r.uniform(-.004, .004); x, y = math.cos(a) * rad, math.sin(a) * rad; sp = l * .42 * (1.05 - t) + .010
                for sd in (-1, 1):
                    aa = a + sd * r.uniform(.6, 1.0); dx, dy = math.cos(aa) * sp, math.sin(aa) * sp; w2 = sp * .20 + .0025; ox, oy = -math.sin(aa) * w2, math.cos(aa) * w2; dz = -sp * r.uniform(.15, .6)
                    quad((x - ox, y - oy, zz), (x + ox, y + oy, zz + .002), (x + dx + ox * .3, y + dy + oy * .3, zz + dz), (x + dx - ox * .3, y + dy - oy * .3, zz + dz))
    o = raw('conifer%d' % seed, np.array(v), np.array(q), leaf); n0 = len(v); tv = []; tq = []
    for i in range(7): tv += [(math.cos(i / 7 * 6.283) * .011, math.sin(i / 7 * 6.283) * .011, -.03)]
    tv += [(0, 0, .97)] ; me = raw('trunk%d' % seed, np.array(tv), np.array([(i, (i + 1) % 7, 7) for i in range(7)]), trunk, k=3); me.parent = o; return o
def pine(seed, leaf, trunk, whorls=52, wide=.15, needles=15):
    """for close up: uneven boughs with side twigs, each twig carrying real needles"""
    r = np.random.default_rng(seed); V = []; T = []
    for w in range(whorls):
        f = (w + r.random()) / whorls; z0 = .10 + f ** .95 * .89; L = wide * (1 - f) ** .75 * r.uniform(.6, 1.15) + .008; nb = r.integers(4, 7)
        for b in range(nb):
            a = r.random() * 6.283; l = L * r.uniform(.55, 1.15); rise = r.uniform(.05, .25) * (.4 + f); sag = r.uniform(.35, .65); nt = int(6 + 60 * l)
            c = lambda t: np.stack([np.cos(a) * l * t, np.sin(a) * l * t, z0 + l * t * rise - l * sag * t * t + l * .12 * t ** 4], -1)
            t = np.linspace(.12, 1, nt); P = c(t)
            T.append((c(np.array([0., .5, 1.])), .0022 * (1 - f) + .0006))
            for sd in (-1, 1):
                aa = a + sd * r.uniform(.7, 1.1, nt); tl = l * .36 * (1.1 - t) * r.uniform(.6, 1.2, nt) + .006; D = np.stack([np.cos(aa), np.sin(aa), -r.uniform(.15, .55, nt)], -1); k = np.linspace(.05, 1, needles)
                Q = P[:, None] + D[:, None] * (tl[:, None] * k)[..., None]; Q = Q.reshape(-1, 3); m = len(Q); d = np.repeat(D, needles, 0)
                for s2 in (-1, 1):
                    n = d * .6 + np.stack([-d[:, 1], d[:, 0], np.zeros(m)], -1) * s2 * .9 + r.normal(0, .28, (m, 3)); n /= np.linalg.norm(n, axis=1)[:, None]; ln = r.uniform(.0045, .0075, m)[:, None]; sdv = np.cross(n, r.normal(0, 1, (m, 3))); sdv /= np.linalg.norm(sdv, axis=1)[:, None]; V.append(np.stack([Q - sdv * .00045, Q + sdv * .00045, Q + n * ln], 1))
    v = np.concatenate(V).reshape(-1, 3); o = raw('pine%d' % seed, v, np.arange(len(v)).reshape(-1, 3), leaf, k=3)
    tv = []; tq = []
    def tube(pts, rad):
        for j, q in enumerate(pts):
            for i in range(5): an = i / 5 * 6.283; tv.append(q + np.array([math.cos(an), math.sin(an), .3]) * rad * (1 - j / len(pts) * .85))
        b0 = len(tv) - 5 * len(pts)
        for j in range(len(pts) - 1):
            for i in range(5): tq.append((b0 + j * 5 + i, b0 + j * 5 + (i + 1) % 5, b0 + j * 5 + 5 + (i + 1) % 5, b0 + j * 5 + 5 + i))
    tube(np.array([[0, 0, -.03], [.002, 0, .3], [0, .002, .7], [0, 0, .985]]), .0125)
    for c_, rad in T: tube(c_, rad)
    me = raw('ptrunk%d' % seed, np.array(tv), np.array(tq), trunk); me.parent = o; print('needles', len(v) // 3); return o
def camera(eye, at, fov, shift=(0, 0)):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); C.collection.objects.link(o); C.scene.camera = o; o.location = eye; o.rotation_euler = (Vector(at) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'HORIZONTAL'; c.angle = math.radians(fov); c.clip_end = 60000; c.clip_start = .1; c.shift_x, c.shift_y = shift; return o
def haze(density, col, size, h, base=-5):
    m = bpy.data.materials.new('haze'); t, n, l = nodes(m); n.clear(); o = n.new('ShaderNodeOutputMaterial'); v = n.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value = density; v.inputs['Color'].default_value = (*col, 1); v.inputs['Anisotropy'].default_value = .35; l.new(v.outputs[0], o.inputs[1]); bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, h / 2 + base)); C.object.scale = (size, size, h); C.object.data.materials.append(m)
def water(shallow='#0d2b30', scale=.6, strength=.10, rough=.03, size=9000, z=0.):
    def f(n, l, p):
        g = n.new('ShaderNodeNewGeometry'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 2.3, 1); l.new(g.outputs['Position'], mp.inputs[0]); p.inputs['Base Color'].default_value = (*rgb(shallow), 1); p.inputs['Roughness'].default_value = rough; p.inputs['IOR'].default_value = 1.33; h = math_(n, l, 'ADD', noise(n, l, scale, 4, .5, mp.outputs[0]), math_(n, l, 'MULTIPLY', noise(n, l, scale * .12, 3, .5, mp.outputs[0]), 2.)); bump(n, l, p, h, strength, 1.)
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, z)); C.object.data.materials.append(mat('water', f)); return C.object
def shoot(path): C.scene.render.filepath = path; C.scene.render.image_settings.file_format = 'PNG'; bpy.ops.render.render(write_still=True)

def rock(seed, m, sub=4):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=.5); o = C.object; from mathutils import noise as mn
    for v in o.data.vertices: c = v.co.normalized(); q = c * 1.3 + Vector((seed * 9.1, 0, 0)); v.co = c * (.42 + .30 * mn.fractal(q, 1., 2., 5) + .10 * abs(mn.noise(q * 2.3))); v.co.z *= .72
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.materials.append(m); return o
def tuft(seed, m, blades=46, h=1.):
    r = random.Random(seed); v = []; q = []
    for i in range(blades):
        a = r.random() * 6.28; d = r.random() ** .7 * .32; x, y = math.cos(a) * d, math.sin(a) * d; b = r.random() * 6.28; l = h * r.uniform(.45, 1.); lean = r.uniform(.1, .5) * l; w = .011; ox, oy = -math.sin(b) * w, math.cos(b) * w; p0 = None
        for k in range(4):
            t = k / 3; cx = x + math.cos(b) * lean * t * t; cy = y + math.sin(b) * lean * t * t; e = 1 - t * .9; v += [(cx - ox * e, cy - oy * e, l * t * (1 - .15 * t)), (cx + ox * e, cy + oy * e, l * t * (1 - .15 * t))]
            if k: i0 = len(v) - 4; q.append((i0, i0 + 1, i0 + 3, i0 + 2))
    return raw('tuft%d' % seed, np.array(v), np.array(q), m)
def rockmat(a='#4a4640', b='#8d857a', c='#5d6237'):
    def f(n, l, p):
        g = n.new('ShaderNodeNewGeometry'); u = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'], u.inputs[0]); k = noise(n, l, .9, 12, .68, g.outputs['Position']); col = ramp(n, l, k, [(.32, rgb(a)), (.68, rgb(b))]); ms = math_(n, l, 'MULTIPLY', ramp(n, l, u.outputs[2], [(.55, (0, 0, 0)), (.85, (1, 1, 1))]), ramp(n, l, noise(n, l, .5, 5, .6, g.outputs['Position']), [(.48, (0, 0, 0)), (.6, (1, 1, 1))])); l.new(mixc(n, l, ms, col, rgb(c)), p.inputs['Base Color']); p.inputs['Roughness'].default_value = .85; bump(n, l, p, k, .9, .25)
    return mat('rock', f)
def shoot(path, depth=True):
    s = C.scene; s.render.image_settings.file_format = 'PNG'; s.render.filepath = path; bpy.ops.render.render(write_still=True)
    if depth: depthmap(path[:-4] + '.npy')
def depthmap(path):
    """distance along the view axis, as a one-sample render with every surface painted by its own depth"""
    s = C.scene; m = bpy.data.materials.new('depth'); t, n, l = nodes(m); n.clear(); o = n.new('ShaderNodeOutputMaterial'); e = n.new('ShaderNodeEmission'); c = n.new('ShaderNodeCameraData'); l.new(c.outputs['View Z Depth'], e.inputs[0]); l.new(e.outputs[0], o.inputs[0])
    for ob in bpy.data.objects:
        if ob.active_material and ob.active_material.name.startswith('haze'): ob.hide_render = True
    s.view_layers[0].material_override = m; s.world = None; s.cycles.samples = 1; s.cycles.use_denoising = False; s.cycles.use_adaptive_sampling = False; s.cycles.pixel_filter_type = 'BOX'; s.cycles.max_bounces = 0
    s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; s.render.filepath = path[:-4] + '.exr'; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path[:-4] + '.exr'); w, h = im.size; a = np.empty(w * h * 4, 'f4'); im.pixels.foreach_get(a); d = a.reshape(h, w, 4)[::-1, :, 0].copy(); d[d <= 0] = 1e6; np.save(path, d)
