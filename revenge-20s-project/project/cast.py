"""Bespoke cast factory for 'The Debt' — 4 distinct silhouettes, articulated rigs, hand-inked UV portraits."""
import sys
from pathlib import Path
import studio as st
from studio import *
from drawings import cue_drawings
from PIL import ImageDraw
from mathutils import Quaternion

# Expression parameters: (gaze_dx, iris_y, lid_open, brow_y, jaw_open, brow_pinch, bruised, scar, sweat)
MARCUS_LOOKS = {
    "alert":        (-32, 474, 1.05,   4,  4,  6, False, False, False),
    "shock":        ( 18, 472, 1.55, -18, 32, 16, False, False, False),
    "wince":        (  0, 488, 0.15,  14, 24, 42, True,  False, False),
    "bruised_shut": (  0, 490, 0.00,  12,  4, 34, True,  False, False),
    "bruised_open": ( 12, 476, 0.78,  22,  0, 38, True,  False, False),
    "grit":         (  8, 476, 0.85,  24,  2, 34, False, True,  True),
    "strain":       ( 16, 478, 0.68,  28, 22, 44, False, True,  True),
    "focus_sweat":  ( 24, 475, 0.80,  26,  0, 30, False, True,  True),
    "cold_hunt":    ( 14, 476, 0.72,  28,  0, 34, False, True,  False),
    "locked":       (  4, 476, 0.66,  32,  0, 40, False, True,  False),
}

