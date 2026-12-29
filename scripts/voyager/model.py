"""Models Voyager 1 and exports it for the page (public/deep/voyager.bin).

    pip install bpy numpy
    python3 scripts/voyager/model.py public/deep

Modelled from scratch after NASA/JPL's published configuration: a 3.7 m dish on
a ten-sided bus, the science boom with the scan platform, the boom with three
generators, the long magnetometer boom, two antennas in a V, and the Golden
Record on the bus. Units are metres; +Y is the way the dish faces.

File: 'VOY1', vertex count, index count (uint32), then per vertex 12 bytes
(position int16 x3 at 1/2500 m, occlusion uint8, material uint8, normal int8 x3,
pad), then uint16 indices. Read by src/components/ship/craftGl.ts, which holds
the material table in the same order as MATS below.
"""
import math, os, struct, sys
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
root = bpy.data.objects.new('craft', None)
S.collection.objects.link(root)


MATS = ['WHITE', 'BLANKET', 'METAL', 'RTG', 'GOLD', 'LENS']
WHITE, BLANKET, METAL, RTG, GOLD, LENS = range(6)


def add(o, m, smooth=True):
    o['mat'] = m
    for p in o.data.polygons:
        p.use_smooth = smooth
    o.parent = root
    return o


def cyl(m, a, b, r, r2=None, v=24, smooth=True):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=d.length,
                                    location=(a + b) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler())
    return add(bpy.context.object, m, smooth)


def box(m, c, s, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot)
    o = bpy.context.object; o.scale = s
    b = o.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 1
    return add(o, m, False)


def lathe(m, prof, thick=.02, seg=56):
    n = len(prof); vs, fs = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        vs += [(r * math.cos(a), h, r * math.sin(a)) for r, h in prof]
    for i in range(seg):
        for j in range(n - 1):
            p, q = i * n + j, ((i + 1) % seg) * n + j
            fs.append((p, q, q + 1, p + 1))
    me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new('l', me); S.collection.objects.link(o)
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick
    return add(o, m)


def truss(m, a, b, w, bays, r=.014):
    a, b = Vector(a), Vector(b); d = (b - a).normalized()
    u = d.orthogonal().normalized(); v = d.cross(u)
    c = [(u * math.cos(k * 2.0944) + v * math.sin(k * 2.0944)) * w for k in range(3)]
    for k in range(3):
        cyl(m, a + c[k], b + c[k], r, v=5)
    for i in range(bays):
        p, q = a + (b - a) * i / bays, a + (b - a) * (i + 1) / bays
        for k in range(3):
            cyl(m, p + c[k], q + c[(k + 1) % 3], r * .7, v=3)


# dish (3.7 m) on its support, with the subreflector on three struts
lathe(WHITE, [(.02, .42), (.45, .455), (.9, .56), (1.35, .735), (1.7, .92), (1.85, 1.02)])
lathe(METAL, [(1.835, 1.015), (1.875, 1.03)], .03)
lathe(WHITE, [(.62, .24), (.50, .46)])
for k in range(3):
    a = 2 * math.pi * k / 3 + .4
    cyl(WHITE, (math.cos(a) * 1.15, .66, math.sin(a) * 1.15), (math.cos(a) * .2, 1.72, math.sin(a) * .2), .025, v=8)
lathe(WHITE, [(0, 1.80), (.17, 1.78), (.25, 1.70), (0, 1.66)])
cyl(WHITE, (0, .43, 0), (0, .85, 0), .15, .09)

# ten-sided bus, 1.8 m across and .47 m deep, with the propellant tank inside
cyl(BLANKET, (0, -.23, 0), (0, .24, 0), .90, v=10, smooth=False)
for k in range(10):
    a = 2 * math.pi * (k + .5) / 10
    cyl(METAL, (math.cos(a) * .905, -.23, math.sin(a) * .905), (math.cos(a) * .905, .24, math.sin(a) * .905), .014, v=6)
cyl(METAL, (0, -.36, 0), (0, -.22, 0), .36)
for k in range(4):
    a = 2 * math.pi * k / 4 + .3
    cyl(METAL, (math.cos(a) * .72, -.23, math.sin(a) * .72), (math.cos(a) * .5, -.72, math.sin(a) * .5), .018, v=8)

# the Golden Record, 12 inches, in its cover on one side of the bus
a = 2 * math.pi * 2.5 / 10
n = Vector((math.cos(a), 0, math.sin(a)))
cyl(GOLD, n * .855, n * .895, .17, v=32)
cyl(METAL, n * .89, n * .90, .03, v=24)

