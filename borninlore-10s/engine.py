"""Born in Lore 3D Graphic-Novel Rendering Engine (Blender 5.3 EEVEE, 16:9, 24fps).

Telltale Games / graphic-novel aesthetic:
- 3-band cel-shader (shadow / midtone / lit) with directional rim highlight
- Inverted-hull crisp dark ink outlines (Solidify + flipped normals + backface culling)
- Procedural olive-plaid flannel shader & high-res PIL evacuation map shader
- Volumetric haze, Fog Glow bloom compositor, and 16:9 horizontal-fit cameras
"""
from math import *
import random
from functools import lru_cache
from pathlib import Path
import numpy as np
from scipy.interpolate import CubicSpline
from PIL import Image, ImageDraw
import bpy
from mathutils import Vector as V, Euler

D = bpy.data
B = (0.0, 0.0, 0.0)
INK = "0E0A0F"
S = None
OUT = Path(".")
rng = random.Random(137)


def color(h):
    if not isinstance(h, str):
        return h
    return tuple(
        ((v / 255.0 + 0.055) / 1.055) ** 2.4 if v > 10 else v / 3294.6
        for v in bytes.fromhex(h)
    ) + (1.0,)


def rot(a):
    return tuple(radians(x) for x in a)


def ob(name, par=None, pt=B, data=None, a=B):
    o = D.objects.new(name, data)
    bpy.context.collection.objects.link(o)
    o.parent = par
    o.location = pt
    o.rotation_euler = rot(a)
    return o


def key(obj, f, **values):
    for k, v in values.items():
        attr = {"p": "location", "r": "rotation_euler", "s": "scale"}.get(k, k)
        if k == "r":
            v = rot(v)
        if k == "s" and isinstance(v, (float, int)):
            v = (v, v, v)
        setattr(obj, attr, v)
        obj.keyframe_insert(data_path=attr, frame=int(f) + 1)
    return obj


def motion(o, *keys):
    for f, loc, a in keys:
        if loc is not None:
            key(o, f, p=loc)
        if a is not None:
            key(o, f, r=a)
    return o


def surface(name):
    m = D.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()

    def node(typ, **kw):
        n = t.nodes.new("ShaderNode" + typ)
        for k, v in kw.items():
            setattr(n, k, v)
        n.location = (len(t.nodes) * 180, 0)
        return n

    out = node("OutputMaterial")
    return m, node, t.links.new, out


@lru_cache(None)
def flat(h, strength=1.0):
    m, n, L, out = surface(f"Flat_{h}_{strength:.2f}")
    e = n("Emission")
    e.inputs[0].default_value = color(h)
    e.inputs[1].default_value = strength
    L(e.outputs[0], out.inputs[0])
    return m


def mat(c):
    return flat(c) if isinstance(c, str) else c


