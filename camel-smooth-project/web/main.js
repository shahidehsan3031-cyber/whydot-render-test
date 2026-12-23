// Camel Scene 1 — SMOOTH STYLE PROOF (TEST). Same shot plan, layout, lights
// and camera as camel-lion-proof (story.js is byte-identical); the LOOK is
// the change: rounded smooth-shaded bodies in the mongoose / cat-and-mouse
// family (toon gradient materials + ink pass), NO flatShading, NO facets.
//
// SET FIDELITY (user ruling, 23 Dec): the board scene-01-ricks-style.webp is
// the complete set spec. ONLY what the board shows is built, where it shows
// it: acacia top-left, mesas on the horizon, one flat cloud, the log at
// right with the crow on it, small red rocks scattered on the sand, and dry
// grass tufts ONLY in the board's places (left band behind the lion,
// bottom-left corner, one tuft by the bandaged paw, bottom-right corner).
// Everywhere else the ground is bare sand, as in the board. No invented
// dressing, no extra props.
import * as THREE from './lib/three.module.js';
import * as P from './paint.js';
import { CFG, buildEnvironment, addBlob } from './polish.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, lightFor, worldAt, LAYOUT } from './story.js';

const W = 1080 * CFG.ss, H = 1920 * CFG.ss;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
if (CFG.aniso > 0) P.setAniso(Math.min(CFG.aniso, renderer.capabilities.getMaxAnisotropy()));
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials: smooth toon family (mongoose / cat-and-mouse) ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.55 * CFG.envI, ...opts });

// ---------- ink / normal-depth contract ----------
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const sph = (r, w = 24, h = 18) => new THREE.SphereGeometry(r, w, h);
const caps = (r, len, cs = 6, rs = 14) => new THREE.CapsuleGeometry(r, len, cs, rs);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .32)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world ----------
const world = new THREE.Group(); scene.add(world);
const rnd = P.rng(7);

