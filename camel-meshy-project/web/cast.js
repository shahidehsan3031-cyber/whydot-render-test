// ---------- Meshy cast: real GLB models (Meshy 6 Lite, Mesh2Motion rigs) ----------
// Replaces the code-built low-poly cast. All five animals are whole single
// meshes with painted textures. Quadrupeds are skinned (Idle/Walk clips);
// the crow is a static mesh. See CAST-NOTES.md for scales and defects, and
// the probe/ folder for the pose/damping measurements behind the choices
// baked in here:
//  - the GLBs' exported inverse bind matrices are broken (see BIND REPAIR
//    in loadAnimal); once repaired, the clips deform cleanly.
//  - lion: a folded-leg lying pose still spikes the mane/flank skin, so
//    "lying" is a root sink with the legs at bind; life comes from the Idle
//    clip (head chain damped so story head moves win) + breathing.
//  - leopard/fox: Walk flares the tail into a sheet and swings a dark
//    stomach flap, so tail/stomach bones are damped toward bind in walks.
import { GLTFLoader } from './lib/addons/loaders/GLTFLoader.js';

const SCALES = { lion: 1.20, leopard: 0.83, fox: 0.47, crow: 0.24, camel: 1.18 };

export async function createCast({ THREE, scene, addBlob, add, ico, std }) {
  async function loadAnimal(file, scale) {
    const gltf = await new GLTFLoader().loadAsync('./models/' + file);
    const obj = gltf.scene;
    const bones = {};
    obj.traverse((o) => {
      if (o.isBone) { bones[o.name] = o; o.userData.bindQ = o.quaternion.clone(); o.userData.bindP = o.position.clone(); }
      if (o.isMesh) {
        o.material.metalness = 0; o.material.roughness = 0.92; // CAST-NOTES material fix
        o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
      }
    });
    const inner = new THREE.Group(); inner.scale.setScalar(scale); inner.add(obj);
    // BIND REPAIR (measured): Mesh2Motion's exported inverse bind matrices do
    // NOT match the node hierarchy's bind pose — the skin renders in a baked
    // mid-stride pose (cocked legs, swung tail) even with no clip playing.
    // Re-derive the inverses from the nodes so bind pose = the clean mesh;
    // clips then deform relative to bind as authored.
    inner.updateMatrixWorld(true);
    obj.traverse((o) => {
      if (o.isSkinnedMesh) { o.skeleton.calculateInverses(); o.bind(o.skeleton, o.matrixWorld); o.skeleton.update(); }
    });
    // ground offset: origins are NOT reliably at the feet (crow is bbox-centred)
    obj.updateMatrixWorld(true);
    let minY = Infinity;
    obj.traverse((o) => {
      if (o.isSkinnedMesh) { o.computeBoundingBox(); const b = o.boundingBox.clone().applyMatrix4(o.matrixWorld); if (b.min.y < minY) minY = b.min.y; }
      else if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); if (b.min.y < minY) minY = b.min.y; }
    });
    if (Number.isFinite(minY)) obj.position.y -= minY;
    const tilt = new THREE.Group(); tilt.add(inner);
    const root = new THREE.Group(); root.add(tilt); scene.add(root);
    let mixer = null; const clips = {};
    if (gltf.animations && gltf.animations.length) {
      mixer = new THREE.AnimationMixer(obj);
      for (const c of gltf.animations) clips[c.name] = mixer.clipAction(c);
    }
    return { root, tilt, inner, obj, bones, mixer, clips, file };
  }

  const lion = await loadAnimal('lion-rigged.glb', SCALES.lion);
  const jackal = await loadAnimal('fox-rigged.glb', SCALES.fox);
  const leopard = await loadAnimal('leopard-rigged.glb', SCALES.leopard);
  const crowM = await loadAnimal('crow.glb', SCALES.crow);
  const camel = await loadAnimal('camel-rigged.glb', SCALES.camel);

  // per-animal ground blobs (kept at world ground level even when a root sinks)
  const blobOf = (w, d, o = 0.8) => {
    const m = addBlob(THREE, scene, 0, 0.012, 0, w, d, o); m.visible = false; return m;
  };
  const blobs = { lion: blobOf(1.7, 2.6), jackal: blobOf(0.85, 1.25), leopard: blobOf(1.1, 1.9), camel: blobOf(0.98, 1.8, 0.65), crow: null };

  // the leaf bundle rides between the camel's humps (S11), then it's gone
  const bundle = new THREE.Group(); scene.add(bundle);
  {
    const greens = ['#5d7a2e', '#6d8c34', '#7fa345'];
    [[0, 0.02, 0, 0.17], [0.13, 0, 0.06, 0.13], [-0.12, 0.01, -0.05, 0.14], [0.02, 0.10, -0.02, 0.11]].forEach(([x, y, z, r], i) => {
      const m = add(ico(r), std(greens[i % 3], { roughness: 1 }), x, y, z, bundle, { cast: false }); m.scale.y = 0.6;
    });
    const strap = add(new THREE.TorusGeometry(0.30, 0.016, 6, 12, Math.PI), std('#8a5f3a'), 0, -0.06, 0, bundle, { cast: false });
    strap.rotation.z = Math.PI; strap.rotation.y = Math.PI / 2;
    bundle.visible = false;
  }

  // ---------- clip / bone driving (deterministic: set time, then offsets) ----------
  const _e = new THREE.Euler(), _q = new THREE.Quaternion();
  function setClip(A, name, t) {
    if (!A.mixer) return;
    const act = A.clips[name]; if (!act) return;
    // probe-proven scrub path: stopAllAction + play + setTime. (Setting
    // act.time + mixer.update(0) leaves the PREVIOUS clip's pose in the bones
    // when frames render out of order in one page session — measured.)
    A.mixer.stopAllAction();
    act.play();
    A.mixer.setTime(t);
  }
  function dampB(A, prefix, f) {
    for (const [n, b] of Object.entries(A.bones)) if (n.startsWith(prefix)) b.quaternion.slerp(b.userData.bindQ, f);
  }
  function rotB(A, name, x = 0, y = 0, z = 0) {
    const b = A.bones[name]; if (!b) return;
    _q.setFromEuler(_e.set(x, y, z)); b.quaternion.multiply(_q);
  }
  // story head moves, distributed over the neck chain (proximal bones tear if
  // pushed far, so no single bone takes the whole angle)
  function applyHead(A, pitch, yaw) {
    rotB(A, 'spine_4', pitch * 0.18, yaw * 0.10, 0);
    rotB(A, 'spine_5', pitch * 0.30, yaw * 0.25, 0);
    rotB(A, 'head', pitch * 0.52, yaw * 0.65, 0);
  }
  return { lion, jackal, leopard, crowM, camel, blobs, bundle, setClip, dampB, rotB, applyHead, SCALES };
}
