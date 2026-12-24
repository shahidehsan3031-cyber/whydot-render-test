"""CLI renderer for OneLuckyBloke 3D Cel-Shaded Engine (Blender 5.3 EEVEE)."""
import argparse
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import bpy
from olb_scene import build_scene


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--out", required=True, help="Output directory for PNG frames")
    p.add_argument("--font", required=True, help="Path to Anton TTF font for crisp 3D signage")
    p.add_argument("--span", nargs=2, type=int, help="Render inclusive 0-based frame span [start end]")
    p.add_argument("--frames", nargs="+", type=int, help="Render specific 0-based frame indices (for preview QA)")
    args = p.parse_args()

    out_dir = Path(args.out)
    frames_dir = out_dir / "frames"
    tex_dir = out_dir / "textures"
    frames_dir.mkdir(parents=True, exist_ok=True)

    S = build_scene(tex_dir, args.font)

    if args.frames is not None:
        todo = args.frames
    elif args.span is not None:
        todo = list(range(args.span[0], args.span[1] + 1))
    else:
        todo = list(range(0, S.frame_end))

    for f0 in todo:
        S.frame_set(f0 + 1)
        # Switch active camera if marker exists at or before f0+1
        active_cam = None
        best_f = -1
        for m in S.timeline_markers:
            if m.camera and m.frame <= f0 + 1 and m.frame >= best_f:
                best_f = m.frame
                active_cam = m.camera
        if active_cam:
            S.camera = active_cam
        S.render.filepath = str(frames_dir / f"frame_{f0:04d}.png")
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED frame_{f0:04d}.png (cam={S.camera.name})", flush=True)


if __name__ == "__main__":
    main()