// ----- ground: painted sand (blotches + grit only — the board's bare sand) -----
{
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#c97a3c'; g.fillRect(0, 0, 1024, 1024);
  const blot = ['#b96f34', '#d98d47', '#a55f2e', '#cf8446', '#bd7438'];
  for (let i = 0; i < 900; i++) {
    g.fillStyle = blot[i % blot.length]; g.globalAlpha = 0.05 + rnd() * 0.10;
    g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 1024, 12 + rnd() * 60, 8 + rnd() * 40, rnd() * 3, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 5200; i++) { // grit
    g.fillStyle = rnd() > 0.5 ? '#8a4f24' : '#e8a862'; g.globalAlpha = 0.25 + rnd() * 0.4;
    g.fillRect(rnd() * 1024, rnd() * 1024, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  g.globalAlpha = 1;
  const gt = P.tex(c, 22, 22);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), toon({ map: gt }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; world.add(ground);
}

// ----- mesas: soft-shouldered lathe buttes on the horizon (board) -----
function butte(x, z, w, h, seed, col) {
  const R = w * 0.5;
  const prof = [[0.001, 0], [0.97, 0], [1.0, 0.07], [0.965, 0.30], [0.90, 0.55], [0.845, 0.72], [0.80, 0.84], [0.775, 0.92], [0.735, 1.0], [0.001, 1.0]]
    .map(([px, py]) => new THREE.Vector2(px * R, py * h));
  const m = add(new THREE.LatheGeometry(prof, 30), toon({ color: col }), x, 0, z, world, { cast: false });
  m.rotation.y = seed * 1.7;
  return m;
}
butte(7, -78, 13, 8.5, 1, '#bc6242'); butte(-24, -88, 21, 7, 2, '#b06a5e'); butte(30, -98, 25, 9, 3, '#a86a72');
butte(-44, -108, 27, 8, 4, '#a86a72'); butte(2, -122, 34, 10, 5, '#9c6474'); butte(-58, -76, 18, 4.5, 6, '#b06a5e'); butte(52, -84, 20, 5.5, 7, '#b06a5e');

// ----- acacia (top-left): leaning trunk, umbrella of soft canopy spheres -----
{
  const A = LAYOUT.acacia, g = new THREE.Group(); g.position.set(A.x, 0, A.z); g.rotation.y = 0.5; world.add(g);
  const bark = toon({ color: '#5f3d27' }), bark2 = toon({ color: '#6e452a' });
  const t1 = add(new THREE.CylinderGeometry(0.09, 0.15, 0.95, 18), bark, 0, 0.48, 0, g); t1.rotation.z = 0.10;
  const t2 = add(new THREE.CylinderGeometry(0.06, 0.10, 0.85, 18), bark, 0.14, 1.20, 0, g); t2.rotation.z = 0.16;
  for (const [bx, bz, rz, ry] of [[-0.85, 0.1, 0.85, 0.3], [0.75, -0.3, -0.8, -0.4], [0.1, 0.75, 0.5, 1.4], [-0.3, -0.7, -0.4, 2.4]]) {
    const br = add(new THREE.CylinderGeometry(0.03, 0.05, 0.9, 14), bark2, bx * 0.55, 1.60, bz * 0.55, g);
    br.rotation.set(bz * 0.5, ry, rz);
  }
  const greens = ['#5d7a2e', '#6d8c34', '#7fa345', '#54702a', '#678631'];
  const blobs = [[-0.9, 2.15, 0.1, 1.45], [0.35, 2.28, -0.3, 1.25], [-0.25, 2.05, 0.65, 1.05], [0.95, 2.12, 0.35, 0.95], [-1.55, 2.08, -0.35, 0.9], [0.2, 2.35, 0.15, 1.0], [1.35, 2.15, 0.2, 0.95]];
  blobs.forEach(([bx, by, bz, r], i) => { const m = add(sph(r, 22, 16), toon({ color: greens[i % greens.length] }), bx, by, bz, g, { cast: false }); m.scale.y = 0.36; });
  addBlob(THREE, world, A.x + 0.4, 0.012, A.z + 0.3, 4.6, 3.4, 0.5);
}

// ----- fallen log (right): smooth tapered trunk + rounded end + stub -----
const LOG = LAYOUT.log;
{
  const g = new THREE.Group(); g.position.set(LOG.x, 0, LOG.z); g.rotation.y = LOG.yaw; world.add(g);
  const bark = toon({ color: '#7d5133' }), bark2 = toon({ color: '#8a5f3a' });
  const l1 = add(new THREE.CylinderGeometry(0.185, 0.225, 2.5, 24), bark, 0, 0.20, 0, g); l1.rotation.x = Math.PI / 2;
  const l2 = add(new THREE.CylinderGeometry(0.13, 0.175, 1.1, 24), bark2, 0.10, 0.185, 1.65, g); l2.rotation.x = Math.PI / 2; l2.rotation.y = 0.22;
  add(new THREE.CircleGeometry(0.185, 24), toon({ color: '#a97c50' }), 0, 0.20, 1.255, g, { cast: false });
  const capE = add(sph(0.225, 20, 14), bark, 0, 0.20, -1.25, g); capE.scale.set(1, 1, 0.35);
  const stub = add(new THREE.CylinderGeometry(0.028, 0.05, 0.30, 14), bark2, -0.14, 0.40, 0.55, g); stub.rotation.z = 0.7;
  addBlob(THREE, world, LOG.x, 0.012, LOG.z, 1.6, 3.6, 0.7).rotation.z = -LOG.yaw;
}

// ----- rocks: ONLY the board's scatter — small red stones on the foreground
// sand, a few grey stones at the log's base. No boulders, no midground carpet.
{
  const r2 = P.rng(23);
  const reds = ['#b5452e', '#c2502f', '#a83e28', '#bd5030'].map((c) => toon({ color: c }));
  const greys = ['#8d8578', '#7c766b'].map((c) => toon({ color: c }));
  const stone = (x, z, r, mat) => {
    const m = add(sph(r, 16, 12), mat, x, r * 0.34, z, world, { cast: r > 0.075 });
    m.scale.y = 0.58; m.rotation.y = r2() * 3;
  };
  for (let i = 0; i < 17; i++) { // foreground band, as the board shows
    const x = -2.6 + r2() * 5.2, z = 0.95 + r2() * 1.6;
    if (Math.abs(x) < 0.48 && z < 1.2) continue;              // keep the paws clear
    if (x > 0.55 && x < 2.0 && z < 1.35) continue;            // log zone handled below
    stone(x, z, 0.03 + r2() * 0.04, reds[i % reds.length]);
  }
  stone(1.45, 0.78, 0.055, reds[1]); stone(1.78, 0.62, 0.045, reds[2]); stone(2.05, 0.92, 0.06, reds[0]); // red stones by the log
  stone(1.55, 0.98, 0.085, greys[0]); stone(1.88, 1.18, 0.07, greys[1]); stone(0.98, 1.08, 0.06, greys[0]); // grey at the log's base
}

// ----- dry grass: ONLY where the board shows it —
// left band behind the lion, bottom-left corner, one tuft by the bandaged
// paw, bottom-right corner. The open centre and foreground stay bare sand.
{
  const r3 = P.rng(11);
  const bladeCols = ['#eebd5e', '#e3aa48', '#d99b3f', '#eebd5e', '#e3aa48', '#c2a24a', '#a8c256', '#eebd5e'].map((c) => toon({ color: c }));
  const tuft = (x, z, hMax) => {
    const n = 10 + (r3() * 4 | 0);
    for (let i = 0; i < n; i++) {
      const h = hMax * (0.5 + r3() * 0.75);
      const m = new THREE.Mesh(caps(0.0085, h, 3, 8), bladeCols[(r3() * 8) | 0]);
      m.scale.set(1, 1, 0.45);
      m.position.set(x + (r3() - 0.5) * 0.17, h * 0.40, z + (r3() - 0.5) * 0.17);
      m.rotation.set((r3() - 0.5) * 0.9, 0, (r3() - 0.5) * 0.9);
      m.receiveShadow = true; world.add(m);
    }
  };
  for (let i = 0; i < 16; i++) tuft(-3.6 + r3() * 2.55, -1.6 + r3() * 2.1, 0.46);   // left band behind the lion
  for (let i = 0; i < 6; i++) tuft(-2.4 + r3() * 1.25, 1.75 + r3() * 1.2, 0.38);    // bottom-left corner
  tuft(0.55, 1.32, 0.26); tuft(0.82, 1.58, 0.22);                                   // by the bandaged paw
  for (let i = 0; i < 6; i++) tuft(1.65 + r3() * 1.0, 1.85 + r3() * 1.1, 0.38);     // bottom-right corner
}

// ----- cloud: the board's ONE flat lens cloud, upper right -----
const clouds = [];
{
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 256);
  const blob = (x, y, w, h, a) => { g.fillStyle = `rgba(255,244,235,${a})`; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); };
  for (let i = 0; i < 26; i++) blob(70 + i * 15 + (rnd() - 0.5) * 22, 138 + (rnd() - 0.5) * 14, 44 + rnd() * 30, 15 + rnd() * 9, 0.10);
  for (let i = 0; i < 20; i++) blob(80 + i * 19 + (rnd() - 0.5) * 16, 132 + (rnd() - 0.5) * 10, 38 + rnd() * 24, 13 + rnd() * 7, 0.13);
  g.fillStyle = 'rgba(255,244,235,0.55)'; g.fillRect(60, 140, 392, 4); // flat base
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false, color: '#ffd9c4', opacity: 0.95 }));
  m.position.set(20, 36, -145); m.scale.setScalar(24); m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
}

