"""Born in Lore 10-second 3D Graphic-Novel Scene v2 (240 frames @ 24fps, 1920x1080)."""
from math import *
import random
import numpy as np
from PIL import Image, ImageDraw
import bpy
import engine as E
from engine import (
    D, B, INK, ob, key, motion, cel, flat, hull, mesh, grid, loft, oval, box,
    stroke, picture, sun, point_light, area_light, atmosphere, camera, color,
)
from characters import (
    build_caleb, build_boy, build_rifle, build_evacuation_map, build_closeup_hand,
)


def _gradient_sky(w, h, stops, clouds=True, seed=11):
    arr = np.zeros((h, w, 3), dtype=np.float32)
    ys = np.linspace(0, 1, h)
    for i in range(len(stops) - 1):
        p0, c0 = stops[i]
        p1, c1 = stops[i + 1]
        mask = (ys >= p0) & (ys <= p1)
        t = (ys[mask] - p0) / max(1e-6, p1 - p0)
        for ch in range(3):
            arr[mask, :, ch] = (c0[ch] * (1 - t) + c1[ch] * t)[:, None]
    im = Image.fromarray(np.uint8(np.clip(arr, 0, 255)))
    if clouds:
        d = ImageDraw.Draw(im, "RGBA")
        rr = random.Random(seed)
        for _ in range(36):
            cx = rr.randint(-100, w + 100)
            cy = rr.randint(int(h * 0.08), int(h * 0.65))
            rw = rr.randint(140, 380)
            rh = rr.randint(24, 65)
            col = stops[0][1] if cy < h * 0.4 else stops[-2][1]
            d.ellipse([cx - rw, cy - rh, cx + rw, cy + rh], fill=(int(col[0] * 0.78), int(col[1] * 0.75), int(col[2] * 0.80), 95))
    return im


def _flame_tongue(parent, pt, rx, ry, h, c, name="Flame"):
    """Tapered jagged flame tongue loft (looks like sharp comic fire, not fat ovals)."""
    rings = [
        (0.00 * h, rx * 0.45, ry * 0.45, 0.0),
        (0.22 * h, rx * 1.00, ry * 0.90, 0.0),
        (0.55 * h, rx * 0.68, ry * 0.62, 0.0),
        (0.82 * h, rx * 0.28, ry * 0.25, 0.0),
        (1.00 * h, rx * 0.04, ry * 0.04, 0.0),
    ]
    return loft(parent, name, rings, c, line=0.0, n=12, pt=pt)


