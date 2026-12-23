// Camel Scene 1 — PROCEDURAL-ANIMAL PROOF (test, not the film). Same shot
// plan, layout, lights and camera as the real-model proof (story.js is
// byte-identical); the CAST is the change: SDF-sculpted procedural
// animals (threejs-procedural-animals, MIT) — single connected meshes
// with fur, rigs and their own action system, instead of downloaded GLBs.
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

// ----- mesas: COMPLETE landforms on the horizon (board) -----
// Whole-form rule (user, 23 Dec): a mesa is one eroded landform — a
// scree skirt flowing into steep walls and a domed cap, its silhouette
// broken by erosion noise — never a stepped slab sliced flat. Strata
// bands are painted on, following the height.
const strataTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const bands = ['#c98a68', '#b87a58', '#d29a72', '#a86a4e', '#c07c5c', '#d8a87e', '#b0704f'];
  let y = 0; const r = P.rng(97);
  while (y < 256) { const h = 10 + r() * 30; g.fillStyle = bands[(r() * bands.length) | 0]; g.fillRect(0, y, 64, h + 1); y += h; }
  g.globalAlpha = 0.16; g.fillStyle = '#8a4f30';
  for (let i = 0; i < 260; i++) g.fillRect(r() * 64, r() * 256, 1 + r() * 2, 1 + r() * 3);
  g.globalAlpha = 1;
  return P.tex(c, 1, 1);
})();
function butte(x, z, w, h, seed, col) {
  const R = w * 0.5, r = P.rng(seed * 131 + 7);
  const prof = [[0.001, 0], [1.32, 0], [1.24, 0.04], [1.06, 0.12], [0.965, 0.26], [0.925, 0.45], [0.89, 0.63], [0.855, 0.78], [0.80, 0.89], [0.68, 0.965], [0.47, 1.0], [0.22, 1.02], [0.001, 1.03]]
    .map(([px, py]) => new THREE.Vector2(px * R, py * h));
  const geo = new THREE.LatheGeometry(prof, 44);
  const pos = geo.attributes.position, v = new THREE.Vector3();
  const s1 = r() * 9, s2 = r() * 9, s3 = r() * 9;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (v.y > 0.02) {
      const a = Math.atan2(v.z, v.x);
      const d = 1 + 0.085 * Math.sin(a * 3 + s1) + 0.055 * Math.sin(a * 6 + s2) + 0.035 * Math.sin(a * 11 + s3);
      pos.setXYZ(i, v.x * d, v.y, v.z * d);
    }
  }
  geo.computeVertexNormals();
  const m = add(geo, toon({ map: strataTex, color: col }), x, 0, z, world, { cast: false });
  m.rotation.y = seed * 1.7;
  return m;
}
butte(7, -78, 13, 8.5, 1, '#cf8262'); butte(-24, -88, 21, 7, 2, '#c28274'); butte(30, -98, 25, 9, 3, '#ba7d88');
butte(-44, -108, 27, 8, 4, '#ba7d88'); butte(2, -122, 34, 10, 5, '#ad7584'); butte(-58, -76, 18, 4.5, 6, '#c28274'); butte(52, -84, 20, 5.5, 7, '#c28274');