// ---------- leopard coat: painted rosettes on canvas (board) ----------
function rosetteTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#d99b3f'; g.fillRect(0, 0, 512, 512);
  const r = P.rng(41);
  for (let i = 0; i < 46; i++) {
    g.fillStyle = r() > 0.5 ? '#cf8f34' : '#e3aa4e'; g.globalAlpha = 0.25;
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 26 + r() * 50, 20 + r() * 38, r() * 3, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 110; i++) {
    const x = r() * 512, y = r() * 512, rad = 11 + r() * 10, a0 = r() * Math.PI * 2;
    g.strokeStyle = '#4a2c14'; g.lineWidth = 4.5 + r() * 2.5;
    for (let k = 0; k < 5; k++) {
      g.beginPath(); g.arc(x, y, rad, a0 + k * 1.26 + r() * 0.2, a0 + k * 1.26 + 0.75 + r() * 0.25); g.stroke();
    }
    g.fillStyle = '#b57a28'; g.beginPath(); g.arc(x, y, rad * 0.34, 0, 7); g.fill();
  }
  for (let i = 0; i < 60; i++) {
    g.fillStyle = '#4a2c14'; g.beginPath(); g.arc(r() * 512, r() * 512, 2.5 + r() * 3.5, 0, 7); g.fill();
  }
  return P.tex(c, 1, 1);
}
const leoTex = rosetteTex();
const leoMat = (rx = 2, ry = 1) => { const t = leoTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return toon({ map: t }); };

