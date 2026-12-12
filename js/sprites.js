/* =========================================================================
   SHARED NEON WIREFRAME, BACKGROUND & PIXEL CAPSULE DRAWING PRIMITIVES
   ========================================================================= */

import { COLORS, LOGICAL_W, LOGICAL_H, MIRAI_PALETTES } from './config.js';
import { clamp } from './utils.js';
import { getAurexSkinMeta, getEnemySkinMeta } from './skins.js';
import { spriteLoader } from './sprite_loader.js';
import {
  buildRollingPrismRainbowFill,
  drawPixelLabAurexFighter,
  drawSaturnAurexFighter,
  drawSkinMatchedFighterClone,
  sampleSmoothPrismRainbow
} from './renderers/saturn_pixel_sprites.js';
import {
  drawSaturnEnemySprite,
  drawSaturnEnforcerWing
} from './renderers/saturn_enemy_sprites.js';

let _saturnBgCache = null;

function drawPixelLine(ctx, x0, y0, x1, y1, color) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  ctx.fillStyle = color;
  while (true) {
    ctx.fillRect(ix0, iy0, 1, 1);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) { err -= dy; ix0 += sx; }
    if (e2 < dx) { err += dx; iy0 += sy; }
  }
}

/**
 * Pre-bakes the static 32-bit Sega Saturn Endframe backdrop (480x640):
 * stepped Saturn Navy sky bands + 2x2 Bayer dither seams + pixel-stepped
 * Endframe mountain skyline + stepped horizon glow + Bresenham perspective rails.
 * Drawn as a single GPU blit per frame!
 */
function ensureSaturnBgCache() {
  if (_saturnBgCache) return _saturnBgCache;
  if (typeof document === 'undefined') return null;

  const c = document.createElement('canvas');
  c.width = LOGICAL_W;
  c.height = LOGICAL_H;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;

  const horizon = Math.round(LOGICAL_H * 0.24); // 154px

  // 1) Stepped Saturn Endframe Navy sky & deep void bands
  const bands = [
    { y0: 0, y1: 58, col: '#02040b' },
    { y0: 58, y1: 102, col: '#040a1a' },
    { y0: 102, y1: 132, col: '#07142e' },
    { y0: 132, y1: horizon, col: '#0b1f44' },
    { y0: horizon, y1: 184, col: '#081734' },
    { y0: 184, y1: 236, col: '#050f24' },
    { y0: 236, y1: 350, col: '#030a18' },
    { y0: 350, y1: LOGICAL_H, col: '#01050e' }
  ];
  for (const b of bands) {
    g.fillStyle = b.col;
    g.fillRect(0, b.y0, LOGICAL_W, b.y1 - b.y0);
  }

  // Subtle 2x2 Bayer pixel dither transitions at every sky band boundary
  for (let bi = 1; bi < bands.length; bi++) {
    const seamY = bands[bi].y0;
    const prevCol = bands[bi - 1].col;
    const nextCol = bands[bi].col;
    // 4px dither band above seam (25% nextCol) & 4px below seam (25% prevCol)
    g.fillStyle = nextCol;
    for (let y = seamY - 4; y < seamY; y += 2) {
      const off = (y % 4 === 0) ? 0 : 2;
      for (let x = off; x < LOGICAL_W; x += 4) g.fillRect(x, y, 2, 2);
    }
    g.fillStyle = prevCol;
    for (let y = seamY; y < seamY + 4; y += 2) {
      const off = (y % 4 === 0) ? 2 : 0;
      for (let x = off; x < LOGICAL_W; x += 4) g.fillRect(x, y, 2, 2);
    }
  }

  // 2) Stepped 32-bit horizon glow bloom (crisp horizontal bands + pixel dither)
  g.fillStyle = 'rgba(0, 212, 255, 0.10)';
  g.fillRect(0, horizon - 14, LOGICAL_W, 28);
  g.fillStyle = 'rgba(0, 232, 255, 0.16)';
  g.fillRect(0, horizon - 6, LOGICAL_W, 12);
  g.fillStyle = 'rgba(0, 246, 255, 0.42)';
  g.fillRect(0, horizon, LOGICAL_W, 2);

  // 3) Pixel-stepped Endframe mountain silhouette (solid dark fill + crisp 1px stepped cyan ridge)
  const xs = [0, 58, 120, 184, 240, 304, 368, 424, LOGICAL_W];
  const ys = [0, -28, -12, -40, -18, -34, -14, -26, 0];
  g.fillStyle = '#040b1c';
  for (let seg = 0; seg < xs.length - 1; seg++) {
    const x0 = xs[seg];
    const x1 = xs[seg + 1];
    const y0 = horizon + ys[seg];
    const y1 = horizon + ys[seg + 1];
    for (let x = x0; x < x1; x++) {
      const t = (x - x0) / Math.max(1, x1 - x0);
      const ridgeY = Math.round(y0 + (y1 - y0) * t);
      if (ridgeY < horizon) {
        g.fillRect(x, ridgeY, 1, horizon - ridgeY);
      }
    }
  }
  for (let seg = 0; seg < xs.length - 1; seg++) {
    drawPixelLine(g, xs[seg], horizon + ys[seg], xs[seg + 1], horizon + ys[seg + 1], 'rgba(0, 246, 255, 0.44)');
  }

  // 4) Crisp Bresenham pixel-stepped perspective grid rails
  const vx = LOGICAL_W * 0.5;
  for (let i = -8; i <= 8; i++) {
    drawPixelLine(
      g,
      vx + i * 24,
      horizon + 2,
      vx + i * 122,
      LOGICAL_H,
      i === 0 ? 'rgba(0, 246, 255, 0.24)' : 'rgba(0, 246, 255, 0.16)'
    );
  }

  _saturnBgCache = c;
  return c;
}

