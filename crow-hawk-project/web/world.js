import * as THREE from './lib/three.module.js';
import { feltTexture, hawkWingTexture, barkTexture, meadowTexture, skyTexture, hawkShadowTexture } from './textures.js';

function makeMat(opts) {
  return new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0.02, ...opts });
}

// ---------- Stylized Pixar-style Expressive Eye ----------
function buildEye(radius, irisHex, lidMat, browMat, side = 1) {
  const g = new THREE.Group();
  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 20, 16),
    new THREE.MeshStandardMaterial({ color: '#fbfbf7', roughness: 0.18, metalness: 0.02 })
  );
  g.add(sclera);

  const iris = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.64, 16, 12),
    new THREE.MeshStandardMaterial({ color: irisHex, roughness: 0.22, metalness: 0.05 })
  );
  iris.position.z = radius * 0.56;
  g.add(iris);

  const pupil = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.38, 14, 10),
    new THREE.MeshStandardMaterial({ color: '#111114', roughness: 0.08, metalness: 0.1 })
  );
  pupil.position.z = radius * 0.86;
  g.add(pupil);

  // Specular catchlight dot (gives immediate life!)
  const catchlight = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.16, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#ffffff' })
  );
  catchlight.position.set(radius * 0.22 * side, radius * 0.24, radius * 1.06);
  g.add(catchlight);

  // Animated upper eyelid shell
  const upperLid = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.08, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    lidMat
  );
  upperLid.rotation.x = -0.95; // open by default
  g.add(upperLid);

  // Lower eyelid shell
  const lowerLid = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.06, 18, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45),
    lidMat
  );
  lowerLid.rotation.x = 0.65;
  g.add(lowerLid);

  // Expressive eyebrow ridge
  const brow = new THREE.Mesh(
    new THREE.CapsuleGeometry(radius * 0.22, radius * 0.95, 6, 10),
    browMat
  );
  brow.rotation.z = Math.PI / 2;
  brow.position.set(0, radius * 1.18, radius * 0.52);
  g.add(brow);

  return { group: g, upperLid, lowerLid, brow, iris, pupil };
}

// ---------- Stylized Walnut Prop ----------
export function buildWalnut(scale = 1) {
  const g = new THREE.Group();
  const mat = makeMat({ color: '#8f5d38', roughness: 0.78 });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 16, 14), mat);
  shell.scale.set(1.0, 0.92, 1.25);
  shell.castShadow = true;
  shell.receiveShadow = true;
  g.add(shell);
  const seam = new THREE.Mesh(
    new THREE.TorusGeometry(0.105 * scale, 0.012 * scale, 8, 18),
    makeMat({ color: '#5c381f', roughness: 0.9 })
  );
  seam.rotation.y = Math.PI / 2;
  seam.scale.set(1.22, 0.9, 1);
  g.add(seam);
  return g;
}

// ---------- Layered Stylized Wing ----------
function buildBirdWing(mat, tipMat, length = 0.72, width = 0.34, side = 1) {
  const pivot = new THREE.Group();
  const base = new THREE.Mesh(new THREE.SphereGeometry(width * 0.48, 14, 12), mat);
  base.scale.set(0.45, 0.85, 1.45);
  base.position.set(side * width * 0.14, -0.05, -0.1);
  base.castShadow = true;
  pivot.add(base);

  // 5 layered sculpted primary feathers
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const fLen = length * (0.65 + t * 0.42);
    const feather = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055 * (1 - t * 0.18), fLen, 6, 10),
      i >= 3 ? tipMat : mat
    );
    feather.scale.set(0.32, 1, 1.0);
    feather.rotation.x = Math.PI * 0.46 + t * 0.12;
    feather.rotation.z = side * (0.08 + t * 0.12);
    feather.position.set(side * (0.06 + t * 0.04), -0.08 - t * 0.08, -0.14 - t * 0.14);
    feather.castShadow = true;
    pivot.add(feather);
  }
  return pivot;
}

