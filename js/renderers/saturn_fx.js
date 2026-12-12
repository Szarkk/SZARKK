/* =========================================================================
   32-BIT ARCADE PIXEL FX & EXPLOSION RENDERER
   Provides Sega Saturn / Cave / DoDonPachi style pixel-art combat effects:
   - Player-Skin FX: Pixel plasma bolts, micro-rockets, segmented Red Laser,
     pixel crescent Arc Waves, rotating Cannon Orb + ringed AOE blast,
     pixel-stepped Chain Lightning, and player/clone 32-bit explosions.
   - Enemy-Skin FX: Classic bullet-hell pulsing pixel pellets, Galaga-style
     stepped Tractor Beam rings, pixel-stepped Flux/Null Threads, Pulsar
     pixel Electro Balls / Sparks / Ship Shock Aura, V1 Buff Rings, and
     multi-stage 32-bit Sega Saturn fireball explosions + hot pixel shrapnel.
   ========================================================================= */

import { BEACON_DURATION, BEACON_PULSE_INTERVAL, BEACON_PULSE_RADIUS, BEACON_SHIELD_MAX_HP, COLORS, FORCE_QUIT_TOGGLE_INTERVAL, LOGICAL_H, LOGICAL_W, PLASMA_RING_RADIUS, PLAYER_MIN_Y, SENTRY_SHIELD_HALF_W, getForceQuitEntityLimit } from '../config.js';
import { clamp } from '../utils.js';

// Saved Palette A ("Obsidian Aurora") stops reserved for upcoming enemy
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

function drawPixelDisc(ctx, cx, cy, r, color) {
  const ir = Math.round(r);
  if (ir <= 0) return;
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  ctx.fillStyle = color;
  if (ir === 1) {
    ctx.fillRect(ox, oy, 2, 2);
    return;
  }
  const r2 = ir * ir;
  for (let dy = -ir; dy <= ir; dy += 2) {
    const dx = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
    const sx = ox - (dx & ~1);
    const w = Math.max(2, (dx & ~1) * 2 + 2);
    ctx.fillRect(sx, oy + dy, w, 2);
  }
}

function drawPixelRing(ctx, cx, cy, r, stepSize, color, dots = 24, angleOff = 0) {
  if (r <= 1) return;
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  const sz = Math.max(1, Math.round(stepSize));
  const half = Math.floor(sz * 0.5);
  ctx.fillStyle = color;
  for (let i = 0; i < dots; i++) {
    const a = angleOff + (i / dots) * Math.PI * 2;
    const px = Math.round(ox + Math.cos(a) * r) - half;
    const py = Math.round(oy + Math.sin(a) * r) - half;
    ctx.fillRect(px, py, sz, sz);
  }
}

function drawPixelThickLine(ctx, x0, y0, x1, y1, size, color) {
  if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(x1) || !Number.isFinite(y1)) return;
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  const sz = Math.max(1, Math.round(size));
  const half = Math.floor(sz * 0.5);
  ctx.fillStyle = color;
  const stepStride = sz >= 2 ? 2 : 1;
  const maxSteps = Math.min(2000, dx + dy + 2);
  let count = 0;
  while (count <= maxSteps) {
    if (count % stepStride === 0 || (ix0 === ix1 && iy0 === iy1)) {
      ctx.fillRect(ix0 - half, iy0 - half, sz, sz);
    }
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) { err -= dy; ix0 += sx; }
    if (e2 < dx) { err += dx; iy0 += sy; }
    count++;
  }
}

/* =========================================================================
   1) 32-BIT MULTI-STAGE SEGA SATURN PIXEL EXPLOSIONS & HOT SHRAPNEL
   ========================================================================= */
export function createPixelExplosion(x, y, color, tier = 'MED') {
  const isLarge = tier === 'LARGE';
  const isSmall = tier === 'SMALL';
  const maxLife = isLarge ? 0.48 : (isSmall ? 0.28 : 0.38);
  const baseR = isLarge ? 26 : (isSmall ? 11 : 17);
  const puffCount = isLarge ? 5 : (isSmall ? 2 : 3);
  const puffs = [{ ox: 0, oy: 0, rScale: 1.0, delay: 0 }];
  for (let i = 1; i < puffCount; i++) {
    const a = (i / (puffCount - 1)) * Math.PI * 2 + Math.random() * 0.9;
    const dist = baseR * (0.45 + Math.random() * 0.35);
    puffs.push({
      ox: Math.round(Math.cos(a) * dist),
      oy: Math.round(Math.sin(a) * dist),
      rScale: 0.58 + Math.random() * 0.3,
      delay: 0.03 + i * 0.035
    });
  }
  return {
    x: Math.round(x),
    y: Math.round(y),
    color: color || '#ffd447',
    baseR,
    age: 0,
    maxLife,
    puffs
  };
}

export function renderPixelExplosions(ctx, explosions) {
  if (!explosions || explosions.length === 0) return;
  for (const ex of explosions) {
    const t = clamp(ex.age / Math.max(0.01, ex.maxLife), 0, 1);

    // Expanding stepped pixel shockwave ring on early/mid frames
    if (t < 0.72) {
      const ringR = ex.baseR * (0.45 + t * 1.45);
      const ringDots = ex.baseR >= 22 ? 24 : 16;
      ctx.save();
      ctx.globalAlpha = clamp(1 - t * 1.25, 0, 1);
      drawPixelRing(ctx, ex.x, ex.y, ringR, t < 0.3 ? 3 : 2, t < 0.25 ? '#ffffff' : ex.color, ringDots, t * 1.2);
      ctx.restore();
    }

    // Multi-cluster 32-bit fireball puffs: white flash -> colored plasma -> hollow pixel smoke!
    for (const pf of ex.puffs) {
      const pt = clamp((ex.age - pf.delay) / Math.max(0.01, ex.maxLife - pf.delay), 0, 1);
      if (pt <= 0 || pt >= 1) continue;
      const px = ex.x + pf.ox;
      const py = ex.y + pf.oy;
      const curR = ex.baseR * pf.rScale * (pt < 0.32 ? (0.45 + (pt / 0.32) * 0.65) : (1.1 - (pt - 0.32) * 0.35));

      ctx.save();
      if (pt < 0.22) {
        // Stage 1: Blazing incandescent white flash core with colored pixel rim
        drawPixelDisc(ctx, px, py, curR, ex.color);
        drawPixelDisc(ctx, px, py, curR * 0.72, '#ffffff');
      } else if (pt < 0.62) {
        // Stage 2: Full 32-bit fireball (dark ember rim -> bright color -> white hot center)
        ctx.globalAlpha = 0.95;
        drawPixelDisc(ctx, px, py, curR, '#1b1124');
        drawPixelDisc(ctx, px, py, curR * 0.84, ex.color);
        drawPixelDisc(ctx, px - 2, py - 2, curR * 0.48, '#ffffff');
      } else {
        // Stage 3: Hollowing dark pixel smoke & fading hot ember sparks
        const fade = clamp(1 - (pt - 0.62) / 0.38, 0, 1);
        ctx.globalAlpha = fade * 0.85;
        drawPixelRing(ctx, px, py, curR * 0.72, 4, '#24293b', 10, pf.delay * 14);
        drawPixelRing(ctx, px, py, curR * 0.86, 2, ex.color, 8, -pf.delay * 18);
      }
      ctx.restore();
    }
  }
}

export function drawPixelShrapnelParticle(ctx, pt) {
  const ratio = clamp(pt.life / pt.maxLife, 0, 1);
  const sz = ratio > 0.55 ? Math.max(2, Math.round(pt.size * 0.85)) : 2;
  const px = Math.round(pt.x - sz * 0.5);
  const py = Math.round(pt.y - sz * 0.5);
  ctx.save();
  ctx.globalAlpha = ratio;
  ctx.fillStyle = ratio > 0.78 ? '#ffffff' : pt.color;
  ctx.fillRect(px, py, sz, sz);
  ctx.restore();
}

/* =========================================================================
   2) 32-BIT PLAYER WEAPON EFFECTS (FOLLOWS EQUIPPED SHIP SKIN)
   ========================================================================= */
export function drawPixelPlayerBullet(ctx, b, time = 0) {
  const bx = Math.round(b.x);
  const by = Math.round(b.y);
  if (b.ricochet) {
    // High-voltage electric yellow-white ricocheted enemy bullet!
    const pulse = Math.floor(time * 26 + bx) % 2;
    ctx.save();
    ctx.fillStyle = COLORS.yellowOrange;
    ctx.fillRect(bx - 4, by - 4, 8, 8);
    ctx.fillStyle = COLORS.yellow;
    ctx.fillRect(bx - 3, by - 3, 6, 6);
    ctx.fillRect(bx - (pulse ? 6 : 5), by - 1, pulse ? 12 : 10, 2);
    ctx.fillRect(bx - 1, by - (pulse ? 6 : 5), 2, pulse ? 12 : 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - 2, by - 2, 4, 4);
    ctx.restore();
    return;
  }
  if (b.zeroDayBullet) {
    // Glitch-magenta & signal-teal Zero-Day Payload pulse bolt!
    const flip = Math.floor(time * 28 + bx) % 2 === 0;
    const jitter = ((Math.floor(time * 36 + by * 0.25) % 3) - 1);
    ctx.save();
    ctx.fillStyle = flip ? COLORS.payloadMagenta : COLORS.payloadTeal;
    ctx.fillRect(bx - 2 + jitter, by - 7, 4, 14);
    ctx.fillStyle = flip ? COLORS.payloadTeal : COLORS.payloadMagenta;
    ctx.fillRect(bx - 3 - jitter, by - 2, 6, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - 1, by - 6, 2, 11);
    ctx.restore();
    return;
  }
  const isRed = !!b.redLaserBullet;
  const isClone = !!b.cloneBolt;
  const isPurple = !!b.purple && !isClone;

  const outerCol = isRed
    ? (b.weakened ? '#ff7c92' : COLORS.nullRed)
    : (isClone
      ? '#7d38ff'
      : (isPurple
        ? (b.weakened ? '#d96bff' : COLORS.purple)
        : (b.weakened ? '#ff6884' : '#9eeeff')));
  const coreCol = isClone ? '#f0e2ff' : '#ffffff';
  const len = isRed ? 18 : (isClone ? 18 : (isPurple ? 16 : 13));
  const half = Math.floor(len * 0.5);

  ctx.save();
  if (b.slowedByFlux && b.dissolveMax > 0) {
    ctx.globalAlpha = clamp(b.dissolveTimer / 0.65, 0.2, 1);
  }

  // Tapered 32-bit pixel plasma bolt (pointed tip + bright outer sleeve + blazing white core)
  ctx.fillStyle = outerCol;
  ctx.fillRect(bx - 1, by - half - 1, 2, 2);
  ctx.fillRect(bx - 2, by - half + 1, 4, len - 3);
  ctx.fillRect(bx - 1, by + half - 2, 2, 3);

  ctx.fillStyle = coreCol;
  ctx.fillRect(bx - 1, by - half + 1, 2, len - 4);

  // Pixel trailing vapor dot
  if (Math.floor(time * 24 + bx) % 2 === 0) {
    ctx.fillStyle = outerCol;
    ctx.fillRect(bx - 1, by + half + 2, 2, 2);
  }

  // Crisp pixel stasis diamond cage when slowed by a Cyan Flux Thread
  if (b.slowedByFlux) {
    const r = 6;
    ctx.fillStyle = COLORS.cyan;
    ctx.fillRect(bx - r, by - 1, 2, 2);
    ctx.fillRect(bx + r - 2, by - 1, 2, 2);
    ctx.fillRect(bx - 1, by - r, 2, 2);
    ctx.fillRect(bx - 1, by + r - 2, 2, 2);
  }
  ctx.restore();
}

export function drawPixelHomingMissile(ctx, m, time = 0) {
  ctx.save();
  // Stepped 32-bit pixel smoke/plasma trail puffs
  const tLen = m.trail.length;
  for (let k = 0; k < tLen; k++) {
    const frac = (k + 1) / Math.max(1, tLen);
    const sz = frac > 0.65 ? 3 : 2;
    ctx.globalAlpha = frac * 0.72;
    ctx.fillStyle = frac > 0.7 ? '#d4ffff' : COLORS.cyan;
    ctx.fillRect(Math.round(m.trail[k].x - sz * 0.5), Math.round(m.trail[k].y - sz * 0.5), sz, sz);
  }
  ctx.globalAlpha = 1;

  // Discrete 16-step Sega Saturn rotation for crisp pixel rocket silhouette
  const rawAng = m.angle + Math.PI / 2;
  const snappedAng = Math.round(rawAng / (Math.PI / 8)) * (Math.PI / 8);
  ctx.translate(Math.round(m.x), Math.round(m.y));
  ctx.rotate(snappedAng);

  // Flickering pixel thruster plume
  const thr = Math.floor(time * 24 + m.x) % 2;
  ctx.fillStyle = COLORS.cyan;
  ctx.fillRect(-1, 5, 2, 3 + thr * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-1, 5, 2, 2);

  // Dark outline + swept cyan stabilizer fins + white warhead rocket body
  ctx.fillStyle = '#061a2c';
  ctx.fillRect(-2, -9, 4, 15);
  ctx.fillRect(-5, 2, 10, 4);
  ctx.fillStyle = COLORS.cyan;
  ctx.fillRect(-4, 3, 2, 3);
  ctx.fillRect(2, 3, 2, 3);
  ctx.fillRect(-2, -5, 4, 10);
  ctx.fillStyle = '#9efcff';
  ctx.fillRect(-1, -4, 2, 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-1, -8, 2, 5);
  ctx.restore();
}

export function drawPixelRedLaserBeam(ctx, beam, px, py, time = 0) {
  const usePlayerCoords = typeof py === 'number';
  const t = usePlayerCoords ? time : (typeof px === 'number' ? px : 0);
  const bx = Math.round(usePlayerCoords ? (px + (beam.offsetX || 0)) : (beam.x || 0));
  const by1 = Math.round(usePlayerCoords ? (py - 16) : (beam.y1 || 0));
  const by2 = Math.round(beam.y2);
  const h = Math.max(0, by1 - by2);
  if (h <= 0) return;

  const pulse = Math.floor(t * 22) % 2;
  const outerW = pulse ? 10 : 8;
  const midW = pulse ? 6 : 4;

  ctx.save();
  // Soft stepped outer crimson aura sleeve (Design A: Solid Plasma Lance — zero horizontal dashes!)
  ctx.fillStyle = 'rgba(255, 30, 66, 0.24)';
  ctx.fillRect(bx - Math.floor((outerW + 6) / 2), by2, outerW + 6, h);
  ctx.fillStyle = 'rgba(255, 30, 66, 0.55)';
  ctx.fillRect(bx - Math.floor((outerW + 2) / 2), by2, outerW + 2, h);

  // Solid blazing crimson-scarlet plasma column
  ctx.fillStyle = COLORS.nullRed;
  ctx.fillRect(bx - Math.floor(outerW / 2), by2, outerW, h);
  ctx.fillStyle = '#ff6380';
  ctx.fillRect(bx - Math.floor(midW / 2), by2, midW, h);

  // Continuous razor-sharp pure white inner core
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx - 1, by2, 2, h);

  // High-speed vertical white energy slivers racing upward inside the core
  const scroll1 = Math.floor((t * 260) % 28);
  ctx.fillStyle = '#ffffff';
  for (let sy = by1 - scroll1; sy > by2 + 8; sy -= 28) {
    ctx.fillRect(bx - 2, sy - 10, 4, 10);
  }
  const scroll2 = Math.floor((t * 190 + 14) % 34);
  ctx.fillStyle = '#ffb5c4';
  for (let sy = by1 - scroll2; sy > by2 + 6; sy -= 34) {
    const side = ((Math.floor(sy / 34)) % 2 === 0) ? -3 : 2;
    ctx.fillRect(bx + side, sy - 7, 1, 7);
  }

  // Crisp pixel star muzzle flare at fighter nose
  const mf = pulse ? 6 : 5;
  ctx.fillStyle = COLORS.nullRed;
  ctx.fillRect(bx - mf, by1 - 1, mf * 2, 2);
  ctx.fillRect(bx - 1, by1 - mf, 2, mf * 2);
  drawPixelDisc(ctx, bx, by1, 4, '#ff607c');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx - 2, by1 - 2, 4, 4);

  // Pixelated Thread stop / refraction impact flare
  if (beam.hit) {
    const hCol = beam.hitColor || COLORS.nullRed;
    const hr = pulse ? 8 : 6;
    drawPixelDisc(ctx, bx, by2, hr + 2, 'rgba(255, 30, 66, 0.34)');
    ctx.fillStyle = hCol;
    ctx.fillRect(bx - hr, by2 - 1, hr * 2, 2);
    ctx.fillRect(bx - 1, by2 - hr, 2, hr * 2);
    drawPixelDisc(ctx, bx, by2, Math.max(3, hr - 2), hCol);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - 2, by2 - 2, 4, 4);
  }
  ctx.restore();
}

export function drawPixelArcWave(ctx, w, time = 0) {
  const cx = Math.round(w.x);
  const cy = Math.round(w.y + w.radius * 0.52);
  const r = w.radius;
  const aStart = Math.PI * 1.14;
  const aEnd = Math.PI * 1.86;
  const steps = Math.max(18, Math.round(r * 0.38));

  ctx.save();
  // Outer deep purple stepped pixel energy aura
  ctx.fillStyle = '#6f22cc';
  for (let i = 0; i <= steps; i++) {
    const a = aStart + (i / steps) * (aEnd - aStart);
    const px = Math.round(cx + Math.cos(a) * (r + 2)) - 3;
    const py = Math.round(cy + Math.sin(a) * (r + 2)) - 3;
    ctx.fillRect(px, py, 6, 6);
  }

  // Mid bright purple stepped crescent body
  ctx.fillStyle = COLORS.purple;
  for (let i = 0; i <= steps; i++) {
    const a = aStart + (i / steps) * (aEnd - aStart);
    const px = Math.round(cx + Math.cos(a) * r) - 2;
    const py = Math.round(cy + Math.sin(a) * r) - 2;
    ctx.fillRect(px, py, 4, 4);
  }

  // Leading blazing white pixel razor edge
  ctx.fillStyle = '#ffffff';
  for (let i = 1; i < steps; i++) {
    const a = aStart + (i / steps) * (aEnd - aStart);
    const px = Math.round(cx + Math.cos(a) * (r - 2)) - 1;
    const py = Math.round(cy + Math.sin(a) * (r - 2)) - 1;
    ctx.fillRect(px, py, 2, 2);
  }

  // Trailing violet spark pips
  const flick = Math.floor(time * 20) % 2;
  ctx.fillStyle = COLORS.purpleBright;
  for (let i = 2; i < steps - 1; i += 4) {
    const a = aStart + ((i + flick) / steps) * (aEnd - aStart);
    const px = Math.round(cx + Math.cos(a) * (r - 6));
    const py = Math.round(cy + Math.sin(a) * (r - 6));
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.restore();
}

export function drawPixelCannonShot(ctx, c, time = 0) {
  ctx.save();
  // Chunky pixel-square energy trail
  for (let k = 0; k < c.trail.length; k++) {
    const frac = (k + 1) / Math.max(1, c.trail.length);
    const sz = Math.max(4, Math.round(frac * 14));
    ctx.globalAlpha = frac * 0.65;
    ctx.fillStyle = frac > 0.65 ? COLORS.purpleBright : COLORS.purple;
    ctx.fillRect(Math.round(c.trail[k].x - sz * 0.5), Math.round(c.trail[k].y - sz * 0.5), sz, sz);
  }
  ctx.globalAlpha = 1;

  const cx = Math.round(c.x);
  const cy = Math.round(c.y);
  const r = Math.round(c.radius);
  drawPixelDisc(ctx, cx, cy, r + 3, '#4e1594');
  drawPixelDisc(ctx, cx, cy, r + 1, COLORS.purple);
  drawPixelDisc(ctx, cx, cy, r - 2, COLORS.purpleBright);
  drawPixelDisc(ctx, cx, cy, Math.max(4, r - 5), '#ffffff');
  drawPixelRing(ctx, cx, cy, r + 6, 2, '#ffffff', 8, time * 12);
  ctx.restore();
}

export function drawPixelAoeBlast(ctx, bl) {
  const alpha = clamp(bl.life / Math.max(0.01, bl.maxLife), 0, 1);
  const cx = Math.round(bl.x);
  const cy = Math.round(bl.y);
  const r = Math.round(bl.radius);
  ctx.save();
  // Early incandescent pixel core burst
  if (alpha > 0.55) {
    ctx.globalAlpha = (alpha - 0.55) * 1.4;
    drawPixelDisc(ctx, cx, cy, r * 0.45, COLORS.purple);
    drawPixelDisc(ctx, cx, cy, r * 0.22, '#ffffff');
  }
  // Stepped expanding 32-bit multi-ring plasma shockwaves
  ctx.globalAlpha = alpha;
  const dots = Math.max(24, Math.min(72, Math.round(r * 0.34)));
  drawPixelRing(ctx, cx, cy, r + 2, 4, '#6d1fd6', dots, alpha * 1.2);
  drawPixelRing(ctx, cx, cy, r, 3, COLORS.purpleBright, dots, -alpha * 0.8);
  drawPixelRing(ctx, cx, cy, Math.max(6, r - 6), 2, '#ffffff', Math.round(dots * 0.7), alpha * 2.1);
  ctx.restore();
}

export function drawPixelChainLightning(ctx, bolt) {
  const alpha = clamp(bolt.life / Math.max(0.01, bolt.maxLife), 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let si = 0; si < bolt.segments.length; si++) {
    const pts = bolt.segments[si];
    if (pts.length < 2) continue;
    const isBranch = bolt.branchStartIdx !== undefined && si >= bolt.branchStartIdx;
    const outerSz = isBranch ? 3 : 4;
    const midSz = isBranch ? 2 : 3;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1];
      const b = pts[k];
      drawPixelThickLine(ctx, a.x, a.y, b.x, b.y, outerSz, COLORS.yellowOrange);
      drawPixelThickLine(ctx, a.x, a.y, b.x, b.y, midSz, COLORS.yellow);
      drawPixelThickLine(ctx, a.x, a.y, b.x, b.y, 1, '#ffffff');
    }
  }
  ctx.restore();
}