def _draw_portrait(skin_hex, cheek_hex, look_params, seed=401, stubble=True, smirk=False, panic=False):
    dx, iy, ap, brow_off, jaw, pinch, bruised, scar, sweat = look_params
    im = Image.new("RGB", (1800, 1800), "#" + skin_hex)
    d = ImageDraw.Draw(im)
    rr = random.Random(seed)
    INK_H = "1A0F16"

    def pts(xy):
        return [tuple(map(int, q * 1.8)) for q in smoothpts(xy, 6)]

    def brush(xy, w=6, c=INK_H):
        vs = pts(xy)
        for i, (l, r) in enumerate(zip(vs, vs[1:])):
            taper = 0.25 + 0.78 * sin((i + 0.5) * pi / len(vs)) ** 0.45
            d.line([l, r], fill="#" + c, width=max(2, int(1.8 * w * taper * rr.uniform(0.86, 1.14))))

    def fill(xy, c):
        d.polygon(pts(xy), "#" + c)

    def spot(x, y, rx, ry, c):
        d.ellipse(((x - rx) * 1.8, (y - ry) * 1.8, (x + rx) * 1.8, (y + ry) * 1.8), "#" + c)

    # Cheek planes & shading
    for s in (-1, 1):
        def flip(xy): return [(500 + s * x, y) for x, y in xy]
        def line(xy, w=6, c=INK_H): brush(flip(xy), w, c)

        fill(flip([(295, 250), (365, 385), (345, 555), (295, 730), (235, 880), (435, 895), (470, 320)]), cheek_hex)
        spot(500 + s * 225, 590, 88, 44, cheek_hex)

        # Eye sockets
        fill(flip([(58, 452), (104, 412), (175, 400), (248, 412), (292, 438), (245, 464), (165, 468), (112, 468)]), cheek_hex)

        closed = ap <= 0.05
        top = [(66, 480), (104, 454), (162, 440), (222, 444), (278, 464), (296, 458)]
        bot = [(66, 480), (118, 508), (176, 512), (234, 498), (278, 464)]
        top = [(x, y - (ap - 1.0) * 58 * sin(pi * j / 4) if j <= 4 else y) for j, (x, y) in enumerate(top)]
        bot = [(x, y + (ap - 1.0) * 16 * sin(pi * j / 4)) for j, (x, y) in enumerate(bot)]

        if not closed:
            eye_poly = flip(top[:-1] + bot[-2:0:-1])
            mask = Image.new("L", im.size)
            ImageDraw.Draw(mask).polygon(pts(eye_poly), 255)
            iris = Image.new("RGB", im.size, "#ECE0D8")
            pen = ImageDraw.Draw(iris)
            ex = 500 + s * 165 + dx
            ey = iy
            for rad, col in [(42, "190E14"), (36, "3D2824"), (19, "140B10")]:
                pen.ellipse(((ex - rad) * 1.8, (ey - rad) * 1.8, (ex + rad) * 1.8, (ey + rad) * 1.8), "#" + col)
            pen.ellipse(((ex - 16) * 1.8, (ey - 16) * 1.8, (ex - 7) * 1.8, (ey - 7) * 1.8), "#FFF0DC")
            im.paste(iris, (0, 0), mask)
            line(top, 11)
            line(bot, 6)
            line([(74, 438), (144, 405 - 35 * (ap - 1.0)), (226, 406 - 32 * (ap - 1.0)), (274, 424)], 4)
        else:
            shut = [(66, 486), (122, 498), (186, 500), (242, 492), (284, 476)]
            line(shut, 10)
            line([(86, 508), (168, 518), (244, 506)], 4)

        # Thick expressive brows
        by = 382 + brow_off
        bp = pinch * 0.85
        brow = [(46, by + bp), (122, by - 14 + bp * 0.35), (206, by - 18), (282, by + 4)]
        if panic:
            brow = [(46, by - 26), (128, by - 36), (212, by - 16), (282, by + 16)]
        line(brow, 22)

        # Cheekbone hatching & subtle stubble
        line([(204, 622), (232, 668), (246, 725)], 4, cheek_hex)
        if stubble:
            for _ in range(52):
                sx = rr.uniform(22, 300)
                sy = rr.uniform(695, 935)
                if sx < 130 and sy < 795:
                    continue
                line([(sx, sy), (sx + 3, sy + 11)], 3, "382226")

    # Forehead tension lines
    if pinch > 25 or panic:
        for j in range(2):
            brush([(360, 290 + j * 24), (455, 296 + j * 24), (545, 294 + j * 24), (640, 290 + j * 24)], 4, cheek_hex)

    # Bruise & split lip (Act 1)
    if bruised:
        spot(685, 535, 95, 58, "6B2E4B")
        spot(668, 522, 58, 34, "4A1D38")
        brush([(548, 742), (562, 772), (554, 796)], 8, "7E1822")
        brush([(352, 412), (382, 434), (368, 456)], 6, "851E28")

    # Healed cheekbone scar (Act 2 & 3)
    if scar:
        brush([(635, 525), (678, 578), (706, 626)], 7, "9E4E4A")
        brush([(638, 528), (680, 580), (708, 628)], 3, "F2C2B0")

    # Sweat drops (Act 2)
    if sweat:
        for sx, sy in [(320, 330), (695, 360), (295, 540), (725, 580), (410, 295)]:
            spot(sx, sy, 8, 15, "FFF2E2")
            brush([(sx - 5, sy + 2), (sx, sy + 16), (sx + 5, sy + 2)], 2, "7D5A55")

    # Nose
    fill([(484, 442), (464, 548), (420, 608), (452, 636), (548, 638), (582, 608), (534, 558)], cheek_hex)
    brush([(474, 432), (462, 505), (428, 582), (422, 616), (456, 636), (502, 628), (534, 636)], 8)
    brush([(516, 628), (556, 622), (572, 634)], 9)
    brush([(478, 560), (466, 594)], 8, "FFC4A4")

    # Mouth
    my = 744
    if jaw > 10:
        mouth = [(384, my), (434, my - 16), (500, my - 18), (566, my - 16), (616, my),
                 (582, my + jaw + 22), (500, my + jaw + 34), (418, my + jaw + 22), (384, my)]
        fill(mouth, "3B1320")
        fill([(410, my + 2), (500, my - 8), (590, my + 2), (560, my + 16), (440, my + 16)], "F5E6D8")
        brush(mouth, 7)
    elif smirk:
        mouth = [(386, my + 6), (455, my + 2), (536, my - 8), (622, my - 26)]
        brush(mouth, 8)
    else:
        mouth = [(388, my + 2), (446, my - 4), (500, my - 2), (554, my - 4), (612, my + 2)]
        brush(mouth, 8)
    brush([(438, my + 48 + jaw * 0.4), (500, my + 56 + jaw * 0.4), (562, my + 48 + jaw * 0.4)], 6)
    return im


def marcus_portrait(look):
    return _draw_portrait("E3A184", "B86E58", MARCUS_LOOKS[look], seed=411, stubble=True)


