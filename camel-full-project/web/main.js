// Camel film — FULL production (coded). Faceted low-poly cast in a Ricks-style
// savanna, story/camera in story.js. Pipeline (colour -> normal/depth -> ink
// -> DOF) is the kit's; the world, cast and cameras are this film's own.
// Cast are real 3D bodies — no cards, no stick figures.
import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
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

// ---------- materials: flat-shaded standard (the board's low-poly game look) ----------
const std = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.55 * CFG.envI, ...opts });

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
const sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const ico = (r) => new THREE.IcosahedronGeometry(r, 0);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .50)); if(vP.y<0.) c = hor;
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

// ----- ground: painted sand, blotched and speckled -----
{
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#c97a3c'; g.fillRect(0, 0, 1024, 1024);
  const blot = ['#b96f34', '#d98d47', '#a55f2e', '#cf8446', '#bd7438'];
  for (let i = 0; i < 900; i++) {
    g.fillStyle = blot[i % blot.length]; g.globalAlpha = 0.10 + rnd() * 0.16;
    g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 1024, 12 + rnd() * 60, 8 + rnd() * 40, rnd() * 3, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = rnd() > 0.5 ? '#8a4f24' : '#e8a862'; g.globalAlpha = 0.25 + rnd() * 0.4;
    g.fillRect(rnd() * 1024, rnd() * 1024, 1 + rnd() * 3, 1 + rnd() * 2);
  }
  for (let i = 0; i < 130; i++) {
    g.fillStyle = '#c2a24a'; g.globalAlpha = 0.10 + rnd() * 0.12;
    g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 1024, 14 + rnd() * 34, 10 + rnd() * 22, rnd() * 3, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  const gt = P.tex(c, 22, 22);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ map: gt, roughness: 1, metalness: 0, envMapIntensity: 0.25 * CFG.envI }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; world.add(ground);
}

// ----- mesas: stacked faceted buttes, 4 tiers with eroded offsets -----
function butte(x, z, w, h, seed) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = seed * 1.7; world.add(g);
  const mBase = std('#a34a34', { roughness: 1 }), mLow = std('#b3563e', { roughness: 1 }), mMid = std('#c97452', { roughness: 1 }), mCap = std('#e09a6d', { roughness: 1 });
  const tiers = [
    [0.60, 0.30, mBase, 0.0], [0.50, 0.26, mLow, 0.35], [0.42, 0.24, mMid, 0.8], [0.46, 0.13, mCap, 1.25],
  ];
  let y = 0;
  tiers.forEach(([wr, hr, m, ry], i) => {
    const t = add(new THREE.CylinderGeometry(w * wr * 0.86, w * wr, h * hr * 2, 7), m, (seed * 7 + i * 3) % 5 * w * 0.012 - w * 0.02, y + h * hr, 0, g, { cast: false });
    t.rotation.y = ry; y += h * hr * 2;
  });
  for (let i = 0; i < 3; i++) { // fallen slabs at the base
    const s = add(ico(w * 0.045 + 0.2), mLow, (rnd() - 0.5) * w * 0.9, 0.15, w * 0.32 + rnd() * 1.2, g, { cast: false });
    s.scale.y = 0.6;
  }
  return g;
}
butte(7, -78, 13, 8.5, 1); butte(-24, -88, 21, 7, 2); butte(30, -98, 25, 9, 3);
butte(-44, -108, 27, 8, 4); butte(2, -122, 34, 10, 5); butte(-58, -76, 18, 4.5, 6); butte(52, -84, 20, 5.5, 7);
butte(-8.5, -26, 7, 3.4, 8); butte(10.0, -28, 8, 3.0, 9); // near formations for mid-depth

// ----- acacia: leaning trunk, umbrella of faceted canopy blobs (top-left) -----
{
  const A = LAYOUT.acacia, g = new THREE.Group(); g.position.set(A.x, 0, A.z); g.rotation.y = 0.5; world.add(g);
  const bark = std('#5f3d27'), bark2 = std('#6e452a');
  const t1 = add(new THREE.CylinderGeometry(0.09, 0.15, 0.95, 7), bark, 0, 0.48, 0, g); t1.rotation.z = 0.10;
  const t2 = add(new THREE.CylinderGeometry(0.06, 0.10, 0.85, 7), bark, 0.14, 1.20, 0, g); t2.rotation.z = 0.16;
  for (const [bx, bz, rz, ry] of [[-0.85, 0.1, 0.85, 0.3], [0.75, -0.3, -0.8, -0.4], [0.1, 0.75, 0.5, 1.4], [-0.3, -0.7, -0.4, 2.4]]) {
    const br = add(new THREE.CylinderGeometry(0.03, 0.05, 0.9, 6), bark2, bx * 0.55, 1.60, bz * 0.55, g);
    br.rotation.set(bz * 0.5, ry, rz);
  }
  const greens = ['#5d7a2e', '#6d8c34', '#7fa345', '#54702a', '#678631'];
  const blobs = [[-0.9, 2.15, 0.1, 1.45], [0.35, 2.28, -0.3, 1.25], [-0.25, 2.05, 0.65, 1.05], [0.95, 2.12, 0.35, 0.95], [-1.55, 2.08, -0.35, 0.9], [0.2, 2.35, 0.15, 1.0], [1.35, 2.15, 0.2, 0.95]];
  blobs.forEach(([bx, by, bz, r], i) => { const m = add(ico(r), std(greens[i % greens.length], { roughness: 1 }), bx, by, bz, g, { cast: false }); m.scale.y = 0.36; });
  addBlob(THREE, world, A.x + 0.4, 0.012, A.z + 0.3, 4.6, 3.4, 0.5);
}

