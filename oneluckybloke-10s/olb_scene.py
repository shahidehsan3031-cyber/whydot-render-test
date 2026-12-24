"""OneLuckyBloke-style 10-second 3D Cel-Shaded Comedy Scene (300 frames @ 30fps, 1280x720).

Story: 'The Ice Truck' — Six hungry raptors corner our deadpan umbrella-carrying night guard
beside a COLD ICE truck. The clever one climbs on the roof and stomps the red DUMP lever,
unleashing 3 tons of 3D cel-shaded ice cubes onto the pack while he strolls away sipping coffee.
"""
from math import sin, cos, pi, radians
from pathlib import Path
import random
import bpy
import bmesh
from olb_studio import (
    ob, key, cel, flat, box, sphere, cyl, sign_plane,
    sun, lamp, camera, make_sign_textures, setup, hull, mat, D
)

LENGTH = 300
FPS = 30


def make_umbrella(parent, pt):
    root = ob("Umbrella", parent, pt=pt)
    m_handle = cel("353944", "1A1D24", threshold=0.25, rim=None)
    m_shaft = cel("CFD6E0", "7D8798", threshold=0.25, rim=None)
    m_canopy = cel("35C84D", "1C8732", threshold=0.24, rim="8BFF9A", width=0.14)
    # Shaft + handle
    cyl(root, (0, 0, 0.62), 0.018, 0.018, 1.26, m_shaft, line=0.008, name="UmbShaft")
    cyl(root, (0, 0, -0.02), 0.028, 0.026, 0.14, m_handle, line=0.010, name="UmbHandle")
    # 8-ribbed domed canopy built via bmesh
    bm = bmesh.new()
    segs = 8
    rings = [(0.0, 1.26), (0.36, 1.20), (0.66, 1.08), (0.86, 0.95)]
    top_v = bm.verts.new((0, 0, 1.29))
    ring_verts = []
    for r, z in rings[1:]:
        rv = []
        for i in range(segs):
            ang = 2 * pi * i / segs
            rv.append(bm.verts.new((r * cos(ang), r * sin(ang), z)))
        ring_verts.append(rv)
    for i in range(segs):
        bm.faces.new((top_v, ring_verts[0][i], ring_verts[0][(i + 1) % segs]))
    for j in range(len(ring_verts) - 1):
        for i in range(segs):
            a, b = ring_verts[j][i], ring_verts[j][(i + 1) % segs]
            c, d = ring_verts[j + 1][(i + 1) % segs], ring_verts[j + 1][i]
            bm.faces.new((a, b, c, d))
    # Give slight thickness so underside renders cleanly
    bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.022)
    m = D.meshes.new("UmbCanopy")
    bm.to_mesh(m)
    bm.free()
    m.polygons.foreach_set("use_smooth", [False] * len(m.polygons))
    m.update()
    o = ob("UmbCanopy", root, data=m)
    o.data.materials.append(m_canopy)
    hull(o, 0.022)
    # Finial spike
    cyl(root, (0, 0, 1.33), 0.022, 0.005, 0.10, m_handle, line=0.008, name="UmbTip")
    return root