def stranger_portrait(role, look="sneer"):
    if role == "leader":
        params = (18, 474, 1.48, -22, 34, 24, False, False, False) if look == "panic" else (-14, 476, 0.88, 12, 0, 14, False, False, False)
        return _draw_portrait("DDA086", "AF6B58", params, seed=501, stubble=False, smirk=(look != "panic"), panic=(look == "panic"))
    elif role == "bruiser":
        params = (-12, 478, 1.38, -14, 26, 26, False, False, False) if look == "panic" else (0, 478, 0.78, 28, 14, 34, False, False, False)
        return _draw_portrait("C47E62", "965341", params, seed=502, stubble=True, panic=(look == "panic"))
    else:
        params = (22, 474, 1.45, -18, 24, 20, False, False, False) if look == "panic" else (24, 476, 0.86, 16, 0, 18, False, False, False)
        return _draw_portrait("D69676", "A86652", params, seed=503, stubble=False, panic=(look == "panic"))


def _static_face_mat(name, img):
    path = st.OUT / f"{name}.png"
    img.save(path, compress_level=2)
    m, n, L, out = surface(name)
    tex = n("TexImage")
    tex.image = D.images.load(str(path))
    tex.image.pack()
    e = n("Emission")
    L(tex.outputs[0], e.inputs[0])
    L(e.outputs[0], out.inputs[0])
    return m


def _build_head(parent, role, skin_mat, hair_mat, face_mat, bandage=False):
    h = ob(f"{role}_head", parent, (0, -0.012, 0.625))
    rings = [
        (-0.125, 0.012, 0.016, -0.062),
        (-0.118, 0.036, 0.040, -0.048),
        (-0.102, 0.058, 0.062, -0.032),
        (-0.078, 0.080, 0.080, -0.015),
        (-0.038, 0.095, 0.096, -0.002),
        (-0.015, 0.100, 0.098,  0.000),
        ( 0.015, 0.099, 0.103,  0.007),
        ( 0.045, 0.101, 0.108,  0.008),
        ( 0.088, 0.098, 0.105,  0.010),
        ( 0.114, 0.084, 0.093,  0.014),
        ( 0.136, 0.048, 0.062,  0.015),
        ( 0.144, 0.010, 0.010,  0.020),
    ]
    rows = []
    jaw_sharp = 0.20 if role == "bruiser" else (0.12 if role == "marcus" else 0.08)
    for z in np.linspace(-0.125, 0.144, 72):
        rx, ry, cy = [np.interp(z, *[np.array(rings)[:, i] for i in (0, k)]) for k in (1, 2, 3)]
        row = []
        for t in np.arange(72) * tau / 72:
            x = rx * cos(t) * (1.0 + jaw_sharp * max(0.0, (-z - 0.045) / 0.075))
            bridge = 0.030 * exp(-((z + 0.026) / 0.019) ** 2) + 0.012 * exp(-((z - 0.002) / 0.036) ** 2)
            y = cy + ry * sin(t)
            if sin(t) < 0:
                y -= bridge * exp(-(x / 0.014) ** 2) + 0.008 * exp(-((z + 0.062) / 0.015) ** 2 - (x / 0.04) ** 2)
            row.append((x, y, z))
        rows.append(row)
    face = grid(h, f"{role}_face", rows, face_mat, 0.0024)
    uv = face.data.uv_layers.new()
    for li, l in enumerate(face.data.loops):
        x, y, z = face.data.vertices[l.vertex_index].co
        uv.data[li].uv = (0.5 + x / 0.24 if y < 0 else 0.015, (z + 0.129) / 0.257)

    # Ears
    for s in (-1, 1):
        oval(h, (s * 0.100, -0.002, -0.028), (0.020, 0.017, 0.034), skin_mat, 0.0018)
        stroke(h, [(s * 0.106, -0.018, -0.048), (s * 0.112, -0.018, -0.022), (s * 0.100, -0.019, -0.015)], 0.0011)

    # Role-specific hair / headwear silhouette
    if role == "marcus":
        oval(h, (0, 0.034, 0.048), (0.112, 0.102, 0.108), hair_mat, 0.0020, n=28, name="Crown")
        oval(h, (-0.012, 0.008, 0.105), (0.118, 0.116, 0.064), hair_mat, 0.0018, n=26, name="TopHair")
        # Swept messy bangs & directional locks (offset part)
        for j in range(7):
            x0 = -0.055 + j * 0.020
            arc = [
                (x0, -0.055, 0.148 - abs(j - 3) * 0.004),
                (x0 + 0.024, -0.106, 0.112),
                (x0 + 0.048, -0.112, 0.068 - (j % 2) * 0.012),
            ]
            stroke(h, arc, [0.016, 0.022, 0.004], hair_mat, 4, 8, 0.0010, 0.65, "Lock")
        for s in (-1, 1):
            stroke(h, [(s * 0.088, -0.012, 0.095), (s * 0.104, -0.022, 0.045), (s * 0.098, -0.022, -0.020)], [0.028, 0.018, 0.005], hair_mat, line=0.001)
        if bandage:
            # White athletic brow tape strip in Act 2
            box(h, (-0.044, -0.102, 0.046), (0.046, 0.014, 0.016), cel("EFE6DC", "C7B8AA", 0.2, None), a=(0, 0, -16), bevel=0.002, line=0.001, name="BrowTape")
    elif role == "leader":
        # High slicked-back pompadour silhouette
        oval(h, (0, 0.032, 0.054), (0.108, 0.104, 0.102), hair_mat, 0.0020, n=26)
        oval(h, (0, -0.014, 0.126), (0.098, 0.128, 0.068), hair_mat, 0.0022, a=(-14, 0, 0), n=26, name="Pompadour")
        for j in range(5):
            x0 = -0.048 + j * 0.024
            stroke(h, [(x0, -0.115, 0.118), (x0 * 0.9, -0.035, 0.172), (x0 * 0.7, 0.088, 0.132)], [0.010, 0.018, 0.008], hair_mat, 4, 8, 0.0008)
    elif role == "bruiser":
        # Flat-top buzzcut & wide heavy skull
        h.scale = (1.14, 1.04, 0.98)
        loft(h, "Buzzcut", [(0.055, 0.102, 0.104, 0.012), (0.115, 0.098, 0.102, 0.012), (0.138, 0.084, 0.090, 0.012)], hair_mat, 0.0020, n=24)
    else:
        # Lookout: low ribbed knit charcoal beanie
        h.scale = (0.94, 0.96, 0.96)
        beanie_m = cel("343742", "1B1D26", 0.22, "8EA2C4", 0.08)
        loft(h, "Beanie", [
            (0.036, 0.112, 0.118, 0.004),
            (0.068, 0.114, 0.120, 0.005),
            (0.115, 0.106, 0.112, 0.010),
            (0.165, 0.072, 0.080, 0.024),
            (0.188, 0.022, 0.024, 0.036),
        ], beanie_m, 0.0022, n=28)
        loft(h, "BeanieCuff", [(0.034, 0.116, 0.122, 0.003), (0.072, 0.116, 0.122, 0.004)], cel("252730", "14151C", 0.22, None), 0.0018, n=28)
    return h


