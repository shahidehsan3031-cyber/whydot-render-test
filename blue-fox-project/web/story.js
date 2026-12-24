// Shot plan — "The Blue Fox Became King." (FULL FILM).
// 30 locked script lines -> 30 shots, frame ranges from timing.json (voice
// spine: each shot starts 0.12 s before its line). Camera rules (Shahid):
// WIDE by default — whole animal in frame with air around it; frame 1 must
// read in one second (blue fox LARGE on the rock, lion bowing foreground);
// the ONLY true close-up is the peak line (S18, the howl). CAMERA.md grammar
// otherwise: masters return between exchanges, singles follow the voice's
// subject, cutaways to named things. All cameras stay on the +Z side.
import { camFromKeys } from './motion.js';

export const FPS = 30, TOTAL = 2992, DECK = 0;
export const SHOTS = [
  { id: 'S01', a: 0,    b: 85,   light: 'golden'       },
  { id: 'S02', a: 86,   b: 168,  light: 'nightVillage' },
  { id: 'S03', a: 169,  b: 251,  light: 'nightVillage' },
  { id: 'S04', a: 252,  b: 356,  light: 'nightVillage' },
  { id: 'S05', a: 357,  b: 512,  light: 'nightVillage' },
  { id: 'S06', a: 513,  b: 625,  light: 'morning'      },
  { id: 'S07', a: 626,  b: 715,  light: 'morning'      },
  { id: 'S08', a: 716,  b: 800,  light: 'morning'      },
  { id: 'S09', a: 801,  b: 916,  light: 'morning'      },
  { id: 'S10', a: 917,  b: 1005, light: 'golden'       },
  { id: 'S11', a: 1006, b: 1102, light: 'morning'      },
  { id: 'S12', a: 1103, b: 1251, light: 'golden'       },
  { id: 'S13', a: 1252, b: 1361, light: 'golden'       },
  { id: 'S14', a: 1362, b: 1493, light: 'dusk'         },
  { id: 'S15', a: 1494, b: 1598, light: 'night'        },
  { id: 'S16', a: 1599, b: 1704, light: 'night'        },
  { id: 'S17', a: 1705, b: 1817, light: 'night'        },
  { id: 'S18', a: 1818, b: 1864, light: 'night'        },
  { id: 'S19', a: 1865, b: 1965, light: 'night'        },
  { id: 'S20', a: 1966, b: 2045, light: 'night'        },
  { id: 'S21', a: 2046, b: 2130, light: 'night'        },
  { id: 'S22', a: 2131, b: 2215, light: 'night'        },
  { id: 'S23', a: 2216, b: 2308, light: 'night'        },
  { id: 'S24', a: 2309, b: 2416, light: 'night'        },
  { id: 'S25', a: 2417, b: 2515, light: 'nightDeep'    },
  { id: 'S26', a: 2516, b: 2625, light: 'morning'      },
  { id: 'S27', a: 2626, b: 2715, light: 'morning'      },
  { id: 'S28', a: 2716, b: 2808, light: 'golden'       },
  { id: 'S29', a: 2809, b: 2901, light: 'night'        },
  { id: 'S30', a: 2902, b: 2991, light: 'nightDeep'    },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f <= s.b) || SHOTS[SHOTS.length - 1];

export const LAYOUT = {
  acacia: { x: 2.60, z: -3.6 },
  log: { x: 2.80, z: -3.0, yaw: 0.42 },
};

