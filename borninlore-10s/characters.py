"""Bespoke Telltale graphic-novel 3D cast & hero props for Born in Lore engine."""
from math import *
import random
import numpy as np
from PIL import Image, ImageDraw
import bpy
import engine as E
from engine import (
    D, B, INK, ob, key, cel, flat, hull, mesh, grid, loft, oval, box,
    stroke, smoothpts, surface, color, plaid_flannel_mat,
)


def _portrait_material(name, img_pil, shadow_tint=(0.60, 0.54, 0.58, 1.0), lit_tint=(1.08, 1.03, 0.98, 1.0), threshold=0.22):
    path = E.OUT / f"{name}.png"
    img_pil.save(path)
    m, n, L, out = surface(name)
    tex = n("TexImage")
    tex.image = D.images.load(str(path))
    tex.image.pack()
    tex.extension = "EXTEND"

    diff = n("BsdfDiffuse")
    diff.inputs[0].default_value = (1, 1, 1, 1)
    rgb = n("ShaderToRGB")
    L(diff.outputs[0], rgb.inputs[0])
    bw = n("RGBToBW")
    L(rgb.outputs[0], bw.inputs[0])
    ramp = n("ValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = shadow_tint
    ramp.color_ramp.elements[1].position = threshold
    ramp.color_ramp.elements[1].color = lit_tint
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


def _draw_telltale_face(skin_hex, cheek_hex, beard=True, age_lines=True, gaze_dx=0, brow_tilt=0, seed=101):
    W = 1024
    im = Image.new("RGB", (W, W), "#" + skin_hex)
    d = ImageDraw.Draw(im)
    rr = random.Random(seed)
    INK_C = "#140D12"
    DARK_HAIR = "#251C19"
    GREY_STREAK = "#736D67"

    def brush(pts, w=5, c=INK_C):
        sp = smoothpts(pts, 6)
        for i in range(len(sp) - 1):
            taper = 0.35 + 0.7 * sin((i + 0.5) * pi / len(sp)) ** 0.5
            d.line(
                [(float(sp[i][0]), float(sp[i][1])), (float(sp[i + 1][0]), float(sp[i + 1][1]))],
                fill=c,
                width=max(2, int(w * taper)),
            )

    def poly(pts, c):
        sp = smoothpts(pts, 5)
        d.polygon([(float(p[0]), float(p[1])) for p in sp], fill=c)

    for s in (-1, 1):
        cx = 512
        def fx(x): return cx + s * x

        poly([(fx(225), 340), (fx(340), 480), (fx(315), 680), (fx(200), 820), (fx(145), 640), (fx(185), 450)], "#" + cheek_hex)
        poly([(fx(52), 420), (fx(115), 395), (fx(190), 400), (fx(226), 432), (fx(190), 462), (fx(105), 462), (fx(55), 445)], "#" + cheek_hex)

        ey = 442
        eye_top = [(fx(64), ey + 4), (fx(108), ey - 18), (fx(166), ey - 16), (fx(208), ey + 2)]
        eye_bot = [(fx(208), ey + 2), (fx(166), ey + 18), (fx(110), ey + 18), (fx(64), ey + 4)]
        poly(eye_top + eye_bot[1:], "#EAE1D6")

        ix = fx(134) + gaze_dx
        d.ellipse([ix - 21, ey - 16, ix + 21, ey + 20], fill="#4A564A", outline=INK_C, width=3)
        d.ellipse([ix - 10, ey - 7, ix + 10, ey + 11], fill="#120E12")
        d.ellipse([ix - 9, ey - 9, ix - 2, ey - 2], fill="#F6F2EB")

        brush(eye_top, 9)
        brush(eye_bot, 4)
        if age_lines:
            brush([(fx(75), ey + 32), (fx(136), ey + 40), (fx(195), ey + 28)], 4, "#5A3832")
            for k in range(3):
                brush([(fx(216 + k * 6), ey + 4 + k * 7), (fx(246 + k * 5), ey + 10 + k * 9)], 3, "#5A3832")

        by = 388 + brow_tilt
        brow = [(fx(48), by + 10), (fx(110), by - 12), (fx(176), by - 9), (fx(224), by + 8)]
        brush(brow, 20 if beard else 14, DARK_HAIR)
        brush([(fx(48), by + 12), (fx(112), by - 10), (fx(222), by + 10)], 5, INK_C)

        for _ in range(14):
            hx = fx(rr.uniform(175, 290))
            hy = rr.uniform(490, 640)
            d.line([(hx, hy), (hx - s * 14, hy + 18)], fill="#4A2F2A", width=2)

    if age_lines:
        for fy in (290, 320, 346):
            brush([(370, fy + 4), (442, fy - 4), (512, fy - 2), (582, fy - 5), (654, fy + 5)], 4, "#5E3C35")
        brush([(492, 358), (496, 404)], 5, "#4E302B")
        brush([(532, 358), (528, 404)], 5, "#4E302B")

    poly([(494, 428), (484, 540), (468, 582), (512, 600), (556, 582), (540, 540), (528, 428)], "#" + cheek_hex)
    brush([(484, 440), (478, 535), (466, 578), (490, 594), (512, 588), (534, 594), (554, 578)], 6)
    d.ellipse([486, 576, 502, 590], fill=INK_C)
    d.ellipse([522, 576, 538, 590], fill=INK_C)

    if beard:
        beard_poly = [
            (278, 575), (298, 745), (362, 870), (448, 922), (512, 935),
            (576, 922), (662, 870), (726, 745), (746, 575),
            (690, 632), (618, 654), (555, 638), (512, 632), (470, 638), (406, 654), (334, 632),
        ]
        poly(beard_poly, DARK_HAIR)
        for _ in range(300):
            bx = rr.uniform(300, 725)
            by = rr.uniform(630, 915)
            if (bx - 512) ** 2 / 220 ** 2 + (by - 735) ** 2 / 205 ** 2 < 1.0:
                c = GREY_STREAK if rr.random() < 0.20 else ("#120C0E" if rr.random() < 0.55 else "#3E2F28")
                d.line([(bx, by), (bx + rr.uniform(-5, 5), by + rr.uniform(14, 28))], fill=c, width=rr.randint(2, 4))
        brush([(418, 672), (470, 652), (512, 656), (554, 652), (606, 672)], 16, "#1E1614")
        brush([(442, 696), (484, 690), (512, 692), (540, 690), (582, 696)], 7, INK_C)
    else:
        brush([(450, 680), (486, 674), (512, 676), (538, 674), (574, 680)], 6, INK_C)
        brush([(474, 704), (512, 710), (550, 704)], 4, "#6A433C")
        brush([(486, 754), (512, 760), (538, 754)], 4, "#6A433C")

    return im


def _make_head(parent, name, rx, ry, rz, portrait_mat, hair_mat, beard=True, hood_mat=None):
    rings = []
    n_u = 32
    n_v = 16
    for j in range(n_v + 1):
        t = -pi * 0.495 + pi * 0.99 * j / n_v
        z = rz * sin(t)
        rad = cos(t)
        jaw_taper = 0.85 if z < -0.18 * rz else 1.0
        rings.append([(rx * rad * jaw_taper * cos(a), ry * rad * sin(a), z) for a in np.arange(n_u) * tau / n_u])

    head_mesh = grid(parent, name + "_Mesh", rings, portrait_mat, line=0.004)
    uv = head_mesh.data.uv_layers.new(name="FaceUV")
    verts = head_mesh.data.vertices
    for i, loop in enumerate(head_mesh.data.loops):
        co = verts[loop.vertex_index].co
        if co.y <= 0.15 * ry:
            u = 0.5 + co.x / (2.05 * rx)
            v = 0.52 + co.z / (1.95 * rz)
        else:
            u = 0.04
            v = 0.5
        uv.data[i].uv = (max(0.01, min(0.99, u)), max(0.01, min(0.99, v)))

    oval(parent, (0, -ry * 0.94, -0.02 * rz), (0.014, 0.020, 0.028), cel("B88267", "7A4F3E", rim="FFB87A"), line=0.002, name=name + "_Nose")
    for s in (-1, 1):
        oval(parent, (s * rx * 0.95, 0.01, -0.01), (0.014, 0.024, 0.036), cel("B07A60", "704637", rim="FFB87A"), line=0.002, name=f"{name}_Ear_{s}")

    if hood_mat is None:
        oval(parent, (0, 0.022, rz * 0.34), (rx * 1.05, ry * 1.06, rz * 0.74), hair_mat, line=0.0038, name=name + "_HairCap")
        lock_specs = [
            [(-0.075, -0.02, rz * 0.88), (-0.095, -0.085, rz * 0.65), (-0.075, -0.115, rz * 0.42)],
            [(-0.015, -0.01, rz * 0.92), (-0.025, -0.095, rz * 0.68), (0.005, -0.120, rz * 0.46)],
            [(0.055, -0.02, rz * 0.88), (0.075, -0.085, rz * 0.65), (0.058, -0.112, rz * 0.43)],
            [(-0.092, 0.015, rz * 0.78), (-0.112, -0.01, rz * 0.38), (-0.102, -0.02, rz * 0.04)],
            [(0.092, 0.015, rz * 0.78), (0.112, -0.01, rz * 0.38), (0.102, -0.02, rz * 0.04)],
            [(0.00, 0.05, rz * 0.84), (0.00, 0.115, rz * 0.30), (0.00, 0.105, -rz * 0.25)],
        ]
        for idx, pts in enumerate(lock_specs):
            stroke(parent, pts, [0.024, 0.020, 0.010], hair_mat, steps=3, n=7, line=0.0024, name=f"{name}_Lock{idx}")
    else:
        oval(parent, (0, 0.035, rz * 0.14), (rx * 1.24, ry * 1.28, rz * 1.15), hood_mat, line=0.005, name=name + "_HoodOuter")
        loft(parent, name + "_Cowl", [(-0.14, 0.14, 0.13, 0.01), (-0.05, 0.13, 0.12, 0.01)], hood_mat, line=0.004)
        stroke(parent, [(-0.04, -0.04, rz * 0.82), (-0.01, -0.10, rz * 0.62), (0.03, -0.11, rz * 0.48)], [0.020, 0.016, 0.009], hair_mat, line=0.002, name=name + "_HoodBang")

    return head_mesh


def build_caleb(parent, pt=B, a=B, name="Caleb", rim_col="FFAE62", rim_dir=(-0.5, 0.5, 0.5), backpack=True):
    root = ob(name, parent, pt=pt, a=a)
    pelvis = ob(name + "_Pelvis", root, pt=(0, 0, 0.96))
    torso = ob(name + "_Torso", pelvis, pt=(0, 0, 0.06))
    neck = ob(name + "_Neck", torso, pt=(0, 0, 0.50))
    head = ob(name + "_Head", neck, pt=(0, 0, 0.14))

    flannel = plaid_flannel_mat(name + "_Plaid")
    undershirt = cel("323438", "1B1D20", rim=rim_col, rim_dir=rim_dir)
    jeans = cel("384350", "1F262F", rim=rim_col, rim_dir=rim_dir)
    boots = cel("3B2D25", "1E1612", rim=rim_col, rim_dir=rim_dir)
    strap_mat = cel("5E4532", "312319", rim=rim_col, rim_dir=rim_dir)
    skin = cel("C28B6D", "7E513F", rim=rim_col, rim_dir=rim_dir)
    hair = cel("2E231D", "15100E", rim=rim_col, rim_dir=rim_dir)

    loft(pelvis, name + "_Hips", [(-0.08, 0.165, 0.11, 0), (0.04, 0.175, 0.12, 0), (0.10, 0.165, 0.11, 0)], jeans, line=0.0045)
    loft(torso, name + "_Chest", [
        (0.00, 0.160, 0.108, 0),
        (0.18, 0.185, 0.120, 0),
        (0.38, 0.215, 0.128, 0),
        (0.46, 0.175, 0.112, 0),
        (0.51, 0.095, 0.080, 0),
    ], flannel, line=0.005)
    box(torso, (0, -0.102, 0.43), (0.095, 0.035, 0.12), undershirt, line=0.0025, name=name + "_Tee")
    for s in (-1, 1):
        box(torso, (s * 0.075, -0.068, 0.475), (0.055, 0.075, 0.055), flannel, a=(0, s * 18, s * 15), line=0.0028, name=f"{name}_Collar{s}")

    if backpack:
        box(torso, (0, 0.19, 0.26), (0.31, 0.15, 0.39), strap_mat, bevel=0.03, line=0.0045, name=name + "_Pack")
        for s in (-1, 1):
            stroke(
                torso,
                [(s * 0.115, 0.13, 0.44), (s * 0.125, -0.02, 0.485), (s * 0.130, -0.132, 0.33), (s * 0.125, -0.122, 0.06)],
                0.026, strap_mat, steps=3, n=8, line=0.0028, aspect=0.35, name=f"{name}_Strap{s}",
            )

    loft(neck, name + "_NeckMesh", [(0.0, 0.060, 0.060, 0), (0.11, 0.056, 0.056, 0)], skin, line=0.0038)
    p_img = _draw_telltale_face("C89274", "9D6850", beard=True, age_lines=True, seed=201)
    p_mat = _portrait_material(name + "_Portrait", p_img)
    _make_head(head, name + "_Head", 0.114, 0.126, 0.146, p_mat, hair, beard=True)

    joints = {"root": root, "pelvis": pelvis, "torso": torso, "neck": neck, "head": head}
    for s, tag in ((-1, "L"), (1, "R")):
        sh = ob(f"{name}_Sh{tag}", torso, pt=(s * 0.215, 0.0, 0.41))
        oval(sh, (0, 0, 0), (0.072, 0.072, 0.072), flannel, line=0.004, name=f"{name}_Deltoid{tag}")
        ua = ob(f"{name}_UA{tag}", sh, pt=(0, 0, 0))
        fa = ob(f"{name}_FA{tag}", ua, pt=(0, 0, -0.29))
        hd = ob(f"{name}_Hand{tag}", fa, pt=(0, 0, -0.26))
        loft(ua, f"{name}_UAMesh{tag}", [(0.0, 0.064, 0.064, 0), (-0.15, 0.056, 0.056, 0), (-0.29, 0.050, 0.050, 0)], flannel, line=0.004)
        oval(fa, (0, 0, 0), (0.050, 0.050, 0.050), flannel, line=0.003, name=f"{name}_Elbow{tag}")
        loft(fa, f"{name}_FAMesh{tag}", [(0.0, 0.050, 0.050, 0), (-0.13, 0.044, 0.044, 0), (-0.25, 0.036, 0.036, 0)], flannel, line=0.004)
        oval(hd, (0, 0, -0.04), (0.040, 0.026, 0.052), skin, line=0.0028, name=f"{name}_HandMesh{tag}")
        joints[f"sh{tag}"] = sh
        joints[f"ua{tag}"] = ua
        joints[f"fa{tag}"] = fa
        joints[f"hand{tag}"] = hd

    for s, tag in ((-1, "L"), (1, "R")):
        th = ob(f"{name}_Th{tag}", pelvis, pt=(s * 0.102, 0, -0.04))
        cf = ob(f"{name}_Cf{tag}", th, pt=(0, 0, -0.43))
        ft = ob(f"{name}_Ft{tag}", cf, pt=(0, 0, -0.43))
        loft(th, f"{name}_ThMesh{tag}", [(0.0, 0.086, 0.090, 0), (-0.22, 0.072, 0.076, 0), (-0.43, 0.060, 0.062, 0)], jeans, line=0.004)
        loft(cf, f"{name}_CfMesh{tag}", [(0.0, 0.060, 0.062, 0), (-0.22, 0.052, 0.054, 0), (-0.42, 0.044, 0.046, 0)], jeans, line=0.004)
        box(ft, (0, -0.04, -0.04), (0.096, 0.22, 0.088), boots, bevel=0.015, line=0.0038, name=f"{name}_Boot{tag}")
        joints[f"th{tag}"] = th
        joints[f"cf{tag}"] = cf
        joints[f"ft{tag}"] = ft

    return joints


def build_boy(parent, pt=B, a=B, name="Eli", hooded=True, scale_factor=0.84, jacket_lit="4A4535", jacket_shad="24221B", rim_col="A6C8E8", rim_dir=(0.4, 0.4, 0.6)):
    root = ob(name, parent, pt=pt, a=a)
    root.scale = (scale_factor, scale_factor, scale_factor)
    pelvis = ob(name + "_Pelvis", root, pt=(0, 0, 0.94))
    torso = ob(name + "_Torso", pelvis, pt=(0, 0, 0.05))
    neck = ob(name + "_Neck", torso, pt=(0, 0, 0.46))
    head = ob(name + "_Head", neck, pt=(0, 0, 0.13))

    jacket = cel(jacket_lit, jacket_shad, rim=rim_col, rim_dir=rim_dir)
    pants = cel("2E333A", "171A1E", rim=rim_col, rim_dir=rim_dir)
    boots = cel("2D2520", "16120F", rim=rim_col, rim_dir=rim_dir)
    skin = cel("CFA187", "8E6552", rim=rim_col, rim_dir=rim_dir)
    hair = cel("2B1F1A", "140E0C", rim=rim_col, rim_dir=rim_dir)

    loft(pelvis, name + "_Hips", [(-0.07, 0.145, 0.10, 0), (0.04, 0.155, 0.11, 0), (0.09, 0.145, 0.10, 0)], pants, line=0.004)
    loft(torso, name + "_Jacket", [
        (0.00, 0.150, 0.105, 0),
        (0.20, 0.172, 0.115, 0),
        (0.38, 0.190, 0.120, 0),
        (0.45, 0.150, 0.105, 0),
        (0.48, 0.088, 0.075, 0),
    ], jacket, line=0.0045)
    loft(neck, name + "_NeckMesh", [(0.0, 0.050, 0.050, 0), (0.10, 0.048, 0.048, 0)], skin, line=0.0032)

    p_img = _draw_telltale_face("D3A58A", "A67A65", beard=False, age_lines=False, brow_tilt=6, seed=307)
    p_mat = _portrait_material(name + "_Portrait", p_img, shadow_tint=(0.58, 0.58, 0.65, 1.0), lit_tint=(1.08, 1.04, 1.00, 1.0))
    _make_head(head, name + "_Head", 0.106, 0.118, 0.136, p_mat, hair, beard=False, hood_mat=jacket if hooded else None)

    joints = {"root": root, "pelvis": pelvis, "torso": torso, "neck": neck, "head": head}
    for s, tag in ((-1, "L"), (1, "R")):
        sh = ob(f"{name}_Sh{tag}", torso, pt=(s * 0.188, 0.0, 0.39))
        oval(sh, (0, 0, 0), (0.062, 0.062, 0.062), jacket, line=0.0038, name=f"{name}_Deltoid{tag}")
        ua = ob(f"{name}_UA{tag}", sh, pt=(0, 0, 0))
        fa = ob(f"{name}_FA{tag}", ua, pt=(0, 0, -0.27))
        hd = ob(f"{name}_Hand{tag}", fa, pt=(0, 0, -0.24))
        loft(ua, f"{name}_UAMesh{tag}", [(0.0, 0.058, 0.058, 0), (-0.14, 0.050, 0.050, 0), (-0.27, 0.045, 0.045, 0)], jacket, line=0.0038)
        oval(fa, (0, 0, 0), (0.045, 0.045, 0.045), jacket, line=0.003, name=f"{name}_Elbow{tag}")
        loft(fa, f"{name}_FAMesh{tag}", [(0.0, 0.045, 0.045, 0), (-0.12, 0.040, 0.040, 0), (-0.24, 0.034, 0.034, 0)], jacket, line=0.0038)
        oval(hd, (0, 0, -0.035), (0.035, 0.024, 0.046), skin, line=0.0026, name=f"{name}_HandMesh{tag}")
        joints[f"sh{tag}"] = sh
        joints[f"ua{tag}"] = ua
        joints[f"fa{tag}"] = fa
        joints[f"hand{tag}"] = hd

    for s, tag in ((-1, "L"), (1, "R")):
        th = ob(f"{name}_Th{tag}", pelvis, pt=(s * 0.088, 0, -0.04))
        cf = ob(f"{name}_Cf{tag}", th, pt=(0, 0, -0.41))
        ft = ob(f"{name}_Ft{tag}", cf, pt=(0, 0, -0.41))
        loft(th, f"{name}_ThMesh{tag}", [(0.0, 0.076, 0.078, 0), (-0.20, 0.064, 0.066, 0), (-0.41, 0.054, 0.056, 0)], pants, line=0.0038)
        loft(cf, f"{name}_CfMesh{tag}", [(0.0, 0.054, 0.056, 0), (-0.20, 0.046, 0.048, 0), (-0.40, 0.040, 0.042, 0)], pants, line=0.0038)
        box(ft, (0, -0.035, -0.035), (0.086, 0.19, 0.078), boots, bevel=0.012, line=0.0035, name=f"{name}_Boot{tag}")
        joints[f"th{tag}"] = th
        joints[f"cf{tag}"] = cf
        joints[f"ft{tag}"] = ft

    return joints


def build_rifle(parent, pt=B, a=B, name="Rifle", with_scope=True, rim_col="A6C8E8"):
    root = ob(name, parent, pt=pt, a=a)
    wood = cel("6D462B", "362114", rim=rim_col)
    metal = cel("3B4046", "1A1D21", rim=rim_col)
    box(root, (-0.24, 0, -0.022), (0.34, 0.040, 0.090), wood, a=(0, 7, 0), bevel=0.008, line=0.003, name=name + "_Butt")
    box(root, (0.09, 0, 0.0), (0.44, 0.038, 0.052), wood, bevel=0.006, line=0.003, name=name + "_Forend")
    box(root, (0.03, 0, 0.034), (0.20, 0.034, 0.040), metal, bevel=0.004, line=0.0025, name=name + "_Receiver")
    stroke(root, [(0.11, 0, 0.040), (0.74, 0, 0.040)], 0.012, metal, steps=2, n=10, line=0.0025, name=name + "_Barrel")
    box(root, (-0.05, 0, -0.034), (0.07, 0.018, 0.034), metal, line=0.002, name=name + "_Guard")
    if with_scope:
        stroke(root, [(-0.07, 0, 0.085), (0.23, 0, 0.085)], [0.019, 0.021], metal, steps=2, n=12, line=0.0025, name=name + "_Scope")
        box(root, (-0.01, 0, 0.062), (0.02, 0.022, 0.034), metal, line=0.002, name=name + "_Mount1")
        box(root, (0.15, 0, 0.062), (0.02, 0.022, 0.034), metal, line=0.002, name=name + "_Mount2")
    return root


def build_evacuation_map(parent, pt=B, a=B, name="EvacMap"):
    W, H = 1024, 720
    im = Image.new("RGB", (W, H), "#BFA782")
    d = ImageDraw.Draw(im)
    rr = random.Random(808)

    for gx in (256, 512, 768):
        d.line([(gx, 0), (gx, H)], fill="#8A7354", width=5)
        d.line([(gx + 4, 0), (gx + 4, H)], fill="#D5BF9B", width=3)
    d.line([(0, H // 2), (W, H // 2)], fill="#8A7354", width=5)
    for x in range(64, W, 128):
        d.line([(x, 0), (x, H)], fill="#9E8968", width=2)
    for y in range(64, H, 128):
        d.line([(0, y), (W, y)], fill="#9E8968", width=2)

    river = smoothpts([(40, 120), (240, 190), (460, 320), (680, 360), (960, 260)], 12)
    for i in range(len(river) - 1):
        d.line([(river[i][0], river[i][1]), (river[i + 1][0], river[i + 1][1])], fill="#4E5B5C", width=11)

    for route in [
        [(80, 620), (290, 460), (540, 290), (880, 120)],
        [(160, 90), (380, 270), (520, 480), (760, 610)],
        [(60, 390), (320, 370), (620, 440), (900, 520)],
    ]:
        sp = smoothpts(route, 10)
        for i in range(len(sp) - 1):
            d.line([(sp[i][0], sp[i][1]), (sp[i + 1][0], sp[i + 1][1])], fill="#2B2118", width=5)

    d.ellipse([660, 210, 770, 320], outline="#8E2B22", width=7)
    d.line([(695, 245), (735, 285)], fill="#8E2B22", width=6)
    d.line([(735, 245), (695, 285)], fill="#8E2B22", width=6)

    for r_rad, col in [(225, "#6E4A2C"), (185, "#362015"), (145, "#160E0B")]:
        d.ellipse([W - r_rad, H - r_rad, W + r_rad, H + r_rad], fill=col)
    for ang in np.linspace(pi, 1.5 * pi, 60):
        px = W + 152 * cos(ang) + rr.uniform(-6, 6)
        py = H + 152 * sin(ang) + rr.uniform(-6, 6)
        d.ellipse([px - 10, py - 10, px + 10, py + 10], fill="#FF6B1A")

    path = E.OUT / f"{name}.png"
    im.save(path)

    m, n, L, out = surface(name)
    tex = n("TexImage")
    tex.image = D.images.load(str(path))
    tex.image.pack()
    diff = n("BsdfDiffuse")
    diff.inputs[0].default_value = (1, 1, 1, 1)
    rgb = n("ShaderToRGB")
    L(diff.outputs[0], rgb.inputs[0])
    bw = n("RGBToBW")
    L(rgb.outputs[0], bw.inputs[0])
    ramp = n("ValToRGB")
    ramp.color_ramp.interpolation = "LINEAR"
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.35, 0.34, 0.40, 1.0)
    ramp.color_ramp.elements[1].position = 0.35
    ramp.color_ramp.elements[1].color = (1.30, 1.15, 0.95, 1.0)
    L(bw.outputs[0], ramp.inputs[0])
    mul = n("MixRGB")
    mul.blend_type = "MULTIPLY"
    mul.inputs[0].default_value = 1.0
    L(tex.outputs[0], mul.inputs[1])
    L(ramp.outputs[0], mul.inputs[2])
    e = n("Emission")
    L(mul.outputs[0], e.inputs[0])
    L(e.outputs[0], out.inputs[0])

    w, h = 0.56, 0.38
    xs = [-w / 2, -w / 6, w / 6, w / 2]
    ys = [0.015, -0.012, 0.012, -0.018]
    verts = []
    for y_idx, z in enumerate([-h / 2, h / 2]):
        for x, y in zip(xs, ys):
            verts.append((x, y, z))
    faces = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)]
    o = mesh(parent, name, verts, faces, m, line=0.003, pt=pt, a=a)
    uv = o.data.uv_layers.new()
    u_vals = [0.0, 0.333, 0.666, 1.0]
    for poly in o.data.polygons:
        for li in poly.loop_indices:
            vi = o.data.loops[li].vertex_index
            col_i = vi % 4
            row_i = vi // 4
            uv.data[li].uv = (u_vals[col_i], 0.0 if row_i == 0 else 1.0)
    return o


def build_closeup_hand(parent, pt=B, a=B, side=-1, name="Hand"):
    root = ob(name, parent, pt=pt, a=a)
    skin = cel("B98162", "633E2F", rim="FF9A44", rim_dir=(0.4, -0.5, 0.4))
    flannel = plaid_flannel_mat(name + "_Cuff")

    loft(root, name + "_Cuff", [(0, 0.050, 0.042, 0), (-0.20, 0.064, 0.052, 0)], flannel, line=0.0035, pt=(side * 0.14, 0.03, -0.06), a=(0, side * 62, 0))
    oval(root, (0, 0, 0), (0.062, 0.026, 0.058), skin, line=0.003, name=name + "_Palm")
    stroke(root, [(-side * 0.02, -0.01, 0.015), (-side * 0.065, -0.030, 0.042), (-side * 0.095, -0.034, 0.050)], [0.019, 0.015, 0.011], skin, line=0.0025, name=name + "_Thumb")
    for fi, fz in enumerate((0.036, 0.012, -0.012, -0.036)):
        stroke(
            root,
            [(-side * 0.040, 0.01, fz), (-side * 0.080, 0.025, fz + 0.004), (-side * 0.102, 0.028, fz)],
            [0.012, 0.010, 0.008], skin, line=0.0022, name=f"{name}_Finger{fi}",
        )
    return root