// ---------- cast: smooth rounded bodies ----------
const COAT = toon({ color: '#d99a4e' }), COAT_D = toon({ color: '#c08340' }), MUZZLE = toon({ color: '#eec27f' }),
  MANE = toon({ color: '#46281a' }), MANE2 = toon({ color: '#54301e' }),
  DARK = toon({ color: '#241a12' }), WHITE = toon({ color: '#f4ecdc' }), WRAP = toon({ color: '#ddd2ba' });

// ----- the lion, lying, chin low, bandaged foreleg stretched toward camera -----
// (board: the bandaged leg is the one reaching to frame-left of his face)
function makeLion() {
  const g = new THREE.Group(); g.position.set(LAYOUT.lion.x, 0, LAYOUT.lion.z); scene.add(g);
  const body = add(sph(0.5), COAT, -0.27, 0.285, -0.68, g); body.scale.set(0.78, 0.60, 1.28); body.rotation.y = 0.30;
  const chest = add(sph(0.335), COAT, -0.03, 0.26, 0.05, g); chest.scale.set(1.0, 0.82, 1.05);
  for (const sx of [-1, 1]) {
    const h = add(sph(0.29), COAT, sx * 0.315, 0.235, -0.78, g); h.scale.set(0.55, 0.82, 1.15); h.rotation.y = -sx * 0.2;
    add(sph(0.075), COAT_D, sx * 0.36, 0.035, -0.42, g).scale.set(1, 0.45, 1.5);
  }
  // tail curving along the ground to the left, dark tuft cluster
  let tp = [-0.40, 0.10, -1.16];
  for (let i = 0; i < 5; i++) { add(sph(0.042 - i * 0.003), COAT_D, tp[0] - i * 0.088, Math.max(0.035, tp[1] - i * 0.016), tp[2] + i * 0.028, g); }
  add(sph(0.078), MANE, -0.99, 0.06, -1.01, g);
  add(sph(0.058), MANE2, -0.94, 0.10, -0.95, g);
  add(sph(0.052), MANE, -1.03, 0.03, -0.93, g);
  // mane: a full rounded mass behind the face + a ring of soft overlapping
  // spheres framing it — a ruff, never wedges or petals
  const mane = add(sph(0.40), MANE, 0, 0.40, 0.24, g); mane.scale.set(1.08, 1.10, 0.60);
  const mane2 = add(sph(0.36), MANE2, 0, 0.355, 0.10, g); mane2.scale.set(1.10, 1.0, 0.62);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.26;
    const rr = 0.158 + (i % 2) * 0.018;
    const m = add(sph(rr), i % 2 ? MANE2 : MANE, Math.cos(a) * 0.228, 0.40 + Math.sin(a) * 0.228, 0.315 + ((i * 7) % 3 - 1) * 0.022, g);
    m.scale.set(1, 1, 0.8);
  }
  add(sph(0.15), MANE, 0, 0.665, 0.30, g).scale.set(1.15, 0.8, 0.8); // top mass
  for (const sx of [-1, 1]) add(sph(0.125), MANE2, sx * 0.205, 0.265, 0.33, g); // cheek masses
  // head
  const headG = new THREE.Group(); headG.position.set(0, 0.40, 0.47); g.add(headG);
  add(sph(0.215), COAT, 0, 0, 0, headG).scale.set(1.02, 1.02, 1.0);
  add(sph(0.118), MUZZLE, 0, -0.075, 0.135, headG).scale.set(1.20, 0.74, 0.95);
  add(sph(0.072), MUZZLE, 0, -0.135, 0.12, headG).scale.set(1.1, 0.6, 0.9);
  add(sph(0.034), std('#3a2015', { roughness: 0.45 }), 0, -0.028, 0.24, headG, { cast: false }).scale.set(1.3, 0.72, 0.8);
  const eyes = {}, ears = {};
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(sx * 0.090, 0.034, 0.165); headG.add(eg);
    add(sph(0.030), std('#b06a1e', { roughness: 0.3 }), 0, 0, 0, eg, { cast: false });
    add(sph(0.015), DARK, 0, 0, 0.020, eg, { cast: false });
    const lid = add(sph(0.054), COAT_D, sx * 0.090, 0.070, 0.148, headG, { cast: false }); lid.scale.set(1.15, 0.42, 0.8); lid.rotation.x = -0.4;
    const ear = new THREE.Group(); ear.position.set(sx * 0.148, 0.148, -0.055); headG.add(ear);
    add(sph(0.050), COAT, 0, 0, 0, ear).scale.set(1, 1, 0.55);
    add(sph(0.031), toon({ color: '#a06a38' }), 0, 0, 0.018, ear, { cast: false }).scale.set(1, 1, 0.4);
    eyes[sx] = eg; ears[sx] = ear;
  }
  // forelegs stretched forward along the ground; the -X leg (frame-left)
  // is the long one and carries the bandage, as in the board
  const mkLeg = (sx, yaw, len, pawZ) => {
    const lg = new THREE.Group(); lg.position.set(sx * 0.165, 0.20, 0.16); lg.rotation.y = yaw; g.add(lg);
    const cap = add(caps(0.056, len), COAT, 0, -0.135, len / 2 + 0.06, lg); cap.rotation.x = Math.PI / 2;
    add(sph(0.09), COAT, 0.005 * sx, -0.155, pawZ, lg).scale.set(1.02, 0.52, 1.4);
    for (const tx of [-0.045, 0, 0.045]) add(sph(0.030), COAT_D, tx, -0.168, pawZ + 0.105, lg, { cast: false }).scale.set(1, 0.6, 1.1);
    return lg;
  };
  const legBand = mkLeg(-1, 0.14, 0.46, 0.60);
  mkLeg(1, -0.10, 0.34, 0.44);
  // the bandage: off-white sleeve + wrap rings on the -X foreleg
  const bg = new THREE.Group(); bg.position.set(0, -0.135, 0.335); bg.rotation.z = -0.04; legBand.add(bg);
  const sleeve = add(new THREE.CylinderGeometry(0.066, 0.068, 0.20, 24), WHITE, 0, 0, 0, bg); sleeve.rotation.x = Math.PI / 2;
  for (const dz of [-0.065, 0, 0.065]) add(new THREE.TorusGeometry(0.067, 0.008, 10, 28), WRAP, 0, 0, dz, bg, { cast: false });
  addBlob(THREE, world, LAYOUT.lion.x - 0.05, 0.012, LAYOUT.lion.z - 0.2, 1.9, 2.7, 0.8);
  return { root: g, headG, chest, eyes, ears };
}