def _build_hand(wrist, side, skin_mat, wrapped=False):
    """Articulated hand with verified handedness: +Z up, palm faces -Y, thumb points outward (away from torso)."""
    hand_mat = cel("EBE2D6", "C4B5A5", 0.22, None) if wrapped else skin_mat
    palm = box(wrist, (0, 0, -0.044), (0.078, 0.032, 0.082), hand_mat, bevel=0.008, line=0.0015, name=f"Palm_{side}")
    if wrapped:
        # Reddish knuckle stain strip on boxing tape
        box(wrist, (0, -0.014, -0.078), (0.072, 0.010, 0.020), cel("B84A44", "7E282A", 0.2, None), bevel=0.003, name=f"KnuckleStain_{side}")
    fingers = []
    # Index to little finger ordered from medial (toward thumb) to lateral, thumb pointing outward (+side)
    for idx, (fx, fl) in enumerate([(0.028, 0.068), (0.009, 0.074), (-0.010, 0.070), (-0.029, 0.056)]):
        f_root = ob(f"Finger_{side}_{idx}", wrist, (side * fx, 0, -0.082))
        oval(f_root, (0, 0, -fl * 0.5), (0.009, 0.009, fl * 0.52), skin_mat, 0.0010, n=10, name=f"FSeg_{side}_{idx}")
        fingers.append(f_root)
    # Thumb pointing outward (away from torso)
    thumb = ob(f"Thumb_{side}", wrist, (side * 0.042, -0.008, -0.032), a=(12, -side * 34, 0))
    oval(thumb, (0, 0, -0.026), (0.011, 0.010, 0.028), hand_mat, 0.0010, n=10, name=f"ThumbSeg_{side}")
    return palm, fingers, thumb