def make_guard(parent):
    """Articulated 3D chibi deadpan night guard with green umbrella & coffee cup."""
    root = ob("GuardRoot", parent, pt=(-1.35, -0.35, 0.0), a=(0, 0, 18))

    m_skin = cel("FDE2C4", "DBB08A", threshold=0.22, rim="FFF2DE", width=0.10)
    m_hair = cel("1E202B", "0F1017", threshold=0.28, rim="4B5884", width=0.14)
    m_hoodie = cel("8E95A3", "59606E", threshold=0.24, rim="C5D2E8", width=0.12)
    m_hood_dk = cel("6D7482", "434955", threshold=0.25, rim=None)
    m_jeans = cel("3B5F9E", "223A66", threshold=0.24, rim="6E9AE8", width=0.10)
    m_shoe = cel("262A34", "13161C", threshold=0.25, rim=None)
    m_white = flat("F8FAFF")
    m_pupil = flat("101016")
    m_cup = cel("D8B88C", "A9865B", threshold=0.24, rim=None)
    m_lid = cel("F4F6FA", "C8D0DC", threshold=0.24, rim=None)

    pelvis = ob("GuardPelvis", root, pt=(0, 0, 0.56))

    # Articulated legs
    legs = {}
    for side, sx in (("L", -0.11), ("R", 0.11)):
        hip = ob(f"GuardHip_{side}", pelvis, pt=(sx, 0, 0))
        cyl(hip, (0, 0, -0.24), 0.078, 0.068, 0.48, m_jeans, line=0.018, name=f"Leg_{side}")
        box(hip, (0, -0.04, -0.50), (0.14, 0.24, 0.10), m_shoe, line=0.016, bevel=0.025, name=f"Shoe_{side}")
        box(hip, (0, -0.04, -0.545), (0.145, 0.248, 0.03), m_white, name=f"Sole_{side}")
        legs[side] = hip

    # Torso (grey zip-up hoodie)
    torso = ob("GuardTorso", pelvis, pt=(0, 0, 0.04))
    cyl(torso, (0, 0, 0.25), 0.21, 0.17, 0.50, m_hoodie, line=0.022, name="HoodieBody")
    # Hood collar + back hood pouch + zipper strip
    sphere(torso, (0, 0.08, 0.44), 0.16, m_hood_dk, line=0.018, s=(1.1, 0.85, 0.65), name="HoodBack")
    box(torso, (0, -0.185, 0.24), (0.022, 0.02, 0.44), m_hood_dk, name="Zipper")
    box(torso, (0, -0.18, 0.11), (0.28, 0.05, 0.14), m_hood_dk, line=0.012, bevel=0.015, name="Pocket")

    # Head (chibi oversized oval head)
    head = ob("GuardHead", torso, pt=(0, 0, 0.68))
    sphere(head, (0, 0, 0.02), 0.255, m_skin, line=0.024, s=(1.02, 0.94, 1.05), name="HeadMesh")
    # Ears
    for sx in (-0.25, 0.25):
        sphere(head, (sx, 0.02, -0.01), 0.055, m_skin, line=0.014, s=(0.6, 0.8, 1.0), name="Ear")

    # Deadpan half-lidded eyes (signature OneLuckyBloke tired look!)
    for sx in (-0.088, 0.088):
        # White sclera
        sphere(head, (sx, -0.225, 0.015), 0.056, m_white, line=0.010, s=(1.12, 0.35, 0.85), name="EyeWhite")
        # Pupil
        sphere(head, (sx + 0.008, -0.248, 0.005), 0.022, m_pupil, s=(1.0, 0.4, 1.0), name="Pupil")
        # Heavy flat bored upper eyelid cutting across top half of eye
        box(head, (sx, -0.244, 0.045), (0.135, 0.04, 0.052), m_skin, line=0.010, name="Eyelid")
        box(head, (sx, -0.256, 0.020), (0.135, 0.022, 0.016), m_pupil, name="LashLine")
    # Tiny bored flat mouth + subtle nose
    box(head, (0, -0.252, -0.095), (0.075, 0.02, 0.014), m_pupil, name="Mouth")
    sphere(head, (0, -0.252, -0.035), 0.022, m_skin, line=0.008, name="Nose")

    # Messy spiky black chibi hair cap + 11 stylized spikes
    sphere(head, (0, 0.035, 0.11), 0.268, m_hair, line=0.024, s=(1.05, 1.02, 0.88), name="HairCap")
    spikes = [
        ((0.0, -0.19, 0.24), (35, 0, 0), (0.08, 0.07, 0.16)),
        ((-0.11, -0.17, 0.23), (30, -25, 10), (0.07, 0.06, 0.15)),
        ((0.11, -0.17, 0.23), (30, 25, -10), (0.07, 0.06, 0.15)),
        ((-0.21, -0.08, 0.20), (12, -48, 0), (0.07, 0.06, 0.16)),
        ((0.21, -0.08, 0.20), (12, 48, 0), (0.07, 0.06, 0.16)),
        ((0.0, 0.04, 0.30), (-15, 0, 0), (0.09, 0.08, 0.18)),
        ((-0.15, 0.08, 0.27), (-18, -32, 0), (0.08, 0.07, 0.16)),
        ((0.15, 0.08, 0.27), (-18, 32, 0), (0.08, 0.07, 0.16)),
        ((0.0, 0.21, 0.18), (-55, 0, 0), (0.10, 0.08, 0.16)),
        ((-0.18, 0.18, 0.12), (-40, -45, 0), (0.08, 0.07, 0.14)),
        ((0.18, 0.18, 0.12), (-40, 45, 0), (0.08, 0.07, 0.14)),
    ]
    for idx, (sp, sr, ss) in enumerate(spikes):
        cyl(head, sp, ss[0], 0.008, ss[2], m_hair, line=0.015, a=sr, segs=8, name=f"Spike_{idx}")

    # Right Arm (holds green umbrella upright)
    arm_r = ob("GuardArm_R", torso, pt=(0.22, -0.02, 0.42), a=(28, 0, -10))
    cyl(arm_r, (0, 0, -0.15), 0.062, 0.056, 0.32, m_hoodie, line=0.016, name="ArmR_Mesh")
    sphere(arm_r, (0, 0, -0.32), 0.052, m_skin, line=0.012, name="HandR")
    umb = make_umbrella(arm_r, (0, -0.02, -0.32))
    umb.rotation_euler = (radians(-22), radians(6), 0)

    # Left Arm (holds coffee cup, raises to sip!)
    arm_l = ob("GuardArm_L", torso, pt=(-0.22, -0.02, 0.42), a=(42, 0, 12))
    cyl(arm_l, (0, 0, -0.15), 0.062, 0.056, 0.32, m_hoodie, line=0.016, name="ArmL_Mesh")
    sphere(arm_l, (0, 0, -0.32), 0.052, m_skin, line=0.012, name="HandL")
    cup = ob("CoffeeCup", arm_l, pt=(0, -0.04, -0.32), a=(-42, 0, 0))
    cyl(cup, (0, 0, 0.06), 0.042, 0.056, 0.14, m_cup, line=0.012, name="CupBody")
    cyl(cup, (0, 0, 0.135), 0.060, 0.058, 0.025, m_lid, line=0.010, name="CupLid")

    return {"root": root, "pelvis": pelvis, "torso": torso, "head": head, "legs": legs, "arm_r": arm_r, "arm_l": arm_l}


