// ---------- Blue Fox cast: Meshy animals on the 21-clip Mesh2Motion rigs ----------
// Load fixes proven on camel-meshy (bind repair via skeleton.calculateInverses,
// metalness 0 / roughness ~0.9, ground offset for bbox-centred origins) plus
// AUTO-SCALE: each rig is measured at bind pose and scaled so its bbox height
// hits the target — the rigged21 exports do not share the old GLBs' units.
// The blue fox = the fox rig with the HSL texture repaint (hue rotation only:
// shading/value survive, pale chest stays pale, dark tail tip stays dark).
import { GLTFLoader } from './lib/addons/loaders/GLTFLoader.js';

export const ROCK = { x: -0.85, z: -1.15, topY: 0.55 };
export const VAT = { x: -10.0, z: -10.15, rimY: 0.78, r: 0.52 };
export const WALL = { z: -11.55, topY: 1.45 };
const TARGET_H = { fox: 0.58, lion: 1.34, leopard: 0.84, crow: 0.30 };

function repaintBlue(THREE, tex) {
  const img = tex.image;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const id = g.getImageData(0, 0, c.width, c.height); const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255;
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    if (mx === mn) continue;
    const l = (mx + mn) / 2, dd = mx - mn;
    const s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn);
    let h; if (mx === r) h = (gg - b) / dd + (gg < b ? 6 : 0); else if (mx === gg) h = (b - r) / dd + 2; else h = (r - gg) / dd + 4; h *= 60;
    if (s < 0.20 || h < 6 || h > 60 || l < 0.09 || l > 0.90) continue;
    const pale = Math.min(1, Math.max(0, (l - 0.70) / 0.18));
    const hh = h + (213 - h) * (1 - pale * 0.85);
    const ss = Math.min(1, s * 1.06), ll = l < 0.18 ? l * 1.18 : l;
    const cc = (1 - Math.abs(2 * ll - 1)) * ss, x = cc * (1 - Math.abs(((hh / 60) % 2) - 1)), m = ll - cc / 2;
    let rr, g2, b2; const seg = Math.floor(hh / 60) % 6;
    if (seg === 0) { rr = cc; g2 = x; b2 = 0; } else if (seg === 1) { rr = x; g2 = cc; b2 = 0; }
    else if (seg === 2) { rr = 0; g2 = cc; b2 = x; } else if (seg === 3) { rr = 0; g2 = x; b2 = cc; }
    else if (seg === 4) { rr = x; g2 = 0; b2 = cc; } else { rr = cc; g2 = 0; b2 = x; }
    d[i] = (rr + m) * 255; d[i + 1] = (g2 + m) * 255; d[i + 2] = (b2 + m) * 255;
  }
  g.putImageData(id, 0, 0);
  const nt = new THREE.CanvasTexture(c);
  nt.colorSpace = THREE.SRGBColorSpace; nt.flipY = tex.flipY; nt.wrapS = tex.wrapS; nt.wrapT = tex.wrapT; nt.anisotropy = 8;
  return nt;
}

