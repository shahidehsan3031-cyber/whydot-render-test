import * as THREE from './lib/three.module.js';
import { buildCrow, buildSparrow, buildHawk, buildWorld } from './world.js';
import { SHOTS, TOTAL, camAt, lightFor, applyStory } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
// Audit upgrade: ACESFilmicToneMapping for bright Pixar-style warm daylight!
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#c8e4fb', 26, 95);

const camera = new THREE.PerspectiveCamera(38, W / H, 0.08, 260);

// Audit upgrade: Full 4-light sunlit studio rig (sky/ground hemi + warm sun key + warm fill + sky rim!)
const hemi = new THREE.HemisphereLight('#b5e0ff', '#7aa348', 1.05);
scene.add(hemi);

const sun = new THREE.DirectionalLight('#fff5dc', 2.35);
sun.position.set(9, 15, 11);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 42;
sun.shadow.camera.left = -10;
sun.shadow.camera.right = 10;
sun.shadow.camera.top = 10;
sun.shadow.camera.bottom = -10;
sun.shadow.bias = -0.0005;
scene.add(sun);

const fill = new THREE.DirectionalLight('#ffe6c2', 0.72);
fill.position.set(-7, 5, 8);
scene.add(fill);

const rim = new THREE.DirectionalLight('#bce2ff', 0.85);
rim.position.set(-4, 8, -9);
scene.add(rim);

// Build world & stylized characters
const world = buildWorld(scene);
const crow = buildCrow();
scene.add(crow.root);

const sparrows = [];
for (let i = 0; i < 5; i++) {
  const sp = buildSparrow(21 + i * 7);
  scene.add(sp.root);
  sparrows.push(sp);
}

const hawk = buildHawk();
scene.add(hawk.root);

const actors = { crow, sparrows, hawk, world };

window.SHOTS = SHOTS;
window.TOTAL = TOTAL;

window.renderFrame = function(frame) {
  const lf = lightFor(frame);
  world.setSeason(lf.autumn);
  sun.color.set(lf.autumn > 0.5 ? '#ffe3b3' : '#fff5dc');
  sun.intensity = lf.sunIntensity;
  hemi.intensity = lf.hemiIntensity;

  applyStory(frame, actors);

  const cam = camAt(frame);
  camera.fov = cam.fov;
  camera.updateProjectionMatrix();
  camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
  camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);

  renderer.render(scene, camera);
};

// Initial frame so canvas is populated immediately
window.renderFrame(0);
window.ready = true;