def make_raptor(parent, name, pt, yaw=0.0, scale=1.0):
    """Articulated goofy 3D cel-shaded teal velociraptor with big wide yellow cartoon eyes."""
    root = ob(name, parent, pt=pt, a=(0, 0, yaw), s=(scale, scale, scale))
    m_teal = cel("259EB0", "125B6B", threshold=0.22, rim="6CE8F8", width=0.14)
    m_belly = cel("9DE0D8", "5B9A94", threshold=0.25, rim=None)
    m_crest = cel("F27830", "B54512", threshold=0.24, rim="FFB86C", width=0.12)
    m_eye = flat("FFE842")
    m_pupil = flat("101016")
    m_tooth = flat("FFFFFF")
    m_claw = cel("22252E", "101116", threshold=0.25, rim=None)

    body = ob(f"{name}_Body", root, pt=(0, 0, 0.68))
    # Horizontal torso + pale belly
    sphere(body, (0, 0, 0.0), 0.30, m_teal, line=0.022, s=(1.45, 0.72, 0.78), name="Torso")
    sphere(body, (0.04, 0, -0.09), 0.22, m_belly, s=(1.25, 0.62, 0.55), name="Belly")

    # S-curved neck + goofy head (facing -X locally!)
    neck = ob(f"{name}_Neck", body, pt=(-0.34, 0, 0.14))
    cyl(neck, (-0.10, 0, 0.18), 0.11, 0.09, 0.42, m_teal, line=0.018, a=(0, -32, 0), name="NeckMesh")
    head = ob(f"{name}_Head", neck, pt=(-0.20, 0, 0.36))
    sphere(head, (-0.06, 0, 0.02), 0.16, m_teal, line=0.020, s=(1.35, 0.85, 0.85), name="Skull")
    box(head, (-0.28, 0, 0.02), (0.34, 0.18, 0.14), m_teal, line=0.018, bevel=0.035, name="UpperSnout")
    jaw = ob(f"{name}_Jaw", head, pt=(-0.10, 0, -0.06))
    box(jaw, (-0.16, 0, -0.02), (0.30, 0.15, 0.075), m_belly, line=0.016, bevel=0.02, name="LowerJaw")
    # Little cartoon teeth
    for tx in (-0.22, -0.29, -0.36):
        for ty in (-0.065, 0.065):
            cyl(head, (tx, ty, -0.05), 0.016, 0.003, 0.045, m_tooth, a=(180, 0, 0), segs=6, name="Tooth")

    # BIG GOOFY BULGING YELLOW EYES!
    for sy in (-0.115, 0.115):
        sphere(head, (-0.12, sy, 0.095), 0.075, m_eye, line=0.014, name="Eye")
        sphere(head, (-0.175, sy * 1.12, 0.095), 0.032, m_pupil, name="Pupil")

    # Spiky orange head crest
    for i, (cx, cz, cr) in enumerate([(-0.02, 0.16, 25), (0.07, 0.14, 48), (0.14, 0.09, 68)]):
        cyl(head, (cx, 0, cz), 0.042, 0.008, 0.15, m_crest, line=0.012, a=(0, cr, 0), segs=7, name=f"Crest_{i}")

    # Counterbalanced segmented tail (+X)
    tail = ob(f"{name}_Tail", body, pt=(0.36, 0, 0.04))
    cyl(tail, (0.32, 0, 0.04), 0.11, 0.065, 0.68, m_teal, line=0.018, a=(0, 82, 0), name="Tail1")
    cyl(tail, (0.82, 0, 0.08), 0.062, 0.015, 0.56, m_teal, line=0.014, a=(0, 84, 0), name="Tail2")
    # Orange tail-tip feathers
    cyl(tail, (1.08, 0, 0.12), 0.045, 0.008, 0.22, m_crest, line=0.012, a=(0, 72, 0), segs=7, name="TailPlume")

    # Little folded forelimbs
    for sy in (-0.18, 0.18):
        cyl(body, (-0.26, sy, -0.08), 0.038, 0.028, 0.22, m_teal, line=0.012, a=(0, -35, 0), name="Arm")

    # Articulated legs with 3-toed claws
    legs = {}
    for side, sy in (("L", -0.17), ("R", 0.17)):
        hip = ob(f"{name}_Hip_{side}", body, pt=(0.04, sy, -0.08))
        cyl(hip, (0.04, 0, -0.18), 0.095, 0.065, 0.34, m_teal, line=0.018, a=(0, 18, 0), name="Thigh")
        cyl(hip, (-0.02, 0, -0.42), 0.055, 0.042, 0.34, m_teal, line=0.016, a=(0, -14, 0), name="Shin")
        foot = ob(f"{name}_Foot_{side}", hip, pt=(-0.06, 0, -0.58))
        for ty, ta in ((-0.05, 18), (0.0, 0), (0.05, -18)):
            cyl(foot, (-0.09, ty, 0.0), 0.032, 0.010, 0.20, m_teal, line=0.012, a=(0, -88, ta), name="Toe")
            cyl(foot, (-0.19, ty * 1.3, -0.01), 0.016, 0.003, 0.08, m_claw, line=0.008, a=(0, -72, ta), name="Claw")
        legs[side] = hip

    return {"root": root, "body": body, "neck": neck, "head": head, "jaw": jaw, "tail": tail, "legs": legs}


