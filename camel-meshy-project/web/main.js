// Camel film — FULL production (coded). Faceted low-poly cast in a Ricks-style
// savanna, story/camera in story.js. Pipeline (colour -> normal/depth -> ink
// -> DOF) is the kit's; the world, cast and cameras are this film's own.
// Cast are real 3D bodies — no cards, no stick figures.
import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { CFG, buildEnvironment, addBlob } from './polish.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, lightFor, worldAt, LAYOUT } from './story.js';
import { createCast } from './cast.js';
import { createWorldState } from './world.js';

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
  vertexShader: `
    #include <common>
    #include <skinning_pars_vertex>
    varying vec3 vN; varying float vD;
    void main(){
      #include <beginnormal_vertex>
      #include <morphnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      vN = normalize(transformedNormal);
      #include <begin_vertex>
      #include <morphtarget_vertex>
      #include <skinning_vertex>
      vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
      vD = -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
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

// ---------- cast: Meshy GLBs (cast.js) + story application (world.js) ----------
const cast = await createCast({ THREE, scene, addBlob, add, ico, std });
window.__cast = cast; // debug handle (harmless in renders)
const worldState = createWorldState({ ...cast, bowl, pile });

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
