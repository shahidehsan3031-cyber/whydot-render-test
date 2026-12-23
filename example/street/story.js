// Demo story for the polish upgrade test: one 3 s street-front shot.
// A character card on the sidewalk, a second card behind, shop glass, a brass ball,
// a tree and a puddle — every polish showpiece in one frame. No voice/captions:
// this scene exists to A/B the render path, not to tell a story.
// Light: the shot asks for 'day'; when the page query carries ?preset=<name>,
// lightFor() swaps in that living-light preset from polish.js instead.
import { CFG, LIGHT_PRESETS } from './polish.js';
import { camFromKeys, idle, blinkAt, q } from './motion.js';

export const FPS = 30, TOTAL = 90, DECK = 0;
export const SHOTS = [{ id: 'street', a: 0, b: 89, light: 'day' }];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

export const LIGHTS = {
  day: { az: 140, el: 46, sky: '#c4d6f2', ground: '#8a8262', hemi: 1.15, sun: '#fff1dc', sunI: 2.5, fog: '#cadcf0', fogNear: 70, fogFar: 900,
    skyTop: '#3f80d4', skyHor: '#c3daf2', sat: 1.1, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 18 },
};
export const lightFor = (S, f) => ({ ...(CFG.preset && LIGHT_PRESETS[CFG.preset] ? LIGHT_PRESETS[CFG.preset] : LIGHTS[S.light]) });

export const camAt = (f) => camFromKeys([
  { f: 0, pos: [8.8, 3.1, 12.6], look: [-0.7, 1.3, -2.6], fov: 42 },
  { f: 89, pos: [6.9, 2.45, 9.6], look: [-0.7, 1.25, -2.6], fov: 38 },
], f);

export const dofAt = (f) => {
  const C = camAt(f);
  return { focus: Math.hypot(C.pos[0] - 0.7, C.pos[1] - 1.35, C.pos[2] + 2.7), cinf: 4 };
};

export const worldAt = (f) => ({ helmet: null });

const R = (T, who, o, pos, extra = {}) => ({ key: who + JSON.stringify(o), draw: (p) => T.romanFront(p, who, o), x: pos[0], y: pos[1], z: pos[2], ...extra });
export const actorsAt = (f, T) => {
  const i1 = idle(f, 3), i2 = idle(f, 8);
  return [
    R(T, 'civA', { seed: 11, expr: 'smile', blink: blinkAt(f, 11), bob: i1.bob, tilt: q(i1.tilt, 1), headTilt: q(i1.headTilt, 1) }, [0.7, 0.18, -2.7], { ground: 0.18 }),
    R(T, 'civB', { seed: 12, expr: 'neutral', facing: -1, blink: blinkAt(f, 12), bob: i2.bob, tilt: q(i2.tilt, 1) }, [-2.6, 0.18, -3.15], { ground: 0.18, s: 0.94 }),
  ];
};
export const fxAt = (f, T) => [];
