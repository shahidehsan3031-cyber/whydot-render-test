"""'The Debt' — 20.0s (600 frames @ 30fps) Zelva Studio 3-Act Animated Short."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))

import studio as st
from studio import *
from cast import build_actor, reach, fist_pose
from sets import build_alley, build_gym, build_underpass

BATCH = True


def _walk_cycle(root, hip, chest, start_f, end_f, y0, y1, x0=0.0, x1=0.0, rot_z=180, step_frames=14, z_base=0.90):
    """Animate a grounded stride cycle with hip bob, torso counter-twist, and leg swing."""
    n_steps = max(2, int((end_f - start_f) / step_frames) + 1)
    for i in range(n_steps + 1):
        f = min(end_f, start_f + i * step_frames)
        t = (f - start_f) / max(1, end_f - start_f)
        phase = i * pi
        x = x0 + (x1 - x0) * t + 0.025 * sin(phase)
        y = y0 + (y1 - y0) * t
        z = z_base - 0.018 * abs(sin(phase))
        key(root, f, p=(x, y, z), r=(0, 0, rot_z))
        key(chest, f, r=(4, 2.5 * sin(phase), 5 * cos(phase)))
        for s in (-1, 1):
            th = next(o for o in hip.children if o.name.startswith(f"Thigh_{s}"))
            kn = next(o for o in th.children if o.name.startswith(f"Knee_{s}"))
            ua = next(o for o in chest.children if o.name.startswith(f"Upper arm_{s}"))
            el = next(o for o in ua.children if o.name.startswith(f"Elbow_{s}"))
            sw = 24 * cos(phase) * s
            key(th, f, r=(sw, 0, 0))
            key(kn, f, r=(max(0, -sw * 0.9) + 8, 0, 0))
            key(ua, f, r=(-sw * 0.65, -s * 8, 0))
            key(el, f, r=(-18, 0, 0))


def _set_guard(chest, frame, forward=0.32, height=1.32, spread=0.16, lean=0.0):
    """Pose both arms into a compact boxing guard in world space."""
    w = chest.matrix_world
    for s in (-1, 1):
        tgt = w @ V((s * spread, -forward - (0.06 if s < 0 else 0.0), 0.36 + (0.03 if s < 0 else -0.02)))
        pole = w @ V((s * (spread + 0.22), -0.08, 0.16))
        reach(chest, s, tgt, pole, frame, hand_angles=(-20, 0, s * 18), curl=1.0)


def stage(empty=False):
    # Three distinct sets spaced 100m apart along X
    alley = ob("01 | Rain-Slick Alley", pt=(0, 0, 0))
    gym = ob("02 | Dawn Boxing Basement", pt=(100, 0, 0))
    underpass = ob("03 | Midnight Underpass", pt=(200, 0, 0))

    build_alley(alley)
    bag_pivot = build_gym(gym)
    build_underpass(underpass)

    # =========================================================================
    # ACT 1: THE AMBUSH & AFTERMATH (Frames 0 - 179, 0.0 - 6.0s)
    # =========================================================================
    if not empty:
        # --- Shot 1 (f0-f89): Ambush ---
        s1 = ob("Shot1_Cast", alley)
        m1, m1_hip, m1_ch, m1_hd = build_actor(
            s1, "Marcus_Act1", "marcus", state="alley",
            face_cues=[(0, "alert"), (26, "shock"), (66, "wince")],
            archive="Marcus_Act1_Atlas",
        )
        b1, b1_hip, b1_ch, b1_hd = build_actor(s1, "Bruiser_Act1", "bruiser", face_look="sneer")
        l1, l1_hip, l1_ch, l1_hd = build_actor(s1, "Leader_Act1", "leader", face_look="sneer")
        k1, k1_hip, k1_ch, k1_hd = build_actor(s1, "Lookout_Act1", "lookout", face_look="sneer")

        # Marcus turns in alarm, tries to raise hands, gets hit at f68, reels down
        motion(m1, (0, (0.0, 1.0, 0.90), (0, 0, 0)), (52, (0.0, 1.0, 0.90), (0, 0, 6)),
               (67, (0.0, 1.0, 0.90), (0, 0, 12)), (74, (0.18, 1.18, 0.80), (-18, 16, 26)),
               (89, (0.34, 1.38, 0.44), (-64, 24, 38)))
        motion(m1_ch, (0, None, (0, 0, 0)), (30, None, (-4, 0, -14)), (56, None, (-6, 0, 12)),
               (67, None, (-4, 0, 18)), (75, None, (-22, 14, 32)), (89, None, (-28, 18, 36)))
        motion(m1_hd, (0, None, (2, 0, -18)), (18, None, (0, 0, 8)), (32, None, (-4, -3, 26)),
               (56, None, (-6, 2, -20)), (67, None, (-2, 0, 22)), (73, None, (-18, 18, -32)), (89, None, (-22, 20, -28)))

        # Marcus arms: relaxed -> defensive raise -> thrown back on hit
        for f in (0, 28, 52, 66, 75, 89):
            bpy.context.scene.frame_set(f + 1)
            w = m1_ch.matrix_world
            if f < 30:
                reach(m1_ch, -1, w @ V((-0.26, -0.05, -0.08)), w @ V((-0.36, 0.12, 0.16)), f, curl=0.2)
                reach(m1_ch,  1, w @ V(( 0.26, -0.05, -0.08)), w @ V(( 0.36, 0.12, 0.16)), f, curl=0.2)
            elif f < 70:
                reach(m1_ch, -1, w @ V((-0.20, -0.34, 0.36)), w @ V((-0.44, -0.08, 0.16)), f, curl=0.5)
                reach(m1_ch,  1, w @ V(( 0.22, -0.32, 0.32)), w @ V(( 0.44, -0.08, 0.14)), f, curl=0.5)
            else:
                reach(m1_ch, -1, w @ V((-0.42, -0.22, 0.42)), w @ V((-0.52, 0.08, 0.22)), f, curl=0.2)
                reach(m1_ch,  1, w @ V(( 0.44, -0.18, 0.36)), w @ V(( 0.54, 0.08, 0.18)), f, curl=0.2)

        # Bruiser steps in from left-front and throws devastating right hook at f68!
        motion(b1, (0, (-1.15, 0.10, 0.92), (0, 0, 126)), (46, (-0.72, 0.42, 0.92), (0, 0, 128)),
               (60, (-0.56, 0.54, 0.92), (0, 0, 115)), (68, (-0.48, 0.62, 0.92), (0, 0, 144)),
               (89, (-0.56, 0.56, 0.92), (0, 0, 138)))
        motion(b1_ch, (0, None, (6, 0, 0)), (58, None, (8, 0, -28)), (68, None, (12, 0, 34)), (89, None, (10, 0, 18)))
        for f, r_tgt, r_pole in [
            (0,  (-0.55, 0.25, 1.15), (-1.10, 0.05, 1.20)),
            (46, (-0.42, 0.52, 1.28), (-0.98, 0.25, 1.22)),
            (58, (-1.05, 0.18, 1.38), (-1.22, 0.02, 1.30)),  # big wind-up
            (68, (-0.04, 0.96, 1.48), (-0.55, 0.35, 1.42)),  # IMPACT on Marcus's cheek!
            (76, ( 0.18, 1.04, 1.44), (-0.38, 0.48, 1.38)),  # follow-through
            (89, (-0.35, 0.65, 1.22), (-0.82, 0.32, 1.20)),
        ]:
            bpy.context.scene.frame_set(f + 1)
            reach(b1_ch, 1, alley.matrix_world @ V(r_tgt), alley.matrix_world @ V(r_pole), f, curl=1.0)
            bw = b1_ch.matrix_world
            reach(b1_ch, -1, bw @ V((-0.24, -0.24, 0.24)), bw @ V((-0.44, 0.04, 0.12)), f, curl=1.0)

        # Leader closes in from right-front, smirking; Lookout blocks behind
        motion(l1, (0, (1.15, 0.05, 0.95), (0, 0, -128)), (56, (0.76, 0.42, 0.95), (0, 0, -124)),
               (89, (0.64, 0.58, 0.95), (0, 0, -135)))
        motion(l1_ch, (0, None, (4, 0, 0)), (68, None, (8, 0, -10)), (89, None, (12, 0, -6)))
        motion(k1, (0, (0.42, 2.35, 0.82), (0, 0, -14)), (60, (0.36, 1.95, 0.82), (0, 0, -10)),
               (89, (0.32, 1.85, 0.82), (0, 0, -12)))
        for actor_ch in (l1_ch, k1_ch):
            bpy.context.scene.frame_set(1)
            aw = actor_ch.matrix_world
            reach(actor_ch, -1, aw @ V((-0.24, -0.20, 0.18)), aw @ V((-0.42, 0.05, 0.12)), 0, curl=0.9)
            reach(actor_ch,  1, aw @ V(( 0.24, -0.20, 0.18)), aw @ V(( 0.42, 0.05, 0.12)), 0, curl=0.9)

        # Park Shot 1 cast off at f90
        key(s1, 89, s=1); key(s1, 90, s=0)

        # --- Shot 2 (f90-f179): Left Broken on Concrete ---
        s2 = ob("Shot2_Cast", alley)
        key(s2, 89, s=0); key(s2, 90, s=1); key(s2, 179, s=1); key(s2, 180, s=0)

        m2, m2_hip, m2_ch, m2_hd = build_actor(
            s2, "Marcus_Down", "marcus", state="alley",
            face_cues=[(90, "bruised_shut"), (154, "bruised_open")],
            archive="Marcus_Down_Atlas",
        )
        # Lying battered on the wet asphalt, torso angled slightly toward camera, right arm extended in foreground
        # Sitting/slumped battered against the wet alley concrete so bruised face & foreground fist read clearly!
        key(m2, 90, p=(0.04, 1.15, 0.20), r=(-42, 10, -14))
        key(m2, 179, p=(0.04, 1.15, 0.20), r=(-42, 10, -14))
        motion(m2_ch, (90, None, (-18, 8, 6)), (146, None, (-18, 8, 6)), (160, None, (-8, 4, 2)), (179, None, (-6, 2, 0)))
        motion(m2_hd, (90, None, (22, -8, 10)), (148, None, (22, -8, 10)),
               (158, None, (36, -2, 6)), (179, None, (38, 0, 4)))
        # Foreground hand rests open on wet concrete, then CLENCHES into a tight fist at f148-154!
        for f, curl_v in [(90, 0.12), (142, 0.15), (150, 1.0), (179, 1.0)]:
            bpy.context.scene.frame_set(f + 1)
            reach(m2_ch, -1, alley.matrix_world @ V((-0.26, 0.42, 0.10)),
                  alley.matrix_world @ V((-0.52, 0.78, 0.32)), f, hand_angles=(65, 0, 14), curl=curl_v)
            reach(m2_ch,  1, alley.matrix_world @ V(( 0.36, 0.85, 0.14)),
                  alley.matrix_world @ V(( 0.56, 1.05, 0.34)), f, curl=0.4)

        # Three strangers walking away down the misty alley
        b2, b2_hip, b2_ch, _ = build_actor(s2, "Bruiser_Leave", "bruiser", face_look="sneer")
        l2, l2_hip, l2_ch, _ = build_actor(s2, "Leader_Leave", "leader", face_look="sneer")
        k2, k2_hip, k2_ch, _ = build_actor(s2, "Lookout_Leave", "lookout", face_look="sneer")
        _walk_cycle(l2, l2_hip, l2_ch, 90, 179, 3.1, 7.6, x0=0.05, x1=0.0, rot_z=180, step_frames=14, z_base=0.95)
        _walk_cycle(b2, b2_hip, b2_ch, 90, 179, 3.6, 8.1, x0=-0.62, x1=-0.55, rot_z=180, step_frames=15, z_base=0.92)
        _walk_cycle(k2, k2_hip, k2_ch, 90, 179, 2.7, 7.0, x0=0.62, x1=0.52, rot_z=180, step_frames=13, z_base=0.82)

    # Cameras for Act 1
    camera("01 | Alley Ambush", alley, 0, [
        ( 0, (-0.18, -0.35, 1.56), ( 0.00, 1.00, 1.52), 0.62, -3),
        (26, ( 0.14, -0.42, 1.54), ( 0.00, 1.00, 1.52), 0.68,  2),
        (54, (-0.36, -1.58, 1.46), ( 0.00, 0.92, 1.38), 1.88, -5),
        (68, (-0.18, -1.65, 1.44), (-0.06, 0.92, 1.42), 1.98, 9),
        (89, (-0.42, -1.72, 1.12), ( 0.12, 1.12, 0.92), 1.98, -8),
    ], stop=3.4)

    camera("02 | Broken Concrete", alley, 90, [
        ( 90, ( 0.26, -1.10, 0.52), ( 0.02, 1.25, 0.54), 1.32, -3),
        (138, (-0.12, -0.45, 0.56), ( 0.04, 1.15, 0.54), 0.88, -1),
        (156, (-0.08, -0.15, 0.62), ( 0.04, 1.18, 0.58), 0.62,  0),
        (179, (-0.06, -0.08, 0.62), ( 0.04, 1.18, 0.58), 0.58,  0),
    ], stop=5.6)

    # =========================================================================
    # ACT 2: DAWN TRAINING MONTAGE (Frames 180 - 344, 6.0 - 11.47s)
    # =========================================================================
    if not empty:
        # --- Shot 3 (f180-f244): Dawn Rise into Boxer Stance ---
        s3 = ob("Shot3_Cast", gym)
        key(s3, 179, s=0); key(s3, 180, s=1); key(s3, 244, s=1); key(s3, 245, s=0)

        m3, m3_hip, m3_ch, m3_hd = build_actor(
            s3, "Marcus_GymRise", "marcus", state="gym",
            face_look="grit",
        )
        # Rises from low athletic crouch into commanding boxer stance facing -Y toward dawn camera
        motion(m3, (180, (0.0, -0.15, 0.54), (0, 0, -18)), (214, (0.0, -0.15, 0.90), (0, 0, -14)),
               (244, (0.0, -0.15, 0.90), (0, 0, -10)))
        motion(m3_ch, (180, None, (26, 0, 0)), (214, None, (6, 0, 12)), (244, None, (4, 0, 16)))
        motion(m3_hd, (180, None, (-18, 0, 8)), (214, None, (-4, 0, -8)), (244, None, (-2, 0, -10)))
        for s in (-1, 1):
            th = next(o for o in m3_hip.children if o.name.startswith(f"Thigh_{s}"))
            kn = next(o for o in th.children if o.name.startswith(f"Knee_{s}"))
            key(th, 180, r=(-62 if s < 0 else -42, 0, 0))
            key(kn, 180, r=(98 if s < 0 else 72, 0, 0))
            key(th, 214, r=(-14 if s < 0 else 12, 0, 0))
            key(kn, 214, r=(16, 0, 0))
            key(th, 244, r=(-14 if s < 0 else 12, 0, 0))
            key(kn, 244, r=(16, 0, 0))
        for f in (180, 200, 216, 232, 244):
            bpy.context.scene.frame_set(f + 1)
            if f < 202:
                # Hands braced low / pushing up
                reach(m3_ch, -1, gym.matrix_world @ V((-0.26, -0.42, 0.45)), gym.matrix_world @ V((-0.55, -0.15, 0.72)), f, curl=1.0)
                reach(m3_ch,  1, gym.matrix_world @ V(( 0.26, -0.42, 0.45)), gym.matrix_world @ V(( 0.55, -0.15, 0.72)), f, curl=1.0)
            else:
                _set_guard(m3_ch, f)

        # --- Shot 4 (f245-f344): Heavy Bag 4-Punch Combo ---
        s4 = ob("Shot4_Cast", gym)
        key(s4, 244, s=0); key(s4, 245, s=1); key(s4, 344, s=1); key(s4, 345, s=0)

        m4, m4_hip, m4_ch, m4_hd = build_actor(
            s4, "Marcus_GymBag", "marcus", state="gym",
            face_cues=[(245, "grit"), (258, "strain"), (328, "focus_sweat")],
            archive="Marcus_Gym_Atlas",
        )
        # Positioned facing +Y (rot_z=180) right in front of the crimson heavy bag at (0, 0.85)
        motion(m4, (245, (0.0, 0.18, 0.90), (0, 0, 170)), (260, (0.0, 0.24, 0.90), (0, 0, 162)),
               (280, (0.0, 0.26, 0.90), (0, 0, 192)), (300, (0.0, 0.24, 0.90), (0, 0, 158)),
               (322, (0.0, 0.28, 0.90), (0, 0, 198)), (336, (0.0, 0.22, 0.90), (0, 0, 174)),
               (344, (0.0, 0.22, 0.90), (0, 0, 174)))
        motion(m4_ch, (245, None, (8, 0, 0)), (260, None, (10, 0, -24)), (280, None, (12, 0, 28)),
               (300, None, (12, 0, -30)), (322, None, (16, 0, 36)), (336, None, (6, 0, -8)), (344, None, (6, 0, -8)))
        motion(m4_hd, (245, None, (-4, 0, 0)), (260, None, (-6, 0, 18)), (280, None, (-6, 0, -20)),
               (300, None, (-8, 0, 22)), (322, None, (-10, 0, -24)), (336, None, (-2, 0, 6)))

        # Athletic boxer leg stance
        for s in (-1, 1):
            th = next(o for o in m4_hip.children if o.name.startswith(f"Thigh_{s}"))
            kn = next(o for o in th.children if o.name.startswith(f"Knee_{s}"))
            key(th, 245, r=(-16 if s < 0 else 18, 0, 0))
            key(kn, 245, r=(20, 0, 0))

        # 4-punch IK targets landing directly on the heavy bag front face (0, 0.63, 1.42)
        bag_hit = gym.matrix_world @ V((0.0, 0.64, 1.40))
        punch_frames = [
            # (frame, active_side, left_target_offset, right_target_offset)
            (245,  0),
            (254, -1), (260, -2), (268,  0),  # Left Jab impact at f260
            (273,  1), (280,  2), (288,  0),  # Right Cross impact at f280
            (293, -1), (300, -2), (309,  0),  # Left Hook impact at f300
            (314,  1), (322,  2), (330,  0),  # Heavy Right Overhand at f322
            (336, -3), (344, -3),             # Left hand catches bag dead-stop!
        ]
        for f, code in punch_frames:
            bpy.context.scene.frame_set(f + 1)
            w = m4_ch.matrix_world
            if code == 0:
                _set_guard(m4_ch, f)
            elif code == -1:  # Left windup
                reach(m4_ch, -1, w @ V((-0.24, -0.22, 0.34)), w @ V((-0.46, 0.04, 0.16)), f, curl=1.0)
                reach(m4_ch,  1, w @ V(( 0.18, -0.30, 0.38)), w @ V(( 0.42, -0.05, 0.18)), f, curl=1.0)
            elif code == -2:  # Left IMPACT on bag
                reach(m4_ch, -1, bag_hit + V((-0.04, 0, 0.02)), gym.matrix_world @ V((-0.45, 0.32, 1.32)), f, curl=1.0)
                reach(m4_ch,  1, w @ V(( 0.18, -0.28, 0.38)), w @ V(( 0.42, -0.04, 0.18)), f, curl=1.0)
            elif code == 1:   # Right windup
                reach(m4_ch, -1, w @ V((-0.18, -0.30, 0.38)), w @ V((-0.42, -0.05, 0.18)), f, curl=1.0)
                reach(m4_ch,  1, w @ V(( 0.28, -0.18, 0.34)), w @ V(( 0.48, 0.08, 0.18)), f, curl=1.0)
            elif code == 2:   # Right IMPACT on bag
                reach(m4_ch, -1, w @ V((-0.18, -0.28, 0.38)), w @ V((-0.42, -0.04, 0.18)), f, curl=1.0)
                reach(m4_ch,  1, bag_hit + V(( 0.04, 0.04, 0.00)), gym.matrix_world @ V(( 0.46, 0.34, 1.34)), f, curl=1.0)
            elif code == -3:  # Catch bag dead-stop
                reach(m4_ch, -1, bag_hit + V((-0.06, -0.02, 0.04)), gym.matrix_world @ V((-0.42, 0.28, 1.26)), f, curl=0.25)
                reach(m4_ch,  1, w @ V(( 0.22, -0.22, 0.20)), w @ V(( 0.44, 0.02, 0.12)), f, curl=0.85)

        # Heavy Bag realistic recoil & swing physics synchronized to punch impacts!
        motion(bag_pivot,
               (245, None, (0, 0, 0)),
               (259, None, (0, 0, 0)),
               (264, None, (19, 6, 0)),
               (273, None, (-8, -3, 0)),
               (279, None, (4, 1, 0)),
               (285, None, (26, -8, 0)),
               (294, None, (-12, 4, 0)),
               (299, None, (3, -2, 0)),
               (305, None, (24, 12, 0)),
               (315, None, (-14, -5, 0)),
               (321, None, (2, 1, 0)),
               (328, None, (34, -10, 0)),
               (336, None, (4, 0, 0)),   # caught dead-stop!
               (344, None, (2, 0, 0)))

    # Cameras for Act 2
    camera("03 | Dawn Rise", gym, 180, [
        (180, (-1.18, -1.28, 0.56), (0.0, -0.15, 0.90), 1.12, -5),
        (214, (-0.64, -1.58, 1.38), (0.0, -0.15, 1.36), 1.22,  2),
        (244, (-0.34, -1.32, 1.44), (0.0, -0.15, 1.42), 0.92,  0),
    ], stop=3.6)

    camera("04 | Heavy Bag", gym, 245, [
        (245, (1.48, 0.36, 1.18), (0.0, 0.44, 1.32), 1.68, -4),
        (280, (1.26, 0.92, 1.32), (0.0, 0.44, 1.36), 1.48,  5),
        (314, (1.08, 1.34, 1.42), (0.0, 0.38, 1.38), 1.36, -6),
        (323, (1.16, 1.26, 1.38), (0.0, 0.44, 1.40), 1.28,  9),
        (344, (0.98, 1.46, 1.46), (0.0, 0.40, 1.42), 1.18,  0),
    ], stop=4.0)

    # =========================================================================
    # ACT 3: THE HUNT & PAYOFF (Frames 345 - 599, 11.5 - 20.0s)
    # =========================================================================
    if not empty:
        # --- Shot 5 (f345-f429): The Hunter Emerges ---
        s5 = ob("Shot5_Cast", underpass)
        key(s5, 344, s=0); key(s5, 345, s=1); key(s5, 429, s=1); key(s5, 430, s=0)

        m5, m5_hip, m5_ch, m5_hd = build_actor(
            s5, "Marcus_HuntWalk", "marcus", state="hunt",
            face_look="cold_hunt",
        )
        _walk_cycle(m5, m5_hip, m5_ch, 345, 429, 1.2, 4.6, x0=0.0, x1=0.0, rot_z=180, step_frames=14, z_base=0.90)
        motion(m5_hd, (345, None, (-4, 0, 0)), (395, None, (-2, 0, -6)), (429, None, (-2, 0, -14)))

        # --- Shot 6 & 7 (f430-f599): Cornered & Final Strike ---
        s6 = ob("Shot6_Cast", underpass)
        key(s6, 429, s=0); key(s6, 430, s=1)

        m6, m6_hip, m6_ch, m6_hd = build_actor(
            s6, "Marcus_Hunter", "marcus", state="hunt",
            face_cues=[(430, "cold_hunt"), (515, "locked")],
            archive="Marcus_Hunt_Atlas",
        )
        l6, l6_hip, l6_ch, l6_hd = build_actor(
            s6, "Leader_Cornered", "leader",
            face_cues=[(430, "sneer"), (458, "panic")],
            archive="Leader_Act3_Atlas",
        )
        b6, b6_hip, b6_ch, b6_hd = build_actor(s6, "Bruiser_Cornered", "bruiser", face_look="panic")
        k6, k6_hip, k6_ch, k6_hd = build_actor(s6, "Lookout_Cornered", "lookout", face_look="panic")

        # Marcus strides up to block the underpass (f430-514), holds locked eyes (f515-540), lunges for knockout at f556!
        _walk_cycle(m6, m6_hip, m6_ch, 430, 505, 6.2, 8.2, x0=0.0, x1=0.0, rot_z=180, step_frames=15, z_base=0.90)
        motion(m6, (506, (0.0, 8.2, 0.90), (0, 0, 180)),
               (540, (0.0, 8.35, 0.90), (0, 0, 174)),
               (556, (0.0, 9.35, 0.90), (0, 0, 198)),  # decisive knockout lunge!
               (572, (0.0, 9.45, 0.90), (0, 0, 180)),
               (599, (0.0, 9.45, 0.90), (0, 0, 180)))
        motion(m6_ch, (506, None, (4, 0, 0)), (542, None, (8, 0, -24)),
               (556, None, (14, 0, 38)), (574, None, (3, 0, 0)), (599, None, (2, 0, 0)))
        motion(m6_hd, (506, None, (-4, 0, 0)), (538, None, (-6, 0, 8)),
               (556, None, (-4, 0, -18)), (575, None, (-3, 0, 0)), (599, None, (-2, 0, 0)))

        # Marcus knockout right cross IK at f556, then arms settle cleanly at sides for lone silhouette
        for f, mode in [(430, "ready"), (468, "ready"), (505, "ready"), (515, "ready"), (542, "windup"), (556, "strike"), (574, "stand"), (599, "stand")]:
            bpy.context.scene.frame_set(f + 1)
            w = m6_ch.matrix_world
            if mode == "ready":
                reach(m6_ch, -1, w @ V((-0.26, -0.10, -0.06)), w @ V((-0.40, 0.08, 0.14)), f, curl=1.0)
                reach(m6_ch,  1, w @ V(( 0.26, -0.10, -0.06)), w @ V(( 0.40, 0.08, 0.14)), f, curl=1.0)
            elif mode == "windup":
                reach(m6_ch, -1, w @ V((-0.20, -0.32, 0.34)), w @ V((-0.44, -0.04, 0.16)), f, curl=1.0)
                reach(m6_ch,  1, w @ V(( 0.32, -0.14, 0.32)), w @ V(( 0.52,  0.10, 0.16)), f, curl=1.0)
            elif mode == "strike":
                reach(m6_ch, -1, w @ V((-0.20, -0.26, 0.34)), w @ V((-0.42, -0.02, 0.16)), f, curl=1.0)
                reach(m6_ch,  1, underpass.matrix_world @ V((0.02, 10.05, 1.52)),
                      underpass.matrix_world @ V((0.52, 9.65, 1.44)), f, curl=1.0)
            else:
                reach(m6_ch, -1, w @ V((-0.27, -0.06, -0.10)), w @ V((-0.38, 0.10, 0.12)), f, curl=0.9)
                reach(m6_ch,  1, w @ V(( 0.27, -0.06, -0.10)), w @ V(( 0.38, 0.10, 0.12)), f, curl=0.9)

        # Strangers under the crimson neon: relaxed -> freeze & spin in panic (f452-476) -> knocked down at f556!
        motion(l6, (430, (0.05, 10.25, 0.95), (0, 0, 140)), (452, (0.05, 10.25, 0.95), (0, 0, 140)),
               (472, (0.05, 10.35, 0.95), (0, 0, 4)), (515, (0.05, 10.45, 0.95), (0, 0, 0)),
               (555, (0.05, 10.45, 0.95), (0, 0, 0)), (566, (0.35, 11.15, 0.42), (72, -18, 24)),
               (599, (0.42, 11.30, 0.18), (86, -22, 30)))
        motion(b6, (430, (-0.64, 10.15, 0.92), (0, 0, -110)), (455, (-0.64, 10.15, 0.92), (0, 0, -110)),
               (476, (-0.60, 10.20, 0.92), (0, 0, -16)), (555, (-0.60, 10.20, 0.92), (0, 0, -16)),
               (568, (-1.15, 10.95, 0.26), (78, 24, -40)), (599, (-1.20, 11.05, 0.18), (85, 28, -44)))
        motion(k6, (430, (0.64, 10.20, 0.82), (0, 0, 115)), (454, (0.64, 10.20, 0.82), (0, 0, 115)),
               (478, (0.66, 10.45, 0.82), (0, 0, 20)), (555, (0.68, 10.55, 0.82), (0, 0, 20)),
               (572, (1.35, 11.35, 0.24), (80, -20, 48)), (599, (1.42, 11.45, 0.18), (86, -22, 52)))

        # Strangers' defensive arms in Shot 6
        for f in (430, 475):
            bpy.context.scene.frame_set(f + 1)
            for ch in (l6_ch, b6_ch, k6_ch):
                cw = ch.matrix_world
                if f == 430:
                    reach(ch, -1, cw @ V((-0.24, -0.06, -0.06)), cw @ V((-0.38, 0.08, 0.14)), f, curl=0.3)
                    reach(ch,  1, cw @ V(( 0.24, -0.06, -0.06)), cw @ V(( 0.38, 0.08, 0.14)), f, curl=0.3)
                else:
                    reach(ch, -1, cw @ V((-0.18, -0.34, 0.36)), cw @ V((-0.44, -0.06, 0.16)), f, curl=0.9)
                    reach(ch,  1, cw @ V(( 0.18, -0.34, 0.36)), cw @ V(( 0.44, -0.06, 0.16)), f, curl=0.9)

    # Cameras for Act 3
    camera("05 | Underpass Stride", underpass, 345, [
        (345, (0.86, -0.25, 0.68), (0.0, 2.00, 1.08), 1.78, -3),
        (388, (1.38,  3.25, 1.38), (0.0, 2.85, 1.42), 1.36,  2),
        (429, (0.62,  5.62, 1.50), (0.0, 4.55, 1.50), 0.76,  0),
    ], stop=3.4)

    camera("06 | Cornered", underpass, 430, [
        (430, (-0.82, 4.90, 1.44), (0.0, 10.20, 1.44), 2.75, -2),
        (476, (-0.64, 5.95, 1.46), (0.0, 10.25, 1.46), 2.55,  2),
        (514, (-0.48, 6.75, 1.48), (0.0, 10.30, 1.48), 2.25,  0),
    ], stop=5.0)

    camera("07 | Final Strike", underpass, 515, [
        (515, ( 0.28,  9.45, 1.54), (0.0,  8.25, 1.52), 0.62, -2),
        (540, ( 0.14,  9.22, 1.54), (0.0,  8.35, 1.52), 0.54,  0),
        (556, ( 1.45,  9.65, 1.40), (0.0,  9.75, 1.44), 1.65, 10),
        (574, ( 0.00,  7.40, 1.28), (0.0,  9.80, 1.38), 2.25,  0),
        (599, ( 0.00,  7.10, 1.26), (0.0,  9.90, 1.36), 2.42,  0),
    ], stop=3.4)
