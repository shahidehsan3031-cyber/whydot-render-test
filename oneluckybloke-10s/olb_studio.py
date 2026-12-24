"""OneLuckyBloke 3D Cel-Shaded Animation Engine for Blender 5.3 EEVEE.

Adapted from zelva-skill's Blender 5.3 ShaderToRGB 2-tone cel + inverted-hull
ink-outline architecture, tailored for 16:9 widescreen stormy-night cartoon comedy.
"""
from math import sin, cos, pi, radians
from functools import lru_cache
from pathlib import Path
import random
import bpy
import bmesh
from mathutils import Vector as V, Euler
from PIL import Image, ImageDraw, ImageFont

D = bpy.data
B = (0.0, 0.0, 0.0)
INK = "0E0B14"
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


def ob(name, par=None, pt=B, data=None, a=B, s=(1.0, 1.0, 1.0)):
    o = D.objects.new(name, data)
    bpy.context.collection.objects.link(o)
    o.parent = par
    o.location = pt
    o.rotation_euler = rot(a)
    o.scale = s
    return o


def key(obj, f, **values):
    for k, v in values.items():
        attr = {"p": "location", "r": "rotation_euler", "s": "scale"}.get(k, k)
        if k == "r":
            v = rot(v)
        if k == "s" and isinstance(v, (float, int)):
            v = (float(v),) * 3
        setattr(obj, attr, v)
        obj.keyframe_insert(data_path=attr, frame=int(f) + 1)
    return obj


def set_linear_fcurves(obj):
    if not obj.animation_data or not obj.animation_data.action:
        return
    try:
        for layer in obj.animation_data.action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for fc in bag.fcurves:
                        for kp in fc.keyframe_points:
                            kp.interpolation = "BEZIER"
    except Exception:
        pass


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
    m, n, L, out = surface(f"Flat_{h}_{strength}")
    e = n("Emission")
    e.inputs[0].default_value = color(h)
    e.inputs[1].default_value = strength
    L(e.outputs[0], out.inputs[0])
    return m


def mat(c):
    return flat(c) if isinstance(c, str) else c


