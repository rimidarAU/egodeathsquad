# go.py scene W H samples view out
import sys, time; sys.path.insert(0, '.'); import importlib; from kit import *
name, W, H, N, view, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], sys.argv[6]; t = time.time(); reset(W, H, N)
for m in ('s1', 's2', 's3', 's4'):
    try: M = importlib.import_module(m)
    except ModuleNotFoundError: continue
    if hasattr(M, 'scene_' + name): break
cams = getattr(M, 'scene_' + name)(); eye, at, fov = cams[view]; camera(eye, at, fov); import json; json.dump(dict(eye=eye, at=at, fov=fov), open(out[:-4] + '.json', 'w'), default=float); print(name, 'built %.0f s' % (time.time() - t), flush=True); shoot(out); print(name, 'done %.0f s' % (time.time() - t))
