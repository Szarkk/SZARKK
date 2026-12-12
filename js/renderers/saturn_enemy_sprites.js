/* =========================================================================
   32-BIT PIXEL-ART ENEMY FLEET RENDERER (FULL NEXUS LINEUP)
   Hand-crafted 32-bit Sega Saturn pixel-art designs for every enemy & wing:
   - Drone, Interceptor, V1 Enforcer (+ Flux/Null synergy & cracked state)
   - Elite Enforcer [Flux], Elite Enforcer [Null]
   - Master Enforcer [Flux], Master Enforcer [Null]
   - Centoid (head & body), Alpha Centoid (head & body)
   - Pulsar (twin lightning rods + live pixel electric arc)
   - Enforcer Wings (Flux Cyan & Null Crimson)
   ========================================================================= */

import { COLORS, MIRAI_PALETTES, SATURN_PALETTE } from '../config.js';
import { clamp } from '../utils.js';

// Neutral brushed steel / gunmetal mechanical trim ramp for 32-bit armor depth
const STEEL = ['#0B0E16', '#2B3242', '#5A657C', '#98A4BC', '#DDE5F2'];
// Deep indigo / violet / blazing pink ramp for Alpha Centoid
const ALPHA_RAMP = ['#0E0829', '#251766', '#4E30B8', '#8D5CFF', '#FF5AD4'];
// Palette A Zero-Day Infected flowing gradient stops (Glitch Magenta <-> Violet <-> Signal Teal)
const INFECTED_STOPS = [
  [255, 59, 154],
  [184, 92, 255],
  [38, 240, 200]
];

const SCRATCH_SZ = 96;
const SCRATCH_HALF = 48;
let _enemyCanvas = null;
let _enemyCtx = null;
let _infRimCanvas = null;
let _infRimCtx = null;

function ensureEnemyScratch() {
  if (_enemyCtx) return true;
  if (typeof document === 'undefined') return false;
  _enemyCanvas = document.createElement('canvas');
  _enemyCanvas.width = SCRATCH_SZ;
  _enemyCanvas.height = SCRATCH_SZ;
  _enemyCtx = _enemyCanvas.getContext('2d');
  _enemyCtx.imageSmoothingEnabled = false;

  _infRimCanvas = document.createElement('canvas');
  _infRimCanvas.width = SCRATCH_SZ;
  _infRimCanvas.height = SCRATCH_SZ;
  _infRimCtx = _infRimCanvas.getContext('2d');
  _infRimCtx.imageSmoothingEnabled = false;
  return true;
}

function getEnemyMiraiPalette(e) {
  if (e && e.miraiArchetype === 'OFFENSE') return MIRAI_PALETTES.OFFENSE;
  if (e && e.miraiArchetype === 'DEFENSE') return MIRAI_PALETTES.DEFENSE;
  return MIRAI_PALETTES.SOLO;
}

function buildInfectedGradient(ctx, time, x0, y0, x1, y1) {
  const scroll = -time * 0.85;
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  const n = INFECTED_STOPS.length;
  for (let s = 0; s <= 6; s++) {
    const pos = s / 6;
    const wrapped = (((pos * 0.92 + scroll) % 1) + 1) % 1;
    const scaled = wrapped * n;
    const i0 = Math.floor(scaled) % n;
    const i1 = (i0 + 1) % n;
    const u = (1 - Math.cos((scaled - Math.floor(scaled)) * Math.PI)) * 0.5;
    const c0 = INFECTED_STOPS[i0];
    const c1 = INFECTED_STOPS[i1];
    g.addColorStop(
      pos,
      `rgb(${Math.round(c0[0] + (c1[0] - c0[0]) * u)}, ${Math.round(c0[1] + (c1[1] - c0[1]) * u)}, ${Math.round(c0[2] + (c1[2] - c0[2]) * u)})`
    );
  }
  return g;
}

function makePx(ctx, cx, cy) {
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  return (rx, ry, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(ox + rx, oy + ry, w, h);
  };
}

function drawPixelOrbitRing(ctx, cx, cy, radius, color, time, speed, dots) {
  ctx.fillStyle = color;
  const rx = Math.round(cx);
  const ry = Math.round(cy);
  for (let i = 0; i < dots; i++) {
    if (i % 2 === 1) continue;
    const a = time * speed + (i / dots) * Math.PI * 2;
    const dx = Math.round(rx + Math.cos(a) * radius);
    const dy = Math.round(ry + Math.sin(a) * radius);
    ctx.fillRect(dx - 1, dy - 1, 2, 2);
  }
}

/* -------------------------------------------------------------------------
   1. DRONE (Tier 1 Scout — Sculpted Cyan/Steel Diamond Reconnaissance Unit)
   ------------------------------------------------------------------------- */
function drawDrone32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const [f0, f1, f2, f3, f4] = SATURN_PALETTE.flux;
  const [g0, g1, g2, g3] = STEEL;
  const pulse = Math.floor(time * 8 + (e.animPhase || 0)) % 2 === 0;

  // Rear thruster micro-sparks
  const thr = Math.floor(time * 14 + (e.animPhase || 0)) % 2;
  px(-2, -13 - thr, 1, 2 + thr, f3);
  px(1, -13 - thr, 1, 2 + thr, f3);

  // 1px dark silhouette outline
  px(-2, -12, 4, 2, g0);
  px(-5, -10, 10, 3, g0);
  px(-9, -7, 18, 4, g0);
  px(-13, -3, 26, 6, g0);
  px(-9, 3, 18, 4, g0);
  px(-5, 7, 10, 3, g0);
  px(-2, 10, 4, 2, g0);

  // Outer swept dark-steel flank fins
  px(-12, -2, 4, 4, g2);
  px(-11, -1, 3, 2, g3);
  px(8, -2, 4, 4, g2);
  px(8, -1, 3, 2, g3);

  // Armored diamond hull (layered cyan metallic bevels)
  px(-8, -6, 16, 12, f1);
  px(-6, -8, 12, 16, f2);
  px(-4, -10, 8, 20, f2);
  px(-2, -11, 4, 22, f3);

  // Upper bright beveled shoulder plates
  px(-7, -5, 5, 4, f3);
  px(2, -5, 5, 4, f3);
  px(-4, -9, 8, 2, f3);
  px(-2, -10, 4, 2, f4);

  // Lower dark recessed armor facets
  px(-7, 2, 5, 3, f0);
  px(2, 2, 5, 3, f0);
  px(-3, 7, 6, 2, f1);

  // Central ocular core housing & pulsing eye
  px(-4, -4, 8, 8, g0);
  px(-3, -3, 6, 6, g1);
  px(-2, -2, 4, 4, pulse ? f4 : f3);
  px(-1, -1, 2, 2, '#ffffff');
}

/* -------------------------------------------------------------------------
   2. INTERCEPTOR (Tier 1 Striker — Forward-Swept Gold/Gunmetal Predator)
   ------------------------------------------------------------------------- */
function drawInterceptor32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const [p0, p1, p2, p3, p4] = SATURN_PALETTE.pulsar;
  const [g0, g1, g2, g3] = STEEL;
  const thr = Math.floor(time * 16 + (e.animPhase || 0)) % 3;

  // Twin dorsal exhaust flames (flying downward, jets point up)
  px(-7, -14 - thr, 2, 3 + thr, p3);
  px(-7, -13, 2, 1, '#ffffff');
  px(5, -14 - thr, 2, 3 + thr, p3);
  px(5, -13, 2, 1, '#ffffff');

  // Crisp outer dark outline
  px(-9, -12, 5, 4, g0);
  px(4, -12, 5, 4, g0);
  px(-15, -8, 30, 8, g0);
  px(-13, 0, 26, 5, g0);
  px(-7, 5, 14, 5, g0);
  px(-3, 10, 6, 4, g0);

  // Swept wing cannons & armored golden wings
  px(-14, -7, 6, 6, p2);
  px(-13, -7, 4, 3, p3);
  px(-14, -2, 4, 3, g2); // wingtip gun pod
  px(-13, 1, 2, 2, p4);  // muzzle glint

  px(8, -7, 6, 6, p2);
  px(9, -7, 4, 3, p3);
  px(10, -2, 4, 3, g2);
  px(11, 1, 2, 2, p4);

  // Shoulder thruster cowlings
  px(-8, -11, 3, 4, g2);
  px(-7, -11, 2, 2, g3);
  px(5, -11, 3, 4, g2);
  px(5, -11, 2, 2, g3);

  // Main arrow fuselage body (gold & burnished bronze bevels)
  px(-9, -5, 18, 9, p1);
  px(-7, -4, 14, 9, p2);
  px(-5, -2, 10, 9, p3);
  px(-2, 4, 4, 9, p3);
  px(-1, 7, 2, 6, p4);

  // Dark steel cockpit slit & spine detail
  px(-3, -4, 6, 2, g0);
  px(-2, -1, 4, 5, g0);
  px(-1, 0, 2, 3, '#ff4769'); // crimson predator optic
  px(-1, 0, 1, 1, '#ffffff');
}

/* -------------------------------------------------------------------------
   3. V1 ENFORCER (Tier 2 U-Claw Tractor Boss + Flux/Null Synergy & Cracks)
   ------------------------------------------------------------------------- */
function drawV1Enforcer32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const isFlux = e.v1Synergy === 'FLUX';
  const isNull = e.v1Synergy === 'NULL';
  const isCracked = !isFlux && !isNull && e.hp <= 1.001 && e.maxHp > 1;
  const ramp = isFlux
    ? SATURN_PALETTE.flux
    : (isNull ? SATURN_PALETTE.null : (isCracked ? SATURN_PALETTE.pulsar : SATURN_PALETTE.v1));
  const [r0, r1, r2, r3, r4] = ramp;
  const [g0, g1, g2, g3, g4] = STEEL;

  // Pulsing pixel synergy halo when linked to Flux or Null Elite/Master!
  if (isFlux || isNull) {
    drawPixelOrbitRing(ctx, cx, cy, 22, isFlux ? SATURN_PALETTE.flux[3] : SATURN_PALETTE.null[3], time, 5.5, 20);
  }

  // Outer silhouette outline (iconic heavy U-claw hull)
  px(-18, -14, 36, 13, g0);
  px(-18, -1, 11, 16, g0);
  px(7, -1, 11, 16, g0);

  // Upper armored bridge chassis
  px(-17, -13, 34, 11, r1);
  px(-15, -13, 30, 8, r2);
  px(-13, -12, 26, 5, r3);
  // Brushed steel shoulder corner plates
  px(-17, -13, 4, 6, g2);
  px(-16, -12, 2, 4, g3);
  px(13, -13, 4, 6, g2);
  px(14, -12, 2, 4, g3);

  // Twin forward armored U-Claw arms
  px(-17, -2, 9, 16, r1);
  px(-16, -2, 7, 14, r2);
  px(-15, 0, 4, 11, r3);
  px(-17, 11, 9, 3, g2); // steel clamp tip
  px(-15, 12, 5, 2, g4);

  px(8, -2, 9, 16, r1);
  px(9, -2, 7, 14, r2);
  px(11, 0, 4, 11, r3);
  px(8, 11, 9, 3, g2);
  px(10, 12, 5, 2, g4);

  // Inner tractor bay emitter rails (glowing inside the U-gap)
  const beamGlow = (Math.floor(time * 10) % 2 === 0) ? r4 : r3;
  px(-8, 1, 1, 10, beamGlow);
  px(7, 1, 1, 10, beamGlow);
  px(-7, -2, 14, 2, g2);
  px(-5, -1, 10, 1, beamGlow);

  // Glowing bridge command visor bar
  px(-9, -10, 18, 5, g0);
  px(-8, -9, 16, 3, r3);
  px(-6, -9, 12, 2, r4);
  px(-3, -9, 6, 1, '#ffffff');

  // Cracked battle damage pixels when isolated at 1 HP
  if (isCracked) {
    px(-11, -12, 2, 3, g0);
    px(-9, -9, 2, 3, g0);
    px(-10, -6, 2, 4, g0);
    px(9, -11, 2, 3, g0);
    px(7, -8, 2, 3, g0);
    px(10, -5, 2, 4, g0);
    if (Math.floor(time * 14) % 2 === 0) {
      px(-10, -8, 2, 2, '#ffffff');
      px(8, -7, 2, 2, '#ffe44d');
    }
  }
}

/* -------------------------------------------------------------------------
   4 & 5. ELITE & MASTER ENFORCER [FLUX] (Armored Cyan Cruisers / Dreadnought)
   ------------------------------------------------------------------------- */
function drawFluxEnforcer32(ctx, cx, cy, e, time, isMaster) {
  const px = makePx(ctx, cx, cy);
  const [f0, f1, f2, f3, f4] = SATURN_PALETTE.flux;
  const [g0, g1, g2, g3, g4] = STEEL;
  const surge = (e.surgePulse || 0) > 0;

  if (isMaster) {
    // Master radiant cyan aura + counter-rotating pixel rings
    const pulse = 0.90 + Math.sin(time * 7.5) * 0.10;
    const auraR = Math.round(33 * pulse);
    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, auraR + 6);
    grad.addColorStop(0, 'rgba(130, 252, 255, 0.36)');
    grad.addColorStop(0.55, 'rgba(0, 246, 255, 0.16)');
    grad.addColorStop(1, 'rgba(0, 246, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawPixelOrbitRing(ctx, cx, cy, auraR - 2, f3, time, 2.4, 24);
    drawPixelOrbitRing(ctx, cx, cy, auraR - 7, f4, time, -3.2, 18);
  }

  const w = isMaster ? 26 : 21;
  const armW = isMaster ? 10 : 8;
  const topY = isMaster ? -22 : -18;
  const botY = isMaster ? 21 : 17;

  // Crisp outer 1px dark silhouette
  px(-w + 8, topY, (w - 8) * 2, 5, g0);
  px(-w, topY + 4, w * 2, 14, g0);
  px(-w + 2, -4, armW + 2, botY + 5, g0);
  px(w - armW - 4, -4, armW + 2, botY + 5, g0);

  // Dark metallic cruiser chassis + beveled cyan shoulder armor
  px(-w + 1, topY + 5, w * 2 - 2, 12, g1);
  px(-w + 9, topY + 1, (w - 9) * 2, 6, f1);
  px(-w + 3, topY + 5, w * 2 - 6, 9, f1);
  px(-w + 5, topY + 3, w * 2 - 10, 7, f2);
  px(-w + 8, topY + 2, w * 2 - 16, 4, f3);

  // Titanium/silver heavy pauldron wing plates
  px(-w + 1, topY + 6, 5, 9, g2);
  px(-w + 2, topY + 7, 3, 7, isMaster ? g4 : g3);
  px(w - 6, topY + 6, 5, 9, g2);
  px(w - 5, topY + 7, 3, 7, isMaster ? g4 : g3);

  // Twin armored forward mandibles / thread launchers
  px(-w + 3, -3, armW, botY + 3, f1);
  px(-w + 4, -2, armW - 2, botY + 1, f2);
  px(-w + 5, 0, armW - 4, botY - 3, f3);
  px(-w + 3, botY - 4, armW, 3, g2);
  px(-w + 4, botY - 3, armW - 2, 2, f4);

  px(w - armW - 3, -3, armW, botY + 3, f1);
  px(w - armW - 2, -2, armW - 2, botY + 1, f2);
  px(w - armW - 1, 0, armW - 4, botY - 3, f3);
  px(w - armW - 3, botY - 4, armW, 3, g2);
  px(w - armW - 2, botY - 3, armW - 2, 2, f4);

  // Central bridge armor & glowing Flux plasma conduit strip
  const coreCol = (surge || Math.floor(time * 8) % 2 === 0) ? '#ffffff' : f4;
  px(-12, topY + 8, 24, 6, g0);
  px(-11, topY + 9, 22, 4, f2);
  px(-10, topY + 10, 20, 2, coreCol);
  // Secondary inner reactor core
  px(-4, -5, 8, 5, g0);
  px(-3, -4, 6, 3, f3);
  px(-2, -3, 4, 1, '#ffffff');

  // Master Sovereign Crown Crest (blazing diamond crest atop the dreadnought!)
  if (isMaster) {
    px(-2, topY - 7, 4, 2, g0);
    px(-5, topY - 5, 10, 3, g0);
    px(-7, topY - 2, 14, 4, g0);
    px(-6, topY - 2, 12, 3, f3);
    px(-4, topY - 4, 8, 4, f4);
    px(-2, topY - 6, 4, 5, '#ffffff');
    // Extra white-cyan dorsal trim fins
    px(-15, topY + 2, 4, 2, f4);
    px(11, topY + 2, 4, 2, f4);
  }
}