export async function createCast({ THREE, scene, addBlob, add, ico, std }) {
  async function loadAnimal(file, targetH, blue = false) {
    const gltf = await new GLTFLoader().loadAsync('./models/' + file);
    const obj = gltf.scene;
    const bones = {};
    obj.traverse((o) => {
      if (o.isBone) { bones[o.name] = o; o.userData.bindQ = o.quaternion.clone(); o.userData.bindP = o.position.clone(); }
      if (o.isMesh) {
        o.material.metalness = 0; o.material.roughness = 0.92;
        if (blue && o.material.map) o.material.map = repaintBlue(THREE, o.material.map);
        o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
      }
    });
    const inner = new THREE.Group(); inner.add(obj);
    inner.updateMatrixWorld(true);
    obj.traverse((o) => {
      if (o.isSkinnedMesh) { o.skeleton.calculateInverses(); o.bind(o.skeleton, o.matrixWorld); o.skeleton.update(); }
    });
    obj.updateMatrixWorld(true);
    // measure at bind pose (scale 1): bbox height drives the auto-scale
    const box = new THREE.Box3();
    obj.traverse((o) => {
      if (o.isSkinnedMesh) { o.computeBoundingBox(); box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); }
      else if (o.isMesh) { box.union(new THREE.Box3().setFromObject(o)); }
    });
    const h = Math.max(0.01, box.max.y - box.min.y);
    const scale = targetH / h;
    inner.scale.setScalar(scale);
    obj.position.y -= box.min.y; // ground: feet at root origin (local units)
    console.log('CAST ' + file + ' rawH=' + h.toFixed(3) + ' scale=' + scale.toFixed(3));
    const tilt = new THREE.Group(); tilt.add(inner);
    const root = new THREE.Group(); root.add(tilt); scene.add(root);
    let mixer = null; const clips = {}, durs = {};
    if (gltf.animations && gltf.animations.length) {
      mixer = new THREE.AnimationMixer(obj);
      for (const c of gltf.animations) { clips[c.name] = mixer.clipAction(c); durs[c.name] = c.duration; }
    }
    console.log('CLIPS ' + file + ': ' + Object.entries(durs).map(([k, v]) => k + '=' + v.toFixed(2)).join(' '));
    return { root, tilt, inner, obj, bones, mixer, clips, durs, file, scale };
  }

  const foxBlue = await loadAnimal('fox-rigged21.glb', TARGET_H.fox, true);
  const foxA = await loadAnimal('fox-rigged21.glb', TARGET_H.fox);
  const foxB = await loadAnimal('fox-rigged21.glb', TARGET_H.fox);
  const foxC = await loadAnimal('fox-rigged21.glb', TARGET_H.fox);
  const lion = await loadAnimal('lion-rigged21.glb', TARGET_H.lion);
  const leopard = await loadAnimal('leopard-rigged21.glb', TARGET_H.leopard);
  const crowM = await loadAnimal('crow.glb', TARGET_H.crow);

  // ---------- the king rock: a craggy cluster of lumps, one whole form ----------
  {
    const cols = ['#77644f', '#6a5847', '#86735c', '#5d4f43'];
    const lump = (r, x, y, z, sx, sy, sz, ry, ci) => {
      const m = add(new THREE.IcosahedronGeometry(r, 1), std(cols[ci % cols.length], { roughness: 1 }), x, y, z, scene);
      m.scale.set(sx, sy, sz); m.rotation.set(ry * 0.7, ry, ry * 1.3); return m;
    };
    lump(0.62, ROCK.x, 0.24, ROCK.z, 1.30, 0.60, 1.05, 0.4, 0);          // base mass
    lump(0.50, ROCK.x + 0.03, 0.40, ROCK.z - 0.03, 1.12, 0.36, 0.92, 1.7, 1); // top slab (top ≈ 0.58)
    lump(0.34, ROCK.x + 0.55, 0.13, ROCK.z + 0.30, 1.05, 0.60, 0.90, 2.6, 2);
    lump(0.30, ROCK.x - 0.52, 0.11, ROCK.z - 0.28, 1.00, 0.55, 0.90, 0.9, 3);
    lump(0.26, ROCK.x + 0.16, 0.09, ROCK.z + 0.52, 1.00, 0.55, 0.85, 2.1, 1); // front step
    lump(0.20, ROCK.x - 0.30, 0.30, ROCK.z + 0.38, 0.95, 0.60, 0.90, 1.2, 2); // shoulder crag
    addBlob(THREE, scene, ROCK.x, 0.012, ROCK.z, 2.3, 1.8, 0.55);
  }

  // ---------- the village corner: wall + the dyer's vat (flash sequence only) ----------
  const village = new THREE.Group(); scene.add(village);
  {
    const plaster = std('#8f7355', { roughness: 1 }), plaster2 = std('#7d6248', { roughness: 1 });
    const w1 = add(new THREE.BoxGeometry(7.4, WALL.topY, 0.35), plaster, -10.0, WALL.topY / 2, WALL.z, village);
    w1.castShadow = true;
    const w2 = add(new THREE.BoxGeometry(1.6, 0.9, 0.35), plaster2, -6.1, 0.45, WALL.z, village); // broken lower stretch
    const cap = add(new THREE.BoxGeometry(7.4, 0.09, 0.45), plaster2, -10.0, WALL.topY + 0.045, WALL.z, village);
    // the vat: dark wood cylinder, iron bands, blue dye surface just under the rim
    const vatG = new THREE.Group(); vatG.position.set(VAT.x, 0, VAT.z); village.add(vatG);
    add(new THREE.CylinderGeometry(VAT.r, VAT.r * 0.86, VAT.rimY, 14), std('#6a5138', { roughness: 1 }), 0, VAT.rimY / 2, 0, vatG);
    for (const by of [0.16, 0.58]) {
      const band = add(new THREE.TorusGeometry(VAT.r + 0.012, 0.018, 6, 20), std('#2c2724', { roughness: 0.7, metalness: 0.4 }), 0, by, 0, vatG, { cast: false });
      band.rotation.x = Math.PI / 2;
    }
    const dye = add(new THREE.CircleGeometry(VAT.r * 0.94, 18), std('#2456c8', { roughness: 0.22, metalness: 0.05 }), 0, VAT.rimY - 0.07, 0, vatG, { cast: false });
    dye.rotation.x = -Math.PI / 2;
    addBlob(THREE, scene, VAT.x, 0.012, VAT.z, 1.5, 1.5, 0.6);
  }

  // ---------- meat props (two haunches) ----------
  function makeMeat() {
    const g = new THREE.Group();
    const flesh = add(new THREE.SphereGeometry(0.16, 10, 8), std('#9c3a2e', { roughness: 0.85 }), 0, 0.10, 0, g);
    flesh.scale.set(1.15, 0.72, 0.72);
    const bone = add(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 6), std('#e8dcc4', { roughness: 0.9 }), 0.17, 0.13, 0, g, { cast: false });
    bone.rotation.z = 1.1;
    const knob = add(new THREE.SphereGeometry(0.034, 7, 6), std('#e8dcc4', { roughness: 0.9 }), 0.225, 0.165, 0, g, { cast: false });
    scene.add(g); return g;
  }
  const meat = makeMeat(), meat2 = makeMeat();

  // ---------- blue fur tuft (line 27) ----------
  const furTuft = new THREE.Group();
  {
    const cols = ['#2a5fd0', '#3a74e0', '#1f4fb4'];
    [[0, 0, 0, 0.055], [0.07, 0.01, 0.03, 0.04], [-0.06, 0.005, -0.02, 0.045]].forEach(([x, y, z, r], i) => {
      const m = add(ico(r), std(cols[i], { roughness: 1 }), x, y, z, furTuft, { cast: false }); m.scale.y = 0.45;
    });
    furTuft.position.set(ROCK.x + 0.02, ROCK.topY + 0.065, ROCK.z + 0.22);
    furTuft.scale.setScalar(1.35);
    furTuft.visible = false; scene.add(furTuft);
  }

  // ---------- dog shadows (line 3: shapes at the frame edge, no dog model) ----------
  const dogShadows = [];
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 6),
      new THREE.MeshBasicMaterial({ color: 0x0a0806, transparent: true, opacity: 0.34, depthWrite: false }));
    m.scale.set(1.15, 0.10, 0.42); m.userData.ndSkip = true; m.visible = false; scene.add(m); dogShadows.push(m);
  }

  const blobOf = (w, d, o = 0.8) => { const m = addBlob(THREE, scene, 0, 0.012, 0, w, d, o); m.visible = false; return m; };
  const blobs = {
    foxBlue: blobOf(0.8, 1.2), foxA: blobOf(0.8, 1.2), foxB: blobOf(0.8, 1.2), foxC: blobOf(0.8, 1.2),
    lion: blobOf(1.8, 2.8), leopard: blobOf(1.2, 1.9), crow: blobOf(0.45, 0.45, 0.6),
  };

  // ---------- clip / bone driving ----------
  const _e = new THREE.Euler(), _q = new THREE.Quaternion();
  function setClip(A, name, t) {
    if (!A.mixer) return;
    const act = A.clips[name]; if (!act) return;
    A.mixer.stopAllAction(); act.play(); A.mixer.setTime(t);
  }
  function dampB(A, prefix, f) {
    for (const [n, b] of Object.entries(A.bones)) if (n.startsWith(prefix)) b.quaternion.slerp(b.userData.bindQ, f);
  }
  function rotB(A, name, x = 0, y = 0, z = 0) {
    const b = A.bones[name]; if (!b) return;
    _q.setFromEuler(_e.set(x, y, z)); b.quaternion.multiply(_q);
  }
  function applyHead(A, pitch, yaw) {
    rotB(A, 'spine_4', pitch * 0.18, yaw * 0.10, 0);
    rotB(A, 'spine_5', pitch * 0.30, yaw * 0.25, 0);
    rotB(A, 'head', pitch * 0.52, yaw * 0.65, 0);
  }
  return { THREE, foxBlue, foxA, foxB, foxC, lion, leopard, crowM, rock: ROCK, vat: VAT, wall: WALL, village, meat, meat2, furTuft, dogShadows, blobs, setClip, dampB, rotB, applyHead };
}