// ---------- Stylized Crow Rig with 3 Progressive Fat Stages ----------
export function buildCrow() {
  const root = new THREE.Group();
  const bodyTex = feltTexture('#222631', '#353d4f', 11);
  const wingTex = feltTexture('#171b24', '#2c3549', 12);
  const bodyMat = makeMat({ map: bodyTex, color: '#ffffff', roughness: 0.88 });
  const wingMat = makeMat({ map: wingTex, color: '#ffffff', roughness: 0.78 });
  const beakMat = makeMat({ color: '#3b414d', roughness: 0.42, metalness: 0.08 });
  const legMat = makeMat({ color: '#2b2e36', roughness: 0.65 });

  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.62;
  root.add(bodyRoot);

  // Smooth LatheGeometry contoured bird torso
  const pts = [
    new THREE.Vector2(0.00, -0.44),
    new THREE.Vector2(0.18, -0.40),
    new THREE.Vector2(0.30, -0.22),
    new THREE.Vector2(0.33,  0.02),
    new THREE.Vector2(0.28,  0.24),
    new THREE.Vector2(0.19,  0.38),
    new THREE.Vector2(0.00,  0.42),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), bodyMat);
  torso.scale.set(1.0, 1.05, 1.18);
  torso.rotation.x = 0.22;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyRoot.add(torso);

  // Progressive fatness meshes (smoothly expand in Stage 2 & Stage 3!)
  const chestPuff = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 18), bodyMat);
  chestPuff.position.set(0, 0.06, 0.16);
  chestPuff.castShadow = true;
  chestPuff.receiveShadow = true;
  bodyRoot.add(chestPuff);

  const fatBelly = new THREE.Mesh(new THREE.SphereGeometry(0.46, 26, 20), bodyMat);
  fatBelly.position.set(0, -0.10, 0.12);
  fatBelly.castShadow = true;
  fatBelly.receiveShadow = true;
  bodyRoot.add(fatBelly);

  const neckChub = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), bodyMat);
  neckChub.position.set(0, 0.34, 0.10);
  bodyRoot.add(neckChub);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.44, 0.12);
  bodyRoot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), bodyMat);
  head.scale.set(0.96, 0.98, 1.08);
  head.castShadow = true;
  headPivot.add(head);

  // Iconic 3-feather head tuft
  for (let i = 0; i < 3; i++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.15 - i * 0.02, 8), wingMat);
    tuft.position.set((i - 1) * 0.035, 0.22 - i * 0.02, -0.09 - i * 0.03);
    tuft.rotation.x = -0.65 - i * 0.18;
    tuft.rotation.z = (1 - i) * 0.12;
    headPivot.add(tuft);
  }

  // Expressive oversized Pixar amber-yellow eyes
  const eyeL = buildEye(0.088, '#f0b429', bodyMat, wingMat, -1);
  eyeL.group.position.set(-0.115, 0.045, 0.175);
  eyeL.group.rotation.y = -0.32;
  headPivot.add(eyeL.group);

  const eyeR = buildEye(0.088, '#f0b429', bodyMat, wingMat, 1);
  eyeR.group.position.set(0.115, 0.045, 0.175);
  eyeR.group.rotation.y = 0.32;
  headPivot.add(eyeR.group);

  // Articulated upper & lower beak
  const upperBeakPivot = new THREE.Group();
  upperBeakPivot.position.set(0, 0.00, 0.20);
  headPivot.add(upperBeakPivot);
  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.34, 14), beakMat);
  upperBeak.rotation.x = Math.PI / 2 + 0.08;
  upperBeak.scale.set(0.88, 1.0, 0.68);
  upperBeak.position.set(0, 0.01, 0.15);
  upperBeak.castShadow = true;
  upperBeakPivot.add(upperBeak);

  const lowerBeakPivot = new THREE.Group();
  lowerBeakPivot.position.set(0, -0.035, 0.19);
  headPivot.add(lowerBeakPivot);
  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.28, 12), beakMat);
  lowerBeak.rotation.x = Math.PI / 2 - 0.05;
  lowerBeak.scale.set(0.82, 1.0, 0.56);
  lowerBeak.position.set(0, -0.01, 0.12);
  lowerBeakPivot.add(lowerBeak);

  // Dark mouth interior so open screaming beak reads cleanly
  const mouthIn = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 8),
    makeMat({ color: '#7a2530', roughness: 0.5 })
  );
  mouthIn.position.set(0, -0.025, 0.21);
  headPivot.add(mouthIn);

  // Walnut held in beak (toggled per shot!)
  const beakWalnut = buildWalnut(0.72);
  beakWalnut.position.set(0, -0.02, 0.34);
  beakWalnut.visible = false;
  headPivot.add(beakWalnut);

  // Wings
  const wingL = buildBirdWing(bodyMat, wingMat, 0.68, 0.34, -1);
  wingL.position.set(-0.28, 0.12, 0.02);
  bodyRoot.add(wingL);

  const wingR = buildBirdWing(bodyMat, wingMat, 0.68, 0.34, 1);
  wingR.position.set(0.28, 0.12, 0.02);
  bodyRoot.add(wingR);

  // Fanned tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.26, -0.28);
  bodyRoot.add(tailPivot);
  for (let i = -2; i <= 2; i++) {
    const tf = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.42, 6, 8), wingMat);
    tf.scale.set(0.9, 1, 0.24);
    tf.rotation.x = -Math.PI * 0.36;
    tf.rotation.y = i * 0.16;
    tf.position.set(i * 0.045, -0.08, -0.18);
    tf.castShadow = true;
    tailPivot.add(tf);
  }

  // Legs & clawed feet
  const legL = new THREE.Group(); legL.position.set(-0.12, 0.30, 0.02); root.add(legL);
  const legR = new THREE.Group(); legR.position.set(0.12, 0.30, 0.02); root.add(legR);
  for (const lg of [legL, legR]) {
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.32, 8), legMat);
    shin.position.y = -0.14;
    lg.add(shin);
    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.11, 4, 6), legMat);
      toe.rotation.x = Math.PI / 2;
      toe.rotation.z = t * 0.36;
      toe.position.set(t * 0.03, -0.29, 0.06);
      lg.add(toe);
    }
  }

  // State controller: fatness 0..1, mouth 0..1, mood ('idle'|'smug'|'scream'|'laugh'|'panic'), blink 0..1
  function applyState(s = {}) {
    const fat = Math.max(0, Math.min(1, s.fat ?? 0));
    // Smooth progressive fattening from Lean -> Chubby -> Bowling-ball Round!
    const girth = 1 + fat * 1.15;
    torso.scale.set(girth, 1.05 - fat * 0.08, 1.18 + fat * 0.92);
    chestPuff.scale.set(0.55 + fat * 0.95, 0.55 + fat * 0.85, 0.55 + fat * 0.95);
    chestPuff.visible = fat > 0.08;
    fatBelly.scale.set(0.35 + fat * 1.28, 0.35 + fat * 1.15, 0.35 + fat * 1.28);
    fatBelly.position.y = -0.06 - fat * 0.15;
    fatBelly.visible = fat > 0.15;
    neckChub.scale.set(0.65 + fat * 0.85, 0.65 + fat * 0.55, 0.65 + fat * 0.85);
    neckChub.visible = fat > 0.25;

    // Wings push outward to hug the huge round belly and look stubbier at Stage 3!
    wingL.position.x = -0.28 - fat * 0.38;
    wingR.position.x =  0.28 + fat * 0.38;
    const wScale = 1 - fat * 0.18;
    wingL.scale.setScalar(wScale);
    wingR.scale.setScalar(wScale);
    // Body sinks closer to feet so belly hangs right over feet at Stage 3
    bodyRoot.position.y = 0.62 - fat * 0.14 + (s.bob ?? 0);
    headPivot.position.y = 0.44 + fat * 0.06;

    // Head rotation
    headPivot.rotation.set(s.headPitch ?? 0, s.headYaw ?? 0, s.headRoll ?? 0);

    // Beak opening
    const mouth = Math.max(0, Math.min(1, s.mouth ?? 0));
    upperBeakPivot.rotation.x = -mouth * 0.28;
    lowerBeakPivot.rotation.x = mouth * 0.62;
    beakWalnut.visible = Boolean(s.walnut);

    // Wing flap
    const flap = s.flap ?? 0;
    wingL.rotation.z = -0.10 - flap * 1.15;
    wingR.rotation.z =  0.10 + flap * 1.15;
    wingL.rotation.x = (s.wingFwd ?? 0);
    wingR.rotation.x = (s.wingFwd ?? 0);

    // Facial expressions: eyelids & brows
    const blink = s.blink ?? 0;
    const mood = s.mood || 'idle';
    let lidBase = -0.95; // wide open
    let browTilt = 0.05;
    let browY = 0.105;
    if (mood === 'smug' || mood === 'laugh') {
      lidBase = -0.45; // half-lidded smug eyes!
      browTilt = 0.18;
      browY = 0.095;
    } else if (mood === 'scream') {
      lidBase = -1.05;
      browTilt = 0.32;
      browY = 0.115;
    } else if (mood === 'panic') {
      lidBase = -1.18; // huge terrified eyes!
      browTilt = -0.35;
      browY = 0.132;
    }
    const lidRot = lidBase + blink * (0.05 - lidBase);
    eyeL.upperLid.rotation.x = lidRot;
    eyeR.upperLid.rotation.x = lidRot;
    eyeL.brow.rotation.z = Math.PI / 2 - browTilt;
    eyeR.brow.rotation.z = Math.PI / 2 + browTilt;
    eyeL.brow.position.y = browY;
    eyeR.brow.position.y = browY;

    // Leg walk / waddle cycle
    const waddle = s.waddle ?? 0;
    legL.rotation.x = Math.sin(waddle) * 0.45;
    legR.rotation.x = -Math.sin(waddle) * 0.45;
    bodyRoot.rotation.z = Math.sin(waddle) * (0.05 + fat * 0.10);
  }

  applyState({});
  return { root, applyState, bodyRoot, headPivot };
}