def _build_shot1_highway(root):
    bay = ob("Bay1_Highway", root, pt=(0, 0, 0))
    rr = random.Random(101)

    sky_img = _gradient_sky(
        1024, 512,
        [(0.0, (30, 22, 42)), (0.35, (64, 38, 58)), (0.66, (155, 78, 44)), (0.86, (226, 134, 54)), (1.0, (82, 42, 26))],
        clouds=True, seed=101,
    )
    picture(bay, "Sky1_Dusk", (0, 36.0, 9.5), 62.0, 28.0, sky_img)

    asphalt = cel("323036", "16141A", rim="D88244", rim_dir=(0, 1, 0.3))
    dirt = cel("2A231F", "13100E", rim="BA6E38", rim_dir=(0, 1, 0.3))
    box(bay, (0, 14.0, -0.15), (6.4, 42.0, 0.30), asphalt, name="RoadSurface")
    box(bay, (-10.0, 14.0, -0.20), (14.0, 42.0, 0.30), dirt, name="ShoulderL")
    box(bay, (10.0, 14.0, -0.20), (14.0, 42.0, 0.30), dirt, name="ShoulderR")

    line_mat = cel("8A7652", "463A2A", rim=None)
    for y in np.arange(-2.0, 30.0, 3.2):
        box(bay, (0.0, y, 0.01), (0.14, 1.4, 0.015), line_mat, name=f"Dash_{y:.1f}")

    rail_mat = cel("48474C", "201F24", rim="D9894E", rim_dir=(0, 1, 0.3))
    for s in (-1, 1):
        box(bay, (s * 3.25, 13.0, 0.65), (0.12, 34.0, 0.22), rail_mat, line=0.008, name=f"Guardrail_{s}")
        for y in np.arange(-2.0, 28.0, 2.6):
            box(bay, (s * 3.30, y, 0.38), (0.10, 0.10, 0.78), rail_mat, line=0.006, name=f"Post_{s}_{y:.1f}")

    # Ruined city skyline silhouettes IN FRONT OF the distant fires so buildings read sharply!
    bldg_mat = cel("201A26", "0E0B13", rim="F08A38", rim_dir=(0, -0.4, 0.7))
    for i in range(32):
        bx = -22.0 + i * 1.42 + rr.uniform(-0.25, 0.25)
        by = rr.uniform(22.0, 27.5)
        bw = rr.uniform(0.95, 2.1)
        bd = rr.uniform(1.2, 2.2)
        bh = rr.uniform(3.8, 12.0)
        if abs(bx) < 2.2:
            bh = min(bh, 5.2)
        box(bay, (bx, by, bh * 0.5 - 0.1), (bw, bd, bh), bldg_mat, line=0.02, name=f"Bldg_{i}")

    # Tapered orange-amber skyline flames tucked behind buildings (Y=28..30)
    fire_outer = flat("E86A1E", strength=2.6)
    fire_inner = flat("FFAE38", strength=3.4)
    for fi, (fx, fy, fr) in enumerate([
        (-8.2, 28.5, 1.4), (-4.6, 28.0, 1.2), (4.5, 28.2, 1.3), (8.6, 28.5, 1.5),
        (-12.5, 29.0, 1.3), (12.2, 28.8, 1.2),
    ]):
        o1 = _flame_tongue(bay, (fx, fy, 0.0), fr, fr * 0.6, fr * 2.8, fire_outer, name=f"CityFire_{fi}")
        _flame_tongue(bay, (fx, fy - 0.2, 0.0), fr * 0.55, fr * 0.4, fr * 1.8, fire_inner, name=f"CityFireCore_{fi}")
        for f in (0, 24, 48, 72):
            key(o1, f, s=(1.0 + rr.uniform(-0.08, 0.10), 1.0, 1.0 + rr.uniform(-0.1, 0.18)))

    smoke_mat = cel("201A24", "100D14", rim="C86E34", rim_dir=(0, -0.5, 0.5))
    for ci, (sx, sy) in enumerate([(-8.2, 27.5), (8.6, 27.5), (-4.6, 28.5), (4.5, 28.2)]):
        for k in range(5):
            z0 = 2.4 + k * 2.2
            rad = 1.0 + k * 0.42
            puff = oval(bay, (sx + sin(k) * 0.6, sy, z0), (rad, rad * 0.7, rad * 0.8), smoke_mat, name=f"Smoke_{ci}_{k}")
            key(puff, 0, p=(sx + sin(k) * 0.6, sy, z0))
            key(puff, 72, p=(sx + sin(k) * 0.6 + 0.9, sy, z0 + 1.8))

    ember_mat = flat("FFB64A", strength=4.2)
    for ei in range(40):
        ex = rr.uniform(-2.6, 2.6)
        ey = rr.uniform(-0.6, 8.0)
        ez = rr.uniform(0.3, 2.4)
        e_sz = rr.uniform(0.010, 0.022)
        em = oval(bay, (ex, ey, ez), (e_sz, e_sz, e_sz * 1.4), ember_mat, n=8, name=f"Ember_{ei}")
        key(em, 0, p=(ex, ey, ez))
        key(em, 72, p=(ex + rr.uniform(-0.5, 0.8), ey - rr.uniform(0.3, 1.0), ez + rr.uniform(0.6, 1.5)))

    area_light("S1_BackFire", bay, (0, 8.0, 3.2), (0, 0.5, 1.3), power=420.0, tint="FF9440", size=6.0)
    area_light("S1_KeyFront", bay, (-1.8, -2.5, 2.4), (0, 1.0, 1.4), power=85.0, tint="E8B89A", size=2.2)
    area_light("S1_CoolFill", bay, (2.2, -1.8, 1.9), (0, 1.0, 1.3), power=40.0, tint="7D88B8", size=2.5)
    atmosphere(bay, (0, 12.0, 4.0), (24.0, 26.0, 10.0), "B8724B", 0.013, name="S1_Haze")

    caleb = build_caleb(bay, pt=(0, 2.4, 0), name="Caleb_S1", rim_col="FFAC5C", rim_dir=(0, 0.8, 0.45), backpack=True)
    for f in range(0, 74, 4):
        prog = f / 72.0
        phase = prog * 3.2 * pi
        y_pos = 2.4 - 1.95 * prog
        bob = abs(sin(phase)) * 0.04
        key(caleb["root"], f, p=(0.0, y_pos, 0.0))
        key(caleb["pelvis"], f, p=(0.0, 0.0, 0.96 + bob), r=(0, 0, sin(phase) * 3.5))
        key(caleb["torso"], f, r=(2.5, 0, -sin(phase) * 4.5))
        key(caleb["head"], f, r=(-2.0 + sin(phase * 0.5) * 1.5, 0, sin(phase * 0.5) * 3.0))
        key(caleb["thL"], f, r=(-sin(phase) * 22.0, 0, 0))
        key(caleb["cfL"], f, r=(max(0.0, sin(phase)) * 28.0, 0, 0))
        key(caleb["thR"], f, r=(sin(phase) * 22.0, 0, 0))
        key(caleb["cfR"], f, r=(max(0.0, -sin(phase)) * 28.0, 0, 0))
        # Natural relaxed forward-hanging arms (negative X = forward)
        key(caleb["uaL"], f, r=(sin(phase) * 14.0 - 4.0, 0, -4.0))
        key(caleb["faL"], f, r=(-14.0 - max(0.0, -sin(phase)) * 10.0, 0, 0))
        key(caleb["uaR"], f, r=(-sin(phase) * 14.0 - 4.0, 0, 4.0))
        key(caleb["faR"], f, r=(-14.0 - max(0.0, sin(phase)) * 10.0, 0, 0))

    camera(
        "Cam1_Highway",
        bay,
        start=0,
        points=[
            (0,  (0.0, 0.35, 1.56), (0.0, 2.40, 1.48), 2.10, 0.0),
            (36, (0.0, -0.45, 1.57), (0.0, 1.42, 1.50), 1.68, 0.0),
            (72, (0.0, -1.05, 1.58), (0.0, 0.45, 1.52), 1.42, 0.0),
        ],
        stop=2.8,
    )