def make_truck(parent, signs):
    """3D COLD ICE box truck with hinged rear doors, roof DUMP sign, and pivoting red lever."""
    root = ob("ColdIceTruck", parent, pt=(-2.2, 2.0, 0.0))

    m_white = cel("EEF2F8", "B6C0D2", threshold=0.22, rim="FFFFFF", width=0.10)
    m_trim = cel("C82826", "8A1614", threshold=0.24, rim=None)
    m_metal = cel("586274", "2F3542", threshold=0.25, rim=None)
    m_tire = cel("23262E", "101218", threshold=0.26, rim=None)
    m_rim = cel("CFD6E2", "8B95A8", threshold=0.24, rim=None)
    m_glass = cel("35548A", "1B2D52", threshold=0.26, rim="7FB2FF", width=0.16)
    m_headlight = flat("FFF2A6", strength=2.6)
    m_red = cel("E82824", "991210", threshold=0.20, rim="FF9C9A", width=0.18)
    m_interior = cel("26324A", "141B2A", threshold=0.25, rim=None)

    # Cargo box (hollowed open at +X rear so ice cubes pour right out of the bay!)
    # Floor, Roof, Front wall (-X), Side walls (-Y, +Y)
    box(root, (0.0, 0.0, 0.90), (4.40, 2.20, 0.14), m_white, line=0.024, name="CargoFloor")
    box(root, (0.0, 0.0, 3.00), (4.44, 2.24, 0.14), m_white, line=0.024, name="CargoRoof")
    box(root, (-2.14, 0.0, 1.95), (0.14, 2.20, 2.04), m_white, line=0.024, name="CargoFront")
    box(root, (0.0, -1.04, 1.95), (4.40, 0.14, 2.04), m_white, line=0.024, name="CargoSideFront")
    box(root, (0.0, 1.04, 1.95), (4.40, 0.14, 2.04), m_white, line=0.024, name="CargoSideBack")
    # Dark interior backing so open bay has depth
    box(root, (-0.30, 0.0, 1.95), (3.60, 1.88, 1.86), m_interior, name="CargoInner")
    # Red lower stripe along cargo box
    box(root, (0.0, -1.115, 1.06), (4.42, 0.03, 0.18), m_trim, name="RedStripe")
    # Crisp COLD ICE graphic sign on front-facing (-Y) side!
    sign_plane(root, (0.0, -1.125, 2.02), 3.15, 1.48, signs["cold_ice"], name="ColdIceSign", emit=0.92)

    # Hinged Rear Double Doors at X = +2.20!
    door_l = ob("RearDoor_L", root, pt=(2.20, 1.04, 1.95))
    box(door_l, (0.0, -0.52, 0.0), (0.10, 1.04, 2.02), m_white, line=0.022, name="DoorL_Mesh")
    door_r = ob("RearDoor_R", root, pt=(2.20, -1.04, 1.95))
    box(door_r, (0.0, 0.52, 0.0), (0.10, 1.04, 2.02), m_white, line=0.022, name="DoorR_Mesh")

    # Truck Cab on left (-X = -2.25 .. -3.85)
    box(root, (-2.95, 0.0, 1.48), (1.42, 2.04, 1.45), m_white, line=0.024, bevel=0.06, name="CabBody")
    box(root, (-3.45, 0.0, 1.72), (0.48, 1.82, 0.68), m_glass, line=0.018, a=(0, 12, 0), name="Windshield")
    box(root, (-3.68, 0.0, 0.85), (0.28, 2.12, 0.24), m_metal, line=0.018, name="FrontBumper")
    for sy in (-0.72, 0.72):
        box(root, (-3.67, sy, 1.15), (0.10, 0.34, 0.20), m_headlight, name="Headlight")

    # Chassis & 4 Chunky Wheels
    box(root, (-0.5, 0.0, 0.68), (5.8, 1.5, 0.30), m_metal, line=0.018, name="Chassis")
    for wx in (-2.95, 1.15):
        for wy in (-0.98, 0.98):
            cyl(root, (wx, wy, 0.44), 0.44, 0.44, 0.32, m_tire, line=0.022, a=(90, 0, 0), name="Wheel")
            cyl(root, (wx, wy + (-0.17 if wy < 0 else 0.17), 0.44), 0.22, 0.22, 0.04, m_rim, a=(90, 0, 0), name="Rim")

    # Roof-mounted Yellow DUMP sign + Pivoting Red Ball-Top Lever!
    # Placed near right-front roof edge (local X=+0.95..1.65, Y=-0.55, Z=3.07)
    box(root, (0.95, -0.78, 3.30), (1.16, 0.12, 0.46), m_metal, line=0.018, name="DumpSignFrame")
    sign_plane(root, (0.95, -0.855, 3.30), 1.08, 0.40, signs["dump"], name="DumpSign", emit=1.0)

    # Lever base + pivoting arm + glossy red ball
    box(root, (1.65, -0.45, 3.14), (0.36, 0.36, 0.16), m_metal, line=0.018, bevel=0.02, name="LeverBase")
    lever_pivot = ob("DumpLeverPivot", root, pt=(1.65, -0.45, 3.20))
    cyl(lever_pivot, (0, 0, 0.28), 0.036, 0.030, 0.56, m_rim, line=0.012, name="LeverShaft")
    sphere(lever_pivot, (0, 0, 0.60), 0.165, m_red, line=0.020, name="LeverBall")

    return {"root": root, "door_l": door_l, "door_r": door_r, "lever": lever_pivot}


