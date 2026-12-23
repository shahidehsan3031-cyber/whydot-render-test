// polish.js — the kit's optional quality layer ("polish"), all toggleable from the page URL.
//
// render.mjs builds the query string (env GPU / SS / Q), e.g.:
//   index.html?tex=2&aniso=16&env=1&mirror=1&ao=1&preset=golden&blob=0.8&ss=2
// With NO query params the kit behaves exactly as stock — every upgrade defaults OFF.
//
//   ss      supersample factor: renderer + render targets are built at 1080*ss x 1920*ss;
//           finish.sh downscales the frames back to 1080x1920 (lanczos) for clean edges.
//   tex     painted-texture resolution multiplier (paint.js canvases are painted at tex x size,
//           drawing code still works in design units, so painters are unchanged).
//   aniso   anisotropy for painted + card textures (clamped to the hardware max in main.js).
//   env     1 = build a PMREM environment (gradient sky + sun disc + fake building blocks)
//           and assign scene.environment, so standard/physical materials (glass, brass,
//           wet paint) pick up real reflections. Toon materials ignore env maps by design.
//   mirror  1 = puddles/water planes use the planar Reflector helper (makePuddle below)
//           instead of a flat dark disc. Needs three/addons Reflector (see example/street).
//   ao      1 = painters bake a soft dark gradient at texture bases (walls meet the ground,
//           under awnings) — the cheap "contact" darkening that reads as AO at this scale.
//   blob    blob-shadow opacity override for character cards (stock texture peaks at 0.6).
//   preset  name of a living-light preset (LIGHT_PRESETS below). story.js lightFor() may
//           consult CFG.preset to override the shot's static light, so the same scene can
//           be re-lit morning/noon/golden/dusk/night without editing the story.
//   ssao    reserved. SSAO was benchmarked separately (see UPGRADE-NOTES.md) and is NOT
//           wired into the render path: too costly under SwiftShader, and the baked AO +
//           blob shadows cover the contact look at this art scale.
//
// This module is also the extension point for the game-fakery helpers (facades, impostor
// cards, interior mapping): add them here so every project main.js can import them the
// same way. Nothing in here may import from main.js / story.js (no cycles).

const q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const num = (k, d) => { const v = parseFloat(q.get(k)); return Number.isFinite(v) ? v : d; };
const str = (k, d) => q.get(k) ?? d;

export const CFG = {
  ss: Math.max(1, num('ss', 1)),
  tex: Math.max(1, num('tex', 1)),
  aniso: num('aniso', 0),
  env: num('env', 0) === 1,
  envI: num('envi', 1),
  mirror: num('mirror', 0) === 1,
  ao: num('ao', 0) === 1,
  blob: num('blob', -1),
  preset: str('preset', ''),
};

// ---------- living light ----------
// Same field shape as the LIGHTS table story.js already exports (soldier story.js),
// so applyLight()/placeSun() in main.js consume these unchanged.
export const LIGHT_PRESETS = {
  morning: { az: 105, el: 22, sky: '#bcd3ee', ground: '#7d7a5e', hemi: 1.05, sun: '#ffe9c4', sunI: 2.4, fog: '#cfdce8', fogNear: 60, fogFar: 820,
    skyTop: '#4a86cf', skyHor: '#dcebf7', sunDisc: '#fff3cf', sunSize: 0.0025, sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.2, shadowExt: 24 },
  noon: { az: 165, el: 62, sky: '#cfe0f4', ground: '#8a8262', hemi: 1.2, sun: '#fff4e0', sunI: 2.6, fog: '#d6e4f2', fogNear: 80, fogFar: 1000,
    skyTop: '#3d7cd6', skyHor: '#cfe4f7', sat: 1.08, waterDeep: '#2c6c8c', waterShal: '#5aaec4', glint: '#effaff', vig: 0.18, shadowExt: 24 },
  golden: { az: 8, el: 9, sky: '#9a90c8', ground: '#6a4c40', hemi: 1.0, sun: '#ffb46c', sunI: 2.9, fog: '#f0b88c', fogNear: 60, fogFar: 760,
    skyTop: '#6f6eb0', skyHor: '#ffc27e', sunDisc: '#fff0c8', sunSize: 0.0035, sat: 1.12, gain: '#fff2e2', waterDeep: '#3d5a86', waterShal: '#d99a6e',
    glint: '#ffe2a8', vig: 0.26, shadowExt: 24 },
  dusk: { az: -32, el: 4, sky: '#8d84b8', ground: '#55483f', hemi: 0.8, sun: '#ff9a5c', sunI: 2.1, fog: '#c98a6d', fogNear: 50, fogFar: 640,
    skyTop: '#494a86', skyHor: '#f79a63', sunDisc: '#ffb37e', sunSize: 0.004, sat: 1.12, gain: '#ffe8d8', waterDeep: '#37456e', waterShal: '#c97e56',
    glint: '#ffcf9e', vig: 0.3, shadowExt: 24 },
  night: { az: 205, el: 38, sky: '#5a6c94', ground: '#2e3242', hemi: 0.45, sun: '#bcd2ff', sunI: 0.9, fog: '#232c40', fogNear: 40, fogFar: 520,
    skyTop: '#0d1526', skyHor: '#2c3a58', sunDisc: '#dfe9ff', sunSize: 0.0018, sat: 1.02, gain: '#aebfe0', lift: '#05070f', waterDeep: '#16283e', waterShal: '#2c4a63',
    glint: '#bcd6ff', vig: 0.34, shadowExt: 24 },
};

