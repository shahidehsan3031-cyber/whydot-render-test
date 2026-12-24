"""Three story-specific 3D sets for 'The Debt': Rain-Slick Alley, Dawn Boxing Basement, Midnight Underpass."""
import studio as st
from studio import *


def _make_skyline_picture(parent, name, center, w, h, top_hex, mid_hex, bot_hex, glow_hex, seed=91):
    """Generate a painterly vertical-gradient midnight city horizon packed into the .blend."""
    rr = random.Random(seed)
    W, H = 960, 720
    y = np.linspace(0, 1, H)[:, None]
    c_top = np.array([int(top_hex[i:i+2], 16) for i in (0, 2, 4)], dtype=float)
    c_mid = np.array([int(mid_hex[i:i+2], 16) for i in (0, 2, 4)], dtype=float)
    c_bot = np.array([int(bot_hex[i:i+2], 16) for i in (0, 2, 4)], dtype=float)
    pix = np.where(y < 0.55, c_top * (1 - y / 0.55) + c_mid * (y / 0.55),
                   c_mid * (1 - (y - 0.55) / 0.45) + c_bot * ((y - 0.55) / 0.45))
    pix = np.broadcast_to(pix[:, None, :], (H, W, 3)).copy()
    # Soft city horizon glow
    xs = np.linspace(-1, 1, W)[None, :]
    glow = np.exp(-((xs * 1.4) ** 2 + ((y - 0.72) * 3.8) ** 2))
    g_col = np.array([int(glow_hex[i:i+2], 16) for i in (0, 2, 4)], dtype=float)
    pix += glow[:, :, None] * g_col * 0.45
    # Distant silhouetted buildings with lit windows
    bx = 0
    while bx < W:
        bw = rr.randint(28, 86)
        bh = rr.randint(150, 420)
        y0 = H - bh
        sil = np.array([18, 20, 34], dtype=float) + rr.uniform(-4, 6)
        pix[y0:H, bx:min(W, bx + bw)] = sil
        for wy in range(y0 + 18, H - 30, 22):
            for wx in range(bx + 8, min(W - 8, bx + bw - 8), 14):
                if rr.random() < 0.24:
                    wc = g_col if rr.random() < 0.7 else np.array([150, 210, 240], dtype=float)
                    pix[wy:wy + 8, wx:wx + 6] = wc
        bx += bw + rr.randint(-4, 10)
    return picture(parent, name, center, w, h, pix)


def _point_light(parent, name, pt, power, tint, radius=0.25):
    l = D.lights.new(name, "POINT")
    l.energy = power
    l.color = color(tint)[:3]
    l.shadow_soft_size = radius
    return ob(name, parent, pt, l)


