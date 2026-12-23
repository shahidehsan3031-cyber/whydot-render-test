// PROBE — load the real GLB cast, measure, pose-test, portrait stills.
// Not part of the film build; used to judge models before committing.
import * as THREE from './lib/three.module.js';
import { GLTFLoader } from './lib/addons/loaders/GLTFLoader.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(1000, 1250, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#eda26a', 26, 150);
const camera = new THREE.PerspectiveCamera(42, 1000 / 1250, 0.05, 600);

// gradient sky dome (same shader family as main.js)
const skyU = { top: { value: new THREE.Color('#3555ad') }, hor: { value: new THREE.Color('#ffab6e') }, sunDir: { value: new THREE.Vector3(0.5, 0.2, -0.6) }, sunCol: { value: new THREE.Color('#fff0c8') }, sunSize: { value: 0.0035 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .32)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
scene.add(sky);

const hemi = new THREE.HemisphereLight('#a89cc9', '#7a4c34', 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffb46c', 3.0);
sun.position.set(-14, 7, -22); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
const sc = sun.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = 1; sc.far = 120; sc.updateProjectionMatrix();
scene.add(sun); scene.add(sun.target);

// ground disc
{
  const g = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: '#c97a3c', roughness: 1 }));
  g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
}

// ---------- toon conversion (shared approach with the production main.js) ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const GLOSSY = /eye|nose|beak|claw|toenail|inner_ear/i;
function toonify(root, opts = {}) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map((m) => {
      if (!m) return m;
      if (opts.hide && opts.hide.test(m.name || '')) { const c = m.clone(); c.visible = false; return c; }
      if (GLOSSY.test(m.name || '')) { const c = m.clone(); c.roughness = 0.35; return c; }
      const t = new THREE.MeshToonMaterial({ gradientMap: grad });
      if (o.geometry && o.geometry.attributes && o.geometry.attributes.color) t.vertexColors = true;
      if (m.alphaTest) t.alphaTest = m.alphaTest;
      if (m.alphaMap) t.alphaMap = m.alphaMap;
      if (m.side) t.side = m.side;
      if (opts.mapOverride) { t.map = opts.mapOverride; t.color = new THREE.Color(opts.tint || '#ffffff'); }
      else { if (m.map) t.map = m.map; if (m.color) t.color = m.color.clone(); if (opts.tint) t.color.multiply(new THREE.Color(opts.tint)); }
      if (m.normalMap) { t.normalMap = m.normalMap; t.normalScale = m.normalScale; }
      return t;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
}

// rosette canvas (adapted from the smooth proof's painter)
function rosetteTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  let s = 41; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = '#d99b3f'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 46; i++) { g.fillStyle = r() > 0.5 ? '#cf8f34' : '#e3aa4e'; g.globalAlpha = 0.25; g.beginPath(); g.ellipse(r() * 512, r() * 512, 26 + r() * 50, 20 + r() * 38, r() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < 55; i++) {
    const x = r() * 512, y = r() * 512, rad = 26 + r() * 22, a0 = r() * Math.PI * 2;
    g.strokeStyle = '#4a2c14'; g.lineWidth = 9 + r() * 5;
    for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x, y, rad, a0 + k * 1.26 + r() * 0.2, a0 + k * 1.26 + 0.75 + r() * 0.25); g.stroke(); }
    g.fillStyle = '#b57a28'; g.beginPath(); g.arc(x, y, rad * 0.34, 0, 7); g.fill();
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = '#4a2c14'; g.beginPath(); g.arc(r() * 512, r() * 512, 5 + r() * 6, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------- loading + measuring ----------
const loader = new GLTFLoader();
const cache = {};
async function load(name) {
  if (cache[name]) return cache[name];
  const gltf = await loader.loadAsync(`models/${name}.glb`);
  cache[name] = gltf;
  return gltf;
}
function measure(obj, skinnedUnion) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  let extra = '';
  if (skinnedUnion) {
    const u = new THREE.Box3();
    obj.traverse((o) => { if (o.isSkinnedMesh) { o.computeBoundingBox(); const b = o.boundingBox.clone().applyMatrix4(o.matrixWorld); u.union(b); } });
    const us = u.getSize(new THREE.Vector3());
    extra = ` skinnedUnion=${us.x.toFixed(3)}x${us.y.toFixed(3)}x${us.z.toFixed(3)} minY=${u.min.y.toFixed(3)}`;
  }
  return `size=${size.x.toFixed(3)}x${size.y.toFixed(3)}x${size.z.toFixed(3)} minY=${box.min.y.toFixed(3)} maxY=${box.max.y.toFixed(3)}${extra}`;
}
window.measureAll = async () => {
  for (const n of ['lion', 'camel', 'fox', 'wolf', 'crow']) {
    const g = await load(n);
    const inst = g.scene.clone(true);
    scene.add(inst);
    console.log('MEASURE', n, measure(inst, n === 'crow'));
    scene.remove(inst);
  }
  return true;
};