def _build_shot2_map(root):
    bay = ob("Bay2_Bunker", root, pt=(60.0, 0, 0))
    rr = random.Random(202)

    wall_mat = cel("26363A", "101A1D", rim=None)
    floor_mat = cel("1E2A2D", "0D1416", rim=None)
    frame_mat = cel("141C1E", "090D0E", rim=None)
    wood_mat = cel("35271E", "18110D", rim=None)

    box(bay, (0, 2.6, 1.5), (6.5, 0.2, 4.2), wall_mat, name="BunkerBackWall")
    box(bay, (-3.1, 0.4, 1.5), (0.2, 4.8, 4.2), wall_mat, name="BunkerLeftWall")
    box(bay, (3.1, 0.4, 1.5), (0.2, 4.8, 4.2), wall_mat, name="BunkerRightWall")
    box(bay, (0, 0.4, -0.1), (6.5, 4.8, 0.2), floor_mat, name="BunkerFloor")

    box(bay, (-1.15, 2.48, 1.75), (0.85, 0.08, 0.95), flat("1D2D36", strength=1.2), name="WindowGlass")
    box(bay, (-1.15, 2.44, 1.75), (0.95, 0.08, 0.08), frame_mat, name="WinFrameMid")
    for bz in (1.30, 1.58, 1.92, 2.20):
        box(bay, (-1.15, 2.43, bz), (0.92, 0.06, 0.045), frame_mat, name=f"WinBar_{bz:.2f}")
    for bx in (-1.58, -0.72):
        box(bay, (bx, 2.43, 1.75), (0.08, 0.08, 1.02), frame_mat, name=f"WinSide_{bx:.2f}")
    box(bay, (1.6, 1.9, 0.72), (1.3, 0.8, 0.08), wood_mat, line=0.008, name="BunkerTable")

    map_pivot = ob("MapPivot", bay, pt=(0.0, 0.0, 1.26))
    build_evacuation_map(map_pivot, pt=(0, 0, 0), a=(-14, 6, -4), name="HeroMap")

    for f in range(72, 128, 6):
        t = (f - 72) / 55.0
        key(map_pivot, f, p=(sin(t * 9) * 0.004, 0.0, 1.26 + sin(t * 6) * 0.005), r=(sin(t * 5) * 1.4, 0, sin(t * 7) * 1.1))

    build_closeup_hand(map_pivot, pt=(-0.27, -0.02, -0.04), a=(0, 0, 12), side=-1, name="HeroHandL")
    build_closeup_hand(map_pivot, pt=(0.28, -0.02, -0.08), a=(0, 0, -14), side=1, name="HeroHandR")

    brass = cel("C49A45", "5D441B", rim="FFE08A", rim_dir=(0, -0.5, 0.8))
    lighter = ob("BrassLighter", map_pivot, pt=(0.155, -0.055, -0.235), a=(-8, -12, 8))
    box(lighter, (0, 0, -0.03), (0.058, 0.022, 0.075), brass, bevel=0.004, line=0.0025, name="LighterBody")
    box(lighter, (-0.028, 0, 0.028), (0.022, 0.020, 0.038), brass, a=(0, -52, 0), line=0.002, name="LighterLid")
    box(lighter, (0.005, 0, 0.018), (0.024, 0.016, 0.028), cel("6E7278", "2C2E32", rim="FFBE66"), line=0.0018, name="LighterChimney")

    # Sharp tapered comic flame tongues climbing the map corner!
    flame_outer = flat("FF5A10", strength=3.6)
    flame_mid = flat("FF9E1E", strength=4.4)
    flame_core = flat("FFF2A0", strength=5.4)
    flames = []
    flame_specs = [
        ((0.155, -0.052, -0.20), 0.016, 0.014, 0.075, flame_core),
        ((0.175, -0.046, -0.17), 0.030, 0.022, 0.145, flame_mid),
        ((0.205, -0.038, -0.14), 0.036, 0.024, 0.195, flame_outer),
        ((0.140, -0.040, -0.15), 0.022, 0.018, 0.115, flame_outer),
        ((0.222, -0.034, -0.08), 0.026, 0.018, 0.150, flame_mid),
    ]
    for fi, (fpt, rx, ry, fh, fmat) in enumerate(flame_specs):
        fo = _flame_tongue(map_pivot, fpt, rx, ry, fh, fmat, name=f"Flame_{fi}")
        flames.append((fo, fpt))

    for f in range(72, 128, 3):
        prog = (f - 72) / 55.0
        grow = 0.78 + 0.35 * prog
        for fi, (fo, fpt) in enumerate(flames):
            flick = 0.88 + 0.22 * sin(f * 0.9 + fi * 1.7)
            sway_x = sin(f * 0.7 + fi) * 0.010
            key(fo, f, p=(fpt[0] + sway_x, fpt[1], fpt[2] + prog * 0.025), r=(0, sin(f * 0.8 + fi) * 8.0, 0), s=(grow * flick, grow, grow * (0.92 + 0.24 * cos(f * 1.1 + fi))))

    spark_mat = flat("FFBE42", strength=5.0)
    for si in range(22):
        sx0 = 0.15 + rr.uniform(-0.04, 0.09)
        sz0 = -0.14 + rr.uniform(0.0, 0.18)
        sp = oval(map_pivot, (sx0, -0.05, sz0), (0.004, 0.004, 0.007), spark_mat, n=6, name=f"MapSpark_{si}")
        key(sp, 72, p=(sx0, -0.05, sz0))
        key(sp, 127, p=(sx0 + rr.uniform(-0.05, 0.08), -0.06, sz0 + rr.uniform(0.20, 0.42)))

    fl_obj = point_light("S2_FlameLight", bay, (0.16, -0.26, 1.18), power=26.0, tint="FF882E", radius=0.06)
    for f in range(72, 128, 3):
        prog = (f - 72) / 55.0
        fl_obj.data.energy = (22.0 + 14.0 * prog) * (0.85 + 0.25 * sin(f * 1.3))
        fl_obj.data.keyframe_insert(data_path="energy", frame=f + 1)
    area_light("S2_TealWindow", bay, (-1.1, 1.8, 1.8), (0, 0, 1.2), power=16.0, tint="467282", size=1.2)

    camera(
        "Cam2_Map",
        bay,
        start=72,
        points=[
            (72,  (0.02, -1.06, 1.30), (0.02, 0.0, 1.24), 0.94, 0.0),
            (126, (0.05, -0.84, 1.29), (0.05, 0.0, 1.24), 0.78, 1.2),
        ],
        stop=2.2,
    )