// ---------- PMREM environment (reflections) ----------
/** Build a tiny fake environment — gradient sky dome, hot sun disc, dark ground and a few
 *  bright/dark "building" blocks — and bake it with PMREM. Glossy standard materials then
 *  reflect a sky with contrast in it (a plain colour env reflects as a flat wash).
 *  Colours default to the light preset L so reflections agree with the key light.
 *  Returns the PMREM render target; caller owns disposal. */
export function buildEnvironment(renderer, THREE, L = {}) {
  const s = new THREE.Scene();
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 512;
  const g = cv.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, L.skyTop || '#3f80d4'); gr.addColorStop(0.52, L.skyHor || '#c3daf2'); gr.addColorStop(0.58, L.ground || '#8a8262'); gr.addColorStop(1, '#2e2a24');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 512);
  const domeTex = new THREE.CanvasTexture(cv); domeTex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide }));
  s.add(dome);
  // hot sun disc (colour > 1 so it survives PMREM as a real highlight source)
  const az = (L.az ?? 100) * Math.PI / 180, el = (L.el ?? 40) * Math.PI / 180;
  const sd = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12), new THREE.MeshBasicMaterial());
  sunBall.material.color.set(L.sunDisc || L.sun || '#fff0c8').multiplyScalar(7);
  sunBall.position.copy(sd).multiplyScalar(42); s.add(sunBall);
  // fake buildings: alternating light/dark slabs give streaky window-ish reflections
  const slabs = [[14, 10, 0.9], [-16, 14, 0.25], [4, 22, 0.55], [-6, -18, 0.75], [20, -12, 0.35]];
  for (const [x, z, b] of slabs) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(7, 16, 7), new THREE.MeshBasicMaterial());
    m.material.color.setScalar(b); m.position.set(x, 6, z); s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.035); // sigma kept small: 0.06 trips PMREM's sample cap warning
  pm.dispose(); domeTex.dispose();
  return rt;
}

// ---------- planar-reflector puddle ----------
/** A puddle: a true planar mirror (three.js Reflector) under a painted roughness overlay.
 *  The overlay is a blotchy dark RGBA canvas — alpha low in the middle (mirror shows),
 *  high at the rim (reflection dies into the street) — which fakes roughness blur and a
 *  natural edge at almost no cost. `Reflector` is passed in (it lives in three/addons)
 *  so this module keeps no bare-specifier imports.
 *  opts: { r, color (mirror tint), overlay (0..1 strength), seed } */
export function makePuddle(THREE, Reflector, { r = 1.5, color = 0x8fa5b5, overlay = 0.55, seed = 7 } = {}) {
  const grp = new THREE.Group();
  const geo = new THREE.CircleGeometry(r, 40);
  const mir = new Reflector(geo, { clipBias: 0.003, textureWidth: 1024, textureHeight: 1024, color });
  mir.rotation.x = -Math.PI / 2; grp.add(mir);
  // roughness / edge overlay
  let s = seed >>> 0 || 1; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  rg.addColorStop(0, `rgba(24,32,42,${overlay * 0.25})`); rg.addColorStop(0.75, `rgba(24,32,42,${overlay * 0.6})`); rg.addColorStop(1, `rgba(24,32,42,${Math.min(1, overlay + 0.3)})`);
  g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { // grit blotches break the mirror up
    g.fillStyle = `rgba(20,26,34,${0.05 + rnd() * 0.16})`;
    g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, 3 + rnd() * 13, 2 + rnd() * 8, rnd() * 3, 0, 7); g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  const ov = new THREE.Mesh(new THREE.CircleGeometry(r * 0.995, 40),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  ov.rotation.x = -Math.PI / 2; ov.position.y = 0.004; ov.renderOrder = 2; ov.userData.ndSkip = true;
  grp.add(ov);
  grp.userData.mirror = mir;
  return grp;
}

// ---------- blob shadows for props ----------
/** Soft contact blob for a 3D prop (cards already have their own). Returns the mesh;
 *  position it at the prop's base. Texture matches the card blob look. */
const _blobTex = (THREE) => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(20,14,30,0.62)'); gr.addColorStop(0.55, 'rgba(20,14,30,0.37)'); gr.addColorStop(1, 'rgba(20,14,30,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); return t;
};
let _bt = null;
export function addBlob(THREE, parent, x, y, z, w = 1, d = 1, opacity = 1) {
  _bt = _bt || _blobTex(THREE);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: _bt, transparent: true, depthWrite: false, opacity }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; m.userData.ndSkip = true;
  parent.add(m); return m;
}
