// 30fps storyboard for "The Bird Who Faked the Hawk." (99.75s = 2993 frames)
// Strict 180-degree rule: Crow on screen-left facing right (+X), Sparrows on screen-right facing left (-X), Hawk from upper sky.

export const FPS = 30;
export const TOTAL = 2993;

export const SHOTS = [
  { id:  1, name: "hawk_crosses_lean_crow_screams",  start: 0.00,  end: 4.70  },
  { id:  2, name: "flock_bolts_reaction",            start: 4.70,  end: 6.70  },
  { id:  3, name: "sparrow_cloud_shadow_walnut",     start: 6.70,  end: 12.20 },
  { id:  4, name: "crow_grins_fake_shriek_cu",       start: 12.20, end: 17.40 },
  { id:  5, name: "flock_freezes_dives_hedge",       start: 17.40, end: 21.60 },
  { id:  6, name: "lean_crow_eats_like_king",        start: 21.60, end: 25.00 },
  { id:  7, name: "repeat_scam_yells_hawk",          start: 25.00, end: 32.30 },
  { id:  8, name: "stage2_chubby_heavy_landing",     start: 32.30, end: 39.60 },
  { id:  9, name: "stage2_chubby_laughs_cu",         start: 39.60, end: 47.20 },
  { id: 10, name: "stage3_belly_running_start",      start: 47.20, end: 52.00 },
  { id: 11, name: "stage3_autumn_waddle_croak",      start: 52.00, end: 60.10 },
  { id: 12, name: "twist_sparrows_knowing_glance",   start: 60.10, end: 63.70 },
  { id: 13, name: "sparrows_leave_bait_watch",       start: 63.70, end: 71.40 },
  { id: 14, name: "real_hawk_shadow_silent_flock",   start: 71.40, end: 78.40 },
  { id: 15, name: "hero_fat_crow_smirks_hawk_dives", start: 78.40, end: 85.10 },
  { id: 16, name: "failed_takeoff_hawk_swoop",       start: 85.10, end: 90.20 },
  { id: 17, name: "finale_flock_watches_carry_away", start: 90.20, end: 99.75 },
];

export function shotAt(frame) {
  const t = frame / FPS;
  for (const s of SHOTS) {
    if (t < s.end) {
      const u = Math.max(0, Math.min(1, (t - s.start) / Math.max(0.01, s.end - s.start)));
      return { shot: s, t, u, localT: t - s.start };
    }
  }
  const last = SHOTS[SHOTS.length - 1];
  return { shot: last, t, u: 1, localT: t - last.start };
}

