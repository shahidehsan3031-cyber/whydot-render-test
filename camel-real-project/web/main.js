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
import { SHOTS, TOTAL, FPS, shotAt, camAt, dofAt, lightFor, worldAt, LAYOUT } from './story.js';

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
// Skinned variant of the ND material (the crow is a SkinnedMesh — the
// plain shader would draw it in bind pose and wreck its ink/depth).
const ndSkinMat = new THREE.ShaderMaterial({
  vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    varying vec3 vN; varying float vD;
    void main(){
      vec3 transformed = vec3(position);
      vec3 objectNormal = vec3(normal);
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <skinning_vertex>
      vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
      vN = normalize(transformedNormal); vD = -mv.z;
      gl_Position = projectionMatrix * mv; }`,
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

// ---------- cast: REAL downloaded GLB models (see MODELS.md) ----------
// Single connected meshes — no code-built primitive animals. All models by
// vinish.dev, CC BY 4.0 (credit recorded in MODELS.md). The quadrupeds are
// node-animated (Idle/Walk/Run); the crow is fully skinned (Idle/Walk/
// Peck/Call/Fly/Glide). Life comes from the models' own Idle clips plus
// pose adders — the lion is posed lying by hand (no lying clip exists).
import { GLTFLoader } from './lib/addons/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();
const loadGLB = (name) => gltfLoader.loadAsync(`models/${name}.glb`);

// Toon conversion: keep each model's own fur maps + colours, swap the
// lighting model to the kit's toon gradient so five different downloads
// read as one film. Vertex colours are honoured (the crow's plumage
// colour lives in COLOR_0 — without this it renders white). Eyes, noses,
// beaks and claws keep their glossy standard materials.
const GLOSSY = /eye|nose|beak|claw|toenail|inner_ear|eyelid/i;
function toonify(root, opts = {}) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = false;
    // opts.hide removes whole material GROUPS from the geometry (the
    // leopard's mane lives as material groups inside the body mesh, and
    // material.visible=false is not honoured per-group — measured).
    if (opts.hide) {
      if (Array.isArray(o.material)) {
        const keep = [];
        o.material.forEach((m, i) => { if (!opts.hide.test(m?.name || '')) keep.push(i); });
        if (keep.length < o.material.length) {
          const remap = new Map(keep.map((old, n) => [old, n]));
          o.geometry = o.geometry.clone();
          o.geometry.groups = o.geometry.groups
            .filter((g) => remap.has(g.materialIndex))
            .map((g) => ({ ...g, materialIndex: remap.get(g.materialIndex) }));
          o.material = keep.map((i) => o.material[i]);
        }
      } else if (opts.hide.test(o.material?.name || '')) { o.visible = false; return; }
    }
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map((m) => {
      if (!m) return m;
      if (opts.hide && opts.hide.test(m.name || '')) { const c = m.clone(); c.visible = false; return c; }
      if (GLOSSY.test(m.name || '')) { const c = m.clone(); c.roughness = Math.min(c.roughness ?? 0.35, 0.4); return c; }
      const t = new THREE.MeshToonMaterial({ gradientMap: grad });
      if (o.geometry?.attributes?.color) t.vertexColors = true;
      if (m.alphaTest) t.alphaTest = m.alphaTest;
      if (m.alphaMap) t.alphaMap = m.alphaMap;
      if (m.side) t.side = m.side;
      if (opts.mapOverride) { t.map = opts.mapOverride; t.color = new THREE.Color('#ffffff'); }
      else { if (m.map) t.map = m.map; if (m.color) t.color = m.color.clone(); }
      if (m.normalMap) { t.normalMap = m.normalMap; if (m.normalScale) t.normalScale = m.normalScale; }
      return t;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
}
const nodesOf = (root) => { const N = {}; root.traverse((o) => { if (o.name && !N[o.name]) N[o.name] = o; }); return N; };
function idleMixer(root, gltf, phase = 0) {
  if (!gltf.animations?.length) return null;
  const mx = new THREE.AnimationMixer(root);
  const clip = gltf.animations.find((a) => a.name === 'Idle') || gltf.animations[0];
  mx.clipAction(clip).play();
  mx.phaseV = phase;
  return mx;
}

// ----- the lion: real model, posed lying (sphinx), chin low -----
// Pose numbers were measured in probe rounds (front-paw minY 0.019 —
// grounded; mane tips kiss the sand; tail draped back, tip at +0.11).
const lionGltf = await loadGLB('lion');
const lionRoot = lionGltf.scene;
toonify(lionRoot);
const lionN = nodesOf(lionRoot);
const lionPoseG = new THREE.Group();
lionPoseG.position.set(LAYOUT.lion.x, -0.56, LAYOUT.lion.z);
lionPoseG.add(lionRoot); scene.add(lionPoseG);
lionN['Leg_FL'].rotation.set(-Math.PI / 2 + 0.29, 0, 0.05);
lionN['Leg_FR'].rotation.set(-Math.PI / 2 + 0.29, 0, -0.05);
lionN['Shin_FL'].rotation.set(0.05, 0, 0);
lionN['Shin_FR'].rotation.set(0.05, 0, 0);
lionN['Leg_HL'].rotation.set(-Math.PI / 2 + 0.10, 0, -0.25);
lionN['Leg_HR'].rotation.set(-Math.PI / 2 + 0.10, 0, 0.25);
lionN['Shin_HL'].rotation.set(2.65, 0, -0.25);
lionN['Shin_HR'].rotation.set(2.65, 0, 0.25);
// The bandage: a cloth wrap parented to the right shin (the frame-left
// leg in the board) — off-white sleeve + wrap rings. It follows the pose
// automatically because it hangs off the model's own leg node.
{
  const bg = new THREE.Group(); bg.position.set(0, -0.14, 0.03); lionN['Shin_FR'].add(bg);
  const cloth = std('#efe6d0', { roughness: 0.95 });
  const wrapM = std('#ddd2ba', { roughness: 0.95 });
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.080, 0.084, 0.17, 20), cloth);
  sleeve.castShadow = true; bg.add(sleeve);
  for (const dy of [-0.055, 0, 0.055]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.011, 10, 24), wrapM);
    ring.rotation.x = Math.PI / 2; ring.position.y = dy; ring.castShadow = true; bg.add(ring);
  }
}
addBlob(THREE, world, LAYOUT.lion.x - 0.02, 0.012, LAYOUT.lion.z - 0.05, 2.1, 3.1, 0.75);

// ----- the leopard: the same lion model with the mane hidden and a
// painted rosette coat (vinish has no leopard; brief sanctions this) -----
const leoGltf = await loadGLB('lion');
const leopardRoot = leoGltf.scene;
{
  const rt = rosetteTex(); rt.repeat.set(0.35, 0.35);
  toonify(leopardRoot, { hide: /mane/i, mapOverride: rt });
}
const leopardN = nodesOf(leopardRoot);
leopardRoot.scale.setScalar(0.74);
leopardRoot.position.set(LAYOUT.leopard.x, 0, LAYOUT.leopard.z);
leopardRoot.rotation.y = LAYOUT.leopard.yaw;
scene.add(leopardRoot);
const leopardMx = idleMixer(leopardRoot, leoGltf, 4.2);
addBlob(THREE, world, LAYOUT.leopard.x, 0.012, LAYOUT.leopard.z, 1.1, 1.6, 0.8);

// ----- the jackal: vinish's fox — a reddish canid with a cream chest,
// the closest match to the board's jackal (the tinted wolf read worse) --
const foxGltf = await loadGLB('fox');
const jackalRoot = foxGltf.scene;
toonify(jackalRoot);
const jackalN = nodesOf(jackalRoot);
jackalRoot.scale.setScalar(1.28);
jackalRoot.position.set(LAYOUT.jackal.x, 0, LAYOUT.jackal.z);
jackalRoot.rotation.y = LAYOUT.jackal.yaw;
scene.add(jackalRoot);
const jackalMx = idleMixer(jackalRoot, foxGltf, 1.7);
addBlob(THREE, world, LAYOUT.jackal.x, 0.012, LAYOUT.jackal.z, 0.95, 1.35, 0.8);

// ----- the crow: real skinned model, standing ON the log -----
const crowGltf = await loadGLB('crow');
const crowRoot = crowGltf.scene;
toonify(crowRoot);
crowRoot.scale.setScalar(1.3);
crowRoot.position.set(LAYOUT.crow.x, 0, LAYOUT.crow.z);
crowRoot.rotation.y = LAYOUT.crow.yaw;
scene.add(crowRoot);
const crowMx = idleMixer(crowRoot, crowGltf, 0.9);
{ // ground the feet on the log's top surface (log top ≈ y 0.378 there)
  crowMx.setTime(0.9);
  crowRoot.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(crowRoot);
  crowRoot.position.y += 0.378 - bb.min.y;
}
addBlob(THREE, world, LAYOUT.crow.x, 0.385, LAYOUT.crow.z, 0.42, 0.5, 0.55);

// ----- the camel: NOT in Scene 1 — loaded only for the solo test still
// (#camel mode), so his connected neck/body can be judged at this grade --
const camelGltf = await loadGLB('camel');
const camelRoot = camelGltf.scene;
toonify(camelRoot);
camelRoot.scale.setScalar(0.95);
camelRoot.position.set(0, 0, 0.1);
camelRoot.visible = false;
scene.add(camelRoot);
const camelMx = idleMixer(camelRoot, camelGltf, 2.3);
const camelBlob = addBlob(THREE, world, 0, 0.012, 0.1, 1.3, 2.6, 0.7);
camelBlob.visible = false;

// #camel mode: solo portrait of the camel in the same set + grade
const CAMEL_MODE = typeof location !== 'undefined' && location.hash === '#camel';
const CAMEL_CAM = { pos: [2.6, 1.5, 4.6], look: [0, 1.15, 0.2], fov: 40 };
const CAMEL_DOF = { focus: 5.3, cinf: 6.5, near: 1 };
if (CAMEL_MODE) {
  lionPoseG.visible = false; leopardRoot.visible = false;
  jackalRoot.visible = false; crowRoot.visible = false;
  camelRoot.visible = true; camelBlob.visible = true;
}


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
      o.material = o.userData.nd || (o.isSkinnedMesh ? ndSkinMat : ndMat);
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

function worldState(f) {
  const t = f / FPS;
  // The lion has no mixer on purpose: he is injured and near-still. His
  // life is procedural micro-motion — a slow breath lift on the whole
  // body, a faint head sway, the tail tip stirring. Full control, and
  // nothing can fight the hand-set lying pose.
  lionPoseG.position.y = -0.56 + 0.004 * Math.sin(f * (Math.PI * 2) / 74);
  lionN['Head'].rotation.set(
    0.18 + 0.012 * Math.sin(f * 0.011 + 0.6),
    0.05 * Math.sin(f * 0.007), 0);
  lionN['Tail'].rotation.x = 1.05 + 0.07 * Math.sin(f * 0.05);
  // The others live on their own Idle clips; head adders go on AFTER
  // setTime so the clip never overwrites them.
  if (jackalMx) { jackalMx.setTime(t + jackalMx.phaseV); jackalN['Head'].rotation.x += 0.20; jackalN['Head'].rotation.y += 0.05 * Math.sin(f * 0.013); }
  if (leopardMx) { leopardMx.setTime(t + leopardMx.phaseV); leopardN['Head'].rotation.x += 0.12; }
  if (crowMx) crowMx.setTime(t + crowMx.phaseV);
  if (camelMx) camelMx.setTime(t + camelMx.phaseV);
}

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = CAMEL_MODE ? CAMEL_CAM : camAt(f);
  applyLight(L, f);
  applyEnv(L, CFG.preset || S.light);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  worldState(f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  const D = CAMEL_MODE ? CAMEL_DOF : dofAt(f);
  inkU.px.value = 1.15; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