/* -------------------------------------------------------------------------
   6 & 7. ELITE & MASTER ENFORCER [NULL] (Horned Crimson Cruisers / Tyrant)
   ------------------------------------------------------------------------- */
function drawNullEnforcer32(ctx, cx, cy, e, time, isMaster) {
  const px = makePx(ctx, cx, cy);
  const [n0, n1, n2, n3, n4] = SATURN_PALETTE.null;
  const [g0, g1, g2, g3, g4] = STEEL;
  const corePulse = Math.floor(time * 9) % 2 === 0;

  if (isMaster) {
    const pulse = 0.90 + Math.sin(time * 7.5) * 0.10;
    const auraR = Math.round(34 * pulse);
    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, auraR + 6);
    grad.addColorStop(0, 'rgba(255, 65, 100, 0.38)');
    grad.addColorStop(0.55, 'rgba(255, 30, 66, 0.16)');
    grad.addColorStop(1, 'rgba(255, 30, 66, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawPixelOrbitRing(ctx, cx, cy, auraR - 2, n3, time, 2.5, 24);
    drawPixelOrbitRing(ctx, cx, cy, auraR - 7, n4, time, -3.3, 18);
  }

  const w = isMaster ? 27 : 22;
  const armW = isMaster ? 10 : 8;
  const topY = isMaster ? -20 : -16;
  const botY = isMaster ? 22 : 18;

  // Jagged horned outer silhouette
  px(-16, topY - 4, 8, 5, g0);
  px(8, topY - 4, 8, 5, g0);
  px(-w, topY + 2, w * 2, 13, g0);
  px(-w + 3, -3, armW + 2, botY + 4, g0);
  px(w - armW - 5, -3, armW + 2, botY + 4, g0);

  // Twin armored shoulder horns
  px(-15, topY - 3, 6, 5, n2);
  px(-14, topY - 3, 4, 3, n3);
  px(9, topY - 3, 6, 5, n2);
  px(10, topY - 3, 4, 3, n3);

  // Main obsidian-crimson jagged wing chassis
  px(-w + 1, topY + 3, w * 2 - 2, 11, n0);
  px(-w + 3, topY + 3, w * 2 - 6, 9, n1);
  px(-w + 5, topY + 4, w * 2 - 10, 6, n2);
  // Angular gunmetal wing blades
  px(-w + 1, topY + 5, 5, 7, g1);
  px(-w + 2, topY + 6, 3, 5, g3);
  px(w - 6, topY + 5, 5, 7, g1);
  px(w - 5, topY + 6, 3, 5, g3);

  // Twin jagged forward fangs
  px(-w + 4, -2, armW, botY + 2, n1);
  px(-w + 5, -1, armW - 2, botY - 1, n2);
  px(-w + 6, 2, armW - 4, botY - 6, n3);
  px(-w + 4, botY - 3, armW - 1, 3, g2);
  px(-w + 5, botY - 1, armW - 3, 2, n4);

  px(w - armW - 4, -2, armW, botY + 2, n1);
  px(w - armW - 3, -1, armW - 2, botY - 1, n2);
  px(w - armW - 2, 2, armW - 4, botY - 6, n3);
  px(w - armW - 3, botY - 3, armW - 1, 3, g2);
  px(w - armW - 2, botY - 1, armW - 3, 2, n4);

  // Pulsing crimson diamond core in chest
  px(-6, topY + 5, 12, 10, g0);
  px(-5, topY + 6, 10, 8, n1);
  px(-4, topY + 7, 8, 6, n3);
  px(-2, topY + 8, 4, 4, corePulse ? '#ffffff' : n4);
  px(-1, topY + 9, 2, 2, '#ffffff');

  // Master Sovereign Twin Blazing Horns + Central White-Hot Crown Spike!
  if (isMaster) {
    // Extended twin crimson-pink horns
    px(-18, topY - 9, 4, 6, g0);
    px(-17, topY - 8, 2, 5, n4);
    px(-17, topY - 8, 1, 2, '#ffffff');
    px(14, topY - 9, 4, 6, g0);
    px(15, topY - 8, 2, 5, n4);
    px(16, topY - 8, 1, 2, '#ffffff');
    // Central radiant spear crest
    px(-3, topY - 7, 6, 7, g0);
    px(-2, topY - 6, 4, 6, n3);
    px(-1, topY - 6, 2, 5, '#ffffff');
    // Bright metallic shoulder ribs
    px(-w + 2, topY + 4, 3, 2, g4);
    px(w - 5, topY + 4, 3, 2, g4);
  }
}

/* -------------------------------------------------------------------------
   8. CENTOID (Tier 2 Segmented Emerald/Gold Bio-Mech Serpent, faces +X)
   ------------------------------------------------------------------------- */
function drawCentoid32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const [c0, c1, c2, c3, c4] = SATURN_PALETTE.centoid;
  const [y0, , y2, y3, y4] = SATURN_PALETTE.pulsar;
  const [g0] = STEEL;
  const step = Math.round(Math.sin(time * 16 + (e.centoidOrder || 0) * 1.1) * 2);

  // Scuttling golden articulated pixel legs (top & bottom flanks)
  px(-5 + step, -14, 2, 5, y3);
  px(-5 + step, -14, 2, 1, y4);
  px(2 - step, -14, 2, 5, y3);
  px(2 - step, -14, 2, 1, y4);

  px(-5 - step, 9, 2, 5, y3);
  px(-5 - step, 13, 2, 1, y4);
  px(2 + step, 9, 2, 5, y3);
  px(2 + step, 13, 2, 1, y4);

  if (e.isCentoidHead) {
    // Twin golden serrated pixel mandibles reaching forward (+X)
    px(10, -9, 6, 3, y0);
    px(11, -8, 6, 2, y3);
    px(15, -7, 3, 2, y4);
    px(10, 6, 6, 3, y0);
    px(11, 6, 6, 2, y3);
    px(15, 5, 3, 2, y4);

    // Armored emerald head carapace
    px(-12, -10, 22, 20, g0);
    px(-10, -11, 17, 22, g0);
    px(9, -7, 5, 14, g0);

    px(-11, -9, 20, 18, c1);
    px(-9, -10, 15, 20, c2);
    px(-6, -8, 13, 16, c3);
    px(6, -6, 6, 12, c2);
    px(8, -4, 4, 8, c3);

    // Dorsal emerald highlight ridge & gold V-chevron
    px(-8, -3, 12, 6, c1);
    px(-5, -4, 2, 2, y3);
    px(-3, -2, 2, 4, y4);
    px(-5, 2, 2, 2, y3);

    // Glowing yellow-gold twin compound eyes
    px(3, -7, 4, 4, y0);
    px(4, -6, 3, 3, y3);
    px(5, -6, 2, 2, '#ffffff');

    px(3, 3, 4, 4, y0);
    px(4, 3, 3, 3, y3);
    px(5, 4, 2, 2, '#ffffff');
  } else {
    // Segmented emerald armored body ring
    px(-10, -9, 20, 18, g0);
    px(-8, -10, 16, 20, g0);

    px(-9, -8, 18, 16, c1);
    px(-7, -9, 14, 18, c2);
    px(-5, -7, 10, 14, c3);
    // Dark green armored joint rib
    px(-3, -8, 2, 16, c0);
    // Glowing golden dorsal power node
    px(0, -3, 5, 6, y0);
    px(1, -2, 3, 4, y3);
    px(2, -1, 2, 2, y4);
    // Specular chitin glint
    px(-6, -7, 2, 3, c4);
  }
}

/* -------------------------------------------------------------------------
   9. ALPHA CENTOID (Tier 3 Elite Indigo/Violet/Pink Serpent, faces +X)
   ------------------------------------------------------------------------- */
function drawAlphaCentoid32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const [a0, a1, a2, a3, pink] = ALPHA_RAMP;
  const [g0, , , g3] = STEEL;
  const step = Math.round(Math.sin(time * 19 + (e.centoidOrder || 0) * 1.2) * 2.5);

  // Jagged neon-pink & violet plasma legs
  px(-5 + step, -15, 2, 6, pink);
  px(-4 + step, -15, 1, 2, '#ffffff');
  px(3 - step, -15, 2, 6, pink);
  px(4 - step, -15, 1, 2, '#ffffff');

  px(-5 - step, 9, 2, 6, pink);
  px(-4 - step, 13, 1, 2, '#ffffff');
  px(3 + step, 9, 2, 6, pink);
  px(4 + step, 13, 1, 2, '#ffffff');

  if (e.isCentoidHead) {
    // Blazing twin hot-pink horned mandibles
    px(10, -10, 8, 3, a0);
    px(11, -9, 8, 2, pink);
    px(16, -8, 4, 2, '#ffc8f0');
    px(10, 7, 8, 3, a0);
    px(11, 7, 8, 2, pink);
    px(16, 6, 4, 2, '#ffc8f0');

    // Heavy angular void-indigo & electric-violet armored head
    px(-13, -11, 24, 22, g0);
    px(-10, -12, 18, 24, g0);
    px(10, -8, 6, 16, g0);

    px(-12, -10, 22, 20, a1);
    px(-9, -11, 16, 22, a2);
    px(-6, -9, 14, 18, a3);
    px(8, -6, 6, 12, a2);
    px(10, -4, 4, 8, a3);

    // Armored dark-indigo inner crest & pink core jewel
    px(-8, -6, 12, 12, a1);
    px(-6, -4, 4, 8, a2);
    px(-2, -3, 5, 6, pink);
    px(-1, -1, 3, 2, '#ffffff');

    // Luminous twin bright-pink Alpha eyes
    px(4, -7, 4, 4, a0);
    px(5, -6, 3, 3, pink);
    px(6, -6, 2, 2, '#ffffff');

    px(4, 3, 4, 4, a0);
    px(5, 3, 3, 3, pink);
    px(6, 4, 2, 2, '#ffffff');
  } else {
    // Deep indigo & electric violet plated body with pulsing pink crystal core
    px(-11, -10, 22, 20, g0);
    px(-8, -11, 16, 22, g0);

    px(-10, -9, 20, 18, a1);
    px(-7, -10, 14, 20, a2);
    px(-5, -8, 10, 16, a3);
    // Steel side ribs
    px(-6, -7, 9, 2, g3);
    px(-6, 5, 9, 2, g3);
    // Pulsing hot-pink diamond plasma core
    px(-4, -4, 8, 8, a0);
    px(-3, -3, 6, 6, pink);
    px(-1, -1, 2, 2, '#ffffff');
  }
}

/* -------------------------------------------------------------------------
   9b. MASTER CENTOPHAGE (Tier 4 Master — Overlord Graft, Obsidian/Acid/Dark Purple)
       Same size as Centoid/Super Centoid! Replaces crimson with Super Centoid dark purple.
   ------------------------------------------------------------------------- */
