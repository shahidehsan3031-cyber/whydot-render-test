// Shot plan — Camel film, Scene 1 PROOF (coded test, not the film).
// One scene, 150 frames (5 s @ 30 fps): open on the wide master of the clearing,
// ONE steady move in, ending held on the lion's face with the bandaged paw large
// in frame. Camera stays on the front side of the 180-degree line throughout
// (all positions at +Z of the cast, looking -Z). No other moves.
import { camFromKeys, clamp, lerp, ramp, M } from './motion.js';

export const FPS = 30, TOTAL = 150, DECK = 0;
export const SHOTS = [{ id: 'S1', a: 0, b: 149, light: 'golden' }];
export const shotAt = (f) => SHOTS[0];

// ---------- shared layout (main.js builds the set to these numbers) ----------
export const LAYOUT = {
  lion: { x: 0, z: 0.1 },              // head centre ~ (0, 0.37, 0.55); body recedes back-left
  jackal: { x: -0.66, z: -1.8, yaw: 0.34 },
  leopard: { x: 0.30, z: -2.15, yaw: -0.38 },
  log: { x: 1.24, z: 0.18, yaw: 0.42 },        // fallen log, right side, diagonal
  crow: { x: 0.90, z: -0.30, yaw: -0.55 },     // standing ON the log
  acacia: { x: -1.70, z: -2.3 },
};

// ---------- light: golden hour, sun low at the back-right ----------
export const LIGHTS = {
  golden: { az: -32, el: 11, sky: '#a89cc9', ground: '#7a4c34', hemi: 1.15, sun: '#ffb46c', sunI: 3.0, fog: '#eda26a', fogNear: 26, fogFar: 150,
    skyTop: '#3555ad', skyHor: '#ffab6e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.14, gain: '#fff1de', vig: 0.24, shadowExt: 16 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- camera: master -> one move in -> hold on the lion's face ----------
const MASTER = { pos: [0.52, 0.95, 3.70], look: [-0.02, 0.44, -0.70], fov: 46 };
const END = { pos: [0.26, 0.58, 2.05], look: [-0.02, 0.36, 0.35], fov: 41 };
const CAMK = [
  { f: 0, ...MASTER }, { f: 14, ...MASTER },
  { f: 136, ...END }, { f: 149, ...END },
];
export const camAt = (f) => camFromKeys(CAMK, f, { creep: 0 });

// ---------- lens: focus rides from the master subject to the lion's face ----------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const C = camAt(f);
  const t = M.smooth(ramp(f, 14, 136));
  const fp = [lerp(-0.1, 0.0, t), lerp(0.45, 0.37, t), lerp(-0.4, 0.55, t)];
  return { focus: dist(C.pos, fp), cinf: 6.5, near: 1 };
};

// ---------- world state: small life only — breath, blinks, a tail tip, a crow look ----------
export const worldAt = (f) => {
  const blink = (seed) => { const per = 47 + seed * 19, ph = (f + seed * 29) % per; return ph === 0 ? 0.12 : 1; };
  return {
    lion: { breath: 0.5 + 0.5 * Math.sin(f * (Math.PI * 2) / 74), eye: Math.min(blink(1), f < 20 ? 0.55 : 0.8), earFlick: (f > 96 && f < 104) ? Math.sin((f - 96) / 8 * Math.PI) : 0 },
    jackal: { headPitch: 0.34 + 0.045 * Math.sin(f * 0.021 + 1.2), headYaw: 0.06 * Math.sin(f * 0.013), eye: blink(2) },
    leopard: { tailPhase: f * 0.055, headPitch: 0.16 + 0.03 * Math.sin(f * 0.017 + 3.0), eye: blink(3) },
    crow: { headYaw: f < 62 ? -0.5 + 0.05 * Math.sin(f * 0.05) : f < 78 ? lerp(-0.5, 0.25, M.smooth(ramp(f, 62, 78))) : 0.25 + 0.04 * Math.sin(f * 0.04), headPitch: 0.12 + 0.05 * Math.sin(f * 0.09) },
  };
};

export const actorsAt = (f, T) => [];
export const fxAt = (f, T) => [];
