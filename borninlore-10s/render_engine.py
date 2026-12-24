"""CLI renderer for the Born in Lore 3D Graphic-Novel Engine (Blender 5.3 EEVEE)."""
import sys
import argparse
import importlib.util
from pathlib import Path
import bpy

ENGINE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(ENGINE_DIR))
import engine as E


def main():
    p = argparse.ArgumentParser()
    p.add_argument("out", type=Path)
    p.add_argument("--scene", type=Path, default=ENGINE_DIR / "scene_borninlore.py")
    p.add_argument("--length", type=int, default=240)
    p.add_argument("--fps", type=int, default=24)
    p.add_argument("--width", type=int, default=1920)
    p.add_argument("--height", type=int, default=1080)
    p.add_argument("--span", type=int, nargs=2)
    p.add_argument("--sample", type=int, nargs="+")
    p.add_argument("--preview", action="store_true")
    args = p.parse_args()

    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    s = E.setup(out, length=args.length, res=(args.width, args.height), fps=args.fps)

    spec = importlib.util.spec_from_file_location("scene_mod", args.scene.resolve())
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.stage(False)
    s.frame_set(1)

    if args.preview:
        s.render.resolution_percentage = 50
        s.eevee.taa_render_samples = 4

    folder = out / ("samples" if args.sample else "frames")
    folder.mkdir(exist_ok=True)

    if args.sample:
        for i in args.sample:
            s.frame_set(i + 1)
            s.render.filepath = str(folder / f"{i:04d}.png")
            bpy.ops.render.render(write_still=True)
    else:
        s.render.filepath = str(folder / "####")
        if args.span:
            s.frame_start, s.frame_end = args.span[0] + 1, args.span[1] + 1
        bpy.ops.render.render(animation=True)


if __name__ == "__main__":
    main()