// ----- background trees (distant cousins of the acacia) -----
function bgTree(x, z, s, seed) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = seed * 2.1; world.add(g);
  const bark = std('#54382a', { roughness: 1 });
  const t = add(new THREE.CylinderGeometry(0.10 * s, 0.17 * s, 1.6 * s, 7), bark, 0, 0.8 * s, 0, g, { cast: false }); t.rotation.z = 0.07 * s;
  const greens = ['#5d7a2e', '#6d8c34', '#54702a'];
  [[-0.8, 1.95, 0.1, 1.15], [0.55, 2.1, -0.25, 0.95], [0.0, 1.85, 0.5, 0.8]].forEach(([bx, by, bz, r], i) => {
    const m = add(ico(r * s), std(greens[i % 3], { roughness: 1 }), bx * s, by * s, bz * s, g, { cast: false }); m.scale.y = 0.38;
  });
  return g;
}
bgTree(-4.6, -6.5, 1.25, 3); bgTree(5.2, -7.5, 1.55, 5); bgTree(-7.5, -11, 1.8, 8);

// ----- fallen log (right): two tapered cylinders + broken stub + end grain -----
const LOG = LAYOUT.log;
{
  const g = new THREE.Group(); g.position.set(LOG.x, 0, LOG.z); g.rotation.y = LOG.yaw; world.add(g);
  const bark = std('#7d5133'), bark2 = std('#8a5f3a');
  const l1 = add(new THREE.CylinderGeometry(0.185, 0.225, 2.5, 9), bark, 0, 0.20, 0, g); l1.rotation.x = Math.PI / 2;
  const l2 = add(new THREE.CylinderGeometry(0.13, 0.175, 1.1, 9), bark2, 0.10, 0.185, 1.65, g); l2.rotation.x = Math.PI / 2; l2.rotation.y = 0.22;
  add(new THREE.CircleGeometry(0.185, 9), std('#a97c50'), 0, 0.20, 1.255, g, { cast: false });
  const stub = add(new THREE.CylinderGeometry(0.028, 0.05, 0.30, 6), bark2, -0.13, 0.40, -0.5, g); stub.rotation.z = 0.7;
  addBlob(THREE, world, LOG.x, 0.012, LOG.z, 1.6, 3.6, 0.7).rotation.z = -LOG.yaw;
}

// ----- the bare corner: dead bushes + a tipped basket (the empty larder) -----
{
  const g = new THREE.Group(); g.position.set(-4.3, 0, -4.8); g.rotation.y = 0.7; world.add(g);
  const dead = std('#6e5a48', { roughness: 1 }), dead2 = std('#7d6852', { roughness: 1 });
  for (const [ox, oz, lean] of [[-0.5, 0.2, 0.3], [0.45, -0.3, -0.25], [0.05, 0.55, 0.1]]) {
    const b = new THREE.Group(); b.position.set(ox, 0, oz); b.rotation.z = lean; g.add(b);
    for (let i = 0; i < 5; i++) {
      const br = add(new THREE.CylinderGeometry(0.008, 0.02, 0.55 + (i % 3) * 0.12, 5), i % 2 ? dead : dead2, 0, 0.3, 0, b, { cast: false });
      br.rotation.set((i - 2) * 0.16, i * 1.26, (i - 2) * 0.30); br.position.x = (i - 2) * 0.05;
    }
  }
  const patch = add(new THREE.CircleGeometry(0.95, 10), std('#8a5a30', { roughness: 1 }), 0.1, 0.006, 0.1, g, { cast: false });
  patch.rotation.x = -Math.PI / 2;
  const bk = new THREE.Group(); bk.position.set(0.85, 0.16, 0.55); bk.rotation.set(1.25, 0.4, 0.3); g.add(bk);
  const weave = std('#a97c50', { roughness: 1 }), weave2 = std('#8a5f3a', { roughness: 1 });
  [0.13, 0.165, 0.20].forEach((r, i) => { const t = add(new THREE.TorusGeometry(r, 0.018, 6, 14), i % 2 ? weave : weave2, 0, i * 0.055, 0, bk, { cast: false }); t.rotation.x = Math.PI / 2; });
  add(new THREE.CircleGeometry(0.13, 10), weave2, 0, 0, 0, bk, { cast: false }).rotation.x = Math.PI / 2;
}