// ---------- Stylized Tiny Brown Sparrow Rig (~1/3 Crow Height) ----------
export function buildSparrow(seed = 21) {
  const root = new THREE.Group();
  const brownTex = feltTexture('#8c5b34', '#693f20', seed);
  const creamTex = feltTexture('#efe2c8', '#d9c6a3', seed + 1);
  const brownMat = makeMat({ map: brownTex, roughness: 0.90 });
  const creamMat = makeMat({ map: creamTex, roughness: 0.90 });
  const wingMat = makeMat({ color: '#6b4223', roughness: 0.85 });
  const beakMat = makeMat({ color: '#d49a45', roughness: 0.45 });
  const legMat = makeMat({ color: '#8f6840', roughness: 0.75 });

  const body = new THREE.Group();
  body.position.y = 0.24;
  root.add(body);

  // Plump cute compact sparrow body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), brownMat);
  torso.scale.set(0.95, 0.96, 1.15);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), creamMat);
  belly.position.set(0, -0.025, 0.055);
  belly.scale.set(0.92, 0.92, 0.95);
  body.add(belly);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.16, 0.07);
  body.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), brownMat);
  head.castShadow = true;
  headPivot.add(head);

  const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), creamMat);
  cheek.position.set(0, -0.035, 0.05);
  headPivot.add(cheek);

  // Huge adorable expressive eyes
  const eyeL = buildEye(0.048, '#2b1b12', brownMat, wingMat, -1);
  eyeL.group.position.set(-0.068, 0.02, 0.112);
  eyeL.group.rotation.y = -0.35;
  headPivot.add(eyeL.group);

  const eyeR = buildEye(0.048, '#2b1b12', brownMat, wingMat, 1);
  eyeR.group.position.set(0.068, 0.02, 0.112);
  eyeR.group.rotation.y = 0.35;
  headPivot.add(eyeR.group);

  // Cute tiny golden-brown beak
  const uBeak = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.10, 10), beakMat);
  uBeak.rotation.x = Math.PI / 2;
  uBeak.position.set(0, -0.005, 0.165);
  headPivot.add(uBeak);

  const lBeak = new THREE.Mesh(new THREE.ConeGeometry(0.030, 0.08, 10), beakMat);
  lBeak.rotation.x = Math.PI / 2;
  lBeak.position.set(0, -0.028, 0.155);
  headPivot.add(lBeak);

  // Little wings
  const wingL = buildBirdWing(wingMat, brownMat, 0.24, 0.14, -1);
  wingL.position.set(-0.15, 0.03, 0.0);
  body.add(wingL);

  const wingR = buildBirdWing(wingMat, brownMat, 0.24, 0.14, 1);
  wingR.position.set(0.15, 0.03, 0.0);
  body.add(wingR);

  // Cute tail
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.18, 5, 8), wingMat);
  tail.scale.set(1.2, 1, 0.3);
  tail.rotation.x = -Math.PI * 0.36;
  tail.position.set(0, -0.02, -0.22);
  body.add(tail);

  // Tiny legs
  for (const sx of [-0.05, 0.05]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.010, 0.15, 6), legMat);
    leg.position.set(sx, 0.08, 0.0);
    root.add(leg);
  }

  function applyState(s = {}) {
    body.position.y = 0.24 + (s.hop ?? 0);
    headPivot.rotation.set(s.headPitch ?? 0, s.headYaw ?? 0, s.headRoll ?? 0);
    const flap = s.flap ?? 0;
    wingL.rotation.z = -0.10 - flap * 1.25;
    wingR.rotation.z =  0.10 + flap * 1.25;

    const mouth = s.mouth ?? 0;
    lBeak.rotation.x = Math.PI / 2 + mouth * 0.5;

    const mood = s.mood || 'idle';
    const blink = s.blink ?? 0;
    let lid = -0.98, tilt = 0.0;
    if (mood === 'panic') { lid = -1.2; tilt = -0.35; }
    else if (mood === 'knowing') { lid = -0.38; tilt = 0.24; } // narrowed clever eyes!
    else if (mood === 'alert') { lid = -1.08; tilt = 0.12; }
    eyeL.upperLid.rotation.x = lid + blink * (0.05 - lid);
    eyeR.upperLid.rotation.x = lid + blink * (0.05 - lid);
    eyeL.brow.rotation.z = Math.PI / 2 - tilt;
    eyeR.brow.rotation.z = Math.PI / 2 + tilt;
  }

  applyState({});
  return { root, applyState };
}