// ----- acacia (top-left): a FULL tree — trunk flowing through real
// branches into one lumpy, continuous crown (whole-form rule: no
// lollipop discs). Crown blobs are noise-displaced so the silhouette
// is eroded and organic, and they overlap into a single canopy mass.
function blobGeo(r, seed) {
  const g = new THREE.SphereGeometry(r, 20, 14);
  const p = g.attributes.position, v = new THREE.Vector3(), rr = P.rng(seed);
  const a = rr() * 9, b = rr() * 9;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = 1 + 0.13 * Math.sin(v.x * 4.3 / r + a) * Math.sin(v.y * 3.6 / r + b) + 0.08 * Math.sin(v.z * 5.1 / r + a * b);
    p.setXYZ(i, v.x * n, v.y * n, v.z * n);
  }
  g.computeVertexNormals();
  return g;
}
{
  const A = LAYOUT.acacia, g = new THREE.Group(); g.position.set(A.x, 0, A.z); g.rotation.y = 0.5; world.add(g);
  const bark = toon({ color: '#5f3d27' }), bark2 = toon({ color: '#6e452a' });
  const t1 = add(new THREE.CylinderGeometry(0.10, 0.17, 1.0, 14), bark, 0, 0.48, 0, g); t1.rotation.z = 0.10;
  const t2 = add(new THREE.CylinderGeometry(0.065, 0.105, 0.9, 14), bark, 0.15, 1.22, 0, g); t2.rotation.z = 0.15;
  for (let i = 0; i < 5; i++) { // root flare where the trunk meets the ground
    const a = i / 5 * Math.PI * 2 + 0.4;
    const root = add(new THREE.CylinderGeometry(0.018, 0.055, 0.42, 10), bark, Math.cos(a) * 0.17, 0.07, Math.sin(a) * 0.17, g);
    root.rotation.set(Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85);
  }
  const anchors = [[-0.95, 2.18, 0.12], [0.38, 2.32, -0.32], [-0.28, 2.08, 0.68], [0.98, 2.15, 0.36], [-1.6, 2.1, -0.36], [0.22, 2.4, 0.16], [1.4, 2.18, 0.2]];
  const greens = ['#5d7a2e', '#6d8c34', '#7fa345', '#54702a', '#678631'];
  anchors.forEach(([ax, ay, az], i) => {
    const mid = new THREE.Vector3(0.18 + ax * 0.35, 1.78 + (ay - 1.78) * 0.4, az * 0.35);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.17, 1.5, 0), mid, new THREE.Vector3(ax, ay - 0.12, az)]);
    add(new THREE.TubeGeometry(curve, 7, 0.030, 7), bark2, 0, 0, 0, g);
    const n = 2 + (i % 2);
    for (let k = 0; k < n; k++) {
      const r = 0.55 + ((i * 7 + k * 3) % 5) * 0.11;
      const m = add(blobGeo(r, 500 + i * 13 + k), toon({ color: greens[(i + k) % greens.length] }),
        ax + (k - (n - 1) / 2) * 0.5, ay + (k % 2) * 0.1 - 0.05, az + ((k * 5 + i) % 3 - 1) * 0.3, g, { cast: false });
      m.scale.y = 0.62;
    }
  });
  const heart = add(blobGeo(1.05, 999), toon({ color: '#648233' }), 0.05, 2.3, 0.05, g, { cast: false }); heart.scale.y = 0.6;
  addBlob(THREE, world, A.x + 0.4, 0.012, A.z + 0.3, 4.6, 3.4, 0.5);
}