def fist_pose(wrist, curl=1.0, frame=None):
    """Curl fingers into a tight fist (curl=1.0) or relaxed open hand (curl=0.15)."""
    for o in wrist.children:
        if o.name.startswith("Finger_"):
            rot_x = 88.0 * curl
            if frame is not None:
                key(o, frame, r=(rot_x, 0, 0))
            else:
                o.rotation_euler = rot((rot_x, 0, 0))
        elif o.name.startswith("Thumb_"):
            s = 1 if "_1" in o.name else -1
            ang = (32 * curl, -s * (34 - 58 * curl), -s * 28 * curl)
            if frame is not None:
                key(o, frame, r=ang)
            else:
                o.rotation_euler = rot(ang)


def build_actor(parent, name, role, state="alley", face_cues=None, face_look=None, archive=None):
    """Build a complete articulated character with own parent, controls, meshes and materials."""
    root = ob(name, parent)
    hip = ob("Pelvis", root)
    chest = ob("Spine", hip)

    # Palettes per role & state
    if role == "marcus":
        skin_m = cel("E3A184", "A86352", 0.22, "FFD6AE", 0.09)
        hair_m = cel("261D22", "130E14", 0.24, "9B8BB5", 0.07)
        if state == "alley":
            top_m = cel("3E5470", "212D42", 0.22, "FFB978", 0.10)
            inner_m = cel("E5D5C0", "B59C88", 0.20, None)
            pant_m = cel("262936", "141620", 0.22, None)
            boot_m = cel("302220", "1A1214", 0.22, None)
            sleeveless = False; wrapped = False; coat = False; bandage = False
        elif state == "gym":
            top_m = cel("2D303D", "181A24", 0.22, "FFC98A", 0.11)
            inner_m = skin_m
            pant_m = cel("252730", "13141B", 0.22, None)
            boot_m = cel("3A2929", "1F1518", 0.22, None)
            sleeveless = True; wrapped = True; coat = False; bandage = True
        else:  # hunt
            top_m = cel("242733", "12131B", 0.22, "FF9E7A", 0.13)
            inner_m = cel("1A1B24", "0D0E14", 0.22, None)
            pant_m = cel("1B1D26", "0E0F15", 0.22, None)
            boot_m = cel("1E191B", "0E0B0D", 0.22, None)
            sleeveless = False; wrapped = False; coat = True; bandage = False
        torso_w = 1.06 if state != "alley" else 1.00
        height_s = 1.00
    elif role == "leader":
        skin_m = cel("DDA086", "A56352", 0.22, "FFCCA0", 0.08)
        hair_m = cel("20181F", "100C12", 0.24, "D1908A", 0.08)
        top_m = cel("8E2832", "4E1521", 0.22, "FFB888", 0.10)
        inner_m = cel("23222A", "121118", 0.22, None)
        pant_m = cel("222534", "131521", 0.22, None)
        boot_m = cel("261D1C", "140F10", 0.22, None)
        sleeveless = False; wrapped = False; coat = False; bandage = False
        torso_w = 0.96; height_s = 1.06
    elif role == "bruiser":
        skin_m = cel("C47E62", "8B4E3D", 0.22, "FFB884", 0.08)
        hair_m = cel("2A2220", "161112", 0.24, None)
        top_m = cel("4E5E44", "2A3428", 0.22, "D8C094", 0.09)
        inner_m = cel("2D2E38", "181922", 0.22, None)
        pant_m = cel("28262E", "16141B", 0.22, None)
        boot_m = cel("32241E", "1C1310", 0.22, None)
        sleeveless = False; wrapped = False; coat = False; bandage = False
        torso_w = 1.24; height_s = 1.03
    else:  # lookout
        skin_m = cel("D69676", "9E5E4A", 0.22, "FFC898", 0.08)
        hair_m = cel("241C1E", "120D10", 0.24, None)
        top_m = cel("C98A32", "7D4D1E", 0.22, "FFE0A6", 0.10)
        inner_m = cel("2B2C36", "171820", 0.22, None)
        pant_m = cel("232732", "12141C", 0.22, None)
        boot_m = cel("2B2320", "161110", 0.22, None)
        sleeveless = False; wrapped = False; coat = False; bandage = False
        torso_w = 0.92; height_s = 0.91

    # Face material (animated UV atlas if face_cues provided, else static portrait)
    if face_cues:
        base_m = cel("E3A184", "A86352", 0.22, None).copy()
        draw_fn = marcus_portrait if role == "marcus" else (lambda lk: stranger_portrait(role, lk))
        cue_drawings(base_m, face_cues, draw_fn, archive or f"Atlas_{name}", side=1200)
        face_m = base_m
    else:
        img = marcus_portrait(face_look or "alert") if role == "marcus" else stranger_portrait(role, face_look or "sneer")
        face_m = _static_face_mat(f"Face_{name}", img)

    # Torso loft (clavicle through waist to pelvis)
    w = torso_w
    torso_rings = [
        (-0.04, 0.155 * w, 0.108,  0.000),
        ( 0.06, 0.152 * w, 0.106,  0.000),
        ( 0.14, 0.144 * w, 0.100, -0.002),
        ( 0.25, 0.168 * w, 0.118, -0.008),
        ( 0.36, 0.198 * w, 0.114, -0.006),
        ( 0.43, 0.214 * w, 0.095,  0.002),
        ( 0.47, 0.145 * w, 0.078,  0.003),
        ( 0.49, 0.068,     0.066,  0.000),
    ]
    loft(chest, "Torso", torso_rings, top_m, 0.0022, n=32)
    loft(chest, "Neck", [(0.44, 0.066, 0.066, 0), (0.52, 0.052, 0.052, 0), (0.60, 0.054, 0.054, 0)], skin_m, 0.0016, n=20)

    # Wardrobe detail & motifs
    if coat:
        # Dramatic upturned hunter collar + flared coat tails
        loft(chest, "UpturnedCollar", [
            (0.45, 0.128, 0.112, 0.008),
            (0.52, 0.136, 0.118, 0.012),
            (0.57, 0.142, 0.124, 0.016),
        ], top_m, 0.0022, n=24)
        loft(hip, "CoatTail", [
            (-0.56, 0.245, 0.180, 0.018),
            (-0.30, 0.210, 0.150, 0.010),
            (-0.02, 0.168, 0.118, 0.000),
        ], top_m, 0.0024, n=28)
        for s in (-1, 1):
            stroke(chest, [(s * 0.032, -0.118, 0.45), (s * 0.062, -0.124, 0.31), (s * 0.048, -0.112, 0.02)], 0.0016)
    elif not sleeveless:
        # Jacket lapels / zipper front
        loft(chest, "InnerShirt", [(0.02, 0.048, 0.012, -0.104), (0.24, 0.056, 0.014, -0.112), (0.44, 0.058, 0.014, -0.094)], inner_m, 0.0012, n=16)
        for s in (-1, 1):
            stroke(chest, [(s * 0.036, -0.125, 0.44), (s * 0.042, -0.126, 0.24), (s * 0.036, -0.115, 0.00)], 0.0018)
        if role == "leader":
            # Gold zipper motif on crimson bomber
            stroke(chest, [(0.036, -0.128, 0.42), (0.036, -0.128, 0.02)], 0.0042, "E8B858")
            loft(chest, "BomberCollar", [(0.45, 0.112, 0.098, 0.004), (0.51, 0.116, 0.102, 0.006)], top_m, 0.0018, n=24)
        elif role == "bruiser":
            # Puffer vest horizontal quilt seams
            for z in (0.10, 0.20, 0.30, 0.38):
                stroke(chest, [(-0.18 * w, -0.09, z), (0, -0.122, z), (0.18 * w, -0.09, z)], 0.0020)
    else:
        # Sleeveless athletic tank straps + collarbones
        for s in (-1, 1):
            stroke(chest, [(s * 0.078, -0.104, 0.44), (s * 0.125, -0.088, 0.45), (s * 0.165, -0.045, 0.38)], 0.0016)
        oval(chest, (0, -0.015, 0.455), (0.105, 0.085, 0.045), skin_m, 0.0012, n=20, name="UpperChest")

    # Head
    head = _build_head(chest, role, skin_m, hair_m, face_m, bandage=bandage)

    # Arms (Upper arm = 0.286m, Forearm = 0.248m — matches reach() IK solver!)
    sleeve_m = skin_m if sleeveless else (inner_m if role == "bruiser" else top_m)
    forearm_m = skin_m if sleeveless else sleeve_m
    wrap_m = cel("EBE2D6", "C4B5A5", 0.22, None)
    for s in (-1, 1):
        ua = ob(f"Upper arm_{s}", chest, (s * 0.215 * w, 0.0, 0.405))
        oval(ua, (0, 0, -0.015), (0.056, 0.054, 0.058), sleeve_m, 0.0018, n=16, name=f"Shoulder_{s}")
        loft(ua, f"Bicep_{s}", [
            (-0.286, 0.044, 0.044, 0),
            (-0.145, 0.052, 0.050, 0),
            (-0.010, 0.055, 0.052, 0),
        ], sleeve_m, 0.0018, n=18)
        el = ob(f"Elbow_{s}", ua, (0, 0, -0.286))
        oval(el, (0, 0, 0), (0.043, 0.043, 0.043), forearm_m, 0.0014, n=14)
        loft(el, f"Forearm_{s}", [
            (-0.248, 0.033, 0.031, 0),
            (-0.120, 0.044, 0.042, 0),
            ( 0.000, 0.045, 0.044, 0),
        ], forearm_m, 0.0018, n=18)
        if wrapped:
            loft(el, f"WristWrap_{s}", [(-0.252, 0.036, 0.034, 0), (-0.175, 0.040, 0.038, 0)], wrap_m, 0.0014, n=16)
        wr = ob(f"Wrist_{s}", el, (0, 0, -0.248))
        _build_hand(wr, s, skin_m, wrapped=wrapped)

    # Legs (Pelvis -> Thigh -> Knee -> Shin -> Ankle/Boot)
    loft(hip, "Hips", [(-0.10, 0.162 * w, 0.112, 0), (0.02, 0.158 * w, 0.110, 0)], pant_m, 0.0020, n=24)
    for s in (-1, 1):
        th = ob(f"Thigh_{s}", hip, (s * 0.095 * w, 0.0, -0.05))
        loft(th, f"ThighMesh_{s}", [
            (-0.41, 0.064, 0.066, 0),
            (-0.20, 0.080, 0.082, 0),
            ( 0.00, 0.084, 0.086, 0),
        ], pant_m, 0.0020, n=18)
        kn = ob(f"Knee_{s}", th, (0, 0, -0.41))
        loft(kn, f"ShinMesh_{s}", [
            (-0.40, 0.048, 0.050, 0),
            (-0.20, 0.060, 0.062, 0),
            ( 0.00, 0.063, 0.065, 0),
        ], pant_m, 0.0020, n=18)
        an = ob(f"Ankle_{s}", kn, (0, 0, -0.40))
        box(an, (0, -0.048, -0.045), (0.096, 0.220, 0.088), boot_m, bevel=0.016, line=0.0020, name=f"Boot_{s}")

    root.scale = (height_s, height_s, height_s)
    return root, hip, chest, head