def make_environment(parent, signs):
    """Stormy indigo dinosaur park: wet asphalt, curbs, fence, RAPTOR PIT gate, lamps, trees, sky clouds."""
    env = ob("Environment", parent)
    m_road = cel("343B4E", "222838", threshold=0.26, rim=None)
    m_curb = cel("6D768A", "444B5A", threshold=0.24, rim=None)
    m_grass = cel("265A3E", "163928", threshold=0.25, rim=None)
    m_pole = cel("222734", "12151E", threshold=0.25, rim=None)
    m_glow = flat("FFE999", strength=3.4)
    m_trunk = cel("5A3B28", "342014", threshold=0.25, rim=None)
    m_leaf = cel("2E8440", "194E26", threshold=0.22, rim="5FD676", width=0.14)
    m_yellow = cel("F0BE28", "A87E14", threshold=0.24, rim=None)
    m_cloud = flat("141C42")
    m_cloud2 = flat("22306A")

    # Road, curb, grass
    box(env, (2.0, -0.5, -0.05), (56.0, 14.0, 0.10), m_road, name="Road")
    box(env, (2.0, 4.6, 0.10), (56.0, 0.55, 0.22), m_curb, line=0.020, name="Curb")
    box(env, (2.0, 14.0, -0.02), (60.0, 19.0, 0.12), m_grass, name="ParkGrass")
    # Road yellow edge stripe
    box(env, (2.0, 4.10, 0.005), (50.0, 0.14, 0.01), m_yellow, name="RoadStripe")

    # Park fence posts & rails along Y=5.3
    for fx in range(-12, 18, 2):
        box(env, (fx, 5.3, 1.05), (0.10, 0.10, 2.1), m_pole, line=0.012, name=f"FenceP_{fx}")
    for fz in (0.65, 1.35, 1.95):
        box(env, (2.5, 5.3, fz), (30.0, 0.06, 0.06), m_pole, name=f"FenceR_{fz}")

    # RAPTOR PIT yellow steel arch gate on left background!
    box(env, (-8.8, 5.2, 2.2), (0.28, 0.28, 4.4), m_yellow, line=0.022, name="GateL")
    box(env, (-5.4, 5.2, 2.2), (0.28, 0.28, 4.4), m_yellow, line=0.022, name="GateR")
    box(env, (-7.1, 5.2, 4.25), (3.8, 0.30, 0.72), m_yellow, line=0.022, name="GateTop")
    sign_plane(env, (-7.1, 5.03, 4.25), 3.4, 0.62, signs["raptor_pit"], name="RaptorPitSign", emit=0.95)

    # Glowing Park Streetlamps
    for idx, lx in enumerate((-7.8, -0.6, 5.8, 12.2)):
        cyl(env, (lx, 4.5, 2.2), 0.09, 0.065, 4.4, m_pole, line=0.014, name=f"LampPole_{idx}")
        box(env, (lx, 4.5, 4.55), (0.38, 0.38, 0.52), m_glow, line=0.018, name=f"LampGlass_{idx}")
        box(env, (lx, 4.5, 4.86), (0.50, 0.50, 0.10), m_pole, line=0.014, name=f"LampCap_{idx}")
        lamp(f"LampLight_{idx}", env, (lx, 3.9, 4.35), 220.0, "FFE399", radius=0.45)

    # Stylized Cel-Shaded Cartoon Trees
    tree_specs = [
        (-10.5, 7.6, 1.15), (-6.8, 8.2, 1.05), (-3.2, 7.4, 1.25), (1.2, 7.8, 1.10),
        (4.6, 7.3, 1.20), (8.4, 7.9, 1.15), (11.8, 7.5, 1.05), (15.2, 8.5, 1.20),
    ]
    for i, (tx, ty, ts) in enumerate(tree_specs):
        cyl(env, (tx, ty, 1.6 * ts), 0.28 * ts, 0.22 * ts, 3.2 * ts, m_trunk, line=0.024, name=f"Trunk_{i}")
        for ox, oy, oz, r in ((0, 0, 3.6, 1.35), (-0.85, -0.2, 3.1, 0.98), (0.85, 0.1, 3.2, 1.02), (0, 0.2, 4.4, 0.95)):
            sphere(env, (tx + ox * ts, ty + oy * ts, oz * ts), r * ts, m_leaf, line=0.028, segs=14, rings=10, name=f"Canopy_{i}")

    # Moody stylized cloud banks in far stormy sky
    for i, (cx, cy, cz, sx, sz) in enumerate([
        (-12, 26, 10, 6.0, 2.2), (-3, 28, 12, 7.5, 2.6), (7, 26, 11, 6.8, 2.4), (16, 28, 10, 6.0, 2.2),
        (-8, 23, 8.5, 4.5, 1.6), (3, 24, 9.0, 5.2, 1.8), (12, 23, 8.5, 4.8, 1.6),
    ]):
        sphere(env, (cx, cy, cz), 1.0, m_cloud if i % 2 == 0 else m_cloud2, s=(sx, 1.2, sz), segs=14, rings=10, name=f"Cloud_{i}")

    return env


