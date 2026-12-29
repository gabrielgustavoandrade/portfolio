"""Renders Voyager 1 (public/deep/voyager.webp), turning about its dish axis.

    pip install bpy pillow
    python3 scripts/voyager/render.py public/deep [frame size] [samples] [only this frame]

Modelled from scratch after NASA/JPL's published configuration: a 3.7 m dish on
a ten-sided bus, the science boom with the scan platform, the boom with three
generators, the long magnetometer boom, two antennas in a V, and the Golden
Record on the bus. Units are metres; the dish faces up the frame, which is the
way it travels. COLS and FRAMES are shared with src/components/ship/voyager.ts.
"""
import math, os, sys, tempfile
import bpy
from mathutils import Matrix, Vector
from PIL import Image

OUT = sys.argv[1]
SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 288
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 48
ONLY = int(sys.argv[4]) if len(sys.argv) > 4 else None
FRAMES, COLS = 40, 8
SPAN = 9.8   # metres across one frame
ELEV = 30    # degrees the view sits behind and below the craft's equator

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
root = bpy.data.objects.new('craft', None)
S.collection.objects.link(root)


def mat(c, metal=0.0, rough=.5, em=0.0, crinkle=0.0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree
    b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if em:
        b.inputs['Emission Color'].default_value = (*c, 1)
        b.inputs['Emission Strength'].default_value = em
    if crinkle:
        v = t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 7
        co = t.nodes.new('ShaderNodeTexCoord'); u = t.nodes.new('ShaderNodeBump')
        u.inputs['Strength'].default_value = crinkle; u.inputs['Distance'].default_value = .05
        t.links.new(co.outputs['Object'], v.inputs['Vector'])
        t.links.new(v.outputs['Distance'], u.inputs['Height'])
        t.links.new(u.outputs['Normal'], b.inputs['Normal'])
    return m


WHITE = mat((.86, .84, .80), 0, .45)
BLANKET = mat((.09, .088, .095), .75, .34, 0, .8)
METAL = mat((.72, .72, .74), 1, .3)
RTG = mat((.12, .12, .13), .6, .45)
GOLD = mat((1, .62, .16), 1, .2, .12)
LENS = mat((.02, .02, .03), .3, .08)


def add(o, m, smooth=True):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = smooth
    o.parent = root
    return o


def cyl(m, a, b, r, r2=None, v=32, smooth=True):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=d.length,
                                    location=(a + b) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler())
    return add(bpy.context.object, m, smooth)


def box(m, c, s, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot)
    o = bpy.context.object; o.scale = s
    b = o.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 2
    return add(o, m, False)


def lathe(m, prof, thick=.02, seg=96):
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
        cyl(m, a + c[k], b + c[k], r, v=6)
    for i in range(bays):
        p, q = a + (b - a) * i / bays, a + (b - a) * (i + 1) / bays
        for k in range(3):
            cyl(m, p + c[k], q + c[(k + 1) % 3], r * .7, v=5)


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
cyl(GOLD, n * .855, n * .895, .17, v=64)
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
truss(METAL, (-.35, -.25, -.55), (-1.5, -5.2, -1.6), .085, 26, .021)
# plasma wave / radio astronomy antennas: two 10 m whips in a V
cyl(METAL, (.3, -.24, -.7), (2.3, -2.6, -2.9), .022, v=6)
cyl(METAL, (-.1, -.24, -.8), (-2.6, -1.2, -3.4), .022, v=6)


def sun(d, c, e, ang=4):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = c; l.angle = math.radians(ang)
    o = bpy.data.objects.new('s', l); o.rotation_euler = (-Vector(d)).to_track_quat('-Z', 'Y').to_euler()
    S.collection.objects.link(o)


# warm key from the right, cool fill from the left, black sky with both glows
sun((1.2, .25, .85), (1, .84, .64), 4.0)
sun((-1.1, .3, .4), (.50, .66, 1), 1.7)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; t = w.node_tree
bg = next(n for n in t.nodes if n.type == 'BACKGROUND')
co = t.nodes.new('ShaderNodeTexCoord'); sx = t.nodes.new('ShaderNodeSeparateXYZ')
mp = t.nodes.new('ShaderNodeMapRange'); mp.inputs['From Min'].default_value = -1
rp = t.nodes.new('ShaderNodeValToRGB')
t.links.new(co.outputs['Generated'], sx.inputs[0]); t.links.new(sx.outputs['X'], mp.inputs['Value'])
t.links.new(mp.outputs[0], rp.inputs[0]); t.links.new(rp.outputs[0], bg.inputs['Color'])
e = rp.color_ramp.elements
e[0].color = (.10, .16, .34, 1); e[1].color = (1.5, .75, .32, 1)
for p, c in ((.45, (.03, .03, .05, 1)), (.75, (.13, .08, .05, 1))):
    q = e.new(p); q.color = c

z = Vector((0, -math.sin(math.radians(ELEV)), math.cos(math.radians(ELEV))))
y = (Vector((0, 1, 0)) - z * z.y).normalized(); x = y.cross(z)
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = SPAN
cam = bpy.data.objects.new('c', c); S.collection.objects.link(cam); S.camera = cam
cam.matrix_world = Matrix.Translation(z * 40 + y * -1.2) @ Matrix((x, y, z)).transposed().to_4x4()

S.render.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 5
S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = SIZE
S.render.use_persistent_data = True
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .6
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'

tmp = tempfile.mkdtemp()
if ONLY is not None:
    root.rotation_euler = (0, 2 * math.pi * ONLY / FRAMES, 0)
    S.render.filepath = os.path.join(OUT, f'voyager-{ONLY}.png'); bpy.ops.render.render(write_still=True)
else:
    sheet = Image.new('RGBA', (COLS * SIZE, -(-FRAMES // COLS) * SIZE))
    for i in range(FRAMES):
        root.rotation_euler = (0, 2 * math.pi * i / FRAMES, 0)
        S.render.filepath = os.path.join(tmp, f'{i}.png'); bpy.ops.render.render(write_still=True)
        sheet.paste(Image.open(S.render.filepath), (i % COLS * SIZE, i // COLS * SIZE))
    sheet.save(os.path.join(OUT, 'voyager.webp'), quality=84, alpha_quality=90, method=6)