function lerp(a, b, t) { return a + (b - a) * t; }
function smoothstep(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
function blinkPulse(t, period = 3.4, offset = 0) {
  const ph = ((t + offset) % period);
  if (ph < 0.08) return ph / 0.08;
  if (ph < 0.16) return 1 - (ph - 0.08) / 0.08;
  return 0;
}

// Perfected 9:16 vertical camera choreography (pos, target, fov)
// All subjects framed cleanly in the upper-middle 70% so bottom captions never overlap faces!
export function camAt(frame) {
  const { shot, t, u } = shotAt(frame);
  const s = smoothstep(u);
  const breathe = Math.sin(t * 1.4) * 0.025;

  switch (shot.id) {
    case 1: // Lean crow on left oak branch + hawk soaring high in blue sky behind
      return {
        pos: [lerp(-0.4, -0.6, s), lerp(2.25, 2.40, s) + breathe, lerp(6.6, 5.8, s)],
        target: [-0.95, 3.05, -0.5],
        fov: 44
      };
    case 2: // Reaction cut: 5 sparrows bolting right across meadow toward berry hedge
      return {
        pos: [lerp(0.5, 0.9, s), 1.35 + breathe, lerp(5.4, 4.9, s)],
        target: [lerp(0.85, 1.55, s), 0.95, 0.0],
        fov: 42
      };
    case 3: // Medium shot: single sparrow panics at cloud shadow, drops walnut
      return {
        pos: [lerp(0.45, 0.65, s), 1.00 + breathe, lerp(3.35, 2.85, s)],
        target: [0.55, 0.35, 0.25],
        fov: 36
      };
    case 4: // Tight close-up: lean crow grinning & fake-shrieking on branch (head cleanly framed!)
      return {
        pos: [lerp(-1.10, -1.22, s), lerp(3.15, 3.22, s) + breathe * 0.5, lerp(3.85, 3.30, s)],
        target: [-1.62, 3.08, 0.14],
        fov: 36
      };
    case 5: // Reaction cut: 5 sparrows freeze & dive into right hedge
      return {
        pos: [lerp(0.85, 1.25, s), 1.25 + breathe, lerp(4.8, 4.3, s)],
        target: [lerp(1.15, 1.85, s), 0.78, 0.1],
        fov: 40
      };
    case 6: // Medium-close: lean crow swoops down & eats walnut like a king
      return {
        pos: [lerp(-0.15, 0.05, s), 1.15 + breathe, lerp(4.1, 3.55, s)],
        target: [-0.25, 0.68, 0.25],
        fov: 36
      };
    case 7: // Medium-wide: Stage 2 chubby crow on left branch yells "Hawk!" at sparrows foraging right
      return {
        pos: [lerp(0.05, -0.10, s), 2.10 + breathe, lerp(8.8, 8.0, s)],
        target: [-0.15, 1.50, 0.05],
        fov: 46
      };
    case 8: // Medium-close: Stage 2 chubby crow heavy landing in meadow
      return {
        pos: [lerp(-0.35, -0.45, s), 1.12 + breathe, lerp(4.55, 3.95, s)],
        target: [-0.55, 0.68, 0.25],
        fov: 38
      };
    case 9: // Tight close-up: Stage 2 chubby crow laughing smugly on branch
      return {
        pos: [lerp(-1.10, -1.20, s), 3.12 + breathe * 0.5, lerp(4.15, 3.60, s)],
        target: [-1.62, 3.05, 0.12],
        fov: 38
      };
    case 10: // Side medium: Stage 3 fat belly crow running start clumsily toward low branch
      return {
        pos: [lerp(-0.2, -0.8, s), 1.30 + breathe, lerp(5.8, 5.2, s)],
        target: [lerp(-0.45, -1.05, s), 0.85, 0.25],
        fov: 42
      };
    case 11: // Golden autumn medium-close: bowling-ball Stage 3 crow waddling & lazy croak
      return {
        pos: [lerp(-0.35, -0.45, s), 1.08 + breathe, lerp(4.75, 4.10, s)],
        target: [-0.55, 0.65, 0.30],
        fov: 38
      };
    case 12: // TWIST REACTION CLOSE-UP: two sparrows on hedge twig facing front-left exchanging knowing glances!
      return {
        pos: [lerp(1.45, 1.55, s), 1.12 + breathe * 0.3, lerp(2.55, 2.25, s)],
        target: [1.72, 0.98, 0.52],
        fov: 32
      };
    case 13: // Medium-wide reveal: sparrows on right twig watching huge round crow waddle toward bait
      return {
        pos: [lerp(0.45, 0.35, s), 1.48 + breathe, lerp(6.8, 6.2, s)],
        target: [0.35, 0.72, 0.25],
        fov: 44
      };
    case 14: // Dramatic meadow: giant hawk shadow glides across grass, silent sparrows slip into hedge
      return {
        pos: [lerp(0.25, 0.65, s), lerp(2.45, 2.05, s) + breathe, lerp(5.4, 4.8, s)],
        target: [lerp(0.45, 1.05, s), 0.48, 0.25],
        fov: 42
      };
    case 15: // HERO COVER SHOT: tight close-up fat crow smirking with walnut, entire hawk diving in blue sky behind!
      return {
        pos: [lerp(-0.38, -0.42, s), lerp(0.95, 1.00, s) + breathe * 0.4, lerp(3.75, 3.25, s)],
        target: [-0.40, 1.05, 0.0],
        fov: 40
      };
    case 16: // Dynamic low-angle action: terrified fat crow barely hovering 2ft, massive hawk swooping right behind!
      return {
        pos: [lerp(-0.25, -0.35, s) + Math.sin(t * 18) * 0.03, 1.05 + Math.cos(t * 15) * 0.03, lerp(5.1, 4.4, s)],
        target: [-0.35, 1.28, 0.10],
        fov: 44
      };
    case 17: // Over-the-shoulder finale: 3 unobstructed sparrows on right branch watch hawk carry round crow away!
    default:
      return {
        pos: [lerp(1.55, 1.75, s), lerp(1.08, 1.16, s) + breathe, lerp(3.10, 3.40, s)],
        target: [lerp(0.15, -0.35, s), lerp(2.15, 2.95, s), -3.5],
        fov: 46
      };
  }
}

export function lightFor(frame) {
  const { shot, u } = shotAt(frame);
  let autumn = 0;
  if (shot.id === 10) autumn = u * 0.35;
  else if (shot.id === 11) autumn = 0.85;
  else if (shot.id >= 12) autumn = 0.55;
  return { autumn, sunIntensity: 2.35, hemiIntensity: 1.05 };
}

export function applyStory(frame, { crow, sparrows, hawk, world }) {
  const { shot, t, u } = shotAt(frame);
  const s = smoothstep(u);
  const blinkC = blinkPulse(t, 3.2, 0.4);

  world.hawkShadow.visible = false;
  world.cloudShadow.visible = false;
  hawk.root.visible = false;
  crow.root.visible = true;
  for (const sp of sparrows) sp.root.visible = true;

  function placeMeadowSparrows(spread = 1) {
    const base = [
      [0.95, 0, 0.35], [1.40, 0, -0.05], [1.70, 0, 0.55], [0.65, 0, -0.35], [1.95, 0, 0.15]
    ];
    sparrows.forEach((sp, i) => {
      const [bx, by, bz] = base[i];
      sp.root.position.set(bx, by, bz);
      sp.root.rotation.set(0, -Math.PI / 2 + Math.sin(i * 1.7) * 0.35, 0);
      sp.applyState({
        hop: Math.abs(Math.sin(t * 4.5 + i)) * 0.04 * spread,
        headPitch: Math.sin(t * 3 + i) * 0.25,
        mood: 'idle',
        blink: blinkPulse(t, 2.8, i * 0.7)
      });
    });
  }

  switch (shot.id) {
    case 1: {
      crow.root.position.set(-1.72, 2.48, 0.12);
      crow.root.rotation.set(0, Math.PI * 0.36, 0);
      crow.applyState({
        fat: 0.0, mood: 'scream',
        mouth: 0.68 + Math.sin(t * 14) * 0.30,
        flap: 0.18 + Math.sin(t * 10) * 0.12,
        headPitch: -0.12, headYaw: 0.12, blink: blinkC
      });
      hawk.root.visible = true;
      hawk.root.position.set(lerp(-2.2, 1.4, s), lerp(4.8, 4.5, s), -4.5);
      hawk.root.rotation.set(0.10, Math.PI * 0.35, -0.15);
      hawk.applyState({ flap: Math.sin(t * 3.5) * 0.35 });
      placeMeadowSparrows(1);
      break;
    }
    case 2: {
      // Keep sparrows clearly visible mid-flight across the sunlit meadow!
      crow.root.position.set(-1.72, 2.48, 0.12);
      sparrows.forEach((sp, i) => {
        const flyU = smoothstep(u);
        sp.root.position.set(
          lerp(-0.1 + i * 0.32, 1.85 + i * 0.22, flyU),
          lerp(0.25 + (i % 2) * 0.25, 1.15 + (i % 3) * 0.32, flyU) + Math.sin(t * 18 + i) * 0.08,
          -0.25 + i * 0.18
        );
        sp.root.rotation.set(0, Math.PI * 0.35, -0.12);
        sp.applyState({ flap: Math.sin(t * 26 + i * 1.4) * 0.85, mood: 'panic', mouth: 0.7 });
      });
      break;
    }
    case 3: {
      crow.root.position.set(-1.72, 2.48, 0.12);
      world.cloudShadow.visible = true;
      world.cloudShadow.position.set(lerp(-0.7, 1.6, s), 0.025, 0.25);
      sparrows.forEach((sp, i) => {
        if (i === 0) {
          const panicT = smoothstep(Math.max(0, (u - 0.35) / 0.65));
          sp.root.position.set(lerp(0.35, 1.35, panicT), Math.sin(panicT * Math.PI) * 0.55, 0.25);
          sp.root.rotation.set(0, lerp(-Math.PI * 0.25, Math.PI * 0.40, panicT), 0);
          sp.applyState({
            mood: u > 0.25 ? 'panic' : 'idle',
            headPitch: u < 0.45 ? -0.45 : 0.0,
            flap: u > 0.3 ? Math.sin(t * 24) * 0.8 : 0.05,
            mouth: u > 0.28 ? 0.85 : 0.0
          });
        } else {
          sp.root.visible = false;
        }
      });
      break;
    }
    case 4: {
      crow.root.position.set(-1.72, 2.48, 0.12);
      crow.root.rotation.set(0, Math.PI * 0.24, 0);
      const isShriek = u > 0.58;
      crow.applyState({
        fat: 0.0, mood: isShriek ? 'scream' : 'smug',
        headPitch: u < 0.32 ? -0.32 : (isShriek ? -0.15 : 0.04),
        headYaw: u < 0.32 ? -0.10 : 0.14,
        mouth: isShriek ? (0.75 + Math.sin(t * 16) * 0.25) : (u > 0.32 ? 0.18 : 0.0),
        flap: isShriek ? (0.35 + Math.sin(t * 14) * 0.15) : 0.02,
        blink: blinkC
      });
      placeMeadowSparrows(0.5);
      break;
    }
    case 5: {
      crow.root.position.set(-1.72, 2.48, 0.12);
      sparrows.forEach((sp, i) => {
        const diveU = smoothstep(Math.max(0, (u - 0.32) / 0.68));
        sp.root.position.set(lerp(0.55 + i * 0.30, 2.45, diveU), lerp(0.0, 0.85 + (i % 3) * 0.28, diveU), -0.20 + i * 0.18);
        sp.root.rotation.set(0, lerp(-Math.PI * 0.32, Math.PI * 0.42, diveU), 0);
        sp.applyState({ mood: 'panic', flap: u > 0.28 ? Math.sin(t * 28 + i) * 0.9 : 0.22, mouth: 0.75 });
      });
      break;
    }
    case 6: {
      const landU = smoothstep(Math.min(1, u / 0.35));
      crow.root.position.set(lerp(-1.2, -0.25, landU), lerp(1.5, 0.0, landU), 0.25);
      crow.root.rotation.set(0, Math.PI * 0.24, 0);
      crow.applyState({
        fat: 0.05, mood: 'smug', walnut: landU > 0.75,
        mouth: landU > 0.75 ? (0.28 + Math.abs(Math.sin(t * 9)) * 0.22) : 0.1,
        flap: landU < 0.95 ? Math.sin(t * 18) * 0.75 : 0.05,
        waddle: landU > 0.9 ? t * 4 : 0, blink: blinkC
      });
      for (const sp of sparrows) sp.root.visible = false;
      break;
    }
    case 7: {
      crow.root.position.set(-1.72, 2.48, 0.12);
      crow.root.rotation.set(0, Math.PI * 0.40, 0);
      const yell = u > 0.40 && u < 0.78;
      crow.applyState({
        fat: lerp(0.24, 0.46, u), mood: yell ? 'scream' : 'smug',
        mouth: yell ? (0.72 + Math.sin(t * 15) * 0.25) : 0.08,
        flap: yell ? 0.32 : 0.04, headPitch: 0.15, blink: blinkC
      });
      sparrows.forEach((sp, i) => {
        const bolt = smoothstep(Math.max(0, (u - 0.58) / 0.42));
        sp.root.position.set(lerp(0.45 + i * 0.32, 2.6, bolt), lerp(0.0, 0.85 + (i % 3) * 0.24, bolt), -0.25 + i * 0.18);
        sp.root.rotation.set(0, lerp(-Math.PI * 0.45, Math.PI * 0.45, bolt), 0);
        sp.applyState({
          mood: bolt > 0.05 ? 'panic' : 'idle',
          flap: bolt > 0.05 ? Math.sin(t * 25 + i) * 0.85 : 0,
          hop: bolt < 0.05 ? Math.abs(Math.sin(t * 5 + i)) * 0.04 : 0
        });
      });
      break;
    }
    case 8: {
      const dropU = smoothstep(Math.min(1, u / 0.32));
      const bounce = dropU >= 1 ? Math.abs(Math.sin((u - 0.32) * 14)) * Math.exp(-(u - 0.32) * 7) * 0.16 : 0;
      crow.root.position.set(-0.55, lerp(1.9, 0.0, dropU) + bounce, 0.25);
      crow.root.rotation.set(0, Math.PI * 0.22, 0);
      crow.applyState({
        fat: 0.56, mood: 'smug',
        flap: dropU < 0.95 ? (0.65 + Math.sin(t * 16) * 0.3) : (0.12 * Math.exp(-(u - 0.32) * 5)),
        headPitch: -0.06, mouth: u > 0.5 ? 0.15 : 0.0, blink: blinkC
      });
      for (const sp of sparrows) sp.root.visible = false;
      break;
    }
    case 9: {
      crow.root.position.set(-1.72, 2.48, 0.12);
      crow.root.rotation.set(0, Math.PI * 0.22, 0);
      crow.applyState({
        fat: 0.62, mood: 'laugh',
        headPitch: -0.15 + Math.sin(t * 11) * 0.08, headYaw: 0.10,
        mouth: 0.45 + Math.abs(Math.sin(t * 11)) * 0.40,
        bob: Math.abs(Math.sin(t * 11)) * 0.04, flap: 0.12, blink: blinkC
      });
      placeMeadowSparrows(1);
      break;
    }
    case 10: {
      // Three-quarter view of heavy fat crow running clumsily toward the low left branch!
      const runU = smoothstep(Math.min(1, u / 0.55));
      const jumpPhase = u > 0.55 ? (u - 0.55) / 0.45 : 0;
      const hopY = Math.sin(jumpPhase * Math.PI) * 0.58;
      crow.root.position.set(lerp(0.30, -1.35, runU), hopY, 0.30);
      crow.root.rotation.set(0, -Math.PI * 0.28, 0);
      crow.applyState({
        fat: 0.88, mood: jumpPhase > 0.15 ? 'panic' : 'idle',
        waddle: t * 14, flap: 0.55 + Math.sin(t * 22) * 0.45,
        mouth: jumpPhase > 0.1 ? 0.62 : 0.22, blink: blinkC
      });
      for (const sp of sparrows) sp.root.visible = false;
      break;
    }
    case 11: {
      crow.root.position.set(lerp(-1.15, -0.45, s), 0.0, 0.30);
      crow.root.rotation.set(0, Math.PI * 0.24, 0);
      const croak = u > 0.62 && u < 0.88;
      crow.applyState({
        fat: 1.0, mood: 'smug', waddle: u < 0.60 ? t * 7.5 : 0,
        mouth: croak ? (0.45 + Math.sin(t * 10) * 0.18) : 0.0,
        flap: 0.03, headPitch: croak ? -0.08 : 0.04, blink: blinkC
      });
      for (const sp of sparrows) sp.root.visible = false;
      break;
    }
    case 12: {
      // TWIST REACTION CLOSE-UP: Both sparrows clearly visible in front of hedge exchanging clever side-glances!
      crow.root.visible = false;
      sparrows.forEach((sp, i) => {
        if (i === 0 || i === 1) {
          sp.root.position.set(i === 0 ? 1.54 : 1.90, 0.82, i === 0 ? 0.55 : 0.52);
          sp.root.rotation.set(0, i === 0 ? -0.22 : -0.42, 0);
          const glance = smoothstep(Math.max(0, (u - 0.30) / 0.45));
          sp.applyState({
            mood: 'knowing',
            headYaw: i === 0 ? lerp(-0.18, 0.48, glance) : lerp(-0.18, -0.48, glance),
            headPitch: 0.02,
            blink: blinkPulse(t, 2.9, i * 1.1)
          });
        } else {
          sp.root.visible = false;
        }
      });
      break;
    }
    case 13: {
      crow.root.position.set(lerp(-1.25, -0.35, s), 0.0, 0.25);
      crow.root.rotation.set(0, Math.PI * 0.38, 0);
      crow.applyState({ fat: 1.0, mood: 'smug', waddle: t * 6.5, mouth: 0.12, blink: blinkC });
      sparrows.forEach((sp, i) => {
        if (i < 3) {
          sp.root.position.set(1.62 + i * 0.28, 0.82, 0.44 - i * 0.04);
          sp.root.rotation.set(0, -Math.PI * 0.42, 0);
          sp.applyState({ mood: 'knowing', headYaw: -0.1, blink: blinkPulse(t, 3.1, i * 0.8) });
        } else {
          sp.root.visible = false;
        }
      });
      break;
    }
    case 14: {
      crow.root.visible = false;
      world.hawkShadow.visible = true;
      world.hawkShadow.position.set(lerp(-1.4, 1.4, s), 0.03, lerp(-0.2, 0.85, s));
      world.hawkShadow.rotation.z = -0.35;
      sparrows.forEach((sp, i) => {
        if (i < 4) {
          const slip = smoothstep(Math.max(0, (u - 0.52) / 0.48));
          sp.root.position.set(lerp(0.85 + i * 0.30, 2.65, slip), lerp(0.0, 0.65 + (i % 2) * 0.25, slip), -0.05 + i * 0.18);
          sp.root.rotation.set(0, lerp(-Math.PI * 0.25, Math.PI * 0.42, slip), 0);
          sp.applyState({
            mood: 'alert', headPitch: u < 0.58 ? -0.58 : -0.15, mouth: 0.0,
            flap: slip > 0.05 ? Math.sin(t * 16 + i) * 0.45 : 0.02
          });
        } else {
          sp.root.visible = false;
        }
      });
      break;
    }
    case 15: {
      // HERO COVER SHOT: smug fat crow chewing walnut, entire hawk diving steeply in clear blue sky behind!
      crow.root.position.set(-0.45, 0.0, 0.25);
      crow.root.rotation.set(0, Math.PI * 0.15, 0);
      crow.applyState({
        fat: 1.0, mood: 'smug', walnut: true,
        mouth: 0.18 + Math.abs(Math.sin(t * 7.5)) * 0.18,
        headYaw: Math.sin(t * 1.6) * 0.10, blink: blinkC
      });
      hawk.root.visible = true;
      hawk.root.position.set(lerp(0.85, -0.05, s), lerp(4.4, 2.35, s), lerp(-8.8, -3.5, s));
      hawk.root.rotation.set(0.42, -0.10, 0.18);
      hawk.applyState({ flap: -0.22, talonReach: 0.35 });
      for (const sp of sparrows) sp.root.visible = false;
      break;
    }
    case 16: {
      const lift = Math.sin(Math.min(1, u * 1.2) * Math.PI * 0.85) * 0.72;
      crow.root.position.set(-0.45, lift, 0.18);
      crow.root.rotation.set(-0.12, Math.PI * 0.08, Math.sin(t * 20) * 0.08);
      crow.applyState({
        fat: 1.0, mood: 'panic', mouth: 0.92,
        flap: Math.sin(t * 30) * 0.95, headPitch: -0.20, blink: 0
      });
      hawk.root.visible = true;
      hawk.root.position.set(lerp(0.45, -0.30, s), lerp(3.3, 1.45, s), lerp(-2.4, -0.45, s));
      hawk.root.rotation.set(0.30, -0.12, 0.08);
      hawk.applyState({ flap: Math.sin(t * 10) * 0.45, talonReach: 0.85 });
      for (const sp of sparrows) sp.root.visible = false;
      break;
    }
    case 17:
    default: {
      // Unobstructed over-the-shoulder finale: 3 sparrows on branch watching hawk carry round crow into sky!
      const hPos = [lerp(0.1, -1.8, s), lerp(2.3, 5.8, s), lerp(-3.0, -11.5, s)];
      hawk.root.visible = true;
      hawk.root.position.set(hPos[0], hPos[1], hPos[2]);
      hawk.root.rotation.set(-0.16, -Math.PI * 0.72, 0.10);
      hawk.applyState({ flap: Math.sin(t * 5.5) * 0.55, talonReach: 0.25 });

      crow.root.position.set(hPos[0], hPos[1] - 0.88, hPos[2]);
      crow.root.rotation.set(0.25, Math.PI * 0.2, Math.sin(t * 6) * 0.12);
      crow.applyState({ fat: 1.0, mood: 'panic', flap: Math.sin(t * 18) * 0.35, mouth: 0.7 });

      sparrows.forEach((sp, i) => {
        if (i < 3) {
          sp.root.position.set(1.32 + i * 0.32, 0.82, 0.52 - i * 0.04);
          sp.root.rotation.set(0, -Math.PI * 0.78, 0);
          sp.applyState({ mood: 'knowing', headPitch: -0.35, blink: blinkPulse(t, 3.0, i) });
        } else {
          sp.root.visible = false;
        }
      });
      break;
    }
  }
}
