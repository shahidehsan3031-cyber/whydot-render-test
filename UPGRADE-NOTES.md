# Polish upgrade — what changed, how to use it, what it costs

This copy of the cartoon-short kit adds an opt-in quality layer ("polish") on top of the
stock render path. **With no flags set, everything behaves exactly like the stock kit.**
All toggles live in one place — `engine/polish.js` (`CFG`) — and are driven by the page
query string, which `tools/render.mjs` builds from environment variables.

```
GPU=1 SS=2 Q="tex=2&aniso=16&env=1&mirror=1&ao=1&preset=golden&blob=0.8" node render.mjs frames 0-89
```

| Flag | Where | Effect |
|---|---|---|
| `GPU=1` | render.mjs env | Chromium launches with `--use-angle=d3d11` (real GPU) instead of SwiftShader. The WebGL renderer string is probed and logged; if a software rasteriser still answers, it relaunches with the stock SwiftShader flags and says so. |
| `SS=2` | render.mjs env | Supersampling: viewport + engine pipeline at 2160×3840; `tools/finish.sh` downscales frames to 1080×1920 with lanczos. Default stays 1. |
| `tex=2` | Q → CFG.tex | Painted textures are painted at 2× canvas size (drawing code unchanged — paint.js pre-scales the 2D context). |
| `aniso=16` | Q → CFG.aniso | Anisotropy for painted + card textures, clamped to the hardware max. Ground/street textures stop shimmering at grazing angles. |
| `env=1` | Q → CFG.env | A PMREM environment (gradient sky + hot sun disc + fake building slabs, coloured from the active light preset) is built once per preset and assigned to `scene.environment`. Glass/metal/wet standard materials pick up real reflections. Toon materials ignore env maps by design — this is for props. |
| `mirror=1` | Q → CFG.mirror | Puddles use `makePuddle()` (polish.js): a true planar Reflector under a painted roughness/edge overlay, instead of a flat dark disc. Needs `three/addons` (Reflector) in `web/lib/addons` — `assemble-street.mjs` fetches the whole r160 addons tree from the npm tarball. |
| `ao=1` | Q → CFG.ao | Painters bake a soft dark gradient at texture bases (`baseAO` in paint.js; applied in `plaster()` and `stone()`), plus `topShade()` for under-awning walls. |
| `blob=0.8` | Q → CFG.blob | Card blob-shadow opacity override (stock texture peaks at 0.6). Project worlds can also call `addBlob()` from polish.js to ground 3D props the same way. |
| `preset=name` | Q → CFG.preset | Living light: `morning / noon / golden / dusk / night` presets in polish.js (`LIGHT_PRESETS`, same field shape as story.js `LIGHTS`). A story opts in by consulting `CFG.preset` in its `lightFor()` — see `example/street/story.js`. Sun angle/colour, sky gradient, fog and grade all change together. |

## Measured results (Victus: Ryzen 5 8645HS + Radeon RX 6550M / 760M iGPU, 2026-12-21)

Demo scene: `example/street/` — street front, two character cards, shop glass, brass
ball, tree, puddle; 90 frames (3 s), slow push-in. Full logs in `upgrade-test/log-*.txt`,
sheets/clips in `upgrade-test/sheet-*.jpg`, `upgrade-test/clip-*.mp4`.

| Variant | Renderer | s/frame |
|---|---|---|
| (a) stock, SwiftShader, 1× | ANGLE SwiftShader (Vulkan) | **1.14** |
| (b) polish, GPU, 1× | ANGLE (AMD, AMD Radeon™ Graphics 0x1900, D3D11) | **0.13** |
| (c) polish, GPU, 2× supersample | same | **0.24** |

- GPU mode is ~9× faster than stock at 1× *with every polish feature on* (the Reflector
  renders the scene a second time per pass, PMREM is rebuilt per preset). At 2× it is
  still ~5× faster than stock 1×. Recommendation: on this laptop, render with `GPU=1`
  always, and `SS=2` for finals. On a CPU-only machine, keep stock flags.