@lru_cache(None)
def cel(lit, shadow, threshold=0.22, rim="9CC4FF", width=0.12):
    """2-tone hard-band EEVEE cel shader with cool night rim light."""
    m, n, L, out = surface(f"Cel_{lit}_{shadow}_{threshold}_{rim}")
    diff = n("BsdfDiffuse")
    diff.inputs[0].default_value = (1.0, 1.0, 1.0, 1.0)
    rgb = n("ShaderToRGB")
    L(diff.outputs[0], rgb.inputs[0])
    bw = n("RGBToBW")
    L(rgb.outputs[0], bw.inputs[0])
    ramp = n("ValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = color(shadow)
    ramp.color_ramp.elements[1].position = threshold
    ramp.color_ramp.elements[1].color = color(lit)
    L(bw.outputs[0], ramp.inputs[0])
    base = ramp.outputs[0]

    if rim:
        fac = n("LayerWeight")
        cmp_n = n("Math", operation="GREATER_THAN")
        L(fac.outputs["Facing"], cmp_n.inputs[0])
        cmp_n.inputs[1].default_value = 1.0 - width
        side = n("VectorMath", operation="DOT_PRODUCT")
        L(n("NewGeometry").outputs["Normal"], side.inputs[0])
        side.inputs[1].default_value = (-0.45, -0.35, 0.82)
        mask = n("Math", operation="GREATER_THAN")
        mask.inputs[1].default_value = 0.25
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


def image_mat(name, img_path, emit_strength=0.95):
    m, n, L, out = surface(name)
    tex = n("TexImage")
    img = D.images.load(str(img_path), check_existing=True)
    img.pack()
    tex.image = img
    e = n("Emission")
    e.inputs[1].default_value = emit_strength
    L(tex.outputs["Color"], e.inputs[0])
    L(e.outputs[0], out.inputs[0])
    return m


def hull(o, w):
    if w <= 0:
        return
    m = flat(INK)
    m.use_backface_culling = True
    m.use_backface_culling_shadow = True
    o.data.materials.append(m)
    mod = o.modifiers.new("InkHull", "SOLIDIFY")
    mod.thickness = w
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.material_offset = 1
    mod.use_quality_normals = True


def _bm_obj(name, parent, bm, material, line=0.0, smooth=True, pt=B, a=B, s=(1, 1, 1)):
    m = D.meshes.new(name)
    bm.to_mesh(m)
    bm.free()
    if smooth and len(m.polygons):
        m.polygons.foreach_set("use_smooth", [True] * len(m.polygons))
    m.update()
    o = ob(name, parent, pt=pt, data=m, a=a, s=s)
    m.materials.append(mat(material))
    if line > 0:
        hull(o, line)
    return o


def box(parent, pt, size, material, line=0.0, name="Box", a=B, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES")
    return _bm_obj(name, parent, bm, material, line=line, smooth=(bevel > 0), pt=pt, a=a)


def sphere(parent, pt, radius, material, line=0.0, name="Sphere", a=B, s=(1, 1, 1), segs=20, rings=14):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    return _bm_obj(name, parent, bm, material, line=line, smooth=True, pt=pt, a=a, s=s)


def cyl(parent, pt, r1, r2, depth, material, line=0.0, name="Cyl", a=B, segs=18):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=depth
    )
    return _bm_obj(name, parent, bm, material, line=line, smooth=True, pt=pt, a=a)


def sign_plane(parent, pt, width, height, img_path, name="Sign", a=B, emit=0.92):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    hw, hh = width / 2.0, height / 2.0
    v0 = bm.verts.new((-hw, 0, -hh))
    v1 = bm.verts.new((hw, 0, -hh))
    v2 = bm.verts.new((hw, 0, hh))
    v3 = bm.verts.new((-hw, 0, hh))
    f = bm.faces.new((v0, v1, v2, v3))
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(f.loops, uvs):
        loop[uv_layer].uv = uv
    m = D.meshes.new(name)
    bm.to_mesh(m)
    bm.free()
    m.update()
    o = ob(name, parent, pt=pt, data=m, a=a)
    o.data.materials.append(image_mat(name + "_Mat", img_path, emit_strength=emit))
    return o


def sun(name, direction, energy, hex_col):
    d = D.lights.new(name, "SUN")
    d.energy = energy
    d.color = color(hex_col)[:3]
    d.angle = radians(3.0)
    o = ob(name, data=d)
    o.rotation_euler = V(direction).to_track_quat("-Z", "Y").to_euler()
    return o


def lamp(name, parent, pt, energy, hex_col, radius=0.35):
    d = D.lights.new(name, "POINT")
    d.energy = energy
    d.color = color(hex_col)[:3]
    d.shadow_soft_size = radius
    return ob(name, parent, pt=pt, data=d)


def camera(scene, name, parent, start_frame, points, stop=0.0):
    d = D.cameras.new(name)
    d.sensor_fit = "VERTICAL"
    d.sensor_height = 24.0
    d.clip_start = 0.05
    d.clip_end = 250.0
    d.dof.use_dof = bool(stop)
    if stop:
        d.dof.aperture_fstop = stop
    o = ob(name, parent, data=d)
    last_e = None
    for f, pt, to, h_span, bank in points:
        ray = V(to) - V(pt)
        dist = max(0.1, ray.length)
        e = (ray.to_track_quat("-Z", "Y") @ Euler((0, 0, radians(bank))).to_quaternion()).to_euler()
        if last_e is not None:
            e.make_compatible(last_e)
        last_e = e
        key(o, f, p=pt, rotation_euler=e)
        key(d, f, lens=24.0 * dist / h_span)
        if stop:
            key(d.dof, f, focus_distance=dist)
    m = scene.timeline_markers.new(name, frame=int(start_frame) + 1)
    m.camera = o
    if start_frame == 0:
        scene.camera = o
    return o


def make_sign_textures(out_dir, font_path):
    """Render razor-sharp 2D graphic sign textures for UV mapping onto 3D props."""
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    f_big = ImageFont.truetype(str(font_path), 140)
    f_med = ImageFont.truetype(str(font_path), 115)
    f_sm = ImageFont.truetype(str(font_path), 76)

    # 1) COLD ICE truck side graphic
    im = Image.new("RGB", (1024, 512), (235, 240, 246))
    dr = ImageDraw.Draw(im)
    dr.rectangle([18, 18, 1006, 494], fill=(196, 36, 34), outline=(18, 14, 24), width=14)
    dr.rectangle([38, 38, 986, 474], outline=(245, 248, 252), width=8)
    dr.text((78, 68), "COLD", font=f_big, fill=(250, 252, 255))
    dr.text((78, 232), "ICE", font=f_big, fill=(250, 252, 255))
    # Crisp graphic snowflake on right
    cx, cy, R = 740, 256, 130
    for k in range(6):
        ang = k * pi / 3.0
        x2, y2 = cx + R * cos(ang), cy + R * sin(ang)
        dr.line([(cx, cy), (x2, y2)], fill=(230, 246, 255), width=16)
        bx, by = cx + R * 0.62 * cos(ang), cy + R * 0.62 * sin(ang)
        for sgn in (-1, 1):
            a2 = ang + sgn * 0.7
            dr.line([(bx, by), (bx + 42 * cos(a2), by + 42 * sin(a2))], fill=(230, 246, 255), width=12)
    p_cold = out_dir / "sign_cold_ice.png"
    im.save(p_cold)

    # 2) Yellow/black DUMP sign
    im2 = Image.new("RGB", (640, 240), (248, 204, 32))
    dr2 = ImageDraw.Draw(im2)
    # Hazard stripes along edges
    for x in range(-240, 880, 48):
        dr2.polygon([(x, 0), (x + 22, 0), (x - 36, 44), (x - 58, 44)], fill=(20, 18, 24))
        dr2.polygon([(x, 196), (x + 22, 196), (x - 36, 240), (x - 58, 240)], fill=(20, 18, 24))
    dr2.rectangle([8, 8, 632, 232], outline=(18, 14, 24), width=14)
    bb = dr2.textbbox((0, 0), "DUMP", font=f_med)
    dr2.text(((640 - (bb[2] - bb[0])) // 2, 48), "DUMP", font=f_med, fill=(18, 14, 24))
    p_dump = out_dir / "sign_dump.png"
    im2.save(p_dump)

    # 3) RAPTOR PIT park gate sign
    im3 = Image.new("RGB", (800, 180), (24, 32, 54))
    dr3 = ImageDraw.Draw(im3)
    dr3.rectangle([8, 8, 792, 172], outline=(244, 198, 40), width=12)
    bb = dr3.textbbox((0, 0), "RAPTOR PIT", font=f_sm)
    dr3.text(((800 - (bb[2] - bb[0])) // 2, 40), "RAPTOR PIT", font=f_sm, fill=(248, 212, 64))
    p_pit = out_dir / "sign_raptor_pit.png"
    im3.save(p_pit)

    return {"cold_ice": p_cold, "dump": p_dump, "raptor_pit": p_pit}


def setup(width=1280, height=720, fps=30, length=300):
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
    S.render.resolution_x = width
    S.render.resolution_y = height
    S.render.resolution_percentage = 100
    S.render.image_settings.file_format = "PNG"
    S.render.image_settings.color_mode = "RGB"
    S.render.image_settings.compression = 12
    S.render.use_compositing = True
    S.render.use_sequencer = False
    S.render.use_persistent_data = True
    S.view_settings.view_transform = "Standard"

    # Moody deep indigo stormy night world
    S.world = D.worlds.new("StormyNight")
    S.world.use_nodes = True
    wn = S.world.node_tree.nodes
    wl = S.world.node_tree.links
    wn.clear()
    bg = wn.new("ShaderNodeBackground")
    bg.inputs[0].default_value = color("1A2454")
    bg.inputs[1].default_value = 0.85
    wout = wn.new("ShaderNodeOutputWorld")
    wl.new(bg.outputs[0], wout.inputs[0])

    S.eevee.taa_render_samples = 8
    S.eevee.use_shadows = True
    bpy.context.preferences.filepaths.save_version = 0

    # Key moonlight + cool fill
    sun("MoonKey", (-0.55, -0.45, -0.70), 2.35, "D6E6FF")
    sun("NightFill", (0.60, 0.35, -0.45), 0.55, "6D88D6")

    # Subtle bloom on glowing warm streetlamps
    t = D.node_groups.new("OLB_Bloom", "CompositorNodeTree")
    S.compositing_node_group = t
    t.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    src = t.nodes.new("CompositorNodeRLayers")
    src.location = (-300, 0)
    bloom = t.nodes.new("CompositorNodeGlare")
    bloom.inputs["Type"].default_value = "Fog Glow"
    bloom.inputs["Threshold"].default_value = 0.82
    bloom.inputs["Strength"].default_value = 0.35
    bloom.inputs["Size"].default_value = 0.42
    out = t.nodes.new("NodeGroupOutput")
    out.location = (300, 0)
    t.links.new(src.outputs[0], bloom.inputs[0])
    t.links.new(bloom.outputs[0], out.inputs[0])
    return S