/**
 * Full-screen Vertical + Horizontal Cross Lightning Death Animation!
 * Used identically on BOTH 32-Bit Aurex Fighter AND Alpha Test legacy skin.
 */
export function drawDeathCrossLightning(ctx, cl, time = 0) {
  const t = clamp(cl.age / Math.max(0.01, cl.maxLife), 0, 1);
  const fade = t < 0.16 ? (t / 0.16) : Math.pow(1 - (t - 0.16) / 0.84, 1.35);
  const cx = Math.round(cl.x);
  const cy = Math.round(cl.y);
  const stepTick = Math.floor(time * 28 + cl.seed * 7);

  // Deterministic pseudo-random helper per frame tick so lightning crackles crisply without GC
  const hash = (n) => {
    const s = Math.sin(n * 127.1 + stepTick * 311.7 + cl.seed * 19.3) * 43758.5453;
    return s - Math.floor(s);
  };

  // Beam thickness swells violently on impact then narrows cleanly as it fades
  const env = t < 0.14 ? (0.45 + (t / 0.14) * 0.55) : Math.max(0.15, 1 - (t - 0.14) * 0.95);
  const auraW = Math.max(4, Math.round(28 * env));
  const midW = Math.max(2, Math.round(14 * env));
  const coreW = Math.max(2, Math.round(6 * env));

  ctx.save();

  // 1) Translucent full-screen golden-amber outer glow sleeves (Vertical + Horizontal Cross)
  ctx.globalAlpha = fade * 0.42;
  ctx.fillStyle = COLORS.yellowOrange;
  ctx.fillRect(cx - Math.floor(auraW / 2), 0, auraW, LOGICAL_H);
  ctx.fillRect(0, cy - Math.floor(auraW / 2), LOGICAL_W, auraW);

  // 2) Blazing neon yellow main cross plasma columns
  ctx.globalAlpha = fade * 0.88;
  ctx.fillStyle = COLORS.yellow;
  ctx.fillRect(cx - Math.floor(midW / 2), 0, midW, LOGICAL_H);
  ctx.fillRect(0, cy - Math.floor(midW / 2), LOGICAL_W, midW);

  // 3) White-hot center spines
  ctx.globalAlpha = fade;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - Math.floor(coreW / 2), 0, coreW, LOGICAL_H);
  ctx.fillRect(0, cy - Math.floor(coreW / 2), LOGICAL_W, coreW);

  // 4) Dual jagged high-voltage stepped lightning strands crackling along BOTH full-screen axes!
  const jitterAmp = Math.round(15 * env + 4);
  for (let strand = 0; strand < 2; strand++) {
    const col = strand === 0 ? '#ffffff' : COLORS.yellow;
    const sz = strand === 0 ? 2 : 3;
    ctx.globalAlpha = fade * (strand === 0 ? 0.96 : 0.78);

    // Vertical jagged lightning strand (y = 0 -> LOGICAL_H)
    let prevX = cx;
    let prevY = 0;
    const vStep = 28;
    for (let y = vStep; y <= LOGICAL_H + vStep; y += vStep) {
      const ny = Math.min(LOGICAL_H, y);
      const jx = ny >= LOGICAL_H ? cx : Math.round(cx + (hash(y * 0.13 + strand * 51) - 0.5) * 2 * jitterAmp);
      drawPixelThickLine(ctx, prevX, prevY, jx, ny, sz, col);
      prevX = jx;
      prevY = ny;
    }

    // Horizontal jagged lightning strand (x = 0 -> LOGICAL_W)
    let hPrevX = 0;
    let hPrevY = cy;
    const hStep = 26;
    for (let x = hStep; x <= LOGICAL_W + hStep; x += hStep) {
      const nx = Math.min(LOGICAL_W, x);
      const jy = nx >= LOGICAL_W ? cy : Math.round(cy + (hash(x * 0.17 + strand * 97 + 200) - 0.5) * 2 * jitterAmp);
      drawPixelThickLine(ctx, hPrevX, hPrevY, nx, jy, sz, col);
      hPrevX = nx;
      hPrevY = jy;
    }
  }

  // 5) Blazing central detonation rings & cross-star flash right at player's death point (cx, cy)
  const ringR = Math.round(14 + t * 58);
  ctx.globalAlpha = fade * 0.9;
  drawPixelRing(ctx, cx, cy, ringR, 3, COLORS.yellow, 24, t * 2.2);
  if (t < 0.6) {
    ctx.globalAlpha = (1 - t / 0.6) * 0.95;
    drawPixelRing(ctx, cx, cy, Math.round(8 + t * 38), 2, '#ffffff', 16, -t * 3.0);
    drawPixelDisc(ctx, cx, cy, Math.round((1 - t / 0.6) * 20), '#ffffff');
  }

  ctx.restore();
}

/**
 * 32-bit Arc-Clamp Rings (Yellow + Cyan + White, zero purple) for fire-disabled enemies!
 * Supports depth-sorted `pass`: 'back' (behind enemy), 'front' (in front), or 'both'.
 */