function drawCentophage32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const o = '#07090d';
  const [a0, a1, a2, a3] = ['#12161e', '#1e2530', '#313c4b', '#506075'];
  const [v0, v1, v2, v3] = ['#2e4700', '#69a600', '#ccff00', '#edff8f'];
  // Dark purple straight from Super/Alpha Centoid's ALPHA_RAMP!
  const [p0, p1, p2, p3] = ALPHA_RAMP;
  const cl1 = '#b8f000';
  const cl2 = '#f4ffaa';
  const isHead = !!e.isCentoidHead;
  const isTail = !!e.isCentoidTail && !isHead;
  const ord = e.centoidOrder || 0;
  const step = Math.round(Math.sin(time * 22 + ord * 1.15) * 2.5);
  const pulse = Math.floor(time * 10 + ord) % 2 === 0;

  // Angular scythe-blade legs (chartreuse rear blade + dark-purple front scythe!)
  if (!isTail) {
    for (const dir of [-1, 1]) {
      const s1 = dir < 0 ? step : -step;
      const yOut = dir < 0 ? -15 : 9;
      const bladeY = dir < 0 ? -15 : 13;
      px(-5 + s1, yOut, 4, 6, o);
      px(-4 + s1, yOut + (dir < 0 ? 1 : 0), 2, 5, a3);
      px(-2 + s1, bladeY, 4, 2, cl1);
      px(1 + s1, bladeY, 2, 2, cl2);

      px(3 - s1, yOut, 3, 6, o);
      px(4 - s1, yOut + (dir < 0 ? 1 : 0), 2, 5, a3);
      px(5 - s1, bladeY, 3, 2, p2); // Super Centoid dark-purple front scythe edge
      px(6 - s1, bladeY, 1, 2, p3);
    }
  }

  if (isHead) {
    // Interlocking serrated fangs (+10..+20) tipped in Super Centoid dark purple
    px(10, -10, 9, 4, o);
    px(11, -9, 8, 2, a3);
    px(17, -8, 3, 3, p2);
    px(18, -8, 2, 2, p3);
    px(13, -6, 2, 2, v2);

    px(10, 6, 9, 4, o);
    px(11, 7, 8, 2, a3);
    px(17, 5, 3, 3, p2);
    px(18, 6, 2, 2, p3);
    px(13, 4, 2, 2, v2);

    // Swept-back Master acid-chartreuse crown horns
    px(-14, -12, 7, 4, o);
    px(-13, -11, 6, 2, v2);
    px(-14, -11, 2, 2, v3);
    px(-14, 8, 7, 4, o);
    px(-13, 9, 6, 2, v2);
    px(-14, 9, 2, 2, v3);

    // Heavy angular obsidian battle-helm carapace
    px(-12, -11, 23, 22, o);
    px(-9, -12, 17, 24, o);
    px(10, -7, 5, 14, o);

    px(-11, -10, 21, 20, a0);
    px(-8, -11, 15, 22, a1);
    px(-5, -9, 13, 18, a2);
    px(8, -5, 5, 10, a2);
    // Beveled crown armor plates
    px(-9, -8, 12, 3, a3);
    px(-9, 5, 12, 3, a3);

    // Central glowing Master crest diamond (acid surround + dark-purple core!)
    px(-7, -4, 10, 8, o);
    px(-6, -3, 8, 6, v1);
    px(-4, -2, 5, 4, pulse ? v3 : v2);
    px(-3, -2, 4, 4, p1);
    px(-2, -1, 3, 2, p2);
    px(-1, -1, 1, 2, p3);

    // Sharp fierce slanting Super-Centoid dark-purple Master eyes
    px(3, -8, 6, 4, o);
    px(4, -7, 5, 2, p1);
    px(5, -7, 4, 2, p2);
    px(6, -6, 3, 2, p3);
    px(8, -6, 1, 1, '#d8c4ff');

    px(3, 4, 6, 4, o);
    px(4, 5, 5, 2, p1);
    px(5, 5, 4, 2, p2);
    px(6, 4, 3, 2, p3);
    px(8, 5, 1, 1, '#d8c4ff');
  } else if (isTail) {
    // Serrated harvester blade tail with dark-purple core
    px(-17, -3, 9, 6, o);
    px(-16, -2, 8, 4, a3);
    px(-17, -1, 6, 2, v2);
    px(-14, -1, 3, 2, v3);

    px(-9, -8, 17, 16, o);
    px(-8, -7, 15, 14, a0);
    px(-6, -6, 11, 12, a1);
    px(-4, -4, 8, 8, a2);
    px(-3, -2, 6, 4, p1);
    px(-2, -2, 5, 4, p2);
    px(-1, -1, 2, 2, p3);
  } else {
    const graft = e.absorbedTint || null;
    // Chevron-plated sovereign armor with twin lateral chartreuse gill vents
    px(-11, -10, 22, 20, o);
    px(-8, -11, 16, 22, o);

    px(-10, -9, 20, 18, a0);
    px(-7, -10, 14, 20, a1);
    px(-5, -8, 11, 16, a2);

    // Sharp forward-pointing obsidian chevron ridge
    px(-2, -9, 3, 18, a3);
    px(1, -6, 2, 12, a3);
    px(3, -3, 2, 6, a3);

    // Lateral acid gill vents
    px(-8, -8, 5, 3, o);
    px(-7, -7, 4, 2, pulse ? v3 : v2);
    px(-8, 5, 5, 3, o);
    px(-7, 5, 4, 2, pulse ? v3 : v2);

    // Central core: stolen entity tint wrapped in acid veins, or pulsing dark-purple Master conduit!
    px(-5, -4, 8, 8, o);
    if (graft) {
      px(-4, -3, 6, 6, graft.mid);
      px(-2, -2, 3, 4, graft.bright);
      px(-5, -1, 2, 2, v2);
      px(2, -1, 2, 2, v2);
    } else {
      px(-4, -3, 6, 6, p0);
      px(-4, -3, 6, 6, p1);
      px(-3, -2, 4, 4, p2);
      px(-2, -1, 3, 2, pulse ? p3 : p2);
      px(-1, -1, 1, 2, pulse ? '#d8c4ff' : p3);
    }
  }
}

/* -------------------------------------------------------------------------
   10. PULSAR (Tier 3 Elite Gold/Yellow Fighter + Twin Tesla Lightning Rods!)
   ------------------------------------------------------------------------- */
function drawPulsar32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const [p0, p1, p2, p3, p4] = SATURN_PALETTE.pulsar;
  const [g0, g1, g2, g3, g4] = STEEL;
  const ox = Math.round(cx);
  const oy = Math.round(cy);

  // Outer swept elite silhouette
  px(-12, -16, 24, 5, g0);
  px(-20, -11, 40, 11, g0);
  px(-23, -4, 46, 11, g0);
  px(-18, 7, 36, 7, g0);
  px(-6, 11, 12, 6, g0);

  // Outer swept armored golden-yellow wings + dark gunmetal shoulder trim
  px(-22, -3, 10, 9, p1);
  px(-21, -2, 8, 7, p2);
  px(-19, -2, 6, 4, p3);
  px(-22, -3, 4, 4, g2);
  px(-21, -2, 2, 2, g3);

  px(12, -3, 10, 9, p1);
  px(13, -2, 8, 7, p2);
  px(13, -2, 6, 4, p3);
  px(18, -3, 4, 4, g2);
  px(19, -2, 2, 2, g3);

  // Central angular generator chassis
  px(-11, -15, 22, 26, p1);
  px(-14, -10, 28, 19, p2);
  px(-10, -13, 20, 21, p3);
  px(-5, 11, 10, 5, p2);
  px(-3, 12, 6, 4, p3);
  px(-1, 14, 2, 2, p4);

  // Pulsing orange-gold hexagonal dynamo core
  const coreBright = Math.floor(time * 12) % 2 === 0;
  px(-7, -8, 14, 12, g0);
  px(-6, -7, 12, 10, p1);
  px(-5, -6, 10, 8, p2);
  px(-3, -4, 6, 4, coreBright ? '#ffffff' : p4);
  px(-2, -3, 4, 2, '#ffffff');

  // 2 Prominent Twin Tesla Lightning Rods extending forward (+Y) from wings
  // Left rod
  px(-17, 7, 6, 14, g0);
  px(-16, 7, 4, 13, g2);
  px(-15, 7, 2, 13, g4);
  px(-18, 10, 8, 2, p2); // conductor coil 1
  px(-18, 14, 8, 2, p2); // conductor coil 2
  px(-17, 10, 6, 1, p3);
  px(-17, 14, 6, 1, p3);
  // Left discharge orb
  px(-17, 19, 6, 5, p3);
  px(-16, 20, 4, 3, '#ffffff');

  // Right rod
  px(11, 7, 6, 14, g0);
  px(12, 7, 4, 13, g2);
  px(13, 7, 2, 13, g4);
  px(10, 10, 8, 2, p2);
  px(10, 14, 8, 2, p2);
  px(11, 10, 6, 1, p3);
  px(11, 14, 6, 1, p3);
  // Right discharge orb
  px(11, 19, 6, 5, p3);
  px(12, 20, 4, 3, '#ffffff');

  // Live crackling 32-bit pixel lightning arc jumping between the two Tesla tips!
  const j1 = Math.round(Math.sin(time * 38 + (e.animPhase || 0)) * 3);
  const j2 = Math.round(Math.cos(time * 52 + (e.animPhase || 0)) * 3);
  const arcCol = Math.floor(time * 24) % 2 === 0 ? '#ffffff' : COLORS.yellow;
  const pts = [
    [-12, 21],
    [-6, 21 + j1],
    [0, 21 - j2],
    [6, 21 + j1],
    [12, 21]
  ];
  ctx.fillStyle = arcCol;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let s = 0; s <= steps; s++) {
      const t = steps > 0 ? s / steps : 0;
      const ax = ox + Math.round(x0 + (x1 - x0) * t);
      const ay = oy + Math.round(y0 + (y1 - y0) * t);
      ctx.fillRect(ax, ay, 2, 2);
    }
  }
}

/* -------------------------------------------------------------------------
   10b. BOTNET (Sector 02+ Normal — Corrupted Drone-Sized Blitz Striker)
        Solo = Palette A, Mirai Offense = Palette C, Mirai Defense = Palette B
   ------------------------------------------------------------------------- */
function drawBotnet32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const pal = getEnemyMiraiPalette(e);
  const [b0, b1, b2, b3, b4] = pal.bot;
  const [g0, g1, g2] = STEEL;
  const locked = e.state === 'BOTNET_LOCK' || e.state === 'BOTNET_BLITZ';
  const glitch = Math.floor(time * 14 + (e.animPhase || 0) * 5) % 7 === 0 ? 1 : 0;
  const pulse = Math.floor(time * 10 + (e.animPhase || 0) * 3) % 2 === 0;

  // Rear glitch thruster sparks (-Y)
  const thr = Math.floor(time * 18 + (e.animPhase || 0)) % 3;
  px(-3, -13 - thr, 2, 2 + thr, locked ? pal.botCore : b3);
  px(1, -13 - thr, 2, 2 + thr, locked ? pal.botCore : b3);

  // Crisp dark silhouette (split-armor diamond + twin forward blitz prongs)
  px(-5, -11, 10, 3, g0);
  px(-10, -8, 20, 4, g0);
  px(-13, -4, 26, 7, g0);
  px(-11, 3, 22, 5, g0);
  px(-10, 7, 5, 6, g0);
  px(5, 7, 5, 6, g0);
  px(-3, 7, 6, 3, g0);

  // Glitch shoulder antennae barbs
  px(-12 - glitch, -9, 3, 2, pal.botCore);
  px(9 + glitch, -9, 3, 2, pal.botCore);
  px(-10, -7, 2, 2, g2);
  px(8, -7, 2, 2, g2);

  // Dark carbon corrupted chassis base
  px(-9, -7, 18, 14, g1);
  px(-12, -3, 24, 5, g1);

  // Split left & right infected armor plates
  px(-11, -3, 6, 5, b1);
  px(-10, -4, 5, 4, b2);
  px(-9, -6, 5, 3, b3);
  px(-4, -10, 8, 3, b2);
  px(-3, -10, 6, 2, b3);

  px(5, -3, 6, 5, b1);
  px(5, -4, 5, 4, b2);
  px(4, -6, 5, 3, b3);

  // Corrupted malware seam glow running across split hull
  px(-11, 0, 5, 1, locked ? '#ffffff' : pal.botCore);
  px(6, 0, 5, 1, locked ? '#ffffff' : pal.botCore);

  // Twin forward blitz ramming tusks (+Y)
  px(-9, 6, 3, 6, g2);
  px(-8, 8, 2, 4, b3);
  px(-7, 10, 1, 2, locked ? '#ffffff' : b4);
  px(6, 6, 3, 6, g2);
  px(6, 8, 2, 4, b3);
  px(6, 10, 1, 2, locked ? '#ffffff' : b4);

  // Central horizontal malware lock-on visor
  px(-6, -3, 12, 7, g0);
  px(-5, -2, 10, 5, b0);
  px(-4, -1, 8, 3, locked ? '#ffffff' : pal.botCore);
  px(-2 + (glitch ? 1 : 0), -1, 4, 2, locked ? pal.botCore : (pulse ? '#ffffff' : pal.poly[4]));
  px(-7, -6, 2, 1, b4);
  px(5, -6, 2, 1, b4);
}

/* -------------------------------------------------------------------------
   10c. POLYMORPH (Sector 03+ Elite / Sector 05+ Mirai Legion Master Core)
        Master-Enforcer-sized (~52x46px) shifting 4-shard modular prism engine
        Solo = Palette A, Mirai Offense = Palette C, Mirai Defense = Palette B
   ------------------------------------------------------------------------- */
function drawPolymorph32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const pal = getEnemyMiraiPalette(e);
  const [p0, p1, p2, p3, p4] = pal.poly;
  const [b0, b1, b2] = pal.bot;
  const [g0, g1, g2, g3, g4] = STEEL;

  const magActive = (e.magnetPulseTimer || 0) > 0;
  const openAmount = magActive
    ? 1.0
    : (e.miraiArchetype === 'DEFENSE'
      ? 0.22 + 0.12 * Math.sin(time * 2.2 + (e.animPhase || 0))
      : 0.42 + 0.34 * Math.sin(time * 2.6 + (e.animPhase || 0)));
  const spread = Math.round(openAmount * 5);
  const pulse = Math.floor(time * 10 + (e.animPhase || 0) * 3) % 2 === 0;
  const pOff = Math.round(Math.sin(time * 3.5 + (e.animPhase || 0)));

  // Energy conduits linking central core to the 4 floating armor wing-shards
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (const [sx, sy] of corners) {
    const steps = 6 + spread;
    for (let k = 2; k <= steps; k++) {
      const lx = Math.round(sx * (4 + k * 1.4));
      const ly = Math.round(sy * (3 + k * 1.1));
      px(lx, ly, 2, 2, (k + Math.floor(time * 14)) % 3 === 0 ? '#ffffff' : pal.polyCore);
    }
  }

  // 4 floating articulated prism wing-shards
  for (const [sx, sy] of corners) {
    const bx = sx * (12 + spread);
    const by = sy * (9 + Math.round(spread * 0.7));
    const spx = (dx, dy, w, h, col) => {
      const rx = sx > 0 ? bx + dx : bx - dx - w;
      const ry = sy > 0 ? by + dy : by - dy - h;
      px(rx, ry, w, h, col);
    };
    spx(-4, -5, 13, 12, g0);
    spx(4, -3, 7, 10, g0);
    spx(-2, 5, 9, 5, g0);

    spx(-3, -4, 11, 10, g1);
    spx(-2, -3, 9, 8, p1);
    spx(-1, -3, 7, 5, p2);
    spx(1, -2, 5, 3, p3);

    spx(5, -2, 5, 7, g2);
    spx(6, -1, 3, 5, g4);

    spx(-3, -2, 3, 4, b1);
    spx(-3, -1, 2, 2, (magActive || pulse) ? '#ffffff' : pal.polyCore);

    spx(0, 6, 5, 3, p3);
    spx(2, 7, 3, 2, p4);
  }

  // Dorsal & ventral prism stabilizer spikes
  const vOff = Math.round(spread * 0.3);
  px(-4, -21 - vOff, 8, 7, g0);
  px(-3, -20 - vOff, 6, 5, p2);
  px(-2, -19 - vOff, 4, 4, p3);
  px(-1, -20 - vOff, 2, 3, '#ffffff');

  px(-4, 14 + vOff, 8, 7, g0);
  px(-3, 15 + vOff, 6, 5, g2);
  px(-2, 16 + vOff, 4, 4, pal.polyCore);
  px(-1, 17 + vOff, 2, 2, '#ffffff');

  // Central octagonal prism engine core
  px(-10, -13, 20, 26, g0);
  px(-13, -10, 26, 20, g0);
  px(-12, -9, 24, 18, g1);
  px(-9, -12, 18, 24, g1);

  px(-10, -8, 20, 16, p0);
  px(-8, -10, 16, 20, p1);
  px(-7, -8, 14, 16, p2);
  px(-5, -9, 10, 5, p3);
  px(-3, -10, 6, 2, p4);

  // Chrome lateral cross-braces
  px(-11, -2, 4, 4, g3);
  px(7, -2, 4, 4, g3);
  px(-10, -1, 2, 2, g4);
  px(8, -1, 2, 2, g4);

  // Shifting Zero-Day eye / magnetic corruption reactor
  px(-6, -6, 12, 12, g0);
  px(-5, -5, 10, 10, b0);
  px(-4, -4, 8, 8, b2);
  px(-3, -3, 6, 6, pal.polyCore);
  px(-2 + pOff, -2, 4, 4, p3);
  px(-1 + pOff, -1, 2, 2, '#ffffff');
}