// ----- scattered rocks, bushes + grass tufts (dressed, three layers) -----
{
  const rockCols = ['#b45a38', '#c2704a', '#96603f', '#b09a80', '#bd6540'];
  for (let i = 0; i < 60; i++) {
    const a = rnd() * Math.PI * 2, d = 1.25 + Math.pow(rnd(), 1.6) * 13;
    const x = Math.cos(a) * d, z = Math.sin(a) * d - 0.5;
    if (Math.abs(x) < 0.85 && z > 0.4 && z < 2.4) continue;
    const r = 0.03 + rnd() * (d < 3.5 ? 0.055 : 0.11);
    const m = add(ico(r), std(rockCols[i % rockCols.length]), x, r * 0.38, z, world, { cast: r > 0.08 });
    m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); m.scale.y = 0.7;
  }
  for (const [x, z, r] of [[2.9, -5.6, 0.55], [-3.6, -6.8, 0.7], [4.6, -12, 0.9], [-6.8, -13, 1.0], [6.4, -4.2, 0.4]]) {
    const m = add(ico(r), std('#a34a36'), x, r * 0.4, z, world); m.scale.y = 0.75; m.rotation.y = rnd() * 3;
    addBlob(THREE, world, x, 0.011, z, r * 2.4, r * 2.4, 0.6);
  }
  // low bushes: short trunk + flattened green blobs (Gemini concept, our scale)
  const bushGreens = ['#5d7a2e', '#6d8c34', '#7fa345', '#54702a'];
  for (const [x, z, s] of [[-2.8, -4.6, 1.0], [3.4, -3.4, 0.85], [-4.4, -1.8, 1.1], [4.8, -6.0, 1.2], [-2.2, -7.6, 0.9], [2.2, -8.8, 1.05], [-5.8, -4.4, 0.8]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g);
    add(new THREE.CylinderGeometry(0.025 * s, 0.045 * s, 0.30 * s, 6), std('#5f3d27'), 0, 0.15 * s, 0, g, { cast: false });
    for (let i = 0; i < 4; i++) {
      const m = add(ico((0.20 + rnd() * 0.12) * s), std(bushGreens[(rnd() * 4) | 0], { roughness: 1 }), (rnd() - 0.5) * 0.4 * s, (0.34 + rnd() * 0.14) * s, (rnd() - 0.5) * 0.4 * s, g, { cast: false });
      m.scale.y = 0.55;
    }
    addBlob(THREE, world, x, 0.011, z, 1.1 * s, 1.1 * s, 0.5);
  }
  const tuftCols = ['#eebd5e', '#e3aa48', '#a8c256', '#f2d67e', '#8fae4a'].map((c) => std(c, { roughness: 1 }));
  const blade = new THREE.ConeGeometry(0.03, 1, 5);
  const tuft = (x, z, hMax) => {
    const n = 7 + (rnd() * 3 | 0);
    for (let i = 0; i < n; i++) {
      const h = hMax * (0.55 + rnd() * 0.6);
      const m = new THREE.Mesh(blade, tuftCols[(rnd() * 5) | 0]);
      m.scale.set(1, h, 1); m.position.set(x + (rnd() - 0.5) * 0.14, h / 2, z + (rnd() - 0.5) * 0.14);
      m.rotation.set((rnd() - 0.5) * 0.4, 0, (rnd() - 0.5) * 0.4); m.receiveShadow = true; world.add(m);
    }
  };
  for (let i = 0; i < 170; i++) {
    const a = rnd() * Math.PI * 2, d = 0.95 + Math.pow(rnd(), 1.4) * 10.5;
    const x = Math.cos(a) * d, z = Math.sin(a) * d - 0.6;
    if (Math.abs(x) < 1.05 && z > -1.9 && z < 1.5) continue;
    tuft(x, z, 0.34);
  }
  for (let i = 0; i < 26; i++) tuft(-4.4 + rnd() * 3.0, -3.4 + rnd() * 3.8, 0.52);
  for (let i = 0; i < 14; i++) tuft(2.6 + rnd() * 2.6, -3.2 + rnd() * 2.4, 0.4);
  for (let i = 0; i < 20; i++) tuft(-3.4 + rnd() * 6.8, -4.6 + rnd() * 1.4, 0.46); // back band
  for (let i = 0; i < 30; i++) { const x = -1.6 + rnd() * 3.4; if (Math.abs(x) < 0.8) continue; tuft(x, 1.7 + rnd() * 1.3, 0.3); }
  for (let i = 0; i < 26; i++) { const x = -2.0 + rnd() * 4.2; if (Math.abs(x) < 0.7) continue; tuft(x, 2.05 + rnd() * 0.6, 0.27); }
  for (let i = 0; i < 16; i++) { const x = (0.75 + rnd() * 1.6) * (i % 2 ? 1 : -1); tuft(x, 0.95 + rnd() * 1.5, 0.20); } // foreground tufts at the stage edge
  for (let i = 0; i < 12; i++) { // small red rocks in the foreground, board-style
    const x = (0.7 + rnd() * 1.9) * (i % 2 ? 1 : -1), z = 0.9 + rnd() * 1.8, r = 0.035 + rnd() * 0.05;
    const m2 = add(ico(r), std(rockCols[i % rockCols.length]), x, r * 0.38, z, world, { cast: false });
    m2.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); m2.scale.y = 0.7;
  }
}

// ----- clouds: two flat sunset billboards -----
const clouds = [];
for (const [x, y, z, s, seed, tint] of [[52, 33, -140, 26, 3, '#ffd9c0'], [-66, 42, -150, 34, 8, '#f7c9b8']]) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 400;
  const pen = new T.Pen(c.getContext('2d')); pen.ol = 0; T.fxCloud(pen, seed);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false, color: tint, opacity: 0.9 }));
  m.position.set(x, y, z); m.scale.setScalar(s); m.userData.ndSkip = true; m.userData.tint = tint; m.renderOrder = -1; scene.add(m); clouds.push(m);
}

// ----- props: the water bowl (leaf cup) and the leaf pile -----
const bowl = new THREE.Group(); bowl.position.set(0.42, 0, 1.0); world.add(bowl);
{
  const leaf = add(sph(0.155, 9, 6), std('#5d7a2e', { roughness: 1 }), 0, 0.018, 0, bowl, { cast: false }); leaf.scale.set(1, 0.32, 1);
  const leaf2 = add(sph(0.13, 9, 6), std('#6d8c34', { roughness: 1 }), 0.05, 0.014, 0.04, bowl, { cast: false }); leaf2.scale.set(1, 0.3, 1);
  const water = add(new THREE.CircleGeometry(0.112, 12), std('#8fc6d8', { roughness: 0.08, metalness: 0.05, envMapIntensity: 2.4 * CFG.envI }), 0, 0.040, 0, bowl, { cast: false });
  water.rotation.x = -Math.PI / 2;
  addBlob(THREE, world, 0.42, 0.011, 1.0, 0.5, 0.5, 0.55);
}
const pile = new THREE.Group(); pile.position.set(0.52, 0, 0.80); world.add(pile);
{
  const greens = ['#5d7a2e', '#6d8c34', '#7fa345', '#8fae4a'];
  [[0, 0.05, 0, 0.20], [0.14, 0.04, 0.08, 0.15], [-0.13, 0.045, 0.06, 0.16], [0.03, 0.09, -0.05, 0.13], [-0.05, 0.035, -0.13, 0.12]].forEach(([x, y, z, r], i) => {
    const m = add(ico(r), std(greens[i % 4], { roughness: 1 }), x, y, z, pile, { cast: false }); m.scale.y = 0.5;
  });
  addBlob(THREE, world, 0.52, 0.011, 0.80, 0.62, 0.62, 0.5);
}