export function drawEnemyFireDisabledSparks(ctx, e, time = 0, isPixel = true, pass = 'both') {
  const rx = Math.round(e.x);
  const ry = Math.round(e.y);
  const baseR = Math.max(12, Math.round((e.hitRadius || 16) + 3));
  const f = Math.floor(time * 14);
  const seed = f + ((e.id || 0) * 7);
  const clampPulse = Math.sin(f * 0.55 + (e.id || 0)) * 1.4;
  const ringRx = baseR + clampPulse;
  const ringRy = Math.max(5, Math.round(baseR * 0.34));
  const offY = Math.max(3, Math.round(baseR * 0.28));

  const rings = [
    { tilt: 0.26, rot: f * 0.30 + (e.id || 0), colF: '#ffe640', colM: '#f09a18', colB: '#783c0c', colRim: '#1a0e04', offY: -offY },
    { tilt: -0.26, rot: -f * 0.30 + 1.2 + (e.id || 0), colF: '#2be8ff', colM: '#129cd6', colB: '#0f4470', colRim: '#061526', offY }
  ];

  const drawPass = (backPass) => {
    if (isPixel) {
      const steps = Math.max(24, Math.min(40, Math.round(ringRx * 1.6)));
      for (const rg of rings) {
        const cosT = Math.cos(rg.tilt);
        const sinT = Math.sin(rg.tilt);
        for (let i = 0; i < steps; i++) {
          const a = rg.rot + (i / steps) * Math.PI * 2;
          const s = Math.sin(a);
          if ((s < 0) !== backPass) continue;
          const ex = Math.cos(a) * ringRx;
          const ey = s * ringRy;
          const px = Math.round(rx + ex * cosT - ey * sinT);
          const py = Math.round(ry + rg.offY + ex * sinT + ey * cosT);
          if (s < 0) {
            ctx.fillStyle = rg.colB;
            ctx.fillRect(px, py, 2, 1);
          } else {
            ctx.fillStyle = rg.colRim;
            ctx.fillRect(px, py - 1, 2, 3);
            ctx.fillStyle = (i % 6 === 0) ? '#ffffff' : rg.colF;
            ctx.fillRect(px, py, 2, 1);
            ctx.fillStyle = rg.colM;
            ctx.fillRect(px, py + 1, 1, 1);
          }
        }
      }
    } else {
      for (const rg of rings) {
        ctx.save();
        ctx.translate(rx, ry + rg.offY);
        ctx.rotate(rg.tilt);
        ctx.strokeStyle = backPass ? rg.colB : rg.colF;
        ctx.shadowColor = backPass ? 'transparent' : rg.colF;
        ctx.shadowBlur = backPass ? 0 : 8;
        ctx.lineWidth = backPass ? 1.4 : 2.1;
        ctx.beginPath();
        ctx.ellipse(0, 0, ringRx, ringRy, 0, backPass ? Math.PI : 0, backPass ? Math.PI * 2 : Math.PI);
        ctx.stroke();
        ctx.restore();
      }
    }
  };

  ctx.save();
  if (pass === 'back' || pass === 'both') drawPass(true);
  if (pass === 'front' || pass === 'both') {
    drawPass(false);
    // Periodic fizzle spark pop near enemy firing bay
    if (f % 7 < 3) {
      const sx = rx + (((seed % 3) - 1) * Math.max(4, Math.round(baseR * 0.35)));
      const sy = ry + baseR - 4;
      const fizzCol = (seed % 2 === 0) ? '#ffe640' : '#2be8ff';
      if (isPixel) {
        drawPixelStarGlint(ctx, sx, sy, 2, fizzCol, '#ffffff', 1);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = fizzCol;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

/* =========================================================================
   3) 32-BIT ENEMY HAZARD & MECHANIC EFFECTS (FOLLOWS EQUIPPED ENEMY SKIN)
   ========================================================================= */
export function drawPixelEnemyBullet(ctx, eb, time = 0) {
  const bx = Math.round(eb.x);
  const by = Math.round(eb.y);
  const pulse = Math.floor(time * 16 + bx * 0.1 + by * 0.1) % 2;

  // Metamorph custom bullet design: Flipped Solo Polymorph Lock-On Seeker Lance (Signal Teal + Glitch Magenta!)
  if (eb.metamorphLock) {
    ctx.save();
    const tealMain = COLORS.payloadTeal;
    const magAccent = COLORS.payloadMagenta;
    const tLen = eb.trail ? eb.trail.length : 0;
    for (let k = 0; k < tLen; k++) {
      const frac = (k + 1) / Math.max(1, tLen);
      const sz = frac > 0.65 ? 4 : 2;
      ctx.globalAlpha = frac * 0.58;
      ctx.fillStyle = k % 2 === 0 ? tealMain : magAccent;
      ctx.fillRect(Math.round(eb.trail[k].x - sz * 0.5), Math.round(eb.trail[k].y - sz * 0.5), sz, sz);
    }
    ctx.globalAlpha = 1;
    const ang = Math.atan2(eb.vy || 1, eb.vx || 0) - Math.PI * 0.5;
    ctx.translate(bx, by);
    ctx.rotate(ang);
    // Crisp 1px dark silhouette perimeter
    ctx.fillStyle = '#0B0E16';
    ctx.fillRect(-5, -8, 10, 12);
    ctx.fillRect(-4, 4, 8, 5);
    ctx.fillRect(-2, 9, 4, 4);
    // Signal Teal arrowhead armor & bright teal side fins
    ctx.fillStyle = '#129E88';
    ctx.fillRect(-4, -7, 8, 10);
    ctx.fillRect(-3, 3, 6, 5);
    ctx.fillRect(-1, 8, 2, 4);
    ctx.fillStyle = tealMain;
    ctx.fillRect(-4, -5, 2, 5);
    ctx.fillRect(2, -5, 2, 5);
    // Glitch Magenta core & blazing white seeker spine
    ctx.fillStyle = magAccent;
    ctx.fillRect(-2, -6, 4, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1, -4, 2, 12);
    if (pulse) {
      ctx.fillStyle = '#C8FFF3';
      ctx.fillRect(-4, -2, 1, 2);
      ctx.fillRect(3, -2, 1, 2);
    }
    ctx.restore();
    return;
  }

  if (eb.ghostFireball) {
    // 1st-Form Ghost Process oversized 3x Obsidian Aurora glitch fireball (radius ~13px!)
    const r = Math.round(eb.radius || 13);
    const tick = Math.floor(time * 22 + (eb.age || 0) * 18);
    ctx.save();
    if (eb.trail && eb.trail.length > 0) {
      const tLen = eb.trail.length;
      for (let k = 0; k < tLen; k++) {
        const frac = (k + 1) / tLen;
        const pt = eb.trail[k];
        const sw = Math.max(3, Math.round(r * 1.15 * frac));
        const sh = Math.max(2, Math.round(4 * frac));
        const jx = (((tick + k * 7) % 5) - 2) * 2;
        ctx.globalAlpha = frac * 0.62;
        ctx.fillStyle = k % 3 === 0 ? COLORS.ghostViolet : (k % 2 === 0 ? COLORS.ghostBlue : COLORS.ghostCyan);
        ctx.fillRect(Math.round(pt.x - sw * 0.5 + jx), Math.round(pt.y - sh * 0.5), sw, sh);
      }
      ctx.globalAlpha = 1;
    }
    // Outer spectral white rim -> obsidian void shell -> scrolling aurora fire -> blinding core
    drawPixelDisc(ctx, bx, by, r, '#f5f8ff');
    drawPixelDisc(ctx, bx, by, r - 2, '#06080f');
    drawPixelDisc(ctx, bx, by, r - 3, sampleObsidianAuroraGradient(time * 0.9 + 0.5));
    drawPixelDisc(ctx, bx, by, Math.max(4, r - 6), sampleObsidianAuroraGradient(time * 0.9));
    drawPixelDisc(ctx, bx, by, Math.max(2, r - 9), '#ffffff');
    // Flickering horizontal glitch flame licks around orb
    for (let f = 0; f < 4; f++) {
      const gy = by + (((tick * 5 + f * 9) % (r * 2)) - r);
      const gw = 6 + ((tick + f * 3) % 10);
      const gx = bx - Math.floor(gw * 0.5) + (((tick + f) % 3) - 1) * 4;
      ctx.fillStyle = f % 2 === 0 ? COLORS.ghostCyan : COLORS.ghostViolet;
      ctx.fillRect(gx, gy, gw, 2);
    }
    ctx.restore();
    return;
  }

  ctx.save();
  // High-contrast 1px dark rim -> bright colored 32-bit diamond/orb -> pulsing white core!
  ctx.fillStyle = '#050812';
  ctx.fillRect(bx - 3, by - 5, 6, 10);
  ctx.fillRect(bx - 5, by - 3, 10, 6);

  ctx.fillStyle = eb.color || COLORS.nullRed;
  ctx.fillRect(bx - 2, by - 4, 4, 8);
  ctx.fillRect(bx - 4, by - 2, 8, 4);
  ctx.fillRect(bx - 3, by - 3, 6, 6);

  ctx.fillStyle = '#ffffff';
  if (pulse) {
    ctx.fillRect(bx - 2, by - 2, 4, 4);
  } else {
    ctx.fillRect(bx - 1, by - 2, 2, 4);
    ctx.fillRect(bx - 2, by - 1, 4, 2);
  }
  ctx.restore();
}

export function drawPixelTractorBeam(ctx, boss, time = 0, capturing = false) {
  const bx = Math.round(boss.x);
  const topY = Math.round(boss.y + 14);
  const botY = Math.round(LOGICAL_H - 18);
  const topHalfW = 14;
  const botHalfW = 54;
  const spanY = Math.max(1, botY - topY);
  const edgeCol = capturing ? COLORS.emerald : COLORS.cyan;

  ctx.save();
  // 1) Stepped horizontal scanline cone tint (authentic 32-bit arcade beam cone!)
  for (let sy = topY; sy < botY; sy += 4) {
    const f = (sy - topY) / spanY;
    const hw = Math.round(topHalfW + (botHalfW - topHalfW) * f);
    const alpha = (capturing ? 0.24 : 0.16) * (1 - f * 0.45);
    ctx.fillStyle = capturing
      ? `rgba(0, 255, 185, ${alpha.toFixed(3)})`
      : `rgba(0, 232, 255, ${alpha.toFixed(3)})`;
    ctx.fillRect(bx - hw, sy, hw * 2, 2);
  }

  // 2) Crisp pixel-stepped outer beam cone rails
  drawPixelThickLine(ctx, bx - topHalfW, topY, bx - botHalfW, botY, 2, edgeCol);
  drawPixelThickLine(ctx, bx + topHalfW, topY, bx + botHalfW, botY, 2, edgeCol);

  // 3) Classic Galaga '88 / Sega Saturn cascading horizontal pixel tractor rings!
  const ringCount = 9;
  const speed = capturing ? 1.05 : 0.7;
  for (let i = 0; i < ringCount; i++) {
    const phase = ((i / ringCount) + time * speed) % 1;
    const ry = Math.round(topY + phase * spanY);
    const hw = Math.round(topHalfW + (botHalfW - topHalfW) * phase) - 3;
    const alpha = Math.sin(phase * Math.PI) * 0.92;
    ctx.globalAlpha = alpha;
    const mainRingCol = (i % 2 === 0) ? COLORS.emerald : COLORS.cyan;
    ctx.fillStyle = mainRingCol;
    ctx.fillRect(bx - hw, ry, hw * 2, 3);
    // Crisp white specular core strip & bright pixel endcaps
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - hw + 2, ry + 1, Math.max(2, hw * 2 - 4), 1);
    ctx.fillRect(bx - hw - 1, ry, 2, 3);
    ctx.fillRect(bx + hw - 1, ry, 2, 3);
  }
  ctx.restore();
}

export function drawPixelThreadTrail(ctx, trail) {
  const isNull = trail.variant === 'NULL';
  const hitFlash = trail.flashTimer > 0;
  // Subtle hot-crimson pulse when damaged (never flashes distracting solid white!)
  const mainCol = isNull
    ? (hitFlash ? '#ff5c7c' : COLORS.nullRed)
    : (hitFlash ? '#72f9ff' : COLORS.cyan);
  const coreCol = isNull
    ? (hitFlash ? '#ffb8c8' : '#ffdbe4')
    : '#e2ffff';
  const outerSz = isNull ? 5 : 4;
  const coreSz = (isNull && hitFlash) ? 2 : 1;

  for (const seg of trail.segments) {
    const alpha = clamp(seg.life / 0.55, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    drawPixelThickLine(ctx, seg.x1, seg.y1, seg.x2, seg.y2, outerSz, mainCol);
    drawPixelThickLine(ctx, seg.x1, seg.y1, seg.x2, seg.y2, coreSz, coreCol);
    ctx.restore();
  }

  // Crisp integer-snapped Thread durability pips (Null = 5 red hits, Flux = 10 cyan refractions)
  if (trail.hitsRemaining < trail.maxHits && trail.segments.length > 0) {
    const midSeg = trail.segments[Math.floor(trail.segments.length / 2)];
    const mx = Math.round((midSeg.x1 + midSeg.x2) * 0.5);
    const my = Math.round((midSeg.y1 + midSeg.y2) * 0.5 - 12);
    const pipW = isNull ? 4 : 3;
    const pipGap = isNull ? 2 : 1;
    const totalW = trail.maxHits * pipW + (trail.maxHits - 1) * pipGap;
    const startX = Math.round(mx - totalW * 0.5);
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 14, 0.88)';
    ctx.fillRect(startX - 1, my - 1, totalW + 2, 5);
    for (let p = 0; p < trail.maxHits; p++) {
      ctx.fillStyle = p < trail.hitsRemaining ? (isNull ? COLORS.nullRed : COLORS.cyan) : 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(startX + p * (pipW + pipGap), my, pipW, 3);
    }
    ctx.restore();
  }
}

export function drawPixelElectroBall(ctx, eb, time = 0) {
  const bx = Math.round(eb.x);
  const by = Math.round(eb.y);
  const pulse = Math.floor(time * 18 + (eb.phase || 0) * 4) % 2;
  const r = Math.round((eb.radius || 13) + (pulse ? 1 : 0));

  ctx.save();
  // Stepped 32-bit layered electric sphere
  drawPixelDisc(ctx, bx, by, r, '#45220c');
  drawPixelDisc(ctx, bx, by, r - 2, COLORS.yellowOrange);
  drawPixelDisc(ctx, bx, by, r - 4, COLORS.yellow);
  drawPixelDisc(ctx, bx, by, Math.max(3, r - 7), '#ffffff');

  // Crackling pixel-stepped white electric filaments dancing across the orb!
  for (let k = 0; k < 3; k++) {
    const a = time * 9 + (eb.phase || 0) + (k * Math.PI * 2) / 3;
    const mx = bx + Math.cos(a + 0.38) * (r * 0.55);
    const my = by + Math.sin(a + 0.38) * (r * 0.55);
    const ex = bx + Math.cos(a) * (r + 2);
    const ey = by + Math.sin(a) * (r + 2);
    drawPixelThickLine(ctx, bx, by, mx, my, 2, '#ffffff');
    drawPixelThickLine(ctx, mx, my, ex, ey, 2, pulse ? '#ffffff' : COLORS.yellow);
  }
  ctx.restore();
}

export function drawPixelPulsarSpark(ctx, sp) {
  ctx.save();
  for (let k = 0; k < sp.trail.length; k++) {
    const frac = (k + 1) / Math.max(1, sp.trail.length);
    const sz = frac > 0.65 ? 3 : 2;
    ctx.globalAlpha = 0.3 + frac * 0.7;
    ctx.fillStyle = frac > 0.68 ? '#ffffff' : COLORS.yellow;
    ctx.fillRect(Math.round(sp.trail[k].x - sz * 0.5), Math.round(sp.trail[k].y - sz * 0.5), sz, sz);
  }
  ctx.globalAlpha = 1;
  const sx = Math.round(sp.x);
  const sy = Math.round(sp.y);
  // Crisp pixel cross-star spark tip
  ctx.fillStyle = COLORS.yellow;
  ctx.fillRect(sx - 4, sy - 1, 8, 2);
  ctx.fillRect(sx - 1, sy - 4, 2, 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx - 2, sy - 2, 4, 4);
  ctx.restore();
}

/**
 * 32-bit Tesla Orbit Coils (Yellow + Cyan + White, zero purple) for the 2.0s Chain Lightning Shield!
 * Supports depth-sorted `pass`: 'back' (behind Aurex), 'front' (in front), or 'both'.
 */
export function drawLightningShield(ctx, px, py, dual, time = 0, fade = 1, isPixel = true, pass = 'both') {
  if (fade <= 0.01) return;
  const cx = Math.round(px);
  const cy = Math.round(py);
  const f = Math.floor(time * 14);
  const rxBase = dual ? 39 : 29;
  const ryBase = dual ? 13 : 11;

  const rings = [
    { rx: rxBase, ry: ryBase, tilt: 0.46, rot: f * 0.24, front: '#ffe640', mid: '#f09a18', back: '#7a440c', rim: '#1a0e04' },
    { rx: rxBase, ry: ryBase, tilt: -0.46, rot: -f * 0.21 + 1.4, front: '#2be8ff', mid: '#129cd6', back: '#0f4470', rim: '#061526' }
  ];

  const drawRingHalf = (backPass) => {
    if (isPixel) {
      const steps = dual ? 50 : 42;
      for (const rg of rings) {
        const cosT = Math.cos(rg.tilt);
        const sinT = Math.sin(rg.tilt);
        for (let i = 0; i < steps; i++) {
          const a = rg.rot + (i / steps) * Math.PI * 2;
          const s = Math.sin(a);
          if ((s < 0) !== backPass) continue;
          const ex = Math.cos(a) * rg.rx;
          const ey = s * rg.ry;
          const x = Math.round(cx + ex * cosT - ey * sinT);
          const y = Math.round(cy + ex * sinT + ey * cosT);
          if (s < 0) {
            ctx.fillStyle = rg.back;
            ctx.fillRect(x, y, 2, 1);
          } else {
            ctx.fillStyle = rg.rim;
            ctx.fillRect(x, y - 1, 2, 3);
            ctx.fillStyle = (i % 7 === 0) ? '#ffffff' : rg.front;
            ctx.fillRect(x, y, 2, 2);
            ctx.fillStyle = rg.mid;
            ctx.fillRect(x, y + 1, 1, 1);
          }
        }
      }
    } else {
      for (const rg of rings) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rg.tilt);
        ctx.strokeStyle = backPass ? rg.back : rg.front;
        ctx.shadowColor = backPass ? 'transparent' : rg.front;
        ctx.shadowBlur = backPass ? 0 : 12;
        ctx.lineWidth = backPass ? 1.5 : 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, rg.rx, rg.ry, 0, backPass ? Math.PI : 0, backPass ? Math.PI * 2 : Math.PI);
        ctx.stroke();
        ctx.restore();
      }
    }
  };

  ctx.save();
  ctx.globalAlpha = fade;

  if (pass === 'back' || pass === 'both') {
    // Subtle inner cyan-navy Bayer-dithered energy charge behind Aurex (zero purple!)
    if (isPixel) {
      const hrX = dual ? 30 : 21;
      const hrY = 20;
      ctx.fillStyle = '#0d4675';
      for (let dy = -hrY; dy <= hrY; dy += 2) {
        for (let dx = -hrX; dx <= hrX; dx += 2) {
          const d = Math.hypot(dx / hrX, dy / hrY);
          if (d < 1 && d > 0.64 && bayer2Pass((cx + dx) >> 1, (cy + dy) >> 1, 0.34)) {
            ctx.fillRect(cx + dx, cy + dy, 2, 2);
          }
        }
      }
    } else {
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rxBase + 4);
      g.addColorStop(0, 'rgba(43, 232, 255, 0.16)');
      g.addColorStop(0.6, 'rgba(255, 230, 64, 0.10)');
      g.addColorStop(1, 'rgba(43, 232, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rxBase + 4, 0, Math.PI * 2);
      ctx.fill();
    }
    drawRingHalf(true);
  }

  if (pass === 'front' || pass === 'both') {
    drawRingHalf(false);
    // Live yellow/white bridging voltage bolt + orbiting yellow & cyan star glints
    const ba = f * 0.55;
    const bx1 = cx + Math.cos(ba) * (rxBase - 3);
    const by1 = cy - 12 + Math.sin(ba) * 5;
    const bx2 = cx - Math.cos(ba) * (rxBase - 3);
    const by2 = cy + 12 - Math.sin(ba) * 5;
    if (isPixel) {
      if (f % 2 === 0) {
        drawPixelBolt3Tone(
          ctx,
          bx1,
          by1,
          cx + Math.cos(ba + 1.2) * (rxBase - 5),
          cy + 10,
          '#0d4675',
          '#ffe640',
          '#ffffff',
          3.0,
          5,
          f
        );
      }
      drawPixelStarGlint(ctx, bx1, by1, 2, '#ffe640', '#ffffff', 1);
      drawPixelStarGlint(ctx, bx2, by2, 2, '#2be8ff', '#ffffff', 1);
    } else {
      ctx.strokeStyle = '#ffffff';
      ctx.shadowColor = COLORS.yellow;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx1, by1);
      ctx.lineTo(cx + Math.cos(ba + 0.6) * (rxBase * 0.65), cy);
      ctx.lineTo(cx + Math.cos(ba + 1.2) * (rxBase - 5), cy + 10);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * 32-bit Player Disable / Fire-Jam VFX:
 * - Gyro-Lock Bands (Yellow + Cyan + White depth highlights, zero purple!)
 * - White-Out Surge Glitch over the hull (pure white & silver-white glitch slices + white static bolts, NO disabled nose tip!)
 * Supports depth-sorted `pass`: 'back' (behind Aurex), 'front' (in front), or 'both'.
 */
export function drawPixelShipShockAura(ctx, px, py, dual, isJam, time = 0, pass = 'both', isPixel = true) {
  const baseX = Math.round(px);
  const baseY = Math.round(py);
  const f = Math.floor(time * 14);
  const offsets = dual ? [-14, 14] : [0];
  const clampPulse = Math.sin(f * (isJam ? 0.50 : 0.34)) * (isJam ? 1.1 : 0.7);
  const spinSpeed = isJam ? 0.28 : 0.18;

  ctx.save();
  if (!isJam) ctx.globalAlpha = 0.76;

  for (let si = 0; si < offsets.length; si++) {
    const cx = baseX + offsets[si];
    const cy = baseY;
    const seed = f + si * 11;
    const rings = [
      { rx: 13.5 + clampPulse, ry: 5.5, tilt: 0.44, rot: f * spinSpeed + si, colF: '#ffe640', colM: '#f09a18', colB: '#783c0c', rim: '#1a0e04', offY: -4 },
      { rx: 13.5 + clampPulse, ry: 5.5, tilt: -0.44, rot: -f * (spinSpeed * 0.92) + 1.3 + si, colF: '#2be8ff', colM: '#129cd6', colB: '#0c3d6b', rim: '#061526', offY: 2 }
    ];

    const drawBands = (backPass) => {
      if (isPixel) {
        const steps = 30;
        for (const rg of rings) {
          const cosT = Math.cos(rg.tilt);
          const sinT = Math.sin(rg.tilt);
          for (let i = 0; i < steps; i++) {
            const a = rg.rot + (i / steps) * Math.PI * 2;
            const s = Math.sin(a);
            if ((s < 0) !== backPass) continue;
            const ex = Math.cos(a) * rg.rx;
            const ey = s * rg.ry;
            const x = Math.round(cx + ex * cosT - ey * sinT);
            const y = Math.round(cy + rg.offY + ex * sinT + ey * cosT);
            if (s < 0) {
              ctx.fillStyle = rg.colB;
              ctx.fillRect(x, y, 2, 1);
            } else {
              ctx.fillStyle = rg.rim;
              ctx.fillRect(x, y - 1, 2, 3);
              ctx.fillStyle = (i % 6 === 0) ? '#ffffff' : rg.colF;
              ctx.fillRect(x, y, 2, 1);
              ctx.fillStyle = rg.colM;
              ctx.fillRect(x, y + 1, 1, 1);
            }
          }
        }
      } else {
        for (const rg of rings) {
          ctx.save();
          ctx.translate(cx, cy + rg.offY);
          ctx.rotate(rg.tilt);
          ctx.strokeStyle = backPass ? rg.colB : rg.colF;
          ctx.shadowColor = backPass ? 'transparent' : rg.colF;
          ctx.shadowBlur = backPass ? 0 : 9;
          ctx.lineWidth = backPass ? 1.3 : 2.0;
          ctx.beginPath();
          ctx.ellipse(0, 0, rg.rx, rg.ry, 0, backPass ? Math.PI : 0, backPass ? Math.PI * 2 : Math.PI);
          ctx.stroke();
          ctx.restore();
        }
      }
    };

    if (pass === 'back' || pass === 'both') {
      drawBands(true);
    }

    if (pass === 'front' || pass === 'both') {
      drawBands(false);

      // White-Out Surge Glitch (with WHITE instead of cyan, replacing the disabled nose tip!)
      const sliceCount = isJam ? 3 : 2;
      for (let k = 0; k < sliceCount; k++) {
        const gy = cy - 11 + ((seed * 5 + k * 7) % 21);
        const gw = 10 + ((seed + k * 4) % 9);
        const gx = cx - Math.floor(gw / 2) + (((seed + k) % 3) - 1) * 3;
        ctx.fillStyle = '#182030';
        ctx.fillRect(gx, gy - 1, gw, 1);
        ctx.fillStyle = k === 0 ? '#ffffff' : '#e6eef8';
        ctx.fillRect(gx, gy, gw, 1);
      }

      // Asymmetric pure-white surge static bolts snapping across the wings & hull (zero cyan!)
      if (isPixel) {
        drawPixelBolt3Tone(ctx, cx - 12, cy + 2, cx + 2, cy - 12, '#222c40', '#dce6f5', '#ffffff', 2.8, 4, seed);
        if (isJam && seed % 2 === 0) {
          drawPixelBolt3Tone(ctx, cx + 11, cy + 3, cx - 3, cy - 7, '#222c40', '#dce6f5', '#ffffff', 2.4, 3, seed + 5);
        }
      } else {
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 10;
        ctx.lineWidth = isJam ? 1.8 : 1.3;
        const midX = cx - 4 + Math.sin(seed * 7.1) * 4;
        const midY = cy - 5 + Math.cos(seed * 5.3) * 3;
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy + 2);
        ctx.lineTo(midX, midY);
        ctx.lineTo(cx + 2, cy - 12);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  ctx.restore();
}

export function drawPixelBuffWave(ctx, bw) {
  const alpha = clamp(bw.life / Math.max(0.01, bw.maxLife), 0, 1);
  const r = Math.round(bw.radius);
  const dots = Math.max(20, Math.min(56, Math.round(r * 0.45)));
  ctx.save();
  ctx.globalAlpha = alpha * 0.9;
  drawPixelRing(ctx, bw.x, bw.y, r, 3, bw.color, dots, alpha * 1.4);
  drawPixelRing(ctx, bw.x, bw.y, Math.max(4, r - 4), 2, '#ffffff', Math.round(dots * 0.7), -alpha * 1.8);
  ctx.restore();
}

/* =========================================================================
   4) SUBTLE SKIN-EXCLUSIVE POWER-UP ACQUISITION & CAPSULE SHIMMER FX
   (Replaces fiery explosions on power-up pickup with clean, sleek resonance
    waves, upward hull scanlines, gentle sparkles, and energy stream glints!)
   ========================================================================= */
export function createPowerupPickupFx(x, y, color, kind = 'SHIP_SYNC', isPixel = true, extra = {}) {
  const isShip = kind === 'SHIP_SYNC';
  const isSpawn = kind === 'CAPSULE_SPAWN';
  const maxLife = isShip ? 0.68 : (isSpawn ? 0.40 : 0.48);
  const moteCount = isShip ? 8 : (isSpawn ? 5 : 7);
  const motes = [];
  for (let i = 0; i < moteCount; i++) {
    const a = (i / moteCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    motes.push({
      ox: isShip ? (Math.random() - 0.5) * 38 : Math.cos(a) * (isSpawn ? 15 : 6),
      oy: isShip ? (4 + Math.random() * 14) : Math.sin(a) * (isSpawn ? 15 : 6),
      vx: isShip ? (Math.random() - 0.5) * 14 : Math.cos(a) * (isSpawn ? -24 : (24 + Math.random() * 20)),
      vy: isShip ? -(26 + Math.random() * 24) : (Math.sin(a) * (isSpawn ? -24 : (20 + Math.random() * 18)) - (isSpawn ? 0 : 12)),
      phase: Math.random() * Math.PI * 2
    });
  }
  return {
    x,
    y,
    color: color || COLORS.cyan,
    kind,
    isPixel,
    age: 0,
    maxLife,
    motes,
    streamToPlayer: !!extra.streamToPlayer,
    curveSide: Math.random() < 0.5 ? -1 : 1
  };
}

export function renderPowerupPickupFx(ctx, list, player, time = 0) {
  if (!list || list.length === 0) return;
  for (const fx of list) {
    const t = clamp(fx.age / Math.max(0.01, fx.maxLife), 0, 1);
    const fade = Math.pow(1 - t, 1.25);
    const isShip = fx.kind === 'SHIP_SYNC';
    const isSpawn = fx.kind === 'CAPSULE_SPAWN';
    const followPlayer = isShip && player && player.alive;
    const baseX = followPlayer ? player.x : fx.x;
    const baseY = followPlayer ? player.y : fx.y;
    const offsets = (followPlayer && player.dual) ? [-14, 14] : [0];

    ctx.save();

    if (fx.isPixel) {
      // --- 32-BIT PIXEL SHIP SKIN SUBTLE POWER-UP FX ---
      if (isShip) {
        const ringR = 12 + t * 24;
        const innerR = 8 + t * 17;
        for (const ox of offsets) {
          const cx = Math.round(baseX + ox);
          const cy = Math.round(baseY);

          // 1) Delicate expanding stepped pixel resonance ring + faint white echo ring
          ctx.globalAlpha = fade * 0.72;
          drawPixelRing(ctx, cx, cy, ringR, 2, fx.color, 20, t * 1.4);
          if (t < 0.72) {
            ctx.globalAlpha = (1 - t / 0.72) * 0.45;
            drawPixelRing(ctx, cx, cy, innerR, 1, '#ffffff', 12, -t * 1.8);
          }

          // 2) Sleek single upward hull sync scanline (glides tail -> nose over first 68%)
          if (t < 0.68) {
            const st = t / 0.68;
            const scanY = Math.round(cy + 14 - st * 32);
            const scanW = Math.max(10, Math.round(28 - Math.abs(st - 0.45) * 18));
            ctx.globalAlpha = Math.sin(st * Math.PI) * 0.85;
            ctx.fillStyle = fx.color;
            ctx.fillRect(cx - Math.floor(scanW * 0.5), scanY, scanW, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(cx - Math.floor(scanW * 0.28), scanY, Math.max(4, Math.floor(scanW * 0.56)), 1);
          }
        }

        // 3) Gentle rising pixel diamond sparkles floating around the fighter wings
        for (const m of fx.motes) {
          const mx = Math.round(baseX + m.ox + m.vx * fx.age);
          const my = Math.round(baseY + m.oy + m.vy * fx.age);
          const twinkle = Math.floor(time * 20 + m.phase * 3) % 2 === 0;
          ctx.globalAlpha = fade * (twinkle ? 0.94 : 0.6);
          ctx.fillStyle = fx.color;
          ctx.fillRect(mx - 1, my - 1, 2, 2);
          if (twinkle) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(mx, my - 2, 1, 4);
            ctx.fillRect(mx - 2, my, 4, 1);
          }
        }
      } else {
        // CAPSULE_OPEN or CAPSULE_SPAWN: clean crystalline ring + soft floating data motes (no fireball!)
        const cx = Math.round(baseX);
        const cy = Math.round(baseY);
        const ringR = isSpawn ? (18 - t * 10) : (8 + t * 17);
        ctx.globalAlpha = fade * (isSpawn ? 0.52 : 0.68);
        drawPixelRing(ctx, cx, cy, ringR, 2, fx.color, 14, (isSpawn ? -1 : 1) * t * 1.6);

        if (!isSpawn && t < 0.45) {
          ctx.globalAlpha = (1 - t / 0.45) * 0.55;
          drawPixelRing(ctx, cx, cy, 4 + t * 14, 1, '#ffffff', 8, -t * 2.2);
        }

        for (const m of fx.motes) {
          const mx = Math.round(cx + m.ox + m.vx * fx.age);
          const my = Math.round(cy + m.oy + m.vy * fx.age);
          ctx.globalAlpha = fade * 0.82;
          ctx.fillStyle = fx.color;
          ctx.fillRect(mx - 1, my - 1, 2, 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(mx, my, 1, 1);
        }

        // Delicate stream of 4 luminous pixel glints flowing from popped capsule -> fighter
        if (fx.streamToPlayer && player && player.alive && t < 0.85) {
          const st = t / 0.85;
          const midX = (fx.x + player.x) * 0.5 + fx.curveSide * 22;
          const midY = (fx.y + player.y) * 0.5;
          for (let k = 0; k < 4; k++) {
            const u = clamp(st - k * 0.09, 0, 1);
            if (u <= 0 || u >= 1) continue;
            const inv = 1 - u;
            const sx = Math.round(inv * inv * fx.x + 2 * inv * u * midX + u * u * player.x);
            const sy = Math.round(inv * inv * fx.y + 2 * inv * u * midY + u * u * player.y);
            ctx.globalAlpha = (1 - k * 0.2) * Math.sin(u * Math.PI) * 0.85;
            ctx.fillStyle = k === 0 ? '#ffffff' : fx.color;
            ctx.fillRect(sx - 1, sy - 1, k === 0 ? 3 : 2, k === 0 ? 3 : 2);
          }
        }
      }
    } else {
      // --- ALPHA TEST LEGACY VECTOR SKIN SUBTLE POWER-UP FX ---
      if (isShip) {
        const ringR = 11 + t * 18;
        for (const ox of offsets) {
          const cx = baseX + ox;
          const cy = baseY;
          ctx.globalAlpha = fade * 0.62;
          ctx.strokeStyle = fx.color;
          ctx.shadowColor = fx.color;
          ctx.shadowBlur = 8;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
          ctx.stroke();

          // Subtle upward neon chevron scan wave over wireframe fighter
          if (t < 0.78) {
            const st = t / 0.78;
            const sy = cy + 12 - st * 26;
            const sw = 12 - Math.abs(st - 0.5) * 6;
            ctx.globalAlpha = Math.sin(st * Math.PI) * 0.78;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(cx - sw, sy + 4);
            ctx.lineTo(cx, sy - 2);
            ctx.lineTo(cx + sw, sy + 4);
            ctx.stroke();
          }
        }
        // Subtle rising neon diamond motes
        ctx.shadowBlur = 6;
        for (const m of fx.motes) {
          const mx = baseX + m.ox + m.vx * fx.age;
          const my = baseY + m.oy + m.vy * fx.age;
          ctx.globalAlpha = fade * 0.82;
          ctx.strokeStyle = fx.color;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(mx, my - 2.4);
          ctx.lineTo(mx + 2.4, my);
          ctx.lineTo(mx, my + 2.4);
          ctx.lineTo(mx - 2.4, my);
          ctx.closePath();
          ctx.stroke();
        }
      } else {
        const ringR = isSpawn ? (18 - t * 10) : (8 + t * 17);
        ctx.globalAlpha = fade * 0.68;
        ctx.strokeStyle = fx.color;
        ctx.shadowColor = fx.color;
        ctx.shadowBlur = 8;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(baseX, baseY, ringR, 0, Math.PI * 2);
        ctx.stroke();

        for (const m of fx.motes) {
          const mx = baseX + m.ox + m.vx * fx.age;
          const my = baseY + m.oy + m.vy * fx.age;
          ctx.globalAlpha = fade * 0.78;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(mx, my, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        if (fx.streamToPlayer && player && player.alive && t < 0.85) {
          const st = t / 0.85;
          const midX = (fx.x + player.x) * 0.5 + fx.curveSide * 22;
          const midY = (fx.y + player.y) * 0.5;
          for (let k = 0; k < 4; k++) {
            const u = clamp(st - k * 0.09, 0, 1);
            if (u <= 0 || u >= 1) continue;
            const inv = 1 - u;
            const sx = inv * inv * fx.x + 2 * inv * u * midX + u * u * player.x;
            const sy = inv * inv * fx.y + 2 * inv * u * midY + u * u * player.y;
            ctx.globalAlpha = (1 - k * 0.2) * Math.sin(u * Math.PI) * 0.85;
            ctx.fillStyle = k === 0 ? '#ffffff' : fx.color;
            ctx.beginPath();
            ctx.arc(sx, sy, k === 0 ? 2.1 : 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    ctx.restore();
  }
}

// Frost Platinum (S4) 3-Panel Hard-Light Aegis stops for Sentry ByteShield & Player Forcefield
const FROST_PLATINUM_STOPS = [
  [92, 118, 255],
  [162, 188, 255],
  [242, 248, 255]
];

function sampleFrostPlatinum(t) {
  const n = FROST_PLATINUM_STOPS.length;
  const u = ((t % 1) + 1) % 1;
  const sc = u * n;
  const i0 = Math.floor(sc) % n;
  const i1 = (i0 + 1) % n;
  const f = sc - Math.floor(sc);
  const a = FROST_PLATINUM_STOPS[i0];
  const b = FROST_PLATINUM_STOPS[i1];
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
}

/**
 * Sector 06 Sentry — 3-Panel Hard-Light Aegis ByteShield (Frost Platinum, 74px curved arc).
 * Center bulkhead snaps online first, then canted left & right flank panels lock into place!
 */
export function drawSentryByteShield(ctx, e, time = 0, isPixel = true) {
  if (!e || e.type !== 'SENTRY') return;
  const prog = clamp(e.shieldProg || 0, 0, 1);
  if (prog <= 0.02 || (e.shieldHp || 0) <= 0) return;

  const ox = Math.round(e.x);
  const oy = Math.round(e.y);
  const halfW = SENTRY_SHIELD_HALF_W;
  const baseY = 23;
  const curveDepth = 9;
  const curveY = (u) => baseY + Math.round((1 - u * u) * curveDepth);
  const flash = (e.shieldFlash || 0) > 0;
  const maxHp = Math.max(1, e.shieldMaxHp || 20);
  const ratio = clamp((e.shieldHp || 0) / maxHp, 0, 1);
  const damaged = ratio <= 0.45;
  const crackFlicker = damaged && (Math.floor(time * 18 + (e.id || 0)) % 3 === 0);
  const shAt = (o) => (flash ? '#ffffff' : sampleFrostPlatinum(time * 0.55 + o));

  ctx.save();
  // Emitter tether particles from Sentry's twin forward shield-forks into the curved bulkhead
  if (prog > 0.2) {
    ctx.globalAlpha = prog * 0.42;
    ctx.fillStyle = flash ? '#ffffff' : COLORS.forcefieldIce;
    for (const sx of [-1, 1]) {
      const ex = ox + sx * 15;
      const ey = oy + 12;
      const tx = ox + sx * Math.round(halfW * 0.65 * prog);
      const ty = oy + curveY(0.65 * prog);
      for (let k = 1; k <= 4; k++) {
        const f = k / 5;
        ctx.fillRect(Math.round(ex + (tx - ex) * f), Math.round(ey + (ty - ey) * f), 2, 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  const centerP = Math.min(1, prog * 1.8);
  const flankP = Math.max(0, Math.min(1, (prog - 0.3) / 0.7));

  if (isPixel) {
    const drawPlate = (x0, x1, plateP, idx) => {
      if (plateP <= 0.05) return;
      const mid = (x0 + x1) * 0.5;
      const cur0 = Math.round(mid + (x0 - mid) * plateP);
      const cur1 = Math.round(mid + (x1 - mid) * plateP);
      for (let dx = cur0; dx <= cur1; dx += 2) {
        const u = dx / halfW;
        const sy = oy + curveY(u);
        const isEdge = dx <= cur0 + 1 || dx >= cur1 - 1;
        if (damaged && idx === 1 && Math.abs(dx - 24) < 3 && crackFlicker) continue;
        if (damaged && idx === -1 && Math.abs(dx + 26) < 3 && !crackFlicker && ratio <= 0.25) continue;
        // Translucent frosted energy depth body
        ctx.globalAlpha = (flash ? 0.65 : 0.36) * plateP;
        ctx.fillStyle = shAt(idx * 0.28 + (dx + halfW) * 0.008);
        ctx.fillRect(ox + dx, sy - 5, 2, 6);
        // Back rail + bright glowing panel seam endcaps
        ctx.globalAlpha = 0.88 * plateP;
        ctx.fillStyle = (isEdge || flash) ? '#ffffff' : shAt(idx * 0.3);
        ctx.fillRect(ox + dx, sy - 5, 2, 1);
        // Crisp curved leading edge + pure frost-white rim
        ctx.globalAlpha = 0.95 * plateP;
        ctx.fillStyle = shAt(idx * 0.25 + 0.15);
        ctx.fillRect(ox + dx, sy - 1, 2, 2);
        ctx.fillStyle = COLORS.forcefieldBright;
        ctx.fillRect(ox + dx, sy + 1, 2, 1);
      }
    };
    drawPlate(-15, 15, centerP, 0);
    drawPlate(-halfW, -18, flankP, -1);
    drawPlate(18, halfW, flankP, 1);
  } else {
    // Alpha Vector crisp 3-Panel curved hard-light plates
    const drawVecPlate = (x0, x1, plateP) => {
      if (plateP <= 0.05) return;
      const mid = (x0 + x1) * 0.5;
      const c0 = mid + (x0 - mid) * plateP;
      const c1 = mid + (x1 - mid) * plateP;
      ctx.globalAlpha = plateP;
      ctx.strokeStyle = flash ? '#ffffff' : COLORS.forcefieldIce;
      ctx.shadowColor = COLORS.forcefieldIce;
      ctx.shadowBlur = flash ? 18 : 12;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      for (let step = 0; step <= 10; step++) {
        const dx = c0 + (c1 - c0) * (step / 10);
        const sy = oy + curveY(dx / halfW);
        if (step === 0) ctx.moveTo(ox + dx, sy);
        else ctx.lineTo(ox + dx, sy);
      }
      ctx.stroke();
      ctx.strokeStyle = COLORS.forcefieldBright;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    };
    drawVecPlate(-15, 15, centerP);
    drawVecPlate(-halfW, -18, flankP);
    drawVecPlate(18, halfW, flankP);
  }

  // Subtle Frost Platinum ByteShield HP bar beneath arc once damaged
  if (prog >= 0.7 && ratio < 0.999) {
    const bw = 46;
    const bx = Math.round(ox - bw * 0.5);
    const by = oy + baseY + curveDepth + 5;
    ctx.globalAlpha = 0.92;
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(6, 10, 26, 0.88)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
    ctx.fillStyle = flash ? '#ffffff' : (ratio <= 0.3 ? COLORS.forcefieldRose : COLORS.forcefieldIce);
    ctx.fillRect(bx, by, Math.max(2, Math.round(bw * ratio)), 2);
  }
  ctx.restore();
}

/**
 * Aurex Personal 10-HP Forcefield — 3-Panel Hard-Light Aegis (Frost Platinum).
 * Auto-materializes smoothly when not shooting; dematerializes cleanly before firing!
 */
export function drawPlayerForcefield(ctx, p, ff, time = 0, isPixel = true) {
  if (!p || !p.alive || !ff || (ff.hp || 0) <= 0) return;
  const prog = clamp(ff.prog || 0, 0, 1);
  if (prog <= 0.02) return;

  const cx = Math.round(p.x);
  const cy = Math.round(p.y);
  const rx = p.dual ? 36 : 23;
  const ry = p.dual ? 23 : 21;
  const flash = (ff.flashTimer || 0) > 0;
  const lowHp = ff.hp <= 3;
  const lowBlink = lowHp && (Math.floor(time * 16) % 4 === 0);
  const shAt = (o) => (flash ? '#ffffff' : sampleFrostPlatinum(time * 0.56 + o));

  const frontP = Math.min(1, prog * 1.7);
  const sideP = Math.max(0, Math.min(1, (prog - 0.25) / 0.75));

  ctx.save();
  if (isPixel) {
    const drawArcPlate = (aStart, aEnd, pVal, idx) => {
      if (pVal <= 0.05) return;
      const mid = (aStart + aEnd) * 0.5;
      const s0 = mid + (aStart - mid) * pVal;
      const s1 = mid + (aEnd - mid) * pVal;
      const steps = p.dual ? 14 : 11;
      for (let i = 0; i <= steps; i++) {
        const a = s0 + (s1 - s0) * (i / steps);
        const x = cx + Math.round(Math.cos(a) * rx);
        const y = cy + Math.round(Math.sin(a) * ry);
        const isCap = i === 0 || i === steps;
        // Inner translucent hard-light glow
        ctx.globalAlpha = (flash ? 0.56 : 0.28) * pVal;
        ctx.fillStyle = lowBlink ? COLORS.forcefieldRose : shAt(idx * 0.3);
        ctx.fillRect(
          cx + Math.round(Math.cos(a) * (rx - 3)) - 1,
          cy + Math.round(Math.sin(a) * (ry - 3)) - 1,
          3,
          3
        );
        // Crisp outer 32-bit panel shell + pure white locking endcaps
        ctx.globalAlpha = 0.96 * pVal;
        ctx.fillStyle = (isCap || flash) ? '#ffffff' : (lowBlink && i % 3 === 0 ? COLORS.forcefieldRose : shAt(idx * 0.25 + (i / steps) * 0.2));
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    };
    drawArcPlate(-Math.PI * 0.76, -Math.PI * 0.24, frontP, 0);
    drawArcPlate(-Math.PI * 1.24, -Math.PI * 0.84, sideP, -1);
    drawArcPlate(-Math.PI * 0.16, Math.PI * 0.24, sideP, 1);
  } else {
    const drawVecArc = (aStart, aEnd, pVal) => {
      if (pVal <= 0.05) return;
      const mid = (aStart + aEnd) * 0.5;
      const s0 = mid + (aStart - mid) * pVal;
      const s1 = mid + (aEnd - mid) * pVal;
      ctx.globalAlpha = pVal;
      ctx.strokeStyle = flash ? '#ffffff' : (lowBlink ? COLORS.forcefieldRose : COLORS.forcefieldIce);
      ctx.shadowColor = COLORS.forcefieldIce;
      ctx.shadowBlur = flash ? 16 : 11;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, s0, s1);
      ctx.stroke();
      ctx.strokeStyle = COLORS.forcefieldBright;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    };
    drawVecArc(-Math.PI * 0.76, -Math.PI * 0.24, frontP);
    drawVecArc(-Math.PI * 1.24, -Math.PI * 0.84, sideP);
    drawVecArc(-Math.PI * 0.16, Math.PI * 0.24, sideP);
  }
  ctx.restore();
}

/* =========================================================================
   5) PLASMA RINGS WEAPON, GUIDED AIM LINE & GLOWING 8s ARENA BORDER
   (Green + Dark Purple + Hints of Yellow — works on 32-Bit & Alpha Test!)
   ========================================================================= */
function raycastToArenaBorder(ox, oy, dx, dy, pad = PLASMA_RING_RADIUS) {
  const minX = pad;
  const maxX = LOGICAL_W - pad;
  const minY = pad;
  const maxY = LOGICAL_H - pad;
  let bestT = Infinity;
  let hitVertical = false;

  if (Math.abs(dx) > 1e-5) {
    const tL = (minX - ox) / dx;
    if (tL > 0.5 && tL < bestT) { bestT = tL; hitVertical = true; }
    const tR = (maxX - ox) / dx;
    if (tR > 0.5 && tR < bestT) { bestT = tR; hitVertical = true; }
  }
  if (Math.abs(dy) > 1e-5) {
    const tT = (minY - oy) / dy;
    if (tT > 0.5 && tT < bestT) { bestT = tT; hitVertical = false; }
    const tB = (maxY - oy) / dy;
    if (tB > 0.5 && tB < bestT) { bestT = tB; hitVertical = false; }
  }
  if (!Number.isFinite(bestT)) {
    return { x: ox, y: oy, rx: dx, ry: dy };
  }
  return {
    x: clamp(ox + dx * bestT, minX, maxX),
    y: clamp(oy + dy * bestT, minY, maxY),
    rx: hitVertical ? -dx : dx,
    ry: hitVertical ? dy : -dy
  };
}

export function drawPixelPlasmaRing(ctx, ring, time = 0) {
  const rx = Math.round(ring.x);
  const ry = Math.round(ring.y);
  const r = Math.round(ring.radius || PLASMA_RING_RADIUS);
  const spin = ring.spin || (time * 8);

  ctx.save();
  // Translucent dark-purple + green stepped plasma afterimage trail
  if (ring.trail && ring.trail.length > 0) {
    const tLen = ring.trail.length;
    for (let k = 0; k < tLen; k += 2) {
      const frac = (k + 1) / Math.max(1, tLen);
      ctx.globalAlpha = frac * 0.34;
      drawPixelRing(
        ctx,
        ring.trail[k].x,
        ring.trail[k].y,
        Math.max(8, r - (1 - frac) * 4),
        2,
        k % 4 === 0 ? COLORS.centophagePurple : COLORS.centoidGreen,
        14,
        spin - (tLen - k) * 0.25
      );
    }
    ctx.globalAlpha = 1;
  }

  // Subtle dark-purple translucent inner energy field (ring remains clearly hollow!)
  ctx.globalAlpha = 0.22;
  drawPixelDisc(ctx, rx, ry, r - 3, '#251766');
  ctx.globalAlpha = 1;

  // Outer dark-purple containment halo -> vibrant acid-green main plasma ring -> crisp lime-white core rim
  drawPixelRing(ctx, rx, ry, r + 1, 4, '#251766', 24, spin * 0.5);
  drawPixelRing(ctx, rx, ry, r, 3, '#4e30b8', 24, -spin * 0.4);
  drawPixelRing(ctx, rx, ry, r - 1, 3, '#2dff7a', 24, spin);
  drawPixelRing(ctx, rx, ry, r - 2, 2, COLORS.centophageAcid, 20, -spin * 0.8);
  drawPixelRing(ctx, rx, ry, r - 4, 1, '#f4ffba', 16, spin * 1.2);

  // 3 orbiting bright yellow plasma spark nodes riding the ring circumference
  for (let k = 0; k < 3; k++) {
    const a = spin * 1.4 + (k * Math.PI * 2) / 3;
    const sx = Math.round(rx + Math.cos(a) * r);
    const sy = Math.round(ry + Math.sin(a) * r);
    ctx.fillStyle = COLORS.yellow;
    ctx.fillRect(sx - 2, sy - 2, 4, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 1, sy - 1, 2, 2);
  }
  ctx.restore();
}

export function drawPlasmaShieldBubble(ctx, player, time = 0, isPixel = true, fadeRatio = 1) {
  if (!player || !player.alive || fadeRatio <= 0.01) return;
  const r = (player.dual ? 33 : 25) + Math.sin(time * 9) * 1.2;
  const px = Math.round(player.x);
  const py = Math.round(player.y);

  ctx.save();
  // Translucent green + dark-purple protective dome fill (clearly reads as a temporary damage-blocking shield!)
  ctx.globalAlpha = 0.24 * fadeRatio;
  if (isPixel) {
    drawPixelDisc(ctx, px, py, r - 1, '#251766');
    ctx.globalAlpha = 0.16 * fadeRatio;
    drawPixelDisc(ctx, px, py, r - 4, '#2dff7a');
  } else {
    const grad = ctx.createRadialGradient(px, py, 3, px, py, r);
    grad.addColorStop(0, 'rgba(37, 23, 102, 0.14)');
    grad.addColorStop(0.68, 'rgba(78, 48, 184, 0.32)');
    grad.addColorStop(1, 'rgba(45, 255, 122, 0.48)');
    ctx.globalAlpha = fadeRatio;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp double-ring shield barrier + orbiting yellow energy nodes
  if (isPixel) {
    ctx.globalAlpha = 0.88 * fadeRatio;
    drawPixelRing(ctx, px, py, r + 2, 3, '#4e30b8', 24, -time * 1.8);
    drawPixelRing(ctx, px, py, r, 2, '#2dff7a', 24, time * 2.2);
    ctx.globalAlpha = 0.72 * fadeRatio;
    drawPixelRing(ctx, px, py, r - 2, 1, '#e8ff9e', 16, -time * 2.6);
    ctx.globalAlpha = 0.95 * fadeRatio;
    for (let k = 0; k < 4; k++) {
      const a = time * 2.8 + k * (Math.PI * 0.5);
      const tx = Math.round(px + Math.cos(a) * (r + 1));
      const ty = Math.round(py + Math.sin(a) * (r + 1));
      ctx.fillStyle = COLORS.yellow;
      ctx.fillRect(tx - 1, ty - 1, 3, 3);
    }
  } else {
    ctx.globalAlpha = 0.9 * fadeRatio;
    ctx.strokeStyle = '#4e30b8';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(px, py, r + 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#2dff7a';
    ctx.shadowColor = COLORS.centophageAcid;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 4; k++) {
      const a = time * 2.8 + k * (Math.PI * 0.5);
      ctx.fillStyle = COLORS.yellow;
      ctx.beginPath();
      ctx.arc(px + Math.cos(a) * (r + 1), py + Math.sin(a) * (r + 1), 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawPlasmaAimGuide(ctx, player, ps, time = 0, isPixel = true) {
  if (!player || !player.alive || !ps) return;
  const dx = Math.cos(ps.aimAngle);
  const dy = Math.sin(ps.aimAngle);
  const hit1 = raycastToArenaBorder(player.x, player.y, dx, dy, PLASMA_RING_RADIUS);
  const hit2 = raycastToArenaBorder(hit1.x, hit1.y, hit1.rx, hit1.ry, PLASMA_RING_RADIUS);

  // Cap bounce preview ray to ~180px so it's super helpful without cluttering the screen
  const bdx = hit2.x - hit1.x;
  const bdy = hit2.y - hit1.y;
  const bLen = Math.hypot(bdx, bdy);
  const previewLen = Math.min(180, bLen);
  const bEndX = bLen > 1 ? hit1.x + (bdx / bLen) * previewLen : hit1.x;
  const bEndY = bLen > 1 ? hit1.y + (bdy / bLen) * previewLen : hit1.y;

  const pulse = 0.72 + Math.sin(time * 12) * 0.28;

  // 1) Temporary damage-blocking protective Plasma Shield bubble around the aiming fighter!
  drawPlasmaShieldBubble(ctx, player, time, isPixel, 1);

  ctx.save();

  // 2) Primary guided aim line (dark purple backing + acid green dash + racing yellow chevrons!)
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#4e30b8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(hit1.x, hit1.y);
  ctx.stroke();

  ctx.globalAlpha = 0.94;
  ctx.strokeStyle = COLORS.centophageAcid;
  ctx.shadowColor = '#2dff7a';
  ctx.shadowBlur = isPixel ? 0 : 10;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -(time * 68);
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(hit1.x, hit1.y);
  ctx.stroke();

  // Ricochet preview ray (translucent violet-green)
  ctx.globalAlpha = 0.52;
  ctx.strokeStyle = COLORS.centophageViolet;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([5, 6]);
  ctx.lineDashOffset = -(time * 52);
  ctx.beginPath();
  ctx.moveTo(hit1.x, hit1.y);
  ctx.lineTo(bEndX, bEndY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Racing yellow spark pips traveling along primary aim line
  const dist1 = Math.hypot(hit1.x - player.x, hit1.y - player.y);
  const step = 48;
  const off = (time * 130) % step;
  ctx.globalAlpha = 0.95;
  ctx.fillStyle = COLORS.yellow;
  for (let d = off; d < dist1 - 10; d += step) {
    const px = Math.round(player.x + dx * d);
    const py = Math.round(player.y + dy * d);
    ctx.fillRect(px - 2, py - 2, 4, 4);
  }

  // 3) Wall impact reticle diamond at first ricochet point
  const hx = Math.round(hit1.x);
  const hy = Math.round(hit1.y);
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = COLORS.yellow;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(hx, hy - 7);
  ctx.lineTo(hx + 7, hy);
  ctx.lineTo(hx, hy + 7);
  ctx.lineTo(hx - 7, hy);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#2dff7a';
  ctx.fillRect(hx - 2, hy - 2, 4, 4);

  // 4) Compact aiming prompt & 4.0s countdown bar — place cleanly ABOVE the fighter when near
  //    the bottom so it never overlaps the Plasma Border or the mini floating gauge overlay
  const promptY = player.y > LOGICAL_H - 82
    ? Math.max(46, Math.round(player.y - 38))
    : Math.min(LOGICAL_H - 36, Math.round(player.y + 34));
  const aimLeft = Math.max(0, ps.aimTimer !== undefined ? ps.aimTimer : 4.0);
  const aimMax = Math.max(0.1, ps.aimMax || 4.0);
  const urgent = ps.phase === 'AIMING' && aimLeft < 1.25;
  const msg = ps.phase === 'FIRING'
    ? (ps.randomAutoFire ? `AUTO-FIRE (${ps.shotsLeft})` : `FIRING PLASMA (${ps.shotsLeft})`)
    : `AIM & FIRE (${aimLeft.toFixed(1)}s)`;
  ctx.globalAlpha = 0.94;
  ctx.font = '400 8.5px "Silkscreen", ui-monospace, monospace';
  ctx.textAlign = 'center';
  const boxW = 122;
  const bx = Math.round(player.x - boxW * 0.5);
  ctx.fillStyle = 'rgba(12, 6, 28, 0.9)';
  ctx.fillRect(bx, promptY - 9, boxW, ps.phase === 'AIMING' ? 16 : 13);
  ctx.fillStyle = urgent ? COLORS.yellow : COLORS.centophageAcid;
  ctx.fillText(msg, Math.round(player.x), promptY);
  if (ps.phase === 'AIMING') {
    const ratio = clamp(aimLeft / aimMax, 0, 1);
    const barW = boxW - 8;
    ctx.fillStyle = '#251766';
    ctx.fillRect(bx + 4, promptY + 3, barW, 3);
    ctx.fillStyle = urgent ? COLORS.yellow : '#2dff7a';
    ctx.fillRect(bx + 4, promptY + 3, Math.round(barW * ratio), 3);
  }
  ctx.restore();
}

export function drawPlasmaArenaBorder(ctx, ps, time = 0, isPixel = true, isSandbox = false) {
  if (!ps || !ps.borderActive) return;
  const expiring = ps.borderTimerStarted && ps.borderTimer < 1.6;
  const blink = expiring ? (0.45 + 0.55 * Math.abs(Math.sin(time * 22))) : 1;
  const pulse = (0.82 + Math.sin(time * 9) * 0.18) * blink;

  ctx.save();
  // 1) Soft dark-purple + green edge aura vignette hugging all 4 arena walls
  const edgeW = 16;
  const gTop = ctx.createLinearGradient(0, 0, 0, edgeW);
  gTop.addColorStop(0, `rgba(78, 48, 184, ${(0.52 * pulse).toFixed(3)})`);
  gTop.addColorStop(0.45, `rgba(45, 255, 122, ${(0.22 * pulse).toFixed(3)})`);
  gTop.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gTop;
  ctx.fillRect(0, 0, LOGICAL_W, edgeW);

  const gBot = ctx.createLinearGradient(0, LOGICAL_H, 0, LOGICAL_H - edgeW);
  gBot.addColorStop(0, `rgba(78, 48, 184, ${(0.52 * pulse).toFixed(3)})`);
  gBot.addColorStop(0.45, `rgba(45, 255, 122, ${(0.22 * pulse).toFixed(3)})`);
  gBot.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gBot;
  ctx.fillRect(0, LOGICAL_H - edgeW, LOGICAL_W, edgeW);

  const gLeft = ctx.createLinearGradient(0, 0, edgeW, 0);
  gLeft.addColorStop(0, `rgba(78, 48, 184, ${(0.52 * pulse).toFixed(3)})`);
  gLeft.addColorStop(0.45, `rgba(45, 255, 122, ${(0.22 * pulse).toFixed(3)})`);
  gLeft.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gLeft;
  ctx.fillRect(0, 0, edgeW, LOGICAL_H);

  const gRight = ctx.createLinearGradient(LOGICAL_W, 0, LOGICAL_W - edgeW, 0);
  gRight.addColorStop(0, `rgba(78, 48, 184, ${(0.52 * pulse).toFixed(3)})`);
  gRight.addColorStop(0.45, `rgba(45, 255, 122, ${(0.22 * pulse).toFixed(3)})`);
  gRight.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gRight;
  ctx.fillRect(LOGICAL_W - edgeW, 0, edgeW, LOGICAL_H);

  // 2) Crisp layered 4-sided glowing containment rails (Dark Purple outer -> Toxic Green inner!)
  ctx.globalAlpha = pulse;
  if (isPixel) {
    // Dark purple outer containment border (3px)
    ctx.fillStyle = '#251766';
    ctx.fillRect(0, 0, LOGICAL_W, 5);
    ctx.fillRect(0, LOGICAL_H - 5, LOGICAL_W, 5);
    ctx.fillRect(0, 0, 5, LOGICAL_H);
    ctx.fillRect(LOGICAL_W - 5, 0, 5, LOGICAL_H);

    // Mid violet pulse dashes alternating with acid green
    ctx.fillStyle = '#4e30b8';
    ctx.fillRect(1, 1, LOGICAL_W - 2, 3);
    ctx.fillRect(1, LOGICAL_H - 4, LOGICAL_W - 2, 3);
    ctx.fillRect(1, 1, 3, LOGICAL_H - 2);
    ctx.fillRect(LOGICAL_W - 4, 1, 3, LOGICAL_H - 2);

    // Bright green inner neon border rail (2px)
    ctx.fillStyle = '#2dff7a';
    ctx.fillRect(3, 3, LOGICAL_W - 6, 2);
    ctx.fillRect(3, LOGICAL_H - 5, LOGICAL_W - 6, 2);
    ctx.fillRect(3, 3, 2, LOGICAL_H - 6);
    ctx.fillRect(LOGICAL_W - 5, 3, 2, LOGICAL_H - 6);
  } else {
    ctx.strokeStyle = '#4e30b8';
    ctx.shadowColor = '#4e30b8';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, LOGICAL_W - 6, LOGICAL_H - 6);

    ctx.strokeStyle = '#2dff7a';
    ctx.shadowColor = COLORS.centophageAcid;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(4, 4, LOGICAL_W - 8, LOGICAL_H - 8);
  }

  // 3) Racing hints of yellow energy sparks gliding around the perimeter + corner anchor gems!
  const perim = (LOGICAL_W + LOGICAL_H) * 2;
  const sparkCount = 10;
  for (let i = 0; i < sparkCount; i++) {
    let dist = ((i / sparkCount) * perim + time * 210) % perim;
    let sx = 0;
    let sy = 0;
    let horiz = true;
    if (dist < LOGICAL_W) {
      sx = dist; sy = 3; horiz = true;
    } else if (dist < LOGICAL_W + LOGICAL_H) {
      sx = LOGICAL_W - 3; sy = dist - LOGICAL_W; horiz = false;
    } else if (dist < LOGICAL_W * 2 + LOGICAL_H) {
      sx = LOGICAL_W - (dist - LOGICAL_W - LOGICAL_H); sy = LOGICAL_H - 3; horiz = true;
    } else {
      sx = 3; sy = LOGICAL_H - (dist - LOGICAL_W * 2 - LOGICAL_H); horiz = false;
    }
    ctx.fillStyle = i % 2 === 0 ? COLORS.yellow : COLORS.centophageAcid;
    if (horiz) {
      ctx.fillRect(Math.round(sx - 7), Math.round(sy - 1), 14, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(sx - 3), Math.round(sy), 6, 1);
    } else {
      ctx.fillRect(Math.round(sx - 1), Math.round(sy - 7), 3, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(sx), Math.round(sy - 3), 1, 6);
    }
  }

  // Glowing corner reflector blocks (dark purple + green + yellow center)
  const corners = [
    [2, 2],
    [LOGICAL_W - 12, 2],
    [2, LOGICAL_H - 12],
    [LOGICAL_W - 12, LOGICAL_H - 12]
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#4e30b8';
    ctx.fillRect(cx, cy, 10, 10);
    ctx.fillStyle = '#2dff7a';
    ctx.fillRect(cx + 2, cy + 2, 6, 6);
    ctx.fillStyle = COLORS.yellow;
    ctx.fillRect(cx + 4, cy + 4, 2, 2);
  }

  // 4) Compact top-center Plasma Border countdown pill
  const pillY = isSandbox ? 36 : 10;
  const pillW = 164;
  const pillX = Math.round(LOGICAL_W * 0.5 - pillW * 0.5);
  const label = ps.borderTimerStarted
    ? `PLASMA BORDER // ${ps.borderTimer.toFixed(1)}s`
    : `PLASMA BORDER // ARMED`;
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = 'rgba(14, 8, 34, 0.88)';
  ctx.fillRect(pillX, pillY, pillW, 15);
  ctx.fillStyle = '#4e30b8';
  ctx.fillRect(pillX, pillY, pillW, 1);
  ctx.fillRect(pillX, pillY + 14, pillW, 1);
  ctx.fillStyle = expiring ? COLORS.yellow : '#2dff7a';
  ctx.fillRect(pillX, pillY, 3, 15);
  ctx.fillRect(pillX + pillW - 3, pillY, 3, 15);
  ctx.font = '400 8.2px "Silkscreen", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = expiring ? COLORS.yellow : COLORS.centophageAcid;
  ctx.fillText(label, LOGICAL_W * 0.5, pillY + 10);
  ctx.restore();
}

/* =========================================================================
   14) 32-BIT ELECTRO THUNDER-NOVA (CHARGED ELECTRO BALL) & IMPLOSION OVERLOAD
       100% integer-pixel Saturn / Cave / CPS-2 styling — strictly Yellow,
       Cyan & White for depth (ZERO purple / dark purple on palette!)
   ========================================================================= */
const ELECTRO_NOVA_RAMP = ['#061526', '#0d4d7a', '#169ce0', '#2be8ff', '#ffe640', '#fff9b8', '#ffffff'];
const BAYER2_FX = [[0, 2], [3, 1]];

function bayer2Pass(x, y, frac) {
  return frac > (BAYER2_FX[y & 1][x & 1] + 0.5) / 4;
}

function drawPixelBolt3Tone(ctx, x0, y0, x1, y1, colRim, colMid, colCore, amp, segs, seed) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  const pts = [[x0, y0]];
  for (let i = 1; i < segs; i++) {
    const u = i / segs;
    const jig = Math.sin(seed * 19.3 + i * 7.7) * amp;
    pts.push([x0 + dx * u + nx * jig, y0 + dy * u + ny * jig]);
  }
  pts.push([x1, y1]);
  for (let i = 1; i < pts.length; i++) drawPixelThickLine(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], 3, colRim);
  for (let i = 1; i < pts.length; i++) drawPixelThickLine(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], 2, colMid);
  for (let i = 1; i < pts.length; i++) drawPixelThickLine(ctx, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], 1, colCore);
}

function drawPixelStarGlint(ctx, cx, cy, arm, colOuter, colCore, step = 2) {
  const x = Math.round(cx);
  const y = Math.round(cy);
  const a = Math.max(1, Math.round(arm));
  ctx.fillStyle = colOuter;
  ctx.fillRect(x - a * step, y, (a * 2 + 1) * step, step);
  ctx.fillRect(x, y - a * step, step, (a * 2 + 1) * step);
  if (a >= 2) {
    ctx.fillRect(x - step, y - step, step * 3, step * 3);
    const a2 = Math.max(1, a - 1);
    ctx.fillStyle = colCore;
    ctx.fillRect(x - a2 * step, y, (a2 * 2 + 1) * step, step);
    ctx.fillRect(x, y - a2 * step, step, (a2 * 2 + 1) * step);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, step, step);
}

function drawDitherPixelRing(ctx, cx, cy, r, thick, colRim, colMid, colCore, fade, step = 2) {
  if (fade <= 0.02 || r <= 1) return;
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const rMax = Math.ceil(r + thick);
  const rMin = Math.max(0, r - thick);
  for (let dy = -rMax; dy <= rMax; dy += step) {
    for (let dx = -rMax; dx <= rMax; dx += step) {
      const d = Math.hypot(dx, dy);
      if (d > rMax || d < rMin) continue;
      const dist = Math.abs(d - r);
      const gx = (ix + dx) >> 1;
      const gy = (iy + dy) >> 1;
      if (dist <= thick * 0.28) {
        if (fade >= 0.94 || bayer2Pass(gx, gy, fade)) {
          ctx.fillStyle = colCore;
          ctx.fillRect(ix + dx, iy + dy, step, step);
        }
      } else if (dist <= thick * 0.65) {
        if (bayer2Pass(gx, gy, fade * 0.92)) {
          ctx.fillStyle = colMid;
          ctx.fillRect(ix + dx, iy + dy, step, step);
        }
      } else if (bayer2Pass(gx, gy, fade * 0.55)) {
        ctx.fillStyle = colRim;
        ctx.fillRect(ix + dx, iy + dy, step, step);
      }
    }
  }
}

function drawHollowSaturnPuff(ctx, cx, cy, r, age, step = 2) {
  if (age <= 0 || age >= 1 || r < 2) return;
  const ix = Math.round(cx);
  const iy = Math.round(cy);
  const ir = Math.ceil(r);
  const holeR = age > 0.36 ? r * ((age - 0.36) / 0.64) * 0.92 : 0;
  for (let dy = -ir; dy <= ir; dy += step) {
    for (let dx = -ir; dx <= ir; dx += step) {
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      if (holeR > 0 && Math.hypot(dx - step, dy - step) < holeR) continue;
      const gx = (ix + dx) >> 1;
      const gy = (iy + dy) >> 1;
      if (age > 0.72 && !bayer2Pass(gx, gy, (1 - age) / 0.28)) continue;
      if (d > r - step * 0.95) {
        ctx.fillStyle = ELECTRO_NOVA_RAMP[0];
        ctx.fillRect(ix + dx, iy + dy, step, step);
        continue;
      }
      const nx = dx / r;
      const ny = dy / r;
      const lit = Math.max(0, 0.55 - nx * 0.35 - ny * 0.35);
      const heat = clamp((1 - age * 0.9) * 0.85 + lit * 0.35, 0.05, 0.99);
      const sc = heat * (ELECTRO_NOVA_RAMP.length - 2) + 1;
      const idx = Math.floor(sc);
      const pick = (idx < ELECTRO_NOVA_RAMP.length - 1 && bayer2Pass(gx, gy, sc - idx)) ? idx + 1 : idx;
      ctx.fillStyle = ELECTRO_NOVA_RAMP[Math.min(ELECTRO_NOVA_RAMP.length - 1, pick)];
      ctx.fillRect(ix + dx, iy + dy, step, step);
    }
  }
}

export function drawPixelElectroNoseReady(ctx, px, py, dual, time = 0) {
  const f = Math.floor(time * 14);
  const offsets = dual ? [-14, 14] : [0];
  ctx.save();
  for (const ox of offsets) {
    const nx = Math.round(px + ox);
    const ny = Math.round(py - 19);
    // Yellow + Cyan + White pulsing star glint & converging spark motes (zero purple!)
    drawPixelStarGlint(ctx, nx, ny, f % 2 === 0 ? 4 : 3, f % 2 === 0 ? ELECTRO_NOVA_RAMP[4] : ELECTRO_NOVA_RAMP[3], '#ffffff', 2);
    for (let k = 0; k < 4; k++) {
      const ang = f * 0.45 + k * Math.PI * 0.5;
      const dist = 12 - ((f * 2 + k * 3) % 10);
      ctx.fillStyle = k % 2 === 0 ? '#ffffff' : (k === 1 ? ELECTRO_NOVA_RAMP[4] : ELECTRO_NOVA_RAMP[3]);
      ctx.fillRect(Math.round(nx + Math.cos(ang) * dist), Math.round(ny + Math.sin(ang) * dist), 2, 2);
    }
  }
  ctx.restore();
}

export function drawPixelElectroCannonBall(ctx, ec, time = 0) {
  const cx = Math.round(ec.x);
  const cy = Math.round(ec.y);
  const r = Math.round(ec.radius || 13);
  const f = Math.floor(time * 14);
  const step = 2;

  ctx.save();
  // 1) Bayer-dithered Yellow-to-Cyan ghost afterimage orbs along trail!
  if (ec.trail && ec.trail.length > 0) {
    const tLen = ec.trail.length;
    const sampleStep = Math.max(1, Math.floor(tLen / 3));
    for (let k = 0; k < tLen; k += sampleStep) {
      const pt = ec.trail[k];
      const frac = (k + 1) / Math.max(1, tLen);
      const gr = Math.max(4, Math.round(r * (0.42 + frac * 0.45)));
      const col = frac > 0.68 ? ELECTRO_NOVA_RAMP[4] : (frac > 0.36 ? ELECTRO_NOVA_RAMP[3] : ELECTRO_NOVA_RAMP[1]);
      const px0 = Math.round(pt.x);
      const py0 = Math.round(pt.y);
      ctx.fillStyle = col;
      for (let dy = -gr; dy <= gr; dy += step) {
        for (let dx = -gr; dx <= gr; dx += step) {
          if (dx * dx + dy * dy <= gr * gr && bayer2Pass((px0 + dx) >> 1, (py0 + dy) >> 1, 0.25 + frac * 0.55)) {
            ctx.fillRect(px0 + dx, py0 + dy, step, step);
          }
        }
      }
    }
  }

  // 2) 4 rotating jagged 32-bit pixel electric crescents (alternating Yellow & Cyan with white cores!)
  for (let k = 0; k < 4; k++) {
    const baseA = f * 0.38 + k * Math.PI * 0.5;
    const bladeCol = k % 2 === 0 ? ELECTRO_NOVA_RAMP[4] : ELECTRO_NOVA_RAMP[3];
    for (let s = 0; s < 5; s++) {
      const a = baseA + s * 0.17;
      const rr = r + 3 + (s === 0 || s === 4 ? 0 : (s === 2 ? 4 : 2));
      const px = Math.round(cx + Math.cos(a) * rr);
      const py = Math.round(cy + Math.sin(a) * rr);
      ctx.fillStyle = ELECTRO_NOVA_RAMP[1];
      ctx.fillRect(px - 2, py - 2, 6, 6);
      ctx.fillStyle = (s >= 1 && s <= 3) ? '#ffffff' : bladeCol;
      ctx.fillRect(px - 1, py - 1, 3, 3);
    }
  }

  // 3) Volumetric 7-shade Bayer-dithered Yellow/Cyan/White super-orb core!
  for (let dy = -r; dy <= r; dy += step) {
    for (let dx = -r; dx <= r; dx += step) {
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      const gx = (cx + dx) >> 1;
      const gy = (cy + dy) >> 1;
      if (d > r - 2.1) {
        ctx.fillStyle = ELECTRO_NOVA_RAMP[0];
        ctx.fillRect(cx + dx, cy + dy, step, step);
        continue;
      }
      const swirl = Math.sin((dx / r) * 3.5 + f * 0.7) * Math.cos((dy / r) * 3.5 - f * 0.5) * 0.12;
      const val = clamp((1 - d / r) * 0.7 + Math.max(0, -dx / r * 0.32 - dy / r * 0.32 + 0.36) + swirl, 0.08, 0.99);
      const sc = val * (ELECTRO_NOVA_RAMP.length - 2) + 1;
      const idx = Math.floor(sc);
      const pick = (idx < ELECTRO_NOVA_RAMP.length - 1 && bayer2Pass(gx, gy, sc - idx)) ? idx + 1 : idx;
      ctx.fillStyle = ELECTRO_NOVA_RAMP[Math.min(ELECTRO_NOVA_RAMP.length - 1, pick)];
      ctx.fillRect(cx + dx, cy + dy, step, step);
    }
  }

  // 4) Pulsing 4-point center glint (Yellow/Cyan/White)!
  if (f % 2 === 0) {
    drawPixelStarGlint(ctx, cx, cy, 4, ELECTRO_NOVA_RAMP[4], '#ffffff', 2);
  }
  ctx.restore();
}

export function drawPixelElectroAoeBlast(ctx, bl, time = 0) {
  const maxLife = Math.max(0.01, bl.maxLife || 0.56);
  const u = clamp(1 - bl.life / maxLife, 0, 1);
  const cx = Math.round(bl.x);
  const cy = Math.round(bl.y);
  const maxR = Math.round(bl.maxRadius || 56);
  const step = 2;

  ctx.save();
  // PHASE 1 (0.00..0.20): Electric Cyan-Yellow pinch collapse into white singularity!
  if (u < 0.20) {
    const p = u / 0.20;
    const inR = Math.round(maxR * 0.76 * (1 - p) + 8);
    drawDitherPixelRing(ctx, cx, cy, inR, 5, ELECTRO_NOVA_RAMP[0], ELECTRO_NOVA_RAMP[3], ELECTRO_NOVA_RAMP[4], 0.96, step);
    const coreR = Math.round(8 + p * 8);
    drawHollowSaturnPuff(ctx, cx, cy, coreR, 0.05, step);
    drawPixelStarGlint(ctx, cx, cy, Math.round(3 + p * 7), ELECTRO_NOVA_RAMP[4], '#ffffff', step);
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + p * 2.2;
      const d = inR + 4;
      drawPixelThickLine(
        ctx,
        cx + Math.cos(ang) * d,
        cy + Math.sin(ang) * d,
        cx + Math.cos(ang) * Math.max(4, d - 12),
        cy + Math.sin(ang) * Math.max(4, d - 12),
        2,
        k % 2 === 0 ? '#ffffff' : ELECTRO_NOVA_RAMP[3]
      );
    }
    ctx.restore();
    return;
  }

  // PHASE 2 (0.20..1.00): Violent 8-ray Yellow/Cyan/White sunburst + double shockwave + hollow-dissolving core!
  const eu = (u - 0.20) / 0.80;
  const fade = clamp(1 - eu, 0, 1);
  const blastR = Math.round(14 + Math.pow(eu, 0.55) * (maxR - 10));

  // Double-stepped Bayer-dithered Cyan/Yellow/White shockwave rings
  drawDitherPixelRing(ctx, cx, cy, blastR, 7.5 * fade + 2.2, ELECTRO_NOVA_RAMP[1], ELECTRO_NOVA_RAMP[3], ELECTRO_NOVA_RAMP[4], fade, step);
  drawDitherPixelRing(ctx, cx, cy, Math.max(4, blastR - 8), 3.6, ELECTRO_NOVA_RAMP[2], ELECTRO_NOVA_RAMP[5], '#ffffff', fade, step);

  // Violent 8-ray rotating 32-bit starburst spikes (alternating Yellow & Cyan with white spines!)
  if (eu < 0.78) {
    const spikeFade = 1 - eu / 0.78;
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2 + eu * 0.45;
      const inner = Math.max(4, blastR * 0.34);
      const outer = blastR + (k % 2 === 0 ? 10 : 2);
      const x0 = cx + Math.cos(ang) * inner;
      const y0 = cy + Math.sin(ang) * inner;
      const x1 = cx + Math.cos(ang) * outer;
      const y1 = cy + Math.sin(ang) * outer;
      drawPixelThickLine(ctx, x0, y0, x1, y1, k % 2 === 0 ? 5 : 3, ELECTRO_NOVA_RAMP[1]);
      drawPixelThickLine(ctx, x0, y0, x1, y1, k % 2 === 0 ? 3 : 2, k % 2 === 0 ? ELECTRO_NOVA_RAMP[4] : ELECTRO_NOVA_RAMP[3]);
      if (spikeFade > 0.32) {
        drawPixelThickLine(ctx, x0, y0, x1, y1, 1, '#ffffff');
      }
    }
  }

  // Hollow-dissolving central plasma fireball core
  drawHollowSaturnPuff(ctx, cx, cy, 26 * (0.62 + eu * 0.48), eu * 1.12, step);

  // 8 flying outward star shard glints (alternating Yellow & Cyan with white cores!)
  if (eu < 0.86) {
    const sd = 12 + eu * (maxR + 8);
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2 + 0.39;
      drawPixelStarGlint(
        ctx,
        cx + Math.cos(ang) * sd,
        cy + Math.sin(ang) * sd,
        eu < 0.42 ? 2 : 1,
        k % 2 === 0 ? ELECTRO_NOVA_RAMP[4] : ELECTRO_NOVA_RAMP[3],
        '#ffffff',
        step
      );
    }
  }
  ctx.restore();
}

/* =========================================================================
   LIGHT PRISM AURA SHIELD (8 HP INDEPENDENT PER FIGHTER)
   ========================================================================= */
const PRISM_AURA_SPECTRUM = [
  '#00f6ff',
  '#7efaff',
  '#e8a6ff',
  '#ff52c8',
  '#ffe640',
  '#2dff7a'
];

export function drawPrismAuraShield() {
  // Light Prism Aura Shield now renders directly inside drawAurexFighter
  // (saturn_pixel_sprites.js & sprites.js) as a crisp 1px rolling rainbow
  // pixel outline + restrained iridescent hull sheen + subtle glitch ticks!
}

/* =========================================================================
   NON-CIRCULAR FRACTURED GLITCH EXPLOSION & PRISM DISSOLVE FX
   (Zero circles — fractured chromatic scanlines, stepped cross core, data blocks & brackets!)
   ========================================================================= */
export function createGlitchBlast(x, y, radius = 56, variant = 'ZERO_DAY_CANNON', extra = null) {
  const isPrism = variant === 'PRISM_DISSOLVE';
  const maxLife = isPrism ? 0.68 : (variant === 'INFECTED_DEATH' ? 0.50 : 0.56);
  const seed = Math.floor(Math.random() * 10000);
  const blockCount = isPrism ? 16 : 22;
  const blocks = [];
  for (let i = 0; i < blockCount; i++) {
    // Orthogonal + diagonal stepped burst vectors inside the rectangular/diamond AOE envelope
    const dirIdx = i % 8;
    const baseAng = (dirIdx / 8) * Math.PI * 2 + ((i * 0.37) % 0.4 - 0.2);
    blocks.push({
      ang: baseAng,
      distFrac: 0.28 + ((i * 0.6180339) % 0.78),
      w: i % 3 === 0 ? 12 : (i % 2 === 0 ? 7 : 4),
      h: i % 4 === 0 ? 4 : 2,
      colIdx: i % 6,
      phase: (i * 1.7) % 6.28
    });
  }
  const stripCount = isPrism ? 9 : 12;
  const strips = [];
  for (let i = 0; i < stripCount; i++) {
    const fracY = ((i + 0.5) / stripCount) * 2 - 1; // -1..1
    strips.push({
      fracY,
      wFrac: 0.45 + (((i * 7 + seed) % 11) / 11) * 0.65,
      h: i % 3 === 0 ? 3 : 2,
      dir: i % 2 === 0 ? 1 : -1,
      colIdx: i % 6
    });
  }

  // Upgraded 4-stage 32-bit Chromatic Silhouette-Rip Dissolve data for PRISM_DISSOLVE
  let prismStrips = null;
  let prismShards = null;
  if (isPrism) {
    prismStrips = [];
    for (let i = 0; i < 15; i++) {
      const sy = 30 + i * 2 + (i % 2 === 0 ? 0 : 1);
      const h = (i % 3 === 0) ? 3 : 2;
      const dir = (i % 2 === 0 ? 1 : -1);
      const speed = 11 + (((i * 17 + seed) % 13) / 13) * 19;
      const delay = (((i * 7 + seed) % 9) / 9) * 0.14;
      prismStrips.push({ sy, h, dir, speed, delay, dropSeed: i * 13 + seed });
    }
    prismShards = [];
    for (let i = 0; i < 28; i++) {
      const ang = (i / 28) * Math.PI * 2 + (((i * 23 + seed) % 10) / 10 - 0.5) * 0.25;
      const dist = 12 + (((i * 19 + seed) % 17) / 17) * 20;
      prismShards.push({
        ox: (((i * 11 + seed) % 19) / 19 - 0.5) * 16,
        oy: (((i * 29 + seed) % 19) / 19 - 0.5) * 24,
        vx: Math.cos(ang) * dist,
        vy: Math.sin(ang) * dist - 9,
        w: i % 5 === 0 ? 3 : (i % 2 === 0 ? 2 : 1),
        h: i % 4 === 0 ? 2 : 1,
        hueOff: (i / 28) * 0.32,
        white: i % 6 === 0,
        hopSeed: i * 7 + seed
      });
    }
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    radius,
    variant,
    age: 0,
    maxLife,
    seed,
    blocks,
    strips,
    prismStrips,
    prismShards,
    phaseSnap: extra && extra.phaseSnap !== undefined ? extra.phaseSnap : undefined,
    bankAxis: extra ? (extra.bankAxis || 0) : 0,
    thrustAxis: extra ? (extra.thrustAxis || 0) : 0,
    animClip: extra ? (extra.animClip || 'idle') : 'idle',
    bankFrame: extra ? (extra.bankFrame || 0) : 0
  };
}

export function drawGlitchBlast(ctx, blast, time = 0) {
  const u = clamp(blast.age / Math.max(0.01, blast.maxLife), 0, 1);
  if (u >= 1) return;

  const isPrism = blast.variant === 'PRISM_DISSOLVE';
  const isForceQuit = blast.variant === 'FORCE_QUIT';
  const cx = Math.round(blast.x);
  const cy = Math.round(blast.y);
  const R = blast.radius;
  const fade = clamp(1 - Math.pow(u, 1.35), 0, 1);
  const expand = 1 - Math.pow(1 - Math.min(1, u * 1.45), 3);
  const curR = Math.max(8, R * expand);
  const tick = Math.floor(time * 28 + blast.seed);

  const pal = isPrism
    ? PRISM_AURA_SPECTRUM
    : (isForceQuit
      ? [COLORS.ghostCyan, COLORS.ghostViolet, '#f5f8ff', COLORS.ghostBlue, COLORS.ghostIndigo, '#06080f']
      : [COLORS.payloadMagenta, COLORS.payloadTeal, '#ffffff', '#ff2a85', '#129e88', '#ffc4e4']);

  ctx.save();

  // 1) Fractured Pixel Cross / Stepped Diamond Core Flash (early burst frames, zero circle!)
  if (u < 0.55) {
    const cu = u / 0.55;
    const arm = Math.round(curR * (0.85 - cu * 0.25));
    const thick = Math.max(2, Math.round((1 - cu) * 8));
    const jx = ((tick % 5) - 2) * 2;
    ctx.globalAlpha = (1 - cu) * 0.92;
    // Chromatic RGB/Magenta-Teal split cross bars
    ctx.fillStyle = pal[0];
    ctx.fillRect(cx - arm + jx - 4, cy - Math.floor(thick * 0.5), arm * 2, thick);
    ctx.fillStyle = pal[1];
    ctx.fillRect(cx - arm + jx + 4, cy - Math.floor(thick * 0.5) + 1, arm * 2, Math.max(2, thick - 1));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - Math.round(arm * 0.7), cy - 1, Math.round(arm * 1.4), 2);
    ctx.fillRect(cx - Math.floor(thick * 0.5), cy - Math.round(arm * 0.72), thick, Math.round(arm * 1.44));
  }

  // 2) Horizontal Chromatic Scanline Tear Strips ripping across the AoE envelope
  for (let i = 0; i < blast.strips.length; i++) {
    const st = blast.strips[i];
    const hash = Math.sin(i * 19.3 + tick * 4.7 + blast.seed) * 43758.5453;
    const rnd = hash - Math.floor(hash);
    if (u > 0.65 && rnd > fade * 1.4) continue;

    const sy = Math.round(cy + st.fracY * curR * 0.88);
    // Envelope narrows slightly toward top/bottom like a fractured pixel diamond, NOT a circle
    const rowEnv = 1 - Math.abs(st.fracY) * 0.42;
    const sw = Math.max(8, Math.round(curR * 2 * st.wFrac * rowEnv));
    const tearOff = Math.round(st.dir * (4 + u * 22 + (rnd - 0.5) * 14));
    const sx = Math.round(cx - sw * 0.5 + tearOff);

    // Chromatic ghost echoes (-4px / +4px)
    ctx.globalAlpha = fade * 0.52;
    ctx.fillStyle = pal[0];
    ctx.fillRect(sx - 4, sy, sw, st.h);
    ctx.fillStyle = pal[1];
    ctx.fillRect(sx + 4, sy, sw, st.h);

    // Crisp central glitch tear strip
    ctx.globalAlpha = fade * (rnd > 0.65 ? 0.95 : 0.72);
    ctx.fillStyle = rnd > 0.82 ? '#ffffff' : pal[(st.colIdx + tick) % pal.length];
    ctx.fillRect(sx, sy, sw, st.h);
  }

  // 3) Corner Glitch Bracket Frame ([ ]) telegraphing exact AoE reach cleanly without any circle!
  if (!isPrism && u < 0.82) {
    const br = Math.round(curR * 0.92);
    const armLen = Math.max(8, Math.round(br * 0.34));
    const bJit = ((tick % 3) - 1) * 2;
    ctx.globalAlpha = clamp(1 - u / 0.82, 0, 1) * 0.92;
    const brA = isForceQuit ? COLORS.ghostCyan : COLORS.payloadTeal;
    const brB = isForceQuit ? COLORS.ghostViolet : COLORS.payloadMagenta;
    ctx.fillStyle = (tick % 2 === 0) ? brA : brB;
    // Top-left & bottom-right corners
    ctx.fillRect(cx - br + bJit, cy - br, armLen, 2);
    ctx.fillRect(cx - br + bJit, cy - br, 2, armLen);
    ctx.fillRect(cx + br - armLen - bJit, cy + br - 2, armLen, 2);
    ctx.fillRect(cx + br - 2 - bJit, cy + br - armLen, 2, armLen);
    // Top-right & bottom-left corners (opposite color)
    ctx.fillStyle = (tick % 2 === 0) ? brB : brA;
    ctx.fillRect(cx + br - armLen + bJit, cy - br, armLen, 2);
    ctx.fillRect(cx + br - 2 + bJit, cy - br, 2, armLen);
    ctx.fillRect(cx - br - bJit, cy + br - 2, armLen, 2);
    ctx.fillRect(cx - br - bJit, cy + br - armLen, 2, armLen);
  }

  // 4) Scattered Corrupted Pixel Data Blocks flying outward & flickering out
  for (let i = 0; i < blast.blocks.length; i++) {
    const b = blast.blocks[i];
    if ((tick + i) % 5 === 0 && u > 0.35) continue; // Digital dropout flicker!
    const dist = curR * b.distFrac * (0.42 + u * 0.88);
    // Snap outward positions onto crisp 2px pixel steps
    const bx = Math.round((cx + Math.cos(b.ang) * dist) / 2) * 2;
    const by = Math.round((cy + Math.sin(b.ang) * dist) / 2) * 2;
    ctx.globalAlpha = fade * (0.65 + (i % 3) * 0.12);
    ctx.fillStyle = pal[(b.colIdx + Math.floor(u * 6)) % pal.length];
    ctx.fillRect(bx - Math.floor(b.w * 0.5), by - Math.floor(b.h * 0.5), b.w, b.h);
    if (i % 4 === 0 && u < 0.6) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 1, by - 1, 2, 2);
    }
  }

  ctx.restore();
}

/* =========================================================================
   8) PULSE BEACON — DESIGN 3 (MONOLITH DIAMOND EMITTER, FLIPPED SOLO POLYMORPH)
      Signal Teal main faceted diamond armor + Brushed Steel accents + Glitch
      Magenta vertical inner core, 1.0s octagonal Teal/Magenta shockwaves &
      matching 3-HP Signal Teal + Glitch Magenta Aurex ship shield!
   ========================================================================= */
export function drawPulseBeaconFx(ctx, game, isPixel = true) {
  const bs = game.pulseBeaconState;
  if (!bs) return;
  const time = game.clock || 0;
  const p = game.player;
  const tealMain = COLORS.payloadTeal;    // #26f0c8
  const magAccent = COLORS.payloadMagenta; // #ff3b9a

  // 1) Expanding 1.0s Octagonal Teal/Magenta Pulse Shockwave Waves (damage enemies & grant +1 HP shield!)
  if (Array.isArray(bs.pulses) && bs.pulses.length > 0) {
    for (const pr of bs.pulses) {
      const alpha = clamp(pr.life / Math.max(0.01, pr.maxLife), 0, 1);
      const ox = Math.round(pr.x);
      const oy = Math.round(pr.y);
      const r = pr.radius;
      ctx.save();
      if (isPixel) {
        const sides = 8;
        const segDots = 6;
        const sz = alpha > 0.45 ? 3 : 2;
        const half = Math.floor(sz * 0.5);
        for (let s = 0; s < sides; s++) {
          const a0 = (s / sides) * Math.PI * 2 + Math.PI / 8;
          const a1 = ((s + 1) / sides) * Math.PI * 2 + Math.PI / 8;
          const segCol = s % 2 === 0 ? tealMain : magAccent;
          for (let d = 0; d < segDots; d++) {
            const f = d / segDots;
            const wx = Math.round(ox + (Math.cos(a0) * (1 - f) + Math.cos(a1) * f) * r);
            const wy = Math.round(oy + (Math.sin(a0) * (1 - f) + Math.sin(a1) * f) * r);
            ctx.globalAlpha = alpha * 0.94;
            ctx.fillStyle = segCol;
            ctx.fillRect(wx - half, wy - half, sz, sz);
            // Crisp inner white echo pip
            if (d % 2 === 0 && r > 16) {
              const ir = Math.max(6, r - 5);
              const ix = Math.round(ox + (Math.cos(a0) * (1 - f) + Math.cos(a1) * f) * ir);
              const iy = Math.round(oy + (Math.sin(a0) * (1 - f) + Math.sin(a1) * f) * ir);
              ctx.globalAlpha = alpha * 0.74;
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(ix, iy, 1, 1);
            }
          }
        }
      } else {
        const sides = 8;
        ctx.globalAlpha = alpha * 0.88;
        ctx.strokeStyle = tealMain;
        ctx.shadowColor = tealMain;
        ctx.shadowBlur = 14;
        ctx.lineWidth = 3.2 * alpha + 1.1;
        ctx.beginPath();
        for (let s = 0; s <= sides; s++) {
          const a = (s / sides) * Math.PI * 2 + Math.PI / 8;
          const wx = ox + Math.cos(a) * r;
          const wy = oy + Math.sin(a) * r;
          if (s === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = `rgba(38, 240, 200, ${(alpha * 0.11).toFixed(3)})`;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Helper: Draw Beacon 3 — Monolith Diamond Emitter (Signal Teal main + Glitch Magenta core!)
  const drawBeaconOrb = (ox, oy, placed, timerRatio = 1, pulseCooldownVal = BEACON_PULSE_INTERVAL) => {
    const rx = Math.round(ox);
    const ry = Math.round(oy);
    const beatProg = placed
      ? clamp(1 - (pulseCooldownVal ?? BEACON_PULSE_INTERVAL) / BEACON_PULSE_INTERVAL, 0, 1)
      : 0.5;
    const justPulsed = placed && Array.isArray(bs.pulses) && bs.pulses.some(
      pr => Math.hypot(pr.x - ox, pr.y - oy) < 4 && (pr.maxLife - pr.life) < 0.22
    );
    const beatPeak = placed && (justPulsed || beatProg > 0.88);
    const pulseW = beatPeak ? 1 : 0;

    const g0 = '#0B0E16';
    const g3 = '#98A4BC';
    const t0 = '#072420';
    const t1 = '#0D574C';
    const t2 = '#129E88';
    const t3 = '#26F0C8';
    const t4 = '#C8FFF3';
    const m1 = '#7A114B';
    const m2 = '#D41C73';
    const m3 = '#FF3B9A';

    ctx.save();
    if (isPixel) {
      if (placed) {
        // Subtle Signal Teal reach boundary + crisp duration ring
        ctx.globalAlpha = 0.22;
        drawPixelRing(ctx, rx, ry, BEACON_PULSE_RADIUS, 2, tealMain, 42, time * 0.35);
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = tealMain;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(rx, ry, 18, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * clamp(timerRatio, 0, 1));
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      const px = (dx, dy, w, h, col) => {
        ctx.fillStyle = col;
        ctx.fillRect(rx + dx, ry + dy, w, h);
      };

      // Strictly 1px crisp dark outer faceted diamond silhouette
      px(-2, -14, 4, 28, g0);
      px(-5, -11, 10, 22, g0);
      px(-8, -8, 16, 16, g0);
      px(-11 - pulseW, -4, 22 + pulseW * 2, 8, g0);
      px(-13 - pulseW, -2, 26 + pulseW * 2, 4, g0);

      // Signal Teal main diamond armor strictly 1px inset inside every step!
      px(-1, -13, 2, 26, t1);
      px(-4, -10, 8, 20, t1);
      px(-7, -7, 14, 14, t0);
      px(-10 - pulseW, -3, 20 + pulseW * 2, 6, t1);
      px(-12 - pulseW, -1, 24 + pulseW * 2, 2, t2);

      // Bright Signal Teal side bevels & brushed steel crown/base ribs
      px(-9, -3, 3, 6, t3);
      px(6, -3, 3, 6, t3);
      px(-11, -1, 2, 2, t4);
      px(9, -1, 2, 2, t4);
      px(-4, -9, 8, 2, t2);
      px(-4, 7, 8, 2, t2);
      px(-2, -11, 4, 2, g3);
      px(-2, 9, 4, 2, g3);

      // Vertical inner Glitch Magenta prism core (exact mirror of Solo Polymorph!)
      px(-1, -7, 2, 2, m1);
      px(-2, -5, 4, 2, m2);
      px(-3, -3, 6, 2, m2);
      px(-3, -1, 6, 2, m3);
      px(-3, 1, 6, 2, m2);
      px(-2, 3, 4, 2, m2);
      px(-1, 5, 2, 2, m1);

      // Horizontal Glitch Magenta pulse vent + blazing white center spine
      px(-7, -1, 14, 2, beatPeak ? '#ffffff' : m3);
      px(-1, -5, 2, 10, '#ffffff');
    } else {
      // Alpha Vector Monolith Diamond Emitter (Signal Teal + Glitch Magenta)
      ctx.fillStyle = t0;
      ctx.strokeStyle = tealMain;
      ctx.shadowColor = tealMain;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(rx, ry - 14);
      ctx.lineTo(rx + 12 + pulseW, ry);
      ctx.lineTo(rx, ry + 14);
      ctx.lineTo(rx - 12 - pulseW, ry);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = magAccent;
      ctx.beginPath();
      ctx.moveTo(rx, ry - 8);
      ctx.lineTo(rx + 6, ry);
      ctx.lineTo(rx, ry + 8);
      ctx.lineTo(rx - 6, ry);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 1, ry - 4, 2, 8);
      ctx.fillRect(rx - 5, ry - 1, 10, 2);

      if (placed) {
        ctx.strokeStyle = 'rgba(38, 240, 200, 0.24)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(rx, ry, BEACON_PULSE_RADIUS, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = tealMain;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(rx, ry, 18, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * clamp(timerRatio, 0, 1));
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  // 2) Draw ALL active placed Pulse Beacons (up to 2 concurrent Beacons on field!)
  if (Array.isArray(bs.beacons) && bs.beacons.length > 0) {
    for (const b of bs.beacons) {
      const ratio = clamp((b.timer || 0) / Math.max(0.1, b.maxTimer || BEACON_DURATION), 0, 1);
      drawBeaconOrb(b.x, b.y, true, ratio, b.pulseCooldown);
    }
  }

  // 3) AIMING: vertical tracking rail + sweeping Monolith Diamond + dotted radius preview (works even with 1st Beacon live!)
  if (bs.phase === 'AIMING' && p && p.alive) {
    ctx.save();
    ctx.strokeStyle = 'rgba(38, 240, 200, 0.36)';
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bs.orbX, Math.max(30, p.y - 18));
    ctx.lineTo(bs.orbX, 30);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 59, 154, 0.28)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(bs.orbX, bs.orbY, BEACON_PULSE_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    drawBeaconOrb(bs.orbX, bs.orbY, false, 1);
  }
}

export function drawBeaconShieldAura(ctx, p, time = 0, isPixel = true) {
  if (!p || !p.alive || (p.beaconShield || 0) <= 0) return;
  const hp = Math.min(BEACON_SHIELD_MAX_HP, Math.max(0, p.beaconShield));
  const cx = Math.round(p.x);
  const cy = Math.round(p.y);
  const rx = p.dual ? 35 : 23;
  const ry = p.dual ? 23 : 22;
  const flash = (p.beaconShieldFlash || 0) > 0;
  const expiringSoon = (p.beaconShieldTimer || 0) > 0 && p.beaconShieldTimer <= 2.2;
  const rot = time * 1.4;
  const tealMain = COLORS.payloadTeal;
  const magAccent = COLORS.payloadMagenta;

  ctx.save();
  if (expiringSoon && Math.floor(time * 12) % 2 === 0) {
    ctx.globalAlpha = 0.36;
  }
  // Draw 3 equal shield arc segments — Signal Teal main arcs + Glitch Magenta endcaps + white center glint!
  for (let s = 0; s < BEACON_SHIELD_MAX_HP; s++) {
    const lit = s < hp;
    const a0 = rot + (s * Math.PI * 2) / 3 + 0.16;
    const a1 = rot + ((s + 1) * Math.PI * 2) / 3 - 0.16;
    if (isPixel) {
      const steps = 12;
      for (let i = 0; i <= steps; i++) {
        const a = a0 + (a1 - a0) * (i / steps);
        const px = Math.round(cx + Math.cos(a) * rx);
        const py = Math.round(cy + Math.sin(a) * ry);
        if (lit) {
          ctx.fillStyle = '#072420';
          ctx.fillRect(px - 1, py - 1, 3, 3);
          ctx.fillStyle = flash
            ? '#ffffff'
            : ((i === 0 || i === steps)
              ? magAccent
              : (i === 6 ? '#ffffff' : tealMain));
          ctx.fillRect(px - 1, py - 1, 2, 2);
        } else {
          ctx.fillStyle = 'rgba(38, 240, 200, 0.2)';
          ctx.fillRect(px, py, 1, 1);
        }
      }
    } else {
      ctx.strokeStyle = lit ? (flash ? '#ffffff' : tealMain) : 'rgba(38, 240, 200, 0.2)';
      ctx.shadowColor = lit ? magAccent : 'transparent';
      ctx.shadowBlur = lit ? 10 : 0;
      ctx.lineWidth = lit ? 2.1 : 1.0;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, a0, a1);
      ctx.stroke();
    }
  }
  ctx.restore();
}


/* =========================================================================
   15) GHOST PROCESS / FATAL.ERR SMOKE & GLITCH FLAME AOE BLASTS
   ========================================================================= */
const GHOST_SMOKE_PAL = ['#4dfff6', '#21a6ff', '#6c5cff', '#b46bff'];

export function drawGhostSmokeTrail(ctx, e) {
  if (!e || e.ghostOffscreen || !Array.isArray(e.ghostSmokeTrail) || e.ghostSmokeTrail.length === 0) return;
  ctx.save();
  for (const sm of e.ghostSmokeTrail) {
    const a = clamp(sm.life / Math.max(0.05, sm.maxLife), 0, 1);
    ctx.globalAlpha = a * (e.ghostPhase === 2 ? 0.62 : 0.48);
    ctx.fillStyle = '#06080f';
    ctx.fillRect(Math.round(sm.x - sm.w * 0.5) - 1, Math.round(sm.y - sm.h * 0.5) - 1, sm.w + 2, sm.h + 2);
    ctx.fillStyle = GHOST_SMOKE_PAL[sm.colIdx % 4];
    ctx.fillRect(Math.round(sm.x - sm.w * 0.5), Math.round(sm.y - sm.h * 0.5), sm.w, sm.h);
  }
  ctx.restore();
}

export function drawGhostDeathFlames(ctx, flames, time = 0, isPixel = true) {
  if (!Array.isArray(flames) || flames.length === 0) return;
  for (const fl of flames) {
    const isFatal = !!fl.isFatal;
    const blastDur = Math.max(0.01, fl.blastDur || fl.maxLife);
    const lingerDur = Math.max(0, fl.lingerDur || 0);
    const hasLinger = isFatal && lingerDur > 0;
    const uBlast = clamp(fl.age / blastDur, 0, 1);
    const settle = hasLinger ? clamp((uBlast - 0.56) / 0.44, 0, 1) : 0;
    const lingerMix = settle * settle * (3 - 2 * settle);
    const remain = Math.max(0, fl.maxLife - fl.age);
    const endFade = hasLinger ? Math.pow(clamp(remain / 0.48, 0, 1), 1.2) : 1;
    const simmer = hasLinger ? (0.90 + Math.sin(time * 5.2 + fl.seed) * 0.10) : 1;
    const fade = hasLinger
      ? (((1 - 0.56 * Math.pow(uBlast, 1.15)) * (1 - lingerMix) + (0.44 * simmer) * lingerMix) * endFade)
      : clamp(1 - Math.pow(uBlast, 1.45), 0, 1);
    if (fade <= 0.005) continue;

    const animT = hasLinger ? (fl.animPhase ?? fl.age) : time;
    const breath = lingerMix > 0 ? Math.sin(time * 4.1 + fl.seed) * 1.5 * lingerMix : 0;
    const r = Math.max(6, Math.round(fl.radius + breath));
    const cx = Math.round(fl.x);
    const cy = Math.round(fl.y);
    const tick = Math.floor(animT * 24 + fl.seed);
    const coreScale = 1 - lingerMix * 0.45;
    const szScale = 1 - lingerMix * 0.20;

    ctx.save();
    // 1) Translucent burning void pool telegraphing exact AoE reach
    const grad = ctx.createRadialGradient(cx, cy, Math.max(4, r * 0.14), cx, cy, r);
    if (isFatal) {
      // 2nd Form Fatal.ERR: darker obsidian/violet/white glitch inferno (toned down smoothly during linger!)
      grad.addColorStop(0, `rgba(245, 248, 255, ${(0.55 * fade * coreScale).toFixed(3)})`);
      grad.addColorStop(0.32, `rgba(180, 107, 255, ${(0.52 * fade).toFixed(3)})`);
      grad.addColorStop(0.68, `rgba(108, 92, 255, ${(0.34 * fade).toFixed(3)})`);
      grad.addColorStop(0.88, `rgba(6, 8, 15, ${(0.58 * fade).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(6, 8, 15, 0)');
    } else {
      // 1st Form Ghost Process: eerie cyan/electric-blue glitch flame wave!
      grad.addColorStop(0, `rgba(245, 248, 255, ${(0.48 * fade).toFixed(3)})`);
      grad.addColorStop(0.38, `rgba(77, 255, 246, ${(0.44 * fade).toFixed(3)})`);
      grad.addColorStop(0.74, `rgba(33, 166, 255, ${(0.28 * fade).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(108, 92, 255, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // 2) Rising pixelated glitch-flame tongues & horizontal chromatic scanline rips
    const tongues = isFatal ? Math.round(22 - lingerMix * 7) : 16;
    const tongueAlphaScale = 1 - lingerMix * 0.14;
    for (let k = 0; k < tongues; k++) {
      const ang = (k / tongues) * Math.PI * 2 + Math.sin(fl.seed + k * 3.1) * 0.18 + animT * (isFatal ? 1.8 : 1.1);
      const dist = r * (0.36 + (((k * 17 + tick) % 11) / 11) * 0.60);
      const rise = hasLinger
        ? (uBlast * (20 - lingerMix * 12) + Math.sin(animT * 4.5 + k * 1.9 + fl.seed) * 4.5 * lingerMix)
        : (uBlast * (isFatal ? 20 : 12));
      const tx = Math.round(cx + Math.cos(ang) * dist);
      const ty = Math.round(cy + Math.sin(ang) * dist - rise);
      const tw = Math.max(3, Math.round((isFatal ? (6 + ((k + tick) % 8)) : (4 + ((k + tick) % 6))) * szScale));
      const th = Math.max(4, Math.round((isFatal ? (8 + ((k * 3 + tick) % 10)) : (6 + ((k * 2 + tick) % 7))) * szScale));
      const isWhiteTongue = isFatal && k % 4 !== 0 && k % 3 === 0;
      ctx.globalAlpha = fade * (0.58 + (k % 3) * 0.14) * tongueAlphaScale * (isWhiteTongue ? (1 - lingerMix * 0.30) : 1);
      if (isFatal) {
        ctx.fillStyle = k % 4 === 0 ? '#06080f' : (k % 3 === 0 ? '#f5f8ff' : (k % 2 === 0 ? COLORS.ghostViolet : COLORS.ghostIndigo));
      } else {
        ctx.fillStyle = k % 4 === 0 ? '#f5f8ff' : (k % 3 === 0 ? COLORS.ghostIndigo : (k % 2 === 0 ? COLORS.ghostCyan : COLORS.ghostBlue));
      }
      ctx.fillRect(tx - Math.floor(tw * 0.5), ty - th, tw, th);
    }

    // Horizontal glitch tear bars ripping through blast envelope
    const strips = isFatal ? Math.round(10 - lingerMix * 4) : 6;
    const stripJitter = isFatal ? (5 - lingerMix * 2.2) : 3;
    const stripH = isFatal ? (lingerMix > 0.65 ? 2 : 3) : 2;
    const stripWidthScale = 1 - lingerMix * 0.18;
    for (let s = 0; s < strips; s++) {
      const sy = Math.round(cy + (((s / strips) * 2 - 1) * r * 0.82));
      const sw = Math.round(r * (0.55 + (((s * 13 + tick) % 7) / 7) * 0.95) * stripWidthScale);
      const sx = Math.round(cx - sw * 0.5 + (((tick + s * 5) % 5) - 2) * stripJitter);
      ctx.globalAlpha = fade * (0.72 - lingerMix * 0.26);
      ctx.fillStyle = isFatal
        ? (s % 2 === 0 ? COLORS.ghostViolet : '#f5f8ff')
        : (s % 2 === 0 ? COLORS.ghostCyan : COLORS.ghostBlue);
      ctx.fillRect(sx, sy, sw, stripH);
    }

    // 3) Crisp stepped perimeter ring + inner void ring for instant readability
    ctx.globalAlpha = Math.min(1, fade * (0.94 + lingerMix * 0.26));
    if (isPixel) {
      drawPixelRing(ctx, cx, cy, r, isFatal ? (lingerMix > 0.65 ? 2 : 3) : 2, isFatal ? COLORS.ghostViolet : COLORS.ghostCyan, isFatal ? 34 : 28, animT * 2.2);
      if (isFatal) {
        ctx.globalAlpha = fade * (0.94 - lingerMix * 0.36);
        drawPixelRing(ctx, cx, cy, Math.max(8, r - 6), 2, '#f5f8ff', 24, -animT * 3.1);
      }
    } else {
      ctx.strokeStyle = isFatal ? COLORS.ghostViolet : COLORS.ghostCyan;
      ctx.lineWidth = isFatal ? (2.8 - lingerMix * 0.8) : 2.0;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(cx, cy, r, animT * 2, animT * 2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
}

/* =========================================================================
   16) FORCE QUIT (PURGE CAPSULE) — 1s ZONE SELECTOR & GLITCH PURGE FIELD
   ========================================================================= */
export function drawForceQuitOverlay(ctx, game, time = 0) {
  const fq = game && game.forceQuitState;
  if (!fq || fq.phase === 'IDLE') return;

  const isSelecting = fq.phase === 'SELECTING';
  const activeZone = isSelecting ? fq.zone : fq.lockedZone;
  const y0 = activeZone === 'PLAYER' ? PLAYER_MIN_Y : 0;
  const y1 = activeZone === 'PLAYER' ? LOGICAL_H : PLAYER_MIN_Y;
  const h = y1 - y0;
  const tick = Math.floor(time * 22);
  const auraCol = sampleObsidianAuroraGradient(time * 0.6);
  const auraAlt = sampleObsidianAuroraGradient(time * 0.6 + 0.5);

  ctx.save();
  // 1) Translucent Obsidian Aurora field wash covering the highlighted/locked zone
  const fieldGrad = ctx.createLinearGradient(0, y0, LOGICAL_W, y1);
  const baseAlpha = isSelecting ? 0.14 : 0.28;
  fieldGrad.addColorStop(0, `rgba(77, 255, 246, ${baseAlpha})`);
  fieldGrad.addColorStop(0.35, `rgba(33, 166, 255, ${(baseAlpha * 0.82).toFixed(3)})`);
  fieldGrad.addColorStop(0.70, `rgba(108, 92, 255, ${(baseAlpha * 0.90).toFixed(3)})`);
  fieldGrad.addColorStop(1, `rgba(180, 107, 255, ${baseAlpha})`);
  ctx.fillStyle = fieldGrad;
  ctx.fillRect(0, y0, LOGICAL_W, h);

  // Subtle dark obsidian veil during active purge so Zero-Day glitch pops look dramatic!
  if (!isSelecting) {
    const fade = clamp(fq.timer / 0.35, 0, 1);
    ctx.fillStyle = `rgba(6, 8, 15, ${(0.24 * fade).toFixed(3)})`;
    ctx.fillRect(0, y0, LOGICAL_W, h);
  }

  // 2) Subtle animated scanlines across the covered zone
  const stride = isSelecting ? 10 : 6;
  const scroll = Math.floor((time * (isSelecting ? 28 : 54)) % stride);
  ctx.fillStyle = isSelecting ? 'rgba(77, 255, 246, 0.08)' : 'rgba(180, 107, 255, 0.11)';
  for (let sy = y0 + scroll; sy < y1; sy += stride) {
    ctx.fillRect(0, sy, LOGICAL_W, 1);
  }

  // 3) Subtle wandering glitch rectangles & horizontal chromatic micro-tears around the field
  const blockCount = isSelecting ? 8 : 18;
  for (let i = 0; i < blockCount; i++) {
    const hHash = Math.sin(i * 31.7 + Math.floor(time * (isSelecting ? 8 : 14)) * 7.3) * 43758.5453;
    const r1 = hHash - Math.floor(hHash);
    const hHash2 = Math.sin(i * 57.1 + Math.floor(time * (isSelecting ? 6 : 12)) * 11.9) * 19283.1234;
    const r2 = hHash2 - Math.floor(hHash2);
    const gx = Math.round(r1 * (LOGICAL_W - 44));
    const gy = Math.round(y0 + 8 + r2 * Math.max(16, h - 20));
    const gw = 12 + ((i * 11 + tick) % (isSelecting ? 28 : 48));
    const gh = (i % 4 === 0) ? 3 : 2;
    ctx.globalAlpha = isSelecting ? 0.34 : 0.56;
    ctx.fillStyle = GHOST_SMOKE_PAL[(i + tick) % 4];
    ctx.fillRect(gx, gy, gw, gh);
    if (!isSelecting && i % 5 === 0) {
      ctx.fillStyle = '#f5f8ff';
      ctx.fillRect(gx + 3, gy, Math.max(4, gw - 10), 1);
    }
  }
  ctx.globalAlpha = 1;

  // 4) Crisp Obsidian Aurora border frame & zone dividing beam at y = PLAYER_MIN_Y
  const pulse = 0.72 + Math.sin(time * (isSelecting ? 10 : 18)) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = auraCol;
  ctx.lineWidth = isSelecting ? 2.5 : 3.2;
  ctx.strokeRect(2, y0 + 2, LOGICAL_W - 4, h - 4);
  const brLen = 18;
  ctx.fillStyle = '#f5f8ff';
  ctx.fillRect(2, y0 + 2, brLen, 3); ctx.fillRect(2, y0 + 2, 3, brLen);
  ctx.fillRect(LOGICAL_W - 2 - brLen, y0 + 2, brLen, 3); ctx.fillRect(LOGICAL_W - 5, y0 + 2, 3, brLen);
  ctx.fillRect(2, y1 - 5, brLen, 3); ctx.fillRect(2, y1 - 2 - brLen, 3, brLen);
  ctx.fillRect(LOGICAL_W - 2 - brLen, y1 - 5, brLen, 3); ctx.fillRect(LOGICAL_W - 5, y1 - 2 - brLen, 3, brLen);

  // 5) Crisp floating status pill right next to the dividing line (auto-sized so cap tags never clip)
  ctx.font = '400 7.9px "Silkscreen", ui-monospace, monospace';
  const zName = activeZone === 'PLAYER' ? 'PLAYER ZONE' : 'ENEMY ZONE';
  const activeLimit = isSelecting ? getForceQuitEntityLimit(game.lives) : fq.entityLimit;
  const capTag = Number.isFinite(activeLimit) ? `MAX ${activeLimit}` : 'ALL';
  const progTag = Number.isFinite(activeLimit) ? `${fq.entitiesPurged || 0}/${activeLimit}` : 'ALL';
  const txt = isSelecting
    ? `FORCE QUIT: ${zName} (${capTag}) • TAP FIRE`
    : `PURGING ${zName} [${progTag}] // ${fq.timer.toFixed(1)}s`;
  const pillW = clamp(Math.max(254, Math.ceil(ctx.measureText(txt).width) + 22), 254, LOGICAL_W - 16);
  const pillH = 19;
  const pillX = Math.round(LOGICAL_W * 0.5 - pillW * 0.5);
  const pillY = activeZone === 'PLAYER' ? (PLAYER_MIN_Y + 8) : (PLAYER_MIN_Y - pillH - 8);
  ctx.globalAlpha = 0.94;
  ctx.fillStyle = 'rgba(6, 8, 15, 0.92)';
  ctx.fillRect(pillX, pillY, pillW, pillH);
  ctx.fillStyle = auraCol;
  ctx.fillRect(pillX, pillY, pillW, 1);
  ctx.fillRect(pillX, pillY + pillH - 1, pillW, 1);
  ctx.fillRect(pillX, pillY, 3, pillH);
  ctx.fillStyle = auraAlt;
  ctx.fillRect(pillX + pillW - 3, pillY, 3, pillH);

  if (!isSelecting) {
    const barRatio = clamp((fq.timer || 0) / Math.max(0.1, fq.maxTimer || 4.0), 0, 1);
    ctx.fillStyle = 'rgba(245, 248, 255, 0.14)';
    ctx.fillRect(pillX + 4, pillY + pillH - 3, pillW - 8, 2);
    ctx.fillStyle = COLORS.ghostViolet;
    ctx.fillRect(pillX + 4, pillY + pillH - 3, Math.round((pillW - 8) * barRatio), 2);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5f8ff';
  ctx.fillText(txt, LOGICAL_W * 0.5, isSelecting ? (pillY + 12.2) : (pillY + 11.5));
  ctx.restore();
}

/**
 * Subtle 10s Obsidian Aurora burning aura drawn around Aurex after taking a 1st Ghost Fireball hit.
 * Warns that a 2nd Ghost Fireball OR Ghost/Fatal.ERR death AoE will kill the player!
 */
export function drawGhostFirePlayerAura(ctx, p, time = 0, isPixel = true) {
  if (!p || !p.alive || p.capturedById || (p.ghostFireAuraTimer || 0) <= 0) return;
  const left = p.ghostFireAuraTimer;
  const maxT = Math.max(0.1, p.ghostFireAuraMax || 10.0);
  const fade = left < 1.5 ? clamp(left / 1.5, 0.25, 1) : 1;
  const offsets = p.dual ? [-14, 14] : [0];
  const pal = [COLORS.ghostCyan, COLORS.ghostBlue, COLORS.ghostIndigo, COLORS.ghostViolet];

  ctx.save();
  for (let fi = 0; fi < offsets.length; fi++) {
    const cx = Math.round(p.x + offsets[fi]);
    const cy = Math.round(p.y);
    const pulse = 0.72 + Math.sin(time * 9 + fi * 1.4) * 0.28;

    // Subtle soft glitch-ember ring hugging the hull (never overwhelms bullets!)
    ctx.globalAlpha = 0.22 * fade * pulse;
    ctx.strokeStyle = Math.floor(time * 8 + fi) % 2 === 0 ? COLORS.ghostViolet : COLORS.ghostCyan;
    ctx.lineWidth = isPixel ? 1.2 : 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 17, 19, 0, time * 1.8, time * 1.8 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rising tiny Obsidian Aurora pixel flame wisps (subtle flickering cinders)
    const wispCount = 7;
    for (let k = 0; k < wispCount; k++) {
      const phase = ((time * (1.25 + (k % 3) * 0.28) + k * 0.37 + fi * 0.5) % 1);
      const ang = (k / wispCount) * Math.PI * 2 + Math.sin(time * 3 + k) * 0.35;
      const wx = Math.round(cx + Math.cos(ang) * (11 + (1 - phase) * 5));
      const wy = Math.round(cy + Math.sin(ang) * 7 + 8 - phase * 30);
      const wAlpha = Math.sin(phase * Math.PI) * 0.62 * fade;
      const sz = phase < 0.45 ? 2 : 1;
      ctx.globalAlpha = wAlpha;
      ctx.fillStyle = (k === 0 && phase < 0.35) ? '#f5f8ff' : pal[(k + Math.floor(time * 6)) % 4];
      ctx.fillRect(wx, wy, sz, sz + (phase < 0.5 ? 1 : 0));
    }

    // Tiny subtle glitch tick bars flashing near ship perimeter
    const tick = Math.floor(time * 12 + fi * 3);
    if (tick % 3 === 0) {
      const side = tick % 2 === 0 ? -1 : 1;
      ctx.globalAlpha = 0.42 * fade;
      ctx.fillStyle = COLORS.ghostViolet;
      ctx.fillRect(cx + side * 14, cy - 8 + ((tick * 5) % 14), 4, 1);
    }
  }
  ctx.restore();
}

/* =========================================================================
   17) BIT RENDER (CIPHER CAPSULE) — 32-BIT PIXELATED BOLT & CROSS "X" SLASH
       Gritty integer-snapped 2px stepped & dithered Saturn pixel-art slashes
       in Dark Red, Crimson Red, subtle Dark Purple & Dark Blue!
   ========================================================================= */
function bitHash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function drawBitRenderFx(ctx, game, time = 0, isPixel = true) {
  if (!game) return;

  // 1) Crisp 32-bit stepped pixel crimson/purple nose ready glint when Cipher is ready
  const p = game.player;
  if (
    p &&
    p.alive &&
    !p.capturedById &&
    (p.gaugeBurnTimer || 0) <= 0 &&
    game.powerup &&
    game.powerup.slots &&
    (game.powerup.slots.CIPHER || 0) > 0 &&
    (p.bitRenderCooldown || 0) <= 0.04
  ) {
    const offsets = p.dual ? [-14, 14] : [0];
    const nextSide = p.bitRenderNextSide === 1 ? 1 : -1;
    const ny = Math.round(p.y - 19);
    const pulse = (Math.floor(time * 12) % 2 === 0) ? 0.96 : 0.72;
    ctx.save();
    for (const ox of offsets) {
      const isNextNose = !p.dual || (ox < 0 ? nextSide === -1 : nextSide === 1);
      ctx.globalAlpha = isNextNose ? pulse : pulse * 0.62;
      // Match drawSaturnAurexFighter's exact integer center [nx - 1, nx + 1) for both solo & dual noses
      const nx = Math.round(p.x + ox);
      for (let d = -4; d <= 4; d += 2) {
        if (d === 0) continue;
        ctx.fillStyle = Math.abs(d) === 4 ? COLORS.cipherDarkPurple : COLORS.cipherDarkBlue;
        ctx.fillRect(nx + d - 1, ny + d, 2, 2);
        ctx.fillRect(nx + d - 1, ny - d, 2, 2);
        ctx.fillStyle = Math.abs(d) === 4 ? COLORS.cipherRed : COLORS.cipherBrightRed;
        ctx.fillRect(nx + d - 1, ny + d - 1, 2, 2);
        ctx.fillRect(nx + d - 1, ny - d - 1, 2, 2);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(nx - 1, ny - 1, 2, 2);
    }
    ctx.restore();
  }

  // 2) In-flight high-velocity 32-bit pixelated Bit Render cross-bolts (1.5x Aurex bullet speed)
  if (Array.isArray(game.bitRenderShots) && game.bitRenderShots.length > 0) {
    for (const b of game.bitRenderShots) {
      ctx.save();
      if (b.trail && b.trail.length > 1) {
        const tLen = b.trail.length;
        for (let k = 0; k < tLen; k++) {
          const frac = (k + 1) / tLen;
          const pt = b.trail[k];
          const tx = Math.round(pt.x);
          const ty = Math.round(pt.y);
          const sz = frac > 0.6 ? 4 : 2;
          ctx.globalAlpha = frac * 0.78;
          ctx.fillStyle = k % 3 === 0
            ? COLORS.cipherDarkBlue
            : (k % 2 === 0 ? COLORS.cipherDarkPurple : COLORS.cipherDarkRed);
          ctx.fillRect(tx - sz, ty - sz, sz * 2, sz * 2);
          if (frac > 0.45) {
            ctx.fillStyle = COLORS.cipherRed;
            ctx.fillRect(tx - 1, ty - sz, 2, sz * 2);
          }
          // Offset micro pixel debris trailing off bolt
          if (k % 2 === 0) {
            const ox = (k % 4 === 0 ? 6 : -8);
            ctx.fillStyle = k % 4 === 0 ? COLORS.cipherBrightRed : COLORS.cipherDarkPurple;
            ctx.fillRect(tx + ox, ty, 2, 2);
          }
        }
        ctx.globalAlpha = 1;
      }

      // Centered cleanly on [bx - 1, bx + 1) x [by - 1, by + 1) so arms align symmetrically with both noses
      const bx = Math.round(b.x);
      const by = Math.round(b.y);
      const flicker = Math.floor(time * 24) % 2 === 0;
      // Stepped 2px pixel-grid X-cross shuriken bolt (dark blue/purple flank + dark red/crimson + white core)
      for (let d = -8; d <= 8; d += 2) {
        const ad = Math.abs(d);
        // Chromatic outer dark-blue & dark-purple shadow pixels (exact left/right mirror around bx)
        ctx.fillStyle = COLORS.cipherDarkBlue;
        ctx.fillRect(bx + d - 3, by + d - 1, 2, 2);
        ctx.fillRect(bx + d - 3, by - d - 1, 2, 2);
        ctx.fillStyle = COLORS.cipherDarkPurple;
        ctx.fillRect(bx + d + 1, by + d - 1, 2, 2);
        ctx.fillRect(bx + d + 1, by - d - 1, 2, 2);
        // Dark red jagged backing
        ctx.fillStyle = COLORS.cipherDarkRed;
        ctx.fillRect(bx + d - 1, by + d + 1, 2, 2);
        ctx.fillRect(bx + d - 1, by - d + 1, 2, 2);
        // Vivid crimson/bright-red stepped blade pixel
        ctx.fillStyle = ad >= 8 ? COLORS.cipherRed : (ad <= 2 ? (flicker ? '#ffffff' : COLORS.cipherGlint) : COLORS.cipherBrightRed);
        ctx.fillRect(bx + d - 1, by + d - 1, 2, 2);
        ctx.fillRect(bx + d - 1, by - d - 1, 2, 2);
      }
      // Razor vertical pixel tip spear + hot white center block
      ctx.fillStyle = COLORS.cipherBrightRed;
      ctx.fillRect(bx - 2, by - 12, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 1, by - 10, 2, 18);
      ctx.fillRect(bx - 2, by - 2, 4, 4);
      ctx.restore();
    }
  }

  // 3) 32-Bit Pixelated Organic Cross "X" Slashes on impact (dark red, red, subtle dark purple & dark blue!)
  if (!Array.isArray(game.bitRenderSlashes) || game.bitRenderSlashes.length === 0) return;

  const PS = 2; // Native 2x2 Saturn 32-bit pixel grid block size
  const snap2 = (v) => Math.round(v / PS) * PS;

  for (const sl of game.bitRenderSlashes) {
    const u = clamp(sl.age / Math.max(0.01, sl.maxLife), 0, 1);
    // Subtle stepped frame timing for authentic 32-bit punch
    const qStep = Math.floor(u * 14);
    const fade = clamp(1 - Math.pow(u, 1.65), 0, 1);
    const seed = sl.seed || 17;
    ctx.save();

    if (!isPixel) {
      // Preserve crisp legacy wireframe fallback when Alpha Test (0.1.2) skin is active
      for (let ai = 0; ai < sl.arms.length; ai++) {
        const arm = sl.arms[ai];
        const delay = ai === 0 ? 0 : 0.08;
        const au = clamp((u - delay) / Math.max(0.01, 1 - delay), 0, 1);
        if (au <= 0) continue;
        const extend = 1 - Math.pow(1 - Math.min(1, au * 5.4), 3);
        const afade = clamp(1 - Math.pow(au, 1.45), 0, 1);
        const curX2 = arm.x1 + (arm.x2 - arm.x1) * extend;
        const curY2 = arm.y1 + (arm.y2 - arm.y1) * extend;
        const nx = -Math.sin(arm.angle);
        const ny = Math.cos(arm.angle);
        const cx = (arm.x1 + curX2) * 0.5 + nx * arm.bend;
        const cy = (arm.y1 + curY2) * 0.5 + ny * arm.bend;
        ctx.globalAlpha = afade * 0.85;
        ctx.strokeStyle = COLORS.cipherBrightRed;
        ctx.lineWidth = Math.max(1.5, 6 * (1 - au * 0.65));
        ctx.beginPath();
        ctx.moveTo(arm.x1, arm.y1);
        ctx.quadraticCurveTo(cx, cy, curX2, curY2);
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

    for (let ai = 0; ai < sl.arms.length; ai++) {
      const arm = sl.arms[ai];
      const delay = ai === 0 ? 0 : 0.085;
      const au = clamp((u - delay) / Math.max(0.01, 1 - delay), 0, 1);
      if (au <= 0) continue;

      const extend = 1 - Math.pow(1 - Math.min(1, au * 5.6), 3);
      const afade = clamp(1 - Math.pow(au, 1.5), 0, 1);
      const curX2 = arm.x1 + (arm.x2 - arm.x1) * extend;
      const curY2 = arm.y1 + (arm.y2 - arm.y1) * extend;
      const spanLen = Math.hypot(curX2 - arm.x1, curY2 - arm.y1);
      if (spanLen < 4) continue;

      const nx = -Math.sin(arm.angle);
      const ny = Math.cos(arm.angle);
      const midX = (arm.x1 + curX2) * 0.5 + nx * arm.bend;
      const midY = (arm.y1 + curY2) * 0.5 + ny * arm.bend;

      // Pixelated blade half-width (in 2px pixel steps), thinning as the slash dissolves
      const maxStepsW = Math.max(1, Math.round(((arm.thick || 10) * (1 - au * 0.52)) / PS));
      const lenSamples = Math.max(10, Math.ceil(spanLen / (PS * 1.15)));
      const flankSign = ai === 0 ? 1 : -1;
      // Dissolve threshold grows on late frames so blade breaks into crunchy pixels!
      const dissolve = au > 0.34 ? ((au - 0.34) / 0.66) : 0;

      // Pass A: Dithered Dark Blue & Dark Purple outer chromatic edge pixels + Dark Red jagged border
      for (let s = 0; s <= lenSamples; s++) {
        const f = s / lenSamples;
        const inv = 1 - f;
        const px0 = inv * inv * arm.x1 + 2 * inv * f * midX + f * f * curX2;
        const py0 = inv * inv * arm.y1 + 2 * inv * f * midY + f * f * curY2;

        // Tapered diamond-blade profile with deterministic serrated pixel teeth
        const taper = Math.pow(Math.sin(Math.PI * clamp(f, 0.01, 0.99)), 0.72);
        const h1 = bitHash01(seed * 0.7 + ai * 91 + s * 3.1);
        const h2 = bitHash01(seed * 1.3 + ai * 53 + s * 7.7 + qStep * 0.15);
        const tooth = h1 > 0.76 ? 1 : (h1 < 0.18 ? -1 : 0);
        const hw = Math.max(0, Math.round(taper * maxStepsW) + (taper > 0.25 ? tooth : 0));

        // Chromatic Dark Blue pixel flank (subtle, stipple-dithered!)
        if (taper > 0.14 && h2 > dissolve * 0.9) {
          const bOff = -(hw + 1 + (h1 > 0.6 ? 1 : 0)) * flankSign * PS;
          const bx = snap2(px0 + nx * bOff);
          const by = snap2(py0 + ny * bOff);
          if (((bx + by) & 2) === 0 || h1 > 0.52) {
            ctx.globalAlpha = afade * 0.76;
            ctx.fillStyle = h1 > 0.72 ? '#2346b8' : COLORS.cipherDarkBlue;
            ctx.fillRect(bx, by, PS, PS);
          }
          // Subtle extra detached blue glitch speck near widest section
          if (taper > 0.62 && h1 > 0.86 && au < 0.62) {
            ctx.fillRect(bx + snap2(-nx * flankSign * 4), by + snap2(-ny * flankSign * 4), PS, PS);
          }
        }

        // Chromatic Dark Purple pixel flank (opposite side, stipple-dithered!)
        if (taper > 0.14 && (1 - h2) > dissolve * 0.88) {
          const pOff = (hw + 1 + (h1 < 0.38 ? 1 : 0)) * flankSign * PS;
          const rx = snap2(px0 + nx * pOff);
          const ry = snap2(py0 + ny * pOff);
          if (((rx + ry) & 2) !== 0 || h1 < 0.45) {
            ctx.globalAlpha = afade * 0.82;
            ctx.fillStyle = h1 < 0.28 ? '#6e23a6' : COLORS.cipherDarkPurple;
            ctx.fillRect(rx, ry, PS, PS);
          }
          if (taper > 0.58 && h1 < 0.13 && au < 0.62) {
            ctx.fillRect(rx + snap2(nx * flankSign * 4), ry + snap2(ny * flankSign * 4), PS, PS);
          }
        }

        // Dark Red jagged pixel outer rim & solid pixel fill
        for (let k = -hw - 1; k <= hw + 1; k++) {
          const ak = Math.abs(k);
          const isRim = ak === hw + 1;
          const gx = snap2(px0 + nx * (k * PS));
          const gy = snap2(py0 + ny * (k * PS));
          const checker = ((gx ^ gy) & 2) === 0;

          if (isRim) {
            if (!checker && h1 < 0.48) continue; // Organic serrated dark-red border
            if (dissolve > 0 && bitHash01(gx * 0.37 + gy * 0.71 + seed) < dissolve * 1.15) continue;
            ctx.globalAlpha = afade * 0.92;
            ctx.fillStyle = (h2 > 0.84) ? COLORS.cipherDarkPurple : COLORS.cipherDarkRed;
            ctx.fillRect(gx, gy, PS, PS);
            continue;
          }

          // Dissolve into crisp checker / random pixel chunks during fade-out
          if (dissolve > 0) {
            const keepScore = bitHash01(gx * 0.29 + gy * 0.61 + seed + ai * 19);
            const coreProtect = ak <= 1 ? 0.28 : 0;
            if (keepScore + coreProtect < dissolve * 1.08) continue;
          }

          // Tiered 32-bit stepped color ramp (Dark Red -> Crimson -> Bright Red -> Hot Glint/White core)
          const rNorm = hw > 0 ? (ak / hw) : 0;
          let col = COLORS.cipherDarkRed;
          if (au < 0.24 && ak === 0 && taper > 0.16) {
            col = '#ffffff';
          } else if (au < 0.46 && ak <= (taper > 0.65 ? 1 : 0) && taper > 0.22 && (au < 0.30 || checker)) {
            col = au < 0.30 ? '#ffffff' : COLORS.cipherGlint;
          } else if (rNorm <= 0.36) {
            col = COLORS.cipherBrightRed;
          } else if (rNorm <= 0.72) {
            col = (rNorm > 0.56 && !checker) ? COLORS.cipherDarkRed : COLORS.cipherRed;
          } else {
            col = (checker && h2 < 0.18) ? COLORS.cipherDarkBlue : ((checker && h2 > 0.82) ? COLORS.cipherDarkPurple : COLORS.cipherDarkRed);
          }

          ctx.globalAlpha = Math.min(1, afade * 1.08);
          ctx.fillStyle = col;
          ctx.fillRect(gx, gy, PS, PS);
        }

        // Occasional horizontal Saturn glitch-slice teeth snapping across the blade!
        if (au < 0.58 && s % 11 === (seed % 5) && taper > 0.35) {
          const sx = snap2(px0) + (h1 > 0.5 ? 2 : -8);
          const sy = snap2(py0);
          ctx.globalAlpha = afade * 0.85;
          ctx.fillStyle = h2 > 0.6 ? COLORS.cipherBrightRed : (h2 > 0.3 ? COLORS.cipherDarkPurple : COLORS.cipherDarkBlue);
          ctx.fillRect(sx, sy, 6 + (s % 3) * 2, PS);
        }
      }
    }

    // Center X-intersection horizontal pixel slash-slices & crisp pixel star glint
    const ix = snap2(sl.x);
    const iy = snap2(sl.y);
    if (u < 0.46) {
      const cu = 1 - u / 0.46;
      for (let g = 0; g < 6; g++) {
        const gh = bitHash01(seed + g * 13.7 + qStep);
        const gw = (4 + Math.floor(gh * 8)) * PS;
        const gx = ix - Math.round(gw * 0.5) + Math.round((bitHash01(seed + g * 5.1) - 0.5) * 26 * (1 - cu * 0.4));
        const gy = iy + Math.round((g - 2.5) * 4);
        ctx.globalAlpha = cu * 0.86;
        ctx.fillStyle = g === 2 || g === 3
          ? (u < 0.18 ? '#ffffff' : COLORS.cipherBrightRed)
          : (g % 2 === 0 ? COLORS.cipherDarkPurple : COLORS.cipherDarkBlue);
        ctx.fillRect(snap2(gx), snap2(gy), gw, PS);
      }
      ctx.globalAlpha = cu * 0.96;
      drawPixelStarGlint(ctx, ix, iy, Math.max(2, Math.round(6 * cu)), COLORS.cipherBrightRed, '#ffffff', 2);
    }

    // Crisp 2px-snapped flying pixel slash chips / embers
    for (const fl of sl.flecks) {
      const fsz = fl.sz >= 4 ? 4 : 2;
      ctx.globalAlpha = fade > 0.35 ? 0.94 : fade * 2.4;
      ctx.fillStyle = fl.col;
      ctx.fillRect(snap2(fl.x), snap2(fl.y), fsz, fsz);
    }
    ctx.restore();
  }
}

/* =========================================================================
   18) DUAL-FIGHTER LIGHTNING CANNON — ATOMIC ELECTRO BALL & 2ND RESONANCE AOE
       Materializes for 0.5s (0.2s after 1st AoE stops) as a glowing Bohr-atom
       electro orb with 3 tilted electron orbits, then detonates in a +20%
       wider orbital-lattice fission burst!
   ========================================================================= */
export function drawElectroAtomicOrb(ctx, orb, time = 0, isPixel = true) {
  if (!orb || orb.phase !== 'MATERIALIZING') return;
  const dur = Math.max(0.05, orb.matDur || 0.5);
  const u = clamp(1 - (orb.timer || 0) / dur, 0, 1);
  const ease = 1 - Math.pow(1 - u, 2.2);
  const critical = u > 0.74;
  const tick = Math.floor(time * 28 + (orb.seed || 7));
  const jx = critical ? (((tick % 3) - 1) * 1) : 0;
  const jy = critical ? ((((tick + 1) % 3) - 1) * 1) : 0;
  const cx = Math.round(orb.x) + jx;
  const cy = Math.round(orb.y) + jy;
  const rx = 4 + ease * 12; // Small compact glowing electro-atom (~16px orbit peak)
  const ry = Math.max(2, rx * 0.40);
  const spin = u * 1.15 + time * 1.4;
  const tilts = [0, Math.PI / 3, -Math.PI / 3];
  const shellCols = ['#2be8ff', COLORS.yellow, '#7efaff'];

  ctx.save();
  // Converging micro static sparks drawn into the nucleus during materialization
  const inDist = (1 - u) * 26 + 6;
  ctx.globalAlpha = (0.35 + u * 0.6) * 0.88;
  for (let k = 0; k < 4; k++) {
    const a = k * (Math.PI * 0.5) + Math.PI * 0.25 + u * 1.9;
    const sx = Math.round(cx + Math.cos(a) * inDist);
    const sy = Math.round(cy + Math.sin(a) * inDist);
    ctx.fillStyle = k % 2 === 0 ? '#2be8ff' : COLORS.yellow;
    ctx.fillRect(sx - 1, sy - 1, 2, 2);
  }

  // 3 intersecting Bohr-atom elliptical orbital rings + racing electron beads
  const ringAlpha = clamp(u * 1.4, 0.25, 1);
  for (let o = 0; o < 3; o++) {
    const tilt = tilts[o] + spin * (o % 2 === 0 ? 0.55 : -0.45);
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const col = (critical && (tick + o) % 3 === 0) ? '#ffffff' : shellCols[o];
    if (isPixel) {
      const steps = 20;
      ctx.globalAlpha = ringAlpha * 0.92;
      for (let i = 0; i < steps; i++) {
        // Subtle phase-in skip on the very earliest materialization frames
        if (u < 0.28 && ((i + tick + o) % 2 === 0)) continue;
        const a = (i / steps) * Math.PI * 2;
        const ex = Math.cos(a) * rx;
        const ey = Math.sin(a) * ry;
        const px = Math.round((cx + ex * cosT - ey * sinT) / 2) * 2;
        const py = Math.round((cy + ex * sinT + ey * cosT) / 2) * 2;
        ctx.fillStyle = col;
        ctx.fillRect(px, py, 2, 2);
      }
    } else {
      ctx.globalAlpha = ringAlpha * 0.92;
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, tilt, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Orbiting blazing electron bead + short afterimage dot
    const eAng = time * (9.5 + o * 1.9) + o * 2.1 + u * 5.5;
    for (let tr = 1; tr >= 0; tr--) {
      const ta = eAng - tr * 0.42;
      const ex = Math.cos(ta) * rx;
      const ey = Math.sin(ta) * ry;
      const bx = cx + ex * cosT - ey * sinT;
      const by = cy + ex * sinT + ey * cosT;
      ctx.globalAlpha = tr === 0 ? ringAlpha : ringAlpha * 0.55;
      ctx.fillStyle = tr === 0 ? '#ffffff' : (o === 1 ? COLORS.yellow : '#2be8ff');
      if (isPixel) {
        const sz = tr === 0 ? 3 : 2;
        ctx.fillRect(Math.round(bx - sz * 0.5), Math.round(by - sz * 0.5), sz, sz);
      } else {
        ctx.beginPath();
        ctx.arc(bx, by, tr === 0 ? 2.4 : 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Packed oscillating atomic nucleus (dark rim + proton/neutron cyan, gold & white cluster)
  const nucR = Math.max(2, Math.round(2 + ease * 3.8 + (critical ? 1.2 : 0)));
  ctx.globalAlpha = ringAlpha;
  if (isPixel) {
    drawPixelDisc(ctx, cx, cy, nucR + 1, '#061526');
    drawPixelDisc(ctx, cx, cy, nucR, critical && tick % 2 === 0 ? '#ffffff' : '#2be8ff');
    const pOff = u > 0.3 ? 2 : 1;
    ctx.fillStyle = COLORS.yellow;
    ctx.fillRect(cx - pOff, cy - pOff, 2, 2);
    ctx.fillRect(cx + pOff - 1, cy + pOff - 1, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 1, cy - 1, 2, 2);
  } else {
    ctx.fillStyle = '#061526';
    ctx.beginPath();
    ctx.arc(cx, cy, nucR + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = critical && tick % 2 === 0 ? '#ffffff' : '#2be8ff';
    ctx.shadowColor = COLORS.yellow;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, nucR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.yellow;
    ctx.beginPath();
    ctx.arc(cx - 1.5, cy - 1.2, 2, 0, Math.PI * 2);
    ctx.arc(cx + 1.6, cy + 1.2, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawElectroAtomicBlast(ctx, bl, time = 0, isPixel = true) {
  if (!bl) return;
  const maxLife = Math.max(0.05, bl.maxLife || 0.68);
  const u = clamp(1 - (bl.life || 0) / maxLife, 0, 1);
  if (u >= 1) return;

  const maxR = bl.maxRadius || 94;
  const expand = 1 - Math.pow(1 - Math.min(1, u * 1.45), 2.8);
  const curR = 14 + expand * (maxR - 14);
  const fade = clamp(1 - Math.pow(u, 1.45), 0, 1);
  const cx = Math.round(bl.x);
  const cy = Math.round(bl.y);
  const tick = Math.floor(time * 24 + (bl.seed || 13));
  const snap2 = (v) => Math.round(v / 2) * 2;
  const tilts = [0, Math.PI / 3, -Math.PI / 3];
  const shellCols = ['#2be8ff', COLORS.yellow, '#b8fbff'];

  ctx.save();

  // 1) Crisp diamond-fission ignition flash at ground zero
  if (u < 0.34) {
    const cu = 1 - u / 0.34;
    const dr = Math.round(curR * 0.48 * cu + 6);
    if (isPixel) {
      ctx.globalAlpha = cu * 0.42;
      for (let dy = -dr; dy <= dr; dy += 2) {
        const hw = Math.max(2, dr - Math.abs(dy));
        ctx.fillStyle = dy % 4 === 0 ? '#2be8ff' : '#d4ffff';
        ctx.fillRect(snap2(cx - hw), snap2(cy + dy), snap2(hw * 2), 2);
      }
      ctx.globalAlpha = cu * 0.98;
      drawPixelStarGlint(ctx, cx, cy, Math.max(4, Math.round(14 * cu)), COLORS.yellow, '#ffffff', 2);
    } else {
      ctx.globalAlpha = cu * 0.85;
      ctx.fillStyle = '#d4ffff';
      ctx.shadowColor = '#2be8ff';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.moveTo(cx, cy - dr);
      ctx.lineTo(cx + dr, cy);
      ctx.lineTo(cx, cy + dr);
      ctx.lineTo(cx - dr, cy);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 2) Rotating octagonal ionized plasma containment perimeter (clearly reads the +20% wider reach!)
  const sides = 8;
  const octRot = Math.PI / 8 + u * 0.85;
  const verts = [];
  for (let s = 0; s < sides; s++) {
    const a = octRot + (s / sides) * Math.PI * 2;
    verts.push({ x: cx + Math.cos(a) * curR, y: cy + Math.sin(a) * curR });
  }
  ctx.globalAlpha = fade * 0.86;
  for (let s = 0; s < sides; s++) {
    const v0 = verts[s];
    const v1 = verts[(s + 1) % sides];
    const edgeCol = (s + tick) % 2 === 0 ? '#2be8ff' : COLORS.yellow;
    if (isPixel) {
      // Midpoint lightning deflection on active early frames for crackle along the octagon rim
      if (u < 0.72) {
        const j = (((Math.sin(s * 37.1 + tick * 9.3) * 43758.5) % 1) - 0.5) * 12 * (1 - u);
        const ang = octRot + ((s + 0.5) / sides) * Math.PI * 2;
        const mx = (v0.x + v1.x) * 0.5 + Math.cos(ang) * j;
        const my = (v0.y + v1.y) * 0.5 + Math.sin(ang) * j;
        drawPixelThickLine(ctx, v0.x, v0.y, mx, my, 2, edgeCol);
        drawPixelThickLine(ctx, mx, my, v1.x, v1.y, 2, edgeCol);
      } else {
        drawPixelThickLine(ctx, v0.x, v0.y, v1.x, v1.y, 2, edgeCol);
      }
      // Corner voltage diamond nodes
      const vx = snap2(v0.x);
      const vy = snap2(v0.y);
      ctx.fillStyle = s % 2 === 0 ? COLORS.yellow : '#2be8ff';
      ctx.fillRect(vx - 3, vy - 1, 6, 2);
      ctx.fillRect(vx - 1, vy - 3, 2, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx - 1, vy - 1, 2, 2);
    } else {
      ctx.strokeStyle = edgeCol;
      ctx.shadowColor = edgeCol;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.0 * fade + 0.8;
      ctx.beginPath();
      ctx.moveTo(v0.x, v0.y);
      ctx.lineTo(v1.x, v1.y);
      ctx.stroke();
    }
  }

  // 3) 3 giant tilted expanding Bohr-atom orbital fracture rings + 6 escaping electron sparks
  const orbRx = curR * 1.02;
  const orbRy = curR * (0.40 + u * 0.14);
  for (let o = 0; o < 3; o++) {
    const tilt = tilts[o] + u * (o % 2 === 0 ? 1.35 : -1.15);
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const mainCol = shellCols[o];
    if (isPixel) {
      const steps = 40;
      const thick = u < 0.42 ? 3 : 2;
      for (let i = 0; i < steps; i++) {
        // Organic stepped fracture breakup as the atomic shells dissipate
        if (u > 0.48 && bitHash01(i * 5.7 + o * 31 + (bl.seed || 7)) < (u - 0.48) * 1.75) continue;
        const a = (i / steps) * Math.PI * 2;
        const ex = Math.cos(a) * orbRx;
        const ey = Math.sin(a) * orbRy;
        const px = snap2(cx + ex * cosT - ey * sinT);
        const py = snap2(cy + ex * sinT + ey * cosT);
        ctx.globalAlpha = fade * 0.94;
        ctx.fillStyle = (i + tick) % 7 === 0 ? '#ffffff' : mainCol;
        ctx.fillRect(px, py, thick, thick);
      }
    } else {
      ctx.globalAlpha = fade * 0.9;
      ctx.strokeStyle = mainCol;
      ctx.shadowColor = mainCol;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.6 * fade + 0.8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, orbRx, orbRy, tilt, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Paired opposing electrons racing along each expanding shell
    for (const phaseOff of [0, Math.PI]) {
      const ea = phaseOff + u * (6.8 + o * 1.4) + o * 1.1;
      const ex = Math.cos(ea) * orbRx;
      const ey = Math.sin(ea) * orbRy;
      const bx = cx + ex * cosT - ey * sinT;
      const by = cy + ex * sinT + ey * cosT;
      ctx.globalAlpha = fade;
      if (isPixel) {
        ctx.fillStyle = o === 1 ? COLORS.yellow : '#2be8ff';
        ctx.fillRect(snap2(bx) - 3, snap2(by) - 3, 6, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(snap2(bx) - 1, snap2(by) - 1, 2, 2);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}