/* -------------------------------------------------------------------------
   10d. METAMORPH (Sector 09+ Master — Adaptive 36-HP Evolution Prism)
        Flipped Solo Polymorph palette: Signal Teal main armor + Brushed Steel
        plates + Glitch Magenta secondary/core accents (100% pixel-symmetric!).
        (Saved Palette A "Obsidian Aurora" stops retained below for upcoming enemy!)
   ------------------------------------------------------------------------- */
export const OBSIDIAN_AURORA_STOPS = [
  [77, 255, 246],  // #4dfff6 Aurora Cyan
  [33, 166, 255],  // #21a6ff Electric Blue
  [108, 92, 255],  // #6c5cff Cyber Indigo
  [180, 107, 255]  // #b46bff Aurora Violet
];

export function sampleObsidianAuroraGradient(t) {
  const n = OBSIDIAN_AURORA_STOPS.length;
  const u = ((t % 1) + 1) % 1;
  const scaled = u * n;
  const i0 = Math.floor(scaled) % n;
  const i1 = (i0 + 1) % n;
  const f = scaled - Math.floor(scaled);
  const a = OBSIDIAN_AURORA_STOPS[i0];
  const b = OBSIDIAN_AURORA_STOPS[i1];
  const r = Math.round(a[0] + (b[0] - a[0]) * f);
  const g = Math.round(a[1] + (b[1] - a[1]) * f);
  const bl = Math.round(a[2] + (b[2] - a[2]) * f);
  return `rgb(${r},${g},${bl})`;
}

function getMetamorphResistColor(src) {
  if (src === 'CYAN') return COLORS.cyan;
  if (src === 'RED') return COLORS.nullRed;
  if (src === 'PURPLE') return COLORS.purpleBright;
  if (src === 'YELLOW') return COLORS.yellow;
  if (src === 'CLONE') return COLORS.clonePurple;
  if (src === 'PLASMA') return COLORS.centophageAcid;
  if (src === 'PAYLOAD') return COLORS.payloadMagenta;
  if (src === 'BEACON') return COLORS.beaconEmerald;
  if (src === 'CIPHER') return COLORS.cipherBrightRed;
  return '#ffffff';
}

function drawMetamorph32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const [g0, g1, g2, g3, g4] = STEEL;
  // Exact flipped Solo Polymorph palette: Signal Teal main + Glitch Magenta accents!
  const [t0, t1, t2, t3, t4] = MIRAI_PALETTES.SOLO.bot;   // ['#072420', '#0D574C', '#129E88', '#26F0C8', '#C8FFF3']
  const [m0, m1, m2, m3, m4] = MIRAI_PALETTES.SOLO.poly;  // ['#2D0821', '#7A114B', '#D41C73', '#FF3B9A', '#FFC4E4']
  const absorbHint = e.absorbedColor || null;
  const resCol = e.resistedPowerup ? getMetamorphResistColor(e.resistedPowerup) : null;
  const locking = (e.metamorphLockTelegraph || 0) > 0;
  const morphPhase = time * 3.1 + (e.animPhase || 0);
  const wingSlide = Math.round((0.5 + 0.5 * Math.sin(morphPhase)) * 3.5) + (locking ? 2 : 0);
  const pulse = Math.floor(time * 10 + (e.animPhase || 0) * 3) % 2 === 0;
  const tetherTick = Math.floor(time * 14);

  // Exact symmetric horizontal mirror helper around x = 0 ([d, d+w-1] <-> [-d-w, -d-1])
  const symPx = (sx, dist, dy, w, h, col) => {
    const rx = sx > 0 ? dist : (-dist - w);
    px(rx, dy, w, h, col);
  };

  // 1) Twin swept adaptive diamond-blade wing arms (100% left-right mirrored!)
  for (const sx of [-1, 1]) {
    const wx = 13 + wingSlide;
    const spx = (dx, dy, w, h, col) => symPx(sx, wx + dx, dy, w, h, col);

    // Symmetric Glitch Magenta energy tether links bridging core <-> wing blade (identical blink on BOTH sides!)
    for (let k = 0; k < 5; k++) {
      const dist = Math.round(7 + k * 2.0);
      const isBlink = (k + tetherTick) % 3 === 0;
      symPx(sx, dist, -1, 2, 2, isBlink ? '#ffffff' : (absorbHint || m3));
    }

    // Crisp 1px dark silhouette perimeter (same weight as Enforcers & Solo Polymorph)
    spx(-2, -16, 6, 6, g0);
    spx(0, -12, 9, 10, g0);
    spx(2, -4, 10, 9, g0);
    spx(0, 4, 9, 9, g0);
    spx(-2, 11, 6, 6, g0);

    // Signal Teal main wing armor strictly 1px inset inside the outline
    spx(-1, -15, 4, 5, t1);
    spx(1, -11, 7, 8, t0);
    spx(3, -3, 8, 8, t1);
    spx(1, 5, 7, 7, t0);
    spx(-1, 11, 4, 5, t1);

    spx(1, -10, 6, 6, t2);
    spx(3, -2, 7, 6, t2);
    spx(1, 5, 6, 6, t1);

    // Bright Signal Teal leading blade ridges + brushed steel accents
    spx(0, -14, 3, 3, t3);
    spx(1, -14, 2, 1, t4);
    spx(3, -10, 4, 2, t3);
    spx(5, -2, 5, 3, t3);
    spx(7, -1, 3, 1, t4);
    spx(3, 6, 4, 2, t2);
    spx(0, 12, 3, 2, g3);

    // Inner vertical Glitch Magenta energy slit (symmetric on both wings!)
    spx(1, -5, 2, 2, locking ? '#ffffff' : m4);
    spx(1, -3, 2, 6, locking ? '#ffffff' : (absorbHint || m3));
    spx(1, 3, 2, 2, locking ? '#ffffff' : m2);
    spx(0, 14, 2, 2, absorbHint || m3);
  }

  // 2) Twin crowned dorsal horns (-Y, mirrored via symPx!) & ventral lock-on muzzle (+Y)
  for (const sx of [-1, 1]) {
    symPx(sx, 4, -20, 5, 7, g0);
    symPx(sx, 5, -19, 3, 6, t2);
    symPx(sx, 5, -19, 2, 4, t3);
    symPx(sx, 6, -19, 1, 2, t4);
  }

  px(-5, 13, 10, 8, g0);
  px(-4, 13, 8, 7, g1);
  px(-4, 14, 8, 4, t1);
  px(-3, 15, 6, 4, locking ? '#ffffff' : (absorbHint || m3));
  px(-1, 17, 2, 3, '#ffffff');

  // 3) Central faceted hexagonal Signal Teal dreadnought hull (centered at x = 0)
  px(-9, -15, 18, 30, g0);
  px(-12, -11, 24, 22, g0);
  px(-14, -7, 28, 14, g0);

  px(-8, -14, 16, 28, t0);
  px(-11, -10, 22, 20, t0);
  px(-13, -6, 26, 12, t1);

  px(-10, -9, 20, 18, t1);
  px(-7, -13, 14, 26, t2);
  px(-12, -5, 24, 10, t2);

  // Signal Teal bright crown crest & brushed steel cheek braces (100% mirrored!)
  px(-7, -13, 14, 3, t3);
  px(-5, -13, 10, 2, t4);
  px(-3, -14, 6, 1, '#ffffff');

  for (const sx of [-1, 1]) {
    symPx(sx, 7, -7, 4, 14, g2);
    symPx(sx, 8, -6, 2, 12, g3);
    symPx(sx, 9, -5, 1, 5, g4);
  }

  px(-6, 9, 12, 3, t1);
  px(-4, 10, 8, 2, absorbHint || m3);

  // 4) Central Adaptive Glitch Magenta Core (exact chromatic mirror of Solo Polymorph's Teal core!)
  px(-6, -7, 12, 14, g0);
  px(-5, -6, 10, 12, m0);
  px(-3, -5, 6, 2, m1);
  px(-4, -3, 8, 2, m2);
  px(-4, -1, 8, 2, absorbHint || m3);
  px(-4, 1, 8, 2, m2);
  px(-3, 3, 6, 2, m1);
  px(-2, -2, 4, 4, pulse ? '#ffffff' : (absorbHint || m4));
  px(-1, -4, 2, 8, '#ffffff');
  px(-3, -1, 6, 2, '#ffffff');

  // 5) At <=24 HP (Resistance active): 4 evenly spaced orbiting shield pips colored to the resisted power-up!
  if (resCol) {
    for (let k = 0; k < 4; k++) {
      const a = time * 3.8 + (k * Math.PI * 0.5);
      const rx = Math.round(Math.cos(a) * 23);
      const ry = Math.round(Math.sin(a) * 19);
      px(rx - 2, ry - 2, 4, 4, g0);
      px(rx - 1, ry - 1, 2, 2, resCol);
    }
  }

  // 6) While regenerating 12 HP (+1 HP / 0.5s): symmetric rising Glitch Magenta & white sparkles!
  if ((e.regenRemaining || 0) > 0) {
    const rt = Math.floor(time * 12);
    for (let k = 0; k < 2; k++) {
      const dist = 4 + ((rt * 3 + k * 5) % 9);
      const sy = 12 - ((rt * 3 + k * 10) % 24);
      const col = k === 0 ? '#ffffff' : m3;
      symPx(-1, dist, sy, 2, 2, col);
      symPx(1, dist, sy, 2, 2, col);
    }
  }
}

// Frost Platinum (S4) ByteShield energy gradient stops for Sector 06 Sentry
const FROST_SHIELD_STOPS = [
  [92, 118, 255],
  [162, 188, 255],
  [242, 248, 255]
];

function sampleFrostShield(t) {
  const n = FROST_SHIELD_STOPS.length;
  const u = ((t % 1) + 1) % 1;
  const sc = u * n;
  const i0 = Math.floor(sc) % n;
  const i1 = (i0 + 1) % n;
  const f = sc - Math.floor(sc);
  const a = FROST_SHIELD_STOPS[i0];
  const b = FROST_SHIELD_STOPS[i1];
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
}

/* -------------------------------------------------------------------------
   10e. SENTRY (Sector 06+ Elite — Frost Platinum "Bastion Fang" Fighter)
        Forward-swept twin-boom tactical interceptor (~44x38px, 100% symmetrical)
   ------------------------------------------------------------------------- */
function drawSentry32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const sym = (dist, ry, w, h, col) => {
    px(dist, ry, w, h, col);
    px(-dist - w, ry, w, h, col);
  };
  const out = '#0A0D1A';
  const h0 = '#1A2142';
  const h1 = '#333F70';
  const h2 = '#7E8EB3';
  const h3 = '#C8D4EB';
  const h4 = '#F5F9FF';
  const tr0 = '#27348A';
  const tr1 = '#4B5FD9';
  const tr2 = '#8EA4FF';
  const tr3 = '#E6EEFF';
  const accent = '#FF6488';

  const thr = Math.floor(time * 16 + (e.animPhase || 0)) % 3;
  const shieldProg = e.shieldProg === undefined ? 1 : e.shieldProg;
  const shieldLit = shieldProg > 0.1 && (e.shieldHp === undefined || e.shieldHp > 0);
  const muzzleFlash = (e.sentryMuzzleFlash || 0) > 0;
  const shAt = (o) => sampleFrostShield(time * 0.5 + o);

  // Twin dorsal fighter thrusters (-Y)
  sym(4, -19 - thr, 3, 3 + thr, tr2);
  sym(5, -18, 1, 2, '#ffffff');

  // Crisp 1px dark silhouette perimeter
  px(-9, -17, 18, 6, out);
  px(-15, -12, 30, 8, out);
  px(-22, -6, 44, 7, out);
  sym(12, 0, 9, 13, out);
  sym(14, 12, 5, 5, out);
  px(-8, 0, 16, 8, out);
  px(-5, 8, 10, 6, out);
  px(-3, 14, 6, 5, out);

  // Main ceramic-pearl & deep-navy fighter hull
  px(-8, -16, 16, 6, h1);
  px(-14, -11, 28, 8, h2);
  px(-21, -5, 42, 5, h1);
  sym(13, 0, 7, 12, h1);
  sym(15, 11, 3, 5, h2);
  px(-7, 0, 14, 7, h2);
  px(-4, 7, 8, 6, h3);
  px(-2, 13, 4, 5, h3);

  // Beveled upper chassis + periwinkle armor trim on forward shield-booms
  px(-12, -10, 24, 7, h3);
  px(-8, -14, 16, 3, h4);
  sym(4, -16, 4, 5, h0);
  sym(5, -15, 2, 3, h3);
  sym(15, -5, 5, 4, tr1);
  sym(17, -4, 3, 2, tr3);
  sym(14, 2, 4, 9, tr1);
  sym(15, 3, 2, 7, tr2);
  sym(18, 2, 2, 8, h3);

  // Twin forward shield-fork emitter tips (glow rose-coral when projecting ByteShield!)
  sym(15, 12, 3, 3, shieldLit ? accent : h2);
  sym(16, 14, 1, 2, shieldLit ? '#ffffff' : h3);

  // Wing energy capacitor cells
  sym(9, -6, 3, 6, shAt(0.45));
  sym(10, -5, 1, 4, '#ffffff');

  // Horizontal rose-coral fighter visor canopy & nose pulse gun
  px(-6, -3, 12, 6, out);
  px(-5, -2, 10, 4, tr0);
  px(-5, -2, 10, 2, accent);
  px(-4, 0, 8, 2, tr2);
  px(-2, -1, 4, 2, '#ffffff');
  px(-2, 10, 4, 6, h3);
  px(-1, 14, 2, 4, muzzleFlash ? '#ffffff' : shAt(0.35));
}