// ---------- leopard coat: painted rosettes on canvas ----------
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
const leoMat = (rx = 2, ry = 1) => { const t = leoTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, flatShading: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.5 * CFG.envI }); };

// ---------- cast materials ----------
const COAT = std('#d99a4e'), COAT_D = std('#c08340'), MUZZLE = std('#eec27f'), MANE = std('#46281a'), MANE2 = std('#54301e'),
  DARK = std('#241a12'), WHITE = std('#f4ecdc', { roughness: 1 }), WRAP = std('#ddd2ba', { roughness: 1 });

// ----- the lion, lying, chin low, bandaged foreleg stretched toward camera -----
// Face rebuilt per the board: long muzzle + jaw, brow ridges, weary lids, and a
// full ring of faceted mane wedges around the face (Gemini pass idea, integrated
// by hand; the bandage and body are the proven proof build).
function makeLion() {
  const g = new THREE.Group(); g.position.set(LAYOUT.lion.x, 0, LAYOUT.lion.z); scene.add(g);
  const body = add(sph(0.5, 9, 7), COAT, -0.27, 0.285, -0.68, g); body.scale.set(0.78, 0.60, 1.28); body.rotation.y = 0.30;
  const chest = add(sph(0.335, 9, 7), COAT, -0.03, 0.26, 0.05, g); chest.scale.set(1.0, 0.82, 1.05);
  for (const sx of [-1, 1]) {
    const h = add(sph(0.29, 8, 6), COAT, sx * 0.315, 0.235, -0.78, g); h.scale.set(0.55, 0.82, 1.15); h.rotation.y = -sx * 0.2;
    add(sph(0.075, 7, 5), COAT_D, sx * 0.36, 0.035, -0.42, g).scale.set(1, 0.45, 1.5);
  }
  let tp = [-0.40, 0.10, -1.16];
  for (let i = 0; i < 5; i++) { add(sph(0.042 - i * 0.003, 7, 5), COAT_D, tp[0] - i * 0.088, Math.max(0.035, tp[1] - i * 0.016), tp[2] + i * 0.028, g); }
  add(ico(0.075), MANE, -0.98, 0.06, -1.0, g);
  // back mane mass (behind the head, as before)
  const mane = add(ico(0.375), MANE, 0, 0.40, 0.27, g); mane.scale.set(1.05, 1.10, 0.55);
  const mane2 = add(ico(0.335), MANE2, 0, 0.35, 0.10, g); mane2.scale.set(1.08, 1.0, 0.6);
  // head
  const headG = new THREE.Group(); headG.position.set(0, 0.40, 0.47); g.add(headG);
  // the mane ring: chunky faceted wedges all around the face
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const nearEar = Math.abs(Math.sin(a)) > 0.86 && Math.cos(a) > 0.3;
    const w = add(ico(nearEar ? 0.115 : 0.145), i % 2 ? MANE : MANE2, Math.sin(a) * 0.222, Math.cos(a) * 0.222, -0.045, headG);
    w.scale.set(0.82, 1.18, 0.45); w.rotation.z = -a;
    const a2 = a + Math.PI / 12;
    const w2 = add(ico(0.108), i % 2 ? MANE2 : MANE, Math.sin(a2) * 0.192, Math.cos(a2) * 0.192, -0.015, headG);
    w2.scale.set(0.82, 1.08, 0.40); w2.rotation.z = -a2;
  }
  add(sph(0.205, 9, 7), COAT, 0, 0, 0, headG).scale.set(1.02, 1.04, 1.05);                    // skull
  add(sph(0.115, 8, 6), MUZZLE, 0, -0.075, 0.150, headG).scale.set(1.15, 0.75, 1.15);          // long muzzle
  add(sph(0.075, 7, 5), MUZZLE, 0, -0.148, 0.132, headG).scale.set(1.05, 0.55, 1.0);           // jaw
  for (const sx of [-1, 1]) add(sph(0.060, 7, 5), COAT_D, sx * 0.078, -0.105, 0.105, headG, { cast: false }).scale.set(0.6, 0.7, 0.9); // jowls
  add(sph(0.036, 7, 5), std('#3a2015'), 0, -0.026, 0.258, headG, { cast: false }).scale.set(1.3, 0.75, 0.8); // nose
  const eyes = {}, ears = {};
  for (const sx of [-1, 1]) {
    const brow = add(box(0.070, 0.017, 0.036), COAT_D, sx * 0.088, 0.068, 0.166, headG, { cast: false });
    brow.rotation.x = -0.50; brow.rotation.z = -sx * 0.15;                                     // heavy brow, angled down to the nose
    const eg = new THREE.Group(); eg.position.set(sx * 0.089, 0.030, 0.163); headG.add(eg);
    add(sph(0.0295, 8, 6), std('#b06a1e', { roughness: 0.35 }), 0, 0, 0, eg, { cast: false });
    add(sph(0.0145, 7, 5), DARK, 0, 0, 0.020, eg, { cast: false });
    const lid = add(box(0.080, 0.018, 0.034), MANE, sx * 0.089, 0.060, 0.155, headG, { cast: false }); lid.rotation.x = -0.45;
    const ear = new THREE.Group(); ear.position.set(sx * 0.150, 0.158, -0.025); headG.add(ear);
    add(sph(0.044, 7, 5), COAT, 0, 0, 0, ear).scale.set(1, 1, 0.55);
    add(sph(0.026, 7, 5), std('#a06a38'), 0, 0, 0.016, ear, { cast: false }).scale.set(1, 1, 0.4);
    eyes[sx] = eg; ears[sx] = ear;
  }
  // forelegs stretched forward along the ground; +X leg carries the bandage
  const mkLeg = (sx, yaw, len, pawZ) => {
    const lg = new THREE.Group(); lg.position.set(sx * 0.165, 0.20, 0.16); lg.rotation.y = yaw; g.add(lg);
    const cap = add(new THREE.CapsuleGeometry(0.054, len, 4, 8), COAT, 0, -0.135, len / 2 + 0.06, lg); cap.rotation.x = Math.PI / 2;
    add(sph(0.088, 8, 6), COAT, 0.005 * sx, -0.155, pawZ, lg).scale.set(1.02, 0.52, 1.4);
    for (const tx of [-0.045, 0, 0.045]) add(sph(0.030, 7, 5), COAT_D, tx, -0.168, pawZ + 0.105, lg, { cast: false }).scale.set(1, 0.6, 1.1);
    return lg;
  };
  const legR = mkLeg(1, -0.16, 0.46, 0.60);
  mkLeg(-1, 0.10, 0.34, 0.44);
  // the bandage: off-white sleeve + wrap rings on the +X foreleg
  const bg = new THREE.Group(); bg.position.set(0, -0.135, 0.335); bg.rotation.z = 0.04; legR.add(bg);
  const sleeve = add(new THREE.CylinderGeometry(0.065, 0.067, 0.20, 10), WHITE, 0, 0, 0, bg); sleeve.rotation.x = Math.PI / 2;
  for (const dz of [-0.065, 0, 0.065]) add(new THREE.TorusGeometry(0.066, 0.0075, 6, 14), WRAP, 0, 0, dz, bg, { cast: false });
  addBlob(THREE, g, -0.05, 0.012, -0.3, 1.9, 2.7, 0.8);
  return { root: g, headG, chest, body, eyes, ears };
}

