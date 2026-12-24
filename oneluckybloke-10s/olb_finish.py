"""Mastering script for OneLuckyBloke 10s 3D Cel-Shaded Engine output.

Composites 300 Blender 5.3 EEVEE PNG frames (1280x720, 30fps) with:
- Crisp diagonal cartoon rain streaks + brief ice-burst impact flash
- Animated top-left dark-navy HUD badge (2:15 AM | 42 LOOSE -> ticks to 36 LOOSE at t=7.90s)
- Synced bottom-center uppercase Anton captions with orange/yellow emphasis words
- Broadcast-mastered British VO + orchestral-pizzicato comedy score + frame-locked SFX (-14 LUFS)
"""
import argparse
import math
import subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, TOTAL_FRAMES = 1280, 720, 30, 300
WHITE  = (255, 255, 255, 255)
ORANGE = (242, 120, 61, 255)
YELLOW = (246, 201, 39, 255)

CUES = [
    (0.00, 0.54, [("SIX HUNGRY", WHITE)]),
    (0.54, 0.96, [("RAPTORS", ORANGE)]),
    (0.96, 1.56, [("CORNER HIM", WHITE)]),
    (1.66, 2.26, [("HE THINKS", WHITE)]),
    (2.26, 2.88, [("THEY'RE", WHITE), ("IN LINE", YELLOW)]),
    (3.00, 3.60, [("THE CLEVER ONE", WHITE)]),
    (3.60, 4.62, [("CLIMBS ON", WHITE), ("THE ROOF", ORANGE)]),
    (4.78, 5.56, [("WRONG", ORANGE), ("RED LEVER", WHITE)]),
    (5.78, 6.80, [("THREE TONS", YELLOW), ("OF ICE", WHITE)]),
    (7.92, 9.25, [("PROBLEM", WHITE), ("SOLVED", ORANGE)]),
]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--frames", required=True, help="Directory with frame_0000.png..frame_0299.png")
    p.add_argument("--audio", required=True, help="Path to mastered audio (wav or mp3)")
    p.add_argument("--anton", required=True, help="Path to Anton-Regular.ttf")
    p.add_argument("--barlow", required=True, help="Path to BarlowCondensed-Bold.ttf")
    p.add_argument("--out", required=True, help="Output MP4 path")
    p.add_argument("--sheet", required=True, help="Output QA contact sheet JPG path")
    args = p.parse_args()

    frames_dir = Path(args.frames)
    font_hud_time = ImageFont.truetype(args.barlow, 32)
    font_hud_num  = ImageFont.truetype(args.anton, 58)
    font_hud_lbl  = ImageFont.truetype(args.barlow, 30)
    font_cap      = ImageFont.truetype(args.anton, 66)

    rng = np.random.default_rng(77)
    n_drops = 65
    drops_x0 = rng.uniform(0, W + 200, n_drops)
    drops_y0 = rng.uniform(0, H, n_drops)
    drops_spd = rng.uniform(950, 1500, n_drops)
    drops_len = rng.uniform(22, 44, n_drops)
    drops_alp = rng.integers(65, 130, n_drops)

    def draw_hud(t):
        count = 36 if t >= 7.90 else 42
        scale = 1.0 + 0.11 * math.sin(((t - 7.90) / 0.18) * math.pi) if (7.90 <= t < 8.08) else 1.0
        bw, bh = 216, 122
        card = Image.new("RGBA", (bw + 24, bh + 24), (0, 0, 0, 0))
        d = ImageDraw.Draw(card)
        x0, y0, x1, y1 = 12, 12, 12 + bw, 12 + bh
        d.rounded_rectangle([x0 + 3, y0 + 4, x1 + 3, y1 + 4], radius=16, fill=(0, 0, 0, 130))
        d.rounded_rectangle([x0, y0, x1, y1], radius=15, fill=(22, 27, 38, 240), outline=(255, 255, 255, 255), width=4)
        d.text((x0 + 20, y0 + 12), "2:15 AM", font=font_hud_time, fill=(255, 255, 255, 255))
        num_col = (246, 201, 39, 255) if (7.90 <= t < 8.08) else (232, 106, 51, 255)
        d.text((x0 + 20, y0 + 44), str(count), font=font_hud_num, fill=num_col)
        nb = d.textbbox((x0 + 20, y0 + 44), str(count), font=font_hud_num)
        d.text((nb[2] + 10, y0 + 70), "LOOSE", font=font_hud_lbl, fill=(255, 255, 255, 255))
        if abs(scale - 1.0) > 0.002:
            card = card.resize((int(card.width * scale), int(card.height * scale)), Image.LANCZOS)
        return card

    def draw_caption(overlay, t):
        active = next(((t0, segs) for t0, t1, segs in CUES if t0 <= t < t1), None)
        if not active:
            return
        t0, segs = active
        dt = t - t0
        pop = 1.0 + 0.08 * math.sin(min(1.0, dt / 0.09) * math.pi) if dt < 0.09 else 1.0
        tmp = Image.new("RGBA", (W, 140), (0, 0, 0, 0))
        d = ImageDraw.Draw(tmp)
        space_w = 18
        widths = [
            d.textbbox((0, 0), txt, font=font_cap, stroke_width=7)[2]
            - d.textbbox((0, 0), txt, font=font_cap, stroke_width=7)[0]
            for txt, _ in segs
        ]
        cx = (W - (sum(widths) + space_w * (len(segs) - 1))) // 2
        cy = 24
        for (txt, col), w_seg in zip(segs, widths):
            d.text((cx + 3, cy + 5), txt, font=font_cap, fill=(0, 0, 0, 170), stroke_width=7, stroke_fill=(0, 0, 0, 170))
            d.text((cx, cy), txt, font=font_cap, fill=col, stroke_width=7, stroke_fill=(0, 0, 0, 255))
            cx += w_seg + space_w
        if abs(pop - 1.0) > 0.002:
            nw, nh = int(tmp.width * pop), int(tmp.height * pop)
            tmp = tmp.resize((nw, nh), Image.LANCZOS)
            overlay.alpha_composite(tmp, ((W - nw) // 2, 590 - (nh - 140) // 2))
        else:
            overlay.alpha_composite(tmp, (0, 590))

    enc = subprocess.Popen(
        [
            "ffmpeg", "-y", "-v", "error",
            "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
            "-i", args.audio,
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-ar", "44100", "-ac", "2",
            "-movflags", "+faststart", "-shortest", args.out,
        ],
        stdin=subprocess.PIPE,
    )

    for fi in range(TOTAL_FRAMES):
        fp = frames_dir / f"frame_{fi:04d}.png"
        im = Image.open(fp).convert("RGBA").resize((W, H), Image.LANCZOS)
        t = fi / FPS
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        for k in range(n_drops):
            yy = (drops_y0[k] + t * drops_spd[k]) % (H + 60) - 30
            xx = (drops_x0[k] - t * drops_spd[k] * 0.22) % (W + 120) - 60
            ln = drops_len[k]
            od.line([(xx, yy), (xx - ln * 0.22, yy + ln)], fill=(215, 232, 255, int(drops_alp[k])), width=2)
        if 5.75 <= t < 5.90:
            od.rectangle([0, 0, W, H], fill=(230, 245, 255, int(70 * (1.0 - (t - 5.75) / 0.15))))
        ov.alpha_composite(draw_hud(t), (36, 28))
        draw_caption(ov, t)
        enc.stdin.write(Image.alpha_composite(im, ov).convert("RGB").tobytes())

    enc.stdin.close()
    rc = enc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg encode failed with code {rc}")

    # Build 4x3 QA contact sheet
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", args.out,
            "-vf", "fps=1.2,scale=400:225,drawtext=text='%{pts\\:flt}s':x=8:y=196:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.7,tile=4x3",
            "-frames:v", "1", "-q:v", "2", args.sheet,
        ],
        check=True,
    )
    print(f"MASTERED {args.out} and {args.sheet}")


if __name__ == "__main__":
    main()