// ---------- Massive Imposing Hawk Rig (~2.5x Crow Wingspan, Sculpted Rounded Wings) ----------
export function buildHawk() {
  const root = new THREE.Group();
  const hTex = hawkWingTexture(77);
  const bodyMat = makeMat({ map: hTex, roughness: 0.84 });
  const darkMat = makeMat({ color: '#4d2e17', roughness: 0.82 });
  const creamMat = makeMat({ color: '#efe0c6', roughness: 0.88 });
  const beakMat = makeMat({ color: '#2b2d32', roughness: 0.35, metalness: 0.15 });
  const talonMat = makeMat({ color: '#eab326', roughness: 0.45 });

  const body = new THREE.Group();
  root.add(body);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.55, 22, 16), bodyMat);
  torso.scale.set(0.95, 0.88, 1.55);
  torso.castShadow = true;
  body.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 14), creamMat);
  chest.position.set(0, -0.06, 0.34);
  chest.scale.set(0.9, 0.85, 1.05);
  body.add(chest);

  const head = new THREE.Group();
  head.position.set(0, 0.24, 0.72);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), bodyMat);
  skull.scale.set(0.95, 0.92, 1.15);
  head.add(skull);

  const eyeL = buildEye(0.085, '#f5c018', darkMat, darkMat, -1);
  eyeL.group.position.set(-0.16, 0.04, 0.20);
  eyeL.group.rotation.y = -0.38;
  eyeL.brow.rotation.z = Math.PI / 2 - 0.32;
  head.add(eyeL.group);

  const eyeR = buildEye(0.085, '#f5c018', darkMat, darkMat, 1);
  eyeR.group.position.set(0.16, 0.04, 0.20);
  eyeR.group.rotation.y = 0.38;
  eyeR.brow.rotation.z = Math.PI / 2 + 0.32;
  head.add(eyeR.group);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.34, 12), beakMat);
  beak.rotation.x = Math.PI / 2 + 0.32;
  beak.position.set(0, -0.04, 0.38);
  head.add(beak);

  function makeHawkWing(side) {
    const wp = new THREE.Group();
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.64, 16, 12), bodyMat);
    inner.scale.set(1.05, 0.16, 0.58);
    inner.position.set(side * 0.56, 0, -0.04);
    inner.castShadow = true;
    wp.add(inner);

    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 10), darkMat);
    outer.scale.set(1.02, 0.14, 0.46);
    outer.position.set(side * 1.38, 0.02, -0.10);
    outer.rotation.y = -side * 0.14;
    outer.castShadow = true;
    wp.add(outer);

    for (let i = 0; i < 6; i++) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.48, 5, 8), darkMat);
      f.rotation.z = Math.PI / 2;
      f.rotation.y = side * (-0.28 + i * 0.12);
      f.position.set(side * (1.88 + (i < 3 ? 0.14 : 0)), 0.02, 0.12 - i * 0.10);
      wp.add(f);
    }
    return wp;
  }

  const wingL = makeHawkWing(-1);
  wingL.position.set(-0.42, 0.12, 0.10);
  body.add(wingL);

  const wingR = makeHawkWing(1);
  wingR.position.set(0.42, 0.12, 0.10);
  body.add(wingR);

  for (let i = -2; i <= 2; i++) {
    const tf = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.72, 6, 8), bodyMat);
    tf.scale.set(1.0, 0.25, 1.0);
    tf.rotation.x = Math.PI / 2;
    tf.position.set(i * 0.13, 0, -0.95);
    tf.rotation.z = i * 0.14;
    body.add(tf);
  }

  const talons = new THREE.Group();
  talons.position.set(0, -0.38, 0.18);
  body.add(talons);
  for (const sx of [-0.22, 0.22]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.36, 8), talonMat);
    leg.position.set(sx, -0.10, 0);
    talons.add(leg);
    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.18, 8), beakMat);
      claw.position.set(sx + c * 0.06, -0.30, 0.08);
      claw.rotation.x = 0.55;
      talons.add(claw);
    }
  }

  function applyState(s = {}) {
    const flap = s.flap ?? 0;
    wingL.rotation.z = -flap * 0.55;
    wingR.rotation.z =  flap * 0.55;
    talons.rotation.x = s.talonReach ?? 0;
  }

  return { root, applyState };
}


