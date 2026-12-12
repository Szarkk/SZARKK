/* =========================================================================
   MAIN RENDERING PIPELINE
   ========================================================================= */

import {
  BOTNET_LOCK_DUR,
  CANNON_AUTO_FIRE_DELAY,
  CHAIN_LIGHTNING_CANNON_CHARGE_DUR,
  CHAIN_LIGHTNING_CANNON_DUAL_CHARGE_DUR,
  CHAIN_LIGHTNING_JUMP_RANGE,
  CHAIN_LIGHTNING_RANGE,
  CHAIN_LIGHTNING_SHIELD_DUR,
  COLORS,
  LOGICAL_H,
  LOGICAL_W,
  MIRAI_PALETTES,
  PLAYER_DEFAULT_Y,
  PLAYER_MIN_Y,
  PRISM_SHIELD_HP,
  TOUCH_HINT_DURATION,
  TRACTOR_BEAM_Y,
  ZERO_DAY_CHARGE_DUR
} from './config.js';
import { clamp } from './utils.js';
import { getActivePowerups } from './powerups.js';
import { renderSpriteEffects } from './animator.js';
import { getAurexSkinMeta, getEnemySkinMeta } from './skins.js';
import {
  drawBeaconShieldAura,
  drawBitRenderFx,
  drawDeathCrossLightning,
  drawElectroAtomicBlast,
  drawElectroAtomicOrb,
  drawEnemyFireDisabledSparks,
  drawForceQuitOverlay,
  drawGhostDeathFlames,
  drawGhostFirePlayerAura,
  drawGhostSmokeTrail,
  drawGlitchBlast,
  drawLightningShield,
  drawPixelAoeBlast,
  drawPixelArcWave,
  drawPixelBuffWave,
  drawPixelCannonShot,
  drawPixelChainLightning,
  drawPixelElectroAoeBlast,
  drawPixelElectroBall,
  drawPixelElectroCannonBall,
  drawPixelElectroNoseReady,
  drawPixelEnemyBullet,
  drawPixelHomingMissile,
  drawPixelPlasmaRing,
  drawPixelPlayerBullet,
  drawPixelPulsarSpark,
  drawPixelRedLaserBeam,
  drawPixelShipShockAura,
  drawPixelShrapnelParticle,
  drawPixelThreadTrail,
  drawPixelTractorBeam,
  drawPlasmaAimGuide,
  drawPlasmaArenaBorder,
  drawPlasmaShieldBubble,
  drawPlayerForcefield,
  drawPulseBeaconFx,
  drawSentryByteShield,
  renderPixelExplosions,
  renderPowerupPickupFx
} from './renderers/saturn_fx.js';
import { drawPrismShieldDissolve } from './renderers/saturn_pixel_sprites.js';
import {
  drawAurexFighter,
  drawBackground,
  drawEnemySprite,
  drawEnforcerWingSprite,
  drawFighterClone,
  drawPixelCapsule,
  drawTractorBeam
} from './sprites.js';
import {
  drawDeflectedProjectiles,
  drawPlayerWingBlades,
  drawWraithBlades,
  drawWraithTelegraphs
} from './wraith_razor.js';

const FONT_ARCADE_DISPLAY = '"Silkscreen", ui-monospace, monospace';
const FONT_ARCADE_UI = '"Silkscreen", ui-monospace, monospace';

/**
 * Word-wraps arcade banner text cleanly within maxWidth so intro & reward cards
 * expand vertically instead of clipping on left/right frame edges.
 */