def _build_shot3_winter(root):
    bay = ob("Bay3_Winter", root, pt=(120.0, 0, 0))
    rr = random.Random(303)

    sky_img = _gradient_sky(
        1024, 512,
        [(0.0, (48, 60, 74)), (0.45, (98, 114, 128)), (0.80, (154, 168, 180)), (1.0, (112, 124, 136))],
        clouds=True, seed=303,
    )
    picture(bay, "Sky3_Winter", (0, 32.0, 8.5), 56.0, 24.0, sky_img)

    road_mat = cel("667079", "323941", rim="C6D8E8", rim_dir=(0, 0.4, 0.8))
    snow_mat = cel("B6C5D2", "657482", rim="E8F2FA", rim_dir=(0, 0.4, 0.8))
    box(bay, (0, 12.0, -0.15), (4.6, 36.0, 0.30), road_mat, name="WinterRoad")
    box(bay, (-7.5, 12.0, -0.05), (11.0, 36.0, 0.45), snow_mat, a=(0, 4, 0), name="SnowBankL")
    box(bay, (7.5, 12.0, -0.05), (11.0, 36.0, 0.45), snow_mat, a=(0, -4, 0), name="SnowBankR")

    trunk_mat = cel("2E2521", "14100E", rim="9AB2C4")
    pine_mat = cel("222E30", "0E1518", rim="9EB8CC", rim_dir=(0.2, 0.5, 0.7))
    for i in range(30):
        side = -1 if i % 2 == 0 else 1
        tx = side * rr.uniform(2.5, 10.5)
        ty = rr.uniform(1.0, 24.0)
        th = rr.uniform(5.2, 10.8)
        stroke(bay, [(tx, ty, -0.1), (tx, ty, th * 0.85)], [0.15, 0.04], trunk_mat, steps=2, n=7, line=0.015, name=f"Trunk_{i}")
        for tier in range(5):
            tz = th * (0.20 + tier * 0.155)
            tr = (1.28 - tier * 0.20) * (th / 7.5)
            loft(bay, f"Pine_{i}_{tier}", [(0.0, tr, tr, 0), (1.35, 0.07, 0.07, 0)], pine_mat, line=0.014, n=9, pt=(tx, ty, tz))

    # Hooded teenager angled 3/4 right (+55 deg Z) aiming scoped rifle FORWARD (-Y in local space)
    eli = build_boy(
        bay, pt=(-0.55, 0.55, 0.0), a=(0, 0, 56), name="Eli_S3",
        hooded=True, scale_factor=0.90, jacket_lit="4A4535", jacket_shad="232119", rim_col="BDD4E8", rim_dir=(0.4, 0.6, 0.6),
    )
    aim_pivot = ob("Eli_AimPivot", eli["torso"], pt=(0.06, -0.22, 0.34))
    build_rifle(aim_pivot, pt=(0.0, -0.12, 0.0), a=(0, 0, -90), name="ScopedRifle", with_scope=True, rim_col="C2D8EC")

    # CORRECTED NEGATIVE X ROTATION -> arms reach FORWARD (-Y) cleanly gripping the rifle!
    for f in (127, 144, 158, 180):
        raise_t = min(1.0, (f - 127) / 31.0)
        sm = raise_t * raise_t * (3.0 - 2.0 * raise_t)
        pitch = -18.0 * (1.0 - sm) + sin((f - 127) * 0.15) * 0.5
        key(aim_pivot, f, p=(0.06, -0.20 - 0.02 * sm, 0.30 + 0.07 * sm), r=(pitch, 0, 0))
        key(eli["head"], f, r=(4.0 * (1.0 - sm) - 2.0 * sm, 0, -8.0 * sm))
        # Right arm (trigger hand): raised forward (-62 -> -78 deg), elbow bent up (-58 deg)
        key(eli["uaR"], f, r=(-54.0 - 22.0 * sm, 0, -14.0))
        key(eli["faR"], f, r=(-62.0 - 12.0 * sm, 0, 12.0))
        # Left arm (support hand on forend): reaching further forward (-68 -> -84 deg), bent slightly (-32 deg)
        key(eli["uaL"], f, r=(-58.0 - 18.0 * sm, 0, 22.0))
        key(eli["faL"], f, r=(-12.0 - 8.0 * sm, 0, -14.0))

    # Subtle layered frost breath cloud
    breath_mat = flat("DDEAF5", strength=1.0)
    for bi in range(4):
        bp = oval(eli["head"], (0.0, -0.18, -0.04), (0.026, 0.036, 0.022), breath_mat, n=10, name=f"Breath_{bi}")
        key(bp, 127, p=(0.0, -0.16, -0.04), s=0.01)
        key(bp, 146 + bi * 3, p=(0.0, -0.17, -0.04), s=0.01)
        key(bp, 162 + bi * 4, p=(0.02 * bi, -0.32 - bi * 0.05, -0.01 + bi * 0.02), s=0.95 + bi * 0.18)
        key(bp, 180, p=(0.04 * bi, -0.45 - bi * 0.06, 0.04 + bi * 0.03), s=0.01)

    flake_mat = flat("EAF2FA", strength=1.35)
    for fi in range(75):
        fx = rr.uniform(-3.8, 4.2)
        fy = rr.uniform(-2.0, 9.0)
        fz = rr.uniform(0.6, 3.6)
        fs = rr.uniform(0.008, 0.016)
        fl = oval(bay, (fx, fy, fz), (fs, fs, fs), flake_mat, n=6, name=f"Snow_{fi}")
        key(fl, 127, p=(fx, fy, fz))
        key(fl, 180, p=(fx + rr.uniform(0.3, 0.9), fy, fz - rr.uniform(1.0, 2.0)))

    area_light("S3_SkyRim", bay, (2.5, 4.5, 4.5), (-0.5, 0.6, 1.3), power=360.0, tint="B8D4EE", size=5.0)
    area_light("S3_ColdFront", bay, (-2.8, -2.5, 2.2), (-0.5, 0.6, 1.2), power=65.0, tint="9BB4CC", size=2.8)
    atmosphere(bay, (0, 9.0, 3.0), (22.0, 22.0, 9.0), "A8BACB", 0.026, name="S3_Mist")

    camera(
        "Cam3_Winter",
        bay,
        start=127,
        points=[
            (127, (0.05, -2.65, 1.32), (0.20, 0.60, 1.28), 3.10, 0.0),
            (154, (0.14, -2.52, 1.34), (0.24, 0.60, 1.29), 2.90, 0.4),
            (180, (0.20, -2.40, 1.35), (0.26, 0.60, 1.30), 2.70, 0.0),
        ],
        stop=3.2,
    )