def build_alley(parent):
    """Set 1 (origin 0,0,0): Narrow rain-slick brick alley with fire escapes, dumpster, sodium lamp, puddles."""
    # Painted midnight skyline at far end of alley (+Y)
    _make_skyline_picture(parent, "AlleySkyline", (0, 22.0, 5.5), 26.0, 16.0,
                          "0E1022", "1D2342", "3A2C46", "FFB067", seed=101)

    # Wet asphalt road & sidewalks
    asphalt = cel("1E2133", "111320", 0.24, "5A729E", 0.08)
    curb_m = cel("373B4F", "202333", 0.24, None)
    box(parent, (0, 6.0, -0.05), (6.5, 28.0, 0.10), asphalt, name="AlleyFloor")
    for s in (-1, 1):
        box(parent, (s * 2.55, 6.0, 0.07), (1.1, 28.0, 0.14), curb_m, bevel=0.015, line=0.003, name=f"Sidewalk_{s}")

    # Reflective neon/amber wet puddle strips on asphalt
    for px, py, pw, pl, col in [
        (-0.45, 0.6, 0.95, 2.2, "6E584B"),
        ( 0.55, 2.8, 0.78, 2.6, "3C5B7A"),
        (-0.15, 5.8, 1.25, 3.4, "8F644A"),
        ( 0.30, 9.5, 0.90, 2.8, "3E4F78"),
    ]:
        box(parent, (px, py, 0.004), (pw, pl, 0.006), flat(col), name="Puddle")

    # Brick alley walls (left & right) + relief brick courses + ink mortar lines
    brick_a = cel("5B2E36", "2C1622", 0.22, "FFB67B", 0.07)
    brick_b = cel("4B2732", "23121E", 0.22, None)
    iron_m = cel("262936", "12141E", 0.24, "88A4C8", 0.08)
    for s in (-1, 1):
        box(parent, (s * 3.15, 6.5, 4.2), (0.6, 26.0, 8.6), brick_a, line=0.005, name=f"AlleyWall_{s}")
        # Pilasters / relief brick bays
        for by in range(-2, 18, 4):
            box(parent, (s * 2.80, by, 4.2), (0.24, 0.55, 8.5), brick_b, bevel=0.01, line=0.004, name=f"Pilaster_{s}_{by}")
            # Recessed dark window frames higher up
            box(parent, (s * 2.84, by + 2.0, 3.6), (0.12, 1.15, 1.65), flat("141624"), line=0.003, name=f"Win_{s}_{by}")
            if (by + s) % 3 == 0:
                box(parent, (s * 2.83, by + 2.0, 3.6), (0.10, 0.95, 1.40), flat("8E6240"), name=f"LitWin_{s}_{by}")
            # Horizontal brick ink strokes
            for hz in (0.7, 1.5, 2.3, 3.1):
                stroke(parent, [(s * 2.82, by - 1.5, hz), (s * 2.82, by + 1.5, hz)], 0.004, "1A0F18")

        # Iron fire-escape balcony & angled stairway
        for fz in (3.1, 5.5):
            box(parent, (s * 2.42, 4.2, fz), (0.85, 3.2, 0.08), iron_m, line=0.003, name=f"Balcony_{s}_{fz}")
            for rx in range(6):
                ry = 2.7 + rx * 0.6
                box(parent, (s * 2.02, ry, fz + 0.45), (0.04, 0.04, 0.90), iron_m, name=f"RailPost_{s}")
            box(parent, (s * 2.02, 4.2, fz + 0.88), (0.05, 3.2, 0.05), iron_m, line=0.002, name=f"TopRail_{s}")
        # Angled ladder between balconies
        stroke(parent, [(s * 2.25, 3.0, 3.15), (s * 2.25, 5.2, 5.55)], 0.025, iron_m, line=0.002)

    # Corrugated steel dumpster + trash bags (right side, y=3.6)
    dump_m = cel("2F4A42", "182826", 0.22, "8FB8A4", 0.08)
    box(parent, (1.85, 3.8, 0.68), (1.15, 2.0, 1.22), dump_m, bevel=0.02, line=0.005, name="Dumpster")
    box(parent, (1.85, 3.8, 1.32), (1.20, 2.06, 0.12), cel("1E242B", "10131A", 0.22, None), a=(0, 8, 0), bevel=0.015, line=0.004, name="DumpsterLid")
    for tx, ty, tr in [(1.25, 2.55, 0.28), (1.55, 2.35, 0.24), (1.18, 2.22, 0.22)]:
        oval(parent, (tx, ty, tr * 0.78), (tr, tr * 0.92, tr * 0.82), cel("232532", "12131C", 0.22, None), 0.003, n=14, name="TrashBag")

    # Overhead buzzing sodium streetlamp (left wall at y=1.8, z=4.3)
    stroke(parent, [(-2.85, 1.8, 3.9), (-2.10, 1.8, 4.35), (-1.25, 1.8, 4.25)], 0.045, iron_m, line=0.002)
    box(parent, (-1.15, 1.8, 4.18), (0.36, 0.22, 0.12), iron_m, bevel=0.01, line=0.003, name="LampHood")
    oval(parent, (-1.15, 1.8, 4.10), (0.14, 0.09, 0.06), flat("FFE1A8"), name="LampBulb")
    _point_light(parent, "AlleySodiumKey", (-1.10, 1.6, 3.85), 260, "FFB76B", 0.35)
    _point_light(parent, "AlleyNeonFill", (1.20, 7.5, 2.60), 120, "5A8EFF", 0.60)
    _point_light(parent, "AlleyGroundRim", (0.20, -1.6, 1.40), 75, "9EC4FF", 0.45)

    # Foreground brick corner occluder (for parallax whip)
    box(parent, (-2.35, -2.6, 2.2), (0.95, 0.65, 4.6), brick_b, bevel=0.02, line=0.005, name="FgBrickCorner")

    # Falling diagonal rain streaks (animated group)
    rain = ob("AlleyRain", parent)
    rr = random.Random(777)
    for j in range(110):
        rx = rr.uniform(-2.6, 2.6)
        ry = rr.uniform(-2.0, 11.0)
        rz = rr.uniform(0.3, 5.2)
        rl = rr.uniform(0.28, 0.65)
        stroke(rain, [(rx, ry, rz), (rx + 0.07, ry, rz - rl)], 0.0035, "9AB8E8")
    for f in range(0, 185, 6):
        key(rain, f, p=(0.06 * (f % 12) / 12.0, 0, -0.55 * (f % 6) / 6.0))

    # Volumetric alley mist
    atmosphere(parent, (0, 6.0, 2.8), (6.4, 22.0, 6.5), "283058", 0.026)


