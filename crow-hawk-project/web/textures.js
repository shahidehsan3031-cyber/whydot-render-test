import * as THREE from './lib/three.module.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function feltTexture(baseHex, speckleHex, seed = 1, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  const rand = mulberry32(seed);
  // Subtle organic felt fibres
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size, y = rand() * size;
    const len = 3 + rand() * 8;
    const ang = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.45 ? speckleHex : 'rgba(255,255,255,0.06)';
    ctx.globalAlpha = 0.08 + rand() * 0.14;
    ctx.lineWidth = 0.8 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function hawkWingTexture(seed = 77) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7a4b2a';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(seed);
  // Mottled cream/brown raptor barring
  for (let y = 0; y < 256; y += 22) {
    ctx.fillStyle = '#e7d5b8';
    ctx.globalAlpha = 0.48;
    ctx.fillRect(0, y, 256, 7 + rand() * 4);
  }
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = rand() > 0.5 ? '#4c2c16' : '#f1e1c8';
    ctx.globalAlpha = 0.12;
    ctx.fillRect(rand() * 256, rand() * 256, 6, 2);
  }
  ctx.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function barkTexture(seed = 19) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6c4d35';
  ctx.fillRect(0, 0, 256, 256);
  const rand = mulberry32(seed);
  for (let i = 0; i < 420; i++) {
    const x = rand() * 256, y = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? '#4b3321' : '#856448';
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x, y, 3 + rand() * 5, 16 + rand() * 38);
  }
  // Soft mossy patches
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = '#688c3c';
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 8 + rand() * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 4);
  return t;
}

export function meadowTexture(seed = 42) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#73a942';
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(seed);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rand() > 0.5 ? '#88bc4d' : '#5e9235';
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 512, 16 + rand() * 36, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 4500; i++) {
    const x = rand() * 512, y = rand() * 512;
    ctx.strokeStyle = rand() > 0.5 ? '#96cb56' : '#507d2b';
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 4, y - 6 - rand() * 6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(14, 14);
  return t;
}

export function skyTexture() {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.00, '#2b7cd3');
  g.addColorStop(0.32, '#5aa7f0');
  g.addColorStop(0.54, '#a6dafc');
  g.addColorStop(0.66, '#e5f5ff');
  g.addColorStop(0.75, '#f6f2df');
  g.addColorStop(1.00, '#9bc46a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function hawkShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.save();
  ctx.translate(128, 128);
  ctx.filter = 'blur(8px)';
  ctx.fillStyle = 'rgba(18, 32, 12, 0.58)';
  // Raptor silhouette: sweeping wings + body + fanned tail
  ctx.beginPath();
  ctx.moveTo(0, -68); // head
  ctx.quadraticCurveTo(18, -42, 118, -18); // right wingtip
  ctx.quadraticCurveTo(80, 18, 14, 12);
  ctx.lineTo(28, 72); // tail fan right
  ctx.lineTo(-28, 72); // tail fan left
  ctx.lineTo(-14, 12);
  ctx.quadraticCurveTo(-80, 18, -118, -18); // left wingtip
  ctx.quadraticCurveTo(-18, -42, 0, -68);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const t = new THREE.CanvasTexture(c);
  return t;
}