// ----- the jackal, standing behind-left, looking down at the lion -----
function makeJackal() {
  const J = LAYOUT.jackal, g = new THREE.Group(); g.position.set(J.x, 0, J.z); g.rotation.y = J.yaw; scene.add(g);
  const coat = toon({ color: '#c05a28' }), dark = toon({ color: '#8a3f1e' }), cream = toon({ color: '#e8d9c0' });
  const legs = {};
  for (const [k, lx, lz] of [['FL', 0.088, 0.155], ['FR', -0.088, 0.155], ['BL', 0.088, -0.155], ['BR', -0.088, -0.155]]) {
    const lg = new THREE.Group(); lg.position.set(lx, 0.58, lz); g.add(lg);
    add(caps(0.031, 0.22), coat, 0, -0.15, 0, lg);
    add(caps(0.023, 0.18), dark, 0, -0.42, 0, lg);
    add(sph(0.033), dark, 0, -0.565, 0.012, lg, { cast: false }).scale.set(1, 0.55, 1.35);
    legs[k] = lg;
  }
  const bodyG = new THREE.Group(); bodyG.position.set(0, 0.60, 0); g.add(bodyG);
  add(sph(0.21), coat, 0, 0, 0, bodyG).scale.set(0.74, 0.80, 1.28);
  add(sph(0.15), cream, 0, -0.045, 0.115, bodyG).scale.set(0.8, 0.95, 0.9);
  add(sph(0.17), coat, 0, 0.01, -0.155, bodyG).scale.set(0.78, 0.82, 1.0);
  const neck = add(caps(0.072, 0.14), coat, 0, 0.13, 0.215, bodyG); neck.rotation.x = -0.5;
  const headG = new THREE.Group(); headG.position.set(0, 0.235, 0.295); bodyG.add(headG);
  add(sph(0.092), coat, 0, 0, 0, headG).scale.set(0.84, 0.88, 1.02);
  add(sph(0.056), coat, 0, -0.02, 0.105, headG).scale.set(0.62, 0.58, 1.55);
  add(sph(0.021), DARK, 0, -0.012, 0.185, headG, { cast: false });
  const eyes = {};
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(sx * 0.041, 0.018, 0.070); headG.add(eg);
    add(sph(0.0155), std('#b06a1e', { roughness: 0.3 }), 0, 0, 0, eg, { cast: false });
    add(sph(0.008), DARK, 0, 0, 0.010, eg, { cast: false });
    const ear = add(new THREE.ConeGeometry(0.047, 0.165, 16), coat, sx * 0.056, 0.105, -0.005, headG); ear.rotation.z = -sx * 0.14;
    add(new THREE.ConeGeometry(0.026, 0.10, 14), toon({ color: '#e0a0a8' }), sx * 0.056, 0.095, 0.012, headG, { cast: false }).rotation.z = -sx * 0.14;
    eyes[sx] = eg;
  }
  let tp = [0, 0.05, -0.27];
  for (let i = 0; i < 4; i++) add(sph(0.031 - i * 0.003), i === 3 ? toon({ color: '#3a2418' }) : coat, tp[0], tp[1] - i * 0.055, tp[2] - i * 0.042, bodyG);
  addBlob(THREE, world, J.x, 0.012, J.z, 0.85, 1.25, 0.8);
  return { root: g, headG, eyes };
}