/* -------------------------------------------------------------------------
   11. ENFORCER WING (Deployable Flux Cyan / Null Crimson Thread Drone)
   ------------------------------------------------------------------------- */
export function drawSaturnEnforcerWing(ctx, ew, time = 0) {
  const isNull = ew.variant === 'NULL';
  const ramp = isNull ? SATURN_PALETTE.null : SATURN_PALETTE.flux;
  const [r0, r1, r2, r3, r4] = ramp;
  const [g0, , g2, g3] = STEEL;

  ctx.save();
  ctx.translate(Math.round(ew.x), Math.round(ew.y));
  if (ew.angle !== undefined) ctx.rotate(ew.angle + Math.PI / 2);

  const px = (rx, ry, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(rx, ry, w, h);
  };

  // Exhaust spark
  const thr = Math.floor(time * 18) % 2;
  px(-1, 8, 2, 3 + thr, r3);
  px(-1, 8, 2, 1, '#ffffff');

  if (isNull) {
    // Jagged angular crimson blade wing
    px(-2, -12, 4, 3, g0);
    px(-6, -9, 12, 6, g0);
    px(-10, -3, 20, 8, g0);
    px(-7, 5, 14, 5, g0);

    px(-9, -2, 18, 6, r1);
    px(-6, -7, 12, 11, r2);
    px(-3, -10, 6, 15, r3);
    px(-1, -11, 2, 14, r4);
    // Steel side razor edges
    px(-9, -1, 3, 4, g2);
    px(6, -1, 3, 4, g2);
    px(-5, 5, 3, 4, r2);
    px(2, 5, 3, 4, r2);
    // Hot core
    px(-2, -2, 4, 4, g0);
    px(-1, -1, 2, 2, '#ffffff');
  } else {
    // Sleek swept cyan dart wing
    px(-2, -12, 4, 4, g0);
    px(-5, -8, 10, 6, g0);
    px(-9, -2, 18, 11, g0);

    px(-8, -1, 16, 9, r1);
    px(-5, -6, 10, 12, r2);
    px(-3, -9, 6, 14, r3);
    px(-1, -11, 2, 15, r4);
    // Brushed steel leading edge accents
    px(-7, 1, 2, 6, g3);
    px(5, 1, 2, 6, g3);
    // Bright plasma core
    px(-2, -2, 4, 4, g0);
    px(-1, -1, 2, 2, '#ffffff');
  }

  ctx.restore();
}

function drawEnemyBodyDispatch(ctx, cx, cy, e, time) {
  switch (e.type) {
    case 'DRONE':
      drawDrone32(ctx, cx, cy, e, time);
      break;
    case 'INTERCEPTOR':
      drawInterceptor32(ctx, cx, cy, e, time);
      break;
    case 'V1_ENFORCER':
      drawV1Enforcer32(ctx, cx, cy, e, time);
      break;
    case 'FLUX_ENFORCER':
      drawFluxEnforcer32(ctx, cx, cy, e, time, false);
      break;
    case 'MASTER_FLUX_ENFORCER':
      drawFluxEnforcer32(ctx, cx, cy, e, time, true);
      break;
    case 'NULL_ENFORCER':
      drawNullEnforcer32(ctx, cx, cy, e, time, false);
      break;
    case 'MASTER_NULL_ENFORCER':
      drawNullEnforcer32(ctx, cx, cy, e, time, true);
      break;
    case 'CENTOID':
      drawCentoid32(ctx, cx, cy, e, time);
      break;
    case 'ALPHA_CENTOID':
      drawAlphaCentoid32(ctx, cx, cy, e, time);
      break;
    case 'CENTOPHAGE':
      drawCentophage32(ctx, cx, cy, e, time);
      break;
    case 'PULSAR':
      drawPulsar32(ctx, cx, cy, e, time);
      break;
    case 'BOTNET':
      drawBotnet32(ctx, cx, cy, e, time);
      break;
    case 'POLYMORPH':
      drawPolymorph32(ctx, cx, cy, e, time);
      break;
    case 'METAMORPH':
      drawMetamorph32(ctx, cx, cy, e, time);
      break;
    case 'SENTRY':
      drawSentry32(ctx, cx, cy, e, time);
      break;
    case 'GHOST_PROCESS':
      drawGhostProcess32(ctx, cx, cy, e, time);
      break;
    case 'BIT_BUG':
      drawBitBug32(ctx, cx, cy, e, time);
      break;
    case 'WRAITH':
      drawWraith32(ctx, cx, cy, e, time);
      break;
    case 'SPOOF':
      drawSpoof32(ctx, cx, cy, e, time);
      break;
    case 'LANCER':
      drawLancer32(ctx, cx, cy, e, time);
      break;
    default:
      drawDrone32(ctx, cx, cy, e, time);
      break;
  }
}

/* -------------------------------------------------------------------------
   10f. GHOST PROCESS (Sector 10+ Elite — 1st Form: 4 HP, 2nd Form: FATAL.ERR 24 HP)
        Uses reserved Palette A ("Obsidian Aurora"):
        #4dfff6 -> #21a6ff -> #6c5cff -> #b46bff, #06080f hull + #f5f8ff 1px outline.
        Floating digital skull with glitch-design rising smoke effect!
   ------------------------------------------------------------------------- */
function drawGhostProcess32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const isFatal = e.ghostPhase === 2;
  const morphing = (e.ghostTransforming || 0) > 0;
  const nearMorph = !isFatal && (e.ghostAliveTimer || 0) > 4.2;
  const phase = (e.animPhase || 0);
  const tick = Math.floor(time * (isFatal ? 18 : 11) + phase * 5);
  const bob = Math.round(Math.sin(time * (isFatal ? 4.4 : 3.1) + phase) * (isFatal ? 2 : 1.5));

  const hull = '#06080f';
  const rim = '#f5f8ff';
  const aCyan = sampleObsidianAuroraGradient(time * 0.45 + 0.0);
  const aBlue = sampleObsidianAuroraGradient(time * 0.45 + 0.25);
  const aInd = sampleObsidianAuroraGradient(time * 0.45 + 0.52);
  const aVio = sampleObsidianAuroraGradient(time * 0.45 + 0.78);
  const smokeCols = ['#4dfff6', '#21a6ff', '#6c5cff', '#b46bff'];

  if (isFatal || morphing) {
    // 2ND FORM: FATAL.ERR — Larger, warped, unhinged creepy glitch skull!
    const tearX = ((tick % 5 === 0) || morphing) ? ((tick % 2 === 0 ? 1 : -1) * (morphing ? 4 : 2)) : 0;
    const jawDrop = 3 + Math.round((0.5 + 0.5 * Math.sin(time * 5.8 + phase)) * 4);
    const chaseGlare = !!e.ghostChasing;

    // 1) Rising glitch-smoke shroud wisps framing the skull (horizontal corrupted pixel slabs!)
    for (let k = 0; k < 10; k++) {
      const h = (tick * 3 + k * 7) % 24;
      const sx = Math.round(Math.sin(k * 2.3 + time * 4.2) * (15 + (k % 3) * 5)) - 4;
      const sy = 14 - h - Math.round((k % 4) * 5) + bob;
      const sw = 5 + ((k + tick) % 6);
      const sh = 2 + (k % 2);
      px(sx, sy, sw, sh, smokeCols[(k + tick) % 4]);
      if (k % 3 === 0) px(sx + 1, sy - 2, Math.max(2, sw - 3), 1, '#06080f');
    }
    // Lower jagged glitch-smoke tail ribbons dripping downward
    for (let c = -14; c <= 12; c += 4) {
      const drop = 5 + ((Math.abs(c * 3) + tick * 2) % 10);
      px(c, 16 + bob, 3, drop, (c + tick) % 2 === 0 ? aVio : aBlue);
      px(c + 1, 18 + bob + Math.floor(drop * 0.5), 2, 2, hull);
    }

    // 2) Orbiting cracked skull shards
    for (let s = 0; s < 4; s++) {
      const sa = time * 2.6 + s * Math.PI * 0.5;
      const rx = Math.round(Math.cos(sa) * 23);
      const ry = Math.round(Math.sin(sa) * 19) + bob;
      px(rx - 2, ry - 2, 4, 4, rim);
      px(rx - 1, ry - 1, 2, 2, s % 2 === 0 ? aVio : aCyan);
    }

    // 3) Chromatic ghost-echo silhouette splits behind cranium
    px(-15 - 2, -16 + bob, 30, 22, aCyan);
    px(-15 + 2, -16 + bob, 30, 22, aVio);

    // 4) Distorted asymmetric Obsidian cranium with crisp 1px #f5f8ff spectral outline
    const ux = tearX;
    px(-13 + ux, -21 + bob, 26, 2, rim);
    px(-16 + ux, -19 + bob, 32, 3, rim);
    px(-18 + ux, -16 + bob, 36, 12, rim);
    px(-16, -4 + bob, 32, 9, rim);
    px(-13, 5 + bob, 26, 5, rim);

    // Obsidian void skull interior (#06080f)
    px(-12 + ux, -20 + bob, 24, 2, hull);
    px(-15 + ux, -18 + bob, 30, 3, hull);
    px(-17 + ux, -15 + bob, 34, 11, hull);
    px(-15, -4 + bob, 30, 8, hull);
    px(-12, 4 + bob, 24, 5, hull);

    // Inner Aurora gradient bone contour shading & diagonal glitch cracks
    px(-11 + ux, -19 + bob, 22, 2, aBlue);
    px(-14 + ux, -17 + bob, 6, 2, aCyan);
    px(8 + ux, -17 + bob, 6, 2, aVio);
    px(-16 + ux, -13 + bob, 2, 8, aCyan);
    px(14 + ux, -13 + bob, 2, 8, aVio);
    // Jagged forehead fracture crack glowing electric aurora
    px(-2 + ux, -20 + bob, 2, 4, aCyan);
    px(0 + ux, -16 + bob, 2, 3, rim);
    px(-1 + ux, -13 + bob, 2, 3, aVio);
    px(1 + ux, -11 + bob, 3, 2, aInd);
    // Cheekbone fractures
    px(-14, 1 + bob, 5, 2, aBlue);
    px(9, 1 + bob, 5, 2, aVio);

    // 5) Asymmetric creepy hollow vortex eye sockets (left tall jagged, right wide skewed!) + vertical glitch-tears dripping down
    // Left eye
    px(-12 + ux, -10 + bob, 9, 9, aCyan);
    px(-11 + ux, -9 + bob, 7, 7, hull);
    px(-10 + ux, -7 + bob, 5, 4, aBlue);
    px(-9 + ux + (tick % 3 - 1), -6 + bob, 3, 2, chaseGlare ? '#ffffff' : rim);
    // Drip from left eye
    px(-10, -1 + bob, 2, 6 + (tick % 4), aCyan);
    px(-7, 0 + bob, 1, 4 + ((tick + 1) % 3), aInd);
    // Right eye (slightly lower/wider for uncanny horror!)
    px(3 + ux, -9 + bob, 10, 9, aVio);
    px(4 + ux, -8 + bob, 8, 7, hull);
    px(5 + ux, -6 + bob, 6, 4, aInd);
    px(7 + ux - (tick % 3 - 1), -5 + bob, 3, 2, chaseGlare ? '#ffffff' : rim);
    // Drip from right eye
    px(8, 0 + bob, 2, 7 + ((tick + 2) % 4), aVio);
    px(5, 1 + bob, 1, 4 + (tick % 3), aCyan);

    // Split inverted-heart nasal void
    px(-2, -2 + bob, 4, 5, aInd);
    px(-1, -1 + bob, 2, 4, hull);
    px(-1, -2 + bob, 1, 2, rim);

    // Upper jagged fangs
    for (let tx = -10; tx <= 8; tx += 4) {
      const fH = (Math.abs(tx) === 6 || tx === -2) ? 5 : 3;
      px(tx, 8 + bob, 2, fH, rim);
      px(tx, 8 + bob + fH - 1, 2, 1, aCyan);
    }

    // 6) Unhinged screaming lower jaw with erratic teeth
    const jy = 11 + jawDrop + bob;
    px(-11 - Math.floor(tearX * 0.5), jy, 22, 6, rim);
    px(-10 - Math.floor(tearX * 0.5), jy + 1, 20, 4, hull);
    px(-9 - Math.floor(tearX * 0.5), jy + 3, 18, 2, aVio);
    for (let tx = -8; tx <= 6; tx += 4) {
      px(tx - Math.floor(tearX * 0.5), jy - 2, 2, 3, rim);
    }

    // 7) Live horizontal glitch tear slice bar slashing across skull
    if (tick % 2 === 0 || morphing) {
      const sy = -14 + ((tick * 11) % 26) + bob;
      px(-19, sy, 38, 1, tick % 4 === 0 ? '#ffffff' : (tick % 3 === 0 ? aCyan : aVio));
    }
    return;
  }

  // 1ST FORM: GHOST PROCESS (4 HP) — Crisp floating Obsidian Aurora digital skull + glitch smoke!
  const jx = nearMorph && tick % 2 === 0 ? (tick % 4 === 0 ? 2 : -2) : 0;

  // 1) Glitch-design rising smoke effect behind & beneath skull
  for (let k = 0; k < 7; k++) {
    const rise = (tick * 2 + k * 6) % 18;
    const sx = Math.round(Math.sin(k * 2.1 + time * 3.5) * 11) - 3;
    const sy = 10 - rise - (k % 3) * 3 + bob;
    const sw = 4 + ((k + tick) % 5);
    px(sx, sy, sw, 2, smokeCols[(k + tick) % 4]);
  }
  // Stepped floating glitch-smoke wisps trailing under jaw
  for (let c = -9; c <= 7; c += 4) {
    const tail = 3 + ((Math.abs(c) + tick) % 6);
    px(c, 12 + bob, 3, tail, (c + tick) % 2 === 0 ? aCyan : aInd);
  }

  // 2) Crisp 1px #f5f8ff spectral outline cranium
  px(-9 + jx, -15 + bob, 18, 2, rim);
  px(-12 + jx, -13 + bob, 24, 3, rim);
  px(-14 + jx, -10 + bob, 28, 10, rim);
  px(-12 + jx, 0 + bob, 24, 6, rim);
  px(-9 + jx, 6 + bob, 18, 5, rim);

  // 3) Deep #06080f Obsidian hull fill
  px(-8 + jx, -14 + bob, 16, 2, hull);
  px(-11 + jx, -12 + bob, 22, 3, hull);
  px(-13 + jx, -9 + bob, 26, 9, hull);
  px(-11 + jx, 0 + bob, 22, 5, hull);
  px(-8 + jx, 5 + bob, 16, 5, hull);

  // 4) Scrolling Obsidian Aurora crown & temple sheen
  px(-7 + jx, -13 + bob, 14, 2, aCyan);
  px(-10 + jx, -11 + bob, 4, 2, aBlue);
  px(6 + jx, -11 + bob, 4, 2, aVio);
  px(-12 + jx, -8 + bob, 2, 6, aBlue);
  px(10 + jx, -8 + bob, 2, 6, aVio);
  px(-10 + jx, 3 + bob, 3, 2, aInd);
  px(7 + jx, 3 + bob, 3, 2, aCyan);

  // 5) Glowing hollow skull eye sockets
  for (const sx of [-1, 1]) {
    const ex = sx < 0 ? -9 : 3;
    px(ex + jx, -6 + bob, 6, 6, sx < 0 ? aCyan : aVio);
    px(ex + 1 + jx, -5 + bob, 4, 4, hull);
    px(ex + 2 + jx, -4 + bob, 2, 2, sx < 0 ? '#4dfff6' : '#b46bff');
    px(ex + 2 + jx, -4 + bob, 1, 1, '#ffffff');
  }

  // Nasal diamond slit
  px(-1 + jx, 0 + bob, 2, 3, aBlue);
  px(-1 + jx, 1 + bob, 2, 1, rim);

  // Floating segmented pixel teeth along lower jaw
  for (let tx = -6; tx <= 4; tx += 3) {
    px(tx + jx, 7 + bob, 2, 3, rim);
    px(tx + jx, 10 + bob, 2, 1, aCyan);
  }

  // Subtle horizontal scanline glitch warning flicker as 6s transform approaches
  if (nearMorph && tick % 3 === 0) {
    const wy = -10 + ((tick * 7) % 18) + bob;
    px(-15, wy, 30, 1, tick % 2 === 0 ? '#4dfff6' : '#b46bff');
  }
}