export function drawBackground(ctx, stars, nexusGridOffset, isPixelMode = false) {
  const horizon = LOGICAL_H * 0.24;

  if (isPixelMode) {
    const bgCache = ensureSaturnBgCache();
    if (bgCache) {
      ctx.drawImage(bgCache, 0, 0);
    } else {
      ctx.fillStyle = '#02040b';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }

    // Crisp integer-snapped pixel stars (2x2 & 1x1)
    for (const s of stars) {
      const sx = Math.round(s.x);
      const sy = Math.round(s.y);
      const sz = s.size >= 1.6 ? 2 : 1;
      ctx.fillStyle = s.cyan ? 'rgba(62, 242, 255, 0.65)' : 'rgba(235, 246, 255, 0.54)';
      ctx.fillRect(sx, sy, sz, sz);
    }

    // Crisp integer-snapped scrolling horizontal 32-bit depth lines
    const hInt = Math.round(horizon);
    for (let i = 0; i < 12; i++) {
      const f = (i + nexusGridOffset) / 12;
      const y = Math.round(hInt + Math.pow(f, 2.2) * (LOGICAL_H - hInt));
      ctx.fillStyle = `rgba(0, 246, 255, ${(0.08 + f * 0.24).toFixed(3)})`;
      ctx.fillRect(0, y, LOGICAL_W, f > 0.78 ? 2 : 1);
    }
    return;
  }

  const bg = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
  bg.addColorStop(0, '#01030b');
  bg.addColorStop(0.24, '#03132b');
  bg.addColorStop(0.32, '#020919');
  bg.addColorStop(1, '#01040c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  // Vector stars
  for (const s of stars) {
    ctx.fillStyle = s.cyan ? 'rgba(0, 246, 255, 0.56)' : 'rgba(255, 255, 255, 0.44)';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }

  // Endframe wireframe silhouette
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 246, 255, 0.26)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  const xs = [0, 58, 120, 184, 240, 304, 368, 424, LOGICAL_W];
  const ys = [0, -28, -12, -40, -18, -34, -14, -26, 0];
  for (let i = 0; i < xs.length; i++) ctx.lineTo(xs[i], horizon + ys[i]);
  ctx.stroke();

  // Horizon bloom
  const glow = ctx.createLinearGradient(0, horizon - 18, 0, horizon + 26);
  glow.addColorStop(0, 'rgba(0, 246, 255, 0)');
  glow.addColorStop(0.5, 'rgba(0, 246, 255, 0.28)');
  glow.addColorStop(1, 'rgba(0, 246, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, horizon - 18, LOGICAL_W, 44);

  // Perspective grid lines
  ctx.strokeStyle = 'rgba(0, 246, 255, 0.16)';
  ctx.lineWidth = 1;
  const vx = LOGICAL_W * 0.5;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(vx + i * 24, horizon);
    ctx.lineTo(vx + i * 122, LOGICAL_H);
    ctx.stroke();
  }

  for (let i = 0; i < 12; i++) {
    const f = (i + nexusGridOffset) / 12;
    const y = horizon + Math.pow(f, 2.2) * (LOGICAL_H - horizon);
    ctx.strokeStyle = `rgba(0, 246, 255, ${0.06 + f * 0.22})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(LOGICAL_W, y);
    ctx.stroke();
  }
  ctx.restore();
}

const POWERUP_RGB = {
  CYAN: { stroke: [0, 246, 255], fill: [0, 178, 224], glow: [0, 246, 255] },
  RED: { stroke: [255, 58, 92], fill: [215, 22, 56], glow: [255, 30, 66] },
  PURPLE: { stroke: [224, 146, 255], fill: [148, 42, 225], glow: [196, 77, 255] },
  YELLOW: { stroke: [255, 232, 68], fill: [232, 166, 18], glow: [255, 224, 52] },
  CLONE: { stroke: [162, 128, 255], fill: [56, 78, 230], glow: [138, 61, 255] },
  PLASMA: { stroke: [204, 255, 0], fill: [78, 48, 184], glow: [45, 255, 122] },
  PAYLOAD: { stroke: [255, 59, 154], fill: [38, 240, 200], glow: [255, 42, 133] },
  CIPHER: { stroke: [255, 66, 99], fill: [77, 23, 115], glow: [232, 23, 60] },
  PURGE: { stroke: [77, 255, 246], fill: [108, 92, 255], glow: [180, 107, 255] }
};

function sampleRgbWave(types, phase, channel, alpha = 1) {
  const n = types.length;
  const wrapped = ((phase % 1) + 1) % 1;
  const scaled = wrapped * n;
  const i0 = Math.floor(scaled) % n;
  const i1 = (i0 + 1) % n;
  const frac = scaled - Math.floor(scaled);
  // Smooth cosine easing for liquid RGB keyboard wave transitions
  const u = (1 - Math.cos(frac * Math.PI)) * 0.5;
  const c0 = (POWERUP_RGB[types[i0]] || POWERUP_RGB.CYAN)[channel];
  const c1 = (POWERUP_RGB[types[i1]] || POWERUP_RGB.CYAN)[channel];
  const r = Math.round(c0[0] + (c1[0] - c0[0]) * u);
  const g = Math.round(c0[1] + (c1[1] - c0[1]) * u);
  const b = Math.round(c0[2] + (c1[2] - c0[2]) * u);
  return alpha >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Main Aurex Fighter dispatcher:
 * - 'SATURN_PIXEL'    -> Permanent built-in 32-Bit Saturn Neon-Alloy banking pixel fighter
 * - 'PIXELLAB_SPRITE' -> Separate custom PixelLab PNG ship skin (by manifestId)
 * - 'ALPHA_VECTOR'    -> Permanent Alpha Test 0.1.2 neon wireframe Legacy skin
 */
export function drawAurexFighter(
  ctx,
  x,
  y,
  dual = false,
  invuln = false,
  slow = false,
  time = 0,
  activePowerups = null,
  purpleAura = false,
  purpleOvercharge = false,
  skinId = 'alpha_test',
  animState = null
) {
  const skin = getAurexSkinMeta(skinId);
  if (skin.renderer === 'PIXELLAB_SPRITE') {
    drawPixelLabAurexFighter(
      ctx, skin.manifestId, x, y, dual, invuln, slow, time, activePowerups, purpleAura, purpleOvercharge, animState
    );
    return;
  }
  if (skin.renderer === 'SATURN_PIXEL') {
    drawSaturnAurexFighter(
      ctx, x, y, dual, invuln, slow, time, activePowerups, purpleAura, purpleOvercharge, animState
    );
    return;
  }
  drawAlphaTestAurexFighter(
    ctx, x, y, dual, invuln, slow, time, activePowerups, purpleAura, purpleOvercharge, animState
  );
}

/**
 * ALPHA TEST (LEGACY 0.1.2) — Original neon wireframe Aurex Fighter skin.
 */
export function drawAlphaTestAurexFighter(
  ctx,
  x,
  y,
  dual = false,
  invuln = false,
  slow = false,
  time = 0,
  activePowerups = null,
  purpleAura = false,
  purpleOvercharge = false,
  animState = null
) {
  if (invuln && Math.floor(time * 16) % 2 === 0) return;
  const offsets = dual ? [-14, 14] : [0];

  const list = Array.isArray(activePowerups)
    ? activePowerups.filter(t => POWERUP_RGB[t])
    : (activePowerups && POWERUP_RGB[activePowerups] ? [activePowerups] : []);
  if ((purpleAura || purpleOvercharge) && !list.includes('PURPLE')) {
    list.push('PURPLE');
  }

  const isStacked = list.length >= 2 && !purpleOvercharge;
  const singleType = purpleOvercharge ? 'PURPLE' : (list.length === 1 ? list[0] : null);

  // Default ship is crisp WHITE; single power-up tints to match; stacked power-ups run a moving RGB wave!
  let hullStroke = '#ffffff';
  let hullFill = 'rgba(232, 242, 255, 0.90)';
  let glowCol = '#ffffff';
  let coreStroke = '#152538';
  let wingtipLeft = null;
  let wingtipRight = null;

  if (purpleOvercharge) {
    // Blazing bright incandescent purple when primed for 2nd tap Cannon Shot!
    hullStroke = '#ffffff';
    hullFill = 'rgba(218, 128, 255, 0.96)';
    glowCol = '#f2b8ff';
    coreStroke = '#ffffff';
    wingtipLeft = '#ffffff';
    wingtipRight = '#ffffff';
  } else if (isStacked) {
    glowCol = sampleRgbWave(list, time * 0.85, 'glow', 1);
    coreStroke = '#ffffff';
    wingtipLeft = sampleRgbWave(list, time * 0.85, 'stroke', 1);
    wingtipRight = sampleRgbWave(list, time * 0.85 + 0.5, 'stroke', 1);
  } else if (singleType === 'PURPLE') {
    hullStroke = COLORS.purpleBright;
    hullFill = 'rgba(138, 36, 210, 0.80)';
    glowCol = COLORS.purple;
    coreStroke = '#ffffff';
    wingtipLeft = COLORS.purpleBright;
    wingtipRight = COLORS.purpleBright;
  } else if (singleType === 'RED') {
    hullStroke = '#ff4b6b';
    hullFill = 'rgba(205, 18, 52, 0.82)';
    glowCol = COLORS.nullRed;
    coreStroke = '#ffe4e9';
    wingtipLeft = COLORS.nullRed;
    wingtipRight = COLORS.nullRed;
  } else if (singleType === 'YELLOW') {
    hullStroke = COLORS.yellow;
    hullFill = 'rgba(225, 162, 18, 0.85)';
    glowCol = COLORS.yellow;
    coreStroke = '#fff8cf';
    wingtipLeft = COLORS.yellowOrange;
    wingtipRight = COLORS.yellowOrange;
  } else if (singleType === 'CLONE') {
    hullStroke = '#b294ff';
    hullFill = 'rgba(42, 66, 205, 0.82)';
    glowCol = COLORS.clonePurple;
    coreStroke = '#e3d6ff';
    wingtipLeft = COLORS.cloneBlue;
    wingtipRight = COLORS.clonePurple;
  } else if (singleType === 'CYAN') {
    hullStroke = COLORS.cyan;
    hullFill = 'rgba(0, 178, 224, 0.76)';
    glowCol = COLORS.cyan;
    coreStroke = '#ecffff';
    wingtipLeft = COLORS.cyan;
    wingtipRight = COLORS.cyan;
  } else if (singleType === 'PLASMA') {
    hullStroke = COLORS.centophageAcid;
    hullFill = 'rgba(78, 48, 184, 0.82)';
    glowCol = '#2dff7a';
    coreStroke = '#f2ffaa';
    wingtipLeft = COLORS.centophageAcid;
    wingtipRight = COLORS.centophageViolet;
  } else if (singleType === 'PAYLOAD') {
    hullStroke = COLORS.payloadMagenta;
    hullFill = 'rgba(38, 240, 200, 0.42)';
    glowCol = COLORS.payloadMagenta;
    coreStroke = '#ffffff';
    wingtipLeft = COLORS.payloadMagenta;
    wingtipRight = COLORS.payloadTeal;
  }

  // Pulsing Purple Aura (intensified blinding electric violet during Cannon Overcharge!)
  if (purpleAura || purpleOvercharge) {
    ctx.save();
    const pulse = purpleOvercharge
      ? (0.88 + Math.sin(time * 36) * 0.16)
      : (0.85 + Math.sin(time * 24) * 0.15);
    const auraR = (dual ? (purpleOvercharge ? 42 : 36) : (purpleOvercharge ? 32 : 26)) * pulse;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, auraR + 14);
    grad.addColorStop(0, purpleOvercharge ? 'rgba(255, 240, 255, 0.92)' : 'rgba(235, 189, 255, 0.62)');
    grad.addColorStop(0.48, purpleOvercharge ? 'rgba(222, 118, 255, 0.68)' : 'rgba(196, 77, 255, 0.34)');
    grad.addColorStop(1, 'rgba(196, 77, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, auraR + 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = purpleOvercharge ? '#ffffff' : COLORS.purpleBright;
    ctx.shadowColor = purpleOvercharge ? '#f4c4ff' : COLORS.purple;
    ctx.shadowBlur = purpleOvercharge ? 26 : 18;
    ctx.lineWidth = purpleOvercharge ? 2.8 : 2.2;
    ctx.beginPath();
    ctx.arc(x, y, auraR, time * (purpleOvercharge ? 9 : 5), time * (purpleOvercharge ? 9 : 5) + Math.PI * 1.45);
    ctx.stroke();

    ctx.strokeStyle = purpleOvercharge ? COLORS.purpleBright : COLORS.purple;
    ctx.lineWidth = purpleOvercharge ? 2.1 : 1.6;
    ctx.beginPath();
    ctx.arc(x, y, auraR * 0.76, -time * (purpleOvercharge ? 10 : 6), -time * (purpleOvercharge ? 10 : 6) + Math.PI * 1.3);
    ctx.stroke();
    ctx.restore();
  }

  for (let fi = 0; fi < offsets.length; fi++) {
    const ox = offsets[fi];
    const isWing = dual && fi === 1;
    const prismHp = animState ? (isWing ? (animState.prismShieldWing || 0) : (animState.prismShieldMain || 0)) : 0;
    const prismFlash = animState ? (isWing ? (animState.prismShieldWingFlash || 0) : (animState.prismShieldMainFlash || 0)) : 0;
    const prismIframes = animState ? (isWing ? (animState.prismShieldWingIframes || 0) : (animState.prismShieldMainIframes || 0)) : 0;
    const hasPrism = prismHp > 0 && !(prismIframes > 0 && Math.floor(time * 28) % 2 === 0);
    const prismScroll = (time * 0.29 + (isWing ? 0.05 : 0)) % 1;

    ctx.save();
    ctx.translate(x + ox, y);

    if (isStacked) {
      // Continuously scrolling diagonal RGB-keyboard wave gradient across the fighter hull
      const fillGrad = ctx.createLinearGradient(-13, -15, 13, 13);
      const strokeGrad = ctx.createLinearGradient(-13, -15, 13, 13);
      const stops = 6;
      const scroll = -time * 0.95;
      for (let s = 0; s <= stops; s++) {
        const stopPos = s / stops;
        fillGrad.addColorStop(stopPos, sampleRgbWave(list, stopPos * 0.85 + scroll, 'fill', 0.84));
        strokeGrad.addColorStop(stopPos, sampleRgbWave(list, stopPos * 0.85 + scroll, 'stroke', 1));
      }
      ctx.fillStyle = fillGrad;
      ctx.strokeStyle = strokeGrad;
    } else if (hasPrism && list.length === 0 && !purpleOvercharge) {
      // Rolling 2-hue rainbow outline + subtle restrained hull tint (zero heavy glow halo!)
      ctx.fillStyle = prismFlash > 0 ? 'rgba(255, 255, 255, 0.95)' : 'rgba(232, 242, 255, 0.90)';
      ctx.strokeStyle = buildRollingPrismRainbowFill(ctx, prismScroll, 0.16, -13, -15, 13, 13, prismFlash);
    } else {
      ctx.strokeStyle = hullStroke;
      ctx.fillStyle = hullFill;
    }

    ctx.shadowColor = (hasPrism && list.length === 0 && !purpleOvercharge) ? 'transparent' : glowCol;
    ctx.shadowBlur = (hasPrism && list.length === 0 && !purpleOvercharge) ? 0 : ((list.length > 0 || purpleAura) ? 18 : 12);
    ctx.lineWidth = hasPrism ? 2.2 : 2.0;

    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(13, 11);
    ctx.lineTo(5, 7);
    ctx.lineTo(0, 13);
    ctx.lineTo(-5, 7);
    ctx.lineTo(-13, 11);
    ctx.closePath();
    ctx.fill();

    // Soft restrained rolling rainbow sheen tint strictly inside the vector hull
    if (hasPrism && list.length === 0 && !purpleOvercharge) {
      ctx.save();
      ctx.fillStyle = buildRollingPrismRainbowFill(ctx, prismScroll, 0.08, -13, -15, 13, 13, prismFlash, 0.22);
      ctx.fill();
      ctx.restore();
    }

    ctx.stroke();

    // When stacked with a weapon power-up, add a crisp rolling rainbow outline accent
    if (hasPrism && (list.length > 0 || purpleOvercharge)) {
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = buildRollingPrismRainbowFill(ctx, prismScroll, 0.2, -13, -15, 13, 13, prismFlash);
      ctx.stroke();
      ctx.restore();
    }

    // Cockpit / energy core highlight
    ctx.strokeStyle = coreStroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 7);
    ctx.stroke();

    // Active power-up wingtip nodes
    if (wingtipLeft) {
      ctx.fillStyle = wingtipLeft;
      ctx.fillRect(-12, 6, 3, 4);
      ctx.fillStyle = wingtipRight;
      ctx.fillRect(9, 6, 3, 4);
    }

    // Rare subtle 1x3px wing-edge glitch tick when Prism Shield is active
    if (hasPrism) {
      const gt = Math.floor(time * 13 + (isWing ? 7 : 0));
      const hVal = Math.sin(gt * 127.1 + 311.7) * 43758.5453;
      if ((hVal - Math.floor(hVal)) > 0.74) {
        const side = (gt % 2 === 0) ? 1 : -1;
        const gy = -6 + (gt % 14);
        ctx.shadowBlur = 0;
        ctx.fillStyle = sampleSmoothPrismRainbow(prismScroll + 0.08, 0.35);
        ctx.fillRect(side * 12, gy, 3, 1);
      }
    }
    ctx.restore();
  }

  if (slow) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 246, 255, 0.78)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, dual ? 30 : 21, time * 3.2, time * 3.2 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Renders an autonomous Hologram Fighter Clone:
 * - For 32-BIT SATURN & ANY future PixelLab ship skin: automatically projects the
 *   equipped ship skin with live banking & blue-violet hologram scanlines!
 * - For ALPHA TEST Legacy skin: preserves the classic 0.1.2 wireframe hologram.
 */
export function drawFighterClone(ctx, cl, time = 0, skinId = 'alpha_test') {
  const skin = getAurexSkinMeta(skinId);
  if (skin.renderer !== 'ALPHA_VECTOR') {
    drawSkinMatchedFighterClone(ctx, cl, time, skin);
    return;
  }

  const flicker = cl.invulnTimer > 0 && Math.floor(time * 22) % 2 === 0;
  const flash = (cl.hitFlash || 0) > 0;

  ctx.save();
  ctx.translate(cl.x, cl.y);
  ctx.globalAlpha = flicker ? 0.42 : 0.86;

  // Holographic shield ring while invincible (1.0s break-off i-frames!)
  if (cl.invulnTimer > 0) {
    ctx.strokeStyle = '#d4c4ff';
    ctx.shadowColor = COLORS.clonePurple;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 17, time * 5, time * 5 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.scale(0.86, 0.86);
  ctx.strokeStyle = flash ? '#ffffff' : '#b794ff';
  ctx.fillStyle = flash ? 'rgba(255, 255, 255, 0.72)' : 'rgba(46, 62, 224, 0.48)';
  ctx.shadowColor = COLORS.clonePurple;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 1.9;

  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(13, 11);
  ctx.lineTo(5, 7);
  ctx.lineTo(0, 13);
  ctx.lineTo(-5, 7);
  ctx.lineTo(-13, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hologram core & blue-purple wingtip emitters
  ctx.strokeStyle = '#e8dcff';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(0, 7);
  ctx.stroke();

  ctx.fillStyle = COLORS.cloneBlue;
  ctx.fillRect(-11, 5, 3, 4);
  ctx.fillStyle = COLORS.clonePurple;
  ctx.fillRect(8, 5, 3, 4);

  // Subtle holographic scan bars across silhouette
  ctx.strokeStyle = 'rgba(214, 194, 255, 0.55)';
  ctx.lineWidth = 1;
  const sy = ((time * 26 + cl.id * 7) % 24) - 12;
  ctx.beginPath();
  ctx.moveTo(-9, sy);
  ctx.lineTo(9, sy);
  ctx.stroke();
  ctx.restore();

  // Mini 3-pip HP indicator underneath detached clones
  if (cl.detached && cl.maxHp > 0) {
    const pipW = 5;
    const gap = 2;
    const totalW = cl.maxHp * pipW + (cl.maxHp - 1) * gap;
    const sx = cl.x - totalW * 0.5;
    const sy = cl.y + 15;
    ctx.save();
    for (let k = 0; k < cl.maxHp; k++) {
      ctx.fillStyle = k < cl.hp ? '#b794ff' : 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(sx + k * (pipW + gap), sy, pipW, 2.5);
    }
    ctx.restore();
  }
}

export function drawEnemySprite(ctx, e, time = 0, overrideScale = null, enemySkinId = 'alpha_test') {
  if (!e || e.ghostOffscreen) return;
  if (e.type === 'BIT_BUG' && e.bitBugMaterializing && (e.bitBugMatProg || 0) <= 0.001) return;
  const isMasterEnforcer = e.type === 'MASTER_FLUX_ENFORCER' || e.type === 'MASTER_NULL_ENFORCER';
  const isPolymorph = e.type === 'POLYMORPH';
  const isMetamorph = e.type === 'METAMORPH';
  const isGhost = e.type === 'GHOST_PROCESS';
  const isGhostFatal = isGhost && e.ghostPhase === 2;
  const isBitBug = e.type === 'BIT_BUG';
  const isMiraiMaster = isPolymorph && !!e.miraiLegionId;
  const isMaster = isMasterEnforcer || isMiraiMaster || isMetamorph;
  const isPulsar = e.type === 'PULSAR';
  const isElite = isMaster || e.type === 'FLUX_ENFORCER' || e.type === 'NULL_ENFORCER' || isPulsar || isPolymorph || isGhost || (isBitBug && !e.isBitBugClone);
  const scale = overrideScale !== null
    ? overrideScale
    : ((isPolymorph || isMetamorph || isGhost || isBitBug) ? 1.0 : (isMasterEnforcer ? 1.45 : (isPulsar ? 1.25 : (isElite ? 1.3 : 1.0))));
  const flash = (e.hitFlash || 0) > 0;
  const infected = !!e._drawInfected || (e.infectedTimer || 0) > 0;
  const damaged = e.hp < e.maxHp;
  const skinMeta = getEnemySkinMeta(enemySkinId);
  const miraiPal = e.miraiArchetype === 'OFFENSE'
    ? MIRAI_PALETTES.OFFENSE
    : (e.miraiArchetype === 'DEFENSE' ? MIRAI_PALETTES.DEFENSE : MIRAI_PALETTES.SOLO);

  // Shared upright overlays (V1 buff indicators + mini HP bar) drawn cleanly over any enemy skin
  const drawEnemyOverlays = () => {
    if (e.bitBugMaterializing) return;
    if (overrideScale === null && (e.speedBuffed || e.hpBuffed)) {
      const buffR = isMaster ? 32 : (isElite ? 27 : 20);
      ctx.save();
      if (e.hpBuffed) {
        ctx.strokeStyle = 'rgba(255, 48, 86, 0.82)';
        ctx.shadowColor = COLORS.nullRed;
        ctx.shadowBlur = 8;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(e.x, e.y, buffR, -time * 2.2, -time * 2.2 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (e.speedBuffed) {
        ctx.strokeStyle = COLORS.cyan;
        ctx.shadowColor = COLORS.cyan;
        ctx.shadowBlur = 8;
        ctx.lineWidth = 1.6;
        const sx = buffR - 2;
        ctx.beginPath();
        ctx.moveTo(e.x - sx - 4, e.y - 4); ctx.lineTo(e.x - sx, e.y); ctx.lineTo(e.x - sx - 4, e.y + 4);
        ctx.moveTo(e.x + sx + 4, e.y - 4); ctx.lineTo(e.x + sx, e.y); ctx.lineTo(e.x + sx + 4, e.y + 4);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (overrideScale === null && (damaged || isGhostFatal || e.isChallengeElite || e.hpBuffed) && e.hp > 0) {
      const isCentophageHead = e.type === 'CENTOPHAGE' && e.isCentoidHead;
      const bw = (isMaster || isGhostFatal) ? 48 : (e.isChallengeElite ? 44 : (isElite ? 38 : (isCentophageHead ? 32 : (e.maxHp >= 2 ? 26 : 18))));
      const bx = Math.round(e.x - bw / 2);
      const by = Math.round(e.y - ((isMaster || isGhostFatal) ? 36 : (isElite ? 30 : (e.maxHp >= 2 ? 23 : 18))));
      const ratio = clamp(e.hp / e.maxHp, 0, 1);
      ctx.save();
      ctx.fillStyle = 'rgba(2, 8, 18, 0.92)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
      ctx.fillStyle = (e.type === 'NULL_ENFORCER' || e.type === 'MASTER_NULL_ENFORCER')
        ? COLORS.nullRed
        : ((e.type === 'FLUX_ENFORCER' || e.type === 'MASTER_FLUX_ENFORCER')
          ? COLORS.cyan
          : (e.type === 'GHOST_PROCESS'
            ? (isGhostFatal ? COLORS.ghostViolet : COLORS.ghostCyan)
            : (e.type === 'BIT_BUG'
              ? (e.isBitBugClone ? COLORS.bitBugInvCyan : COLORS.cipherBrightRed)
              : (e.type === 'SENTRY'
                ? COLORS.forcefieldIce
                : (e.type === 'METAMORPH'
                  ? (e.absorbedColor || COLORS.metamorphGold)
                  : (e.type === 'PULSAR'
                    ? COLORS.yellow
                    : (e.type === 'POLYMORPH'
                      ? miraiPal.hexPoly
                      : (e.type === 'BOTNET'
                        ? miraiPal.hexBot
                        : (e.type === 'CENTOPHAGE'
                          ? COLORS.centophageAcid
                          : (e.type === 'ALPHA_CENTOID'
                            ? COLORS.alphaPink
                            : (e.type === 'CENTOID' ? COLORS.centoidGreen : COLORS.gold)))))))))));
      ctx.fillRect(bx, by, Math.round(bw * ratio), 3);

      // Fatal.ERR compact label badge above HP bar!
      if (isGhostFatal) {
        const isRegen = (e.ghostRegenTimer || 0) > 0 && e.hp < e.maxHp;
        const txt = e.ghostChasing
          ? 'FATAL.ERR // LOCK'
          : (isRegen ? 'FATAL.ERR // REGEN' : 'FATAL.ERR');
        ctx.font = '400 6.8px "Silkscreen", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(6, 8, 15, 0.88)';
        const tw = Math.ceil(ctx.measureText(txt).width) + 6;
        ctx.fillRect(Math.round(e.x - tw * 0.5), by - 11, tw, 9);
        ctx.fillStyle = e.ghostChasing ? '#ffffff' : (isRegen ? COLORS.ghostViolet : COLORS.ghostCyan);
        ctx.fillText(txt, Math.round(e.x), by - 4);
      }

      // Metamorph compact live phase indicator (75% Resistance + Absorbed form!)
      if (isMetamorph && (e.resistedPowerup || e.absorbedType)) {
        const resTag = e.resistedPowerup
          ? `-75% ${e.resistedPowerup === 'STANDARD' ? 'PULSE' : e.resistedPowerup}`
          : '';
        const absTag = e.absorbedLabel ? e.absorbedLabel : '';
        const txt = resTag && absTag ? `${resTag} • ${absTag}` : (resTag || absTag);
        ctx.font = '400 6.8px "Silkscreen", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(2, 8, 18, 0.84)';
        const tw = Math.min(140, Math.ceil(ctx.measureText(txt).width) + 6);
        ctx.fillRect(Math.round(e.x - tw * 0.5), by - 11, tw, 9);
        ctx.fillStyle = e.absorbedColor || COLORS.metamorphGold;
        ctx.fillText(txt, Math.round(e.x), by - 4);
      }
      ctx.restore();
    }
  };

  // Non-Alpha skins: check installed PixelLab PNG pack first, else built-in 32-bit Nexus Fleet pixel art!
  if (skinMeta.renderer !== 'ALPHA_VECTOR') {
    let desiredClip = 'idle';
    if (e.isCentoid) {
      desiredClip = e.isCentoidHead ? 'head' : 'body';
    } else if (e.type === 'V1_ENFORCER') {
      if (e.v1Synergy === 'FLUX') desiredClip = 'synergy_flux';
      else if (e.v1Synergy === 'NULL') desiredClip = 'synergy_null';
      else if (e.hp === 1) desiredClip = 'cracked';
    } else if (damaged && e.hp <= e.maxHp * 0.5) {
      desiredClip = 'damaged';
    }
    const loadedEnemyClip = skinMeta.renderer === 'PIXELLAB_SPRITE'
      ? spriteLoader.getClip(e.type, desiredClip)
      : null;

    if (loadedEnemyClip) {
      const frameIdx = Math.floor((time + (e.animPhase || 0)) * loadedEnemyClip.fps);
      spriteLoader.drawFrame(ctx, loadedEnemyClip, frameIdx, e.x, e.y, {
        angle: e.angle || 0,
        scale: overrideScale !== null ? overrideScale : 1,
        flash
      });
    } else {
      drawSaturnEnemySprite(ctx, e, time, overrideScale);
    }
    drawEnemyOverlays();
    return;
  }

  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.angle) ctx.rotate(e.angle);
  ctx.scale(scale, scale);

  // Radiant pulsing Master-level glowing aura (strictly for Master Flux / Null Enforcers; Mirai Legion has no outline aura!)
  if (isMasterEnforcer) {
    const isMasterNull = e.type === 'MASTER_NULL_ENFORCER';
    const pulse = 0.88 + Math.sin(time * 7.5) * 0.12;
    const auraR = 29 * pulse;
    const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, auraR + 7);
    if (isMasterNull) {
      grad.addColorStop(0, 'rgba(255, 65, 100, 0.42)');
      grad.addColorStop(0.55, 'rgba(255, 30, 66, 0.22)');
      grad.addColorStop(1, 'rgba(255, 30, 66, 0)');
    } else {
      grad.addColorStop(0, 'rgba(130, 252, 255, 0.42)');
      grad.addColorStop(0.55, 'rgba(0, 246, 255, 0.22)');
      grad.addColorStop(1, 'rgba(0, 246, 255, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, auraR + 7, 0, Math.PI * 2);
    ctx.fill();

    const ringCol = isMasterNull ? COLORS.nullRed : COLORS.cyan;
    const brightRing = isMasterNull ? '#ff8aa0' : '#b2ffff';
    ctx.save();
    ctx.strokeStyle = ringCol;
    ctx.shadowColor = ringCol;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, auraR * 0.92, time * 2.4, time * 2.4 + Math.PI * 1.25);
    ctx.stroke();

    ctx.strokeStyle = brightRing;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, auraR * 0.78, -time * 3.1, -time * 3.1 + Math.PI * 1.15);
    ctx.stroke();
    ctx.restore();
  }

  if (e.type === 'DRONE') {
    const col = flash ? '#ffffff' : COLORS.cyan;
    ctx.strokeStyle = col;
    ctx.fillStyle = 'rgba(0, 24, 44, 0.9)';
    ctx.shadowColor = col;
    ctx.shadowBlur = 9;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (e.type === 'INTERCEPTOR') {
    const col = flash ? '#ffffff' : COLORS.gold;
    ctx.strokeStyle = col;
    ctx.fillStyle = 'rgba(38, 22, 4, 0.9)';
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(0, 13);
    ctx.lineTo(15, -6);
    ctx.lineTo(7, -11);
    ctx.lineTo(0, -3);
    ctx.lineTo(-7, -11);
    ctx.lineTo(-15, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (e.type === 'V1_ENFORCER') {
    const isFluxLinked = e.v1Synergy === 'FLUX';
    const isNullLinked = e.v1Synergy === 'NULL';
    const isDamagedIsolated = !isFluxLinked && !isNullLinked && e.hp <= 1.001 && e.maxHp > 1;
    const col = flash
      ? '#ffffff'
      : (isFluxLinked
        ? COLORS.cyan
        : (isNullLinked
          ? COLORS.nullRed
          : (isDamagedIsolated ? COLORS.amber : COLORS.v1Orange)));
    ctx.strokeStyle = col;
    ctx.fillStyle = isFluxLinked
      ? 'rgba(0, 32, 54, 0.94)'
      : (isNullLinked
        ? 'rgba(54, 6, 16, 0.94)'
        : (isDamagedIsolated ? 'rgba(46, 22, 4, 0.94)' : 'rgba(42, 10, 4, 0.94)'));
    ctx.shadowColor = col;
    ctx.shadowBlur = (isFluxLinked || isNullLinked) ? 18 : 12;
    ctx.lineWidth = (isFluxLinked || isNullLinked) ? 2.2 : 1.9;
    ctx.beginPath();
    ctx.moveTo(-17, -13);
    ctx.lineTo(17, -13);
    ctx.lineTo(17, 14);
    ctx.lineTo(8, 14);
    ctx.lineTo(8, -2);
    ctx.lineTo(-8, -2);
    ctx.lineTo(-8, 14);
    ctx.lineTo(-17, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillRect(-7, -9, 14, 3);

    // Cracked hull lines when isolated at 1 HP; pulsing energy aura ring when Flux/Null linked!
    if (isDamagedIsolated) {
      ctx.strokeStyle = '#ffe0a8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-11, -12); ctx.lineTo(-5, -5); ctx.lineTo(-9, 3);
      ctx.moveTo(10, -11); ctx.lineTo(6, -3); ctx.lineTo(12, 5);
      ctx.stroke();
    } else if (isFluxLinked || isNullLinked) {
      const pulse = 0.72 + Math.sin(time * 12) * 0.28;
      ctx.strokeStyle = isFluxLinked ? '#b4ffff' : '#ff9eb0';
      ctx.globalAlpha = 0.85 * pulse;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 21 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else if (e.type === 'FLUX_ENFORCER' || e.type === 'MASTER_FLUX_ENFORCER') {
    const col = flash ? '#ffffff' : COLORS.cyan;
    ctx.strokeStyle = col;
    ctx.fillStyle = isMaster ? '#061a2e' : '#040b16';
    ctx.shadowColor = col;
    ctx.shadowBlur = isMaster ? 22 : ((e.surgePulse || 0) > 0 ? 22 : 14);
    ctx.lineWidth = isMaster ? 2.2 : 2.0;
    ctx.beginPath();
    ctx.moveTo(-20, -12);
    ctx.lineTo(-10, -17);
    ctx.lineTo(10, -17);
    ctx.lineTo(20, -12);
    ctx.lineTo(18, 16);
    ctx.lineTo(9, 16);
    ctx.lineTo(7, -3);
    ctx.lineTo(-7, -3);
    ctx.lineTo(-9, 16);
    ctx.lineTo(-18, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = isMaster ? '#ffffff' : '#a8fcff';
    ctx.lineWidth = isMaster ? 1.8 : 1.4;
    ctx.beginPath();
    ctx.moveTo(-13, -9);
    ctx.lineTo(13, -9);
    ctx.stroke();
    if (isMaster) {
      // Master Enforcer [Flux] radiant crown crest
      ctx.fillStyle = '#d4ffff';
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(6, -15);
      ctx.lineTo(0, -12);
      ctx.lineTo(-6, -15);
      ctx.closePath();
      ctx.fill();
    }
  } else if (e.type === 'NULL_ENFORCER' || e.type === 'MASTER_NULL_ENFORCER') {
    const col = flash ? '#ffffff' : COLORS.nullRed;
    ctx.strokeStyle = col;
    ctx.fillStyle = isMaster ? '#24040d' : '#140308';
    ctx.shadowColor = col;
    ctx.shadowBlur = isMaster ? 24 : ((e.surgePulse || 0) > 0 ? 22 : 15);
    ctx.lineWidth = isMaster ? 2.2 : 2.0;
    ctx.beginPath();
    ctx.moveTo(-22, -8);
    ctx.lineTo(-12, -17);
    ctx.lineTo(0, -11);
    ctx.lineTo(12, -17);
    ctx.lineTo(22, -8);
    ctx.lineTo(17, 17);
    ctx.lineTo(8, 13);
    ctx.lineTo(6, -2);
    ctx.lineTo(-6, -2);
    ctx.lineTo(-8, 13);
    ctx.lineTo(-17, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 30, 66, ${0.55 + Math.sin(time * 8) * 0.35})`;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(6, -5);
    ctx.lineTo(0, -1);
    ctx.lineTo(-6, -5);
    ctx.closePath();
    ctx.fill();
    if (isMaster) {
      // Master Enforcer [Null] blazing twin horns & white-hot core
      ctx.fillStyle = '#ffe0e8';
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.lineTo(4, -12);
      ctx.lineTo(-4, -12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ff8ca2';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-12, -17); ctx.lineTo(-15, -22);
      ctx.moveTo(12, -17); ctx.lineTo(15, -22);
      ctx.stroke();
    }
  } else if (e.type === 'CENTOID') {
    // CENTOID: Shades of green + yellow-gold accents! Head faces +X along its travel angle
    const mainCol = flash ? '#ffffff' : COLORS.centoidGreen;
    const accentCol = flash ? '#ffffff' : COLORS.centoidGold;
    const legWiggle = Math.sin(time * 16 + (e.centoidOrder || 0) * 1.1) * 2.5;

    ctx.shadowColor = mainCol;
    ctx.shadowBlur = e.isCentoidHead ? 15 : 10;

    // Articulated side cyber-legs (both head & body)
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, -8); ctx.lineTo(-6 + legWiggle, -14);
    ctx.moveTo(-4, 8); ctx.lineTo(-6 - legWiggle, 14);
    ctx.moveTo(3, -8); ctx.lineTo(5 - legWiggle, -14);
    ctx.moveTo(3, 8); ctx.lineTo(5 + legWiggle, 14);
    ctx.stroke();

    if (e.isCentoidHead) {
      // Armored Centoid Head w/ twin yellow-gold pincers & glowing eyes (weak point!)
      ctx.fillStyle = '#06331a';
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(6, -11);
      ctx.lineTo(-9, -10);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-9, 10);
      ctx.lineTo(6, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden mandibles extending forward
      ctx.strokeStyle = accentCol;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(10, -6); ctx.lineTo(18, -10); ctx.lineTo(15, -3);
      ctx.moveTo(10, 6); ctx.lineTo(18, 10); ctx.lineTo(15, 3);
      ctx.stroke();

      // Glowing yellow-gold twin eyes & crown chevron
      ctx.fillStyle = accentCol;
      ctx.beginPath();
      ctx.arc(4, -5, 2.5, 0, Math.PI * 2);
      ctx.arc(4, 5, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fff5b0';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-5, -5); ctx.lineTo(0, 0); ctx.lineTo(-5, 5);
      ctx.stroke();
    } else {
      // Segmented green body carapace with darker emerald rim & yellow-gold dorsal node
      ctx.fillStyle = '#083a1f';
      ctx.strokeStyle = mainCol;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(4, -9);
      ctx.lineTo(-5, -9);
      ctx.lineTo(-10, 0);
      ctx.lineTo(-5, 9);
      ctx.lineTo(4, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = COLORS.centoidDarkGreen;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-2, -7); ctx.lineTo(-2, 7);
      ctx.stroke();

      ctx.fillStyle = accentCol;
      ctx.beginPath();
      ctx.arc(2, 0, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.type === 'ALPHA_CENTOID') {
    // ALPHA CENTOID: Dark blue, dark purple & bright pink accents!
    const hullCol = flash ? '#ffffff' : COLORS.alphaBlue;
    const purpleCol = flash ? '#ffffff' : COLORS.alphaPurple;
    const pinkCol = flash ? '#ffffff' : COLORS.alphaPink;
    const legWiggle = Math.sin(time * 19 + (e.centoidOrder || 0) * 1.2) * 2.8;

    ctx.shadowColor = pinkCol;
    ctx.shadowBlur = e.isCentoidHead ? 18 : 12;

    // Jagged dark-purple & pink energy legs
    ctx.strokeStyle = pinkCol;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3, -9); ctx.lineTo(-7 + legWiggle, -15);
    ctx.moveTo(-3, 9); ctx.lineTo(-7 - legWiggle, 15);
    ctx.moveTo(4, -9); ctx.lineTo(7 - legWiggle, -15);
    ctx.moveTo(4, 9); ctx.lineTo(7 + legWiggle, 15);
    ctx.stroke();

    if (e.isCentoidHead) {
      // Angular Alpha Crest Head with bright pink twin horns & core
      ctx.fillStyle = '#120a3a';
      ctx.strokeStyle = hullCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(7, -12);
      ctx.lineTo(-10, -11);
      ctx.lineTo(-13, 0);
      ctx.lineTo(-10, 11);
      ctx.lineTo(7, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dark-purple inner armored crest
      ctx.strokeStyle = purpleCol;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-7, -7); ctx.lineTo(8, 0); ctx.lineTo(-7, 7);
      ctx.stroke();

      // Blazing pink mandibles & glowing eyes
      ctx.strokeStyle = pinkCol;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(10, -7); ctx.lineTo(20, -11); ctx.lineTo(16, -3);
      ctx.moveTo(10, 7); ctx.lineTo(20, 11); ctx.lineTo(16, 3);
      ctx.stroke();

      ctx.fillStyle = '#ffc2ee';
      ctx.beginPath();
      ctx.arc(5, -5, 2.7, 0, Math.PI * 2);
      ctx.arc(5, 5, 2.7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Dark-blue & purple plated body with pulsing pink core
      ctx.fillStyle = '#100934';
      ctx.strokeStyle = purpleCol;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(5, -10);
      ctx.lineTo(-6, -10);
      ctx.lineTo(-11, 0);
      ctx.lineTo(-6, 10);
      ctx.lineTo(5, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = hullCol;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-5, -6); ctx.lineTo(4, -6);
      ctx.moveTo(-5, 6); ctx.lineTo(4, 6);
      ctx.stroke();

      ctx.fillStyle = pinkCol;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(0, -4);
      ctx.lineTo(-4, 0);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (e.type === 'CENTOPHAGE') {
    // MASTER CENTOPHAGE (Alpha Test Legacy Vector): Obsidian + Acid Chartreuse + Super Centoid Dark Purple!
    const acidCol = flash ? '#ffffff' : COLORS.centophageAcid;
    const purpleCol = flash ? '#ffffff' : COLORS.centophagePurple;
    const violetCol = flash ? '#ffffff' : COLORS.centophageViolet;
    const legWiggle = Math.sin(time * 22 + (e.centoidOrder || 0) * 1.15) * 2.8;

    ctx.shadowColor = acidCol;
    ctx.shadowBlur = e.isCentoidHead ? 18 : 11;

    if (!e.isCentoidTail || e.isCentoidHead) {
      // Scythe legs (acid rear + dark-purple front)
      ctx.strokeStyle = acidCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4, -9); ctx.lineTo(-7 + legWiggle, -15);
      ctx.moveTo(-4, 9); ctx.lineTo(-7 - legWiggle, 15);
      ctx.stroke();

      ctx.strokeStyle = violetCol;
      ctx.beginPath();
      ctx.moveTo(4, -9); ctx.lineTo(8 - legWiggle, -15);
      ctx.moveTo(4, 9); ctx.lineTo(8 + legWiggle, 15);
      ctx.stroke();
    }

    if (e.isCentoidHead) {
      // Horned Obsidian Overlord Battle-Helm
      ctx.fillStyle = '#12161e';
      ctx.strokeStyle = acidCol;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(7, -11);
      ctx.lineTo(-10, -11);
      ctx.lineTo(-13, 0);
      ctx.lineTo(-10, 11);
      ctx.lineTo(7, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Swept-back chartreuse crown horns
      ctx.strokeStyle = acidCol;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-8, -10); ctx.lineTo(-15, -13);
      ctx.moveTo(-8, 10); ctx.lineTo(-15, 13);
      ctx.stroke();

      // Interlocking dark-purple tipped serrated fangs
      ctx.strokeStyle = violetCol;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(10, -7); ctx.lineTo(20, -10); ctx.lineTo(16, -3);
      ctx.moveTo(10, 7); ctx.lineTo(20, 10); ctx.lineTo(16, 3);
      ctx.stroke();

      // Central crest & fierce dark-purple eyes
      ctx.fillStyle = purpleCol;
      ctx.strokeStyle = violetCol;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(1, 0); ctx.lineTo(-3, -4); ctx.lineTo(-7, 0); ctx.lineTo(-3, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = violetCol;
      ctx.beginPath();
      ctx.arc(6, -5, 2.7, 0, Math.PI * 2);
      ctx.arc(6, 5, 2.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.isCentoidTail) {
      // Harvester blade tail
      ctx.strokeStyle = acidCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-8, 0); ctx.lineTo(-17, 0);
      ctx.stroke();

      ctx.fillStyle = '#12161e';
      ctx.strokeStyle = acidCol;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(9, 0); ctx.lineTo(3, -8); ctx.lineTo(-7, -7); ctx.lineTo(-10, 0); ctx.lineTo(-7, 7); ctx.lineTo(3, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = violetCol;
      ctx.beginPath();
      ctx.arc(-1, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Chevron-plated body with acid gill slits & dark-purple (or absorbed!) core
      ctx.fillStyle = '#141822';
      ctx.strokeStyle = '#506075';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(11, 0); ctx.lineTo(5, -10); ctx.lineTo(-6, -10); ctx.lineTo(-11, 0); ctx.lineTo(-6, 10); ctx.lineTo(5, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Acid lateral gill vents
      ctx.strokeStyle = acidCol;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-7, -7); ctx.lineTo(-2, -7);
      ctx.moveTo(-7, 7); ctx.lineTo(-2, 7);
      ctx.stroke();

      ctx.fillStyle = (e.absorbedTint && e.absorbedTint.mid) ? e.absorbedTint.mid : violetCol;
      ctx.beginPath();
      ctx.moveTo(4, 0); ctx.lineTo(-1, -4); ctx.lineTo(-5, 0); ctx.lineTo(-1, 4);
      ctx.closePath();
      ctx.fill();
    }
  } else if (e.type === 'PULSAR') {
    // PULSAR: Yellow Elite-sized fighter with 2 twin lightning rods!
    const col = flash ? '#ffffff' : COLORS.yellow;
    const accent = flash ? '#ffffff' : COLORS.yellowOrange;
    ctx.strokeStyle = col;
    ctx.fillStyle = '#241802';
    ctx.shadowColor = col;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 2.0;

    // Swept angular elite fighter chassis
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(11, -9);
    ctx.lineTo(20, -2);
    ctx.lineTo(16, 11);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 14);
    ctx.lineTo(-7, 8);
    ctx.lineTo(-16, 11);
    ctx.lineTo(-20, -2);
    ctx.lineTo(-11, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Orange inner generator core
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -3);
    ctx.lineTo(0, -9);
    ctx.lineTo(10, -3);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.stroke();

    // 2 Prominent Twin Lightning Rods extending forward/downward from wings
    ctx.strokeStyle = '#fff5b5';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-12, 6); ctx.lineTo(-14, 19);
    ctx.moveTo(12, 6); ctx.lineTo(14, 19);
    ctx.stroke();

    // Conductor coils on each rod
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-16, 11); ctx.lineTo(-10, 11);
    ctx.moveTo(-17, 15); ctx.lineTo(-11, 15);
    ctx.moveTo(10, 11); ctx.lineTo(16, 11);
    ctx.moveTo(11, 15); ctx.lineTo(17, 15);
    ctx.stroke();

    // Glowing white-yellow discharge tips
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-14, 19, 2.4, 0, Math.PI * 2);
    ctx.arc(14, 19, 2.4, 0, Math.PI * 2);
    ctx.fill();

    // Animated crackling micro-arc jumping between the 2 lightning rods!
    const jig = Math.sin(time * 42 + (e.animPhase || 0)) * 3.5;
    const jig2 = Math.cos(time * 54 + (e.animPhase || 0)) * 3.0;
    ctx.strokeStyle = Math.sin(time * 30) > 0 ? '#ffffff' : COLORS.yellow;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, 19);
    ctx.lineTo(-5, 19 + jig);
    ctx.lineTo(5, 19 - jig2);
    ctx.lineTo(14, 19);
    ctx.stroke();
  } else if (e.type === 'BOTNET') {
    const col = flash ? '#ffffff' : miraiPal.hexBot;
    const coreCol = (e.state === 'BOTNET_LOCK' || e.state === 'BOTNET_BLITZ') ? '#ffffff' : miraiPal.botCore;
    ctx.strokeStyle = col;
    ctx.fillStyle = 'rgba(7, 22, 26, 0.92)';
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(12, -2);
    ctx.lineTo(8, 12);
    ctx.lineTo(3, 5);
    ctx.lineTo(0, 8);
    ctx.lineTo(-3, 5);
    ctx.lineTo(-8, 12);
    ctx.lineTo(-12, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = coreCol;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-5, 0); ctx.lineTo(5, 0);
    ctx.moveTo(-9, -6); ctx.lineTo(-13, -10);
    ctx.moveTo(9, -6); ctx.lineTo(13, -10);
    ctx.stroke();
  } else if (e.type === 'POLYMORPH') {
    const col = flash ? '#ffffff' : miraiPal.hexPoly;
    const coreCol = flash ? '#ffffff' : miraiPal.polyCore;
    const magOpen = (e.magnetPulseTimer || 0) > 0 ? 5 : (2 + Math.sin(time * 2.5 + (e.animPhase || 0)) * 2);
    ctx.strokeStyle = col;
    ctx.fillStyle = 'rgba(18, 8, 26, 0.92)';
    ctx.shadowColor = col;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 1.8;
    // Central octagonal prism core
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(12, 0); ctx.lineTo(0, 14); ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 4 floating modular wing-shards
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const ox = sx * (12 + magOpen);
      const oy = sy * (10 + magOpen * 0.7);
      ctx.strokeStyle = coreCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx * 6, sy * 5);
      ctx.lineTo(ox, oy);
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ox, oy - sy * 8);
      ctx.lineTo(ox + sx * 10, oy);
      ctx.lineTo(ox + sx * 4, oy + sy * 9);
      ctx.lineTo(ox - sx * 4, oy + sy * 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = coreCol;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (e.type === 'METAMORPH') {
    const col = flash ? '#ffffff' : COLORS.payloadTeal;
    const coreCol = flash ? '#ffffff' : (e.absorbedColor || COLORS.payloadMagenta);
    const wingOpen = 2 + Math.sin(time * 3.1 + (e.animPhase || 0)) * 3 + ((e.metamorphLockTelegraph || 0) > 0 ? 3 : 0);
    ctx.strokeStyle = col;
    ctx.fillStyle = 'rgba(7, 36, 32, 0.94)';
    ctx.shadowColor = col;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 1.8;
    // Central crowned hexagonal Signal Teal dreadnought hull
    ctx.beginPath();
    ctx.moveTo(-7, -18); ctx.lineTo(-4, -12); ctx.lineTo(4, -12); ctx.lineTo(7, -18);
    ctx.lineTo(13, -7); ctx.lineTo(11, 10); ctx.lineTo(0, 19); ctx.lineTo(-11, 10); ctx.lineTo(-13, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Brushed steel cheek trims
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#98a4bc';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-9, -6); ctx.lineTo(-9, 7);
    ctx.moveTo(9, -6); ctx.lineTo(9, 7);
    ctx.stroke();
    // Swept diamond wing-blades
    for (const sx of [-1, 1]) {
      const wx = sx * (14 + wingOpen);
      ctx.strokeStyle = coreCol;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx * 9, 0); ctx.lineTo(wx, 0);
      ctx.stroke();
      ctx.fillStyle = 'rgba(7, 36, 32, 0.94)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wx - sx * 2, -15);
      ctx.lineTo(wx + sx * 9, 0);
      ctx.lineTo(wx - sx * 2, 15);
      ctx.lineTo(wx + sx * 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Faceted adaptive Glitch Magenta prism eye
    ctx.fillStyle = coreCol;
    ctx.beginPath();
    ctx.moveTo(0, -7); ctx.lineTo(6, 0); ctx.lineTo(0, 7); ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  } else if (e.type === 'SENTRY') {
    // Alpha Vector Frost Platinum "Bastion Fang" forward-swept twin-boom fighter
    const col = flash ? '#ffffff' : COLORS.forcefieldIce;
    const shieldLit = (e.shieldProg === undefined ? 1 : e.shieldProg) > 0.1 && (e.shieldHp === undefined || e.shieldHp > 0);
    ctx.strokeStyle = col;
    ctx.fillStyle = 'rgba(22, 30, 62, 0.94)';
    ctx.shadowColor = col;
    ctx.shadowBlur = 13;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-8, -16);
    ctx.lineTo(8, -16);
    ctx.lineTo(21, -5);
    ctx.lineTo(19, 13);
    ctx.lineTo(15, 15);
    ctx.lineTo(12, 2);
    ctx.lineTo(6, 7);
    ctx.lineTo(0, 17);
    ctx.lineTo(-6, 7);
    ctx.lineTo(-12, 2);
    ctx.lineTo(-15, 15);
    ctx.lineTo(-19, 13);
    ctx.lineTo(-21, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Frost Platinum canopy & twin emitter fork lights
    ctx.fillStyle = COLORS.forcefieldRose;
    ctx.fillRect(-5, -2, 10, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -1, 4, 2);
    if (shieldLit) {
      ctx.fillStyle = COLORS.forcefieldRose;
      ctx.fillRect(-18, 12, 3, 3);
      ctx.fillRect(15, 12, 3, 3);
    }
  } else if (e.type === 'GHOST_PROCESS') {
    // Alpha Vector Obsidian Aurora Floating Glitch Skull (1st Form & distorted 2nd Form Fatal.ERR)
    const fatal = e.ghostPhase === 2 || (e.ghostTransforming || 0) > 0;
    const r = fatal ? 17 : 13;
    const tick = Math.floor(time * (fatal ? 16 : 10));
    const jit = fatal && tick % 3 === 0 ? ((tick % 2 === 0 ? 1 : -1) * 2.5) : 0;
    const strokeCol = flash ? '#ffffff' : (fatal ? COLORS.ghostViolet : COLORS.ghostCyan);
    ctx.fillStyle = '#06080f';
    ctx.strokeStyle = flash ? '#ffffff' : '#f5f8ff';
    ctx.shadowColor = strokeCol;
    ctx.shadowBlur = fatal ? 18 : 12;
    ctx.lineWidth = fatal ? 2.0 : 1.6;
    ctx.beginPath();
    ctx.arc(jit, -2, r, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(r * 0.65, r * 0.85);
    ctx.lineTo(-r * 0.65, r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Eyes
    ctx.fillStyle = COLORS.ghostCyan;
    ctx.fillRect(-r * 0.56 + jit, -r * 0.28, fatal ? 6 : 4, fatal ? 6 : 4);
    ctx.fillStyle = COLORS.ghostViolet;
    ctx.fillRect(r * 0.18 + jit, -r * 0.22, fatal ? 6 : 4, fatal ? 6 : 4);
    if (fatal) {
      const jd = 3 + Math.sin(time * 6) * 2.5;
      ctx.strokeStyle = COLORS.ghostViolet;
      ctx.strokeRect(-r * 0.52, r * 0.85 + jd, r * 1.04, 5);
    }
  } else if (e.type === 'BIT_BUG') {
    // Alpha Vector Digital Grid Crawler: compact core + 4 long skinny drafting-tool legs
    // Initial 12-HP parent: Cipher crimson/purple/blue; 2-HP divided clones: Blue/Purple/Red!
    const isClone = !!e.isBitBugClone;
    const matProg = e.bitBugMaterializing ? clamp(e.bitBugMatProg || 0, 0, 1) : 1;
    const sc = (isClone ? 0.94 : 1.0) * (e.bitBugMaterializing ? (0.75 + 0.25 * matProg) : 1.0);
    const main = flash ? '#ffffff' : (isClone ? COLORS.bitBugInvCyan : COLORS.cipherBrightRed);
    const sec = isClone ? COLORS.bitBugInvLime : COLORS.cipherDarkPurple;
    const tipCol = isClone ? COLORS.bitBugInvGold : COLORS.cipherGlint;
    const fill = isClone ? '#0b1038' : '#2a040e';
    const w = Math.sin((e.legClock || time * 5.2) * Math.PI) * 2;
    ctx.save();
    if (e.bitBugMaterializing) {
      ctx.globalAlpha = clamp(matProg * (Math.floor(time * 24) % 2 === 0 ? 1 : 0.55), 0.1, 1);
      ctx.translate(Math.round((Math.sin(time * 75 + (e.id || 0)) * (1 - matProg) * 8)), 0);
    } else if ((e.bitBugSpawnGrace || 0) > 0) {
      ctx.globalAlpha = Math.floor(time * 18) % 2 === 0 ? 0.42 : 0.92;
    }
    ctx.scale(sc, sc);
    ctx.strokeStyle = main;
    ctx.fillStyle = fill;
    ctx.shadowColor = main;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 1.25;
    // 4 long skinny double-jointed TRON 1982 drafting-tool legs keeping full ~36x30 outer span
    ctx.beginPath();
    for (const sx of [-1, 1]) {
      const sw = sx < 0 ? w : -w;
      ctx.moveTo(sx * 4, -3);
      ctx.lineTo(sx * 9, -12 + sw);
      ctx.lineTo(sx * 15, -13 + sw * 0.5);
      ctx.lineTo(sx * 18, -4 + sw);
      ctx.moveTo(sx * 4, 2);
      ctx.lineTo(sx * 12, -sw);
      ctx.lineTo(sx * 16, 7 - sw * 0.5);
      ctx.lineTo(sx * 15, 15 + sw);
    }
    ctx.stroke();
    // Small compact angular diamond carapace
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.lineTo(6, -2); ctx.lineTo(5, 4);
    ctx.lineTo(0, 6); ctx.lineTo(-5, 4); ctx.lineTo(-6, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = e.bitBugCanSplit ? (Math.sin(time * 10) > 0 ? '#ffffff' : tipCol) : sec;
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  } else if (e.type === 'WRAITH') {
    const mask = Array.isArray(e.wraithBladeMask) ? e.wraithBladeMask : [true, true, true, true];
    ctx.save();
    ctx.strokeStyle = COLORS.wraithBright;
    ctx.fillStyle = 'rgba(158, 168, 186, 0.24)';
    ctx.shadowColor = COLORS.wraithBright;
    ctx.shadowBlur = 11;
    ctx.lineWidth = 1.6;
    if (e.wraithSpinning && e.state === 'WRAITH_MELEE') {
      const ang = e.wraithSpinAngle || (time * 32);
      const pulseSpan = 0.56 + Math.sin(time * 30) * 0.12;
      for (let k = 0; k < 6; k++) {
        const a = ang + k * (Math.PI / 3);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, 27, a - pulseSpan, a);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(230, 236, 245, 0.32)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 20, a - pulseSpan * 0.72, a);
        ctx.stroke();
        ctx.strokeStyle = COLORS.wraithBright;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 27, Math.sin(a) * 27);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      // Rear stabilizer wings (always present)
      ctx.moveTo(-3, -7); ctx.lineTo(-14, -12); ctx.lineTo(-10, -5);
      ctx.moveTo(3, -7); ctx.lineTo(14, -12); ctx.lineTo(10, -5);
      // 4 detachable bladed wings
      if (mask[0]) { ctx.moveTo(-4, 2); ctx.lineTo(-28, 6); ctx.lineTo(-21, -1); ctx.closePath(); }
      if (mask[3]) { ctx.moveTo(4, 2); ctx.lineTo(28, 6); ctx.lineTo(21, -1); ctx.closePath(); }
      if (mask[1]) { ctx.moveTo(-4, -3); ctx.lineTo(-23, -6); ctx.lineTo(-17, 0); ctx.closePath(); }
      if (mask[2]) { ctx.moveTo(4, -3); ctx.lineTo(23, -6); ctx.lineTo(17, 0); ctx.closePath(); }
      ctx.stroke();
    }
    // Dragonfly fuselage & head
    ctx.beginPath();
    ctx.moveTo(0, -21); ctx.lineTo(3, -5); ctx.lineTo(6, 11);
    ctx.lineTo(0, 17); ctx.lineTo(-6, 11); ctx.lineTo(-3, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.wraithEye;
    ctx.fillRect(-4, 9, 2, 2);
    ctx.fillRect(2, 9, 2, 2);
    ctx.restore();
  } else if (e.type === 'SPOOF') {
    ctx.save();
    ctx.strokeStyle = COLORS.spoofSky;
    ctx.fillStyle = 'rgba(56, 192, 255, 0.2)';
    ctx.shadowColor = COLORS.spoofSky;
    ctx.shadowBlur = 9;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-5, -10); ctx.lineTo(0, -5); ctx.lineTo(5, -10);
    ctx.lineTo(14, 0); ctx.lineTo(0, 12); ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = COLORS.spoofHolo;
    ctx.fillRect(-2, 1, 4, 3);
    ctx.restore();
  } else if (e.type === 'LANCER') {
    ctx.save();
    ctx.strokeStyle = COLORS.lancerBronze;
    ctx.fillStyle = 'rgba(92, 110, 145, 0.28)';
    ctx.shadowColor = COLORS.lancerEmber;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-10, -13); ctx.lineTo(10, -13); ctx.lineTo(18, -2);
    ctx.lineTo(14, 8); ctx.lineTo(-14, 8); ctx.lineTo(-18, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Twin straight-down lance barrels
    ctx.strokeStyle = COLORS.lancerEmber;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-9, 5); ctx.lineTo(-9, 18);
    ctx.moveTo(9, 5); ctx.lineTo(9, 18);
    ctx.stroke();
    ctx.restore();
  }

  // Zero-Day Infected Legacy Gradient Aura + Subtle Glitch Slices
  if (infected) {
    const gPhase = ((time * 0.9) % 1 + 1) % 1;
    const r = Math.max(15, (e.hitRadius || 16) / Math.max(0.5, scale) + 3);
    const infGrad = ctx.createLinearGradient(-r, -r, r, r);
    infGrad.addColorStop(0, gPhase < 0.5 ? COLORS.payloadMagenta : COLORS.payloadTeal);
    infGrad.addColorStop(0.5, '#b85cff');
    infGrad.addColorStop(1, gPhase < 0.5 ? COLORS.payloadTeal : COLORS.payloadMagenta);
    ctx.strokeStyle = infGrad;
    ctx.shadowColor = COLORS.payloadMagenta;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    const gt = Math.floor(time * 16 + (e.id || 0) * 3.1);
    if (gt % 4 === 0) {
      const gy = ((gt * 13) % Math.round(r * 1.4)) - r * 0.7;
      ctx.fillStyle = gt % 2 === 0 ? COLORS.payloadTeal : COLORS.payloadMagenta;
      ctx.fillRect(-r * 0.8, gy, r * 1.6, 1.6);
    }
  }
  ctx.restore();

  // V1 Enforcer AOE Buff indicators (+30% Speed cyan chevrons / +33% HP crimson armor ring)
  if (overrideScale === null && (e.speedBuffed || e.hpBuffed)) {
    const buffR = isMaster ? 32 : (isElite ? 27 : 20);
    ctx.save();
    if (e.hpBuffed) {
      ctx.strokeStyle = 'rgba(255, 48, 86, 0.82)';
      ctx.shadowColor = COLORS.nullRed;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(e.x, e.y, buffR, -time * 2.2, -time * 2.2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (e.speedBuffed) {
      ctx.strokeStyle = COLORS.cyan;
      ctx.shadowColor = COLORS.cyan;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 1.6;
      const sx = buffR - 2;
      ctx.beginPath();
      ctx.moveTo(e.x - sx - 4, e.y - 4); ctx.lineTo(e.x - sx, e.y); ctx.lineTo(e.x - sx - 4, e.y + 4);
      ctx.moveTo(e.x + sx + 4, e.y - 4); ctx.lineTo(e.x + sx, e.y); ctx.lineTo(e.x + sx + 4, e.y + 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Upright Mini HP Bar above damaged enemies (crisp integer-snapped arcade bar)
  if (overrideScale === null && (damaged || e.isChallengeElite || e.hpBuffed) && e.hp > 0) {
    const bw = isMaster ? 48 : (e.isChallengeElite ? 44 : (isElite ? 38 : (e.maxHp >= 2 ? 26 : 18)));
    const bx = Math.round(e.x - bw / 2);
    const by = Math.round(e.y - (isMaster ? 36 : (isElite ? 30 : (e.maxHp >= 2 ? 23 : 18))));
    const ratio = clamp(e.hp / e.maxHp, 0, 1);
    ctx.save();
    ctx.fillStyle = 'rgba(2, 8, 18, 0.92)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
    ctx.fillStyle = (e.type === 'NULL_ENFORCER' || e.type === 'MASTER_NULL_ENFORCER')
      ? COLORS.nullRed
      : ((e.type === 'FLUX_ENFORCER' || e.type === 'MASTER_FLUX_ENFORCER')
        ? COLORS.cyan
        : (e.type === 'METAMORPH'
          ? (e.absorbedColor || COLORS.metamorphGold)
          : (e.type === 'SENTRY'
            ? COLORS.forcefieldIce
            : (e.type === 'WRAITH'
              ? COLORS.wraithBright
              : (e.type === 'SPOOF'
                ? COLORS.spoofSky
                : (e.type === 'LANCER'
                  ? COLORS.lancerBronze
                  : (e.type === 'PULSAR'
                    ? COLORS.yellow
                    : (e.type === 'POLYMORPH'
                      ? miraiPal.hexPoly
                      : (e.type === 'BOTNET'
                        ? miraiPal.hexBot
                        : (e.type === 'ALPHA_CENTOID'
                          ? COLORS.alphaPink
                          : (e.type === 'CENTOID' ? COLORS.centoidGreen : COLORS.gold)))))))))));
    ctx.fillRect(bx, by, Math.round(bw * ratio), 3);
    if (isMetamorph && (e.resistedPowerup || e.absorbedType)) {
      const resTag = e.resistedPowerup
        ? `-75% ${e.resistedPowerup === 'STANDARD' ? 'PULSE' : e.resistedPowerup}`
        : '';
      const absTag = e.absorbedLabel ? e.absorbedLabel : '';
      const txt = resTag && absTag ? `${resTag} • ${absTag}` : (resTag || absTag);
      ctx.font = '400 6.8px "Silkscreen", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(2, 8, 18, 0.84)';
      const tw = Math.min(140, Math.ceil(ctx.measureText(txt).width) + 6);
      ctx.fillRect(Math.round(e.x - tw * 0.5), by - 11, tw, 9);
      ctx.fillStyle = e.absorbedColor || COLORS.metamorphGold;
      ctx.fillText(txt, Math.round(e.x), by - 4);
    }
    ctx.restore();
  }
}

export function drawEnforcerWingSprite(ctx, ew, enemySkinId = 'alpha_test', time = 0) {
  const skinMeta = getEnemySkinMeta(enemySkinId);
  if (skinMeta.renderer !== 'ALPHA_VECTOR') {
    drawSaturnEnforcerWing(ctx, ew, time);
    return;
  }

  ctx.save();
  ctx.translate(ew.x, ew.y);
  ctx.rotate(ew.angle + Math.PI / 2);
  const isNull = ew.variant === 'NULL';
  const col = isNull ? COLORS.nullRed : COLORS.cyan;
  ctx.strokeStyle = col;
  ctx.fillStyle = isNull ? '#1b0309' : '#021726';
  ctx.shadowColor = col;
  ctx.shadowBlur = 10;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (isNull) {
    ctx.moveTo(0, -11);
    ctx.lineTo(9, 2);
    ctx.lineTo(5, 9);
    ctx.lineTo(0, 5);
    ctx.lineTo(-5, 9);
    ctx.lineTo(-9, 2);
  } else {
    ctx.moveTo(0, -11);
    ctx.lineTo(8, 9);
    ctx.lineTo(0, 4);
    ctx.lineTo(-8, 9);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders a retro Square Pixelated Power-Up Capsule (Cyan = Homing, Red = Laser, Purple = Arc Wave)
 * Built on an explicit blocky 9x9 pixel grid for crisp pixelated SZARKK arcade appeal.
 */
export function drawPixelCapsule(ctx, x, y, type, time = 0, scale = 1.0, crisp = false) {
  const isCyan = type === 'CYAN';
  const isPurple = type === 'PURPLE';
  const isYellow = type === 'YELLOW';
  const isClone = type === 'CLONE';
  const isPlasma = type === 'PLASMA';
  const isPayload = type === 'PAYLOAD';
  const isBeacon = type === 'BEACON';
  const isForcefield = type === 'FORCEFIELD';
  const isCipher = type === 'CIPHER';
  const isRazor = type === 'RAZOR';
  const isPurge = type === 'PURGE';
  const mainCol = isCyan
    ? COLORS.cyan
    : (isPurple
      ? COLORS.purple
      : (isYellow
        ? COLORS.yellow
        : (isPlasma
          ? COLORS.centophageAcid
          : (isPayload
            ? COLORS.payloadMagenta
            : (isBeacon
              ? COLORS.payloadTeal
              : (isForcefield
                ? '#9AB0FF'
                : (isCipher
                  ? COLORS.cipherRed
                  : (isRazor
                    ? COLORS.wraithJade
                    : (isPurge
                      ? COLORS.ghostIndigo
                      : (isClone ? COLORS.cloneBlue : COLORS.nullRed))))))))));
  const glowCol = isCyan
    ? '#9efcff'
    : (isPurple
      ? COLORS.purpleBright
      : (isYellow
        ? COLORS.yellowOrange
        : (isPlasma
          ? COLORS.centophageViolet
          : (isPayload
            ? COLORS.payloadTeal
            : (isBeacon
              ? COLORS.payloadMagenta
              : (isForcefield
                ? '#F5F9FF'
                : (isCipher
                  ? COLORS.cipherDarkPurple
                  : (isRazor
                    ? COLORS.wraithBright
                    : (isPurge
                      ? COLORS.ghostCyan
                      : (isClone ? COLORS.clonePurple : '#ff8ca0'))))))))));
  const fillCol = isCyan
    ? '#041d2e'
    : (isPurple
      ? '#1e0532'
      : (isYellow
        ? '#291b02'
        : (isPlasma
          ? '#160b34'
          : (isPayload
            ? '#1d071b'
            : (isBeacon
              ? '#072420'
              : (isForcefield
                ? '#0C112E'
                : (isCipher
                  ? '#1a0410'
                  : (isRazor
                    ? '#12151e'
                    : (isPurge
                      ? '#06080f'
                      : (isClone ? '#0b0c2e' : '#26040b'))))))))));
  const px = crisp ? Math.max(1, Math.round(scale)) : (2.6 * scale);
  const half = 4.5 * px;
  // Purge (Force Quit) capsule stays un-animated in its static base color!
  const pulse = isPurge ? 1.0 : (0.8 + Math.sin(time * 7) * 0.2);

  ctx.save();
  ctx.translate(crisp ? x : Math.round(x), crisp ? y : Math.round(y));
  if (crisp) {
    ctx.shadowBlur = 0;
  } else {
    ctx.shadowColor = isClone ? COLORS.clonePurple : mainCol;
    ctx.shadowBlur = 12 * pulse;
  }

  // Inner dark square fill
  ctx.fillStyle = fillCol;
  ctx.fillRect(-half + px, -half + px, px * 7, px * 7);

  // Pixelated square outer frame (notched retro corners)
  ctx.fillStyle = mainCol;
  ctx.fillRect(-half + px, -half, px * 7, px);
  ctx.fillRect(-half + px, half - px, px * 7, px);
  ctx.fillRect(-half, -half + px, px, px * 7);
  ctx.fillRect(half - px, -half + px, px, px * 7);

  // Corner accent pixels
  ctx.fillStyle = glowCol;
  ctx.fillRect(-half + px, -half + px, px, px);
  ctx.fillRect(half - 2 * px, -half + px, px, px);
  ctx.fillRect(-half + px, half - 2 * px, px, px);
  ctx.fillRect(half - 2 * px, half - 2 * px, px, px);

  // Inner pixel icon
  ctx.fillStyle = '#ffffff';
  if (isCyan) {
    // Twin Homing Missile / Lock-On Pixel Icon
    ctx.fillRect(-px * 2.5, -px * 1.5, px, px * 3);
    ctx.fillRect(px * 1.5, -px * 1.5, px, px * 3);
    ctx.fillRect(-px * 1.5, -px * 2.5, px, px);
    ctx.fillRect(px * 0.5, -px * 2.5, px, px);
    ctx.fillStyle = mainCol;
    ctx.fillRect(-px * 0.5, -px * 0.5, px, px);
  } else if (isPurple) {
    // Stacked Pixel Arc Wave Icon
    ctx.fillRect(-px * 1.5, -px * 2.5, px * 3, px);
    ctx.fillRect(-px * 2.5, -px * 1.5, px, px);
    ctx.fillRect(px * 1.5, -px * 1.5, px, px);
    ctx.fillStyle = glowCol;
    ctx.fillRect(-px * 1.5, -px * 0.5, px * 3, px);
    ctx.fillRect(-px * 2.5, px * 0.5, px, px);
    ctx.fillRect(px * 1.5, px * 0.5, px, px);
    ctx.fillStyle = mainCol;
    ctx.fillRect(-px * 0.5, px * 1.5, px, px);
  } else if (isYellow) {
    // Chain Lightning Pixel Bolt Icon (white core + orange sparks!)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px * 0.5, -px * 2.5, px, px);
    ctx.fillRect(-px * 0.5, -px * 1.5, px * 2, px);
    ctx.fillRect(-px * 1.5, -px * 0.5, px * 3, px);
    ctx.fillRect(-px * 0.5, px * 0.5, px * 2, px);
    ctx.fillRect(-px * 1.5, px * 1.5, px, px);
    ctx.fillStyle = glowCol;
    ctx.fillRect(-px * 2.5, -px * 1.5, px, px);
    ctx.fillRect(px * 1.5, px * 0.5, px, px);
  } else if (isClone) {
    // 3 Hologram Fighter Clones Pixel Trio (left, right, back)
    ctx.fillStyle = '#e5dcff';
    ctx.fillRect(-px * 2.5, -px * 1.5, px, px * 2);
    ctx.fillRect(px * 1.5, -px * 1.5, px, px * 2);
    ctx.fillRect(-px * 0.5, px * 0.5, px, px * 2);
    ctx.fillStyle = glowCol;
    ctx.fillRect(-px * 0.5, -px * 2.5, px, px * 2);
    ctx.fillRect(-px * 1.5, -px * 0.5, px, px);
    ctx.fillRect(px * 0.5, -px * 0.5, px, px);
  } else if (isPlasma) {
    // Glowing Hollow Plasma Ring Emblem (acid green ring + dark purple accents + yellow spark glints!)
    ctx.fillStyle = '#2dff7a';
    ctx.fillRect(-px * 1.5, -px * 2.5, px * 3, px);
    ctx.fillRect(-px * 1.5, px * 1.5, px * 3, px);
    ctx.fillRect(-px * 2.5, -px * 1.5, px, px * 3);
    ctx.fillRect(px * 1.5, -px * 1.5, px, px * 3);
    ctx.fillStyle = '#f2ffaa';
    ctx.fillRect(-px * 0.5, -px * 2.5, px, px);
    ctx.fillRect(-px * 0.5, px * 1.5, px, px);
    ctx.fillStyle = COLORS.yellow;
    ctx.fillRect(-px * 2.5, -px * 2.5, px, px);
    ctx.fillRect(px * 1.5, px * 1.5, px, px);
    ctx.fillStyle = COLORS.centophagePurple;
    ctx.fillRect(-px * 0.5, -px * 0.5, px, px);
  } else if (isPayload) {
    // Zero-Day Payload Glyph (Palette A: Glitch Magenta diamond core + Signal Teal virus prongs + white glitch bar!)
    ctx.fillStyle = COLORS.payloadTeal;
    ctx.fillRect(-px * 2.5, -px * 2.5, px, px);
    ctx.fillRect(px * 1.5, -px * 2.5, px, px);
    ctx.fillRect(-px * 2.5, px * 1.5, px, px);
    ctx.fillRect(px * 1.5, px * 1.5, px, px);
    ctx.fillRect(-px * 0.5, -px * 2.5, px, px * 5);
    ctx.fillStyle = COLORS.payloadMagenta;
    ctx.fillRect(-px * 1.5, -px * 1.5, px * 3, px * 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-px * 1.5, -px * 0.5, px * 3, px);
  } else if (isBeacon) {
    // Beacon 3 — Monolith Diamond Emblem (Flipped Solo Polymorph: Signal Teal frame/tips + Glitch Magenta diamond core!)
    ctx.fillStyle = COLORS.payloadTeal;
    ctx.fillRect(-px * 0.5, -px * 2.5, px, px);
    ctx.fillRect(-px * 0.5, px * 1.5, px, px);
    ctx.fillRect(-px * 2.5, -px * 0.5, px, px);
    ctx.fillRect(px * 1.5, -px * 0.5, px, px);
    ctx.fillStyle = COLORS.payloadMagenta;
    ctx.fillRect(-px * 1.5, -px * 1.5, px * 3, px * 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-px * 0.5, -px * 0.5, px, px);
  } else if (isForcefield) {
    // Capsule B — Curved 3-Panel Aegis Dome protecting mini ship core (Frost Platinum!)
    const dot = (gx, gy, col) => {
      ctx.fillStyle = col;
      ctx.fillRect((gx - 0.5) * px, (gy - 0.5) * px, px, px);
    };
    const W = '#F5F9FF';
    const B = '#8EA4FF';
    const D = '#4B5FD9';
    const R = '#FF6488';
    // Front white bulkhead panel (top arc)
    dot(-1, -2, W); dot(0, -2, W); dot(1, -2, W);
    // Left & right canted periwinkle flank panels
    dot(-2, -1, B); dot(-2, 0, B); dot(-2, 1, D);
    dot(2, -1, B);  dot(2, 0, B);  dot(2, 1, D);
    // Mini protected ship core centered inside dome
    dot(0, 0, W);
    dot(0, 1, R);
  } else if (isCipher) {
    // Cipher Capsule (Bit Render) — Dark-red, crimson, dark-purple & dark-blue cross "X" slash emblem!
    const dot = (gx, gy, col) => {
      ctx.fillStyle = col;
      ctx.fillRect((gx - 0.5) * px, (gy - 0.5) * px, px, px);
    };
    dot(-2, -2, COLORS.cipherDarkBlue); dot(2, -2, COLORS.cipherDarkPurple);
    dot(-2, 2, COLORS.cipherDarkPurple); dot(2, 2, COLORS.cipherDarkBlue);
    dot(-2, -1, COLORS.cipherDarkRed); dot(2, 1, COLORS.cipherDarkRed);
    dot(-1, -1, COLORS.cipherBrightRed); dot(1, -1, COLORS.cipherBrightRed);
    dot(-1, 1, COLORS.cipherBrightRed); dot(1, 1, COLORS.cipherBrightRed);
    dot(-2, -2, COLORS.cipherRed); dot(2, 2, COLORS.cipherRed);
    dot(2, -2, COLORS.cipherRed); dot(-2, 2, COLORS.cipherRed);
    dot(0, -2, COLORS.cipherDarkPurple); dot(0, 2, COLORS.cipherDarkBlue);
    dot(0, 0, '#ffffff');
  } else if (isRazor) {
    // Razor Capsule (Wing Blades) — Phantom-jade & razor-chrome symmetrical quad winged blades emblem!
    const dot = (gx, gy, col) => {
      ctx.fillStyle = col;
      ctx.fillRect((gx - 0.5) * px, (gy - 0.5) * px, px, px);
    };
    const J = COLORS.wraithJade;
    const B = COLORS.wraithBright;
    const W = '#ffffff';
    // Upper swept wing blades
    dot(-2, -2, W); dot(-1, -1, B); dot(1, -1, B); dot(2, -2, W);
    dot(-2, -1, J); dot(2, -1, J);
    // Lower swept wing blades
    dot(-2, 1, J); dot(-1, 1, B); dot(1, 1, B); dot(2, 1, J);
    dot(-2, 2, B); dot(2, 2, B);
    // Center fuselage core with ruby emitter pip
    dot(0, -1, COLORS.wraithEye); dot(0, 0, W); dot(0, 1, J);
  } else if (isPurge) {
    // Purge Capsule (Force Quit) — Obsidian Aurora mini pixel skull / termination glyph!
    const dot = (gx, gy, col) => {
      ctx.fillStyle = col;
      ctx.fillRect((gx - 0.5) * px, (gy - 0.5) * px, px, px);
    };
    const W = '#f5f8ff';
    const C = COLORS.ghostCyan;
    const V = COLORS.ghostViolet;
    const B = COLORS.ghostBlue;
    // Skull brow & cheeks
    dot(-1, -2, W); dot(0, -2, W); dot(1, -2, W);
    dot(-2, -1, C); dot(0, -1, W); dot(2, -1, V);
    dot(-2, 0, W);  dot(0, 0, B);  dot(2, 0, W);
    // Glowing eye sockets
    dot(-1, -1, '#06080f'); dot(1, -1, '#06080f');
    dot(-1, 0, C); dot(1, 0, V);
    // Teeth / jaw
    dot(-1, 1, W); dot(0, 1, '#06080f'); dot(1, 1, W);
    dot(-1, 2, B); dot(0, 2, W); dot(1, 2, V);
  } else {
    // Continuous Vertical Laser Beam Pixel Icon
    if (crisp) {
      ctx.fillRect(-px * 0.5, -px * 2.5, px, px * 5);
      ctx.fillStyle = glowCol;
      ctx.fillRect(-px * 1.5, -px * 1.5, px, px * 3);
      ctx.fillRect(px * 0.5, -px * 1.5, px, px * 3);
    } else {
      ctx.fillRect(-px * 0.5, -px * 3, px, px * 6);
      ctx.fillStyle = glowCol;
      ctx.fillRect(-px * 1.5, -px * 2, px, px * 4);
      ctx.fillRect(px * 0.5, -px * 2, px, px * 4);
    }
  }
  ctx.restore();
}

/**
 * Renders the V1 Enforcer's Arcade-style Tractor Beam cone with animated shimmer bands.
 */
export function drawTractorBeam(ctx, boss, time = 0, capturing = false) {
  const topY = boss.y + 12;
  const botY = LOGICAL_H - 18;
  const topHalfW = 14;
  const botHalfW = 54;
  const pulse = 0.78 + Math.sin(time * (capturing ? 18 : 10)) * 0.22;

  ctx.save();
  // Translucent cone body
  const coneGrad = ctx.createLinearGradient(0, topY, 0, botY);
  if (capturing) {
    coneGrad.addColorStop(0, `rgba(0, 255, 196, ${0.46 * pulse})`);
    coneGrad.addColorStop(0.55, `rgba(0, 246, 255, ${0.34 * pulse})`);
    coneGrad.addColorStop(1, `rgba(255, 70, 110, ${0.28 * pulse})`);
  } else {
    coneGrad.addColorStop(0, `rgba(0, 246, 255, ${0.4 * pulse})`);
    coneGrad.addColorStop(0.55, `rgba(0, 255, 170, ${0.26 * pulse})`);
    coneGrad.addColorStop(1, `rgba(0, 246, 255, ${0.14 * pulse})`);
  }

  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(boss.x - topHalfW, topY);
  ctx.lineTo(boss.x + topHalfW, topY);
  ctx.lineTo(boss.x + botHalfW, botY);
  ctx.lineTo(boss.x - botHalfW, botY);
  ctx.closePath();
  ctx.fill();

  // Glowing outer edge lines
  const edgeCol = capturing ? COLORS.emerald : COLORS.cyan;
  ctx.strokeStyle = edgeCol;
  ctx.shadowColor = edgeCol;
  ctx.shadowBlur = 14;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(boss.x - topHalfW, topY);
  ctx.lineTo(boss.x - botHalfW, botY);
  ctx.moveTo(boss.x + topHalfW, topY);
  ctx.lineTo(boss.x + botHalfW, botY);
  ctx.stroke();

  // Animated descending/oscillating wave bands inside the cone
  const bandCount = 8;
  const spanY = botY - topY;
  for (let i = 0; i < bandCount; i++) {
    const phase = ((i / bandCount) + time * (capturing ? 0.95 : 0.65)) % 1;
    const bandY = topY + phase * spanY;
    const hw = topHalfW + (botHalfW - topHalfW) * phase;
    const alpha = Math.sin(phase * Math.PI) * 0.85;
    ctx.strokeStyle = i % 2 === 0
      ? `rgba(0, 255, 185, ${alpha})`
      : `rgba(0, 246, 255, ${alpha})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(boss.x - hw + 3, bandY);
    ctx.lineTo(boss.x + hw - 3, bandY);
    ctx.stroke();
  }

  // Bottom capture zone target ring at player altitude
  const ringY = LOGICAL_H - 54;
  const ringPhase = (ringY - topY) / spanY;
  const ringHalfW = topHalfW + (botHalfW - topHalfW) * ringPhase;
  ctx.strokeStyle = capturing ? 'rgba(255, 90, 120, 0.85)' : 'rgba(0, 255, 170, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(boss.x, ringY, ringHalfW * 0.88, 7, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}