- **Which GPU:** ANGLE/D3D11 enumerates the integrated **Radeon 760M**, not the discrete
  RX 6550M, in the SSH/headless session. A Windows "high performance" GPU preference was
  set for both Playwright Chromium executables and did not change the enumeration. The
  760M is more than enough at these numbers; the discrete card remains untapped.
- **Supersampling honesty check:** the kit already MSAA's its colour target (samples: 4),
  so 2× supersampling is a *small* edge improvement, not a transformation — see
  `upgrade-test/edge-compare.jpg` (left = 1×, right = 2× downscaled; letter and awning
  edges are slightly cleaner on the right). It costs +0.11 s/frame on GPU. Worth it for
  finals, skippable for drafts.
- **SSAO, measured and deliberately NOT wired in** (`upgrade-test/project/web/ssao.js`,
  `ssao-bench.mjs`; ~60 lit meshes at 1080×1920, pipeline-synced timing):
  SwiftShader 103 ms/frame → **454 ms/frame with SSAO (+351 ms)**; GPU 4.6 ms → 13.6 ms
  (+9 ms). On GPU the cost would be affordable, but SSAO needs an EffectComposer chain
  that doesn't fit the kit's custom ink/normal-depth pipeline without re-plumbing, and
  the toon look gets its contact read from blob shadows + baked AO. `CFG.ssao` is reserved.

## Visual differences that matter (stock → polish, same scene)

- Flat midday light → golden-hour preset: long shadows, warm grade, sun disc in the sky.
- Puddle: flat dark ellipse → true mirror reflecting both characters and the shopfront,
  with the roughness overlay killing the mirror at the rim so it sits *in* the street.
- Shop glass: near-black toon panes → sky-reflecting standard material (PMREM env).
- Brass ball: flat dark sphere → sun glint + sky reflection.
- Brick/plaster/stone: visibly finer at 2× texture paint; pavement no longer crawls at
  grazing angles (aniso 16).
- Characters and props sit on blob contact shadows (opacity 0.8) in both variants' tech,
  tuned up in polish.

## Known flaws / honest notes

- The demo camera never shows the lamp post prop (it is in the scene, out of frame /
  lost against the dark shopfront band). Framing issue in the demo, not the pipeline.
- The puddle reflection is a perfect mirror softened only by the overlay — there is no
  true roughness blur. At this art scale it reads well; a real blur would need a second
  downsampled reflector target.
- PMREM env is rebuilt per light *preset*, not per frame — a shot that animates the sun
  across the sky will keep reflections from the preset's sun position.
- `mossy()` in paint.js works in physical pixels, so at `tex=2` its speckle density is
  effectively halved relative to design space (finer moss). Deliberate, noted in code.
- Node ≥ 23.6: `assemble-street.mjs` strips toon.ts types with mode `'strip'`
  (setup.sh's `'transform'` is rejected by newer Node). toon.ts uses erasable syntax
  only, so the result is equivalent.
- One harmless console warning remains under D3D11 (X3595 gradient-in-loop in the DOF
  shader) — pre-existing in the stock kit, no visual effect observed.

## Files touched

- `engine/polish.js` — NEW. CFG, LIGHT_PRESETS, buildEnvironment, makePuddle, addBlob.
  Also the extension point for future fakery helpers (facades, impostors, interior
  mapping): add them here, import from project main.js the same way.
- `engine/paint.js` — CFG.tex canvas scaling, setAniso/getAniso, baseAO/topShade,
  `asphalt()` painter, mossy() physical-pixel fix.
- `engine/main.js` — CFG.ss pipeline size, anisotropy clamp after renderer creation,
  card texture anisotropy, blob opacity override, per-preset PMREM hook. Stock soldier
  project verified unaffected (renders with zero flags).
- `tools/render.mjs` — GPU mode + renderer probe + SwiftShader fallback, SS viewport +
  query plumbing, Q passthrough.
- `tools/finish.sh` — lanczos downscale when frames are wider than 1080.
- `example/street/` — NEW demo project (main.js / story.js / index.html with importmap).
- `assemble-street.mjs` — NEW. Builds `upgrade-test/project/` (engine + street story +
  three r160 + addons + toon.js) on the render machine.