/* -------------------------------------------------------------------------
   10g. BIT BUG (Sector 04+ Elite — TRON 1982 Grid Bug alien crawler)
        - Compact angular central pod suspended on 4 LONG, razor-skinny
          sharp-angled drafting-tool legs ("daddy-longlegs crossed with a
          drafting tool"), preserving full ~36x30 outer enemy diameter!
        - Initial 6-HP parent: Cipher crimson/dark-red + subtle purple & blue
        - Cell-divided 1-HP clones: Blue / Purple / Red palette
        - Fertile carrier shows pulsing dorsal mitosis core!
   ------------------------------------------------------------------------- */
function drawBitBugPixLine(px, x0, y0, x1, y1, col, thickness = 1) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  for (let guard = 0; guard < 48; guard++) {
    px(ix0, iy0, thickness, thickness, col);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) { err -= dy; ix0 += sx; }
    if (e2 < dx) { err += dx; iy0 += sy; }
  }
}

function drawSingleBitBugBody(px, isClone, isFertile, splitUrgent, stepPhase, scaleMult, time) {
  // Initial 6-HP Cipher crimson-dominant parent vs 1-HP Blue / Purple / Red cell-divided clone!
  const p = isClone
    ? {
        out: '#050412',
        dark: '#131d5c',
        mid: '#2858e8',
        bright: '#4a86ff',
        purple: '#8d3dff',
        purpleDark: '#4d1773',
        accent: '#ff284d', // crisp crimson-red leg tips, eyes & fertile nucleus!
        glint: '#d4dcff',
        eye: '#ff284d',
        legUpper: '#3c72ff',
        legLower: '#8d3dff',
        joint: '#ff284d',
        foot: '#ff4d6d'
      }
    : {
        out: '#0b0308',
        dark: '#4d0818',
        mid: '#b81030',
        bright: '#e8173c',
        purple: '#6b24a3',
        purpleDark: '#3f1161',
        accent: '#2346c4',
        glint: '#ffc2ce',
        eye: '#ff8da1',
        legUpper: '#e8173c',
        legLower: '#ff3b5c',
        joint: '#6b24a3',
        foot: '#ffc2ce'
      };

  const sc = typeof scaleMult === 'number' ? scaleMult : (scaleMult ? 0.92 : 1.0);
  const spx = (x, y, w, h, col) => {
    px(Math.round(x * sc), Math.round(y * sc), Math.max(1, Math.round(w * sc)), Math.max(1, Math.round(h * sc)), col);
  };
  const sline = (x0, y0, x1, y1, col) => {
    drawBitBugPixLine(px, x0 * sc, y0 * sc, x1 * sc, y1 * sc, col, 1);
  };

  // Mechanical 2-phase diagonal tripod-like skitter shift (opposing corners lift & reach!)
  const shift = stepPhase ? 1 : -1;

  // 1) 4 LONG, SKINNY, SHARP-ANGLED TRON 1982 GRID BUG DRAFTING-TOOL LEGS
  //    Spanning full outer enemy diameter: x in [-18..+18], y in [-15..+15]!
  for (const sx of [-1, 1]) {
    const uStep = sx < 0 ? shift : -shift;
    const lStep = -uStep;

    // Upper long arched leg: hip -> high sharp dorsal knee -> acute outer elbow -> needle foot
    const ux0 = sx * 4,  uy0 = -3;
    const ux1 = sx * 9,  uy1 = -12 + uStep * 2;
    const ux2 = sx * 15, uy2 = -13 + uStep;
    const ux3 = sx * 18, uy3 = -4 + uStep * 2;

    // Lower long arched leg: hip -> wide high lateral knee -> steep straight drafting shin -> needle foot
    const lx0 = sx * 4,  ly0 = 2;
    const lx1 = sx * 12, ly1 = 0 + lStep * 2;
    const lx2 = sx * 16, ly2 = 7 + lStep;
    const lx3 = sx * 15, ly3 = 15 - lStep;

    // Thin dark drop-shadow pixels offset +1px Y so skinny 1px neon legs read crisply on the bright grid
    sline(ux0, uy0 + 1, ux1, uy1 + 1, p.out);
    sline(ux1, uy1 + 1, ux2, uy2 + 1, p.out);
    sline(ux2, uy2 + 1, ux3, uy3 + 1, p.out);
    sline(lx0, ly0 + 1, lx1, ly1 + 1, p.out);
    sline(lx1, ly1 + 1, lx2, ly2 + 1, p.out);
    sline(lx2, ly2 + 1, lx3, ly3 + 1, p.out);

    // Crisp 1px razor-thin upper femur & lower tibia segments
    sline(ux0, uy0, ux1, uy1, p.legUpper);
    sline(ux1, uy1, ux2, uy2, p.legLower);
    sline(ux2, uy2, ux3, uy3, p.legUpper);

    sline(lx0, ly0, lx1, ly1, p.legUpper);
    sline(lx1, ly1, lx2, ly2, p.legLower);
    sline(lx2, ly2, lx3, ly3, p.legUpper);

    // Subtle secondary inner knee glint (gives 32-bit Saturn depth without fattening the legs!)
    spx(ux1 - (sx > 0 ? 1 : 0), uy1, 2, 2, p.joint);
    spx(ux2, uy2, 1, 1, p.glint);
    spx(lx1 - (sx > 0 ? 1 : 0), ly1, 2, 2, p.joint);
    spx(lx2, ly2, 1, 1, p.glint);

    // Sharp glowing claw foot tips
    spx(ux3, uy3, 1, 2, p.foot);
    spx(lx3, ly3, 1, 2, p.foot);
  }

  // Tiny slender 1px rear antennae (-Y) & forward micro-mandibles (+Y) matching TRON drafting aesthetic
  sline(-2, -5, -4, -9, p.purple);
  sline(2, -5, 4, -9, p.purple);
  spx(-4, -10, 1, 1, p.glint);
  spx(4, -10, 1, 1, p.glint);

  sline(-2, 5, -3, 8, p.bright);
  sline(2, 5, 3, 8, p.bright);
  spx(-3, 8, 1, 1, p.foot);
  spx(3, 8, 1, 1, p.foot);

  // 2) SMALL, COMPACT GEOMETRIC CENTRAL HUB (~12x10 outer outline — ~1/4 the old bulk!)
  spx(-4, -6, 8, 12, p.out);
  spx(-6, -4, 12, 8, p.out);
  spx(-7, -2, 14, 4, p.out);

  // Deep shadow bevel carapace
  spx(-3, -5, 6, 10, p.dark);
  spx(-5, -3, 10, 6, p.dark);
  spx(-6, -1, 12, 2, p.purpleDark);

  // Compact beveled neon shell rim (small diamond/octagon silhouette)
  spx(-3, -4, 6, 1, p.bright);
  spx(-4, -3, 8, 6, p.mid);
  spx(-5, -1, 10, 2, p.bright);
  spx(-2, -5, 4, 1, p.glint);

  // Crisp 1px TRON circuit socket joints at left/right leg roots
  spx(-5, -2, 1, 1, p.accent);
  spx(4, -2, 1, 1, p.accent);
  spx(-5, 1, 1, 1, p.purple);
  spx(4, 1, 1, 1, p.purple);

  // 3) Dorsal mitosis nucleus (pulses vividly ONLY on the fertile carrier bug!)
  if (isFertile) {
    const beat = Math.sin(time * (splitUrgent ? 22 : 8.5)) > 0;
    spx(-2, -2, 4, 4, p.out);
    if (isClone) {
      spx(-2, -2, 4, 4, beat ? '#ff284d' : '#8d3dff');
      spx(-1, -1, 2, 2, beat ? '#ffffff' : '#ff6b85');
    } else {
      spx(-2, -2, 4, 4, beat ? '#ff4263' : '#4a86ff');
      spx(-1, -1, 2, 2, '#ffffff');
    }
  } else {
    spx(-2, -2, 4, 4, p.dark);
    spx(-1, -1, 2, 2, isClone ? p.purple : p.accent);
  }

  // 4) Pinpoint alien visor eyes facing downward (+Y)
  spx(-3, 3, 2, 1, p.eye);
  spx(1, 3, 2, 1, p.eye);
  spx(-2, 3, 1, 1, '#ffffff');
  spx(1, 3, 1, 1, '#ffffff');
}

function drawBitBug32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const isClone = !!e.isBitBugClone;
  const isFertile = !!e.bitBugCanSplit;
  const splitUrgent = isFertile && (e.bitBugSplitTimer || 0) <= 1.25;
  const stepPhase = Math.floor((e.legClock || (time * 5.2)) % 2) === 0;

  if (e.state === 'BIT_BUG_SPLITTING') {
    // Organic 1 -> 4 cell division mitosis stretch animation into Blue/Purple/Red daughters!
    const u = clamp((e.bitBugSplitAnim || 0) / Math.max(0.05, e.bitBugSplitDur || 0.52), 0, 1);
    const sep = Math.round(u * 13);
    const vib = Math.floor(time * 42) % 2 === 0 ? 1 : -1;
    // Pixelated glowing mitosis membrane bridge connecting all 4 budding daughter cells
    ctx.save();
    ctx.fillStyle = u > 0.5 ? '#4a86ff' : (u > 0.25 ? '#8d3dff' : '#ff284d');
    ctx.globalAlpha = 0.78 * (1 - u * 0.45);
    ctx.fillRect(Math.round(cx - sep - 2), Math.round(cy - 1), (sep + 2) * 2, 2);
    ctx.fillRect(Math.round(cx - 1), Math.round(cy - sep - 2), 2, (sep + 2) * 2);
    ctx.fillStyle = '#ff284d';
    ctx.fillRect(Math.round(cx - 2), Math.round(cy - 2), 4, 4);
    ctx.restore();

    const offsets = [[-sep, -sep], [sep, -sep], [-sep, sep], [sep, sep]];
    for (let k = 0; k < 4; k++) {
      const ox = offsets[k][0] + (k % 2 === 0 ? vib : -vib);
      const oy = offsets[k][1];
      const subPx = makePx(ctx, cx + ox, cy + oy);
      drawSingleBitBugBody(subPx, u > 0.35 || isClone, k === 0, true, stepPhase, 0.72, time);
    }
    return;
  }

  // Keep overall diameter intact for both initial 6-HP parent (1.0) & 1-HP divided crawlers (0.94)!
  drawSingleBitBugBody(px, isClone, isFertile, splitUrgent, stepPhase, isClone ? 0.94 : 1.0, time);
}

/* -------------------------------------------------------------------------
   10h. WRAITH (Sector 05+ Elite — Liquid Mercury 6-Winged Bladed Dragonfly)
        Fastest enemy in the Nexus. Shows 6 razor wings intact, hides the 4
        detached outer wings during ranged 6s cooldown, and renders an animated
        32-bit pixelated 6-blade helicopter rotor smear during melee blitzes.
   ------------------------------------------------------------------------- */
function drawWraithWingBlade(px, side, baseX, baseY, len, slantY, thick, flash) {
  const o = COLORS.wraithOutline;
  const d = flash ? COLORS.wraithJade : COLORS.wraithDark;
  const m = flash ? COLORS.wraithBright : COLORS.wraithJade;
  const b = flash ? '#ffffff' : COLORS.wraithBright;
  const c = '#ffffff';
  for (let i = 0; i < len; i++) {
    const t = i / Math.max(1, len - 1);
    const x = baseX + side * i;
    const y = Math.round(baseY + slantY * t);
    const h = t < 0.72
      ? Math.max(2, Math.round((0.55 + (t / 0.72) * 0.45) * thick))
      : Math.max(1, Math.round(((1 - t) / 0.28) * thick));
    px(x, y - 1, 1, h + 2, o);
    px(x, y, 1, h, d);
    px(x, y, 1, Math.max(1, h - 1), m);
    px(x, y + h - 1, 1, 1, b);
    if (i >= 3 && i < len - 2 && i % 2 === 0) {
      px(x, y + h - 1, 1, 1, c);
    }
  }
}