// ----- the jackal, standing behind-left, looking down at the lion -----
function makeJackal() {
  const J = LAYOUT.jackal, g = new THREE.Group(); g.position.set(J.x, 0, J.z); g.rotation.y = J.yaw; scene.add(g);
  const coat = std('#c05a28'), dark = std('#8a3f1e'), cream = std('#e8d9c0');
  const legs = {};
  for (const [k, lx, lz] of [['FL', 0.088, 0.155], ['FR', -0.088, 0.155], ['BL', 0.088, -0.155], ['BR', -0.088, -0.155]]) {
    const lg = new THREE.Group(); lg.position.set(lx, 0.58, lz); g.add(lg);
    add(new THREE.CylinderGeometry(0.030, 0.024, 0.30, 7), coat, 0, -0.15, 0, lg);
    add(new THREE.CylinderGeometry(0.022, 0.018, 0.26, 7), dark, 0, -0.42, 0, lg);
    add(sph(0.032, 7, 5), dark, 0, -0.565, 0.012, lg, { cast: false }).scale.set(1, 0.55, 1.35);
    legs[k] = lg;
  }
  const bodyG = new THREE.Group(); bodyG.position.set(0, 0.60, 0); g.add(bodyG);
  add(sph(0.21, 9, 7), coat, 0, 0, 0, bodyG).scale.set(0.74, 0.80, 1.28);
  add(sph(0.15, 8, 6), cream, 0, -0.045, 0.115, bodyG).scale.set(0.8, 0.95, 0.9);
  add(sph(0.17, 8, 6), coat, 0, 0.01, -0.155, bodyG).scale.set(0.78, 0.82, 1.0);
  const neck = add(new THREE.CylinderGeometry(0.062, 0.082, 0.24, 7), coat, 0, 0.13, 0.215, bodyG); neck.rotation.x = -0.5;
  const headG = new THREE.Group(); headG.position.set(0, 0.235, 0.295); bodyG.add(headG);
  add(sph(0.092, 8, 6), coat, 0, 0, 0, headG).scale.set(0.84, 0.88, 1.02);
  const muz = add(new THREE.CylinderGeometry(0.026, 0.050, 0.17, 7), coat, 0, -0.018, 0.115, headG); muz.rotation.x = Math.PI / 2;
  add(sph(0.021, 7, 5), DARK, 0, -0.010, 0.20, headG, { cast: false });
  const eyes = {};
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(sx * 0.041, 0.018, 0.070); headG.add(eg);
    add(sph(0.0155, 7, 5), std('#b06a1e', { roughness: 0.35 }), 0, 0, 0, eg, { cast: false });
    add(sph(0.008, 6, 5), DARK, 0, 0, 0.010, eg, { cast: false });
    const ear = add(new THREE.ConeGeometry(0.047, 0.165, 6), coat, sx * 0.056, 0.105, -0.005, headG); ear.rotation.z = -sx * 0.14;
    add(new THREE.ConeGeometry(0.026, 0.10, 6), std('#e0a0a8'), sx * 0.056, 0.095, 0.012, headG, { cast: false }).rotation.z = -sx * 0.14;
    eyes[sx] = eg;
  }
  let tp = [0, 0.05, -0.27];
  for (let i = 0; i < 4; i++) add(sph(0.031 - i * 0.003, 7, 5), i === 3 ? std('#3a2418') : coat, tp[0], tp[1] - i * 0.055, tp[2] - i * 0.042, bodyG);
  addBlob(THREE, g, 0, 0.012, 0, 0.85, 1.25, 0.8);
  return { root: g, headG, eyes };
}