def reach(chest, side, target_world, pole_world, frame, hand_angles=(0, 0, 0), curl=0.95):
    """Two-bone analytical IK in chest space from world wrist target and elbow pole guide."""
    bpy.context.view_layer.update()
    upper = next(o for o in chest.children if o.name.startswith(f"Upper arm_{side}"))
    elbow = next(o for o in upper.children if o.name.startswith(f"Elbow_{side}"))
    wrist = next(o for o in elbow.children if o.name.startswith(f"Wrist_{side}"))
    local = chest.matrix_world.inverted()
    v = local @ V(target_world) - upper.location
    axis = v.normalized()
    d = max(0.055, min(0.530, v.length))
    along = (d * d + 0.286 ** 2 - 0.248 ** 2) / (2.0 * d)
    guide = local @ V(pole_world) - upper.location
    perp = guide - guide.dot(axis) * axis
    normal = perp.normalized() if perp.length > 1e-4 else axis.orthogonal().normalized()
    joint = axis * along + normal * sqrt(max(0.0, 0.286 ** 2 - along ** 2))
    down = V((0, 0, -1))
    u = down.rotation_difference(joint.normalized())
    e = u.inverted() @ down.rotation_difference((d * axis - joint).normalized())
    hand = u @ e
    w_q = hand.inverted() @ Euler(rot(hand_angles)).to_quaternion()
    for o, quat in [(upper, u), (elbow, e), (wrist, w_q)]:
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = quat
        o.keyframe_insert(data_path="rotation_quaternion", frame=clock(frame) + 1)
    fist_pose(wrist, curl=curl, frame=frame)
