// world.js — the acting for "The Blue Fox Became King."
// Every shot stages its animals DOING the line's act (script.md beat map):
// clips by name (Run/Fall/Shake_Off/Play_Bow/Howl/Bite/Sneak...), root motion
// synced to the travel, bone overlays only where a clip needs help (head
// direction, the bow's depth, the tremble in S17). Animals not in a shot are
// hidden. The killing is never shown: S22-S24 approach in the dark, S25 cuts
// to the empty forest, S26 to the empty rock.
import { shotAt } from './story.js';
import { clamp, lerp, ramp, M } from './motion.js';

export function createWorldState(ctx) {
  const { foxBlue, foxA, foxB, foxC, lion, leopard, crowM, rock, vat, meat, meat2, furTuft, dogShadows, blobs, bowl, pile, setClip, dampB, rotB, applyHead } = ctx;
  if (bowl) bowl.visible = false;
  if (pile) pile.visible = false;

  const ALL = [[foxBlue, 'foxBlue'], [foxA, 'foxA'], [foxB, 'foxB'], [foxC, 'foxC'], [lion, 'lion'], [leopard, 'leopard'], [crowM, 'crow']];
  const play = (A, name, t) => { if (!A.mixer || !A.clips[name]) return; const d = A.durs[name] || 1; setClip(A, name, ((t % d) + d) % d); };
  const place = (A, key, x, z, yaw, y = 0) => {
    A.root.visible = true;
    A.root.position.set(x, y, z);
    A.root.rotation.y = yaw;
    const b = blobs[key];
    if (b) { b.visible = y === 0; b.position.set(x, 0.012, z); b.rotation.z = -yaw; }
  };
  const hide = (A, key) => { A.root.visible = false; if (blobs[key]) blobs[key].visible = false; };
  const yawTo = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);
  const move = (A, key, p0, p1, u, clip, cycPerM, t0 = 0) => {
    const x = lerp(p0[0], p1[0], u), z = lerp(p0[1], p1[1], u);
    const dist = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * u;
    place(A, key, x, z, yawTo(p0[0], p0[1], p1[0], p1[1]));
    play(A, clip, t0 + dist * cycPerM * (A.durs[clip] || 1));
    return [x, z];
  };
  const kingFox = (clip = 'Idle', t = 0, headPitch = -0.36, headYaw = 0.05) => {
    place(foxBlue, 'foxBlue', rock.x + 0.03, rock.z + 0.15, 0.55, rock.topY);
    if (blobs.foxBlue) blobs.foxBlue.visible = false;
    play(foxBlue, clip, t);
    dampB(foxBlue, 'head', 0.4); dampB(foxBlue, 'spine_5', 0.3); dampB(foxBlue, 'spine_4', 0.2);
    applyHead(foxBlue, headPitch, headYaw);
  };
  const crowOnLog = (tiltZ = 0, tiltX = 0) => {
    crowM.root.visible = true;
    crowM.root.position.set(2.62, 0.40, -2.88);
    crowM.root.rotation.y = -0.55;
    crowM.tilt.rotation.set(tiltX, 0, tiltZ);
    if (blobs.crow) blobs.crow.visible = false;
  };
  const meatAt = (m, x, y, z, yaw = 0) => { m.visible = true; m.position.set(x, y, z); m.rotation.y = yaw; };

  return function worldState(Wd, f) {
    const S = shotAt(f), lf = f - S.a, lt = lf / 30, dur = (S.b - S.a + 1) / 30, u = clamp(lf / Math.max(1, S.b - S.a));
    for (const [A, k] of ALL) hide(A, k);
    meat.visible = false; meat2.visible = false; furTuft.visible = false;
    for (const d of dogShadows) d.visible = false;
    crowM.tilt.rotation.set(0, 0, 0);
    lion.tilt.rotation.set(0, 0, 0); foxBlue.tilt.rotation.set(0, 0, 0); foxA.tilt.rotation.set(0, 0, 0);

    switch (S.id) {
      case 'S01': { // FRAME 1: the lion bows low before the blue fox
        kingFox('Idle', f / 30);
        // NOTE: the Play_Bow clip TEARS the lion's mesh on these rigs (verified
        // in a clip-zoo sweep) — the bow is built from Idle + forward tilt +
        // head/spine overlay instead (same treatment as the S09 belief bow).
        const bowU = 0.70 + 0.30 * M.smooth(ramp(lt, 0.0, 1.2));
        place(lion, 'lion', 0.80, -0.85, -1.35, -0.05 * bowU);
        play(lion, 'Idle', f / 30);
        lion.tilt.rotation.x = 0.17 * bowU;
        dampB(lion, 'head', 0.5); dampB(lion, 'nose', 0.5); dampB(lion, 'spine_5', 0.4); dampB(lion, 'spine_4', 0.3);
        applyHead(lion, 0.55 * bowU, 0);
        place(leopard, 'leopard', 1.70, -2.00, -1.10);
        play(leopard, 'Idle', f / 30);
        dampB(leopard, 'head', 0.5); dampB(leopard, 'spine_5', 0.35);
        applyHead(leopard, 0.62, 0);
        crowOnLog();
        break;
      }
      case 'S02': { // orange fox asleep by the village wall; one ear flicks
        place(foxA, 'foxA', -8.60, -10.85, 0.90);
        play(foxA, 'Sleep', lt);
        const flick = Math.exp(-Math.pow((lt - 1.55) * 6, 2));
        rotB(foxA, 'ear_1_l', -0.35 * flick, 0, 0);
        break;
      }
      case 'S03': { // the chase: full-speed run, looking back; dog shadows behind
        const p = move(foxA, 'foxA', [-13.0, -9.55], [-6.9, -9.55], u, 'Run', 1.9);
        dampB(foxA, 'head', 0.30); dampB(foxA, 'spine_5', 0.20);
        applyHead(foxA, 0.10, -0.85); // looking back at the dogs
        dogShadows.forEach((d, i) => {
          d.visible = true;
          d.position.set(p[0] - 1.25 - i * 0.95 - lt * 0.22, 0.02, -9.30 + (i ? -0.55 : 0.25));
          d.rotation.y = Math.PI / 2;
        });
        break;
      }
      case 'S04': { // jumps the wall, falls into the vat
        if (u < 0.18) { // behind the wall, running (mostly hidden)
          move(foxA, 'foxA', [-12.3, -12.35], [-10.55, -12.35], u / 0.18, 'Run', 1.9);
        } else if (u < 0.58) { // the leap: arc over the wall into the vat
          const v = (u - 0.18) / 0.40;
          const x = lerp(-10.55, vat.x, v), z = lerp(-12.35, vat.z, v);
          const y = Math.sin(v * Math.PI) * 1.95 + lerp(0, 0.18, v);
          place(foxA, 'foxA', x, z, 0.14, y);
          foxA.tilt.rotation.x = lerp(-0.25, 0.55, v); // nose up, then diving
          play(foxA, v < 0.45 ? 'Jump' : 'Fall', lt);
          if (blobs.foxA) blobs.foxA.visible = false;
        } else { // sunk in the dye: ears and tail tip above the surface
          place(foxA, 'foxA', vat.x, vat.z, 0.14, 0.235);
          play(foxA, 'Idle', lt * 0.5);
          if (blobs.foxA) blobs.foxA.visible = false;
        }
        break;
      }
      case 'S05': { // climbs out BLUE, shakes off, stares at his paw
        if (u < 0.36) {
          place(foxA, 'foxA', vat.x, vat.z, 0.14, 0.235);
          play(foxA, 'Idle', lt * 0.5);
          if (blobs.foxA) blobs.foxA.visible = false;
        } else if (u < 0.60) { // the climb over the rim (now the blue fox)
          const v = (u - 0.36) / 0.24;
          const x = lerp(vat.x, vat.x + 0.78, v), z = lerp(vat.z, vat.z + 0.38, v);
          const y = lerp(0.26, 0, M.smooth(v)) + Math.sin(v * Math.PI) * 0.10;
          place(foxBlue, 'foxBlue', x, z, 0.95, y);
          play(foxBlue, 'Walk', lt * 1.6);
          if (blobs.foxBlue) blobs.foxBlue.visible = false;
        } else if (u < 0.86) { // the shake-off: blue drops fly
          place(foxBlue, 'foxBlue', vat.x + 0.82, vat.z + 0.42, -0.45);
          play(foxBlue, 'Shake_Off', lt - 0.36 * dur);
        } else { // stares at his own blue paw
          place(foxBlue, 'foxBlue', vat.x + 0.82, vat.z + 0.42, -0.45);
          play(foxBlue, 'Idle', lt);
          dampB(foxBlue, 'head', 0.35); dampB(foxBlue, 'spine_5', 0.25);
          applyHead(foxBlue, 0.58, 0.15);
        }
        break;
      }
      case 'S06': { // walks back into the forest, head high
        if (u < 0.85) {
          move(foxBlue, 'foxBlue', [3.30, -3.10], [0.70, -0.70], u / 0.85, 'Trot', 2.4);
          dampB(foxBlue, 'head', 0.35); dampB(foxBlue, 'spine_5', 0.25);
          applyHead(foxBlue, -0.30, 0);
        } else {
          place(foxBlue, 'foxBlue', 0.70, -0.70, -0.83);
          play(foxBlue, 'Idle', lt);
          dampB(foxBlue, 'head', 0.35); applyHead(foxBlue, -0.32, 0);
        }
        place(lion, 'lion', 0.95, -1.05, -1.50); play(lion, 'Idle', f / 30);
        applyHead(lion, -0.05, -0.25);
        place(leopard, 'leopard', 2.05, -2.35, -1.18); play(leopard, 'Idle', f / 30);
        break;
      }
      case 'S07': { // the animals stare; the leopard steps back; the crow tilts her head
        place(foxBlue, 'foxBlue', -0.20, -0.50, 0.15);
        play(foxBlue, 'Idle_Alert', lt);
        place(lion, 'lion', 1.35, -1.65, -0.93);
        play(lion, 'Idle', f / 30);
        dampB(lion, 'head', 0.4); applyHead(lion, -0.02, 0);
        if (u < 0.5 || u > 0.68) {
          const back = u > 0.68 ? 1 : 0;
          place(leopard, 'leopard', lerp(2.20, 2.42, back), lerp(-2.45, -2.62, back), -0.89);
          play(leopard, 'Idle', f / 30);
        } else {
          move(leopard, 'leopard', [2.20, -2.45], [2.42, -2.62], (u - 0.5) / 0.18, 'Walk', 1.9);
        }
        applyHead(leopard, -0.02, 0);
        crowOnLog(u > 0.3 ? 0.30 : 0, 0);
        break;
      }
      case 'S08': { // "God made me king" — he climbs the rock and stands tall
        if (u < 0.42) {
          move(foxBlue, 'foxBlue', [-0.15, -0.45], [-0.55, -0.62], u / 0.42, 'Walk', 2.6);
        } else if (u < 0.68) {
          const v = (u - 0.42) / 0.26;
          const x = lerp(-0.55, rock.x + 0.03, v), z = lerp(-0.62, rock.z + 0.15, v);
          place(foxBlue, 'foxBlue', x, z, 0.55, Math.sin(v * Math.PI * 0.5) * rock.topY);
          play(foxBlue, 'Jump', lt);
          if (blobs.foxBlue) blobs.foxBlue.visible = false;
        } else {
          kingFox('Idle', lt, -0.42, 0);
        }
        place(lion, 'lion', 1.35, -1.65, -0.93); play(lion, 'Idle', f / 30);
        dampB(lion, 'head', 0.4); applyHead(lion, -0.38, 0); // looking up at him
        place(leopard, 'leopard', 2.30, -2.55, -0.89); play(leopard, 'Idle', f / 30);
        dampB(leopard, 'head', 0.4); applyHead(leopard, -0.38, 0);
        crowOnLog(0.15, 0);
        break;
      }
      case 'S09': { // the lion looks at the blue fur — and believes (head lowers)
        kingFox('Idle', f / 30);
        place(lion, 'lion', 0.95, -1.05, -1.50);
        play(lion, 'Idle', f / 30);
        const bow = M.smooth(ramp(lt, 0.5, dur * 0.75));
        dampB(lion, 'head', 0.5); dampB(lion, 'nose', 0.5); dampB(lion, 'spine_5', 0.4); dampB(lion, 'spine_4', 0.3);
        applyHead(lion, lerp(-0.12, 0.62, bow), 0);
        break;
      }
      case 'S10': { // the lion hunts: stalk, pounce (kill behind the grass), drag back
        kingFox('Idle', f / 30, -0.30, 0.10);
        if (u < 0.45) {
          move(lion, 'lion', [3.90, -5.40], [1.50, -3.60], u / 0.45, 'Sneak', 1.1);
          applyHead(lion, 0.25, 0);
        } else if (u < 0.60) {
          const v = (u - 0.45) / 0.15;
          const x = lerp(1.50, 0.55, v), z = lerp(-3.60, -3.20, v);
          place(lion, 'lion', x, z, yawTo(1.50, -3.60, 0.55, -3.20), Math.sin(v * Math.PI) * 0.30);
          play(lion, 'Jump', lt);
          if (blobs.lion) blobs.lion.visible = false;
          if (v > 0.8) meatAt(meat, 0.38, 0, -3.05, 0.7);
        } else {
          const p = move(lion, 'lion', [0.55, -3.20], [1.15, -2.25], (u - 0.60) / 0.40, 'Walk', 1.5);
          dampB(lion, 'head', 0.4); applyHead(lion, 0.52, 0); // head down, dragging
          meatAt(meat, p[0] - 0.55, 0, p[1] + 0.28, 2.6);
        }
        break;
      }
      case 'S11': { // the leopard carries fresh meat up to the rock
        kingFox('Idle', f / 30, -0.25, 0.05);
        if (u < 0.72) {
          const p = move(leopard, 'leopard', [3.50, -3.50], [0.10, -1.75], u / 0.72, 'Walk', 1.9);
          const s = Math.sin(leopard.root.rotation.y), c = Math.cos(leopard.root.rotation.y);
          meatAt(meat, p[0] + s * 0.42, 0.30, p[1] + c * 0.42, leopard.root.rotation.y);
        } else if (u < 0.82) { // drops it at the fox's rock, steps back
          meatAt(meat, -0.02, 0, -1.52, 0.7);
          move(leopard, 'leopard', [0.10, -1.75], [0.52, -2.05], (u - 0.72) / 0.10, 'Walk', 1.9);
          leopard.root.rotation.y = yawTo(0.10, -1.75, 0.52, -2.05);
        } else {
          meatAt(meat, -0.02, 0, -1.52, 0.7);
          place(leopard, 'leopard', 0.52, -2.05, -1.05);
          play(leopard, 'Idle', lt);
          dampB(leopard, 'head', 0.4); applyHead(leopard, -0.30, 0);
        }
        place(lion, 'lion', 1.55, -0.80, -1.50); play(lion, 'Idle', f / 30);
        break;
      }
      case 'S12': { // the fox eats first; the others wait, then eat after him
        meatAt(meat, rock.x + 0.30, rock.topY, rock.z + 0.32, 0.9);
        if (u < 0.55) {
          place(foxBlue, 'foxBlue', rock.x + 0.02, rock.z + 0.02, 0.95, rock.topY);
          if (blobs.foxBlue) blobs.foxBlue.visible = false;
          play(foxBlue, 'Bite', lt);
        } else if (u < 0.68) {
          const v = (u - 0.55) / 0.13;
          place(foxBlue, 'foxBlue', lerp(rock.x + 0.02, rock.x - 0.18, v), rock.z + lerp(0.02, -0.06, v), 0.55, rock.topY);
          if (blobs.foxBlue) blobs.foxBlue.visible = false;
          play(foxBlue, 'Walk', lt * 1.4);
        } else {
          kingFox('Idle', lt, -0.30, 0.05);
        }
        if (u < 0.62) {
          place(lion, 'lion', 0.95, -1.05, -1.50); play(lion, 'Sit', Math.min(lt * 1.1, (lion.durs['Sit'] || 1) * 0.55));
          place(leopard, 'leopard', 2.05, -2.35, -1.18); play(leopard, 'Sit', Math.min(lt * 1.1, (leopard.durs['Sit'] || 1) * 0.55));
        } else {
          meatAt(meat2, 0.60, 0, -0.50, 2.2);
          place(lion, 'lion', 0.80, -0.95, -2.60); play(lion, 'Bite', lt);
          place(leopard, 'leopard', 1.55, -1.15, -2.20); play(leopard, 'Bite', lt + 0.4);
        }
        break;
      }
      case 'S13': { // statue on the rock; below, they work
        place(foxBlue, 'foxBlue', rock.x + 0.03, rock.z + 0.15, 0.55, rock.topY);
        if (blobs.foxBlue) blobs.foxBlue.visible = false;
        play(foxBlue, 'Sit', Math.min(lt * 1.0, (foxBlue.durs['Sit'] || 1) * 0.55));
        const p = move(leopard, 'leopard', [1.90, -2.30], [3.45, -3.95], u, 'Walk', 1.9);
        const s = Math.sin(leopard.root.rotation.y), c = Math.cos(leopard.root.rotation.y);
        meatAt(meat2, p[0] + s * 0.42, 0.30, p[1] + c * 0.42, leopard.root.rotation.y);
        const tri = u < 0.5 ? u * 2 : 2 - u * 2; // lion paces out and back
        const lx = lerp(1.90, 0.10, tri);
        place(lion, 'lion', lx, -2.70, u < 0.5 ? -Math.PI / 2 : Math.PI / 2);
        play(lion, 'Walk', lt * 1.2);
        break;
      }
      case 'S14': { // the runners pass the rock; the king does not move, keeps his head down
        place(foxBlue, 'foxBlue', rock.x + 0.03, rock.z + 0.15, 0.55, rock.topY);
        if (blobs.foxBlue) blobs.foxBlue.visible = false;
        play(foxBlue, 'Sit', Math.min(lt * 1.0, (foxBlue.durs['Sit'] || 1) * 0.55));
        dampB(foxBlue, 'head', 0.4); dampB(foxBlue, 'spine_5', 0.3);
        applyHead(foxBlue, 0.38, 0); // his head stays DOWN
        move(foxA, 'foxA', [-4.60, -3.70], [4.60, -3.70], u, 'Run', 1.9);
        if (u > 0.62) { dampB(foxA, 'head', 0.3); applyHead(foxA, -0.45, 0); } // heads lift to the moon
        move(foxB, 'foxB', [-5.60, -4.15], [3.60, -4.15], u, 'Trot', 2.4);
        if (u > 0.62) { dampB(foxB, 'head', 0.3); applyHead(foxB, -0.45, 0); }
        place(lion, 'lion', 0.95, -1.05, -1.50); play(lion, 'Sleep', lt);
        break;
      }
      case 'S15': { // night: the real foxes walk quietly back into the forest
        kingFox('Sit', Math.min(lt, (foxBlue.durs['Sit'] || 1) * 0.55), 0.10, 0);
        const row = [[foxA, 'foxA', -3.30, -3.35], [foxB, 'foxB', -2.60, -3.52], [foxC, 'foxC', -1.90, -3.35]];
        for (const [A, k, tx, tz] of row) {
          if (u < 0.62) move(A, k, [tx - 1.55, tz - 0.95], [tx, tz], u / 0.62, 'Sneak', 1.6);
          else { place(A, k, tx, tz, 0.80); play(A, 'Idle_Alert', lt); }
        }
        break;
      }
      case 'S16': { // they sit in a row and howl at the moon
        kingFox('Sit', Math.min(lt, (foxBlue.durs['Sit'] || 1) * 0.55), lerp(0.10, -0.18, ramp(lt, dur * 0.7, dur)), 0);
        const row = [[foxA, 'foxA', -3.30, -3.35], [foxB, 'foxB', -2.60, -3.52], [foxC, 'foxC', -1.90, -3.35]];
        row.forEach(([A, k, tx, tz], i) => {
          place(A, k, tx, tz, 0.80);
          if (lt < 0.5) play(A, 'Sit', Math.min(lt * 1.2, (A.durs['Sit'] || 1) * 0.55));
          else play(A, 'Howl', lt + 0.35 + i * 0.38);
        });
        break;
      }
      case 'S17': { // close: his body shakes; his mouth opens against his will
        place(foxBlue, 'foxBlue', rock.x + 0.03, rock.z + 0.15, 0.55, rock.topY);
        if (blobs.foxBlue) blobs.foxBlue.visible = false;
        play(foxBlue, 'Idle', lt);
        const grow = ramp(lt, 0.3, dur);
        foxBlue.tilt.rotation.z = Math.sin(lt * 34) * 0.010 * grow;
        foxBlue.tilt.rotation.x = Math.sin(lt * 27) * 0.008 * grow;
        dampB(foxBlue, 'spine_5', 0.25); dampB(foxBlue, 'head', 0.25);
        rotB(foxBlue, 'spine_2', Math.sin(lt * 34) * 0.03 * grow, 0, 0);
        rotB(foxBlue, 'head', Math.sin(lt * 29) * 0.03 * grow, 0, 0);
        applyHead(foxBlue, lerp(0.18, -0.22, ramp(lt, dur * 0.55, dur)), 0);
        rotB(foxBlue, 'mouth', ramp(lt, dur * 0.55, dur * 0.95) * 0.55, 0, 0); // the mouth opens
        break;
      }
      case 'S18': { // HE HOWLED — the peak. Full body in it, the king pose gone.
        place(foxBlue, 'foxBlue', rock.x + 0.03, rock.z + 0.15, 0.55, rock.topY);
        if (blobs.foxBlue) blobs.foxBlue.visible = false;
        play(foxBlue, 'Howl', lt + 0.85);
        break;
      }
      case 'S19': { // the clearing freezes
        kingFox('Sit', Math.min(0.4 + lt * 0.2, (foxBlue.durs['Sit'] || 1) * 0.55), -0.25, 0);
        place(lion, 'lion', 0.95, -1.05, -1.50);
        play(lion, 'Idle_Alert', lt);
        dampB(lion, 'head', 0.35); applyHead(lion, -0.30 * M.smooth(ramp(lt, 0, 0.25)), -0.35); // head snaps up, toward the rock
        place(leopard, 'leopard', 1.70, -2.50, -1.05);
        play(leopard, 'Walk', (leopard.durs['Walk'] || 1) * 0.35); // frozen mid-step
        const row = [[foxA, 'foxA', -3.30, -3.35], [foxB, 'foxB', -2.60, -3.52], [foxC, 'foxC', -1.90, -3.35]];
        for (const [A, k, tx, tz] of row) { place(A, k, tx, tz, yawTo(tx, tz, rock.x, rock.z)); play(A, 'Idle_Alert', lt); }
        break;
      }
      case 'S20': { // in the dark, the lion opens his eyes
        place(lion, 'lion', 0.95, -1.05, -1.50);
        if (u < 0.35) {
          play(lion, 'Sleep', lt);
        } else {
          play(lion, 'Idle_Alert', lt - 0.35 * dur);
          const lift = M.smooth(ramp(lt, 0.35 * dur, 0.80 * dur));
          dampB(lion, 'head', 0.45); dampB(lion, 'spine_5', 0.35); dampB(lion, 'ear_', 0.3);
          applyHead(lion, lerp(0.48, -0.06, lift), -0.30 * lift); // head lifts slow, ears turn to the rock
        }
        place(leopard, 'leopard', 2.05, -2.35, -1.18); play(leopard, 'Sleep', lt);
        break;
      }
      case 'S21': { // the lion stood up. The leopard stood up too.
        kingFox('Sit', Math.min(lt, (foxBlue.durs['Sit'] || 1) * 0.55), -0.10, 0);
        if (u < 0.42) {
          place(lion, 'lion', 0.95, -1.05, -1.50); play(lion, 'Sit', Math.min(lt * 1.1, (lion.durs['Sit'] || 1) * 0.55));
          place(leopard, 'leopard', 2.05, -2.35, -1.18); play(leopard, 'Sleep', lt);
        } else {
          place(lion, 'lion', 0.95, -1.05, -1.62); play(lion, 'Idle_Alert', lt - 0.42 * dur);
          place(leopard, 'leopard', 2.05, -2.35, -1.30); play(leopard, 'Idle_Alert', lt - 0.42 * dur);
        }
        break;
      }
      case 'S22': { // in the dark, they walk toward the rock; the crow flies off
        kingFox('Sit', Math.min(lt, (foxBlue.durs['Sit'] || 1) * 0.55), -0.05, -0.20);
        move(lion, 'lion', [1.65, -2.25], [0.55, -1.45], u, 'Walk', 1.5);
        move(leopard, 'leopard', [2.45, -2.65], [1.35, -1.85], u, 'Walk', 1.9);
        { // the crow: whole-body flight off the log into the black
          const x = lerp(2.62, 4.80, u), z = lerp(-2.88, -5.60, u);
          const y = lerp(0.40, 2.40, u) + Math.sin(u * Math.PI) * 0.45;
          crowM.root.visible = true;
          crowM.root.position.set(x, y, z);
          crowM.root.rotation.y = yawTo(2.62, -2.88, 4.80, -5.60);
          crowM.tilt.rotation.x = -0.35;
          if (blobs.crow) blobs.crow.visible = false;
        }
        break;
      }
      case 'S23': { // "I am the king!" — and no one stopped
        place(foxBlue, 'foxBlue', rock.x + 0.03, rock.z + 0.15, 0.55, rock.topY);
        if (blobs.foxBlue) blobs.foxBlue.visible = false;
        play(foxBlue, 'Bark', lt);
        dampB(foxBlue, 'head', 0.3); applyHead(foxBlue, -0.25, 0.15);
        move(lion, 'lion', [0.55, -1.45], [0.48, -1.38], u, 'Walk', 1.5); // they do not stop
        move(leopard, 'leopard', [1.35, -1.85], [1.18, -1.72], u, 'Walk', 1.9);
        break;
      }
      case 'S24': { // he looked for a hole. There was no hole.
        const stops = [
          [rock.x + 0.03, rock.z + 0.15, 0.55], [rock.x - 0.30, rock.z + 0.08, -0.70],
          [rock.x + 0.28, rock.z - 0.04, 1.20], [rock.x - 0.06, rock.z - 0.30, 3.00],
          [rock.x - 0.06, rock.z - 0.30, 2.60],
        ];
        const seg = Math.min(4, Math.floor(u * 5)), su = (u * 5) % 1;
        const a = stops[Math.max(0, seg - 1)] || stops[0], b = stops[seg];
        const dashing = seg > 0 && su < 0.45;
        const px = dashing ? lerp(a[0], b[0], su / 0.45) : b[0];
        const pz = dashing ? lerp(a[1], b[1], su / 0.45) : b[1];
        place(foxBlue, 'foxBlue', px, pz, b[2], rock.topY);
        if (blobs.foxBlue) blobs.foxBlue.visible = false;
        if (dashing) play(foxBlue, 'Run', lt * 1.6);
        else { play(foxBlue, 'Idle_Alert', lt); dampB(foxBlue, 'head', 0.3); applyHead(foxBlue, 0.05, Math.sin(lt * 2.2) * 0.5); }
        place(lion, 'lion', 0.48, -1.38, -1.62); play(lion, 'Idle_Alert', lt);
        place(leopard, 'leopard', 1.18, -1.72, -1.35); play(leopard, 'Idle_Alert', lt);
        break;
      }
      case 'S25': break; // the moon went down. The forest went quiet. (empty frame)
      case 'S26': break; // the high rock, empty and cold. (empty frame)
      case 'S27': { // only blue fur lay on the stones
        furTuft.visible = true;
        const lift = Math.exp(-Math.pow((u - 0.55) * 5.5, 2));
        furTuft.position.y = rock.topY + 0.065 + lift * 0.035;
        furTuft.rotation.y = lift * 0.4;
        break;
      }
      case 'S28': { // the lion ate his meat alone again
        meatAt(meat, 0.30, 0, -0.58, 0.4);
        place(lion, 'lion', 0.30, -1.02, 3.05); play(lion, 'Bite', lt);
        meatAt(meat2, 2.70, 0, -2.55, 2.4);
        place(leopard, 'leopard', 2.70, -2.98, 3.05); play(leopard, 'Bite', lt + 0.5);
        break;
      }
      case 'S29': { // the foxes howled at the moon again
        const row = [[foxA, 'foxA', -3.30, -3.35], [foxB, 'foxB', -2.60, -3.52], [foxC, 'foxC', -1.90, -3.35]];
        row.forEach(([A, k, tx, tz], i) => {
          place(A, k, tx, tz, 0.80);
          if (lt < 0.5) play(A, 'Sit', Math.min(lt * 1.2, (A.durs['Sit'] || 1) * 0.55));
          else play(A, 'Howl', lt + 0.35 + i * 0.38);
        });
        break;
      }
      case 'S30': break; // no king answered. The empty rock under the moon.
    }
  };
}