// ----- the leopard — sleeker build (Gemini proportions, cleaned): longer body,
// slimmer longer legs, flatter head, longer neck and tail -----
function makeLeopard() {
  const L = LAYOUT.leopard, g = new THREE.Group(); g.position.set(L.x, 0, L.z); g.rotation.y = L.yaw; scene.add(g);
  const pale = std('#e9d9b8');
  const legM = std('#d99b3f');
  for (const [lx, lz] of [[0.10, 0.22], [-0.10, 0.22], [0.10, -0.20], [-0.10, -0.20]]) {
    const lg = new THREE.Group(); lg.position.set(lx, 0.62, lz); g.add(lg);
    add(new THREE.CylinderGeometry(0.046, 0.037, 0.36, 7), legM, 0, -0.18, 0, lg);
    add(new THREE.CylinderGeometry(0.030, 0.024, 0.30, 7), legM, 0, -0.47, 0, lg);
    add(sph(0.038, 7, 5), pale, 0, -0.60, 0.012, lg, { cast: false }).scale.set(1, 0.5, 1.4);
  }
  const bodyG = new THREE.Group(); bodyG.position.set(0, 0.60, 0); g.add(bodyG);
  add(sph(0.23, 9, 7), leoMat(2, 1), 0, 0, 0, bodyG).scale.set(0.78, 0.82, 1.72);
  add(sph(0.14, 8, 6), pale, 0, -0.02, 0.12, bodyG).scale.set(0.68, 0.75, 1.1);
  const neck = add(new THREE.CylinderGeometry(0.085, 0.105, 0.30, 7), leoMat(1, 1), 0, 0.14, 0.31, bodyG); neck.rotation.x = -0.55;
  const headG = new THREE.Group(); headG.position.set(0, 0.23, 0.44); bodyG.add(headG);
  add(sph(0.10, 9, 7), leoMat(1, 1), 0, 0, 0, headG).scale.set(0.95, 0.85, 1.05);
  add(sph(0.055, 8, 6), pale, 0, -0.038, 0.08, headG).scale.set(1.1, 0.6, 0.85);
  add(sph(0.018, 7, 5), std('#7a3b2e'), 0, -0.012, 0.135, headG, { cast: false }).scale.set(1.3, 0.6, 0.7);
  const eyes = {};
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(sx * 0.045, 0.015, 0.082); headG.add(eg);
    add(sph(0.016, 7, 5), std('#3f7a2e', { roughness: 0.3 }), 0, 0, 0, eg, { cast: false });
    add(sph(0.008, 6, 5), DARK, 0, 0, 0.010, eg, { cast: false });
    add(sph(0.036, 7, 5), leoMat(1, 1), sx * 0.068, 0.075, -0.02, headG).scale.set(1, 0.9, 0.4);
    eyes[sx] = eg;
  }
  const tailSegs = []; let parent = bodyG; const tb = new THREE.Group(); tb.position.set(0, 0.04, -0.42); bodyG.add(tb); parent = tb;
  for (let i = 0; i < 8; i++) {
    const j = new THREE.Group(); if (i > 0) j.position.set(0, -0.035, -0.055); parent.add(j);
    const sm = add(sph(0.026 - i * 0.0015, 7, 5), leoMat(1, 1), 0, -0.018, -0.028, j, { cast: false }); sm.scale.set(0.9, 0.9, 1.8);
    if (i === 0) j.rotation.x = 0.4;
    tailSegs.push(j); parent = j;
  }
  addBlob(THREE, g, 0, 0.012, 0, 1.1, 1.9, 0.8);
  return { root: g, headG, eyes, tailSegs };
}

// ----- the crow, glossy black, standing ON the log -----
function makeCrow() {
  const C = LAYOUT.crow, g = new THREE.Group(); g.position.set(C.x, 0.378, C.z); g.rotation.y = C.yaw; scene.add(g);
  const black = std('#17141f', { roughness: 0.38, metalness: 0.25, envMapIntensity: 1.5 * CFG.envI });
  const wingM = std('#251d3a', { roughness: 0.42, metalness: 0.2, envMapIntensity: 1.3 * CFG.envI });
  for (const sx of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.085, 6), std('#2c2c34'), sx * 0.028, 0.043, 0.01, g, { cast: false });
    add(box(0.030, 0.008, 0.055), std('#2c2c34'), sx * 0.028, 0.004, 0.022, g, { cast: false });
  }
  const bodyG = new THREE.Group(); bodyG.position.set(0, 0.10, 0); bodyG.rotation.x = -0.45; g.add(bodyG);
  add(sph(0.105, 9, 7), black, 0, 0.02, 0, bodyG).scale.set(0.88, 0.98, 1.3);
  for (const sx of [-1, 1]) { const w = add(box(0.014, 0.085, 0.16), wingM, sx * 0.088, 0.025, -0.02, bodyG); w.rotation.z = -sx * 0.12; w.rotation.x = 0.15; }
  const tail = add(box(0.060, 0.013, 0.17), black, 0, -0.045, -0.155, bodyG); tail.rotation.x = 0.5;
  const headG = new THREE.Group(); headG.position.set(0, 0.105, 0.075); bodyG.add(headG);
  add(sph(0.060, 8, 6), black, 0, 0, 0, headG).scale.set(0.92, 0.95, 1.05);
  const beak = add(new THREE.ConeGeometry(0.019, 0.082, 7), std('#26222c', { roughness: 0.5 }), 0, -0.008, 0.088, headG, { cast: false }); beak.rotation.x = Math.PI / 2 + 0.22;
  for (const sx of [-1, 1]) {
    add(sph(0.0165, 7, 5), std('#f2f2f2', { roughness: 0.3 }), sx * 0.034, 0.014, 0.038, headG, { cast: false });
    add(sph(0.0085, 6, 5), DARK, sx * 0.040, 0.014, 0.048, headG, { cast: false });
  }
  return { root: g, headG, bodyG };
}