// ----- the leopard, standing behind-right, rosettes, green eyes -----
function makeLeopard() {
  const L = LAYOUT.leopard, g = new THREE.Group(); g.position.set(L.x, 0, L.z); g.rotation.y = L.yaw; scene.add(g);
  const pale = toon({ color: '#e9d9b8' });
  const legM = toon({ color: '#d99b3f' });
  for (const [lx, lz] of [[0.105, 0.17], [-0.105, 0.17], [0.105, -0.17], [-0.105, -0.17]]) {
    const lg = new THREE.Group(); lg.position.set(lx, 0.60, lz); g.add(lg);
    add(caps(0.052, 0.24), legM, 0, -0.17, 0, lg);
    add(caps(0.038, 0.18), legM, 0, -0.46, 0, lg);
    add(sph(0.046), pale, 0, -0.58, 0.014, lg, { cast: false }).scale.set(1, 0.55, 1.35);
  }
  const bodyG = new THREE.Group(); bodyG.position.set(0, 0.63, 0); g.add(bodyG);
  add(sph(0.25), leoMat(2, 1), 0, 0, 0, bodyG).scale.set(0.82, 0.88, 1.45);
  add(sph(0.15), pale, 0, -0.02, 0.10, bodyG).scale.set(0.75, 0.85, 0.8);
  const neck = add(caps(0.095, 0.12), leoMat(1, 1), 0, 0.12, 0.235, bodyG); neck.rotation.x = -0.45;
  const headG = new THREE.Group(); headG.position.set(0, 0.205, 0.325); bodyG.add(headG);
  add(sph(0.112), leoMat(1, 1), 0, 0, 0, headG).scale.set(0.96, 0.90, 1.0);
  add(sph(0.062), pale, 0, -0.045, 0.085, headG).scale.set(1.15, 0.7, 0.9);
  add(sph(0.020), std('#7a3b2e', { roughness: 0.45 }), 0, -0.016, 0.148, headG, { cast: false }).scale.set(1.3, 0.7, 0.8);
  const eyes = {};
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(sx * 0.050, 0.020, 0.090); headG.add(eg);
    add(sph(0.0175), std('#3f7a2e', { roughness: 0.3 }), 0, 0, 0, eg, { cast: false });
    add(sph(0.009), DARK, 0, 0, 0.011, eg, { cast: false });
    add(sph(0.042), leoMat(1, 1), sx * 0.075, 0.085, -0.01, headG).scale.set(1, 1, 0.5);
    eyes[sx] = eg;
  }
  const tailSegs = []; let parent = bodyG; const tb = new THREE.Group(); tb.position.set(0, 0.06, -0.30); bodyG.add(tb); parent = tb;
  for (let i = 0; i < 6; i++) {
    const j = new THREE.Group(); if (i > 0) j.position.set(0, -0.042, -0.058); parent.add(j);
    const sm = add(sph(0.028 - i * 0.002, 16, 12), leoMat(1, 1), 0, -0.021, -0.029, j, { cast: false }); sm.scale.set(1, 1, 1.9);
    if (i === 0) j.rotation.x = 0.5;
    tailSegs.push(j); parent = j;
  }
  addBlob(THREE, world, L.x, 0.012, L.z, 1.0, 1.5, 0.8);
  return { root: g, headG, eyes, tailSegs };
}