export const LIGHTS = {
  golden: { az: -32, el: 11, sky: '#a89cc9', ground: '#7a4c34', hemi: 1.15, sun: '#ffb46c', sunI: 3.0, fog: '#eda26a', fogNear: 26, fogFar: 150,
    skyTop: '#3363b8', skyHor: '#ffab6e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.14, gain: '#fff1de', vig: 0.24, shadowExt: 16 },
  morning: { az: 58, el: 24, sky: '#bcd3ee', ground: '#7d7a5e', hemi: 1.12, sun: '#ffe9c4', sunI: 2.5, fog: '#d9e2ea', fogNear: 30, fogFar: 170,
    skyTop: '#3a74c4', skyHor: '#ffe3b0', sunDisc: '#fff3cf', sunSize: 0.0025, sat: 1.10, gain: '#fff6e8', vig: 0.20, shadowExt: 16 },
  dusk: { az: -62, el: 6, sky: '#7a6aa8', ground: '#4c3a30', hemi: 0.82, sun: '#ff9a5c', sunI: 1.7, fog: '#5c4660', fogNear: 20, fogFar: 120,
    skyTop: '#2c3a6e', skyHor: '#e8805a', sunDisc: '#ffd9a8', sunSize: 0.003, sat: 1.08, gain: '#e8d4f0', vig: 0.30, shadowExt: 16 },
  nightVillage: { az: -118, el: 42, sky: '#5a648e', ground: '#2c2836', hemi: 0.64, sun: '#c8d6ff', sunI: 1.55, fog: '#232030', fogNear: 14, fogFar: 100,
    skyTop: '#0c1226', skyHor: '#3a3450', sunDisc: '#dfe9ff', sunSize: 0.0016, sat: 1.03, gain: '#b9c4e4', lift: '#05060c', vig: 0.36, shadowExt: 16 },
  night: { az: -118, el: 42, sky: '#5a6c94', ground: '#2e3242', hemi: 0.62, sun: '#bcd2ff', sunI: 1.50, fog: '#1d2739', fogNear: 16, fogFar: 110,
    skyTop: '#0a1428', skyHor: '#2c3a58', sunDisc: '#dfe9ff', sunSize: 0.0016, sat: 1.03, gain: '#aebfe0', lift: '#04060d', vig: 0.34, shadowExt: 16 },
  nightDeep: { az: -118, el: 42, sky: '#46587c', ground: '#232733', hemi: 0.40, sun: '#a9c2f2', sunI: 1.0, fog: '#141b2a', fogNear: 12, fogFar: 90,
    skyTop: '#060d1d', skyHor: '#22314e', sunDisc: '#dfe9ff', sunSize: 0.0016, sat: 1.0, gain: '#9db1d8', lift: '#03050a', vig: 0.40, shadowExt: 16 },
};
export const lightFor = (S, f) => ({ ...LIGHTS[S.light] });

// ---------- camera segments (one per shot; S03 pans with the run) ----------
const SEGS = [
  { a: 0,    b: 85,   pos: [0.05, 0.95, 2.15],   look: [-0.72, 0.60, -1.15],  fov: 47, focus: [-0.85, 0.62, -1.15], cinf: 3.4 }, // S01 FRAME 1: fox big on rock, lion bows foreground
  { a: 86,   b: 168,  pos: [-7.15, 0.78, -7.55], look: [-8.60, 0.22, -10.85], fov: 44, focus: [-8.60, 0.25, -10.85], cinf: 4.0 }, // S02 asleep by the wall
  { a: 169,  b: 251,  pos: [-10.6, 0.85, -7.35], lookA: [-12.9, 0.32, -9.55], lookB: [-7.0, 0.32, -9.55], fov: 46, focus: [-10.0, 0.35, -9.55], cinf: 3.6 }, // S03 the chase (pan)
  { a: 252,  b: 356,  pos: [-7.80, 2.05, -6.70], look: [-10.15, 0.75, -11.00], fov: 46, focus: [-10.0, 0.70, -10.30], cinf: 4.0 }, // S04 the fall into the vat
  { a: 357,  b: 512,  pos: [-8.10, 0.74, -7.85], look: [-9.55, 0.40, -10.05],  fov: 44, focus: [-9.60, 0.42, -10.05], cinf: 4.5 }, // S05 climbs out blue, shakes
  { a: 513,  b: 625,  pos: [0.20, 1.15, 4.60],   lookA: [0.90, 0.40, -1.90], lookB: [0.10, 0.42, -1.10], fov: 46, focus: [0.40, 0.42, -1.40], cinf: 3.2 }, // S06 walks back, head high
  { a: 626,  b: 715,  pos: [-0.95, 0.88, 1.95],  look: [1.15, 0.42, -1.95],   fov: 46, focus: [0.60, 0.45, -1.20], cinf: 3.4 }, // S07 the stare (over the fox's shoulder)
  { a: 716,  b: 800,  pos: [0.35, 1.02, 2.60],   look: [-0.80, 0.60, -1.10],  fov: 45, focus: [-0.85, 0.62, -1.15], cinf: 3.6 }, // S08 "God made me king" — climbs the rock
  { a: 801,  b: 916,  pos: [0.30, 0.78, 1.55],   look: [0.10, 0.55, -0.99],   fov: 42, focus: [0.10, 0.58, -0.99], cinf: 5.5 }, // S09 the lion believes (medium single)
  { a: 917,  b: 1005, pos: [1.80, 1.25, 0.85],   look: [1.55, 0.45, -3.80],   fov: 47, focus: [1.60, 0.50, -3.60], cinf: 3.0 }, // S10 the lion hunts
  { a: 1006, b: 1102, pos: [0.90, 1.18, 3.15],   look: [-0.30, 0.48, -1.60],  fov: 46, focus: [-0.20, 0.50, -1.50], cinf: 3.2 }, // S11 leopard carries the meat
  { a: 1103, b: 1251, pos: [0.50, 1.06, 2.95],   look: [-0.60, 0.55, -1.05],  fov: 45, focus: [-0.70, 0.55, -1.10], cinf: 3.6 }, // S12 the fox eats first
  { a: 1252, b: 1361, pos: [0.30, 1.28, 4.95],   look: [-0.20, 0.48, -1.45],  fov: 47, focus: [-0.10, 0.50, -1.30], cinf: 2.8 }, // S13 statue on the rock, work below
  { a: 1362, b: 1493, pos: [0.20, 1.12, 4.45],   look: [-0.30, 0.48, -1.65],  fov: 47, focus: [-0.20, 0.50, -1.50], cinf: 2.8 }, // S14 the runners pass, the king sits
  { a: 1494, b: 1598, pos: [-0.90, 0.98, 0.65],  look: [-2.60, 0.32, -3.30],  fov: 45, focus: [-2.60, 0.35, -3.30], cinf: 3.4 }, // S15 the real foxes return
  { a: 1599, b: 1704, pos: [-1.10, 0.82, -0.65], look: [-2.65, 0.48, -3.35],  fov: 44, focus: [-2.65, 0.50, -3.35], cinf: 4.2 }, // S16 they howl
  { a: 1705, b: 1817, pos: [-0.02, 0.94, 0.80],  look: [-0.85, 0.76, -1.15],  fov: 42, focus: [-0.85, 0.80, -1.15], cinf: 5.0 }, // S17 his mouth opens (medium close)
  { a: 1818, b: 1864, pos: [-0.22, 0.92, 0.38],  look: [-0.85, 0.80, -1.15],  fov: 40, focus: [-0.85, 0.82, -1.15], cinf: 6.5 }, // S18 HE HOWLED (peak close-up)
  { a: 1865, b: 1965, pos: [0.30, 1.18, 4.75],   look: [-0.20, 0.48, -1.50],  fov: 47, focus: [-0.10, 0.50, -1.35], cinf: 2.8 }, // S19 the freeze
  { a: 1966, b: 2045, pos: [0.30, 0.66, 1.55],   look: [0.10, 0.50, -0.99],   fov: 41, focus: [0.10, 0.52, -0.99], cinf: 6.0 }, // S20 the lion opens his eyes
  { a: 2046, b: 2130, pos: [0.40, 1.02, 3.35],   look: [0.40, 0.48, -1.70],   fov: 46, focus: [0.40, 0.50, -1.60], cinf: 3.2 }, // S21 they stand up
  { a: 2131, b: 2215, pos: [-0.70, 1.06, 3.65],  look: [0.60, 0.48, -1.60],   fov: 46, focus: [0.55, 0.50, -1.55], cinf: 3.2 }, // S22 the walk toward the rock
  { a: 2216, b: 2308, pos: [-0.25, 1.02, 2.45],  look: [-0.80, 0.60, -1.15],  fov: 44, focus: [-0.85, 0.62, -1.15], cinf: 3.8 }, // S23 "I am the king!"
  { a: 2309, b: 2416, pos: [-0.15, 1.12, 2.70],  look: [-0.85, 0.60, -1.15],  fov: 45, focus: [-0.85, 0.62, -1.15], cinf: 3.6 }, // S24 no hole
  { a: 2417, b: 2515, pos: [0.30, 1.22, 5.25],   look: [-0.30, 0.40, -1.60],  fov: 47, focus: [-0.20, 0.42, -1.50], cinf: 2.6 }, // S25 the quiet forest (empty)
  { a: 2516, b: 2625, pos: [0.45, 1.06, 3.35],   look: [-0.85, 0.55, -1.15],  fov: 45, focus: [-0.85, 0.57, -1.15], cinf: 3.4 }, // S26 the empty rock, morning
  { a: 2626, b: 2715, pos: [-0.12, 0.96, 0.95],  look: [-0.70, 0.58, -1.08],  fov: 42, focus: [-0.71, 0.57, -1.07], cinf: 6.0 }, // S27 blue fur on the stones
  { a: 2716, b: 2808, pos: [0.10, 1.00, 3.60],   look: [0.30, 0.50, -1.05],   fov: 46, focus: [0.30, 0.48, -1.10], cinf: 3.2 }, // S28 the lion eats alone
  { a: 2809, b: 2901, pos: [-1.28, 0.86, -0.45], look: [-2.65, 0.48, -3.35],  fov: 44, focus: [-2.65, 0.50, -3.35], cinf: 4.2 }, // S29 they howl again
  { a: 2902, b: 2991, pos: [0.40, 1.06, 3.65],   look: [-0.85, 0.55, -1.15],  fov: 45, focus: [-0.85, 0.57, -1.15], cinf: 3.4 }, // S30 no king answered (empty rock, moon)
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

export const worldAt = (f) => ({ shot: shotAt(f).id });
export const actorsAt = (f, T) => [];
export const fxAt = (f, T) => [];