def make_ice_avalanche(parent):
    """140 real 3D tumbling cel-shaded ice cubes + final sparkling ice mound."""
    ice_root = ob("IceAvalanche", parent)
    m_ice1 = cel("D8F3FF", "7EC4E8", threshold=0.20, rim="FFFFFF", width=0.16)
    m_ice2 = cel("B8E6FF", "5EAAD6", threshold=0.22, rim="EEF9FF", width=0.14)
    rgen = random.Random(2026)

    # Create 140 cubes that erupt out of the open rear cargo bay (X=0.0, Y=2.0, Z=1.1..2.7)
    # starting at f=173 and piling up into a mound around X=2.2..6.2, Y=0.3..3.3!
    cubes = []
    for i in range(140):
        sz = rgen.uniform(0.20, 0.34)
        # Start inside cargo bay
        x0 = rgen.uniform(-1.2, -0.05)
        y0 = rgen.uniform(1.15, 2.85)
        z0 = rgen.uniform(1.10, 2.75)
        # Target resting position inside giant ice mound (Gaussian-like dome centered at X=4.1, Y=1.7)
        ang = rgen.uniform(0, 2 * pi)
        rad = rgen.uniform(0.0, 2.25) ** 0.72 * 2.15
        xf = 4.15 + rad * cos(ang) * 1.05
        yf = 1.65 + rad * sin(ang) * 0.78
        dome_h = max(0.16, 1.75 * max(0.0, 1.0 - (rad / 2.25) ** 1.6))
        zf = rgen.uniform(0.14, dome_h)

        c = box(ice_root, (x0, y0, z0), (sz, sz, sz), m_ice1 if i % 2 == 0 else m_ice2, line=0.015, bevel=0.03, name=f"Ice_{i}")
        t_launch = 173 + int(rgen.uniform(0, 20))
        t_land = t_launch + int(rgen.uniform(18, 30))

        # Hidden inside closed truck until launch
        key(c, 0, p=(x0, y0, z0), r=(0, 0, 0), s=0.001)
        key(c, t_launch - 1, p=(x0, y0, z0), r=(0, 0, 0), s=0.001)
        key(c, t_launch, p=(0.05, y0, z0), r=(0, 0, 0), s=1.0)
        # Mid-air ballistic arc peak!
        tm = (t_launch + t_land) // 2
        xm = 0.05 + (xf - 0.05) * 0.55
        ym = y0 + (yf - y0) * 0.55
        zm = max(z0, zf) + rgen.uniform(0.45, 1.55)
        key(c, tm, p=(xm, ym, zm), r=(rgen.uniform(-260, 260), rgen.uniform(-260, 260), rgen.uniform(-260, 260)))
        # Land & settle into giant mound
        key(c, t_land, p=(xf, yf, zf), r=(rgen.uniform(-420, 420), rgen.uniform(-420, 420), rgen.uniform(-420, 420)))
        key(c, 299, p=(xf, yf, zf))
        cubes.append(c)

    # Chunky cel-shaded stacked ice-block mound (65 big beveled blocks instead of smooth sphere!)
    for j in range(65):
        ang = rgen.uniform(0, 2 * pi)
        rad = (rgen.uniform(0.0, 1.0) ** 0.65) * 1.95
        bx = 4.15 + rad * cos(ang) * 1.08
        by = 1.65 + rad * sin(ang) * 0.78
        max_z = max(0.22, 1.55 * max(0.0, 1.0 - (rad / 2.15) ** 1.5))
        bz = rgen.uniform(0.18, max_z)
        bsz = rgen.uniform(0.38, 0.62)
        b_rot = (rgen.uniform(-35, 35), rgen.uniform(-35, 35), rgen.uniform(-180, 180))
        blk = box(ice_root, (bx, by, bz), (bsz, bsz, bsz), m_ice1 if j % 2 == 0 else m_ice2, line=0.018, bevel=0.04, a=b_rot, name=f"MoundIce_{j}")
        t_pop = 190 + int((j / 65.0) * 32)
        key(blk, 0, s=0.001)
        key(blk, t_pop, s=0.001)
        key(blk, t_pop + 8, s=1.0)
        key(blk, 299, s=1.0)
    return ice_root