// ----- the crow, glossy black, standing ON the log -----
function makeCrow() {
  const C = LAYOUT.crow, g = new THREE.Group(); g.position.set(C.x, 0.378, C.z); g.rotation.y = C.yaw; scene.add(g);
  const black = std('#17141f', { roughness: 0.34, metalness: 0.25, envMapIntensity: 1.5 * CFG.envI });
  const wingM = std('#251d3a', { roughness: 0.38, metalness: 0.2, envMapIntensity: 1.3 * CFG.envI });
  for (const sx of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.085, 10), std('#2c2c34'), sx * 0.028, 0.043, 0.01, g, { cast: false });
    add(sph(0.020), std('#2c2c34'), sx * 0.028, 0.004, 0.022, g, { cast: false }).scale.set(1, 0.3, 1.7);
  }
  const bodyG = new THREE.Group(); bodyG.position.set(0, 0.10, 0); bodyG.rotation.x = -0.45; g.add(bodyG);
  add(sph(0.105), black, 0, 0.02, 0, bodyG).scale.set(0.88, 0.98, 1.3);
  for (const sx of [-1, 1]) { const w = add(sph(0.085), wingM, sx * 0.082, 0.025, -0.02, bodyG); w.scale.set(0.28, 0.75, 1.25); w.rotation.z = -sx * 0.12; }
  const tail = add(sph(0.07), black, 0, -0.045, -0.155, bodyG); tail.scale.set(0.75, 0.16, 1.6); tail.rotation.x = 0.5;
  const headG = new THREE.Group(); headG.position.set(0, 0.105, 0.075); bodyG.add(headG);
  add(sph(0.060), black, 0, 0, 0, headG).scale.set(0.92, 0.95, 1.05);
  const beak = add(new THREE.ConeGeometry(0.019, 0.085, 16), std('#26222c', { roughness: 0.45 }), 0, -0.008, 0.088, headG, { cast: false }); beak.rotation.x = Math.PI / 2 + 0.22;
  for (const sx of [-1, 1]) {
    add(sph(0.0165), std('#f2f2f2', { roughness: 0.3 }), sx * 0.034, 0.014, 0.038, headG, { cast: false });
    add(sph(0.0085), DARK, sx * 0.040, 0.014, 0.048, headG, { cast: false });
  }
  return { root: g, headG };
}