// ----- fallen log (right): a REAL fallen trunk (whole-form rule) —
// gently arched, tapered, bark-grooved, with a root flare at the thick
// end, growth rings + splinters at the broken end, and branch stubs.
// Not a chopped cylinder. The crow's perch spot stays at LOGTOP.
const LOG = LAYOUT.log;
{
  const g = new THREE.Group(); g.position.set(LOG.x, 0, LOG.z); g.rotation.y = LOG.yaw; world.add(g);
  const barkTexC = document.createElement('canvas'); barkTexC.width = 512; barkTexC.height = 256;
  {
    const c2 = barkTexC.getContext('2d');
    c2.fillStyle = '#7d5133'; c2.fillRect(0, 0, 512, 256);
    const r = P.rng(31);
    for (let i = 0; i < 190; i++) { // long streaks running along the trunk
      c2.strokeStyle = r() > 0.5 ? 'rgba(66,40,20,0.5)' : 'rgba(146,104,62,0.5)';
      c2.lineWidth = 1 + r() * 3.5;
      const x = r() * 512; c2.beginPath(); c2.moveTo(x, -6);
      c2.bezierCurveTo(x + (r() - 0.5) * 14, 80, x + (r() - 0.5) * 14, 170, x + (r() - 0.5) * 10, 262); c2.stroke();
    }
    for (let i = 0; i < 700; i++) { c2.fillStyle = r() > 0.5 ? 'rgba(60,36,18,0.35)' : 'rgba(160,118,72,0.3)'; c2.fillRect(r() * 512, r() * 256, 1 + r() * 3, 1 + r() * 2); }
  }
  const barkMat = toon({ map: P.tex(barkTexC, 2, 1), color: '#a97c50' });
  const barkDark = toon({ color: '#6e452a' });
  const geo = new THREE.CylinderGeometry(0.155, 0.235, 3.6, 22, 36); geo.rotateX(Math.PI / 2);
  {
    const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const t = (v.z + 1.8) / 3.6;
      const a = Math.atan2(v.y, v.x);
      let rad = Math.hypot(v.x, v.y);
      if (rad > 0.01) {
        const f = (1 - 0.045 * Math.abs(Math.sin(a * 8 + Math.sin(v.z * 2.1) * 1.2))) * (1 + 0.045 * Math.sin(t * 9 + 1.3));
        v.x *= f; v.y *= f;
      }
      v.y += 0.022 * Math.sin(t * Math.PI);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
  }
  add(geo, barkMat, 0, 0.185, 0, g);
  const ringsTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const c2 = c.getContext('2d'); const r = P.rng(53);
    c2.fillStyle = '#c9a06b'; c2.fillRect(0, 0, 256, 256);
    for (let k = 22; k > 0; k--) {
      c2.strokeStyle = k % 2 ? 'rgba(140,100,55,0.55)' : 'rgba(110,76,38,0.5)'; c2.lineWidth = 1.5 + r() * 2;
      c2.beginPath(); c2.ellipse(128, 128, k * 5.6 + r() * 2, k * 5.2 + r() * 2, 0.3, 0, 7); c2.stroke();
    }
    c2.strokeStyle = 'rgba(70,45,22,0.8)'; c2.lineWidth = 2.5;
    for (const a of [0.4, 2.2, 4.4]) { c2.beginPath(); c2.moveTo(128, 128); c2.lineTo(128 + Math.cos(a) * 126, 128 + Math.sin(a) * 126); c2.stroke(); }
    return P.tex(c);
  })();
  const endMat = toon({ map: ringsTex });
  const capT = add(new THREE.CircleGeometry(0.152, 22), endMat, 0, 0.185, 1.802, g, { cast: false });
  const capR = add(new THREE.CircleGeometry(0.232, 22), endMat, 0, 0.185, -1.802, g, { cast: false }); capR.rotation.y = Math.PI;
  for (let i = 0; i < 4; i++) { // splinters at the broken (thin) end
    const a = i / 4 * Math.PI * 2 + 0.7;
    const sp = add(new THREE.CylinderGeometry(0.004, 0.020, 0.20, 7), barkDark, Math.cos(a) * 0.12, 0.19 + Math.sin(a) * 0.10, 1.86, g);
    sp.rotation.x = Math.PI / 2 + (Math.sin(a) * 0.35); sp.rotation.z = Math.cos(a) * 0.3;
  }
  for (let i = 0; i < 5; i++) { // root flare at the thick end
    const a = i / 5 * Math.PI * 2 + 0.2;
    const rt = add(new THREE.CylinderGeometry(0.016, 0.06, 0.5, 9), barkDark, Math.cos(a) * 0.24, 0.10, -1.86 + Math.sin(a) * 0.05, g);
    rt.rotation.set(Math.sin(a) * 0.4 - 0.5, 0, -Math.cos(a) * 0.75);
  }
  const stub1 = add(new THREE.CylinderGeometry(0.026, 0.048, 0.34, 12), barkDark, 0.05, 0.48, 0.43, g); stub1.rotation.x = -0.5; stub1.rotation.z = 0.25;
  add(new THREE.CircleGeometry(0.026, 12), endMat, 0.093, 0.635, 0.512, g, { cast: false }).rotation.x = -0.5;
  const stub2 = add(new THREE.CylinderGeometry(0.018, 0.036, 0.24, 12), barkDark, -0.08, 0.42, -0.72, g); stub2.rotation.x = 0.45; stub2.rotation.z = -0.3;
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

// ---------- cast: PROCEDURAL animals (majidmanzarpour/threejs-procedural-animals, MIT) ----------
// SDF-sculpted single connected meshes, auto-rigged + dual-quaternion
// skinned, with fur/feather coverings and their own action system. No
// downloaded models, no code-built primitive animals. Life comes from
// each animal's own motion engine: we step update(1/30) deterministically,
// one step per rendered frame, so any single frame renders identically
// whether it is requested alone or in sequence.
import { createAnimal } from './lib/pa-src/index.js';
import { DQS_GLSL, DQS_ATTR_GLSL } from './lib/pa-src/core/render/dqs.js';