@lru_cache(None)
def cel(lit, shadow, threshold=0.22, rim="FFBE78", width=0.10, mid=None, rim_dir=(-0.6, 0.3, 0.6)):
    """Telltale 2- or 3-band graphic-novel cel-shader driven by real EEVEE irradiance."""
    m, n, L, out = surface(f"Cel_{lit}_{shadow}")
    diff = n("BsdfDiffuse")
    diff.inputs[0].default_value = (1, 1, 1, 1)
    rgb = n("ShaderToRGB")
    L(diff.outputs[0], rgb.inputs[0])
    bw = n("RGBToBW")
    L(rgb.outputs[0], bw.inputs[0])
    ramp = n("ValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    if mid:
        e0 = ramp.color_ramp.elements[0]
        e0.position = 0.0
        e0.color = color(shadow)
        e1 = ramp.color_ramp.elements[1]
        e1.position = threshold * 0.55
        e1.color = color(mid)
        e2 = ramp.color_ramp.elements.new(threshold)
        e2.color = color(lit)
    else:
        for e, p, h in zip(ramp.color_ramp.elements, [0.0, threshold], [shadow, lit]):
            e.position = p
            e.color = color(h)
    L(bw.outputs[0], ramp.inputs[0])
    base = ramp.outputs[0]

    if rim:
        fac = n("LayerWeight")
        cmp_n = n("Math", operation="GREATER_THAN")
        L(fac.outputs["Facing"], cmp_n.inputs[0])
        cmp_n.inputs[1].default_value = 1.0 - width
        side = n("VectorMath", operation="DOT_PRODUCT")
        L(n("NewGeometry").outputs["Normal"], side.inputs[0])
        rv = V(rim_dir).normalized()
        side.inputs[1].default_value = (rv.x, rv.y, rv.z)
        mask = n("Math", operation="GREATER_THAN")
        mask.inputs[1].default_value = 0.18
        L(side.outputs[1], mask.inputs[0])
        mul = n("Math", operation="MULTIPLY")
        L(cmp_n.outputs[0], mul.inputs[0])
        L(mask.outputs[0], mul.inputs[1])
        mix = n("MixRGB")
        L(mul.outputs[0], mix.inputs[0])
        L(base, mix.inputs[1])
        mix.inputs[2].default_value = color(rim)
        base = mix.outputs[0]

    e = n("Emission")
    L(base, e.inputs[0])
    L(e.outputs[0], out.inputs[0])
    return m


def plaid_flannel_mat(name="CalebPlaid"):
    """Hand-painted olive-green plaid flannel cel-shader with graphic-novel ink hatching."""
    path = OUT / f"{name}.png"
    im = Image.new("RGB", (512, 512), "#3A462C")
    d = ImageDraw.Draw(im)
    # Olive plaid bands
    for i in range(0, 512, 64):
        d.rectangle([i, 0, i + 18, 512], fill="#26301E")
        d.rectangle([0, i, 512, i + 18], fill="#26301E")
        d.rectangle([i + 28, 0, i + 34, 512], fill="#53613E")
        d.rectangle([0, i + 28, 512, i + 34], fill="#53613E")
        d.rectangle([i + 48, 0, i + 51, 512], fill="#1A2016")
        d.rectangle([0, i + 48, 512, i + 51], fill="#1A2016")
    # Subtle comic cross-hatch ink lines
    rr = random.Random(77)
    for _ in range(360):
        x, y = rr.randint(0, 512), rr.randint(0, 512)
        ln = rr.randint(10, 32)
        d.line([(x, y), (x + ln, y + ln // 3)], fill="#161914", width=1)
    im.save(path)

    m, n, L, out = surface(name)
    tex = n("TexImage")
    tex.image = D.images.load(str(path))
    tex.image.pack()
    tc = n("TexCoord")
    mp = n("Mapping")
    mp.inputs["Scale"].default_value = (3.5, 3.5, 3.5)
    L(tc.outputs["Object"], mp.inputs[0])
    L(mp.outputs[0], tex.inputs[0])

    # Multiply with EEVEE cel irradiance
    diff = n("BsdfDiffuse")
    diff.inputs[0].default_value = (1, 1, 1, 1)
    rgb = n("ShaderToRGB")
    L(diff.outputs[0], rgb.inputs[0])
    bw = n("RGBToBW")
    L(rgb.outputs[0], bw.inputs[0])
    ramp = n("ValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.42, 0.42, 0.48, 1.0)
    ramp.color_ramp.elements[1].position = 0.24
    ramp.color_ramp.elements[1].color = (1.15, 1.10, 1.02, 1.0)
    L(bw.outputs[0], ramp.inputs[0])

    mul = n("MixRGB")
    mul.blend_type = "MULTIPLY"
    mul.inputs[0].default_value = 1.0
    L(tex.outputs[0], mul.inputs[1])
    L(ramp.outputs[0], mul.inputs[2])

    e = n("Emission")
    L(mul.outputs[0], e.inputs[0])
    L(e.outputs[0], out.inputs[0])
    return m


def hull(o, w, ink=INK):
    m = flat(ink)
    m.use_backface_culling = True
    m.use_backface_culling_shadow = True
    o.data.materials.append(m)
    mod = o.modifiers.new("InkHull", "SOLIDIFY")
    mod.thickness = w * 1.15
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.material_offset = 1
    mod.use_quality_normals = True


def mesh(p, name, v, faces, c, line=0, smooth=False, pt=B, a=B):
    m = D.meshes.new(name)
    m.from_pydata(v, [], faces)
    m.update()
    o = ob(name, p, pt, m, a)
    m.materials.append(mat(c))
    if smooth:
        m.polygons.foreach_set("use_smooth", [True] * len(faces))
    if line:
        hull(o, line)
    return o


def grid(p, name, rows, c, line=0, pt=B, a=B, flip=False):
    count = len(rows[0])
    qs = []
    for j in range(len(rows) - 1):
        for i in range(count):
            u = j * count + i
            v = j * count + (i + 1) % count
            q = (u, v, v + count, u + count)
            qs.append(q[::-1] if flip else q)
    qs += [
        tuple(range(count))[::-1],
        tuple(range((len(rows) - 1) * count, len(rows) * count)),
    ]
    return mesh(p, name, [x for row in rows for x in row], qs, c, line, True, pt, a)


def loft(p, name, rings, c, line=0.002, n=28, pt=B, a=B):
    return grid(
        p,
        name,
        [[(rx * cos(t), y + ry * sin(t), z) for t in np.arange(n) * tau / n] for z, rx, ry, y in rings],
        c,
        line,
        pt,
        a,
    )


def oval(p, pt, r, c, line=0, a=B, n=18, name="Oval"):
    x, y, z = r
    return loft(
        p,
        name,
        [(z * sin(t), x * cos(t), y * cos(t), 0) for t in np.linspace(-1.565, 1.565, max(8, n // 2 + 1))],
        c,
        line,
        n,
        pt,
        a,
    )


def box(p, pt, r, c, a=B, bevel=0, line=0, name="Box"):
    x, y, z = [s * 0.5 for s in r]
    o = grid(
        p,
        name,
        [[(-x, -y, k), (x, -y, k), (x, y, k), (-x, y, k)] for k in (-z, z)],
        c,
        0,
        pt,
        a,
    )
    for poly in o.data.polygons:
        poly.use_smooth = False
    if bevel:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 2
    if line:
        hull(o, line)
    return o


def smoothpts(pts, steps):
    if len(pts) < 3 or steps < 2:
        return np.array(pts, dtype=float)
    return CubicSpline(np.arange(len(pts)), np.array(pts, dtype=float), bc_type="natural")(
        np.linspace(0, len(pts) - 1, (len(pts) - 1) * steps + 1)
    )


def stroke(p, pts, r, c=INK, steps=3, n=6, line=0, aspect=1.0, name="Stroke", axis=None):
    if isinstance(r, (float, int)):
        r = [r] * len(pts)
    path = smoothpts([(*v, w) for v, w in zip(pts, r)], steps)
    rows = []
    u = V(axis) if axis else None
    for i, (*v, w) in enumerate(path):
        d = V(path[min(i + 1, len(path) - 1), :3] - path[max(i - 1, 0), :3]).normalized()
        if u is None or abs(u.dot(d)) > 0.97:
            u = d.orthogonal()
        u = (u - d * u.dot(d)).normalized()
        b = d.cross(u)
        rows.append([V(v) + max(0.00002, float(w)) * (cos(t) * u + aspect * sin(t) * b) for t in np.arange(n) * tau / n])
    return grid(p, name, rows, c, line)


def picture(p, name, center, w, h, img_pil, a=B):
    path = OUT / (name + ".png")
    img_pil.save(path)
    m, n, L, out = surface(name)
    tex = n("TexImage")
    tex.image = D.images.load(str(path))
    tex.image.pack()
    e = n("Emission")
    L(tex.outputs[0], e.inputs[0])
    L(e.outputs[0], out.inputs[0])
    o = mesh(
        p,
        name,
        [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)],
        [(0, 1, 2, 3)],
        m,
        pt=center,
        a=a,
    )
    uv = o.data.uv_layers.new()
    for l, t in zip(uv.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        l.uv = t
    return o


def sun(name, direction, power, tint, parent=None):
    l = D.lights.new(name, "SUN")
    l.energy = power
    l.color = color(tint)[:3]
    l.angle = 0.02
    o = ob(name, parent, data=l)
    o.rotation_euler = (-V(direction)).to_track_quat("-Z", "Y").to_euler()
    return o


def point_light(name, parent, pt, power, tint, radius=0.15):
    l = D.lights.new(name, "POINT")
    l.energy = power
    l.color = color(tint)[:3]
    l.shadow_soft_size = radius
    return ob(name, parent, pt=pt, data=l)


def area_light(name, parent, pt, to, power, tint, size=2.0):
    l = D.lights.new(name, "AREA")
    l.energy = power
    l.color = color(tint)[:3]
    l.size = size
    o = ob(name, parent, pt=pt, data=l)
    o.rotation_euler = (V(to) - V(pt)).to_track_quat("-Z", "Y").to_euler()
    return o


def atmosphere(parent, center, size, hue, density, name="Haze"):
    m, n, L, out = surface(name)
    v = n("VolumeScatter")
    v.inputs["Density"].default_value = density
    v.inputs["Color"].default_value = color(hue)
    v.inputs["Anisotropy"].default_value = 0.35
    L(v.outputs[0], out.inputs["Volume"])
    return box(parent, center, size, m, name=name)


def camera(name, parent, start, points, stop=2.8):
    """16:9 horizontal-fit cinema camera with keyframed tracking and DoF."""
    d = D.cameras.new(name)
    d.sensor_fit = "HORIZONTAL"
    d.sensor_width = 36.0
    d.clip_start = 0.05
    d.clip_end = 250.0
    d.dof.use_dof = bool(stop)
    d.dof.aperture_fstop = stop or 16.0
    o = ob(name, parent, data=d)
    last = None
    for f, pt, to, w_span, bank in points:
        ray = V(to) - V(pt)
        dist = ray.length
        e = (ray.to_track_quat("-Z", "Y") @ Euler((0, 0, radians(bank))).to_quaternion()).to_euler()
        if last:
            e.make_compatible(last)
        last = e
        key(o, f, p=pt, rotation_euler=e)
        key(d, f, lens=36.0 * dist / w_span)
        key(d.dof, f, focus_distance=dist)
    S.timeline_markers.new(name, frame=int(start) + 1).camera = o
    if start == 0:
        S.camera = o
    return o


def setup(dest, length=240, res=(1920, 1080), fps=24):
    global S, OUT
    OUT = Path(dest)
    OUT.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    flat.cache_clear()
    cel.cache_clear()
    rng.seed(137)

    S = bpy.context.scene
    S.frame_start = 1
    S.frame_end = length
    S.render.fps = fps
    S.render.fps_base = 1
    S.render.engine = "BLENDER_EEVEE"
    S.render.resolution_x = res[0]
    S.render.resolution_y = res[1]
    S.render.resolution_percentage = 100
    S.render.image_settings.file_format = "PNG"
    S.render.image_settings.color_mode = "RGB"
    S.render.image_settings.compression = 15
    S.render.use_compositing = True
    S.render.use_sequencer = False
    S.render.use_persistent_data = True
    S.view_settings.view_transform = "Standard"

    S.world = D.worlds.new("LoreWorld")
    S.world.color = color("16151E")[:3]
    S.eevee.taa_render_samples = 8
    S.eevee.use_shadows = True
    S.eevee.volumetric_samples = 16
    S.eevee.volumetric_tile_size = "8"
    bpy.context.preferences.filepaths.save_version = 0

    # Compositor: subtle Fog Glow bloom for fires, lighter flame & sunset rim
    t = D.node_groups.new("LoreComp", "CompositorNodeTree")
    S.compositing_node_group = t
    t.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    src = t.nodes.new("CompositorNodeRLayers")
    src.location = (-300, 0)
    bloom = t.nodes.new("CompositorNodeGlare")
    bloom.inputs["Type"].default_value = "Fog Glow"
    bloom.inputs["Threshold"].default_value = 0.72
    bloom.inputs["Strength"].default_value = 0.35
    bloom.inputs["Size"].default_value = 0.42
    out = t.nodes.new("NodeGroupOutput")
    out.location = (300, 0)
    t.links.new(src.outputs[0], bloom.inputs[0])
    t.links.new(bloom.outputs[0], out.inputs[0])
    return S