const lion = makeLion();
const jackal = makeJackal();
const leopard = makeLeopard();
const crow = makeCrow();

// ---------- render targets & post (kit machinery, unchanged) ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card) continue;
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9);
    }
    return e * (1. - smoothstep(30., 90., d)*.92);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
dofScene.children[0].material.toneMapped = false;

// ---------- per-frame state ----------
const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
}
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}
let _envRT = null, _envKey = '';
const applyEnv = (L, key) => {
  if (!CFG.env || key === _envKey) return;
  _envKey = key;
  const rt = buildEnvironment(renderer, THREE, L);
  if (_envRT) _envRT.texture.dispose();
  _envRT = rt; scene.environment = rt.texture;
};
const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

function worldState(Wd, f) {
  const b = Wd.lion.breath;
  lion.chest.scale.set(1.0 + 0.012 * b, 0.82 + 0.03 * b, 1.05 + 0.02 * b);
  lion.headG.position.y = 0.40 + 0.004 * Math.sin(f * (Math.PI * 2) / 74 + 0.6);
  for (const sx of [-1, 1]) lion.eyes[sx].scale.set(1, Math.max(0.1, Wd.lion.eye), 1);
  lion.ears[-1].rotation.x = -Wd.lion.earFlick * 0.35;
  jackal.headG.rotation.x = Wd.jackal.headPitch; jackal.headG.rotation.y = Wd.jackal.headYaw;
  for (const sx of [-1, 1]) jackal.eyes[sx].scale.set(1, Math.max(0.1, Wd.jackal.eye), 1);
  leopard.headG.rotation.x = Wd.leopard.headPitch;
  leopard.tailSegs.forEach((j, i) => { j.rotation.y = Math.sin(Wd.leopard.tailPhase - i * 0.7) * 0.13 * (i / 5 + 0.3); });
  for (const sx of [-1, 1]) leopard.eyes[sx].scale.set(1, Math.max(0.1, Wd.leopard.eye), 1);
  crow.headG.rotation.y = Wd.crow.headYaw; crow.headG.rotation.x = Wd.crow.headPitch;
}

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  applyEnv(L, CFG.preset || S.light);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  worldState(worldAt(f), f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  const D = dofAt(f);
  inkU.px.value = 1.15; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