def build_scene(textures_dir, font_path):
    S = setup(width=1280, height=720, fps=FPS, length=LENGTH)
    world_root = ob("WorldRoot")
    signs = make_sign_textures(textures_dir, font_path)

    make_environment(world_root, signs)
    truck = make_truck(world_root, signs)
    guard = make_guard(world_root)
    make_ice_avalanche(world_root)

    # === 6 GROUND RAPTORS ===
    r_specs = [
        (2.15, 0.25, -8, 1.00),
        (2.85, 1.15, -14, 0.96),
        (3.40, 0.05, -4, 0.98),
        (3.85, 1.55, -18, 0.94),
        (4.35, 0.65, -10, 0.97),
        (4.95, 1.35, -12, 0.95),
    ]
    raptors = []
    for i, (rx, ry, ryaw, rsc) in enumerate(r_specs):
        r = make_raptor(world_root, f"Raptor_{i}", (rx, ry, 0.0), yaw=ryaw, scale=rsc)
        raptors.append((r, rx, ry, ryaw))

    # === CLEVER ROOF RAPTOR (Shots 3 & 4!) ===
    # Truck root is at (-2.2, 2.0, 0.0); roof top is Z=3.07; lever is at world (-0.55, 1.55, 3.20)
    roof_raptor = make_raptor(world_root, "RoofRaptor", (-3.8, 1.60, 3.07), yaw=180, scale=0.92)

    # ==========================================================
    # ANIMATION CHOREOGRAPHY (300 frames = 10.00s @ 30fps)
    # ==========================================================

    # 1) GUARD ANIMATION
    # Shot 1 (0..50): Stands calmly breathing
    key(guard["root"], 0, p=(-1.35, -0.35, 0.0), r=(0, 0, 18))
    key(guard["root"], 50, p=(-1.35, -0.35, 0.0), r=(0, 0, 18))
    # Shot 2 (51..90): Raises coffee cup to sip calmly!
    key(guard["arm_l"], 50, r=(42, 0, 12))
    key(guard["arm_l"], 64, r=(115, 18, 22))
    key(guard["arm_l"], 80, r=(115, 18, 22))
    key(guard["arm_l"], 91, r=(42, 0, 12))
    key(guard["head"], 50, r=(0, 0, 0))
    key(guard["head"], 68, r=(8, 0, -6))
    key(guard["head"], 86, r=(0, 0, 0))
    # Shots 3-5 (91..235): Stands calmly untouched
    key(guard["root"], 235, p=(-1.35, -0.35, 0.0), r=(0, 0, 18))
    # Shot 6 (236..299): Turns left & strolls calmly away sipping coffee!
    key(guard["root"], 242, p=(-1.45, -0.35, 0.0), r=(0, 0, -95))
    key(guard["root"], 299, p=(-4.40, -0.35, 0.0), r=(0, 0, -95))
    key(guard["arm_l"], 245, r=(88, 0, 22))
    key(guard["arm_l"], 299, r=(88, 0, 22))
    # Crisp 3D walk cycle during Shot 6!
    for f in range(236, 300, 6):
        ph = ((f - 236) / 6.0) * pi
        sw = 26.0 * sin(ph)
        key(guard["legs"]["L"], f, r=(sw, 0, 0))
        key(guard["legs"]["R"], f, r=(-sw, 0, 0))
        key(guard["pelvis"], f, p=(0, 0, 0.56 + 0.03 * abs(sin(ph))))

    # 2) GROUND RAPTORS ANIMATION
    # Aftermath buried head positions peeking out of giant ice mound (centered around X=4.15, Y=1.65)
    buried_pos = [
        (3.15, 0.85, 0.45, -25),
        (3.85, 1.35, 1.15, -10),
        (4.55, 0.70, 0.55, 15),
        (4.95, 1.55, 0.95, 22),
        (3.55, 2.05, 0.85, -30),
        (4.35, 2.15, 0.55, 10),
    ]
    for i, (r, rx, ry, ryaw) in enumerate(raptors):
        # Shot 1 (0..50): Stalk/bounce eagerly toward guard
        for f in range(0, 52, 8):
            prog = f / 50.0
            cx = rx - 0.85 * prog
            hop = 0.08 * abs(sin(f * 0.45 + i))
            key(r["root"], f, p=(cx, ry, hop), r=(0, 0, ryaw))
            key(r["legs"]["L"], f, r=(0, 28 * sin(f * 0.45 + i), 0))
            key(r["legs"]["R"], f, r=(0, -28 * sin(f * 0.45 + i), 0))
            key(r["jaw"], f, r=(0, -14 * abs(sin(f * 0.3 + i)), 0))
            key(r["tail"], f, r=(0, 0, 12 * sin(f * 0.35 + i)))
        # Shot 2 (51..90): Wait patiently in line behind guard, bobbing curiously
        wx = rx - 0.85
        key(r["root"], 51, p=(wx, ry, 0.0), r=(0, 0, ryaw))
        key(r["root"], 90, p=(wx, ry, 0.0), r=(0, 0, ryaw))
        for f in range(54, 92, 10):
            key(r["head"], f, r=(0, 8 * sin(f * 0.3 + i), 10 * cos(f * 0.25 + i)))
            key(r["jaw"], f, r=(0, -4, 0))
        # Hold until ice burst at f=176
        key(r["root"], 175, p=(wx, ry, 0.0), r=(0, 0, ryaw))
        # Shot 5 (176..235): BLASTED backward & tumbling head-over-heels by ice avalanche!
        bx, by, bz, byaw = buried_pos[i]
        key(r["root"], 188, p=(wx + 1.4, ry + 0.2, 0.95 + 0.15 * (i % 3)), r=(35 * (-1 if i % 2 else 1), -85, ryaw + 40))
        key(r["jaw"], 184, r=(0, -34, 0))
        key(r["root"], 215, p=(bx, by, bz + 0.2), r=(10, -18, byaw))
        # Shot 6 (236..299): Buried up to their goofy eyes in the sparkling ice pile, dazedly wiggling!
        key(r["root"], 236, p=(bx, by, bz - 0.65), r=(0, 48, byaw - 75))
        key(r["jaw"], 236, r=(0, -8, 0))
        for f in range(240, 300, 12):
            key(r["head"], f, r=(0, 10 * sin(f * 0.35 + i), 12 * cos(f * 0.3 + i)))

    # 3) CLEVER ROOF RAPTOR + RED LEVER + REAR TRUCK DOORS
    key(roof_raptor["root"], 0, p=(-3.8, 1.60, 3.07), s=0.001)
    key(roof_raptor["root"], 90, p=(-3.8, 1.60, 3.07), s=0.001)
    key(roof_raptor["root"], 91, p=(-2.75, 1.55, 3.07), r=(0, 0, 180), s=0.92)
    for f in range(91, 144, 8):
        prog = (f - 91) / 52.0
        rx_roof = -2.75 + 1.85 * prog
        key(roof_raptor["root"], f, p=(rx_roof, 1.55, 3.07 + 0.05 * abs(sin(f * 0.5))), r=(0, 0, 180))
        key(roof_raptor["legs"]["L"], f, r=(0, 25 * sin(f * 0.5), 0))
        key(roof_raptor["legs"]["R"], f, r=(0, -25 * sin(f * 0.5), 0))
        key(roof_raptor["tail"], f, r=(0, 0, 16 * sin(f * 0.4)))

    # Shot 4 (144..172): Tight insert - raptor leaps/stomps its clawed foot straight onto the red ball!
    key(roof_raptor["root"], 144, p=(-0.82, 1.55, 3.55), r=(0, 0, 180), s=0.96)
    key(roof_raptor["root"], 152, p=(-0.72, 1.55, 3.82), r=(0, -8, 180), s=0.96)
    key(roof_raptor["root"], 158, p=(-0.58, 1.55, 3.58), r=(0, 10, 180), s=0.96)
    key(roof_raptor["root"], 172, p=(-0.56, 1.55, 3.56), r=(0, 10, 180), s=0.96)
    key(roof_raptor["legs"]["R"], 144, r=(0, -45, 0))
    key(roof_raptor["legs"]["R"], 152, r=(0, -55, 0))
    key(roof_raptor["legs"]["R"], 158, r=(0, -15, 0))
    key(roof_raptor["legs"]["R"], 172, r=(0, -18, 0))
    key(roof_raptor["root"], 173, p=(-0.82, 1.55, 3.07), s=0.001)

    # Red DUMP lever slams violently when stomped (f=154..161)!
    key(truck["lever"], 0, r=(0, -28, 0))
    key(truck["lever"], 153, r=(0, -28, 0))
    key(truck["lever"], 158, r=(0, 44, 0))
    key(truck["lever"], 163, r=(0, 36, 0))
    key(truck["lever"], 299, r=(0, 36, 0))

    # Rear Double Doors burst violently open at f=173..184!
    key(truck["door_l"], 0, r=(0, 0, 0))
    key(truck["door_r"], 0, r=(0, 0, 0))
    key(truck["door_l"], 172, r=(0, 0, 0))
    key(truck["door_r"], 172, r=(0, 0, 0))
    key(truck["door_l"], 182, r=(0, 0, 138))
    key(truck["door_r"], 182, r=(0, 0, -138))
    key(truck["door_l"], 299, r=(0, 0, 132))
    key(truck["door_r"], 299, r=(0, 0, -132))

    # ==========================================================
    # 6 CRISP 3D HARD-CUT CAMERAS (16:9 WIDESCREEN)
    # ==========================================================
    cam_root = ob("Cameras", world_root)

    # Cam 1 (0..50): Wide establishing - COLD ICE truck + guard + 6 stalking raptors
    camera(S, "Cam1_Establish", cam_root, 0, [
        (0,  (1.0, -7.8, 1.95), (0.6, 1.2, 1.25), 5.6, 0),
        (50, (0.7, -6.8, 1.85), (0.5, 1.1, 1.25), 5.0, 0),
    ])

    # Cam 2 (51..90): Medium close-up - guard calmly sipping coffee, raptors lined up behind
    camera(S, "Cam2_Closeup", cam_root, 51, [
        (51, (-1.55, -3.5, 1.48), (-0.35, 0.25, 1.32), 2.35, 0),
        (90, (-1.45, -3.15, 1.46), (-0.35, 0.25, 1.32), 2.15, 0),
    ])

    # Cam 3 (91..143): Dramatic low-angle hero - guard under umbrella + sneaky raptor on roof over DUMP
    camera(S, "Cam3_RoofLow", cam_root, 91, [
        (91,  (-0.45, -4.7, 1.15), (-1.45, 1.3, 2.15), 4.4, -3),
        (143, (-0.25, -4.3, 1.18), (-1.25, 1.3, 2.28), 4.0, -3),
    ])

    # Cam 4 (144..172): Tight roof insert - raptor claw slamming red DUMP lever + impact shake!
    camera(S, "Cam4_LeverInsert", cam_root, 144, [
        (144, (-0.85, -1.15, 4.10), (-0.75, 1.45, 3.65), 1.75, 3),
        (154, (-0.80, -0.95, 4.08), (-0.72, 1.45, 3.62), 1.58, 3),
        (158, (-0.72, -0.85, 4.18), (-0.68, 1.45, 3.55), 1.48, -2),
        (162, (-0.76, -0.90, 4.04), (-0.68, 1.45, 3.58), 1.54, 2),
        (172, (-0.76, -0.92, 4.04), (-0.68, 1.45, 3.58), 1.56, 2),
    ])

    # Cam 5 (173..235): Wide action payoff - doors burst open & 3D ice avalanche blasts raptors!
    camera(S, "Cam5_Avalanche", cam_root, 173, [
        (173, (1.5, -8.2, 2.15), (1.4, 1.6, 1.45), 6.0, 0),
        (178, (1.6, -7.8, 2.28), (1.5, 1.6, 1.52), 5.7, 2.5),
        (182, (1.4, -7.9, 2.05), (1.5, 1.6, 1.40), 5.8, -2.0),
        (235, (1.6, -8.4, 2.15), (1.6, 1.6, 1.35), 6.2, 0),
    ])

    # Cam 6 (236..299): Wide comedic aftermath - guard strolls away calmly while raptors blink in ice pile!
    camera(S, "Cam6_Aftermath", cam_root, 236, [
        (236, (0.8, -8.2, 2.05), (1.0, 1.3, 1.15), 5.8, 0),
        (299, (0.2, -8.9, 2.15), (0.4, 1.3, 1.15), 6.3, 0),
    ])

    return S