# science boom, scan platform with the cameras at its end
truss(METAL, (.85, 0, 0), (3.05, .05, 0), .12, 9)
box(BLANKET, (1.75, .13, 0), (.42, .26, .3)); box(WHITE, (2.35, .16, .05), (.24, .24, .22))
cyl(METAL, (3.0, .05, 0), (3.2, .05, 0), .13)
box(BLANKET, (3.32, .02, 0), (.32, .62, .42))
cyl(WHITE, (3.38, -.12, .16), (3.38, -.12, .82), .125); cyl(LENS, (3.38, -.12, .80), (3.38, -.12, .825), .10)
cyl(WHITE, (3.38, .17, .16), (3.38, .17, .60), .085); cyl(LENS, (3.38, .17, .585), (3.38, .17, .605), .066)
cyl(METAL, (3.40, .44, -.05), (3.40, .44, .34), .20, .25)

# three generators end to end on the opposite boom
truss(METAL, (-.85, -.05, 0), (-1.75, -.16, 0), .12, 4)
for i in range(3):
    x = -1.78 - i * .56
    cyl(RTG, (x, -.16 - i * .03, 0), (x - .50, -.19 - i * .03, 0), .145)
    for k in range(6):
        q = 2 * math.pi * k / 6
        o = box(RTG, (x - .25, -.175 - i * .03 + math.cos(q) * .17, math.sin(q) * .17), (.46, .11, .012), (q, 0, 0))
    cyl(METAL, (x - .5, -.19 - i * .03, 0), (x - .56, -.19 - i * .03, 0), .10)

# magnetometer boom (13 m), leaving the frame of the bus rearwards
truss(METAL, (-.35, -.25, -.55), (-1.5, -5.2, -1.6), .085, 20, .021)
# plasma wave / radio astronomy antennas: two 10 m whips in a V
cyl(METAL, (.3, -.24, -.7), (2.3, -2.6, -2.9), .022, v=6)
cyl(METAL, (-.1, -.24, -.8), (-2.6, -1.2, -3.4), .022, v=6)



bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
pos, nor, mats, tris = [], [], [], []
for o in list(S.collection.all_objects):
    if o.type != 'MESH':
        continue
    e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles()
    w = o.matrix_world; n3 = w.to_3x3().inverted().transposed()
    base = len(pos)
    for l in me.loops:
        pos.append(tuple(w @ me.vertices[l.vertex_index].co))
        nor.append(tuple((n3 @ me.corner_normals[l.index].vector).normalized()))
        mats.append(o['mat'])
    tris += [tuple(base + i for i in t.loops) for t in me.loop_triangles]
    e.to_mesh_clear()

# merge corners that agree, then look around from each one for occlusion
key = np.concatenate([np.round(np.array(pos) * 2500), np.round(np.array(nor) * 60), np.array(mats)[:, None]], 1).astype(np.int32)
uniq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
inv = inv.reshape(-1)
idx = inv[np.array(tris)]
idx = idx[(idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])]
P, N, M = np.array(pos)[first], np.array(nor)[first], np.array(mats)[first]
bvh = BVHTree.FromPolygons([Vector(p) for p in pos], tris)
rng = np.random.default_rng(3)
D = rng.normal(size=(48, 3)); D /= np.linalg.norm(D, axis=1)[:, None]
ao = np.zeros(len(P))
for i, (p, n) in enumerate(zip(P, N)):
    o = Vector(p + n * .012); hit = tot = 0.0
    for d in D:
        c = float(d @ n)
        if c <= .05:
            continue
        tot += c
        h = bvh.ray_cast(o, Vector(d), 2.2)
        if h[0] is not None:
            hit += c * (1 - h[3] / 2.2)
    ao[i] = 1 - hit / max(tot, 1e-6)
v = np.zeros(len(P), dtype=[('p', '<i2', 3), ('a', 'u1'), ('m', 'u1'), ('n', 'i1', 3), ('x', 'u1')])
v['p'] = np.round(P * 2500); v['a'] = np.clip(ao * 255, 0, 255); v['m'] = M; v['n'] = np.round(N * 127)
assert len(P) < 65536 and v.itemsize == 12
with open(os.path.join(sys.argv[1], 'voyager.bin'), 'wb') as f:
    f.write(b'VOY1' + struct.pack('<II', len(P), idx.size) + v.tobytes() + idx.astype('<u2').tobytes())
print('vertices', len(P), 'triangles', len(idx))