def build_gym(parent):
    """Set 2 (origin 100,0,0): Raw concrete dawn boxing basement with barred windows, sunbeams & swinging heavy bag."""
    wall_m = cel("474A59", "242632", 0.22, "FFC582", 0.08)
    floor_m = cel("4A352A", "261A18", 0.22, "FFB978", 0.06)
    steel_m = cel("2D303A", "171822", 0.24, "A4B4CC", 0.08)
    bag_m = cel("9E2B2B", "52141E", 0.22, "FFB87A", 0.12)

    # Planked wooden gym floor + chalk scuff patches
    box(parent, (0, 0, -0.05), (9.0, 10.0, 0.10), floor_m, name="GymFloor")
    for j in range(-8, 9):
        stroke(parent, [(-4.2, j * 0.52, 0.004), (4.2, j * 0.52, 0.004)], 0.004, "1E1314")
    for cx, cy, cr in [(0.0, 0.5, 0.85), (-0.4, -0.2, 0.55), (0.6, 0.9, 0.45)]:
        oval(parent, (cx, cy, 0.005), (cr, cr * 0.72, 0.003), flat("685B58"), name="ChalkDust")

    # Cinderblock walls + ceiling I-beam
    box(parent, (0, 4.2, 2.6), (9.0, 0.5, 5.4), wall_m, line=0.004, name="GymBackWall")
    box(parent, (-4.1, 0, 2.6), (0.5, 10.0, 5.4), wall_m, line=0.004, name="GymLeftWall")
    box(parent, ( 4.1, 0, 2.6), (0.5, 10.0, 5.4), wall_m, line=0.004, name="GymRightWall")
    box(parent, (0, 0, 4.9), (9.0, 10.0, 0.35), cel("2A2B36", "161720", 0.24, None), name="GymCeiling")
    box(parent, (0, 0.85, 4.55), (8.6, 0.24, 0.34), steel_m, line=0.004, name="CeilingIBeam")

    # High barred cellar windows on back & left walls pouring golden dawn light
    dawn_glow = flat("FFE0A6")
    for wx in (-2.2, 0.0, 2.2):
        box(parent, (wx, 3.92, 3.35), (1.45, 0.10, 0.82), dawn_glow, name=f"DawnWin_{wx}")
        box(parent, (wx, 3.86, 3.35), (1.55, 0.12, 0.08), steel_m, name="WinSill")
        for bx in (-0.45, 0.0, 0.45):
            box(parent, (wx + bx, 3.86, 3.35), (0.04, 0.06, 0.84), steel_m, name="WinBar")

    # Taped training tally sheet on back wall
    box(parent, (-1.65, 3.91, 1.65), (0.78, 0.02, 0.96), cel("DDD2BE", "A89B89", 0.2, None), line=0.002, name="TallyBoard")
    for row in range(4):
        for col in range(5):
            tx = -1.94 + col * 0.13
            tz = 1.92 - row * 0.17
            stroke(parent, [(tx, 3.89, tz), (tx + 0.07, 3.89, tz - 0.10)], 0.004, "3A1E24")

    # Steel barbell / pull-up rack in midground right
    for rx in (1.75, 2.95):
        box(parent, (rx, 2.75, 1.15), (0.09, 0.09, 2.30), steel_m, line=0.003, name="RackPost")
    box(parent, (2.35, 2.75, 2.25), (1.30, 0.06, 0.06), steel_m, line=0.002, name="PullupBar")
    box(parent, (2.35, 2.55, 1.32), (1.85, 0.04, 0.04), steel_m, line=0.002, name="Barbell")
    for px in (1.56, 1.66, 3.04, 3.14):
        oval(parent, (px, 2.55, 1.32), (0.035, 0.22, 0.22), cel("23252E", "12131A", 0.22, None), 0.003, n=18, name="Plate")

    # Foreground steel support column occluder (left)
    box(parent, (-2.65, -2.2, 2.4), (0.28, 0.28, 4.9), steel_m, line=0.004, name="FgSteelColumn")

    # Hanging bare Edison bulb practical
    stroke(parent, [(-0.7, 1.2, 4.6), (-0.7, 1.2, 3.25)], 0.010, "18151C")
    oval(parent, (-0.7, 1.2, 3.16), (0.07, 0.07, 0.10), flat("FFE7B3"), name="EdisonBulb")

    # Hanging Crimson Heavy Punching Bag on animated ceiling chain pivot!
    bag_pivot = ob("HeavyBagPivot", parent, (0.0, 0.85, 4.35))
    # Iron chain links from pivot (0,0,0) down to bag top (0,0,-2.05)
    stroke(bag_pivot, [(0, 0, 0), (0, 0, -2.05)], 0.018, steel_m, line=0.002, name="BagChain")
    for s in (-1, 1):
        stroke(bag_pivot, [(0, 0, -2.00), (s * 0.14, 0, -2.30)], 0.012, steel_m)
        stroke(bag_pivot, [(0, 0, -2.00), (0, s * 0.14, -2.30)], 0.012, steel_m)
    # Heavy leather bag body (z from -2.28 to -3.62 -> world z 2.07 down to 0.73, center at 1.40m!)
    loft(bag_pivot, "HeavyBag", [
        (-3.62, 0.14, 0.14, 0),
        (-3.52, 0.21, 0.21, 0),
        (-2.95, 0.22, 0.22, 0),
        (-2.36, 0.21, 0.21, 0),
        (-2.26, 0.14, 0.14, 0),
    ], bag_m, 0.0030, n=28)
    # White & black athletic tape stripes around bag
    loft(bag_pivot, "BagStripe", [(-2.62, 0.224, 0.224, 0), (-2.48, 0.224, 0.224, 0)], cel("EAE0D2", "B8A89A", 0.2, None), 0.0018, n=28)

    # Warm golden dawn lighting + cool fill
    _point_light(parent, "GymDawnKey", (-1.4, 3.2, 3.2), 420, "FFBA70", 0.55)
    _point_light(parent, "GymEdison", (-0.7, 1.1, 2.9), 180, "FFD99A", 0.25)
    _point_light(parent, "GymFill", (2.2, -1.6, 1.8), 85, "8CA8D4", 0.65)

    # Warm dawn dust atmosphere
    atmosphere(parent, (0, 0.8, 2.2), (8.2, 8.8, 4.6), "684836", 0.018)
    return bag_pivot