def _build_shot4_porch(root):
    bay = ob("Bay4_Porch", root, pt=(180.0, 0, 0))
    rr = random.Random(404)

    sky_img = _gradient_sky(
        1024, 512,
        [(0.0, (124, 96, 72)), (0.35, (205, 148, 86)), (0.72, (248, 202, 122)), (0.92, (255, 226, 158)), (1.0, (186, 134, 72))],
        clouds=True, seed=404,
    )
    picture(bay, "Sky4_Golden", (0, 26.0, 6.5), 48.0, 22.0, sky_img)

    wood_lit = cel("6E4F35", "2E1F15", rim="FFD082", rim_dir=(0.7, 0.5, 0.4))
    wood_dark = cel("4B3524", "1F150E", rim="F2B96B", rim_dir=(0.7, 0.5, 0.4))
    box(bay, (0, 0.4, 0.0), (5.5, 3.2, 0.16), wood_dark, line=0.008, name="PorchDeck")
    box(bay, (-2.6, 0.4, 1.6), (0.25, 3.2, 3.4), wood_dark, line=0.01, name="HouseWall")
    box(bay, (0, 1.7, 0.92), (5.5, 0.10, 0.09), wood_lit, line=0.006, name="TopRail")
    box(bay, (0, 1.7, 0.22), (5.5, 0.10, 0.08), wood_lit, line=0.006, name="BotRail")
    for px in np.arange(-2.2, 2.5, 0.28):
        box(bay, (px, 1.7, 0.57), (0.06, 0.06, 0.66), wood_lit, line=0.004, name=f"Baluster_{px:.2f}")
    for col_x in (-1.9, 1.25):
        box(bay, (col_x, 1.7, 1.55), (0.16, 0.16, 3.1), wood_dark, line=0.008, name=f"PorchCol_{col_x:.1f}")
    box(bay, (-0.15, 0.65, 0.36), (1.8, 0.52, 0.08), wood_lit, line=0.006, name="PorchBench")

    grass_mat = cel("A8864A", "4A381D", rim="FFE498", rim_dir=(0.6, 0.5, 0.5))
    for gi in range(65):
        gx = rr.uniform(-2.4, 3.6)
        gy = rr.uniform(2.1, 6.2)
        gh = rr.uniform(0.9, 1.75)
        lean = rr.uniform(-0.18, 0.18)
        g_obj = stroke(bay, [(gx, gy, -0.3), (gx + lean * 0.5, gy, gh * 0.5), (gx + lean, gy, gh)], [0.018, 0.012, 0.004], grass_mat, steps=2, n=5, line=0.003, name=f"Grass_{gi}")
        key(g_obj, 181, r=(0, sin(gi) * 4.0, 0))
        key(g_obj, 210, r=(0, sin(gi) * 4.0 + 6.5, 0))
        key(g_obj, 239, r=(0, sin(gi) * 4.0 - 2.0, 0))

    # Young Eli seated on porch aiming wooden rifle toward +X
    eli = build_boy(
        bay, pt=(0.14, 0.55, -0.22), a=(0, 0, 56), name="Eli_S4",
        hooded=False, scale_factor=0.82, jacket_lit="364B63", jacket_shad="1A2533", rim_col="FFD488", rim_dir=(0.6, 0.5, 0.5),
    )
    key(eli["thL"], 181, r=(-78, 0, 0)); key(eli["cfL"], 181, r=(78, 0, 0))
    key(eli["thR"], 181, r=(-78, 0, 0)); key(eli["cfR"], 181, r=(78, 0, 0))

    porch_rifle = ob("PorchRiflePivot", eli["torso"], pt=(0.05, -0.22, 0.37))
    build_rifle(porch_rifle, pt=(0.0, -0.10, 0.0), a=(0, 0, -90), name="WoodenRifle", with_scope=False, rim_col="FFD488")

    # Caleb seated beside Eli on left, leaning in gently with BOTH arms forward steadying Eli's arms
    caleb = build_caleb(bay, pt=(-0.34, 0.65, -0.28), a=(0, 0, 42), name="Caleb_S4", rim_col="FFD68A", rim_dir=(0.6, 0.5, 0.5), backpack=False)
    key(caleb["thL"], 181, r=(-82, 0, 0)); key(caleb["cfL"], 181, r=(82, 0, 0))
    key(caleb["thR"], 181, r=(-82, 0, 0)); key(caleb["cfR"], 181, r=(82, 0, 0))

    for f in (181, 204, 222, 239):
        prog = (f - 181) / 58.0
        sm = prog * prog * (3.0 - 2.0 * prog)
        # Eli aiming rifle forward (-X rotation = forward!)
        key(porch_rifle, f, r=(-5.0 * (1.0 - sm), 0, 0))
        key(eli["uaR"], f, r=(-66.0 - 5.0 * sm, 0, -10.0))
        key(eli["faR"], f, r=(-58.0, 0, 10.0))
        key(eli["uaL"], f, r=(-70.0 - 5.0 * sm, 0, 20.0))
        key(eli["faL"], f, r=(-18.0, 0, -14.0))
        key(eli["head"], f, r=(4.0 - 2.0 * sm, 0, -6.0))
        # Caleb leaning gently forward (+X) & looking warmly down (+X) toward Eli, steadying Eli's arms
        key(caleb["torso"], f, r=(10.0, 0, -12.0))
        key(caleb["head"], f, r=(14.0 + sin(prog * pi) * 4.0, 0, -18.0))
        key(caleb["uaR"], f, r=(-48.0 - 6.0 * sm, 0, -28.0))
        key(caleb["faR"], f, r=(-22.0, 0, 16.0))
        key(caleb["uaL"], f, r=(-34.0 - 5.0 * sm, 0, 28.0))
        key(caleb["faL"], f, r=(-26.0, 0, -12.0))

    mote_mat = flat("FFE8A8", strength=2.8)
    for mi in range(30):
        mx = rr.uniform(-1.2, 1.5)
        my = rr.uniform(-0.8, 2.2)
        mz = rr.uniform(0.6, 1.9)
        mo = oval(bay, (mx, my, mz), (0.006, 0.006, 0.006), mote_mat, n=6, name=f"Mote_{mi}")
        key(mo, 181, p=(mx, my, mz))
        key(mo, 239, p=(mx + rr.uniform(-0.15, 0.25), my, mz + rr.uniform(0.1, 0.3)))

    area_light("S4_GoldenSun", bay, (3.2, 3.8, 2.8), (-0.1, 0.6, 1.1), power=480.0, tint="FFBA5C", size=3.5)
    area_light("S4_WarmFill", bay, (-1.4, -1.8, 1.9), (0.0, 0.6, 1.1), power=85.0, tint="F0C89B", size=2.4)
    atmosphere(bay, (0.2, 3.5, 1.8), (12.0, 10.0, 6.0), "E8B46C", 0.015, name="S4_GoldHaze")

    # Raised framing so Caleb's full head has clean headroom!
    camera(
        "Cam4_Porch",
        bay,
        start=181,
        points=[
            (181, (0.02, -1.78, 1.24), (0.00, 0.60, 1.18), 2.15, 0.0),
            (239, (0.05, -1.52, 1.24), (0.02, 0.60, 1.18), 1.82, 0.0),
        ],
        stop=2.4,
    )


def stage(empty=False):
    root = ob("BornInLoreRoot")
    _build_shot1_highway(root)
    _build_shot2_map(root)
    _build_shot3_winter(root)
    _build_shot4_porch(root)