function drawWraith32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const o = COLORS.wraithOutline;
  const d = COLORS.wraithDark;
  const m = COLORS.wraithJade;
  const b = COLORS.wraithBright;
  const c = COLORS.wraithChrome;
  const phase = e.animPhase || 0;
  const spinning = !!(e.wraithSpinning && e.state === 'WRAITH_MELEE');
  const mask = Array.isArray(e.wraithBladeMask) ? e.wraithBladeMask : [true, true, true, true];
  const regrowFlash = (e.wraithRegrowFlash || 0) > 0 && Math.floor(time * 28) % 2 === 0;

  if (spinning) {
    // Animated 32-bit stepped pixelated 6-bladed helicopter rotor smear (matches Spinning Swords!)
    const ang = e.wraithSpinAngle || (time * 34);
    const rcx = Math.round(cx);
    const rcy = Math.round(cy + 1);
    const u = 2; // Crisp 2px Saturn texel grid matching Spinning Swords
    const baseTick = Math.floor(time * 32 + phase * 7);

    ctx.save();
    // 1) Faint dithered inner mercury slipstream disc (pure stepped pixels, zero smooth arc fill)
    for (let r = 10; r <= 30; r += 4) {
      const steps = Math.max(12, Math.round((Math.PI * 2 * r) / 5));
      ctx.fillStyle = r >= 26 ? m : d;
      ctx.globalAlpha = r >= 26 ? 0.24 : 0.16;
      for (let s = 0; s < steps; s++) {
        if (((s + baseTick + (r >> 2)) & 1) !== 0) continue;
        const sa = (s / steps) * Math.PI * 2 + ang * 0.25;
        const gx = Math.round((Math.cos(sa) * r) / u) * u;
        const gy = Math.round((Math.sin(sa) * r) / u) * u;
        ctx.fillRect(rcx + gx, rcy + gy, u, u);
      }
    }

    // 2) Concentric stepped clockwise pixel crescent "woosh" smears behind all 6 razor blades
    const angSteps = 14;
    for (let k = 0; k < 6; k++) {
      const tipAng = ang + k * (Math.PI / 3);
      const tick = baseTick + k * 2;
      const arcSpan = 0.72 + (tick % 3) * 0.08;

      for (let r = 12; r <= 32; r += 4) {
        const rIdx = (r - 12) >> 2;
        const rNorm = (r - 12) / 20; // 0 = inner hub, 1 = fast outer tip
        const streakCut = (1 - rNorm) * 0.42 + (((tick + rIdx * 3) % 4) * 0.065);
        const isOuterRim = r >= 28;
        const isMidBand = r >= 20 && r < 28;

        for (let j = 0; j < angSteps; j++) {
          const frac = j / (angSteps - 1); // 0 = trailing tail, 1 = leading blade edge
          if (frac < streakCut) continue;
          const localFrac = (frac - streakCut) / Math.max(0.08, 1 - streakCut);
          const sa = tipAng - (1 - frac) * arcSpan - 0.04;
          const gx = Math.round((Math.cos(sa) * r) / u);
          const gy = Math.round((Math.sin(sa) * r) / u);

          // Animated checkerboard pixel dither dissolving smoothly toward the trailing tail
          if (localFrac < 0.30 && ((gx + gy + tick) & 1) !== 0) continue;
          if (localFrac < 0.16 && ((gx * 3 + gy + tick) % 3) !== 0) continue;

          if (localFrac > 0.80) {
            ctx.fillStyle = isOuterRim ? '#ffffff' : b;
            ctx.globalAlpha = isOuterRim ? 0.94 : 0.72;
          } else if (localFrac > 0.48) {
            if (isOuterRim && ((j + tick) % 4 === 0)) {
              ctx.fillStyle = COLORS.wraithEye;
              ctx.globalAlpha = 0.78;
            } else {
              ctx.fillStyle = isOuterRim ? b : (isMidBand ? m : d);
              ctx.globalAlpha = isOuterRim ? 0.68 : (isMidBand ? 0.48 : 0.32);
            }
          } else {
            ctx.fillStyle = isOuterRim ? m : d;
            ctx.globalAlpha = isOuterRim ? 0.42 : 0.24;
          }
          const sz = (isOuterRim && localFrac > 0.70) ? (u + 1) : u;
          ctx.fillRect(rcx + gx * u, rcy + gy * u, sz, sz);
        }
      }

      // 3) Crisp grid-snapped spinning razor blade spoke (dark outline backing + mercury core + white cutting edge)
      const ca = Math.cos(tipAng);
      const sa = Math.sin(tipAng);
      const tx = -sa; // Clockwise leading tangent
      const ty = ca;
      ctx.globalAlpha = 0.96;
      for (let br = 6; br <= 30; br += u) {
        const bx = rcx + Math.round((ca * br) / u) * u;
        const by = rcy + Math.round((sa * br) / u) * u;
        // Trailing dark outline bevel
        const ox = rcx + Math.round((ca * br - tx * u) / u) * u;
        const oy = rcy + Math.round((sa * br - ty * u) / u) * u;
        ctx.fillStyle = o;
        ctx.fillRect(ox, oy, u, u);
        // Metallic blade spine
        ctx.fillStyle = br <= 8 && (k % 2 === 0) ? COLORS.wraithEye : (br >= 24 ? c : (br >= 14 ? b : m));
        ctx.fillRect(bx, by, u, u);
        // Hot white leading cutting glint along outer 2/3 of each blade
        if (br >= 12 && br <= 28) {
          const lx = rcx + Math.round((ca * br + tx * 1.4) / u) * u;
          const ly = rcy + Math.round((sa * br + ty * 1.4) / u) * u;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(lx, ly, u, u);
        }
      }

      // 4) Detached kinetic pixel fleck whipping off the swept outer rim (stays well inside 96x96 scratch bounds)
      const fPhase = (time * 11 + k * 0.29 + phase * 0.13) % 1;
      const fAng = tipAng - (0.24 + fPhase * (arcSpan + 0.26));
      const fRad = 24 + (k % 3) * 4 + fPhase * 4 + ((tick + k) % 2);
      const fx = rcx + Math.round((Math.cos(fAng) * fRad) / u) * u;
      const fy = rcy + Math.round((Math.sin(fAng) * fRad) / u) * u;
      ctx.globalAlpha = (1 - fPhase) * 0.86;
      ctx.fillStyle = k % 3 === 0 ? '#ffffff' : (k % 3 === 1 ? COLORS.wraithEye : b);
      ctx.fillRect(fx, fy, u, u);
    }
    ctx.restore();
  } else {
    const fl1 = Math.round(Math.sin(time * 30 + phase) * 1.1);
    const fl2 = Math.round(Math.sin(time * 30 + phase + 1.4) * 1.1);
    // Pair 3 (rear inner stabilizer blades — always stay mounted even after firing the 4 outer blades)
    drawWraithWingBlade(px, -1, -5, -9, 12, -5 + fl2, 3, regrowFlash);
    drawWraithWingBlade(px,  1,  5, -9, 12, -5 + fl2, 3, regrowFlash);

    // Pair 1 (front-outer long razor dragonfly scythes: mask[0] left, mask[3] right)
    if (mask[0]) drawWraithWingBlade(px, -1, -6, 2, 27, 4 + fl1, 5, regrowFlash);
    else if (e.wraithBladesRegrowing && Math.floor(time * 10) % 2 === 0) px(-10, 2, 4, 2, b);
    if (mask[3]) drawWraithWingBlade(px,  1,  6, 2, 27, 4 + fl1, 5, regrowFlash);
    else if (e.wraithBladesRegrowing && Math.floor(time * 10) % 2 === 0) px(6, 2, 4, 2, b);

    // Pair 2 (mid swept razor dagger wings: mask[1] left, mask[2] right)
    if (mask[1]) drawWraithWingBlade(px, -1, -5, -4, 22, -2 - fl1, 4, regrowFlash);
    else if (e.wraithBladesRegrowing && Math.floor(time * 10) % 2 === 1) px(-9, -4, 4, 2, b);
    if (mask[2]) drawWraithWingBlade(px,  1,  5, -4, 22, -2 - fl1, 4, regrowFlash);
    else if (e.wraithBladesRegrowing && Math.floor(time * 10) % 2 === 1) px(5, -4, 4, 2, b);
  }

  // Elongated segmented dragonfly abdomen tail (stretching up to -24)
  px(-2, -25, 4, 2, o);
  px(-3, -24, 1, 3, b); // twin rear pincer tips
  px(2, -24, 1, 3, b);
  for (let seg = 0; seg < 4; seg++) {
    const sy = -22 + seg * 4;
    const sw = seg >= 3 ? 6 : 4;
    const hx = -sw / 2;
    px(hx - 1, sy, sw + 2, 4, o);
    px(hx, sy, sw, 3, seg % 2 === 0 ? d : m);
    px(hx + 1, sy, sw - 2, 2, seg % 2 === 0 ? m : b);
    px(-1, sy + 3, 2, 1, c);
  }

  // Armored dragonfly thorax core
  px(-6, -6, 12, 15, o);
  px(-5, -5, 10, 13, d);
  px(-4, -4, 8, 11, m);
  px(-2, -3, 4, 9, regrowFlash ? '#ffffff' : b);
  px(-1, -2, 2, 6, c);
  // Dark carapace ribs across thorax
  px(-4, -1, 8, 1, o);
  px(-4, 4, 8, 1, o);

  // Broad faceted dragonfly head + glowing mint compound eyes + razor mandibles
  px(-8, 8, 16, 8, o);
  px(-7, 9, 14, 6, d);
  px(-3, 9, 6, 6, m);
  px(-1, 10, 2, 4, c);
  // Left & right glowing pale-ruby compound eyes (Liquid Mercury contrast)
  const eyePulse = Math.floor(time * 10 + phase) % 2 === 0;
  px(-7, 10, 4, 4, COLORS.wraithEye);
  px(-6, 11, 2, 2, eyePulse ? '#ffffff' : COLORS.wraithEyeCore);
  px(3, 10, 4, 4, COLORS.wraithEye);
  px(4, 11, 2, 2, eyePulse ? '#ffffff' : COLORS.wraithEyeCore);
  // Twin forward razor mandibles
  px(-4, 15, 2, 5, o);
  px(2, 15, 2, 5, o);
  px(-3, 15, 1, 4, c);
  px(2, 15, 1, 4, c);
  px(-2, 18, 1, 2, '#ffffff');
  px(1, 18, 1, 2, '#ffffff');
}

/* -------------------------------------------------------------------------
   10i. SPOOF (Sector 01 Wave 2+ Normal — Holographic Glitch-Decoy Scout)
        Sleek sky-blue & mirage-magenta kite silhouette with flickering
        holographic twin scanline jitter during dives and fake-out feints.
   ------------------------------------------------------------------------- */
function drawSpoof32(ctx, cx, cy, e, time) {
  const isGlitching = (e.spoofGlitchFlash || 0) > 0 || e.state === 'DIVING' || e.state === 'SPOOF_SCOOP' || e.state === 'RETURNING';
  const jitter = isGlitching ? Math.round(Math.sin(time * 52 + (e.id || 0)) * ((e.spoofGlitchFlash || 0) > 0 ? 5 : 2)) : 0;

  if (jitter !== 0) {
    ctx.save();
    ctx.globalAlpha = 0.36;
    const gpx = makePx(ctx, cx + jitter, cy);
    gpx(-11, -3, 22, 3, COLORS.spoofHolo);
    gpx(-7, 2, 14, 3, COLORS.spoofSky);
    gpx(-3, 7, 6, 5, COLORS.spoofHolo);
    ctx.restore();
  }

  const px = makePx(ctx, cx, cy);
  const o = '#07162e';
  const d = COLORS.spoofDeep;
  const m = '#1e8be8';
  const b = COLORS.spoofSky;
  const c = COLORS.spoofBright;
  const h = COLORS.spoofHolo;
  const blink = Math.floor(time * 12 + (e.animPhase || 0)) % 2 === 0;

  // Rear split holo thruster flickers
  px(-5, -12 - (blink ? 1 : 0), 2, 3, h);
  px(3, -12 - (blink ? 0 : 1), 2, 3, b);

  // Outer silhouette
  px(-7, -10, 5, 4, o);
  px(2, -10, 5, 4, o);
  px(-12, -6, 24, 6, o);
  px(-15, -2, 30, 5, o);
  px(-10, 3, 20, 4, o);
  px(-6, 7, 12, 4, o);
  px(-2, 11, 4, 3, o);

  // Swept wing blades with hollow decoy scanline notches
  px(-14, -1, 6, 3, m);
  px(-13, 0, 5, 1, b);
  px(8, -1, 6, 3, m);
  px(8, 0, 5, 1, b);
  px(-10, -5, 20, 4, d);
  px(-8, -4, 16, 2, m);
  px(-6, -8, 3, 4, b);
  px(3, -8, 3, 4, b);

  // Alternating mirage scanline rib
  px(-9, -1, 18, 2, d);
  px(-8, 1, 16, 2, blink ? b : m);
  px(-6, 4, 12, 3, m);
  px(-4, 7, 8, 3, b);
  px(-1, 10, 2, 3, c);

  // Glowing mirage-magenta decoy eye core (shifts subtly left/right)
  const ex = Math.floor(time * 5 + (e.animPhase || 0)) % 3 - 1;
  px(-3, 2, 6, 4, o);
  px(-2, 3, 4, 2, h);
  px(ex, 3, 1, 2, '#ffffff');
  // Subtle wingtip magenta pips
  px(-14, 1, 2, 1, h);
  px(12, 1, 2, 1, h);
}

/* -------------------------------------------------------------------------
   10j. LANCER (Sector 01 Wave 3+ Advanced — Twin-Rail Siege Striker)
        Armored cobalt-titanium & forged bronze fuselage carrying twin heavy
        forward gun lances with glowing ember-orange emitters.
   ------------------------------------------------------------------------- */