// ---------- Sunlit Valley Meadow World ----------
export function buildWorld(scene) {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(180, 28, 20),
    new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false })
  );
  scene.add(sky);

  const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, emissive: '#e8f4ff', emissiveIntensity: 0.25 });
  const clouds = [];
  const cloudCoords = [
    [-16, 18, -38, 1.5], [10, 21, -45, 1.8], [-2, 16, -52, 1.3],
    [22, 17, -36, 1.4], [-26, 20, -48, 1.6]
  ];
  for (const [cx, cy, cz, sc] of cloudCoords) {
    const cg = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.2 - Math.abs(i - 2) * 0.35, 14, 12), cloudMat);
      puff.position.set((i - 2) * 1.6, Math.sin(i * 1.4) * 0.55, (i % 2) * 0.4);
      puff.scale.set(1.2, 0.72, 0.85);
      cg.add(puff);
    }
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(sc);
    scene.add(cg);
    clouds.push(cg);
  }

  const mTex = meadowTexture(42);
  const groundMat = makeMat({ map: mTex, roughness: 0.94 });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(75, 48), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const hillMat1 = makeMat({ color: '#7db14a', roughness: 0.96 });
  const hillMat2 = makeMat({ color: '#8ab867', roughness: 0.96 });
  const hillSpecs = [
    [-18, -2.5, -28, 16, 5.5, 10, hillMat1],
    [16, -2.2, -32, 18, 6.2, 11, hillMat1],
    [0, -3.5, -48, 28, 9.5, 14, hillMat2],
    [-34, -3.0, -42, 22, 8.0, 12, hillMat2],
    [35, -3.0, -44, 24, 8.5, 12, hillMat2],
  ];
  for (const [x, y, z, sx, sy, sz, mat] of hillSpecs) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), mat);
    h.scale.set(sx, sy, sz);
    h.position.set(x, y, z);
    h.receiveShadow = true;
    scene.add(h);
  }

  const barkMat = makeMat({ map: barkTexture(19), roughness: 0.92 });
  const oakGroup = new THREE.Group();
  oakGroup.position.set(-3.8, 0, -0.2);
  scene.add(oakGroup);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 5.6, 14), barkMat);
  trunk.position.y = 2.6;
  trunk.rotation.z = -0.06;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  oakGroup.add(trunk);

  const branchPts = [
    new THREE.Vector3(0.1, 2.35, 0),
    new THREE.Vector3(1.0, 2.48, 0.08),
    new THREE.Vector3(1.85, 2.42, 0.14),
    new THREE.Vector3(2.45, 2.52, 0.12),
  ];
  const mainBranch = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(branchPts), 16, 0.14, 10, false),
    barkMat
  );
  mainBranch.castShadow = true;
  mainBranch.receiveShadow = true;
  oakGroup.add(mainBranch);

  const lowBranchPts = [
    new THREE.Vector3(0.2, 1.05, 0.15),
    new THREE.Vector3(1.1, 1.18, 0.25),
    new THREE.Vector3(1.75, 1.14, 0.28),
  ];
  const lowBranch = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowBranchPts), 12, 0.10, 8, false),
    barkMat
  );
  lowBranch.castShadow = true;
  oakGroup.add(lowBranch);

  const oakLeafMat = makeMat({ color: '#4f8f34', roughness: 0.90 });
  const canopyOffsets = [
    [-0.4, 5.4, 0.0, 1.7], [0.9, 5.1, 0.3, 1.4], [-1.3, 4.7, -0.3, 1.3],
    [0.2, 6.2, -0.2, 1.35], [1.6, 4.4, -0.3, 1.05], [-0.8, 4.2, 0.7, 1.1]
  ];
  for (const [ox, oy, oz, r] of canopyOffsets) {
    const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), oakLeafMat);
    lf.position.set(ox, oy, oz);
    lf.castShadow = true;
    lf.receiveShadow = true;
    oakGroup.add(lf);
  }

  const hedgeMat = makeMat({ color: '#3b7b2c', roughness: 0.92 });
  const hedgeGroup = new THREE.Group();
  hedgeGroup.position.set(3.5, 0, -0.1);
  scene.add(hedgeGroup);
  const hedgeSpecs = [
    [0.0, 1.1, 0.0, 1.45], [-0.6, 0.75, 0.45, 1.05], [0.5, 1.65, -0.4, 1.35],
    [-0.2, 1.9, 0.1, 1.15], [0.8, 0.9, 0.3, 1.15], [-0.5, 1.45, -0.5, 1.1],
    [0.1, 0.7, -0.9, 1.1]
  ];
  for (const [hx, hy, hz, r] of hedgeSpecs) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), hedgeMat);
    puff.position.set(hx, hy, hz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    hedgeGroup.add(puff);
  }
  const redBerry = new THREE.MeshStandardMaterial({ color: '#d92638', roughness: 0.25 });
  const blueBerry = new THREE.MeshStandardMaterial({ color: '#2b4796', roughness: 0.28 });
  for (let i = 0; i < 36; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), i % 3 === 0 ? blueBerry : redBerry);
    b.position.set(-1.1 + (i % 5) * 0.28, 0.4 + ((i * 37) % 20) * 0.10, 0.65 + Math.sin(i * 2.1) * 0.45);
    hedgeGroup.add(b);
  }

  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.8, 8), barkMat);
  twig.rotation.z = Math.PI / 2 - 0.08;
  twig.position.set(-1.45, 0.80, 0.52);
  twig.castShadow = true;
  hedgeGroup.add(twig);

  const flowerColors = ['#fff275', '#ffffff', '#ff94b8', '#90c8ff'];
  for (let i = 0; i < 65; i++) {
    const ang = i * 2.39996;
    const rad = 1.2 + (i % 13) * 0.65;
    const fx = Math.cos(ang) * rad;
    const fz = Math.sin(ang) * rad * 0.75 - 1.2;
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 6, 6),
      makeMat({ color: flowerColors[i % flowerColors.length], roughness: 0.7 })
    );
    fl.position.set(fx, 0.04, fz);
    scene.add(fl);
  }

  const meadowWalnuts = [];
  const wCoords = [[0.2, 0.07, 0.35], [0.65, 0.07, 0.10], [-0.3, 0.07, 0.55], [0.95, 0.07, 0.50], [0.0, 0.07, -0.25]];
  for (const [wx, wy, wz] of wCoords) {
    const w = buildWalnut(0.68);
    w.position.set(wx, wy, wz);
    w.rotation.y = wx * 3;
    scene.add(w);
    meadowWalnuts.push(w);
  }

  const autumnLeaves = new THREE.Group();
  const leafColors = ['#e68a1e', '#d95b16', '#f2b824'];
  for (let i = 0; i < 42; i++) {
    const lf = new THREE.Mesh(
      new THREE.CircleGeometry(0.11 + (i % 3) * 0.03, 6),
      makeMat({ color: leafColors[i % 3], side: THREE.DoubleSide, roughness: 0.85 })
    );
    lf.rotation.x = -Math.PI / 2 + ((i % 5) - 2) * 0.05;
    lf.rotation.z = i * 1.1;
    lf.position.set(-2.5 + (i % 11) * 0.52, 0.02 + (i % 3) * 0.005, -1.6 + Math.floor(i / 11) * 0.95);
    autumnLeaves.add(lf);
  }
  autumnLeaves.visible = false;
  scene.add(autumnLeaves);

  const hawkShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 4.4),
    new THREE.MeshBasicMaterial({ map: hawkShadowTexture(), transparent: true, depthWrite: false, opacity: 0.92 })
  );
  hawkShadow.rotation.x = -Math.PI / 2;
  hawkShadow.position.set(0, 0.03, 0.4);
  hawkShadow.visible = false;
  scene.add(hawkShadow);

  const cloudShadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.4, 24),
    new THREE.MeshBasicMaterial({ color: '#1b3512', transparent: true, opacity: 0.36, depthWrite: false })
  );
  cloudShadow.rotation.x = -Math.PI / 2;
  cloudShadow.position.set(0.6, 0.025, 0.3);
  cloudShadow.visible = false;
  scene.add(cloudShadow);

  function setSeason(autumnAmount) {
    const cSpring = new THREE.Color('#4f8f34');
    const cAutumn = new THREE.Color('#d97d1e');
    oakLeafMat.color.copy(cSpring).lerp(cAutumn, autumnAmount);
    autumnLeaves.visible = autumnAmount > 0.35;
  }

  return { clouds, oakLeafMat, meadowWalnuts, autumnLeaves, hawkShadow, cloudShadow, setSeason };
}
