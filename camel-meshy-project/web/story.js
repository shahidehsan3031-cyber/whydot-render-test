// Shot plan — "He Offered Himself To The Lion." (FULL FILM, coded).
// 30 locked script lines -> 28 shots, frame ranges from timing.json (voice
// spine: each shot starts 0.12 s before its first line). Camera grammar per
// CAMERA.md: masters open scenes and return between exchanges, singles on
// whoever the voice is about, reaction/cutaway inserts, sizes climb with
// emotion, static by default — moves only to follow. All cameras stay on the
// +Z side of the cast (180-degree rule). Cast per shot: only the animals who
// appear in it.
import { camFromKeys, clamp, lerp, ramp, M } from './motion.js';

export const FPS = 30, TOTAL = 2578, DECK = 0;
export const SHOTS = [
  { id: 'S01', a: 0,    b: 64,   light: 'golden'    },
  { id: 'S02', a: 65,   b: 131,  light: 'golden'    },
  { id: 'S03', a: 132,  b: 204,  light: 'golden'    },
  { id: 'S04', a: 205,  b: 305,  light: 'golden'    },
  { id: 'S05', a: 306,  b: 385,  light: 'golden'    },
  { id: 'S06', a: 386,  b: 465,  light: 'golden'    },
  { id: 'S07', a: 466,  b: 543,  light: 'morning'   },
  { id: 'S08', a: 544,  b: 618,  light: 'morning'   },
  { id: 'S09', a: 619,  b: 719,  light: 'morning'   },
  { id: 'S10', a: 720,  b: 816,  light: 'morning'   },
  { id: 'S11', a: 817,  b: 884,  light: 'golden'    },
  { id: 'S12', a: 885,  b: 950,  light: 'golden'    },
  { id: 'S13', a: 951,  b: 1059, light: 'golden'    },
  { id: 'S14', a: 1060, b: 1201, light: 'night'     },
  { id: 'S15', a: 1202, b: 1295, light: 'night'     },
  { id: 'S16', a: 1296, b: 1375, light: 'night'     },
  { id: 'S17', a: 1376, b: 1450, light: 'night'     },
  { id: 'S18', a: 1451, b: 1514, light: 'night'     },
  { id: 'S19', a: 1515, b: 1566, light: 'night'     },
  { id: 'S20', a: 1567, b: 1722, light: 'night'     },
  { id: 'S21', a: 1723, b: 1807, light: 'night'     },
  { id: 'S22', a: 1808, b: 1869, light: 'night'     },
  { id: 'S23', a: 1870, b: 2021, light: 'night'     },
  { id: 'S24', a: 2022, b: 2123, light: 'night'     },
  { id: 'S25', a: 2124, b: 2208, light: 'night'     },
  { id: 'S26', a: 2209, b: 2322, light: 'nightDeep' },
  { id: 'S27', a: 2323, b: 2423, light: 'morning'   },
  { id: 'S28', a: 2424, b: 2577, light: 'golden'    },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

// ---------- shared layout (main.js builds the set to these numbers) ----------
export const LAYOUT = {
  lion: { x: 0, z: 0.1 },
  jackal: { x: -0.66, z: -1.8, yaw: 0.34 },
  leopard: { x: 0.30, z: -2.15, yaw: -0.38 },
  log: { x: 1.24, z: 0.18, yaw: 0.42 },
  crow: { x: 0.90, z: -0.30, yaw: -0.55 },
  acacia: { x: -1.70, z: -2.3 },
  camel: { x: 1.15, z: -1.5, yaw: -0.55 },
};

// ---------- lights ----------
export const LIGHTS = {
  golden: { az: -32, el: 11, sky: '#a89cc9', ground: '#7a4c34', hemi: 1.15, sun: '#ffb46c', sunI: 3.0, fog: '#eda26a', fogNear: 26, fogFar: 150,
    skyTop: '#3363b8', skyHor: '#ffab6e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.14, gain: '#fff1de', vig: 0.24, shadowExt: 16 },
  morning: { az: 58, el: 24, sky: '#bcd3ee', ground: '#7d7a5e', hemi: 1.12, sun: '#ffe9c4', sunI: 2.5, fog: '#d9e2ea', fogNear: 30, fogFar: 170,
    skyTop: '#3a74c4', skyHor: '#ffe3b0', sunDisc: '#fff3cf', sunSize: 0.0025, sat: 1.10, gain: '#fff6e8', vig: 0.20, shadowExt: 16 },
  night: { az: -118, el: 42, sky: '#5a6c94', ground: '#2e3242', hemi: 0.55, sun: '#bcd2ff', sunI: 1.35, fog: '#1d2739', fogNear: 16, fogFar: 110,
    skyTop: '#0a1428', skyHor: '#2c3a58', sunDisc: '#dfe9ff', sunSize: 0.0016, sat: 1.03, gain: '#aebfe0', lift: '#04060d', vig: 0.34, shadowExt: 16 },
  nightDeep: { az: -118, el: 42, sky: '#46587c', ground: '#232733', hemi: 0.40, sun: '#a9c2f2', sunI: 1.0, fog: '#141b2a', fogNear: 12, fogFar: 90,
    skyTop: '#060d1d', skyHor: '#22314e', sunDisc: '#dfe9ff', sunSize: 0.0016, sat: 1.0, gain: '#9db1d8', lift: '#03050a', vig: 0.40, shadowExt: 16 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- camera segments (a segment may cut inside a shot, e.g. S14) ----------
// Static by default. Moves: S11 pans to FOLLOW the walking camel. That's all.
const SEGS = [
  { a: 0,    b: 64,   pos: [0.55, 1.05, 4.15],  look: [-0.05, 0.44, -0.80], fov: 46, focus: [0, 0.40, 0.20],    cinf: 3.2 },  // S01 master
  { a: 65,   b: 131,  pos: [1.05, 0.45, 2.20],  look: [0.15, 0.05, 0.75],    fov: 38, focus: [0.15, 0.05, 0.80], cinf: 7.0 },  // S02 paw insert
  { a: 132,  b: 204,  pos: [0.30, 0.55, 1.95],  look: [0, 0.38, 0.45],      fov: 42, focus: [0, 0.40, 0.47],    cinf: 6.5 },  // S03 lion single
  { a: 205,  b: 305,  pos: [-0.75, 1.05, 3.85], look: [0, 0.45, -0.90],     fov: 46, focus: [0, 0.45, -0.60],   cinf: 3.2 },  // S04 group
  { a: 306,  b: 385,  pos: [1.05, 0.62, 2.50],  look: [-0.10, 0.28, 0.35],  fov: 44, focus: [0.30, 0.15, 0.80], cinf: 5.5 },  // S05 water
  { a: 386,  b: 465,  pos: [0.40, 1.15, 1.90],  look: [-3.20, 0.35, -3.90], fov: 47, focus: [-3.30, 0.30, -3.90], cinf: 2.5 }, // S06 empty forest
  { a: 466,  b: 543,  pos: [2.90, 1.25, 1.40],  look: [-1.90, 0.80, -3.50], fov: 46, focus: [-1.80, 0.90, -3.60], cinf: 3.0 }, // S07 camel past trees
  { a: 544,  b: 618,  pos: [1.55, 1.35, 0.15],  look: [-0.90, 1.02, -3.55], fov: 44, focus: [-0.90, 1.15, -3.60], cinf: 6.0 }, // S08 camel single
  { a: 619,  b: 719,  pos: [-0.05, 0.90, 0.35], look: [-0.66, 0.70, -1.80], fov: 42, focus: [-0.66, 0.75, -1.75], cinf: 6.5 }, // S09 jackal single
  { a: 720,  b: 816,  pos: [0.60, 1.15, 4.45],  look: [0, 0.50, -1.00],     fov: 47, focus: [0.20, 0.50, -0.80], cinf: 3.2 },  // S10 five master
  { a: 817,  b: 884,  pos: [0.00, 1.30, 2.15],  lookA: [1.90, 1.00, -2.60], lookB: [0.80, 0.90, -1.00], fov: 44, focus: [1.15, 0.95, -1.55], cinf: 4.5 }, // S11 follow pan
  { a: 885,  b: 950,  pos: [-0.65, 0.90, 2.55], look: [0.35, 0.55, -0.35],  fov: 44, focus: [0.35, 0.50, 0.10], cinf: 6.0 },  // S12 two-shot
  { a: 951,  b: 1059, pos: [-0.42, 0.66, 1.30], look: [1.15, 0.95, -1.50],  fov: 44, focus: [1.15, 1.00, -1.50], cinf: 5.0 }, // S13 over lion's shoulder
  { a: 1060, b: 1127, pos: [0.60, 1.10, 4.35],  look: [0, 0.50, -1.00],     fov: 47, focus: [0.20, 0.50, -0.80], cinf: 3.0 }, // S14a night master
  { a: 1128, b: 1201, pos: [1.45, 0.75, 0.85],  look: [0.90, 0.50, -0.30],  fov: 42, focus: [0.90, 0.52, -0.30], cinf: 7.0 }, // S14b crow close
  { a: 1202, b: 1295, pos: [0.30, 0.55, 1.95],  look: [0, 0.38, 0.45],      fov: 42, focus: [0, 0.40, 0.47],    cinf: 6.5 },  // S15 lion refuses
  { a: 1296, b: 1375, pos: [-0.05, 0.90, 0.35], look: [-0.66, 0.68, -1.80], fov: 42, focus: [-0.66, 0.72, -1.78], cinf: 6.5 }, // S16 jackal bows
  { a: 1376, b: 1450, pos: [-0.32, 0.58, 1.90], look: [0, 0.38, 0.45],      fov: 42, focus: [0, 0.40, 0.47],    cinf: 6.5 },  // S17 lion refuses (reverse)
  { a: 1451, b: 1514, pos: [0.95, 0.85, 0.35],  look: [0.30, 0.58, -1.85],  fov: 42, focus: [0.37, 0.62, -1.85], cinf: 6.0 }, // S18 leopard steps
  { a: 1515, b: 1566, pos: [0.20, 0.52, 1.80],  look: [0, 0.39, 0.50],      fov: 41, focus: [0, 0.40, 0.47],    cinf: 7.0 },  // S19 lion tighter
  { a: 1567, b: 1722, pos: [-0.55, 1.25, 1.55], look: [1.05, 1.05, -1.45],  fov: 44, focus: [1.15, 1.20, -1.50], cinf: 6.5 }, // S20 camel watches
  { a: 1723, b: 1807, pos: [2.30, 1.30, 1.60],  look: [0.30, 1.25, 0.10],   fov: 42, focus: [0.30, 1.35, 0.15], cinf: 7.0 }, // S21 camel offers (peak)
  { a: 1808, b: 1869, pos: [0.40, 1.10, 2.75],  look: [0.10, 0.60, -1.95],  fov: 48, focus: [0.10, 0.65, -1.90], cinf: 5.0 },  // S22 friends react
  { a: 1870, b: 2021, pos: [0.14, 0.50, 1.75],  look: [0, 0.40, 0.55],      fov: 40, focus: [0, 0.40, 0.47],    cinf: 7.5 },  // S23 lion held (peak close)
  { a: 2022, b: 2123, pos: [2.45, 1.25, 1.45],  look: [0.45, 1.05, 0.00],   fov: 42, focus: [0.45, 1.10, 0.00], cinf: 7.0 }, // S24 camel waits
  { a: 2124, b: 2208, pos: [0.60, 1.10, 4.35],  look: [0, 0.50, -1.00],     fov: 47, focus: [0.20, 0.50, -0.80], cinf: 3.0 }, // S25 return to master
  { a: 2209, b: 2322, pos: [-2.30, 0.95, 2.30], look: [0, 0.30, 0.10],      fov: 44, focus: [0, 0.35, 0.30],    cinf: 5.5 },  // S26 that night
  { a: 2323, b: 2423, pos: [0.55, 1.05, 4.15],  look: [-0.05, 0.44, -0.80], fov: 46, focus: [0, 0.40, 0.20],    cinf: 3.2 },  // S27 morning master
  { a: 2424, b: 2577, pos: [0.95, 1.40, 5.50],  look: [0.25, 0.40, -1.70],  fov: 48, focus: [0.30, 0.45, -1.20], cinf: 2.8 }, // S28 final wide
];
const segAt = (f) => SEGS.find((s) => f >= s.a && f <= s.b) || SEGS[SEGS.length - 1];
export const camAt = (f) => {
  const s = segAt(f);
  const lookB = s.lookB || s.lookA || s.look;
  const lookA = s.lookA || s.look;
  const K = [{ f: s.a, pos: s.pos, look: lookA, fov: s.fov }, { f: Math.max(s.a + 1, s.b), pos: s.pos, look: lookB, fov: s.fov }];
  return camFromKeys(K, f, { creep: 0 });
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const dofAt = (f) => {
  const s = segAt(f), C = camAt(f);
  return { focus: dist(C.pos, s.focus), cinf: s.cinf, near: 1 };
};

// ---------- world state: the acting ----------
// Every value is computed here; main.js only applies it. Positions are [x, z]
// on the ground; the camera side is +Z in every shot (180-degree rule).
const pulse = (lf, a, b, c, d) => M.smooth(ramp(lf, a, b)) * (1 - M.smooth(ramp(lf, c, d)));
const move2 = (p0, p1, lf, a, b) => { const t = M.smooth(ramp(lf, a, b)); return [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t)]; };
const walkPh = (p0, p1, lf, a, b) => { // phase for leg swings over a move
  const t = M.smooth(ramp(lf, a, b)); const d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * t;
  return d / 1.1 * Math.PI * 2;
};
const blink = (f, seed) => { const per = 47 + seed * 19, ph = (f + seed * 29) % per; return ph === 0 ? 0.12 : 1; };

export const worldAt = (f) => {
  const S = shotAt(f), lf = f - S.a;
  const L = { vis: false, pos: [LAYOUT.lion.x, LAYOUT.lion.z], yaw: 0, headPitch: 0.06, headYaw: 0, eye: 0.8 * blink(f, 1), lift: 0, sit: 0, thin: 0, earFlick: 0 };
  const J = { vis: false, pos: [LAYOUT.jackal.x, LAYOUT.jackal.z], yaw: LAYOUT.jackal.yaw, headPitch: 0.30, headYaw: 0, eye: blink(f, 2) };
  const P = { vis: false, pos: [LAYOUT.leopard.x, LAYOUT.leopard.z], yaw: LAYOUT.leopard.yaw, headPitch: 0.16, headYaw: 0, eye: blink(f, 3), tailPhase: f * 0.055 };
  const C = { vis: false, headPitch: 0.12 + 0.05 * Math.sin(f * 0.09), headYaw: -0.5 + 0.05 * Math.sin(f * 0.05), bow: 0 };
  const M2 = { vis: false, pos: [LAYOUT.camel.x, LAYOUT.camel.z], yaw: LAYOUT.camel.yaw, headPitch: 0, headYaw: 0, neckPitch: 0.02, eye: blink(f, 5), walkPhase: null, walkAmp: 0.45, earDroop: 0 };
  const props = { bowl: false, pile: false, bundle: false };
  const friends = () => { J.vis = true; P.vis = true; C.vis = true; };
  const group = () => { L.vis = true; friends(); };

  switch (S.id) {
    case 'S01': group(); L.eye = 0.72 * blink(f, 1); break;
    case 'S02': L.vis = true; break;
    case 'S03': L.vis = true; L.lift = 0.35 * pulse(lf, 26, 40, 52, 66); L.headPitch = 0.03; break;
    case 'S04': group(); L.earFlick = (lf > 40 && lf < 48) ? Math.sin((lf - 40) / 8 * Math.PI) : 0; break;
    case 'S05': L.vis = true; C.vis = true;
      L.headYaw = 0.38 * pulse(lf, 4, 14, 72, 80); L.headPitch = 0.10 + 0.10 * pulse(lf, 4, 14, 72, 80) + (lf > 38 && lf < 72 ? Math.sin(lf * 0.45) * 0.035 : 0);
      J.vis = true; J.pos = [0.72, 0.55]; J.yaw = -0.55; J.headPitch = 0.22 + 0.38 * pulse(lf, 6, 16, 26, 36); break;
    case 'S06': break; // the empty part of the forest — nobody in frame
    case 'S07': M2.vis = true; M2.pos = move2([-3.4, -3.6], [-0.9, -3.6], lf, 0, 74); M2.yaw = Math.PI / 2; M2.walkPhase = walkPh([-3.4, -3.6], [-0.9, -3.6], lf, 0, 74); M2.neckPitch = 0.05; break;
    case 'S08': M2.vis = true; M2.pos = [-0.9, -3.6]; M2.yaw = 1.25; M2.headYaw = 0.55 * Math.sin(lf * 0.05); M2.headPitch = 0.05 + 0.04 * Math.sin(lf * 0.03); break;
    case 'S09': J.vis = true; J.yaw = 0.80; J.headPitch = -0.04; J.headYaw = 0.06 * Math.sin(lf * 0.02); J.eye = blink(f, 2); break;
    case 'S10': group(); M2.vis = true; M2.neckPitch = -0.04; J.headPitch = 0.15; break;
    case 'S11': M2.vis = true; L.vis = true;
      M2.pos = move2([1.9, -2.6], [0.8, -1.0], lf, 0, 52); M2.yaw = -0.60;
      M2.walkPhase = lf <= 52 ? walkPh([1.9, -2.6], [0.8, -1.0], lf, 0, 52) : null;
      M2.neckPitch = 0.02 + 0.48 * M.smooth(ramp(lf, 54, 66));
      props.bundle = lf < 58; break;
    case 'S12': L.vis = true; M2.vis = true; props.pile = true;
      M2.pos = [0.8, -1.0]; M2.yaw = -0.75; M2.neckPitch = 0.42; M2.headPitch = 0.15;
      L.lift = 0.5 * pulse(lf, 10, 24, 52, 64); L.headYaw = -0.15; break;
    case 'S13': L.vis = true; M2.vis = true; props.pile = true; L.thin = 1;
      L.headYaw = 0.30; L.eye = 0.85 * blink(f, 1);
      M2.neckPitch = 0.55; M2.headPitch = 0.25 + Math.sin(lf * 0.33) * 0.035 * pulse(lf, 10, 20, 90, 105); break;
    case 'S14': group(); M2.vis = true; L.thin = 1;
      if (f >= 1128) { const b2 = f - 1128; C.bow = pulse(b2, 8, 26, 52, 68); }
      break;
    case 'S15': L.vis = true; L.thin = 1; L.headYaw = Math.sin(lf * 0.5) * 0.14 * pulse(lf, 8, 14, 40, 48); break;
    case 'S16': J.vis = true; J.headPitch = 0.08 + 0.85 * pulse(lf, 8, 26, 46, 64); break;
    case 'S17': L.vis = true; L.thin = 1; L.headYaw = Math.sin(lf * 0.5) * 0.12 * pulse(lf, 6, 11, 30, 38); break;
    case 'S18': P.vis = true; M2.vis = true; L.thin = 1;
      P.pos = move2([0.30, -2.15], [0.38, -1.72], lf, 4, 28); P.headPitch = 0.16 + 0.30 * M.smooth(ramp(lf, 20, 44)); break;
    case 'S19': L.vis = true; L.thin = 1; L.headYaw = Math.sin(lf * 0.5) * 0.10 * pulse(lf, 4, 8, 22, 30); break;
    case 'S20': M2.vis = true; { const liftE = M.smooth(ramp(lf, 84, 110));
      M2.neckPitch = lerp(0.02, -0.10, liftE); M2.headYaw = (1 - liftE) * 0.30 * Math.sin(lf * 0.03); M2.eye = blink(f, 5); } break;
    case 'S21': M2.vis = true; L.vis = true; L.thin = 1;
      M2.pos = move2([1.15, -1.5], [0.72, -0.55], lf, 2, 30);
      M2.walkPhase = lf <= 30 ? walkPh([1.15, -1.5], [0.72, -0.55], lf, 2, 30) : null;
      M2.yaw = lerp(-0.55, -0.48, M.smooth(ramp(lf, 2, 30)));
      M2.neckPitch = 0.02 + 0.50 * M.smooth(ramp(lf, 34, 52)); M2.headPitch = 0.10; break;
    case 'S22': friends();
      J.headYaw = 0.55 * pulse(lf, 4, 16, 30, 44); J.headPitch = 0.20;
      P.headYaw = -0.55 * pulse(lf, 8, 20, 34, 48); P.headPitch = 0.22;
      C.headYaw = -0.2 + 0.5 * pulse(lf, 16, 28, 44, 56); break;
    case 'S23': L.vis = true; L.thin = 1;
      L.eye = 0.85 * (1 - 0.8 * pulse(lf, 50, 58, 64, 74));
      L.lift = 0.28 * M.smooth(ramp(lf, 58, 78)); L.headPitch = 0.06 - 0.10 * M.smooth(ramp(lf, 58, 78)); break;
    case 'S24': M2.vis = true; L.vis = true; L.thin = 1;
      M2.pos = [0.72, -0.55]; M2.yaw = -0.50;
      M2.headYaw = 0.42 * pulse(lf, 6, 20, 34, 46) - 0.38 * pulse(lf, 40, 54, 68, 80);
      M2.earDroop = M.smooth(ramp(lf, 62, 96)); M2.headPitch = 0.05 + 0.14 * M.smooth(ramp(lf, 62, 96));
      M2.neckPitch = 0.15; M2.eye = (1 - 0.3 * M.smooth(ramp(lf, 62, 96))) * blink(f, 5); break;
    case 'S25': group(); M2.vis = true; L.thin = 1;
      M2.pos = move2([0.72, -0.55], [1.30, -1.95], lf, 2, 46);
      M2.walkPhase = lf <= 46 ? -walkPh([0.72, -0.55], [1.30, -1.95], lf, 2, 46) : null; M2.walkAmp = 0.30;
      M2.yaw = lerp(-0.50, -0.35, M.smooth(ramp(lf, 30, 60))); M2.neckPitch = 0.20; M2.earDroop = 0.7;
      J.pos = move2([-0.66, -1.8], [0.55, -2.75], lf, 0, 44); J.yaw = lerp(0.34, 0.50, M.smooth(ramp(lf, 0, 44)));
      P.pos = move2([0.30, -2.15], [1.75, -2.65], lf, 4, 48); P.yaw = lerp(-0.38, -0.25, M.smooth(ramp(lf, 4, 48))); break;
    case 'S26': L.vis = true; L.thin = 1; L.yaw = -0.05; L.eye = 0.7 * blink(f, 1);
      L.headPitch = 0.06 + 0.50 * pulse(lf, 22, 48, 74, 100) + (lf > 100 ? Math.sin((lf - 100) * 0.4) * 0.03 * pulse(lf, 100, 104, 112, 118) : 0); break;
    case 'S27': group(); props.bowl = true; props.pile = true; L.sit = 1; L.thin = 0.35; L.eye = 0.9 * blink(f, 1);
      L.headYaw = 0.30 * pulse(lf, 8, 20, 62, 78); L.lift = 0.4;
      J.pos = [-0.88, 0.50]; J.yaw = 0.55; J.headPitch = 0.22 + 0.38 * pulse(lf, 10, 20, 30, 40); break;
    case 'S28': group(); props.pile = true; L.sit = 0.3; L.thin = 0.3; break;
  }
  if (S.id === 'S05' || S.id === 'S27') props.bowl = true;
  return { lion: L, jackal: J, leopard: P, crow: C, camel: M2, props };
};

export const actorsAt = (f, T) => [];
export const fxAt = (f, T) => [];