// ---------- poses ----------
function poseLionLying(root) {
  const N = {};
  root.traverse((o) => { if (o.name) N[o.name] = o; });
  // front legs: swing forward to horizontal, pitched DOWN so the paws land
  // on the ground ahead of the chest (sphinx), slight outward splay.
  // (sign note: past -PI/2 the leg tips UP; -PI/2 + d pitches it down.)
  N['Leg_FL'].rotation.set(-Math.PI / 2 + 0.24, 0, 0.05);
  N['Leg_FR'].rotation.set(-Math.PI / 2 + 0.24, 0, -0.05);
  for (const k of ['Shin_FL', 'Shin_FR']) { N[k].rotation.set(0.05, 0, 0); }
  // tail: lay it back along the ground instead of hanging
  if (N['Tail']) N['Tail'].rotation.x = -1.15;
  // hind legs: thigh forward along the ground (mostly hidden in the body
  // silhouette), shin folded back with an outward splay so the hind paws
  // peek out beside the hips — the resting-cat fold
  N['Leg_HL'].rotation.set(-Math.PI / 2 + 0.10, 0, -0.30);
  N['Leg_HR'].rotation.set(-Math.PI / 2 + 0.10, 0, 0.30);
  N['Shin_HL'].rotation.set(2.80, 0, -0.35);
  N['Shin_HR'].rotation.set(2.80, 0, 0.35);
  // head: chin low but gaze forward
  N['Head'].rotation.x += 0.18;
  N['Head'].position.y -= 0.03;
  // body drop: belly to the ground
  root.position.y = -0.58;
}

let subject = null, mixer = null, reassert = null;
window.setup = async (name, variant = 'stand', t = 0.4) => {
  if (subject) { scene.remove(subject); subject = null; }
  mixer = null; reassert = null;
  const g = await load(name);
  const inst = name === 'crow' ? g.scene : g.scene.clone(true); // skinned: never plain-clone
  if (variant === 'leopard') { const rt = rosetteTex(); rt.repeat.set(0.35, 0.35); toonify(inst, { hide: /mane/i, mapOverride: rt }); }
  else if (variant === 'wolfjackal') toonify(inst, { tint: '#d98a5a' });
  else toonify(inst);
  scene.add(inst); subject = inst;
  if (g.animations && g.animations.length) {
    mixer = new THREE.AnimationMixer(inst);
    const clip = g.animations.find((a) => a.name === 'Idle') || g.animations[0];
    mixer.clipAction(clip).play();
    mixer.setTime(t);
  }
  if (variant === 'lying') { const r = poseLionLying(inst); reassert = typeof r === 'function' ? r() : null; if (reassert) reassert(); }
  // frame it
  inst.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inst);
  const size = box.getSize(new THREE.Vector3()); const ctr = box.getCenter(new THREE.Vector3());
  const d = Math.max(size.x, size.y, size.z) * 2.1 + 0.4;
  camera.position.set(ctr.x + d * 0.52, ctr.y + size.y * 0.28, ctr.z + d * 0.86);
  camera.lookAt(ctr.x, ctr.y, ctr.z);
  sky.position.copy(camera.position);
  return true;
};
window.renderProbe = () => { renderer.render(scene, camera); return true; };
window.poseInfo = () => {
  if (!subject) return null;
  subject.updateMatrixWorld(true);
  const out = { whole: null, parts: {} };
  const wb = new THREE.Box3().setFromObject(subject);
  out.whole = { minY: +wb.min.y.toFixed(3), maxY: +wb.max.y.toFixed(3) };
  subject.traverse((o) => {
    if (/^(Shin|Leg|Head|Tail)/.test(o.name || '') && o.isMesh) {
      const b = new THREE.Box3().setFromObject(o);
      out.parts[o.name] = { minY: +b.min.y.toFixed(3), maxY: +b.max.y.toFixed(3), minZ: +b.min.z.toFixed(3), maxZ: +b.max.z.toFixed(3) };
    }
  });
  return out;
};
window.ready = true;