// Ground: flat sand everywhere EXCEPT the log's footprint, where the
// surface is the log's top — that is what lets the crow stand ON the log
// through the same ground() every animal walks on.
const LOGTOP = 0.40;
const groundAt = (x, z) => {
  const dx = x - LAYOUT.log.x, dz = z - LAYOUT.log.z;
  const ax = Math.sin(LAYOUT.log.yaw), az = Math.cos(LAYOUT.log.yaw);
  const t = dx * ax + dz * az;                       // along the log's axis
  const px = dx - t * ax, pz = dz - t * az;          // perpendicular offset
  return (Math.abs(t) < 1.9 && Math.hypot(px, pz) < 0.45) ? LOGTOP : 0;
};

const AQ = new URLSearchParams(location.search).get('aq') || '';
const lionQ = AQ || 'high';

// DQS-aware normal/depth material for the kit's ink/DOF pass: the animals
// skin in their own shaders (dual quaternions from a data texture), so
// the kit's plain/skinned ND materials would draw them in bind pose.
// This one runs the library's own DQS GLSL against the same uDQ texture.
// Fur shells / fins / eyes are hidden in the ND pass (ndSkip): the base
// mesh carries the edges and the depth.
function makeNdDQS(animal) {
  return new THREE.ShaderMaterial({
    uniforms: { uDQ: animal.render.uniforms.uDQ },
    vertexShader: `${DQS_GLSL}\n${DQS_ATTR_GLSL}\n
      attribute vec3 aComb;
      varying vec3 vN; varying float vD;
      void main(){
        vec3 p = position, n = normal, t = aComb;
        dqsSkin(p, n, t);
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vec4 mv = viewMatrix * wp;
        vN = normalize((viewMatrix * vec4(n, 0.0)).xyz);
        vD = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
    side: THREE.DoubleSide,
  });
}
function prepAnimal(animal) {
  const nd = makeNdDQS(animal);
  animal.object.traverse((o) => {
    if (!o.isMesh) return;
    if (o === animal.render.base) { o.userData.nd = nd; }
    else { o.userData.ndSkip = true; }
  });
  scene.add(animal.object);
  return animal;
}

// ----- the lion: injured, lying (sphinx) the whole scene -----
const lion = prepAnimal(await createAnimal('lion', {
  sex: 'male', age: 'adult', quality: lionQ, worker: false,
  ground: groundAt,
  position: new THREE.Vector3(LAYOUT.lion.x, 0, LAYOUT.lion.z), heading: 0.02,
}));

// ----- the leopard: the library has no leopard — its cheetah is the
// spotted stand-in (sleek spotted body, same role in the board) -----
const cheetah = prepAnimal(await createAnimal('cheetah', {
  age: 'adult', quality: 'high', worker: false,
  ground: groundAt,
  position: new THREE.Vector3(LAYOUT.leopard.x, 0, LAYOUT.leopard.z), heading: -0.38,
}));

// ----- the jackal: the library's red fox (the board's jackal is itself
// a reddish, fox-like canid) -----
const fox = prepAnimal(await createAnimal('fox', {
  variant: 'red', age: 'adult', quality: 'high', worker: false,
  ground: groundAt,
  position: new THREE.Vector3(LAYOUT.jackal.x, 0, LAYOUT.jackal.z), heading: 0.34,
}));

// ----- the crow: standing ON the log (ground() reports the log top
// inside the log's footprint; the perch point is passed as well) -----
const crow = prepAnimal(await createAnimal('crow', {
  variant: 'carrion', age: 'adult', quality: 'high', worker: false,
  ground: groundAt,
  perches: [new THREE.Vector3(LAYOUT.crow.x, LOGTOP, LAYOUT.crow.z)],
  position: new THREE.Vector3(LAYOUT.crow.x, LOGTOP, LAYOUT.crow.z), heading: -0.55,
}));

const cast = [lion, cheetah, fox, crow];
for (const a of cast) console.log('BUILT', a.id, a.quality, a.stats.vertices + ' verts', a.stats.bones + ' bones', Math.round(a.stats.buildMs) + 'ms');

// Image-based light for the coats, approximated from the golden preset's
// sky/ground colours (the coat shader takes SH coefficients, it does not
// read scene.environment).
{
  // Numeric SH projection of the golden sky/ground gradient (r160's
  // LightProbeGenerator has no fromColors; this is the same maths).
  const skyC = new THREE.Color('#a89cc9').convertSRGBToLinear();
  const gndC = new THREE.Color('#7a4c34').convertSRGBToLinear();
  const sh = new THREE.SphericalHarmonics3();
  const basis = [0, 0, 0, 0, 0, 0, 0, 0, 0], dir = new THREE.Vector3(), col = new THREE.Color();
  const N = 512;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), th = i * 2.399963;
    dir.set(Math.cos(th) * r, y, Math.sin(th) * r);
    col.copy(gndC).lerp(skyC, THREE.MathUtils.smoothstep(y, -0.25, 0.55));
    THREE.SphericalHarmonics3.getBasisAt(dir, basis);
    for (let k = 0; k < 9; k++) sh.coefficients[k].addScaledVector(new THREE.Vector3(col.r, col.g, col.b), basis[k] * (4 * Math.PI / N));
  }
  for (const a of cast) a.render.setEnvironmentLight(sh, 0.85 * CFG.envI);
}

// Everyone watches the lion: his face is the group's centre. The lion
// himself looks out toward the camera, low and weary.
const lionFace = new THREE.Vector3(0, 0.55, 0.55);
fox.lookAt(lionFace); cheetah.lookAt(lionFace);
lion.lookAt(new THREE.Vector3(0.1, 0.30, 8));

// ----- the bandage: cloth wraps on the lion's front-right foreleg -----
// Bones are not scene-graph nodes in this library (the motion engine
// writes their world matrices directly), so each wrap mesh copies its
// bone's matrixWorld every frame; the wrap geometry is pre-offset along
// the bone's +Y (head joint -> tail joint).
const bandageSegs = [];
{
  const sk = lion.render.skeleton;
  const cloth = std('#f6efdd', { roughness: 0.95 });
  const wrapM = std('#ddd2ba', { roughness: 0.95 });
  const seg = (boneName, y0, y1, r) => {
    const bone = sk.byName[boneName];
    const g = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.94, r, y1 - y0, 20), cloth);
    cyl.geometry.translate(0, (y0 + y1) / 2, 0);
    cyl.castShadow = true; g.add(cyl);
    for (const fy of [0.18, 0.5, 0.82]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.005, 0.010, 10, 24), wrapM);
      ring.geometry.rotateX(Math.PI / 2);
      ring.position.y = y0 + (y1 - y0) * fy; ring.castShadow = true; g.add(ring);
    }
    g.matrixAutoUpdate = false;
    scene.add(g);
    bandageSegs.push({ g, bone });
  };
  const jLen = (a, b) => { const A = sk.joints[a], B = sk.joints[b]; return Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); };
  seg('radiusR', jLen('elbowR', 'wristR') * 0.22, jLen('elbowR', 'wristR') * 1.0, 0.076);
  seg('metacarpusR', -0.005, jLen('wristR', 'mcpR') * 0.95, 0.065);
}
function updateBandage() {
  for (const s of bandageSegs) s.g.matrix.copy(s.bone.matrixWorld);
}
addBlob(THREE, world, LAYOUT.lion.x - 0.02, 0.012, LAYOUT.lion.z - 0.05, 2.1, 3.1, 0.75);
addBlob(THREE, world, LAYOUT.leopard.x, 0.012, LAYOUT.leopard.z, 1.1, 1.6, 0.8);
addBlob(THREE, world, LAYOUT.jackal.x, 0.012, LAYOUT.jackal.z, 0.95, 1.35, 0.8);
addBlob(THREE, world, LAYOUT.crow.x, LOGTOP + 0.004, LAYOUT.crow.z, 0.42, 0.5, 0.55);

// ----- settle: the lion lies down BEFORE frame 0 and everyone eases
// into idle. These steps are the same in every run (seeded builds, fixed
// dt), so the state at any frame number is reproducible on demand. -----
lion.play('lie');
{
  let n = 0;
  while (n < 900) {
    for (const a of cast) a.update(1 / 30);
    n++;
    if (n > 60 && lion.state.posture === 'lie') break;
  }
  for (let i = 0; i < 30; i++) for (const a of cast) a.update(1 / 30);
  console.log('SETTLED after', n, 'steps; lion posture =', lion.state.posture);
}
updateBandage();



// ---------- BENCHMARK: the three.js morph-targets horse (#horse mode) --
// The user's shape standard: ONE sculpted mesh (Horse.glb from the
// three.js examples, via the r186 GitHub tag) standing alone in the same
// clearing, same grade + polish, roughly the master's framing. Internal
// proof only — the example asset's licence is flagged in the report.
import { GLTFLoader } from './lib/addons/loaders/GLTFLoader.js';
const HORSE_MODE = typeof location !== 'undefined' && location.hash === '#horse';
const HORSE_CAM = { pos: [0.55, 1.18, 4.2], look: [0, 0.82, -0.35], fov: 46 };
const HORSE_DOF = { focus: 5.4, cinf: 6.5, near: 1 };
let horseRoot = null, horseMixer = null, horseDur = 0, horseFrac = null;
if (HORSE_MODE) {
  const hg = await new GLTFLoader().loadAsync('models/Horse.glb');
  horseRoot = hg.scene;
  if (hg.animations && hg.animations.length) {
    horseMixer = new THREE.AnimationMixer(horseRoot);
    horseMixer.clipAction(hg.animations[0]).play();
    horseDur = hg.animations[0].duration;
    const m = /#horse:([0-9.]+)/.exec(location.hash);
    horseFrac = m ? parseFloat(m[1]) : 1.0;
    horseMixer.setTime(horseFrac * horseDur); horseMixer.update(0);
    horseRoot.updateMatrixWorld(true);
    // bake the pose: base position + sum(influence * morph delta)
    horseRoot.traverse((o) => {
      if (!o.isMesh || !o.morphTargetInfluences || !o.geometry.morphAttributes.position) return;
      const g = o.geometry, infl = o.morphTargetInfluences;
      const pos = g.attributes.position, n = pos.count;
      const p = new Float32Array(pos.array), hasN = !!g.morphAttributes.normal;
      const nor = hasN ? new Float32Array(g.attributes.normal.array) : null;
      g.morphAttributes.position.forEach((d, i) => {
        if (!infl[i]) return;
        for (let k = 0; k < n * 3; k++) p[k] += infl[i] * d.array[k];
        if (hasN) { const dn = g.morphAttributes.normal[i]; for (let k = 0; k < n * 3; k++) nor[k] += infl[i] * dn.array[k]; }
      });
      const ng = g.clone();
      ng.setAttribute('position', new THREE.BufferAttribute(p, 3));
      if (hasN) ng.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); else ng.computeVertexNormals();
      delete ng.morphAttributes.position; if (ng.morphAttributes.normal) delete ng.morphAttributes.normal;
      o.geometry = ng; o.morphTargetInfluences = [];
    });
    console.log('HORSE clip', hg.animations[0].name, horseDur.toFixed(2) + 's', 'baked at frac', horseFrac);
  }
  const bb = new THREE.Box3().setFromObject(horseRoot);
  const hgt = bb.max.y - bb.min.y;
  const sc = 1.72 / hgt;
  horseRoot.scale.setScalar(sc);
  horseRoot.rotation.y = -1.15;   // local forward is +X: turn him front three-quarter to camera
  horseRoot.updateMatrixWorld(true);
  const bb2 = new THREE.Box3().setFromObject(horseRoot);
  horseRoot.position.x += 0 - (bb2.min.x + bb2.max.x) / 2;
  horseRoot.position.z += -0.35 - (bb2.min.z + bb2.max.z) / 2;
  horseRoot.position.y -= bb2.min.y;
  horseRoot.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  scene.add(horseRoot);
  console.log('HORSE native height', hgt.toFixed(2), 'scaled x' + sc.toFixed(3));
  for (const a of cast) a.object.visible = false;
  for (const sgm of bandageSegs) sgm.g.visible = false;
  addBlob(THREE, world, 0, 0.012, -0.35, 1.5, 2.6, 0.7);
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
  // Deterministic stepping: one update(1/30) per rendered frame, counted
  // from the settled state, so frame f is the same alone or in sequence.
  while (simF < f) { simF++; for (const a of cast) a.update(1 / FPS); }
  updateBandage();
}
let simF = -1;

window.renderFrame = (f) => {
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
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
  const D = HORSE_MODE ? HORSE_DOF : dofAt(f);
  inkU.px.value = 1.15; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