def build_underpass(parent):
    """Set 3 (origin 200,0,0): Midnight concrete underpass with massive pillars, crimson neon BAR sign, fog & rim lighting."""
    _make_skyline_picture(parent, "UnderpassHorizon", (0, 24.0, 5.0), 28.0, 16.0,
                          "0B121E", "152236", "2E1D2B", "E84A4A", seed=303)

    asphalt = cel("181F2D", "0E131D", 0.24, "5A86A8", 0.09)
    pillar_m = cel("32394A", "1A1E2B", 0.22, "FF9E7A", 0.09)
    girder_m = cel("252A38", "131620", 0.24, None)
    neon_red = flat("FF3B47")
    neon_amb = flat("FFBD66")

    # Wet asphalt road + crimson/amber puddle reflection streaks
    box(parent, (0, 7.0, -0.05), (10.5, 30.0, 0.10), asphalt, name="UnderpassRoad")
    for px, py, pw, pl, col in [
        ( 0.00, 1.5, 1.40, 3.8, "5C2434"),
        (-0.85, 5.2, 0.90, 3.2, "2D4A64"),
        ( 0.65, 7.8, 1.15, 3.6, "752635"),
        (-0.20, 11.2, 1.60, 4.0, "663A38"),
    ]:
        box(parent, (px, py, 0.004), (pw, pl, 0.006), flat(col), name="NeonPuddle")

    # Massive ribbed concrete pillars lining both sides
    for s in (-1, 1):
        box(parent, (s * 4.4, 7.0, 0.10), (1.8, 30.0, 0.20), girder_m, line=0.004, name=f"Walkway_{s}")
        for py in (-1.5, 2.5, 6.5, 10.5, 14.5):
            box(parent, (s * 3.1, py, 2.65), (0.85, 0.85, 5.30), pillar_m, bevel=0.03, line=0.005, name=f"Pillar_{s}_{py}")
            # Pillar capital & base plinth
            box(parent, (s * 3.1, py, 0.28), (1.02, 1.02, 0.56), girder_m, bevel=0.02, line=0.004, name=f"Plinth_{s}_{py}")
            box(parent, (s * 3.1, py, 4.95), (1.10, 1.10, 0.55), girder_m, bevel=0.02, line=0.004, name=f"Cap_{s}_{py}")
        # Steel street bollards
        for by in (0.5, 4.5, 8.5):
            loft(parent, f"Bollard_{s}_{by}", [(0, 0.09, 0.09, 0), (0.78, 0.08, 0.08, 0), (0.84, 0.03, 0.03, 0)],
                 cel("2B303E", "151822", 0.22, "FF9E7A", 0.10), 0.003, n=14, pt=(s * 2.25, by, 0))

    # Overhead underpass concrete deck & cross-girders
    box(parent, (0, 7.0, 5.45), (11.0, 30.0, 0.65), girder_m, name="OverpassDeck")
    for gy in (-1.5, 2.5, 6.5, 10.5, 14.5):
        box(parent, (0, gy, 4.95), (9.0, 0.55, 0.52), pillar_m, line=0.004, name=f"Girder_{gy}")

    # Rear brick abutment wall with glowing crimson 3D neon "BAR" sign (at y=13.2)
    box(parent, (0, 13.8, 2.6), (7.6, 0.6, 5.2), cel("3A242E", "1C111A", 0.22, None), line=0.005, name="RearWall")
    box(parent, (0, 13.42, 3.15), (2.75, 0.16, 1.05), cel("181622", "0D0C14", 0.24, None), bevel=0.02, line=0.004, name="NeonSignBox")
    # Neon tube border
    stroke(parent, [(-1.28, 13.30, 2.70), (1.28, 13.30, 2.70), (1.28, 13.30, 3.60), (-1.28, 13.30, 3.60), (-1.28, 13.30, 2.70)], 0.022, neon_red, steps=1)
    # Bold geometric neon letters "B A R"
    # B
    stroke(parent, [(-0.88, 13.28, 2.86), (-0.88, 13.28, 3.44), (-0.54, 13.28, 3.44), (-0.48, 13.28, 3.22), (-0.84, 13.28, 3.15)], 0.026, neon_red, steps=1)
    stroke(parent, [(-0.84, 13.28, 3.15), (-0.46, 13.28, 3.06), (-0.52, 13.28, 2.86), (-0.88, 13.28, 2.86)], 0.026, neon_red, steps=1)
    # A
    stroke(parent, [(-0.22, 13.28, 2.86), (0.00, 13.28, 3.44), (0.22, 13.28, 2.86)], 0.026, neon_red, steps=1)
    stroke(parent, [(-0.14, 13.28, 3.08), (0.14, 13.28, 3.08)], 0.024, neon_red, steps=1)
    # R
    stroke(parent, [(0.48, 13.28, 2.86), (0.48, 13.28, 3.44), (0.84, 13.28, 3.44), (0.84, 13.28, 3.16), (0.48, 13.28, 3.16)], 0.026, neon_red, steps=1)
    stroke(parent, [(0.62, 13.28, 3.16), (0.88, 13.28, 2.86)], 0.026, neon_red, steps=1)

    # Overhead amber tunnel fixture
    box(parent, (0, 6.5, 4.62), (1.35, 0.24, 0.12), neon_amb, name="TunnelLamp")

    # Dramatic noir lighting: crimson neon backlight + amber rim + cold teal fill
    _point_light(parent, "UnderpassCrimson", (0.0, 12.2, 3.0), 520, "FF4452", 0.55)
    _point_light(parent, "UnderpassAmberRim", (0.0, 6.5, 4.3), 310, "FFC278", 0.45)
    _point_light(parent, "UnderpassTealFill", (-1.8, 1.5, 2.2), 115, "5A94B8", 0.65)
    _point_light(parent, "UnderpassFrontKey", (0.6, 5.2, 1.9), 95, "FFD4A6", 0.50)

    # Cold noir fog volume
    atmosphere(parent, (0, 6.8, 2.5), (9.5, 26.0, 5.5), "1C2E42", 0.028)