// ----- the camel — fat, gentle, two humps (Gemini skeleton, hand-fixed:
// leg lengths so the feet land on y=0, head at ~1.66, amber eyes, lids,
// nostrils, hanging tail). Legs are Groups at the hip for walk swings. -----
function makeCamel() {
  const C = LAYOUT.camel, g = new THREE.Group(); g.position.set(C.x, 0, C.z); g.rotation.y = C.yaw || 0; scene.add(g);
  const bodyM = std('#d9a05e'), dark = std('#c68f4a'), cream = std('#eed9ae');
  const legs = {};
  for (const [k, lx, lz] of [['FL', 0.19, 0.46], ['FR', -0.19, 0.46], ['BL', 0.19, -0.46], ['BR', -0.19, -0.46]]) {
    const lg = new THREE.Group(); lg.position.set(lx, 0.86, lz); g.add(lg);
    add(new THREE.CylinderGeometry(0.060, 0.048, 0.44, 7), bodyM, 0, -0.22, 0, lg);
    add(sph(0.052, 7, 5), dark, 0, -0.44, 0, lg, { cast: false }).scale.set(1, 0.8, 1);
    add(new THREE.CylinderGeometry(0.040, 0.034, 0.40, 7), dark, 0, -0.63, 0, lg);
    add(box(0.11, 0.05, 0.17), dark, 0, -0.835, 0.02, lg, { cast: false });
    legs[k] = lg;
  }
  const bodyG = new THREE.Group(); bodyG.position.set(0, 0.98, 0); g.add(bodyG);
  add(sph(0.42, 9, 7), bodyM, 0, 0, 0, bodyG).scale.set(0.92, 0.80, 1.72);
  add(sph(0.30, 8, 6), cream, 0, -0.22, 0, bodyG).scale.set(0.82, 0.70, 1.5);
  add(sph(0.21, 8, 6), dark, 0, 0.30, -0.24, bodyG).scale.set(1.05, 0.95, 1.0);
  add(sph(0.21, 8, 6), dark, 0, 0.30, 0.26, bodyG).scale.set(1.05, 0.95, 1.0);
  const neckG = new THREE.Group(); neckG.position.set(0, 0.16, 0.58); bodyG.add(neckG);
  for (let i = 0; i < 3; i++) {
    const seg = add(new THREE.CylinderGeometry(0.088 - i * 0.008, 0.108 - i * 0.008, 0.32, 7), bodyM, 0, 0.10 + i * 0.185, 0.02 + i * 0.075, neckG);
    seg.rotation.x = -0.40;
  }
  add(sph(0.10, 7, 5), cream, 0, 0.06, 0.10, neckG, { cast: false }).scale.set(0.9, 1.6, 0.9); // throat
  const headG = new THREE.Group(); headG.position.set(0, 0.52, 0.26); neckG.add(headG);
  add(sph(0.145, 9, 7), bodyM, 0, 0, 0, headG).scale.set(0.80, 0.92, 1.30);
  const muz = add(new THREE.CylinderGeometry(0.055, 0.078, 0.22, 7), bodyM, 0, -0.045, 0.16, headG); muz.rotation.x = 1.25;
  add(sph(0.055, 7, 5), cream, 0, -0.078, 0.255, headG, { cast: false }).scale.set(1, 0.8, 1);
  for (const sx of [-1, 1]) add(sph(0.011, 6, 5), DARK, sx * 0.028, -0.048, 0.262, headG, { cast: false });
  add(box(0.09, 0.025, 0.16), cream, 0, -0.118, 0.135, headG, { cast: false });
  const eyes = {}, ears = {};
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(sx * 0.082, 0.045, 0.055); headG.add(eg);
    add(sph(0.027, 8, 6), std('#b06a1e', { roughness: 0.35 }), 0, 0, 0, eg, { cast: false });
    add(sph(0.0135, 7, 5), DARK, 0, 0, 0.018, eg, { cast: false });
    const lid = add(box(0.058, 0.016, 0.032), dark, sx * 0.076, 0.084, 0.048, headG, { cast: false }); lid.rotation.x = -0.35;
    const ear = new THREE.Group(); ear.position.set(sx * 0.062, 0.125, -0.045); headG.add(ear);
    add(sph(0.042, 7, 5), bodyM, 0, 0, 0, ear).scale.set(1, 1.15, 0.5);
    add(sph(0.024, 7, 5), cream, 0, 0, 0.014, ear, { cast: false }).scale.set(1, 1.1, 0.4);
    eyes[sx] = eg; ears[sx] = ear;
  }
  const tailSegs = []; let tp2 = bodyG; const tg = new THREE.Group(); tg.position.set(0, 0.08, -0.72); bodyG.add(tg); tp2 = tg;
  for (let i = 0; i < 3; i++) {
    const j = new THREE.Group(); if (i > 0) j.position.set(0, -0.13, -0.01); tp2.add(j);
    add(new THREE.CylinderGeometry(0.015, 0.012, 0.15, 6), dark, 0, -0.065, 0, j, { cast: false });
    if (i === 2) add(ico(0.045), DARK, 0, -0.16, 0, j, { cast: false });
    tailSegs.push(j); tp2 = j;
  }
  addBlob(THREE, g, 0, 0.012, 0, 1.05, 1.95, 0.65);
  return { root: g, headG, neckG, legs, ears, eyes, tailSegs, bodyG };
}

const lion = makeLion();
const jackal = makeJackal();
const leopard = makeLeopard();
const crow = makeCrow();
const camel = makeCamel();