function wrapBannerSegment(ctx, segment, maxWidth) {
  const trimmed = segment.trim();
  if (!trimmed) return [];
  if (ctx.measureText(trimmed).width <= maxWidth) return [trimmed];

  const words = trimmed.split(/\s+/);
  const lines = [];
  let current = '';

  const pushOversizedWord = (word) => {
    let chunk = '';
    for (const ch of word) {
      const next = chunk + ch;
      if (chunk && ctx.measureText(next).width > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = next;
      }
    }
    if (chunk) current = chunk;
  };

  for (const word of words) {
    if (!current) {
      if (ctx.measureText(word).width <= maxWidth) {
        current = word;
      } else {
        pushOversizedWord(word);
      }
    } else {
      const candidate = `${current} ${word}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = '';
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          pushOversizedWord(word);
        }
      }
    }
  }
  if (current) lines.push(current);

  // If greedy wrap produced exactly 2 unbalanced lines, balance word split cleanly near midpoint
  if (lines.length === 2 && words.length >= 3) {
    let bestSplit = -1;
    let bestDiff = Infinity;
    for (let k = 1; k < words.length; k++) {
      const left = words.slice(0, k).join(' ');
      const right = words.slice(k).join(' ');
      const lw = ctx.measureText(left).width;
      const rw = ctx.measureText(right).width;
      if (lw <= maxWidth && rw <= maxWidth) {
        const diff = Math.abs(lw - rw);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestSplit = k;
        }
      }
    }
    if (bestSplit > 0) {
      return [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')];
    }
  }

  return lines;
}

function wrapBannerLines(ctx, text, maxWidth) {
  if (!text) return [];
  const raw = String(text);
  const result = [];
  for (const para of raw.split('\n')) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    if (ctx.measureText(trimmed).width <= maxWidth) {
      result.push(trimmed);
      continue;
    }
    // Prefer splitting cleanly at " // " dividers so marquees stack symmetrically without orphan slashes
    if (trimmed.includes(' // ')) {
      const parts = trimmed.split(' // ');
      for (const part of parts) {
        result.push(...wrapBannerSegment(ctx, part, maxWidth));
      }
    } else {
      result.push(...wrapBannerSegment(ctx, trimmed, maxWidth));
    }
  }
  return result;
}

function drawMeasurementGridUnderlay(ctx) {
  ctx.save();

  // Player-centered 1F measurement grid: 1 square box (38x38px) fits the entire player,
  // built outward symmetrically from the player's exact original spawn position (240, 586)!
  const cell = 38;
  const half = cell * 0.5; // 19px
  const originX = LOGICAL_W * 0.5; // 240
  const originY = PLAYER_DEFAULT_Y; // 586
  const box0Left = originX - half; // 221
  const box0Top = originY - half;  // 567

  // 1) Highlight the player's (0, 0) Origin Cell so you always see the exact home box
  ctx.fillStyle = 'rgba(255, 212, 71, 0.08)';
  ctx.fillRect(box0Left, box0Top, cell, cell);

  // 2) Vertical grid lines tiled outward from the origin cell edges (x = 221 + k*38)
  const kMin = Math.floor((0 - box0Left) / cell);
  const kMax = Math.ceil((LOGICAL_W - box0Left) / cell);
  for (let k = kMin; k <= kMax; k++) {
    const x = box0Left + k * cell;
    if (x < 0 || x > LOGICAL_W) continue;
    const isOriginEdge = k === 0 || k === 1;
    const isMajor = !isOriginEdge && (k % 4 === 0 || (k - 1) % 4 === 0) && (Math.abs(k) === 4 || Math.abs(k - 1) === 4);
    ctx.strokeStyle = isOriginEdge
      ? 'rgba(255, 212, 71, 0.42)'
      : (isMajor ? 'rgba(0, 255, 170, 0.36)' : 'rgba(0, 246, 255, 0.2)');
    ctx.lineWidth = isOriginEdge ? 1.1 : (isMajor ? 1.05 : 0.85);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, LOGICAL_H);
    ctx.stroke();
  }

  // 3) Horizontal grid lines tiled outward from the origin cell edges (y = 567 + m*38)
  const mMin = Math.floor((0 - box0Top) / cell);
  const mMax = Math.ceil((LOGICAL_H - box0Top) / cell);
  for (let m = mMin; m <= mMax; m++) {
    const y = box0Top + m * cell;
    if (y < 0 || y > LOGICAL_H) continue;
    const isOriginEdge = m === 0 || m === 1;
    // Highlight every 4F upward from the origin box top edge (m = -4, -8, -12 -> 4F, 8F, 12F!)
    const isMajor = m < 0 && m % 4 === 0;
    ctx.strokeStyle = isOriginEdge
      ? 'rgba(255, 212, 71, 0.42)'
      : (isMajor ? 'rgba(0, 255, 170, 0.4)' : 'rgba(0, 246, 255, 0.2)');
    ctx.lineWidth = isOriginEdge ? 1.1 : (isMajor ? 1.1 : 0.85);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(LOGICAL_W, y);
    ctx.stroke();
  }

  // 4) Subtle dashed center cross-axes passing directly through the player's original spawn point (240, 586)
  ctx.strokeStyle = 'rgba(255, 212, 71, 0.22)';
  ctx.setLineDash([3, 4]);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(originX, 0);
  ctx.lineTo(originX, LOGICAL_H);
  ctx.moveTo(0, originY);
  ctx.lineTo(LOGICAL_W, originY);
  ctx.stroke();
  ctx.setLineDash([]);

  // 5) Crisp gold frame on the (0, 0) Player Origin Box + subtle corner ticks
  ctx.strokeStyle = 'rgba(255, 212, 71, 0.82)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(box0Left + 0.5, box0Top + 0.5, cell - 1, cell - 1);

  // 6) Fighter-box coordinate labels (Columns: -5..0..+5 along top; Rows: 0F..14F up left margin)
  ctx.font = `400 7.6px ${FONT_ARCADE_UI}`;
  ctx.textAlign = 'center';
  for (let col = -5; col <= 5; col++) {
    const cx = originX + col * cell;
    if (cx < 14 || cx > LOGICAL_W - 14) continue;
    ctx.fillStyle = col === 0
      ? 'rgba(255, 224, 96, 0.92)'
      : (Math.abs(col) === 4 ? 'rgba(120, 255, 205, 0.86)' : 'rgba(130, 232, 255, 0.68)');
    const label = col > 0 ? `+${col}` : `${col}`;
    ctx.fillText(label, cx, 61);
  }

  ctx.textAlign = 'left';
  for (let rowUp = 0; rowUp <= 14; rowUp++) {
    const cy = originY - rowUp * cell;
    if (cy < 66 || cy > LOGICAL_H - 8) continue;
    const isMajorRow = rowUp > 0 && rowUp % 4 === 0;
    ctx.fillStyle = rowUp === 0
      ? 'rgba(255, 224, 96, 0.92)'
      : (isMajorRow ? 'rgba(120, 255, 205, 0.9)' : 'rgba(130, 232, 255, 0.68)');
    ctx.fillText(`${rowUp}F`, 4, cy + 3);
  }

  // Subtle origin tag right below the (0, 0) home box
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 224, 96, 0.82)';
  ctx.fillText('ORIGIN (0,0)', originX, box0Top + cell + 10);

  // Compact reference legend (aligned top-right under Sandbox strip)
  ctx.fillStyle = 'rgba(2, 12, 24, 0.78)';
  ctx.fillRect(LOGICAL_W - 294, 38, 288, 15);
  ctx.fillStyle = 'rgba(180, 255, 232, 0.9)';
  ctx.textAlign = 'right';
  ctx.fillText('1 BOX=1F (38px) • ORIGIN=(0,0) • BOLT=4F (152px)', LOGICAL_W - 10, 48);
  ctx.restore();
}

function drawShipLightningRuler(ctx, game) {
  const p = game.player;
  if (!p.alive || p.capturedById) return;

  ctx.save();
  const offsets = p.dual ? [-14, 14] : [0];
  // Front 270-degree sector: from +135 deg (3*PI/4) clockwise through up (-PI/2) to +45 deg (PI/4)
  const startAng = Math.PI * 0.75;
  const endAng = Math.PI * 2.25;

  for (const ox of offsets) {
    const cx = p.x + ox;
    const cy = p.y - 6;

    // Translucent 270-degree sector fill
    ctx.fillStyle = 'rgba(255, 230, 64, 0.065)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, CHAIN_LIGHTNING_RANGE, startAng, endAng);
    ctx.closePath();
    ctx.fill();

    // Outer 270-degree boundary arc + rear blind-wedge boundary rays (+45 deg & +135 deg)
    ctx.strokeStyle = 'rgba(255, 230, 64, 0.82)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(startAng) * CHAIN_LIGHTNING_RANGE, cy + Math.sin(startAng) * CHAIN_LIGHTNING_RANGE);
    ctx.arc(cx, cy, CHAIN_LIGHTNING_RANGE, startAng, endAng);
    ctx.lineTo(cx, cy);
    ctx.stroke();

    // Concentric 1F / 2F / 3F range rings (every 38px) inside the 270-degree sector
    ctx.strokeStyle = 'rgba(255, 230, 64, 0.28)';
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 0.9;
    for (let f = 1; f <= 3; f++) {
      ctx.beginPath();
      ctx.arc(cx, cy, f * 38, startAng, endAng);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Vertical 1F..4F scale labels (only once on rightmost fighter when dual)
    if (ox === offsets[offsets.length - 1]) {
      ctx.font = `400 8px ${FONT_ARCADE_UI}`;
      ctx.fillStyle = COLORS.yellow;
      ctx.textAlign = 'center';
      for (let f = 1; f <= 4; f++) {
        const ty = cy - f * 38;
        if (ty < 12) break;
        ctx.fillText(f === 4 ? '270° • 4F (152px)' : `${f}F`, cx, ty - 3);
      }
    }

    // Ship hull comparison frame (26x28px)
    ctx.strokeStyle = 'rgba(0, 246, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 13, p.y - 15, 26, 28);
  }
  ctx.restore();
}

function drawMeasurementGridOverlay(ctx, game) {
  ctx.save();

  // Enemy Hitbox Radius circles (size comparison!) + Edge-to-Edge Chain Jump rings & pair distances
  const measured = game.enemies.filter(e => !e.isCentoid || e.isCentoidHead);
  ctx.font = `400 8px ${FONT_ARCADE_UI}`;
  ctx.textAlign = 'center';

  for (const e of measured) {
    // Hitbox radius circle
    ctx.strokeStyle = 'rgba(0, 255, 170, 0.65)';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.hitRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Radius size tag (e.g. r30 for Master, r25 for Pulsar, r16 for Drone)
    ctx.fillStyle = 'rgba(180, 255, 232, 0.9)';
    ctx.fillText(`r${e.hitRadius}`, e.x, e.y + e.hitRadius + 10);
  }

  // Show edge-to-edge Chain Jump reach (hitRadius + 200px) around enemies when <= 6 measured enemies (or dragged/closest!)
  const jumpRingTargets = measured.length <= 6
    ? measured
    : (game.sandboxDrag && game.sandboxDrag.kind === 'ENEMY' ? [game.sandboxDrag.ref] : measured.slice(0, 2));

  for (const e of jumpRingTargets) {
    ctx.strokeStyle = 'rgba(255, 198, 48, 0.34)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.hitRadius + CHAIN_LIGHTNING_JUMP_RANGE, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Live EDGE-TO-EDGE gap readouts between nearby enemy pairs (edge gap <= 240px)
  // Green = <= 200px edge gap (chains!), Red = > 200px (misses jump!)
  if (measured.length >= 2 && measured.length <= 10) {
    for (let i = 0; i < measured.length; i++) {
      for (let j = i + 1; j < measured.length; j++) {
        const a = measured[i];
        const b = measured[j];
        const centerDist = Math.hypot(b.x - a.x, b.y - a.y);
        const edgeGap = Math.max(0, centerDist - a.hitRadius - b.hitRadius);
        if (edgeGap > 240) continue;
        const inRange = edgeGap <= CHAIN_LIGHTNING_JUMP_RANGE;
        const ux = centerDist > 0.1 ? (b.x - a.x) / centerDist : 1;
        const uy = centerDist > 0.1 ? (b.y - a.y) / centerDist : 0;
        const ax = a.x + ux * a.hitRadius;
        const ay = a.y + uy * a.hitRadius;
        const bx = b.x - ux * b.hitRadius;
        const by = b.y - uy * b.hitRadius;

        ctx.strokeStyle = inRange ? 'rgba(45, 255, 122, 0.72)' : 'rgba(255, 70, 102, 0.55)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);

        const mx = (ax + bx) * 0.5;
        const my = (ay + by) * 0.5;
        const txt = `${Math.round(edgeGap)}px`;
        ctx.fillStyle = 'rgba(2, 10, 20, 0.84)';
        ctx.fillRect(mx - 17, my - 6, 34, 11);
        ctx.fillStyle = inRange ? '#6dffaa' : '#ff8ca0';
        ctx.fillText(txt, mx, my + 3);
      }
    }
  }

  ctx.restore();
}

export function renderFrame(game) {
  const ctx = game.ctx;
  ctx.save();
  ctx.imageSmoothingEnabled = game.renderMode !== 'PIXEL';

  if (game.shake > 0) {
    const mag = game.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  if (game.sandboxMode && game.sandboxHideBg) {
    ctx.fillStyle = '#02060d';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  } else {
    drawBackground(ctx, game.stars, game.nexusGridOffset, game.renderMode === 'PIXEL');
  }

  if (game.sandboxMode && game.sandboxShowGrid && game.state !== 'MENU') {
    drawMeasurementGridUnderlay(ctx);
  }

  // Formation Designer Snap Grid & Mirror X Center Axis (strictly above dodge zone!)
  if (
    game.sandboxMode &&
    game.sandbox &&
    game.state !== 'MENU' &&
    !game.sandbox.drawerOpen &&
    game.sandbox.deployMode !== 'OFF' &&
    ((game.sandbox.snapStep || 0) > 0 || game.sandbox.mirrorX)
  ) {
    ctx.save();
    const step = game.sandbox.snapStep || 0;
    const minY = 64;
    const maxY = Math.round(PLAYER_MIN_Y - 24);
    if (step > 0) {
      ctx.fillStyle = 'rgba(0, 246, 255, 0.28)';
      const startX = Math.ceil(34 / step) * step;
      const startY = Math.ceil(minY / step) * step;
      for (let gx = startX; gx <= LOGICAL_W - 34; gx += step) {
        for (let gy = startY; gy <= maxY; gy += step) {
          const isAxis = gx === LOGICAL_W * 0.5;
          ctx.fillStyle = isAxis ? 'rgba(0, 255, 170, 0.52)' : 'rgba(0, 246, 255, 0.28)';
          ctx.fillRect(gx - 1, gy - 1, 2, 2);
        }
      }
    }
    if (game.sandbox.mirrorX) {
      const cx = Math.round(LOGICAL_W * 0.5);
      ctx.strokeStyle = 'rgba(0, 255, 170, 0.48)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx, 66);
      ctx.lineTo(cx, Math.round(PLAYER_MIN_Y - 12));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  if (game.state === 'MENU') {
    for (const d of game.demoFleet) {
      drawEnemySprite(ctx, {
        type: d.type,
        x: d.x + Math.sin(game.clock * 1.1 + d.phase) * 22,
        y: d.y + Math.cos(game.clock * 1.5 + d.phase) * 8,
        hp: 3,
        maxHp: 3,
        hitFlash: 0,
        angle: 0
      }, game.clock, null, game.enemySkin);
    }
    const demoBank = Math.cos(game.clock * 1.25);
    drawAurexFighter(
      ctx,
      LOGICAL_W * 0.5 + Math.sin(game.clock * 1.25) * 82,
      LOGICAL_H - 64,
      false,
      false,
      false,
      game.clock,
      null,
      false,
      false,
      game.aurexSkin,
      { bankAxis: demoBank, thrustAxis: 0, animClip: demoBank < -0.22 ? 'bank_left' : (demoBank > 0.22 ? 'bank_right' : 'idle'), bankFrame: Math.min(3, Math.round(Math.abs(demoBank) * 3)) }
    );
    ctx.restore();
    return;
  }

  // 0) Crisp pixel-snapped Touhou Dodge Zone ceiling line (bottom 2/5ths of arena)
  ctx.save();
  const dzY = Math.round(PLAYER_MIN_Y);
  ctx.fillStyle = 'rgba(0, 246, 255, 0.24)';
  for (let dx = 12; dx < LOGICAL_W - 14; dx += 14) {
    ctx.fillRect(dx, dzY, 6, 1);
  }
  // Sharp arcade edge bracket markers [ ]
  ctx.fillStyle = 'rgba(0, 246, 255, 0.62)';
  ctx.fillRect(5, dzY - 5, 2, 11);
  ctx.fillRect(7, dzY - 5, 3, 1);
  ctx.fillRect(7, dzY + 5, 3, 1);
  ctx.fillRect(LOGICAL_W - 7, dzY - 5, 2, 11);
  ctx.fillRect(LOGICAL_W - 10, dzY - 5, 3, 1);
  ctx.fillRect(LOGICAL_W - 10, dzY + 5, 3, 1);
  ctx.restore();

  const isPixelPlayerFx = getAurexSkinMeta(game.aurexSkin).renderer !== 'ALPHA_VECTOR';
  const isPixelEnemyFx = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';

  // 1) Thread Trails + Null Thread shield durability pips (bound to active Enemy Skin!)
  for (const trail of game.threadTrails) {
    if (isPixelEnemyFx) {
      drawPixelThreadTrail(ctx, trail);
      continue;
    }
    const isNull = trail.variant === 'NULL';
    for (const seg of trail.segments) {
      const alpha = clamp(seg.life / 0.55, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      const col = trail.flashTimer > 0
        ? (isNull ? '#ff5c7c' : '#72f9ff')
        : (isNull ? COLORS.nullRed : COLORS.cyan);
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = trail.flashTimer > 0 ? 12 : 10;
      ctx.lineWidth = isNull ? 4.6 : 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      ctx.strokeStyle = isNull ? (trail.flashTimer > 0 ? '#ffc8d6' : '#ffe6ec') : '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();
      ctx.restore();
    }

    if (trail.hitsRemaining < trail.maxHits && trail.segments.length > 0) {
      const midSeg = trail.segments[Math.floor(trail.segments.length / 2)];
      const mx = (midSeg.x1 + midSeg.x2) * 0.5;
      const my = (midSeg.y1 + midSeg.y2) * 0.5 - 12;
      const pipW = isNull ? 4 : 3;
      const pipGap = isNull ? 2 : 1;
      const totalW = trail.maxHits * pipW + (trail.maxHits - 1) * pipGap;
      const startX = mx - totalW * 0.5;
      ctx.save();
      for (let p = 0; p < trail.maxHits; p++) {
        ctx.fillStyle = p < trail.hitsRemaining ? (isNull ? COLORS.nullRed : COLORS.cyan) : 'rgba(255, 255, 255, 0.18)';
        ctx.fillRect(startX + p * (pipW + pipGap), my, pipW, 3);
      }
      ctx.restore();
    }
  }

  // 2) Square Pixelated Power-Up Capsules (floating in mid-arena; shoot to break & activate)
  for (const cap of game.capsules) {
    const timeLeft = cap.maxLife - cap.age;
    const blinkHide = timeLeft < 3.0 && Math.floor(game.clock * 14) % 2 === 0;
    if (blinkHide) continue;

    // Extra radiant halo for Master 10-kill streak glowing reward capsules!
    if (cap.glowReward) {
      const rewardCol = cap.type === 'CYAN' ? COLORS.cyan : COLORS.nullRed;
      const pulse = 0.8 + Math.sin(game.clock * 10) * 0.2;
      ctx.save();
      const rg = ctx.createRadialGradient(cap.x, cap.y, 4, cap.x, cap.y, 28 * pulse);
      rg.addColorStop(0, cap.type === 'CYAN' ? 'rgba(180, 255, 255, 0.52)' : 'rgba(255, 160, 180, 0.52)');
      rg.addColorStop(0.55, cap.type === 'CYAN' ? 'rgba(0, 246, 255, 0.25)' : 'rgba(255, 30, 66, 0.25)');
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cap.x, cap.y, 28 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.shadowColor = rewardCol;
      ctx.shadowBlur = 16;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cap.x, cap.y, 21 + pulse * 3, game.clock * 4, game.clock * 4 + Math.PI * 1.4);
      ctx.stroke();
      ctx.restore();
    }

    drawPixelCapsule(ctx, cap.x, cap.y, cap.type, game.clock, cap.glowReward ? 1.18 : 1.08);

    // Corner targeting reticle showing capsule is shootable
    const col = cap.type === 'CYAN'
      ? COLORS.cyan
      : (cap.type === 'PURPLE'
        ? COLORS.purpleBright
        : (cap.type === 'YELLOW'
          ? COLORS.yellow
          : (cap.type === 'PLASMA'
            ? COLORS.centophageAcid
            : (cap.type === 'PAYLOAD'
              ? COLORS.payloadMagenta
              : (cap.type === 'BEACON'
                ? COLORS.beaconEmerald
                : (cap.type === 'FORCEFIELD'
                  ? COLORS.forcefieldIce
                  : (cap.type === 'PURGE'
                    ? '#ffffff'
                    : (cap.type === 'CIPHER'
                      ? COLORS.cipherBrightRed
                      : (cap.type === 'CLONE' ? COLORS.clonePurple : COLORS.nullRed)))))))));
    const r = 17 + Math.sin(game.clock * 6) * 2;
    const arm = 5;
    ctx.save();
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cap.x - r, cap.y - r + arm); ctx.lineTo(cap.x - r, cap.y - r); ctx.lineTo(cap.x - r + arm, cap.y - r);
    ctx.moveTo(cap.x + r - arm, cap.y - r); ctx.lineTo(cap.x + r, cap.y - r); ctx.lineTo(cap.x + r, cap.y - r + arm);
    ctx.moveTo(cap.x - r, cap.y + r - arm); ctx.lineTo(cap.x - r, cap.y + r); ctx.lineTo(cap.x - r + arm, cap.y + r);
    ctx.moveTo(cap.x + r - arm, cap.y + r); ctx.lineTo(cap.x + r, cap.y + r); ctx.lineTo(cap.x + r, cap.y + r - arm);
    ctx.stroke();
    ctx.restore();
  }

  // 3) Tractor Beam cone visual (V1 Enforcer — bound to active Enemy Skin!)
  for (const e of game.enemies) {
    if (e.state === 'BEAMING') {
      if (isPixelEnemyFx) {
        drawPixelTractorBeam(ctx, e, game.clock, game.player.capturedById === e.id);
      } else {
        drawTractorBeam(ctx, e, game.clock, game.player.capturedById === e.id);
      }
    }
  }

  // 4) Captured Fighter(s) (spins while being tractor-lifted; matches active Aurex skin!)
  const capList = (game.capturedFighters && game.capturedFighters.length > 0)
    ? game.capturedFighters
    : (game.capturedFighter ? [game.capturedFighter] : []);
  for (const cf of capList) {
    ctx.save();
    ctx.translate(Math.round(cf.x), Math.round(cf.y));
    if (cf.spin) ctx.rotate(cf.spin);
    drawAurexFighter(
      ctx,
      0,
      0,
      false,
      false,
      true,
      game.clock,
      null,
      false,
      false,
      game.aurexSkin,
      { bankAxis: 0, thrustAxis: 0, animClip: 'idle', bankFrame: 0 }
    );
    ctx.restore();
  }

  // 4b) V1 Enforcer Synergy Death AOE Enemy Buff Shockwaves (bound to Enemy Skin!)
  for (const bw of game.enemyBuffWaves) {
    if (isPixelEnemyFx) {
      drawPixelBuffWave(ctx, bw);
      continue;
    }
    const alpha = clamp(bw.life / bw.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = bw.color;
    ctx.shadowColor = bw.color;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 3.5 * alpha + 1;
    ctx.beginPath();
    ctx.arc(bw.x, bw.y, bw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = bw.color === COLORS.cyan ? 'rgba(0, 246, 255, 0.14)' : 'rgba(255, 30, 66, 0.14)';
    ctx.fill();
    ctx.restore();
  }

  // 5) Enemies + Tractor Capacitor Shield ring & fixed drop-lane telegraph during BEAM_APPROACH
  // Wraith speed-burst afterimages, ranged lock sightlines & melee blitz stop-point reticles
  drawWraithTelegraphs(ctx, game, game.clock, isPixelEnemyFx);

  // First draw subtle predatory hunt lock-lines for any Master Centophage chasing an entity!
  if (game.centoidChains && game.centoidChains.size > 0) {
    for (const chain of game.centoidChains.values()) {
      if (!chain.isCentophage || chain.chaseTargetId === null) continue;
      const head = game.enemies.find(e => e.isCentoid && e.centoidChainId === chain.chainId && e.isCentoidHead);
      const prey = game.enemies.find(e => e.id === chain.chaseTargetId && !e.isCentoid);
      if (!head || !prey) continue;
      ctx.save();
      ctx.strokeStyle = 'rgba(204, 255, 0, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(head.x, head.y);
      ctx.lineTo(prey.x, prey.y);
      ctx.stroke();
      ctx.setLineDash([]);
      // Pulsing parasitic lock ring on targeted prey
      const lockR = (prey.hitRadius || 16) + 4 + Math.sin(game.clock * 14) * 2;
      ctx.strokeStyle = COLORS.centophageAcid;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(prey.x, prey.y, lockR, game.clock * 4, game.clock * 4 + Math.PI * 1.35);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Also draw predatory hunt lock-lines for any Metamorph with downloaded Centophage powers chasing a mob!
  for (const m of game.enemies) {
    if (m.type !== 'METAMORPH' || m.state !== 'METAMORPH_CENTOID' || !m.absorbedState || !m.absorbedState.isCentophageCopy) continue;
    const tid = m.absorbedState.chaseTargetId;
    if (tid === null || tid === undefined) continue;
    const prey = game.enemies.find(e => e.id === tid && !e.isCentoid);
    if (!prey) continue;
    ctx.save();
    ctx.strokeStyle = 'rgba(204, 255, 0, 0.45)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(prey.x, prey.y);
    ctx.stroke();
    ctx.setLineDash([]);
    const lockR = (prey.hitRadius || 16) + 4 + Math.sin(game.clock * 14) * 2;
    ctx.strokeStyle = COLORS.centophageAcid;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(prey.x, prey.y, lockR, game.clock * 4, game.clock * 4 + Math.PI * 1.35);
    ctx.stroke();
    ctx.restore();
  }

  // 5b) Solo Polymorph & Mirai Legion Magnetic Corruption Tethers
  for (const dr of game.enemies) {
    if (dr.state !== 'MAGNETIZED' || !dr.magnetByPolyId) continue;
    const poly = game.enemies.find(o => o.id === dr.magnetByPolyId);
    if (!poly) continue;
    const pal = poly.miraiArchetype === 'OFFENSE'
      ? MIRAI_PALETTES.OFFENSE
      : (poly.miraiArchetype === 'DEFENSE' ? MIRAI_PALETTES.DEFENSE : MIRAI_PALETTES.SOLO);
    ctx.save();
    ctx.strokeStyle = Math.floor(game.clock * 16) % 2 === 0 ? pal.hexPoly : pal.hexBot;
    ctx.shadowColor = pal.hexPoly;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.lineDashOffset = game.clock * 54;
    ctx.beginPath();
    ctx.moveTo(poly.x, poly.y);
    ctx.lineTo(dr.x, dr.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 5c) Botnet Lock-On Sightlines & Straight Blitz Afterimage Trails
  for (const e of game.enemies) {
    if (e.type !== 'BOTNET') continue;
    const pal = e.miraiArchetype === 'OFFENSE'
      ? MIRAI_PALETTES.OFFENSE
      : (e.miraiArchetype === 'DEFENSE' ? MIRAI_PALETTES.DEFENSE : MIRAI_PALETTES.SOLO);
    if (e.state === 'BOTNET_LOCK') {
      const prog = 1 - clamp((e.blitzLockTimer || 0) / Math.max(0.05, BOTNET_LOCK_DUR), 0, 1);
      ctx.save();
      ctx.strokeStyle = pal.hexPoly;
      ctx.globalAlpha = 0.45 + prog * 0.45;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(e.blitzTargetX, e.blitzTargetY);
      ctx.stroke();
      ctx.setLineDash([]);
      // Contracting fixed-vector lock reticle (telegraphs no homing!)
      const lockR = Math.max(7, 20 - prog * 12);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(e.blitzTargetX, e.blitzTargetY, lockR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (e.state === 'BOTNET_BLITZ' && e.blitzTrail && e.blitzTrail.length > 0) {
      for (let ti = 0; ti < e.blitzTrail.length; ti++) {
        const pt = e.blitzTrail[ti];
        const frac = (ti + 1) / (e.blitzTrail.length + 1);
        ctx.save();
        ctx.globalAlpha = frac * 0.34;
        ctx.translate(Math.round(pt.x), Math.round(pt.y));
        if (pt.angle) ctx.rotate(pt.angle);
        ctx.fillStyle = ti % 2 === 0 ? pal.hexBot : pal.hexPoly;
        ctx.fillRect(-7, -7, 14, 14);
        ctx.restore();
      }
    }
  }

  // 5c2) Metamorph Brief Sniper Targeting Sightline & Diamond Reticle (0.24s before firing straight 828 px/s sniper lance!)
  for (const e of game.enemies) {
    if (e.type !== 'METAMORPH' || (e.metamorphLockTelegraph || 0) <= 0) continue;
    const prog = 1 - clamp(e.metamorphLockTelegraph / Math.max(0.05, e.metamorphLockMax || 0.24), 0, 1);
    const lx = e.metamorphLockX ?? (game.player ? game.player.x : LOGICAL_W * 0.5);
    const ly = e.metamorphLockY ?? (game.player ? game.player.y : LOGICAL_H - 60);
    const col = e.absorbedColor || COLORS.metamorphGold;
    ctx.save();
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.38 + prog * 0.52;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y + 14);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    ctx.setLineDash([]);
    const r = Math.max(8, 22 - prog * 13);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx, ly - r); ctx.lineTo(lx + r, ly); ctx.lineTo(lx, ly + r); ctx.lineTo(lx - r, ly);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // 5d) Pulse Beacon Aiming Rail, Sweeping/Anchored Orb & Expanding Pulse Rings
  drawPulseBeaconFx(ctx, game, isPixelPlayerFx);

  // 5d2) Ghost Process / Fatal.ERR lingering glitch-smoke wisps behind enemy sprites
  for (const e of game.enemies) {
    if (e.type === 'GHOST_PROCESS' && !e.ghostOffscreen) {
      drawGhostSmokeTrail(ctx, e);
    }
  }

  // Draw Centoid heads in a second pass so weak-point heads always sit cleanly on top of body segments
  const enemyAnimTime = (game.sandboxMode && game.sandboxPauseAnim) ? 0 : game.clock;
  const centoidHeads = [];
  for (const e of game.enemies) {
    if (e.isCentoid && e.isCentoidHead) {
      centoidHeads.push(e);
      continue;
    }
    if (e.state === 'BEAM_APPROACH') {
      ctx.save();
      const lx = e.beamTargetX;
      ctx.strokeStyle = 'rgba(0, 246, 255, 0.28)';
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(lx, TRACTOR_BEAM_Y);
      ctx.lineTo(lx, LOGICAL_H - 28);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(0, 255, 170, 0.45)';
      ctx.beginPath();
      ctx.ellipse(lx, LOGICAL_H - 54, 34, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if ((e.fireDisabledTimer || 0) > 0) {
      drawEnemyFireDisabledSparks(ctx, e, game.clock, isPixelEnemyFx, 'back');
    }
    drawEnemySprite(ctx, e, enemyAnimTime, null, game.enemySkin);
    if ((e.fireDisabledTimer || 0) > 0) {
      drawEnemyFireDisabledSparks(ctx, e, game.clock, isPixelEnemyFx, 'front');
    }
    if (e.state === 'BEAM_APPROACH' && e.beamShield > 0) {
      ctx.save();
      ctx.strokeStyle = COLORS.cyan;
      ctx.shadowColor = COLORS.cyan;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(e.x, e.y, 25, game.clock * 4, game.clock * 4 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  for (const head of centoidHeads) {
    if ((head.fireDisabledTimer || 0) > 0) {
      drawEnemyFireDisabledSparks(ctx, head, game.clock, isPixelEnemyFx, 'back');
    }
    drawEnemySprite(ctx, head, enemyAnimTime, null, game.enemySkin);
    if ((head.fireDisabledTimer || 0) > 0) {
      drawEnemyFireDisabledSparks(ctx, head, game.clock, isPixelEnemyFx, 'front');
    }
  }

  // 5e) Sector 06 Sentry Curved 3-Panel ByteShields (rendered cleanly in front of Sentries!)
  for (const e of game.enemies) {
    if (e.type === 'SENTRY' && (e.shieldProg || 0) > 0.02 && (e.shieldHp || 0) > 0) {
      drawSentryByteShield(ctx, e, enemyAnimTime, isPixelEnemyFx);
    }
  }

  // 6) Enforcer Wings
  for (const ew of game.enforcerWings) {
    drawEnforcerWingSprite(ctx, ew, game.enemySkin, enemyAnimTime);
  }

  // 7) Piercing Continuous Red Laser Beams (slices through enemies; blocked/refracted by Threads)
  const vibAmp = game.player.vibrateAmp || 0;
  const vibX = vibAmp > 0 ? (Math.random() - 0.5) * 2 * vibAmp : 0;
  const vibY = vibAmp > 0 ? (Math.random() - 0.5) * 2 * vibAmp : 0;

  if (game.redLaserActive && game.activeLaserBeams.length > 0 && game.player.alive && !game.player.capturedById) {
    for (const beam of game.activeLaserBeams) {
      if (isPixelPlayerFx) {
        drawPixelRedLaserBeam(ctx, beam, game.player.x, game.player.y, game.clock);
        continue;
      }
      const bx = game.player.x + beam.offsetX;
      const by1 = game.player.y - 16;
      const by2 = beam.y2;

      ctx.save();
      const pulseW = 10 + Math.sin(game.clock * 48) * 1.8;
      // Outer crimson neon bloom
      ctx.strokeStyle = 'rgba(255, 30, 66, 0.42)';
      ctx.shadowColor = COLORS.nullRed;
      ctx.shadowBlur = 22;
      ctx.lineWidth = pulseW;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(bx, by1);
      ctx.lineTo(bx, by2);
      ctx.stroke();

      // Solid neon crimson beam body
      ctx.strokeStyle = '#ff385c';
      ctx.lineWidth = 4.8;
      ctx.beginPath();
      ctx.moveTo(bx, by1);
      ctx.lineTo(bx, by2);
      ctx.stroke();

      // Razor-sharp white plasma core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(bx, by1);
      ctx.lineTo(bx, by2);
      ctx.stroke();

      // Clean muzzle glow at fighter nose
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bx, by1, 4.8, 0, Math.PI * 2);
      ctx.fill();

      // Thread stop / refraction flare (crimson on Null Thread, cyan on Flux Thread)
      if (beam.hit) {
        ctx.fillStyle = beam.hitColor || COLORS.nullRed;
        ctx.beginPath();
        ctx.arc(bx, by2, 8 + Math.sin(game.clock * 55) * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx, by2, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 8) One-time crisp white text prompt centered cleanly between the Sector Banner bottom (328) & dotted line (384)
  //    (Fades over 1.5s once the player touches anywhere below; never reappears on game restarts!)
  if (
    !game.desktopMode &&
    (game.touchHintState === 'GLOWING' || game.touchHintState === 'FADING') &&
    game.player.alive &&
    !game.player.capturedById
  ) {
    const fade = game.touchHintState === 'FADING' ? clamp(game.touchHintTimer / TOUCH_HINT_DURATION, 0, 1) : 1;
    const pulse = 0.84 + Math.sin(game.clock * 4.5) * 0.16;
    const bannerBottomY = LOGICAL_H * 0.41 + 66; // 328.4
    const promptY = (bannerBottomY + PLAYER_MIN_Y) * 0.5; // ~356 — dead center between banner & dotted line!
    ctx.save();
    ctx.globalAlpha = fade * (game.touchHintState === 'FADING' ? 0.95 : pulse);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 10px ${FONT_ARCADE_UI}`;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.72)';
    ctx.shadowBlur = 9;
    ctx.fillText('TOUCH ANYWHERE BELOW TO MOVE', LOGICAL_W * 0.5, promptY);
    ctx.restore();
  }

  // 9) Fighter Clones (hologram squadmates — tethered 0.8s left/right/back, then autonomous!)
  if (game.fighterClones && game.fighterClones.length > 0) {
    for (const cl of game.fighterClones) {
      if (!cl.detached && game.player.alive) {
        ctx.save();
        ctx.strokeStyle = 'rgba(138, 61, 255, 0.52)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.3;
        const anchorX = game.player.x + (game.player.dual ? (cl.anchorOx || 0) : 0);
        ctx.beginPath();
        ctx.moveTo(anchorX, game.player.y);
        ctx.lineTo(cl.x, cl.y);
        ctx.stroke();
        ctx.restore();
      }
      drawFighterClone(ctx, cl, game.clock, game.aurexSkin);
    }
  }

  // 9b) Player Ship (White default; power-up color when 1 active; moving RGB wave when 2+ stacked; vibration + cannon overcharge!)
  if (game.player.alive && !game.player.capturedById) {
    const aw = game.arcWaveState;
    const zd = game.zeroDayState;
    const isCannonCharging = aw.phase === 'CANNON_CHARGING';
    const hasPurpleAura = isCannonCharging || aw.phase === 'CANNON_READY' || aw.auraFade > 0;
    // Zero-Day Aurex gradient aura is active whenever Zero-Day Payload is active (READY, CHARGING, FIRED, and BONUS)!
    const activePowerups = getActivePowerups(game);
    const px = game.player.x + vibX;
    const py = game.player.y + vibY;
    const shieldFade = (game.player.lightningShieldTimer || 0) > 0
      ? clamp(game.player.lightningShieldTimer / 0.35, 0, 1)
      : 0;
    const hasShockDebuff = game.player.fireJamTimer > 0 || game.player.sparkSlowTimer > 0;
    const isJam = game.player.fireJamTimer > 0;

    // Back half of depth-sorted 3D Tesla Orbit Coils (2s Chain Lightning Shield)
    if (shieldFade > 0) {
      drawLightningShield(ctx, px, py, game.player.dual, game.clock, shieldFade, isPixelPlayerFx, 'back');
    }
    // Back half of depth-sorted 3D Gyro-Lock Bands (Player Fire-Jam / Disable)
    if (hasShockDebuff) {
      drawPixelShipShockAura(ctx, px, py, game.player.dual, isJam, game.clock, 'back', isPixelEnemyFx);
    }

    drawAurexFighter(
      ctx,
      px,
      py,
      game.player.dual,
      game.player.invulnTimer > 0,
      game.player.slowTimer > 0,
      game.clock,
      activePowerups,
      hasPurpleAura,
      isCannonCharging,
      game.aurexSkin,
      game.player
    );

    // Front half of depth-sorted 3D Tesla Orbit Coils (2s Chain Lightning Shield)
    if (shieldFade > 0) {
      drawLightningShield(ctx, px, py, game.player.dual, game.clock, shieldFade, isPixelPlayerFx, 'front');
    }

    // Electro Thunder-Nova nose charge ready glint when Electro Ball Cannon overlay charge is full (4s solo / 3s Dual)!
    const cannonChargeDur = game.player.dual ? CHAIN_LIGHTNING_CANNON_DUAL_CHARGE_DUR : CHAIN_LIGHTNING_CANNON_CHARGE_DUR;
    if ((game.player.lightningCannonCharge || 0) >= cannonChargeDur) {
      if (isPixelPlayerFx) {
        drawPixelElectroNoseReady(ctx, px, py, game.player.dual, game.clock);
      } else {
        const pulse = 0.72 + Math.sin(game.clock * 18) * 0.28;
        const offsets = game.player.dual ? [-14, 14] : [0];
        ctx.save();
        for (const ox of offsets) {
          const nx = px + ox;
          const ny = py - 19;
          ctx.strokeStyle = COLORS.yellow;
          ctx.shadowColor = COLORS.cyan;
          ctx.shadowBlur = 12;
          ctx.lineWidth = 1.6;
          const arm = 6 + pulse * 3;
          ctx.beginPath();
          ctx.moveTo(nx - arm, ny); ctx.lineTo(nx + arm, ny);
          ctx.moveTo(nx, ny - arm); ctx.lineTo(nx, ny + arm);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(nx, ny, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Front half of depth-sorted 3D Gyro-Lock Bands + White-Out Surge Glitch (Pulsar Fire Jam / Slow)
    if (hasShockDebuff) {
      drawPixelShipShockAura(ctx, px, py, game.player.dual, isJam, game.clock, 'front', isPixelEnemyFx);
    }

    // Small compact on-field Cannon Shot auto-fire timer indicator during CANNON_CHARGING (or ready prompt)
    if (isCannonCharging) {
      const ratio = clamp(aw.cannonTimer / CANNON_AUTO_FIRE_DELAY, 0, 1);
      const ix = Math.round(game.player.x);
      const iy = Math.round(Math.min(LOGICAL_H - 12, game.player.y + 24));
      const bw = 48;
      const bx = Math.round(ix - bw * 0.5);
      const fillW = Math.round(bw * ratio);
      ctx.save();
      ctx.fillStyle = '#06020e';
      ctx.fillRect(bx - 2, iy - 2, bw + 4, 8);
      ctx.fillStyle = COLORS.purpleBright;
      ctx.fillRect(bx - 1, iy - 1, bw + 2, 1);
      ctx.fillRect(bx - 1, iy + 5, bw + 2, 1);
      ctx.fillRect(bx - 1, iy, 1, 5);
      ctx.fillRect(bx + bw, iy, 1, 5);
      ctx.fillStyle = '#e89eff';
      ctx.fillRect(bx, iy, fillW, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, iy, fillW, 2);

      ctx.textAlign = 'center';
      ctx.font = `700 8px ${FONT_ARCADE_UI}`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`TAP // ${aw.cannonTimer.toFixed(1)}s`, ix, iy + 16);
      ctx.restore();
    } else if (aw.phase === 'CANNON_READY') {
      const ix = game.player.x;
      const iy = Math.min(LOGICAL_H - 8, game.player.y + 28);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `700 7.8px ${FONT_ARCADE_UI}`;
      ctx.fillStyle = COLORS.purpleBright;
      ctx.shadowColor = COLORS.purple;
      ctx.shadowBlur = 8;
      ctx.globalAlpha = 0.72 + Math.sin(game.clock * 10) * 0.28;
      ctx.fillText('2x TAP CANNON', ix, iy);
      ctx.restore();
    }

    // Zero-Day Payload on-field Charge Bar / Ready Prompt (player moves freely, cannot shoot during 4s charge!)
    if (zd && zd.phase === 'CHARGING') {
      const prog = clamp(1 - (zd.chargeTimer / Math.max(0.1, zd.chargeMax || ZERO_DAY_CHARGE_DUR)), 0, 1);
      const ix = Math.round(game.player.x);
      const iy = Math.round(Math.min(LOGICAL_H - 12, game.player.y + 24));
      const bw = 54;
      const bx = Math.round(ix - bw * 0.5);
      const fillW = Math.round(bw * prog);
      ctx.save();
      // Contracting Palette-A glitch charge ring around Aurex
      const ringR = Math.max(14, 30 - prog * 14);
      ctx.strokeStyle = Math.floor(game.clock * 14) % 2 === 0 ? COLORS.payloadMagenta : COLORS.payloadTeal;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(px, py, ringR, game.clock * 5, game.clock * 5 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#120512';
      ctx.fillRect(bx - 2, iy - 2, bw + 4, 8);
      ctx.fillStyle = COLORS.payloadMagenta;
      ctx.fillRect(bx - 1, iy - 1, bw + 2, 1);
      ctx.fillRect(bx - 1, iy + 5, bw + 2, 1);
      ctx.fillRect(bx - 1, iy, 1, 5);
      ctx.fillRect(bx + bw, iy, 1, 5);
      ctx.fillStyle = COLORS.payloadTeal;
      ctx.fillRect(bx, iy, fillW, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, iy, fillW, 2);

      ctx.textAlign = 'center';
      ctx.font = `700 7.8px ${FONT_ARCADE_UI}`;
      ctx.fillStyle = COLORS.payloadTeal;
      ctx.fillText(`ZERO-DAY ${zd.chargeTimer.toFixed(1)}s`, ix, iy + 15);
      ctx.restore();
    } else if (zd && zd.phase === 'READY') {
      const ix = game.player.x;
      const iy = Math.min(LOGICAL_H - 8, game.player.y + (aw.phase === 'CANNON_READY' ? 40 : 28));
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `700 7.6px ${FONT_ARCADE_UI}`;
      ctx.fillStyle = COLORS.payloadMagenta;
      ctx.shadowColor = COLORS.payloadMagenta;
      ctx.shadowBlur = 8;
      ctx.globalAlpha = 0.72 + Math.sin(game.clock * 10) * 0.28;
      ctx.fillText('TAP FIRE // ZERO-DAY', ix, iy);
      ctx.restore();
    }

    // Plasma Rings 360-degree Guided Aim Line + Shield Bubble while aiming/firing,
    // and smooth 0.5s fading post-fire invincibility shield (non-blinking!) right after firing!
    if (game.plasmaRingState && (game.plasmaRingState.phase === 'AIMING' || game.plasmaRingState.phase === 'FIRING')) {
      drawPlasmaAimGuide(ctx, game.player, game.plasmaRingState, game.clock, isPixelPlayerFx);
    } else if ((game.player.plasmaShieldTimer || 0) > 0) {
      const fadeRatio = clamp(game.player.plasmaShieldTimer / 0.5, 0, 1);
      drawPlasmaShieldBubble(ctx, game.player, game.clock, isPixelPlayerFx, fadeRatio);
    }

    // Pulse Beacon 1..3 HP Segmented Emerald-White Tactical Shield Aura!
    if ((game.player.beaconShield || 0) > 0) {
      drawBeaconShieldAura(ctx, game.player, game.clock, isPixelPlayerFx);
    }

    // Forcefield 10-HP 3-Panel Hard-Light Aegis (auto-materializes when idle, dematerializes before firing!)
    if (game.forcefieldState && (game.forcefieldState.prog || 0) > 0.02 && (game.forcefieldState.hp || 0) > 0) {
      drawPlayerForcefield(ctx, game.player, game.forcefieldState, game.clock, isPixelPlayerFx);
    }

    // Wing Blades (Solo: 2 bladed wings per side) / Spinning Swords (Dual: 4 clockwise giant blades)
    drawPlayerWingBlades(ctx, game, game.clock, isPixelPlayerFx);

    // Subtle 10s Obsidian Aurora burning aura after a 1st Ghost Process Fireball hit
    if ((game.player.ghostFireAuraTimer || 0) > 0) {
      drawGhostFirePlayerAura(ctx, game.player, game.clock, isPixelPlayerFx);
    }

    // Pulse Beacon on-field prompts when READY or AIMING!
    const bs = game.pulseBeaconState;
    if (bs && (bs.phase === 'READY' || bs.phase === 'AIMING')) {
      const ix = game.player.x;
      const iy = Math.min(LOGICAL_H - 8, game.player.y + ((zd && zd.phase === 'READY') ? 40 : 28));
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `700 7.6px ${FONT_ARCADE_UI}`;
      ctx.fillStyle = COLORS.beaconEmerald;
      ctx.shadowColor = COLORS.beaconEmerald;
      ctx.shadowBlur = 8;
      ctx.globalAlpha = 0.76 + Math.sin(game.clock * 10) * 0.24;
      ctx.fillText(bs.phase === 'AIMING' ? 'FIRE // PLACE BEACON' : 'TAP FIRE // BEACON', ix, iy);
      ctx.restore();
    }
  }

  // 10) Wider Purple Arc Waves (bound to active Ship Skin!)
  for (const w of game.arcWaves) {
    if (isPixelPlayerFx) {
      drawPixelArcWave(ctx, w, game.clock);
      continue;
    }
    ctx.save();
    ctx.strokeStyle = COLORS.purple;
    ctx.shadowColor = COLORS.purple;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 6.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(w.x, w.y + w.radius * 0.52, w.radius, Math.PI * 1.14, Math.PI * 1.86);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(w.x, w.y + w.radius * 0.52, w.radius - 2, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    ctx.restore();
  }

  // Purple Cannon Shots (bound to active Ship Skin!)
  for (const c of game.cannonShots) {
    if (isPixelPlayerFx) {
      drawPixelCannonShot(ctx, c, game.clock);
      continue;
    }
    ctx.save();
    if (c.trail.length > 1) {
      ctx.strokeStyle = 'rgba(196, 77, 255, 0.7)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.trail[0].x, c.trail[0].y);
      for (let k = 1; k < c.trail.length; k++) ctx.lineTo(c.trail[k].x, c.trail[k].y);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = COLORS.purple;
    ctx.shadowColor = COLORS.purple;
    ctx.shadowBlur = 22;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Large Purple AOE Explosion Shockwaves (bound to active Ship Skin!)
  for (const bl of game.aoeBlasts) {
    if (isPixelPlayerFx) {
      drawPixelAoeBlast(ctx, bl);
      continue;
    }
    const alpha = clamp(bl.life / bl.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    const grad = ctx.createRadialGradient(bl.x, bl.y, bl.radius * 0.15, bl.x, bl.y, bl.radius);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    grad.addColorStop(0.5, 'rgba(196, 77, 255, 0.36)');
    grad.addColorStop(1, 'rgba(196, 77, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bl.x, bl.y, bl.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = COLORS.purpleBright;
    ctx.shadowColor = COLORS.purple;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 4 * alpha + 1;
    ctx.beginPath();
    ctx.arc(bl.x, bl.y, bl.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 10b) Yellow Chain Lightning Arcs (bound to active Ship Skin!)
  if (game.lightningBolts && game.lightningBolts.length > 0) {
    for (const bolt of game.lightningBolts) {
      if (isPixelPlayerFx) {
        drawPixelChainLightning(ctx, bolt);
        continue;
      }
      const alpha = clamp(bolt.life / Math.max(0.01, bolt.maxLife), 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let si = 0; si < bolt.segments.length; si++) {
        const pts = bolt.segments[si];
        if (pts.length < 2) continue;
        const wScale = (bolt.branchStartIdx !== undefined && si >= bolt.branchStartIdx) ? 0.58 : 1.0;
        // Outer golden-orange electric bloom
        ctx.strokeStyle = COLORS.yellowOrange;
        ctx.shadowColor = COLORS.yellow;
        ctx.shadowBlur = 18 * wScale;
        ctx.lineWidth = (5.4 * alpha + 1.4) * wScale;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.stroke();

        // Crisp neon yellow inner arc
        ctx.strokeStyle = COLORS.yellow;
        ctx.lineWidth = (2.8 * alpha + 0.8) * wScale;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.stroke();

        // White-hot plasma core
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.3 * wScale;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 10b2) Cave Thunder-Nova Electro Ball Cannon & Implosion Overload AOE Shockwaves (Chain Lightning 4s Charge!)
  if (game.electroCannonShots && game.electroCannonShots.length > 0) {
    for (const ec of game.electroCannonShots) {
      if (isPixelPlayerFx) {
        drawPixelElectroCannonBall(ctx, ec, game.clock);
        continue;
      }
      ctx.save();
      if (ec.trail && ec.trail.length > 1) {
        for (let k = 0; k < ec.trail.length; k++) {
          const frac = (k + 1) / ec.trail.length;
          const pt = ec.trail[k];
          ctx.globalAlpha = frac * 0.38;
          ctx.strokeStyle = frac > 0.55 ? COLORS.yellow : '#2be8ff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, Math.max(3, ec.radius * (0.45 + frac * 0.45)), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // 4 rotating neon electric crescents (Yellow + Cyan + White, zero purple!)
      ctx.lineWidth = 2.2;
      for (let s = 0; s < 4; s++) {
        const a0 = game.clock * 8 + s * Math.PI * 0.5;
        const cCol = s % 2 === 0 ? COLORS.yellow : '#2be8ff';
        ctx.strokeStyle = cCol;
        ctx.shadowColor = cCol;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(ec.x, ec.y, ec.radius + 4, a0, a0 + 0.72);
        ctx.stroke();
      }
      ctx.fillStyle = '#061526';
      ctx.beginPath();
      ctx.arc(ec.x, ec.y, ec.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2be8ff';
      ctx.beginPath();
      ctx.arc(ec.x, ec.y, ec.radius - 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.yellow;
      ctx.beginPath();
      ctx.arc(ec.x, ec.y, ec.radius - 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ec.x, ec.y, Math.max(3, ec.radius - 8), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (game.electroAoeBlasts && game.electroAoeBlasts.length > 0) {
    for (const bl of game.electroAoeBlasts) {
      if (bl.variant === 'ATOMIC') {
        drawElectroAtomicBlast(ctx, bl, game.clock, isPixelPlayerFx);
        continue;
      }
      if (isPixelPlayerFx) {
        drawPixelElectroAoeBlast(ctx, bl, game.clock);
        continue;
      }
      const u = clamp(1 - bl.life / Math.max(0.01, bl.maxLife), 0, 1);
      ctx.save();
      if (u < 0.20) {
        // Implosion pinch collapse (Cyan + Yellow + White, zero purple!)
        const p = u / 0.20;
        const inR = (bl.maxRadius || 56) * 0.75 * (1 - p) + 8;
        ctx.strokeStyle = '#2be8ff';
        ctx.shadowColor = COLORS.yellow;
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, inR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, 4 + p * 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const eu = (u - 0.20) / 0.80;
        const alpha = clamp(1 - eu, 0, 1);
        const blastR = 14 + Math.pow(eu, 0.55) * ((bl.maxRadius || 56) - 10);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = COLORS.yellow;
        ctx.shadowColor = '#2be8ff';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 3.2 * alpha + 1.2;
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, blastR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#2be8ff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, Math.max(4, blastR - 8), 0, Math.PI * 2);
        ctx.stroke();
        // 8-ray sunburst spikes alternating Yellow & Cyan + White core
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2 + eu * 0.45;
          const r0 = blastR * 0.35;
          const r1 = blastR + (k % 2 === 0 ? 10 : 2);
          ctx.strokeStyle = k % 2 === 0 ? COLORS.yellow : '#2be8ff';
          ctx.beginPath();
          ctx.moveTo(bl.x + Math.cos(ang) * r0, bl.y + Math.sin(ang) * r0);
          ctx.lineTo(bl.x + Math.cos(ang) * r1, bl.y + Math.sin(ang) * r1);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // 10b2) Dual-Fighter Electro Cannon materializing atomic electro orb (0.2s wait -> 0.5s mat -> +20% atomic AoE!)
  if (game.electroAtomicOrbs && game.electroAtomicOrbs.length > 0) {
    for (const orb of game.electroAtomicOrbs) {
      drawElectroAtomicOrb(ctx, orb, game.clock, isPixelPlayerFx);
    }
  }

  // Detached Wraith ranged razor wing-blades & projectiles ricocheted by Wing Blades / Spinning Swords
  drawWraithBlades(ctx, game, game.clock, isPixelEnemyFx);
  drawDeflectedProjectiles(ctx, game, game.clock, isPixelPlayerFx);

  // 10c) Full-Screen Death Cross Lightning (copied across BOTH 32-Bit AND Alpha Test skins!)
  if (game.deathCrossLightnings && game.deathCrossLightnings.length > 0) {
    for (const cl of game.deathCrossLightnings) {
      drawDeathCrossLightning(ctx, cl, game.clock);
    }
  }

  // 10d) Piercing Ricocheting Plasma Rings (slightly larger than Pulsar electro balls; 32-Bit & Alpha Test!)
  if (game.plasmaRings && game.plasmaRings.length > 0) {
    for (const ring of game.plasmaRings) {
      if (isPixelPlayerFx) {
        drawPixelPlasmaRing(ctx, ring, game.clock);
        continue;
      }
      ctx.save();
      if (ring.trail && ring.trail.length > 1) {
        for (let k = 0; k < ring.trail.length; k += 2) {
          const frac = (k + 1) / ring.trail.length;
          ctx.globalAlpha = frac * 0.34;
          ctx.strokeStyle = k % 4 === 0 ? COLORS.centophagePurple : '#2dff7a';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(ring.trail[k].x, ring.trail[k].y, ring.radius * (0.76 + frac * 0.24), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      // Translucent dark-purple interior aura + outer purple containment + acid green plasma ring + yellow orbit sparks
      ctx.fillStyle = 'rgba(37, 23, 102, 0.24)';
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius - 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = COLORS.centophagePurple;
      ctx.shadowColor = COLORS.centophageViolet;
      ctx.shadowBlur = 16;
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#2dff7a';
      ctx.shadowColor = COLORS.centophageAcid;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius - 0.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#f2ffaa';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius - 2.2, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 3; k++) {
        const a = (ring.spin || game.clock * 8) * 1.4 + (k * Math.PI * 2) / 3;
        const sx = ring.x + Math.cos(a) * ring.radius;
        const sy = ring.y + Math.sin(a) * ring.radius;
        ctx.fillStyle = COLORS.yellow;
        ctx.shadowColor = COLORS.yellow;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 10e) Zero-Day Payload Bolts (auto-fired after 4s charge — Palette A Glitch Magenta & Signal Teal!)
  if (game.zeroDayBolts && game.zeroDayBolts.length > 0) {
    for (const bolt of game.zeroDayBolts) {
      ctx.save();
      if (bolt.trail && bolt.trail.length > 1) {
        for (let k = 0; k < bolt.trail.length; k++) {
          const frac = (k + 1) / bolt.trail.length;
          const pt = bolt.trail[k];
          ctx.globalAlpha = frac * 0.45;
          ctx.fillStyle = k % 2 === 0 ? COLORS.payloadMagenta : COLORS.payloadTeal;
          const jitter = ((k + Math.floor(game.clock * 30)) % 3 - 1) * 2;
          ctx.fillRect(Math.round(pt.x - 4 + jitter), Math.round(pt.y - 4), 8, 8);
        }
        ctx.globalAlpha = 1;
      }
      const bx = Math.round(bolt.x);
      const by = Math.round(bolt.y);
      ctx.shadowColor = COLORS.payloadMagenta;
      ctx.shadowBlur = 16;
      ctx.fillStyle = COLORS.payloadMagenta;
      ctx.fillRect(bx - 6, by - 12, 12, 22);
      ctx.fillStyle = COLORS.payloadTeal;
      ctx.fillRect(bx - 8, by - 4, 16, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 3, by - 10, 6, 16);
      ctx.restore();
    }
  }

  // 10f) Converted Friendly Virus Bullets (fired by Zero-Day infected enemies at allies — 0.5x spd, 0.5x dmg!)
  if (game.virusBullets && game.virusBullets.length > 0) {
    for (const vb of game.virusBullets) {
      const vx = Math.round(vb.x);
      const vy = Math.round(vb.y);
      const flip = Math.floor(game.clock * 22 + vx) % 2 === 0;
      ctx.save();
      ctx.fillStyle = flip ? COLORS.payloadMagenta : COLORS.payloadTeal;
      ctx.fillRect(vx - 3, vy - 3, 6, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx - 1, vy - 1, 2, 2);
      ctx.restore();
    }
  }

  // 10g) Fractured Non-Circular Glitch Explosions (Zero-Day AoE, Infected Death AoE & 4-Stage Prism Silhouette Dissolve!)
  if (game.glitchBlasts && game.glitchBlasts.length > 0) {
    const activeAurexSkin = getAurexSkinMeta(game.aurexSkin);
    for (const gb of game.glitchBlasts) {
      if (gb.variant === 'PRISM_DISSOLVE') {
        drawPrismShieldDissolve(ctx, gb, game.clock, activeAurexSkin);
      } else {
        drawGlitchBlast(ctx, gb, game.clock);
      }
    }
  }

  // 10h) Ghost Process / Fatal.ERR Glitch Flame AoE Blasts & Bit Render (Cipher) Organic X-Cross Slashes
  drawGhostDeathFlames(ctx, game.ghostFlames, game.clock, isPixelEnemyFx);
  drawBitRenderFx(ctx, game, game.clock, isPixelPlayerFx);

  // 11) Regular White, Zero-Day Glitch, Refracted Red Laser Bolts, Ricocheted Bolts, Clone Dark-Purple Bolts & Purple Player Bullets (bound to Ship Skin!)
  for (const b of game.playerBullets) {
    if (isPixelPlayerFx) {
      drawPixelPlayerBullet(ctx, b, game.clock);
      continue;
    }
    ctx.save();
    if (b.zeroDayBullet) {
      const flip = Math.floor(game.clock * 28 + b.x) % 2 === 0;
      const jit = ((Math.floor(game.clock * 36 + b.y * 0.25) % 3) - 1) * 1.5;
      ctx.strokeStyle = flip ? COLORS.payloadMagenta : COLORS.payloadTeal;
      ctx.shadowColor = COLORS.payloadMagenta;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(b.x + jit, b.y - 8);
      ctx.lineTo(b.x - jit, b.y + 8);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y - 6);
      ctx.lineTo(b.x, b.y + 6);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    if (b.ricochet) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = COLORS.yellow;
      ctx.shadowColor = COLORS.yellow;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      continue;
    }
    if (b.slowedByFlux && b.dissolveMax > 0) {
      ctx.globalAlpha = clamp(b.dissolveTimer / 0.65, 0.18, 1);
    }
    const isRedBolt = !!b.redLaserBullet;
    const isCloneBolt = !!b.cloneBolt;
    const col = isRedBolt
      ? (b.weakened ? '#ff7c92' : COLORS.nullRed)
      : (isCloneBolt
        ? '#7d38ff'
        : (b.purple
          ? (b.weakened ? '#d96bff' : COLORS.purpleBright)
          : (b.weakened ? '#ff8ea0' : '#ffffff')));
    ctx.strokeStyle = col;
    ctx.shadowColor = isRedBolt
      ? COLORS.nullRed
      : (isCloneBolt ? COLORS.clonePurple : (b.purple ? COLORS.purple : (b.weakened ? COLORS.nullRed : '#ffffff')));
    ctx.shadowBlur = isRedBolt ? 14 : (isCloneBolt ? 14 : (b.purple ? 13 : 10));
    ctx.lineWidth = isRedBolt ? 4.0 : (isCloneBolt ? 3.8 : (b.purple ? 3.4 : (b.weakened ? 2.4 : 3)));
    const halfLen = isRedBolt ? 10 : (isCloneBolt ? 11 : (b.purple ? 9 : 7));
    ctx.beginPath();
    ctx.moveTo(b.x, b.y - halfLen);
    ctx.lineTo(b.x, b.y + halfLen);
    ctx.stroke();

    if (isRedBolt || isCloneBolt) {
      ctx.strokeStyle = isCloneBolt ? '#e0cbff' : '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y - (halfLen - 2));
      ctx.lineTo(b.x, b.y + (halfLen - 2));
      ctx.stroke();
    }

    if (b.slowedByFlux) {
      const lifeRatio = b.dissolveMax > 0 ? clamp(b.dissolveTimer / b.dissolveMax, 0.25, 1) : 1;
      ctx.strokeStyle = 'rgba(0, 246, 255, 0.85)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4 + lifeRatio * 3.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Cyan Homing Missiles (bound to active Ship Skin!)
  for (const m of game.homingMissiles) {
    if (isPixelPlayerFx) {
      drawPixelHomingMissile(ctx, m, game.clock);
      continue;
    }
    ctx.save();
    // Smooth tapered glowing contrail
    const tLen = m.trail.length;
    if (tLen > 1) {
      ctx.lineCap = 'round';
      for (let k = 1; k < tLen; k++) {
        const frac = k / (tLen - 1);
        ctx.strokeStyle = frac > 0.72
          ? `rgba(210, 255, 255, ${0.25 + frac * 0.65})`
          : `rgba(0, 246, 255, ${frac * 0.65})`;
        ctx.lineWidth = 0.8 + frac * 3.2;
        ctx.beginPath();
        ctx.moveTo(m.trail[k - 1].x, m.trail[k - 1].y);
        ctx.lineTo(m.trail[k].x, m.trail[k].y);
        ctx.stroke();
      }
    }

    ctx.translate(m.x, m.y);
    ctx.rotate(m.angle + Math.PI / 2);
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 12;

    // Flickering cyan-white thruster plume at the rear nozzle
    const flameLen = 4.5 + Math.sin(game.clock * 70 + m.x) * 2.2;
    ctx.fillStyle = COLORS.cyan;
    ctx.beginPath();
    ctx.moveTo(-2.1, 5.5);
    ctx.lineTo(0, 5.5 + flameLen);
    ctx.lineTo(2.1, 5.5);
    ctx.closePath();
    ctx.fill();

    // Rear angled stabilizer fins
    ctx.fillStyle = COLORS.cyan;
    ctx.beginPath();
    ctx.moveTo(-2.2, 2.2);
    ctx.lineTo(-5.0, 5.8);
    ctx.lineTo(-2.0, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2.2, 2.2);
    ctx.lineTo(5.0, 5.8);
    ctx.lineTo(2.0, 5.2);
    ctx.closePath();
    ctx.fill();

    // Torpedo fuselage body (cylindrical rocket with curved warhead nose)
    ctx.fillStyle = '#072a42';
    ctx.strokeStyle = COLORS.cyan;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.quadraticCurveTo(2.7, -5.2, 2.5, -1.5);
    ctx.lineTo(2.4, 5.2);
    ctx.lineTo(-2.4, 5.2);
    ctx.lineTo(-2.5, -1.5);
    ctx.quadraticCurveTo(-2.7, -5.2, 0, -8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing white warhead tip & neon core band
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -8.2);
    ctx.quadraticCurveTo(1.7, -5.6, 1.6, -3.5);
    ctx.lineTo(-1.6, -3.5);
    ctx.quadraticCurveTo(-1.7, -5.6, 0, -8.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#9efcff';
    ctx.fillRect(-1.1, -1.2, 2.2, 4.4);
    ctx.restore();
  }

  // Pulsar Leaf-Falling Yellow Electro Balls (bound to active Enemy Skin!)
  if (game.electroBalls && game.electroBalls.length > 0) {
    for (const eb of game.electroBalls) {
      if (isPixelEnemyFx) {
        drawPixelElectroBall(ctx, eb, game.clock);
        continue;
      }
      ctx.save();
      ctx.translate(eb.x, eb.y);
      const pulse = 0.88 + Math.sin(game.clock * 22 + eb.phase) * 0.12;
      const r = (eb.radius || 13) * pulse;
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r + 6);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      grad.addColorStop(0.45, 'rgba(255, 230, 64, 0.85)');
      grad.addColorStop(0.78, 'rgba(255, 158, 27, 0.42)');
      grad.addColorStop(1, 'rgba(255, 158, 27, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = COLORS.yellow;
      ctx.shadowColor = COLORS.yellow;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.stroke();

      // Crackling white internal lightning filaments
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.25;
      for (let k = 0; k < 3; k++) {
        const a = game.clock * 9 + eb.phase + (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a + 0.35) * r * 0.55, Math.sin(a + 0.35) * r * 0.55);
        ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Pulsar Death Sparks (bound to active Enemy Skin!)
  if (game.pulsarSparks && game.pulsarSparks.length > 0) {
    for (const sp of game.pulsarSparks) {
      if (isPixelEnemyFx) {
        drawPixelPulsarSpark(ctx, sp);
        continue;
      }
      ctx.save();
      if (sp.trail.length > 1) {
        ctx.lineCap = 'round';
        for (let k = 1; k < sp.trail.length; k++) {
          const frac = k / (sp.trail.length - 1);
          ctx.strokeStyle = frac > 0.65
            ? `rgba(255, 255, 255, ${0.4 + frac * 0.6})`
            : `rgba(255, 230, 64, ${frac * 0.85})`;
          ctx.lineWidth = 1.2 + frac * 2.6;
          ctx.beginPath();
          ctx.moveTo(sp.trail[k - 1].x, sp.trail[k - 1].y);
          ctx.lineTo(sp.trail[k].x, sp.trail[k].y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = COLORS.yellow;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Enemy Bullets (bound to active Enemy Skin!)
  for (const eb of game.enemyBullets) {
    if (isPixelEnemyFx) {
      drawPixelEnemyBullet(ctx, eb, game.clock);
      continue;
    }
    ctx.save();
    if (eb.metamorphLock) {
      // Alpha Vector Metamorph Lock-On Seeker Lance (Flipped Solo Polymorph: Signal Teal + Glitch Magenta)
      if (eb.trail && eb.trail.length > 1) {
        ctx.strokeStyle = COLORS.payloadTeal;
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(eb.trail[0].x, eb.trail[0].y);
        for (let k = 1; k < eb.trail.length; k++) ctx.lineTo(eb.trail[k].x, eb.trail[k].y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      const ang = Math.atan2(eb.vy || 1, eb.vx || 0) - Math.PI * 0.5;
      ctx.translate(eb.x, eb.y);
      ctx.rotate(ang);
      ctx.fillStyle = '#072420';
      ctx.strokeStyle = COLORS.payloadTeal;
      ctx.shadowColor = COLORS.payloadTeal;
      ctx.shadowBlur = 11;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 11); ctx.lineTo(5, -3); ctx.lineTo(0, -8); ctx.lineTo(-5, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLORS.payloadMagenta;
      ctx.fillRect(-1.5, -4, 3, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-0.7, -3, 1.4, 9);
      ctx.restore();
      continue;
    }
    if (eb.ghostFireball) {
      const r = eb.radius || 13;
      const g = ctx.createRadialGradient(eb.x, eb.y, 2, eb.x, eb.y, r + 4);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.38, COLORS.ghostCyan);
      g.addColorStop(0.72, COLORS.ghostViolet);
      g.addColorStop(1, 'rgba(6, 8, 15, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, r + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f5f8ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    ctx.fillStyle = eb.color;
    ctx.shadowColor = eb.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(eb.x, eb.y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 12) Animated PixelLab One-Shot VFX, 32-Bit Pixel Fireballs, Subtle Power-Up Sync FX & Shrapnel
  renderSpriteEffects(ctx, game);
  renderPixelExplosions(ctx, game.pixelExplosions);
  renderPowerupPickupFx(ctx, game.powerupFx, game.player, game.clock);
  for (const pt of game.particles) {
    if (pt.isPixel) {
      drawPixelShrapnelParticle(ctx, pt);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rot);
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-pt.size * 0.5, -pt.size * 0.5, pt.size, pt.size);
    ctx.restore();
  }

  // Floating Score & Combat Popups (authentic 32-bit arcade bitmap text with crisp black outline!)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `400 10px ${FONT_ARCADE_UI}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.6;
  for (const pop of game.popups) {
    ctx.globalAlpha = clamp(pop.life / pop.maxLife, 0, 1);
    const px = Math.round(pop.x);
    const py = Math.round(pop.y);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(2, 6, 13, 0.94)';
    ctx.strokeText(pop.text, px, py);
    ctx.fillStyle = pop.color;
    ctx.shadowColor = pop.color;
    ctx.shadowBlur = 6;
    ctx.fillText(pop.text, px, py);
  }
  ctx.restore();

  // 13) Hard Mode Cyan / Red CRT Field Debuff Visual Overlay (balanced exposure for full readability)
  if (game.fieldDebuff && (game.fieldDebuff.indefinite || game.fieldDebuff.timer > 0)) {
    const fd = game.fieldDebuff;
    const isCyanField = fd.type === 'CYAN';
    const fadeOut = fd.indefinite ? 1 : clamp(fd.timer / 0.6, 0, 1);
    const flicker = 0.86 + Math.sin(game.clock * 34) * 0.08 + Math.cos(game.clock * 15) * 0.04;
    const intensity = fadeOut * flicker;

    ctx.save();
    // Balanced phosphor screen tint + CRT edge vignette (keeps center playfield crisp)
    const vig = ctx.createRadialGradient(
      LOGICAL_W * 0.5, LOGICAL_H * 0.5, LOGICAL_W * 0.22,
      LOGICAL_W * 0.5, LOGICAL_H * 0.5, LOGICAL_H * 0.65
    );
    if (isCyanField) {
      vig.addColorStop(0, `rgba(0, 165, 255, ${0.035 * intensity})`);
      vig.addColorStop(0.65, `rgba(0, 120, 255, ${0.11 * intensity})`);
      vig.addColorStop(1, `rgba(0, 246, 255, ${0.26 * intensity})`);
    } else {
      vig.addColorStop(0, `rgba(255, 24, 58, ${0.04 * intensity})`);
      vig.addColorStop(0.65, `rgba(210, 10, 40, ${0.12 * intensity})`);
      vig.addColorStop(1, `rgba(255, 30, 66, ${0.28 * intensity})`);
    }
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle animated CRT scanlines
    ctx.fillStyle = isCyanField
      ? `rgba(0, 225, 255, ${0.065 * intensity})`
      : `rgba(255, 35, 72, ${0.07 * intensity})`;
    const scanOffset = Math.floor((game.clock * 42) % 6);
    for (let sy = scanOffset; sy < LOGICAL_H; sy += 6) {
      ctx.fillRect(0, sy, LOGICAL_W, 1.5);
    }

    // Soft rolling CRT interference bar
    const rollY = ((game.clock * 165) % (LOGICAL_H + 80)) - 40;
    const rollGrad = ctx.createLinearGradient(0, rollY - 22, 0, rollY + 22);
    const barRgb = isCyanField ? '0, 246, 255' : '255, 30, 66';
    rollGrad.addColorStop(0, `rgba(${barRgb}, 0)`);
    rollGrad.addColorStop(0.5, `rgba(${barRgb}, ${0.11 * intensity})`);
    rollGrad.addColorStop(1, `rgba(${barRgb}, 0)`);
    ctx.fillStyle = rollGrad;
    ctx.fillRect(0, rollY - 22, LOGICAL_W, 44);

    // Pulsing CRT border frame
    ctx.strokeStyle = isCyanField ? COLORS.cyan : COLORS.nullRed;
    ctx.shadowColor = isCyanField ? COLORS.cyan : COLORS.nullRed;
    ctx.shadowBlur = 12;
    ctx.globalAlpha = 0.54 * intensity;
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, LOGICAL_W - 3, LOGICAL_H - 3);
    ctx.restore();
  }

  // 13a) Force Quit (Purge Capsule) 1s Zone Alternation Selector & 2.6s Obsidian Aurora Glitch Field!
  drawForceQuitOverlay(ctx, game, game.clock);

  // 13b) Glowing Green + Dark Purple + Yellow Arena Containment Border (Plasma Rings 8s timer!)
  if (game.plasmaRingState && game.plasmaRingState.borderActive) {
    drawPlasmaArenaBorder(ctx, game.plasmaRingState, game.clock, isPixelPlayerFx, !!game.sandboxMode);
  }

  // 13c) Challenge Extra Round 20s Serpent Escape Countdown Pill
  if (
    game.isChallengeStage &&
    game.sectorPhase === 'CHALLENGE' &&
    (game.challengeSerpentTimer > 0 || game.challengeSerpentEscaping)
  ) {
    ctx.save();
    const hasPlasmaPill = !!(game.plasmaRingState && game.plasmaRingState.borderActive);
    const pillY = hasPlasmaPill ? 29 : 10;
    const pillW = 178;
    const pillX = Math.round(LOGICAL_W * 0.5 - pillW * 0.5);
    const left = Math.max(0, game.challengeSerpentTimer || 0);
    const maxT = Math.max(1, game.challengeSerpentMax || 20);
    const ratio = clamp(left / maxT, 0, 1);
    const escaping = !!game.challengeSerpentEscaping;
    const critical = escaping || left < 4.0;
    const warning = !critical && left < 8.0;
    const col = critical ? COLORS.nullRed : (warning ? COLORS.amber : COLORS.centoidGreen);
    const blink = critical ? (0.58 + 0.42 * Math.abs(Math.sin(game.clock * 16))) : 1;

    ctx.globalAlpha = 0.94 * blink;
    ctx.fillStyle = 'rgba(6, 12, 24, 0.9)';
    ctx.fillRect(pillX, pillY, pillW, 17);
    ctx.fillStyle = col;
    ctx.fillRect(pillX, pillY, pillW, 1);
    ctx.fillRect(pillX, pillY, 3, 17);
    ctx.fillRect(pillX + pillW - 3, pillY, 3, 17);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(pillX + 3, pillY + 14, pillW - 6, 2);
    if (!escaping) {
      ctx.fillStyle = col;
      ctx.fillRect(pillX + 3, pillY + 14, Math.round((pillW - 6) * ratio), 2);
    }
    ctx.font = `400 8px ${FONT_ARCADE_UI}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = critical ? '#ffd2dc' : (warning ? '#ffe49e' : '#c4ffd8');
    ctx.fillText(
      escaping ? 'SERPENTS ESCAPING!' : `SERPENTS ESCAPE // ${left.toFixed(1)}s`,
      LOGICAL_W * 0.5,
      pillY + 10
    );
    ctx.restore();
  }

  // Sandbox Measurement Grid live overlay (enemy hitboxes & edge-to-edge jump distances — NO ship yellow ruler!)
  if (game.sandboxMode && game.sandboxShowGrid) {
    drawMeasurementGridOverlay(ctx, game);
  }

  // Standalone Toggleable Ship Chain Lightning Ruler (RULER button between PWR and CLR PWR!)
  if (game.sandboxMode && game.sandboxShowRuler) {
    drawShipLightningRuler(ctx, game);
  }

  // Formation Designer Multi-Selection Brackets & Marquee Box (top hint banner removed for clean canvas!)
  if (game.sandboxMode && game.sandbox && game.sandbox.deployMode !== 'OFF' && !game.sandbox.drawerOpen) {
    const sel = game.sandbox.selectedKeys;
    if (sel instanceof Set && sel.size > 0) {
      ctx.save();
      const pulse = 1 + Math.sin(game.clock * 7) * 1.5;
      const drawSelBracket = (cx, cy, r, col) => {
        const half = Math.round(r + 5 + pulse);
        const arm = Math.max(5, Math.round(half * 0.38));
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.8;
        ctx.shadowColor = col;
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.moveTo(cx - half, cy - half + arm); ctx.lineTo(cx - half, cy - half); ctx.lineTo(cx - half + arm, cy - half);
        ctx.moveTo(cx + half - arm, cy - half); ctx.lineTo(cx + half, cy - half); ctx.lineTo(cx + half, cy - half + arm);
        ctx.moveTo(cx - half, cy + half - arm); ctx.lineTo(cx - half, cy + half); ctx.lineTo(cx - half + arm, cy + half);
        ctx.moveTo(cx + half - arm, cy + half); ctx.lineTo(cx + half, cy + half); ctx.lineTo(cx + half, cy + half - arm);
        ctx.stroke();
      };
      if (game.miraiLegions) {
        for (const leg of game.miraiLegions.values()) {
          if (leg && sel.has(`L:${leg.id}`)) {
            drawSelBracket(leg.x, leg.y, 32, COLORS.gold);
          }
        }
      }
      for (const e of game.enemies) {
        if (!e || e.miraiLegionId) continue;
        if (e.isCentoid) {
          if (e.isCentoidHead && sel.has(`C:${e.centoidChainId}`)) {
            drawSelBracket(e.x, e.y, e.hitRadius + 2, COLORS.gold);
          }
        } else if (sel.has(`E:${e.id}`)) {
          drawSelBracket(e.x, e.y, e.hitRadius, COLORS.gold);
        }
      }
      ctx.restore();
    }

    const box = game.sandboxSelectBox;
    if (box && Math.hypot(box.x1 - box.x0, box.y1 - box.y0) > 6) {
      const bx = Math.min(box.x0, box.x1);
      const by = Math.min(box.y0, box.y1);
      const bw = Math.abs(box.x1 - box.x0);
      const bh = Math.abs(box.y1 - box.y0);
      ctx.save();
      ctx.fillStyle = 'rgba(0, 246, 255, 0.14)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = COLORS.cyan;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // Sector / Challenge / Extra Round / Reward Banner (32-bit Sega Saturn double-rail arcade marquee!)
  if (
    game.sectorPhase === 'BANNER' ||
    game.sectorPhase === 'CHALLENGE_BANNER' ||
    game.sectorPhase === 'CHALLENGE_REWARD' ||
    game.sectorPhase === 'CLEARED'
  ) {
    ctx.save();
    const maxTextW = LOGICAL_W - 48; // 432px safe inner width (24px clear margin inside 480px frame)
    const titleFont = `400 17px ${FONT_ARCADE_DISPLAY}`;
    const subFont = `400 10px ${FONT_ARCADE_UI}`;
    const noteFont = `400 9.5px ${FONT_ARCADE_UI}`;
    const titleLineH = 21;
    const subLineH = 14;
    const noteLineH = 14;

    ctx.font = titleFont;
    const titleLines = wrapBannerLines(ctx, game.bannerTitle, maxTextW);
    ctx.font = subFont;
    const subLines = game.bannerSub ? wrapBannerLines(ctx, game.bannerSub, maxTextW) : [];
    ctx.font = noteFont;
    const noteLines = game.bannerNote ? wrapBannerLines(ctx, game.bannerNote, maxTextW) : [];

    const topPad = 14;
    const botPad = 14;
    const titleBlockH = Math.max(1, titleLines.length) * titleLineH;
    const subGap = subLines.length > 0 ? 7 : 0;
    const subBlockH = subLines.length * subLineH;
    const noteGap = noteLines.length > 0 ? 7 : 0;
    const noteBlockH = noteLines.length * noteLineH;
    const contentH = titleBlockH + subGap + subBlockH + noteGap + noteBlockH;
    const banH = Math.max(68, Math.ceil(topPad + contentH + botPad));
    const centerY = Math.round(LOGICAL_H * 0.41 + 34);
    const topY = clamp(Math.round(centerY - banH * 0.5), 74, PLAYER_MIN_Y - banH - 14);

    // Dark CRT backing + subtle horizontal arcade scanlines
    ctx.fillStyle = 'rgba(2, 8, 20, 0.92)';
    ctx.fillRect(0, topY, LOGICAL_W, banH);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
    for (let sy = topY + 2; sy < topY + banH - 2; sy += 3) {
      ctx.fillRect(0, sy, LOGICAL_W, 1);
    }

    // Crisp outer 2px neon rails + inner 1px specular highlight rails + pixel corner brackets
    ctx.fillStyle = game.bannerColor;
    ctx.fillRect(0, topY, LOGICAL_W, 2);
    ctx.fillRect(0, topY + banH - 2, LOGICAL_W, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.fillRect(0, topY + 4, LOGICAL_W, 1);
    ctx.fillRect(0, topY + banH - 5, LOGICAL_W, 1);

    // Left & right arcade bezel corner pips
    ctx.fillStyle = game.bannerColor;
    ctx.fillRect(6, topY + 7, 4, 4);
    ctx.fillRect(LOGICAL_W - 10, topY + 7, 4, 4);
    ctx.fillRect(6, topY + banH - 11, 4, 4);
    ctx.fillRect(LOGICAL_W - 10, topY + banH - 11, 4, 4);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    let cursorY = topY + Math.round((banH - contentH) * 0.5);

    // Multi-line 32-bit arcade vertical metallic title
    ctx.font = titleFont;
    for (let i = 0; i < titleLines.length; i++) {
      const lineY = cursorY + i * titleLineH + titleLineH * 0.5;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#02060d';
      ctx.shadowBlur = 0;
      ctx.strokeText(titleLines[i], LOGICAL_W * 0.5, lineY);

      const titleGrad = ctx.createLinearGradient(0, lineY - 8, 0, lineY + 8);
      titleGrad.addColorStop(0, '#ffffff');
      titleGrad.addColorStop(0.55, '#e8fbff');
      titleGrad.addColorStop(1, game.bannerColor);
      ctx.fillStyle = titleGrad;
      ctx.shadowColor = game.bannerColor;
      ctx.shadowBlur = 10;
      ctx.fillText(titleLines[i], LOGICAL_W * 0.5, lineY);
    }
    cursorY += titleBlockH;

    if (subLines.length > 0) {
      cursorY += subGap;
      ctx.font = subFont;
      for (let i = 0; i < subLines.length; i++) {
        const lineY = cursorY + i * subLineH + subLineH * 0.5;
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#02060d';
        ctx.shadowBlur = 0;
        ctx.strokeText(subLines[i], LOGICAL_W * 0.5, lineY);
        ctx.fillStyle = game.bannerColor;
        ctx.shadowColor = game.bannerColor;
        ctx.shadowBlur = 5;
        ctx.fillText(subLines[i], LOGICAL_W * 0.5, lineY);
      }
      cursorY += subBlockH;
    }

    if (noteLines.length > 0) {
      cursorY += noteGap;
      const noteCol = game.bannerNoteColor || game.bannerColor;
      ctx.font = noteFont;
      for (let i = 0; i < noteLines.length; i++) {
        const lineY = cursorY + i * noteLineH + noteLineH * 0.5;
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#02060d';
        ctx.shadowBlur = 0;
        ctx.strokeText(noteLines[i], LOGICAL_W * 0.5, lineY);
        ctx.fillStyle = noteCol;
        ctx.shadowColor = noteCol;
        ctx.shadowBlur = 6;
        ctx.fillText(noteLines[i], LOGICAL_W * 0.5, lineY);
      }
    }
    ctx.restore();
  }

  ctx.restore();
}
