// world.js — applies story.js worldAt() state to the Meshy cast.
// Clip choices per shot come straight from the story's own movement data
// (positions changing => Walk; walkPhase set => camel walking). Damping and
// pose rules are the probe-measured ones documented in cast.js.
import { shotAt, LAYOUT } from './story.js';

export function createWorldState(ctx) {
  const { lion, jackal, leopard, crowM, camel, blobs, bundle, bowl, pile, setClip, dampB, rotB, applyHead } = ctx;
  const WALKSEG = { S07: 0, S11: 0, S21: 2, S25: 2 };
  const place = (A, blob, Wd) => {
    A.root.visible = Wd.vis;
    A.root.position.set(Wd.pos[0], 0, Wd.pos[1]);
    A.root.rotation.y = Wd.yaw;
    if (blob) { blob.visible = Wd.vis; blob.position.set(Wd.pos[0], 0.012, Wd.pos[1]); blob.rotation.z = -Wd.yaw; }
  };
  return function worldState(Wd, f) {
    const S = shotAt(f), lf = f - S.a;
    // ----- lion: lying the whole film (root sink), Idle for breath/life -----
    const L = Wd.lion;
    place(lion, blobs.lion, L);
    const sink = 0.20 - 0.10 * L.sit - 0.03 * L.lift;
    lion.root.position.y = -sink;
    lion.inner.scale.set(1.20 * (1 - 0.05 * L.thin), 1.20, 1.20 * (1 - 0.02 * L.thin));
    setClip(lion, 'Idle', f / 30);
    dampB(lion, 'head', 0.55); dampB(lion, 'nose', 0.55); dampB(lion, 'mouth', 0.55);
    dampB(lion, 'spine_5', 0.45); dampB(lion, 'spine_4', 0.35); dampB(lion, 'ear_', 0.4);
    applyHead(lion, L.headPitch - L.lift * 0.22 - L.sit * 0.18, L.headYaw);
    rotB(lion, 'ear_1_l', -L.earFlick * 0.3, 0, 0);
    // ----- jackal (fox) -----
    const J = Wd.jackal;
    place(jackal, blobs.jackal, J);
    if (S.id === 'S25' && lf <= 44) { setClip(jackal, 'Walk', lf / 30 * 1.1); dampB(jackal, 'tail_', 0.8); dampB(jackal, 'stomach', 0.6); }
    else setClip(jackal, 'Idle', f / 30);
    applyHead(jackal, J.headPitch, J.headYaw);
    // ----- leopard -----
    const P = Wd.leopard;
    place(leopard, blobs.leopard, P);
    const pWalk = (S.id === 'S18' && lf >= 4 && lf <= 28) || (S.id === 'S25' && lf >= 4 && lf <= 48);
    if (pWalk) { setClip(leopard, 'Walk', Math.max(0, lf - 4) / 30 * 1.1); dampB(leopard, 'tail_', 0.85); dampB(leopard, 'stomach', 0.6); }
    else setClip(leopard, 'Idle', f / 30);
    applyHead(leopard, P.headPitch, P.headYaw);
    rotB(leopard, 'tail_2', 0, Math.sin(P.tailPhase) * 0.05, 0);
    rotB(leopard, 'tail_3', 0, Math.sin(P.tailPhase - 0.7) * 0.06, 0);
    rotB(leopard, 'tail_4', 0, Math.sin(P.tailPhase - 1.4) * 0.06, 0);
    // ----- crow: static mesh on the log; life = micro whole-body tilts -----
    const C2 = Wd.crow;
    crowM.root.visible = C2.vis;
    crowM.root.position.set(LAYOUT.crow.x, 0.378, LAYOUT.crow.z);
    crowM.root.rotation.y = LAYOUT.crow.yaw;
    crowM.tilt.rotation.set(C2.headPitch * 0.30 + C2.bow * 0.55, C2.headYaw * 0.40, 0);
    // ----- camel -----
    const M3 = Wd.camel;
    place(camel, blobs.camel, M3);
    const walking = M3.walkPhase !== null && M3.walkPhase !== undefined;
    if (walking) {
      const st = WALKSEG[S.id] ?? 0;
      setClip(camel, 'Walk', Math.max(0, lf - st) / 30 * 1.05);
      camel.root.position.y = 0.03 + Math.abs(Math.sin(M3.walkPhase)) * 0.008;
      camel.root.rotation.z = Math.sin(M3.walkPhase) * 0.006;
      camel.root.rotation.x = Math.sin(M3.walkPhase * 2) * 0.003;
    } else {
      setClip(camel, 'Idle', f / 30);
      camel.root.position.y = 0; camel.root.rotation.z = 0; camel.root.rotation.x = 0;
    }
    rotB(camel, 'spine_5', M3.neckPitch * 0.30, 0, 0);
    rotB(camel, 'spine_6', M3.neckPitch * 0.30, 0, 0);
    rotB(camel, 'head', M3.neckPitch * 0.25 + M3.headPitch, M3.headYaw, 0);
    rotB(camel, 'ear_1_l', 0, 0, M3.earDroop * 0.5);
    rotB(camel, 'ear_1_r', 0, 0, -M3.earDroop * 0.5);
    rotB(camel, 'tail_2', Math.sin(f * 0.05) * 0.07, 0, 0);
    rotB(camel, 'tail_3', Math.sin(f * 0.05 - 0.6) * 0.08, 0, 0);
    rotB(camel, 'tail_4', Math.sin(f * 0.05 - 1.2) * 0.08, 0, 0);
    // ----- props -----
    bowl.visible = Wd.props.bowl; pile.visible = Wd.props.pile;
    bundle.visible = Wd.props.bundle && M3.vis;
    if (bundle.visible) {
      const s = Math.sin(M3.yaw), c = Math.cos(M3.yaw);
      bundle.position.set(M3.pos[0] - 0.02 * s, camel.root.position.y + 1.34, M3.pos[1] - 0.02 * c);
      bundle.rotation.y = M3.yaw;
    }
  };
}