// the leaf bundle rides between the camel's humps (S11), then it's gone
const bundle = new THREE.Group(); bundle.position.set(0, 0.40, 0.01); camel.bodyG.add(bundle);
{
  const greens = ['#5d7a2e', '#6d8c34', '#7fa345'];
  [[0, 0.02, 0, 0.17], [0.13, 0, 0.06, 0.13], [-0.12, 0.01, -0.05, 0.14], [0.02, 0.10, -0.02, 0.11]].forEach(([x, y, z, r], i) => {
    const m = add(ico(r), std(greens[i % 3], { roughness: 1 }), x, y, z, bundle, { cast: false }); m.scale.y = 0.6;
  });
  const strap = add(new THREE.TorusGeometry(0.30, 0.016, 6, 12, Math.PI), std('#8a5f3a'), 0, -0.06, 0, bundle, { cast: false });
  strap.rotation.z = Math.PI; strap.rotation.y = Math.PI / 2;
}

// ---------- render targets & post (kit machinery) ----------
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
  const night = L.hemi < 0.7;
  for (const c of clouds) { c.material.opacity = night ? 0.20 : 0.9; c.material.color.set(night ? '#93a7cf' : c.userData.tint); }
}
function placeSun(L, focus) {
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}
let _envRT = null; const _envCache = {};
const applyEnv = (L, key) => {
  if (!CFG.env) return;
  if (!_envCache[key]) {
    const rt = buildEnvironment(renderer, THREE, L);
    _envCache[key] = rt; scene.environment = rt.texture;
  } else if (scene.environment !== _envCache[key].texture) scene.environment = _envCache[key].texture;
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
  const setEyes = (A, e) => { for (const sx of [-1, 1]) A.eyes[sx].scale.set(1, Math.max(0.1, e), 1); };
  // lion
  const L = Wd.lion;
  lion.root.visible = L.vis;
  lion.root.position.set(L.pos[0], 0, L.pos[1]); lion.root.rotation.y = L.yaw; lion.root.rotation.x = -L.sit * 0.10;
  const b = 0.5 + 0.5 * Math.sin(f * (Math.PI * 2) / 74);
  lion.chest.scale.set((1.0 + 0.012 * b) * (1 - 0.10 * L.thin), 0.82 + 0.03 * b, (1.05 + 0.02 * b) * (1 - 0.06 * L.thin));
  lion.body.scale.set(0.78 * (1 - 0.10 * L.thin), 0.60, 1.28 * (1 - 0.05 * L.thin));
  lion.headG.position.y = 0.40 + L.lift * 0.05 + L.sit * 0.06 + 0.004 * Math.sin(f * (Math.PI * 2) / 74 + 0.6);
  lion.headG.rotation.x = L.headPitch - L.lift * 0.18 - L.sit * 0.22;
  lion.headG.rotation.y = L.headYaw;
  setEyes(lion, L.eye);
  lion.ears[-1].rotation.x = -L.earFlick * 0.35;
  // jackal
  const J = Wd.jackal;
  jackal.root.visible = J.vis;
  jackal.root.position.set(J.pos[0], 0, J.pos[1]); jackal.root.rotation.y = J.yaw;
  jackal.headG.rotation.x = J.headPitch; jackal.headG.rotation.y = J.headYaw;
  setEyes(jackal, J.eye);
  // leopard
  const P2 = Wd.leopard;
  leopard.root.visible = P2.vis;
  leopard.root.position.set(P2.pos[0], 0, P2.pos[1]); leopard.root.rotation.y = P2.yaw;
  leopard.headG.rotation.x = P2.headPitch; leopard.headG.rotation.y = P2.headYaw;
  leopard.tailSegs.forEach((j, i) => { j.rotation.y = Math.sin(P2.tailPhase - i * 0.7) * 0.13 * (i / 7 + 0.3); });
  setEyes(leopard, P2.eye);
  // crow (never leaves the log; only head + bow)
  const C2 = Wd.crow;
  crow.root.visible = C2.vis;
  crow.headG.rotation.y = C2.headYaw; crow.headG.rotation.x = C2.headPitch;
  crow.bodyG.rotation.x = -0.45 + C2.bow * 0.80;
  // camel
  const M3 = Wd.camel;
  camel.root.visible = M3.vis;
  camel.root.position.set(M3.pos[0], 0, M3.pos[1]); camel.root.rotation.y = M3.yaw;
  camel.neckG.rotation.x = M3.neckPitch * 0.9;
  camel.headG.rotation.x = M3.headPitch; camel.headG.rotation.y = M3.headYaw;
  setEyes(camel, M3.eye);
  camel.ears[-1].rotation.z = M3.earDroop * 0.55; camel.ears[1].rotation.z = -M3.earDroop * 0.55;
  if (M3.walkPhase !== null && M3.walkPhase !== undefined) {
    const ph = M3.walkPhase, amp = M3.walkAmp;
    camel.legs.FL.rotation.x = Math.sin(ph) * amp; camel.legs.BR.rotation.x = Math.sin(ph) * amp;
    camel.legs.FR.rotation.x = Math.sin(ph + Math.PI) * amp; camel.legs.BL.rotation.x = Math.sin(ph + Math.PI) * amp;
    camel.bodyG.position.y = 0.98 + Math.abs(Math.sin(ph)) * 0.025;
  } else {
    for (const k of ['FL', 'FR', 'BL', 'BR']) camel.legs[k].rotation.x = 0;
    camel.bodyG.position.y = 0.98;
  }
  camel.tailSegs.forEach((j, i) => { j.rotation.x = Math.sin(f * 0.05 - i * 0.6) * 0.08; });
  // props
  bowl.visible = Wd.props.bowl; pile.visible = Wd.props.pile; bundle.visible = Wd.props.bundle;
}

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  applyEnv(L, S.light);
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
