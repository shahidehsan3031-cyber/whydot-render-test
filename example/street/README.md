# example/street — polish upgrade demo scene

One 3-second shot built to A/B the polish layer (see `../../UPGRADE-NOTES.md`):
a street front with a brick café, striped awning, glass shopfront, two character
cards idling on the sidewalk, a tree, a lamp post, a crate with a brass ball, and
a puddle in the street.

- `main.js` — the kit engine with the soldier world swapped for the street world.
  Puddle, glass, brass and prop blobs all branch on `CFG` (engine/polish.js), so the
  same files render the stock and polished variants.
- `story.js` — one shot, slow push-in; `lightFor()` honours `?preset=` (living light).
- `index.html` — engine page + an importmap so `three/addons` (Reflector) resolves.

Build and run (on the render machine, from the kit root):

```
node assemble-street.mjs
cd upgrade-test/project
node render.mjs frames-a 0-89                                            # stock
GPU=1 Q="tex=2&aniso=16&env=1&mirror=1&ao=1&preset=golden&blob=0.8" node render.mjs frames-b 0-89
GPU=1 SS=2 Q="tex=2&aniso=16&env=1&mirror=1&ao=1&preset=golden&blob=0.8" node render.mjs frames-c 0-89
```
