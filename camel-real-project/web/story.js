// Shot plan — Camel film, Scene 1 REAL-MODEL PROOF (test, not the film).
// Same shot as the coded proofs: 150 frames (5 s @ 30 fps), open on the wide
// master of the clearing, ONE steady move in, ending held on the lion's face
// with the bandaged paw large in frame. Camera stays on the front side of
// the 180-degree line (all positions at +Z of the cast, looking -Z).
// Camera numbers re-derived for the REAL lion model: he is a full-size
// animal (shoulder 1.12 m), placed so his face sits where the board puts it.
import { camFromKeys, clamp, lerp, ramp, M } from './motion.js';

export const FPS = 30, TOTAL = 150, DECK = 0;
export const SHOTS = [{ id: 'S1', a: 0, b: 149, light: 'golden' }];
export const shotAt = (f) => SHOTS[0];

// ---------- shared layout (main.js builds the set + cast to these numbers) --
export const LAYOUT = {
  lion: { x: 0, z: -0.30 },            // GLB root; posed lying, face ~ (0, 0.62, 0.58)
  jackal: { x: -1.08, z: -1.5, yaw: 0.34 },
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
const MASTER = { pos: [0.62, 1.30, 5.0], look: [0, 0.42, -0.55], fov: 46 };
const END = { pos: [0.32, 0.74, 2.35], look: [0, 0.56, 0.50], fov: 41 };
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
  const fp = [lerp(-0.05, 0.0, t), lerp(0.55, 0.60, t), lerp(0.20, 0.58, t)];
  return { focus: dist(C.pos, fp), cinf: 6.5, near: 1 };
};

// worldAt is unused by the real-model main.js (life comes from the models'
// own Idle clips + pose adders); kept as a harmless export for compatibility.
export const worldAt = (f) => ({});
export const actorsAt = (f, T) => [];
export const fxAt = (f, T) => [];