function drawLancer32(ctx, cx, cy, e, time) {
  const px = makePx(ctx, cx, cy);
  const o = '#111624';
  const d = COLORS.lancerDark;
  const s1 = '#384664';
  const s2 = COLORS.lancerSlate;
  const s3 = '#9fb2d1';
  const bz1 = '#a8701c';
  const bz2 = COLORS.lancerBronze;
  const em = COLORS.lancerEmber;
  const br = COLORS.lancerBright;
  const pulse = Math.floor(time * 10 + (e.animPhase || 0)) % 2 === 0;
  const marching = e.state === 'LANCER_MARCH';

  // Rear armored dual vernier glow
  const thr = marching ? 3 : (pulse ? 2 : 1);
  px(-6, -15 - thr, 3, thr, em);
  px(3, -15 - thr, 3, thr, em);
  px(-5, -15 - Math.max(1, thr - 1), 1, Math.max(1, thr - 1), br);
  px(4, -15 - Math.max(1, thr - 1), 1, Math.max(1, thr - 1), br);

  // Heavy main hull silhouette
  px(-11, -15, 22, 4, o);
  px(-18, -11, 36, 7, o);
  px(-20, -4, 40, 10, o);
  px(-16, 6, 32, 5, o);
  px(-6, 11, 12, 4, o);

  // Twin protruding vertical rail-lance gun barrels (x = -11..-7 and +7..+11)
  for (const bx of [-12, 6]) {
    px(bx, 6, 6, 14, o);
    px(bx + 1, 4, 4, 13, s1);
    px(bx + 2, 4, 2, 12, s3);
    px(bx + 1, 9, 4, 2, bz2);
    px(bx + 1, 13, 4, 2, bz1);
    px(bx + 2, 16, 2, 3, pulse || marching ? em : bz2);
    px(bx + 2, 18, 2, 1, br);
  }

  // Outer angled titanium shoulder plates
  px(-19, -3, 6, 8, s1);
  px(-18, -2, 4, 6, s2);
  px(-17, -2, 2, 5, s3);
  px(13, -3, 6, 8, s1);
  px(14, -2, 4, 6, s2);
  px(15, -2, 2, 5, s3);

  // Mid armored chassis
  px(-16, -10, 32, 15, d);
  px(-14, -9, 28, 13, s1);
  px(-12, -8, 24, 10, s2);
  px(-10, -13, 20, 5, s1);
  px(-8, -12, 16, 3, s2);

  // Forged bronze chevron shield crest
  px(-6, -10, 12, 17, bz1);
  px(-5, -9, 10, 15, bz2);
  px(-3, -7, 6, 11, br);
  px(-2, -6, 4, 9, bz2);
  px(-4, 10, 8, 3, bz1);
  px(-2, 11, 4, 2, bz2);

  // Forward ember siege visor slit
  px(-7, 2, 14, 4, o);
  px(-6, 3, 12, 2, em);
  px(-3, 3, 6, 1, pulse || marching ? '#ffffff' : br);
  // Barrel bridge coils
  px(-10, -4, 3, 6, em);
  px(7, -4, 3, 6, em);
}

/**
 * Main entry point for drawing any built-in 32-bit pixel-art enemy.
 * Supports arbitrary rotation, preview scaling, crisp white hit-flash,
 * AND Zero-Day Infected Aurex-style silhouette gradient aura + subtle glitch FX!
 */
export function drawSaturnEnemySprite(ctx, e, time = 0, overrideScale = null) {
  if (e && e.ghostOffscreen) return;
  if (e && e.type === 'BIT_BUG' && e.bitBugMaterializing) {
    const prog = clamp(e.bitBugMatProg || 0, 0, 1);
    if (prog <= 0.001) return;
    const rx = Math.round(e.x);
    const ry = Math.round(e.y);
    const drawScale = overrideScale !== null ? overrideScale : 1;
    const seed = (e.id || 1) * 19.3;
    const tick = Math.floor(time * 28 + seed);

    ctx.save();
    ctx.translate(rx, ry);
    if (drawScale !== 1) ctx.scale(drawScale, drawScale);

    // 1) Converging 32-bit pixel bracket corners & thin-air raster glitch bars
    const spread = Math.round((1 - prog) * 12);
    const bx = 18 + spread;
    const by = 15 + Math.round(spread * 0.75);
    const bAlpha = prog < 0.7 ? (0.35 + prog * 0.75) : ((1 - prog) / 0.3) * 0.85;
    ctx.globalAlpha = clamp(bAlpha, 0, 1);
    ctx.fillStyle = tick % 3 === 0 ? '#4a86ff' : (tick % 2 === 0 ? '#8d3dff' : '#ff284d');
    ctx.fillRect(-bx, -by, 4, 1); ctx.fillRect(-bx, -by, 1, 4);
    ctx.fillRect(bx - 4, -by, 4, 1); ctx.fillRect(bx - 1, -by, 1, 4);
    ctx.fillRect(-bx, by - 1, 4, 1); ctx.fillRect(-bx, by - 4, 1, 4);
    ctx.fillRect(bx - 4, by - 1, 4, 1); ctx.fillRect(bx - 1, by - 4, 1, 4);

    // Flickering horizontal compilation scanlines across silhouette span
    const barCount = Math.max(2, Math.round((1 - prog * 0.65) * 9));
    for (let b = 0; b < barCount; b++) {
      const h = Math.sin((seed + b * 31.7 + tick * 1.9) * 12.9898) * 43758.5453;
      const f = h - Math.floor(h);
      const ly = Math.round(-15 + f * 30);
      const lw = 6 + Math.round(((f * 13) % 1) * (16 + spread * 1.4));
      const lx = Math.round(-lw * 0.5 + (f - 0.5) * (14 + spread));
      ctx.globalAlpha = (0.32 + 0.55 * (1 - prog * 0.45));
      ctx.fillStyle = b % 3 === 0 ? '#1c3ba3' : (b % 2 === 0 ? '#6b24a3' : '#ff3b5c');
      ctx.fillRect(lx, ly, lw, 1 + (b % 3 === 0 ? 1 : 0));
    }

    // 2) Stepped 2px horizontal row-by-row pixel sprite assembly straight from thin air!
    if (prog > 0.14 && ensureEnemyScratch()) {
      _enemyCtx.globalCompositeOperation = 'source-over';
      _enemyCtx.globalAlpha = 1;
      _enemyCtx.clearRect(0, 0, SCRATCH_SZ, SCRATCH_SZ);
      _enemyCtx.imageSmoothingEnabled = false;
      drawBitBug32(_enemyCtx, SCRATCH_HALF, SCRATCH_HALF, e, time);
      if (prog > 0.86) {
        _enemyCtx.globalCompositeOperation = 'source-atop';
        _enemyCtx.fillStyle = `rgba(255, 194, 206, ${((prog - 0.86) / 0.14) * 0.52})`;
        _enemyCtx.fillRect(0, 0, SCRATCH_SZ, SCRATCH_SZ);
        _enemyCtx.globalCompositeOperation = 'source-over';
      }

      const norm = clamp((prog - 0.14) / 0.86, 0, 1);
      const rowH = 2;
      const yMin = SCRATCH_HALF - 20;
      const yMax = SCRATCH_HALF + 20;
      const maxJit = Math.pow(1 - norm, 1.55) * 20;
      for (let sy = yMin; sy < yMax; sy += rowH) {
        const rh = Math.sin((seed + sy * 17.3) * 78.233) * 43758.5453;
        const rf = rh - Math.floor(rh);
        if (rf > norm * 1.18) continue;
        const rowVis = clamp((norm * 1.18 - rf) / 0.35, 0, 1);
        const dir = ((sy / rowH) % 2 === 0) ? 1 : -1;
        const shiftX = Math.round(dir * maxJit * (1 - rowVis * 0.6) * (0.4 + rf * 0.8));
        ctx.globalAlpha = clamp(0.35 + norm * 0.65, 0, 1);
        ctx.drawImage(
          _enemyCanvas,
          0, sy, SCRATCH_SZ, rowH,
          -SCRATCH_HALF + shiftX, sy - SCRATCH_HALF, SCRATCH_SZ, rowH
        );
      }
    }
    ctx.restore();
    return;
  }
  const flash = (e.hitFlash || 0) > 0;
  const infected = !!e._drawInfected || (e.infectedTimer || 0) > 0;
  const rx = Math.round(e.x);
  const ry = Math.round(e.y);
  const drawScale = overrideScale !== null ? overrideScale : 1;

  if ((flash || infected) && ensureEnemyScratch()) {
    _enemyCtx.globalCompositeOperation = 'source-over';
    _enemyCtx.globalAlpha = 1;
    _enemyCtx.clearRect(0, 0, SCRATCH_SZ, SCRATCH_SZ);
    _enemyCtx.imageSmoothingEnabled = false;
    drawEnemyBodyDispatch(_enemyCtx, SCRATCH_HALF, SCRATCH_HALF, e, time);

    if (infected) {
      const breath = 0.88 + Math.sin(time * 6.5 + (e.id || 0)) * 0.12;
      // Build exact shape-hugging Palette-A gradient silhouette in _infRimCanvas (mirrors Aurex power-up compositor!)
      _infRimCtx.globalCompositeOperation = 'source-over';
      _infRimCtx.globalAlpha = 1;
      _infRimCtx.clearRect(0, 0, SCRATCH_SZ, SCRATCH_SZ);
      _infRimCtx.imageSmoothingEnabled = false;
      _infRimCtx.drawImage(_enemyCanvas, 0, 0);
      _infRimCtx.globalCompositeOperation = 'source-in';
      _infRimCtx.fillStyle = buildInfectedGradient(_infRimCtx, time, 18, 18, 78, 78);
      _infRimCtx.fillRect(0, 0, SCRATCH_SZ, SCRATCH_SZ);
      _infRimCtx.globalCompositeOperation = 'source-over';

      // Smooth translucent gradient wash over ship pixels
      _enemyCtx.globalCompositeOperation = 'source-atop';
      _enemyCtx.globalAlpha = 0.34 * breath;
      _enemyCtx.fillStyle = buildInfectedGradient(_enemyCtx, time, 18, 18, 78, 78);
      _enemyCtx.fillRect(0, 0, SCRATCH_SZ, SCRATCH_SZ);
      _enemyCtx.globalCompositeOperation = 'source-over';
      _enemyCtx.globalAlpha = 1;
    }

    if (flash) {
      _enemyCtx.globalCompositeOperation = 'source-atop';
      _enemyCtx.fillStyle = 'rgba(255, 255, 255, 0.84)';
      _enemyCtx.fillRect(0, 0, SCRATCH_SZ, SCRATCH_SZ);
      _enemyCtx.globalCompositeOperation = 'source-over';
    }

    ctx.save();
    ctx.translate(rx, ry);
    if (e.angle) ctx.rotate(e.angle);
    if (drawScale !== 1) ctx.scale(drawScale, drawScale);

    if (infected) {
      const breath = 0.88 + Math.sin(time * 6.5 + (e.id || 0)) * 0.12;
      // 1) Soft blurred Palette-A gradient silhouette bloom behind enemy
      ctx.save();
      ctx.filter = 'blur(4px)';
      ctx.globalAlpha = 0.82 * breath;
      ctx.drawImage(_infRimCanvas, -SCRATCH_HALF, -SCRATCH_HALF);
      ctx.filter = 'none';
      // 2) Crisp 1px shape-hugging gradient rim outline
      ctx.globalAlpha = 0.78 * breath;
      ctx.drawImage(_infRimCanvas, -SCRATCH_HALF - 1, -SCRATCH_HALF);
      ctx.drawImage(_infRimCanvas, -SCRATCH_HALF + 1, -SCRATCH_HALF);
      ctx.drawImage(_infRimCanvas, -SCRATCH_HALF, -SCRATCH_HALF - 1);
      ctx.drawImage(_infRimCanvas, -SCRATCH_HALF, -SCRATCH_HALF + 1);
      ctx.restore();
    }

    // 3) Draw enemy body with subtle periodic horizontal pixel-slice glitch when infected!
    const glitchTick = Math.floor(time * 16 + (e.id || 0) * 3.7);
    const doSlice = infected && (glitchTick % 5 === 0 || glitchTick % 13 === 0);
    if (doSlice) {
      const sliceY = 26 + ((glitchTick * 17) % 40);
      const sliceH = 4 + (glitchTick % 4);
      const shiftX = (glitchTick % 2 === 0 ? 1 : -1) * (2 + (glitchTick % 2));
      ctx.drawImage(_enemyCanvas, 0, 0, SCRATCH_SZ, sliceY, -SCRATCH_HALF, -SCRATCH_HALF, SCRATCH_SZ, sliceY);
      ctx.drawImage(_enemyCanvas, 0, sliceY, SCRATCH_SZ, sliceH, -SCRATCH_HALF + shiftX, -SCRATCH_HALF + sliceY, SCRATCH_SZ, sliceH);
      const restY = sliceY + sliceH;
      ctx.drawImage(_enemyCanvas, 0, restY, SCRATCH_SZ, SCRATCH_SZ - restY, -SCRATCH_HALF, -SCRATCH_HALF + restY, SCRATCH_SZ, SCRATCH_SZ - restY);
      // Subtle glitch scanline pixels
      ctx.fillStyle = glitchTick % 2 === 0 ? COLORS.payloadTeal : COLORS.payloadMagenta;
      ctx.fillRect(-SCRATCH_HALF + 28 + shiftX * 2, -SCRATCH_HALF + sliceY, 10, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-SCRATCH_HALF + 44 - shiftX * 2, -SCRATCH_HALF + sliceY + 2, 4, 1);
    } else {
      ctx.drawImage(_enemyCanvas, -SCRATCH_HALF, -SCRATCH_HALF);
    }

    // Tiny intermittent corrupted micro-pixels flickering on infected silhouette
    if (infected && glitchTick % 3 === 0) {
      const r = Math.min(24, (e.hitRadius || 16) + 2);
      const gx = ((glitchTick * 29) % (r * 2)) - r;
      const gy = ((glitchTick * 43) % (r * 2)) - r;
      ctx.fillStyle = glitchTick % 2 === 0 ? COLORS.payloadMagenta : COLORS.payloadTeal;
      ctx.fillRect(gx, gy, 3, 1);
      ctx.fillRect(-gx - 2, -gy, 2, 2);
    }

    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(rx, ry);
  if (e.angle) ctx.rotate(e.angle);
  if (drawScale !== 1) ctx.scale(drawScale, drawScale);
  const hasBugIframes = e.type === 'BIT_BUG' && (e.bitBugSpawnGrace || 0) > 0;
  if (hasBugIframes) {
    const blinkLow = Math.floor(time * 18 + (e.id || 0)) % 2 === 0;
    ctx.globalAlpha = blinkLow ? 0.40 : 0.92;
  }
  drawEnemyBodyDispatch(ctx, 0, 0, e, time);
  if (hasBugIframes) {
    // Crisp subtle white/periwinkle pixel shield corner pips indicating 1.5s death-split i-frames
    const tick = Math.floor(time * 16 + (e.id || 0));
    ctx.globalAlpha = tick % 2 === 0 ? 0.78 : 0.36;
    ctx.fillStyle = tick % 3 === 0 ? '#ffffff' : '#d4dcff';
    ctx.fillRect(-15, -13, 3, 1); ctx.fillRect(-15, -13, 1, 3);
    ctx.fillRect(12, -13, 3, 1);  ctx.fillRect(14, -13, 1, 3);
    ctx.fillRect(-15, 12, 3, 1);  ctx.fillRect(-15, 10, 1, 3);
    ctx.fillRect(12, 12, 3, 1);   ctx.fillRect(14, 10, 1, 3);
  }
  ctx.restore();
}
