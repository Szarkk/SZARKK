/* =========================================================================
   SZARKK — WRAITH (SECTOR 05+ ELITE) & RAZOR CAPSULE (WING BLADES)
   - Wraith: Fastest enemy in the Nexus (600 px/s; slows to 255 px/s while
     ranged blades are detached). Every 3.0s rolls 50% to perform either:
       * RANGED: Detaches 4 of 6 bladed wings either simultaneously (tight
         aim fan around the player) or in a rapid consecutive L->R / R->L
         sweep. 6.0s cooldown to regrow. Detached blades block Homing Missiles.
       * MELEE: Swoops near Aurex spinning all 6 wings like a helicopter rotor
         (rapidly shreds shields, deflects Plasma Rings) and performs 3 short-
         range moderate-speed blitzes that stop on their target point before
         retargeting. 6.0s cooldown starts AFTER returning to formation.
   - Razor Capsule:
       * Solo ("WING BLADES"): 2 bladed wings per side (4 total); deflects
         incoming enemy projectiles and slices touching foes for 1 dmg every
         0.2s. 20 shared total uses OR 16.0s duration.
       * Dual Fighter ("SPINNING SWORDS"): 4 giant clockwise-spinning sword
         wings dealing 2 dmg per slice; each sword holds 5 uses before
         shattering OR 16.0s duration. Seamless conversion on Solo <-> Dual.
       * Both forms count as active shields and are wiped by FATAL.ERR contact.
   ========================================================================= */

import {
  COLORS,
  LOGICAL_H,
  LOGICAL_W,
  PLAYER_MAX_Y,
  PLAYER_MIN_Y,
  POWERUP_MAX_ENERGY,
  SENTRY_SHIELD_HALF_W,
  WING_BLADES_DUAL_COUNT,
  WING_BLADES_DUAL_DMG,
  WING_BLADES_DUAL_USES_EACH,
  WING_BLADES_DURATION,
  WING_BLADES_HIT_INTERVAL,
  WING_BLADES_SOLO_DMG,
  WING_BLADES_SOLO_USES,
  WING_BLADES_SPIN_SPEED,
  WRAITH_ATTACK_CHANCE,
  WRAITH_ATTACK_INTERVAL,
  WRAITH_BLADE_COUNT,
  WRAITH_BLADE_LOCK_DUR,
  WRAITH_BLADE_SPEED,
  WRAITH_BLADE_SWEEP_STAGGER,
  WRAITH_FAST_SPEED,
  WRAITH_MELEE_BLITZ_COUNT,
  WRAITH_MELEE_BLITZ_RANGE,
  WRAITH_MELEE_BLITZ_SPEED,
  WRAITH_RANGED_COOLDOWN,
  WRAITH_SLOW_SPEED
} from './config.js';
import { clamp, distToSeg } from './utils.js';

// Mount offsets for Wraith's 4 outer detachable blades: L-outer, L-inner, R-inner, R-outer
const WRAITH_MOUNT_OFFSETS = [
  { ox: -25, oy: -6, side: -1 },
  { ox: -15, oy: 4,  side: -1 },
  { ox: 15,  oy: 4,  side: 1 },
  { ox: 25,  oy: -6, side: 1 }
];

const WRAITH_SALVO_SPREAD = [-0.125, -0.042, 0.042, 0.125];
const WRAITH_SWEEP_SPREAD = [-0.095, -0.032, 0.032, 0.095];

/* -------------------------------------------------------------------------
   1. WRAITH HELPERS & STATE INITIALIZATION
   ------------------------------------------------------------------------- */
export function initWraithFields(e) {
  e.wraithBladesLeft = WRAITH_BLADE_COUNT;
  e.wraithBladeMask = [true, true, true, true];
  e.wraithAttackTimer = 2.0 + Math.random() * 1.2;
  e.wraithCooldown = 0;
  e.wraithPostMeleeCdPending = false;
  e.wraithBladesRegrowing = false;
  e.wraithRegrowFlash = 0;
  e.wraithDartTimer = 1.4 + Math.random() * 1.6;
  e.wraithDartOffsetX = 0;
  e.wraithDartOffsetY = 0;
  e.wraithDartStartX = 0;
  e.wraithDartStartY = 0;
  e.wraithDartTargetX = 0;
  e.wraithDartTargetY = 0;
  e.wraithDartT = 1;
  e.wraithDartDur = 0.25;
  e.wraithAfterimages = [];
  e.wraithRangedState = null;
  e.wraithMeleeState = null;
  e.wraithSpinning = false;
  e.wraithSpinAngle = 0;
}

export function getWraithMoveSpeed(e) {
  if (!e) return WRAITH_FAST_SPEED;
  return (e.wraithBladesLeft ?? WRAITH_BLADE_COUNT) < WRAITH_BLADE_COUNT
    ? WRAITH_SLOW_SPEED
    : WRAITH_FAST_SPEED;
}

export function isWraithSpinningMelee(e) {
  return !!(e && e.type === 'WRAITH' && e.wraithSpinning && e.state === 'WRAITH_MELEE');
}

function pushAfterimage(e, spinning = false) {
  if (!e.wraithAfterimages) e.wraithAfterimages = [];
  e.wraithAfterimages.push({
    x: e.x,
    y: e.y,
    life: spinning ? 0.16 : 0.22,
    maxLife: spinning ? 0.16 : 0.22,
    spinning,
    bladesLeft: e.wraithBladesLeft ?? WRAITH_BLADE_COUNT
  });
  if (e.wraithAfterimages.length > 7) e.wraithAfterimages.shift();
}

function tickAfterimages(e, dt) {
  if (!e.wraithAfterimages || e.wraithAfterimages.length === 0) return;
  for (let i = e.wraithAfterimages.length - 1; i >= 0; i--) {
    e.wraithAfterimages[i].life -= dt;
    if (e.wraithAfterimages[i].life <= 0) e.wraithAfterimages.splice(i, 1);
  }
}

function spawnDetachedWraithBlade(game, e, mountIdx, aimAngle, spdMult) {
  const m = WRAITH_MOUNT_OFFSETS[mountIdx] || WRAITH_MOUNT_OFFSETS[0];
  const bx = e.x + m.ox;
  const by = e.y + m.oy;
  const speed = WRAITH_BLADE_SPEED * Math.max(0.85, Math.min(1.35, spdMult));
  if (!game.wraithBlades) game.wraithBlades = [];
  game.wraithBlades.push({
    x: bx,
    y: by,
    vx: Math.cos(aimAngle) * speed,
    vy: Math.sin(aimAngle) * speed,
    angle: aimAngle,
    side: m.side,
    radius: 9,
    age: 0,
    maxAge: 4.5,
    ownerId: e.id,
    trail: []
  });
  if (e.wraithBladeMask && e.wraithBladeMask[mountIdx]) {
    e.wraithBladeMask[mountIdx] = false;
  }
  e.wraithBladesLeft = Math.max(2, (e.wraithBladesLeft ?? WRAITH_BLADE_COUNT) - 1);
}

function startWraithRanged(game, e, hooks) {
  const px = game.player ? game.player.x : LOGICAL_W * 0.5;
  const py = game.player ? game.player.y : LOGICAL_H * 0.8;
  const mode = Math.random() < 0.5 ? 'SALVO' : 'SWEEP';
  const sweepDir = Math.random() < 0.5 ? 1 : -1;
  const order = sweepDir > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0];
  e.state = 'WRAITH_RANGED';
  e.wraithSpinning = false;
  e.wraithRangedState = {
    mode,
    sweepDir,
    order,
    timer: WRAITH_BLADE_LOCK_DUR,
    shotIdx: 0,
    aimX: px,
    aimY: py
  };
  if (hooks.spawnBurst) hooks.spawnBurst(game, e.x, e.y, COLORS.wraithBright, 7, 110);
  if (game.synth && game.synth.playWraithDart) game.synth.playWraithDart();
}

function startWraithMelee(game, e, hooks) {
  const px = game.player ? game.player.x : LOGICAL_W * 0.5;
  const py = game.player ? game.player.y : LOGICAL_H * 0.8;
  const approachX = clamp(px + (e.x < px ? -28 : 28), 44, LOGICAL_W - 44);
  const approachY = clamp(py - 98, PLAYER_MIN_Y - 78, PLAYER_MAX_Y - 96);
  e.state = 'WRAITH_MELEE';
  e.wraithSpinning = true;
  e.wraithMeleeState = {
    phase: 'APPROACH',
    blitzIndex: 0,
    timer: 0,
    tx: approachX,
    ty: approachY,
    afterimageAcc: 0,
    spinSfxAcc: 0
  };
  if (hooks.spawnBurst) hooks.spawnBurst(game, e.x, e.y, COLORS.wraithChrome, 10, 145);
  if (game.synth && game.synth.playWraithSpin) game.synth.playWraithSpin();
}

function finishWraithMeleeToReturn(e) {
  e.wraithSpinning = false;
  e.wraithMeleeState = null;
  e.wraithPostMeleeCdPending = true;
  e.wraithDartOffsetX = 0;
  e.wraithDartOffsetY = 0;
  e.state = 'RETURNING';
}

/* -------------------------------------------------------------------------
   2. WRAITH PER-FRAME UPDATE (FORMATION, DART, RANGED, MELEE)
   ------------------------------------------------------------------------- */
export function updateWraith(game, e, dt, spdMult, infected, targetPos, hooks) {
  if (e.wraithBladesLeft === undefined) initWraithFields(e);
  if (e.wraithRegrowFlash > 0) e.wraithRegrowFlash = Math.max(0, e.wraithRegrowFlash - dt);
  tickAfterimages(e, dt);

  const sandboxIdle = !!game.sandboxIdle;
  const canAct = !sandboxIdle && !infected && game.sectorPhase === 'COMBAT';
  const moveSpd = getWraithMoveSpeed(e) * spdMult;
  const hasAllBlades = e.wraithBladesLeft >= WRAITH_BLADE_COUNT;

  // Tick post-attack / blade-regrow cooldown while holding formation or darting
  if ((e.state === 'FORMATION' || e.state === 'WRAITH_DART') && e.wraithCooldown > 0 && canAct) {
    e.wraithCooldown = Math.max(0, e.wraithCooldown - dt);
    if (e.wraithCooldown <= 0) {
      if (e.wraithBladesRegrowing) {
        e.wraithBladesLeft = WRAITH_BLADE_COUNT;
        e.wraithBladeMask = [true, true, true, true];
        e.wraithBladesRegrowing = false;
        e.wraithRegrowFlash = 0.48;
        if (hooks.spawnBurst) hooks.spawnBurst(game, e.x, e.y, COLORS.wraithBright, 12, 130);
        if (game.synth && game.synth.playWraithBladeRegrow) game.synth.playWraithBladeRegrow();
      }
      e.wraithAttackTimer = WRAITH_ATTACK_INTERVAL;
    }
  }

  // If disabled mid-attack (e.g. Chain Lightning), safely break off back to formation
  if ((e.fireDisabledTimer || 0) > 0 && (e.state === 'WRAITH_RANGED' || e.state === 'WRAITH_MELEE')) {
    if (e.state === 'WRAITH_RANGED' && e.wraithBladesLeft < WRAITH_BLADE_COUNT) {
      e.wraithBladesRegrowing = true;
      e.wraithCooldown = WRAITH_RANGED_COOLDOWN;
    }
    e.wraithRangedState = null;
    if (e.state === 'WRAITH_MELEE') {
      finishWraithMeleeToReturn(e);
    } else {
      e.state = 'FORMATION';
    }
    return;
  }

  // ---- FORMATION & OCCASIONAL HIGH-SPEED DART REPOSITION ----
  if (e.state === 'FORMATION' || e.state === 'WRAITH_DART') {
    const baseX = targetPos ? targetPos.x : e.homeX;
    const baseY = targetPos ? targetPos.y : e.homeY;

    if (sandboxIdle) {
      e.wraithDartOffsetX = 0;
      e.wraithDartOffsetY = 0;
      e.state = 'FORMATION';
      e.x = baseX;
      e.y = baseY;
      e.angle = 0;
      return;
    }

    if (e.state === 'FORMATION') {
      const wantX = clamp(baseX + (e.wraithDartOffsetX || 0), 34, LOGICAL_W - 34);
      const wantY = clamp(baseY + (e.wraithDartOffsetY || 0), 54, PLAYER_MIN_Y - 58);
      const dx = wantX - e.x;
      const dy = wantY - e.y;
      const d = Math.hypot(dx, dy);
      const step = moveSpd * dt;
      if (d <= step || d < 1) {
        e.x = wantX;
        e.y = wantY;
      } else {
        e.x += (dx / d) * step;
        e.y += (dy / d) * step;
      }
      e.angle = clamp(dx * 0.015, -0.35, 0.35);

      if (canAct && !(e.fireDisabledTimer > 0)) {
        e.wraithDartTimer -= dt;
        if (e.wraithDartTimer <= 0) {
          e.wraithDartTimer = (hasAllBlades ? 1.85 : 2.75) + Math.random() * 1.75;
          const spanX = hasAllBlades ? 132 : 76;
          const spanY = hasAllBlades ? 46 : 26;
          const nextX = clamp(baseX + (Math.random() * 2 - 1) * spanX, 36, LOGICAL_W - 36);
          const nextY = clamp(baseY + (Math.random() * 2 - 1) * spanY, 56, PLAYER_MIN_Y - 62);
          const dist = Math.hypot(nextX - e.x, nextY - e.y);
          if (dist > 28) {
            e.state = 'WRAITH_DART';
            e.wraithDartStartX = e.x;
            e.wraithDartStartY = e.y;
            e.wraithDartTargetX = nextX;
            e.wraithDartTargetY = nextY;
            e.wraithDartOffsetX = nextX - baseX;
            e.wraithDartOffsetY = nextY - baseY;
            e.wraithDartDur = Math.max(0.11, dist / Math.max(120, moveSpd));
            e.wraithDartT = 0;
            e.wraithAfterimageAcc = 0;
            if (hasAllBlades && game.synth && game.synth.playWraithDart) {
              game.synth.playWraithDart();
            }
          }
        }
      }
    } else {
      // WRAITH_DART
      e.wraithDartT += dt / Math.max(0.08, e.wraithDartDur || 0.2);
      const raw = clamp(e.wraithDartT, 0, 1);
      // Crisp ease-out quad so 600 px/s bursts snap sharply like a dragonfly
      const ease = 1 - (1 - raw) * (1 - raw);
      const prevX = e.x;
      e.x = e.wraithDartStartX + (e.wraithDartTargetX - e.wraithDartStartX) * ease;
      e.y = e.wraithDartStartY + (e.wraithDartTargetY - e.wraithDartStartY) * ease;
      e.angle = clamp((e.x - prevX) * 0.06, -0.45, 0.45);
      if (hasAllBlades) {
        e.wraithAfterimageAcc = (e.wraithAfterimageAcc || 0) + dt;
        if (e.wraithAfterimageAcc >= 0.03) {
          e.wraithAfterimageAcc = 0;
          pushAfterimage(e, false);
        }
      }
      if (raw >= 1) {
        e.x = e.wraithDartTargetX;
        e.y = e.wraithDartTargetY;
        e.angle = 0;
        e.state = 'FORMATION';
      }
    }

    // Attack decision: every 3.0s roll 50% chance to launch Ranged or Melee (when blades are ready)
    if (
      canAct &&
      !(e.fireDisabledTimer > 0) &&
      e.wraithCooldown <= 0 &&
      hasAllBlades &&
      game.player &&
      game.player.alive &&
      !game.player.capturedById
    ) {
      e.wraithAttackTimer -= dt;
      if (e.wraithAttackTimer <= 0) {
        e.wraithAttackTimer = WRAITH_ATTACK_INTERVAL;
        if (Math.random() < WRAITH_ATTACK_CHANCE) {
          if (Math.random() < 0.5) {
            startWraithRanged(game, e, hooks);
          } else {
            startWraithMelee(game, e, hooks);
          }
        }
      }
    }
    return;
  }

  // ---- RANGED BLADE BARRAGE ----
  if (e.state === 'WRAITH_RANGED') {
    const rs = e.wraithRangedState;
    if (!rs) {
      e.state = 'FORMATION';
      return;
    }
    if (game.player && game.player.alive && rs.shotIdx === 0) {
      // Smoothly track aim target during the brief lock-on telegraph
      rs.aimX = rs.aimX + (game.player.x - rs.aimX) * Math.min(1, dt * 8);
      rs.aimY = rs.aimY + (game.player.y - rs.aimY) * Math.min(1, dt * 8);
    }
    const baseAngle = Math.atan2(rs.aimY - e.y, rs.aimX - e.x);
    e.angle = clamp((baseAngle - Math.PI * 0.5) * 0.45, -0.5, 0.5);
    rs.timer -= dt;
    if (rs.timer <= 0) {
      if (rs.mode === 'SALVO') {
        for (let i = 0; i < 4; i++) {
          spawnDetachedWraithBlade(game, e, i, baseAngle + WRAITH_SALVO_SPREAD[i], spdMult);
        }
        if (hooks.spawnBurst) hooks.spawnBurst(game, e.x, e.y + 4, COLORS.wraithChrome, 12, 160);
        if (game.synth && game.synth.playWraithBladeThrow) game.synth.playWraithBladeThrow();
        e.wraithBladesLeft = 2;
        e.wraithBladeMask = [false, false, false, false];
        e.wraithBladesRegrowing = true;
        e.wraithCooldown = WRAITH_RANGED_COOLDOWN;
        e.wraithRangedState = null;
        e.angle = 0;
        e.state = 'FORMATION';
      } else {
        // SWEEP: fire 4 blades consecutively left-to-right or right-to-left
        const idx = rs.order[rs.shotIdx];
        const liveX = game.player && game.player.alive ? game.player.x : rs.aimX;
        const liveY = game.player && game.player.alive ? game.player.y : rs.aimY;
        const liveAngle = Math.atan2(liveY - e.y, liveX - e.x);
        const offset = WRAITH_SWEEP_SPREAD[rs.shotIdx] * rs.sweepDir;
        spawnDetachedWraithBlade(game, e, idx, liveAngle + offset, spdMult);
        if (game.synth && game.synth.playWraithBladeThrow) game.synth.playWraithBladeThrow();
        rs.shotIdx++;
        if (rs.shotIdx >= 4) {
          e.wraithBladesLeft = 2;
          e.wraithBladeMask = [false, false, false, false];
          e.wraithBladesRegrowing = true;
          e.wraithCooldown = WRAITH_RANGED_COOLDOWN;
          e.wraithRangedState = null;
          e.angle = 0;
          e.state = 'FORMATION';
        } else {
          rs.timer = WRAITH_BLADE_SWEEP_STAGGER;
        }
      }
    }
    return;
  }

  // ---- MELEE HELICOPTER ROTOR & 3 SHORT-RANGE STOP-AND-RETARGET BLITZES ----
  if (e.state === 'WRAITH_MELEE') {
    const ms = e.wraithMeleeState;
    if (!ms || !game.player || !game.player.alive || game.player.capturedById || sandboxIdle) {
      finishWraithMeleeToReturn(e);
      return;
    }
    e.wraithSpinning = true;
    e.wraithSpinAngle = (e.wraithSpinAngle || 0) + 34 * dt;
    e.angle = 0;
    ms.spinSfxAcc = (ms.spinSfxAcc || 0) + dt;
    if (ms.spinSfxAcc >= 0.42) {
      ms.spinSfxAcc = 0;
      if (game.synth && game.synth.playWraithSpin) game.synth.playWraithSpin();
    }

    if (ms.phase === 'APPROACH') {
      const dx = ms.tx - e.x;
      const dy = ms.ty - e.y;
      const dist = Math.hypot(dx, dy);
      const approachSpd = WRAITH_FAST_SPEED * 0.84 * spdMult;
      const step = approachSpd * dt;
      ms.afterimageAcc = (ms.afterimageAcc || 0) + dt;
      if (ms.afterimageAcc >= 0.036) {
        ms.afterimageAcc = 0;
        pushAfterimage(e, true);
      }
      if (dist <= step || dist < 4) {
        e.x = ms.tx;
        e.y = ms.ty;
        // Lock first short-range blitz point toward Aurex Fighter
        const pdx = game.player.x - e.x;
        const pdy = game.player.y - e.y;
        const pd = Math.max(1, Math.hypot(pdx, pdy));
        const reach = Math.min(pd, WRAITH_MELEE_BLITZ_RANGE);
        ms.tx = clamp(e.x + (pdx / pd) * reach, 34, LOGICAL_W - 34);
        ms.ty = clamp(e.y + (pdy / pd) * reach, PLAYER_MIN_Y - 72, PLAYER_MAX_Y - 10);
        ms.phase = 'TELEGRAPH';
        ms.timer = 0.30;
      } else {
        e.x += (dx / dist) * step;
        e.y += (dy / dist) * step;
      }
    } else if (ms.phase === 'TELEGRAPH') {
      ms.timer -= dt;
      if (ms.timer <= 0) {
        ms.phase = 'BLITZ';
        ms.afterimageAcc = 0;
        if (game.synth && game.synth.playWraithDart) game.synth.playWraithDart();
      }
    } else if (ms.phase === 'BLITZ') {
      const dx = ms.tx - e.x;
      const dy = ms.ty - e.y;
      const dist = Math.hypot(dx, dy);
      const step = WRAITH_MELEE_BLITZ_SPEED * spdMult * dt;
      ms.afterimageAcc = (ms.afterimageAcc || 0) + dt;
      if (ms.afterimageAcc >= 0.04) {
        ms.afterimageAcc = 0;
        pushAfterimage(e, true);
      }
      if (dist <= step || dist < 3) {
        // Stop right where targeted so it can retarget the next blitz
        e.x = ms.tx;
        e.y = ms.ty;
        ms.phase = 'PAUSE';
        ms.timer = 0.28;
        if (hooks.spawnBurst) hooks.spawnBurst(game, e.x, e.y, COLORS.wraithBright, 6, 90);
      } else {
        e.x += (dx / dist) * step;
        e.y += (dy / dist) * step;
      }
    } else if (ms.phase === 'PAUSE') {
      ms.timer -= dt;
      if (ms.timer <= 0) {
        ms.blitzIndex++;
        if (ms.blitzIndex >= WRAITH_MELEE_BLITZ_COUNT) {
          finishWraithMeleeToReturn(e);
        } else {
          const pdx = game.player.x - e.x;
          const pdy = game.player.y - e.y;
          const pd = Math.max(1, Math.hypot(pdx, pdy));
          const reach = Math.min(pd, WRAITH_MELEE_BLITZ_RANGE);
          ms.tx = clamp(e.x + (pdx / pd) * reach, 34, LOGICAL_W - 34);
          ms.ty = clamp(e.y + (pdy / pd) * reach, PLAYER_MIN_Y - 72, PLAYER_MAX_Y - 10);
          ms.phase = 'TELEGRAPH';
          ms.timer = 0.28;
        }
      }
    }
  }
}

/* -------------------------------------------------------------------------
   3. DETACHED WRAITH RANGED BLADES & HOMING MISSILE BLOCKING
   ------------------------------------------------------------------------- */
export function updateWraithBlades(game, dt, hooks) {
  const blades = game.wraithBlades;
  if (!blades || blades.length === 0) return;
  const p = game.player;

  for (let i = blades.length - 1; i >= 0; i--) {
    const b = blades[i];
    b.age += dt;
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 5) b.trail.shift();
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (
      b.age >= b.maxAge ||
      b.x < -36 || b.x > LOGICAL_W + 36 ||
      b.y < -36 || b.y > LOGICAL_H + 36
    ) {
      blades.splice(i, 1);
      continue;
    }

    // Detached Fighter Clones can soak detached blades
    let hitClone = false;
    if (game.fighterClones && game.fighterClones.length > 0 && hooks.damageFighterClone) {
      for (let ci = game.fighterClones.length - 1; ci >= 0; ci--) {
        const cl = game.fighterClones[ci];
        if (!cl.detached || cl.invulnTimer > 0) continue;
        if (Math.hypot(b.x - cl.x, b.y - cl.y) < b.radius + 11) {
          hooks.damageFighterClone(game, ci, 1);
          if (hooks.spawnBurst) hooks.spawnBurst(game, b.x, b.y, COLORS.wraithBright, 7, 110);
          blades.splice(i, 1);
          hitClone = true;
          break;
        }
      }
    }
    if (hitClone) continue;

    // Player collision
    if (p && p.alive && !p.capturedById && !p.invulnTimer) {
      const ships = hooks.getPlayerShipOffsets ? hooks.getPlayerShipOffsets(game) : [0];
      let struck = false;
      for (const ox of ships) {
        if (Math.hypot(b.x - (p.x + ox), b.y - p.y) < b.radius + 8) {
          struck = true;
          break;
        }
      }
      if (struck) {
        if (hooks.isPlasmaShieldActive && hooks.isPlasmaShieldActive(game)) {
          if (hooks.spawnBurst) hooks.spawnBurst(game, b.x, b.y, COLORS.centophageAcid, 8, 130);
          blades.splice(i, 1);
          continue;
        }
        if (hooks.isLightningShieldActive && hooks.isLightningShieldActive(game)) {
          if (hooks.spawnBurst) hooks.spawnBurst(game, b.x, b.y, COLORS.yellow, 8, 130);
          blades.splice(i, 1);
          continue;
        }
        if (hooks.damagePlayer) hooks.damagePlayer(game, b.x, b.y);
        if (hooks.spawnBurst) hooks.spawnBurst(game, b.x, b.y, COLORS.wraithChrome, 10, 150);
        blades.splice(i, 1);
      }
    }
  }
}

// Detached ranged Wraith blades intercept & block incoming player Homing Missiles
export function interceptHomingMissileWithWraithBlades(game, m, hooks) {
  const blades = game.wraithBlades;
  if (!blades || blades.length === 0 || !m) return false;
  const mr = m.radius || 7;
  for (let i = 0; i < blades.length; i++) {
    const b = blades[i];
    if (Math.hypot(m.x - b.x, m.y - b.y) <= b.radius + mr + 4) {
      if (hooks && hooks.spawnBurst) {
        hooks.spawnBurst(game, m.x, m.y, COLORS.wraithChrome, 9, 150);
        hooks.spawnBurst(game, m.x, m.y, COLORS.cyanSoft, 5, 95);
      }
      if (game.synth && game.synth.playRazorDeflect) game.synth.playRazorDeflect();
      if (hooks && hooks.spawnScorePopup) {
        hooks.spawnScorePopup(game, b.x, b.y - 10, 'BLOCKED!', COLORS.wraithBright);
      }
      return true;
    }
  }
  return false;
}

/* -------------------------------------------------------------------------
   4. RAZOR CAPSULE -> WING BLADES (SOLO) / SPINNING SWORDS (DUAL FIGHTER)
   ------------------------------------------------------------------------- */
export function createWingBladesState() {
  return {
    timer: 0,
    maxTimer: WING_BLADES_DURATION,
    uses: 0,
    maxUses: WING_BLADES_SOLO_USES,
    blades: [0, 0, 0, 0],
    spinAngle: 0,
    lastDual: false,
    flashTimer: 0,
    bladeFlash: [0, 0, 0, 0],
    hitCooldowns: new Map(),
    bladeHitCooldowns: [new Map(), new Map(), new Map(), new Map()]
  };
}

export function resetWingBladesState(game) {
  game.wingBladesState = createWingBladesState();
}

export function getWingBladesRemainingUses(game) {
  const ws = game && game.wingBladesState;
  if (!ws || ws.timer <= 0) return 0;
  if (game.player && game.player.dual) {
    return ws.blades.reduce((sum, v) => sum + Math.max(0, v), 0);
  }
  return Math.max(0, Math.round(ws.uses));
}

export function getIntactSpinningSwordCount(game) {
  const ws = game && game.wingBladesState;
  if (!ws) return 0;
  let count = 0;
  for (let i = 0; i < WING_BLADES_DUAL_COUNT; i++) {
    if ((ws.blades[i] || 0) > 0) count++;
  }
  return count;
}

export function isWingBladesActive(game, ignoreGaugeBurn = false) {
  if (!game || !game.wingBladesState || !game.powerup || !game.powerup.slots) return false;
  if (!ignoreGaugeBurn && game.player && (game.player.gaugeBurnTimer || 0) > 0) return false;
  if ((game.powerup.slots.RAZOR || 0) <= 0.001) return false;
  const ws = game.wingBladesState;
  if (ws.timer <= 0.001) return false;
  return (ws.uses > 0 || ws.blades.some(v => v > 0));
}

export function activateWingBlades(game) {
  const isDual = !!(game.player && game.player.dual);
  const prev = game.wingBladesState;
  const ws = createWingBladesState();
  ws.timer = WING_BLADES_DURATION;
  ws.maxTimer = WING_BLADES_DURATION;
  ws.uses = WING_BLADES_SOLO_USES;
  ws.maxUses = WING_BLADES_SOLO_USES;
  ws.blades = Array(WING_BLADES_DUAL_COUNT).fill(WING_BLADES_DUAL_USES_EACH);
  ws.spinAngle = prev ? prev.spinAngle : 0;
  ws.lastDual = isDual;
  ws.flashTimer = 0.24;
  game.wingBladesState = ws;
  if (game.powerup && game.powerup.slots) {
    game.powerup.slots.RAZOR = POWERUP_MAX_ENERGY;
  }
}

export function syncWingBladesDualTransition(game) {
  const ws = game && game.wingBladesState;
  if (!ws || ws.timer <= 0.001) return;
  const isDual = !!(game.player && game.player.dual);
  if (isDual === ws.lastDual) return;

  if (isDual) {
    // Solo -> Dual: distribute remaining shared uses evenly across the 4 quad Spinning Swords (max 5 each)
    const maxTotal = WING_BLADES_DUAL_COUNT * WING_BLADES_DUAL_USES_EACH;
    const rem = clamp(Math.round(ws.uses), 0, maxTotal);
    const next = Array(WING_BLADES_DUAL_COUNT).fill(0);
    for (let k = 0; k < rem; k++) {
      next[k % WING_BLADES_DUAL_COUNT]++;
    }
    ws.blades = next;
    ws.bladeFlash = [0.22, 0.22, 0.22, 0.22];
    for (const m of ws.bladeHitCooldowns) m.clear();
  } else {
    // Dual -> Solo: pool remaining Spinning Sword durability cleanly back into shared Solo uses
    ws.uses = ws.blades.reduce((sum, v) => sum + Math.max(0, v), 0);
    ws.flashTimer = 0.22;
    ws.hitCooldowns.clear();
  }
  ws.lastDual = isDual;
}

export function destroyAllWingBlades(game, hooks) {
  const ws = game && game.wingBladesState;
  const had = !!(ws && (ws.timer > 0 || (game.powerup && game.powerup.slots && game.powerup.slots.RAZOR > 0)));
  resetWingBladesState(game);
  if (game.powerup && game.powerup.slots) {
    game.powerup.slots.RAZOR = 0;
  }
  if (hooks && hooks.removePowerupSlot) {
    hooks.removePowerupSlot(game, 'RAZOR', false);
  }
  if (had && game.player) {
    if (hooks && hooks.spawnBurst) {
      hooks.spawnBurst(game, game.player.x, game.player.y, COLORS.wraithBright, 18, 220);
      hooks.spawnBurst(game, game.player.x, game.player.y, COLORS.wraithChrome, 10, 150);
    }
    if (game.synth && game.synth.playRazorBreak) game.synth.playRazorBreak();
  }
  return had;
}

// Rapidly wears down Wing Blades / Spinning Swords when caught inside Wraith's helicopter melee rotor
export function damageWingBladesFromMeleeShred(game, sx, sy, hooks) {
  if (!isWingBladesActive(game)) return false;
  syncWingBladesDualTransition(game);
  const ws = game.wingBladesState;
  const isDual = !!(game.player && game.player.dual);
  if (isDual) {
    let pick = -1;
    for (let i = 0; i < WING_BLADES_DUAL_COUNT; i++) {
      if (ws.blades[i] > 0) { pick = i; break; }
    }
    if (pick === -1) return false;
    const depleted = consumeBladeUse(game, pick, sx, sy, 2, hooks);
    if (depleted && hooks && hooks.removePowerupSlot) {
      hooks.removePowerupSlot(game, 'RAZOR', false);
    }
    return true;
  }
  const depleted = consumeBladeUse(game, 0, sx, sy, 4, hooks);
  if (depleted && hooks && hooks.removePowerupSlot) {
    hooks.removePowerupSlot(game, 'RAZOR', false);
  }
  return true;
}

export function getWingBladeSegments(game) {
  const p = game.player;
  const ws = game.wingBladesState;
  if (!p || !ws) return [];
  const px = p.x;
  const py = p.y;

  if (p.dual) {
    const segs = [];
    for (let i = 0; i < WING_BLADES_DUAL_COUNT; i++) {
      if ((ws.blades[i] || 0) <= 0) continue;
      const a = ws.spinAngle + i * (Math.PI * 0.5);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      segs.push({
        bladeIdx: i,
        angle: a,
        x1: px + ca * 19,
        y1: py + sa * 19,
        x2: px + ca * 66,
        y2: py + sa * 66,
        pad: 12,
        isDual: true
      });
    }
    return segs;
  }

  // Solo: 2 bladed wings mounted cleanly on each side of the Aurex Fighter
  return [
    { bladeIdx: 0, side: -1, tier: 0, x1: px - 14, y1: py - 3, x2: px - 42, y2: py - 18, pad: 10, isDual: false },
    { bladeIdx: 1, side: -1, tier: 1, x1: px - 13, y1: py + 7, x2: px - 39, y2: py + 15, pad: 10, isDual: false },
    { bladeIdx: 2, side:  1, tier: 0, x1: px + 14, y1: py - 3, x2: px + 42, y2: py - 18, pad: 10, isDual: false },
    { bladeIdx: 3, side:  1, tier: 1, x1: px + 13, y1: py + 7, x2: px + 39, y2: py + 15, pad: 10, isDual: false }
  ];
}

function consumeBladeUse(game, bladeIdx, hx, hy, amount, hooks) {
  const ws = game.wingBladesState;
  const isDual = !!(game.player && game.player.dual);

  if (isDual) {
    const prev = ws.blades[bladeIdx] || 0;
    ws.blades[bladeIdx] = Math.max(0, prev - amount);
    ws.bladeFlash[bladeIdx] = 0.14;
    if (prev > 0 && ws.blades[bladeIdx] <= 0) {
      if (hooks.spawnBurst) {
        hooks.spawnBurst(game, hx, hy, COLORS.wraithChrome, 14, 195);
        hooks.spawnBurst(game, hx, hy, COLORS.wraithJade, 8, 125);
      }
      if (game.synth && game.synth.playRazorBreak) game.synth.playRazorBreak();
      if (hooks.spawnScorePopup) {
        hooks.spawnScorePopup(game, hx, hy - 10, 'SWORD BROKEN!', COLORS.wraithBright);
      }
    }
    const total = ws.blades.reduce((s, v) => s + Math.max(0, v), 0);
    ws.uses = total;
    return total <= 0;
  }

  ws.uses = Math.max(0, ws.uses - amount);
  ws.flashTimer = 0.12;
  if (ws.uses <= 0) {
    if (hooks.spawnBurst && game.player) {
      hooks.spawnBurst(game, game.player.x, game.player.y, COLORS.wraithChrome, 14, 185);
    }
    if (game.synth && game.synth.playRazorBreak) game.synth.playRazorBreak();
    return true;
  }
  return false;
}

function tickCooldownMap(map, dt) {
  if (!map || map.size === 0) return;
  for (const [k, v] of map.entries()) {
    const nv = v - dt;
    if (nv <= 0) map.delete(k);
    else map.set(k, nv);
  }
}

function syncRazorSlotEnergy(game) {
  const ws = game.wingBladesState;
  const maxUses = (game.player && game.player.dual)
    ? (WING_BLADES_DUAL_COUNT * WING_BLADES_DUAL_USES_EACH)
    : WING_BLADES_SOLO_USES;
  const remUses = getWingBladesRemainingUses(game);
  const timeRatio = clamp(ws.timer / Math.max(0.1, ws.maxTimer || WING_BLADES_DURATION), 0, 1);
  const usesRatio = clamp(remUses / Math.max(1, maxUses), 0, 1);
  game.powerup.slots.RAZOR = Math.min(timeRatio, usesRatio) * POWERUP_MAX_ENERGY;
}

function spawnDeflectSparks(game, x, y, hooks) {
  if (hooks.spawnBurst) {
    hooks.spawnBurst(game, x, y, COLORS.wraithChrome, 6, 155);
    hooks.spawnBurst(game, x, y, COLORS.wraithBright, 4, 95);
  }
  if (game.synth && game.synth.playRazorDeflect) game.synth.playRazorDeflect();
}

export function updateWingBlades(game, dt, hooks) {
  const ws = game && game.wingBladesState;
  if (!ws || !game.powerup || !game.powerup.slots || (game.powerup.slots.RAZOR || 0) <= 0.001) return;

  syncWingBladesDualTransition(game);

  const inPauseWindow =
    game.sectorPhase === 'PRISM_INTRO' ||
    game.sectorPhase === 'BANNER' ||
    game.sectorPhase === 'CHALLENGE_BANNER' ||
    game.sectorPhase === 'CHALLENGE_REWARD' ||
    game.sectorPhase === 'CLEARED' ||
    (game.enemies.length === 0 && game.waveQueue.length === 0) ||
    !game.player.alive ||
    !!game.player.capturedById ||
    (game.player.gaugeBurnTimer || 0) > 0;

  if (ws.flashTimer > 0) ws.flashTimer = Math.max(0, ws.flashTimer - dt);
  for (let i = 0; i < WING_BLADES_DUAL_COUNT; i++) {
    if (ws.bladeFlash[i] > 0) ws.bladeFlash[i] = Math.max(0, ws.bladeFlash[i] - dt);
  }

  tickCooldownMap(ws.hitCooldowns, dt);
  for (let i = 0; i < WING_BLADES_DUAL_COUNT; i++) {
    tickCooldownMap(ws.bladeHitCooldowns[i], dt);
  }

  if (!inPauseWindow) {
    ws.timer = Math.max(0, ws.timer - dt);
    if (ws.timer <= 0.001) {
      resetWingBladesState(game);
      if (hooks.removePowerupSlot) hooks.removePowerupSlot(game, 'RAZOR', false);
      return;
    }
  }

  // Rotate quad Spinning Swords clockwise while Dual Fighter is active
  if (game.player && game.player.dual && !(game.sandbox && game.sandbox.active && game.sandboxPauseAnim)) {
    ws.spinAngle = (ws.spinAngle + WING_BLADES_SPIN_SPEED * dt) % (Math.PI * 2);
  }

  syncRazorSlotEnergy(game);

  // Skip collisions when dead, captured, gauge-burned, or during plasma stasis
  if (
    !game.player.alive ||
    game.player.capturedById ||
    (game.player.gaugeBurnTimer || 0) > 0 ||
    (hooks.isPlasmaShieldActive && hooks.isPlasmaShieldActive(game))
  ) {
    return;
  }

  const isDual = !!game.player.dual;
  const dmgMult = (game.player.pwrDmgDebuffTimer || 0) > 0 ? 0.5 : 1.0;
  const sliceDmg = (isDual ? WING_BLADES_DUAL_DMG : WING_BLADES_SOLO_DMG) * dmgMult;
  let segs = getWingBladeSegments(game);
  if (segs.length === 0) {
    resetWingBladesState(game);
    if (hooks.removePowerupSlot) hooks.removePowerupSlot(game, 'RAZOR', false);
    return;
  }

  const refreshAndCheckDone = (depleted) => {
    if (depleted) {
      resetWingBladesState(game);
      if (hooks.removePowerupSlot) hooks.removePowerupSlot(game, 'RAZOR', false);
      return true;
    }
    syncRazorSlotEnergy(game);
    segs = getWingBladeSegments(game);
    return segs.length === 0;
  };

  // A) Deflect standard enemy bullets (including Ghost fireballs, sniper shots, etc.)
  if (game.enemyBullets && game.enemyBullets.length > 0) {
    for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
      const b = game.enemyBullets[i];
      const br = b.radius || 4;
      for (const s of segs) {
        if (distToSeg(b.x, b.y, s.x1, s.y1, s.x2, s.y2) <= br + s.pad) {
          spawnDeflectSparks(game, b.x, b.y, hooks);
          game.enemyBullets.splice(i, 1);
          if (refreshAndCheckDone(consumeBladeUse(game, s.bladeIdx, b.x, b.y, 1, hooks))) return;
          break;
        }
      }
    }
  }

  // B) Deflect detached Wraith ranged blades
  if (game.wraithBlades && game.wraithBlades.length > 0) {
    for (let i = game.wraithBlades.length - 1; i >= 0; i--) {
      const b = game.wraithBlades[i];
      for (const s of segs) {
        if (distToSeg(b.x, b.y, s.x1, s.y1, s.x2, s.y2) <= b.radius + s.pad) {
          spawnDeflectSparks(game, b.x, b.y, hooks);
          game.wraithBlades.splice(i, 1);
          if (refreshAndCheckDone(consumeBladeUse(game, s.bladeIdx, b.x, b.y, 1, hooks))) return;
          break;
        }
      }
    }
  }

  // C) Deflect Pulsar falling electro balls / sparks if present
  if (game.electroBalls && game.electroBalls.length > 0) {
    for (let i = game.electroBalls.length - 1; i >= 0; i--) {
      const eb = game.electroBalls[i];
      const er = eb.radius || 12;
      for (const s of segs) {
        if (distToSeg(eb.x, eb.y, s.x1, s.y1, s.x2, s.y2) <= er + s.pad) {
          spawnDeflectSparks(game, eb.x, eb.y, hooks);
          game.electroBalls.splice(i, 1);
          if (refreshAndCheckDone(consumeBladeUse(game, s.bladeIdx, eb.x, eb.y, 1, hooks))) return;
          break;
        }
      }
    }
  }

  // C2) Deflect Pulsar death sparks
  if (game.pulsarSparks && game.pulsarSparks.length > 0) {
    for (let i = game.pulsarSparks.length - 1; i >= 0; i--) {
      const sp = game.pulsarSparks[i];
      for (const s of segs) {
        if (distToSeg(sp.x, sp.y, s.x1, s.y1, s.x2, s.y2) <= (sp.radius || 5) + s.pad) {
          spawnDeflectSparks(game, sp.x, sp.y, hooks);
          game.pulsarSparks.splice(i, 1);
          if (refreshAndCheckDone(consumeBladeUse(game, s.bladeIdx, sp.x, sp.y, 1, hooks))) return;
          break;
        }
      }
    }
  }

  // D) Slice flying Enforcer Wings
  if (game.enforcerWings && game.enforcerWings.length > 0 && hooks.damageEnforcerWing) {
    for (let i = game.enforcerWings.length - 1; i >= 0; i--) {
      const w = game.enforcerWings[i];
      const key = `WING_${w.id || i}`;
      for (const s of segs) {
        const cdMap = isDual ? ws.bladeHitCooldowns[s.bladeIdx] : ws.hitCooldowns;
        if (cdMap.has(key)) continue;
        if (distToSeg(w.x, w.y, s.x1, s.y1, s.x2, s.y2) <= (w.radius || 12) + s.pad) {
          cdMap.set(key, WING_BLADES_HIT_INTERVAL);
          const wx = w.x;
          const wy = w.y;
          hooks.damageEnforcerWing(game, i, sliceDmg);
          if (hooks.spawnBurst) hooks.spawnBurst(game, wx, wy, COLORS.wraithBright, 7, 130);
          if (game.synth && game.synth.playRazorSlice) game.synth.playRazorSlice();
          if (refreshAndCheckDone(consumeBladeUse(game, s.bladeIdx, wx, wy, 1, hooks))) return;
          break;
        }
      }
    }
  }

  // E) Slice enemies (and Sentry ByteShields) at 1 dmg / 0.2s (Solo) or 2 dmg / 0.2s per sword (Dual)
  if (game.enemies && game.enemies.length > 0 && hooks.damageEnemy) {
    for (let i = game.enemies.length - 1; i >= 0; i--) {
      const e = game.enemies[i];
      if (!e || e.hp <= 0 || e.hidden || e.ghostOffscreen || e.bitBugHidden || e.state === 'ENTERING' || e.state === 'BIT_BUG_MAT') continue;
      if ((e.bitBugSpawnGrace || 0) > 0) continue;
      const key = `E_${e.id}`;
      const er = e.hitRadius || 18;

      for (const s of segs) {
        const cdMap = isDual ? ws.bladeHitCooldowns[s.bladeIdx] : ws.hitCooldowns;
        if (cdMap.has(key)) continue;

        // Check active Sentry ByteShield arc first
        const hasSentryShield = hooks.isSentryByteShieldActive
          ? hooks.isSentryByteShieldActive(e)
          : (e.type === 'SENTRY' && (e.shieldHp || 0) > 0 && (e.shieldProg || 0) >= 0.35);
        if (hasSentryShield && hooks.damageSentryShield) {
          const sy = hooks.getSentryByteShieldY ? hooks.getSentryByteShieldY(e) : (e.y + 24);
          const sx1 = e.x - SENTRY_SHIELD_HALF_W;
          const sx2 = e.x + SENTRY_SHIELD_HALF_W;
          if (
            distToSeg(e.x, sy, s.x1, s.y1, s.x2, s.y2) <= 16 + s.pad ||
            distToSeg(sx1, sy, s.x1, s.y1, s.x2, s.y2) <= 10 + s.pad ||
            distToSeg(sx2, sy, s.x1, s.y1, s.x2, s.y2) <= 10 + s.pad
          ) {
            cdMap.set(key, WING_BLADES_HIT_INTERVAL);
            hooks.damageSentryShield(game, e, sliceDmg, e.x, sy);
            if (hooks.spawnBurst) hooks.spawnBurst(game, e.x, sy, COLORS.wraithChrome, 7, 130);
            if (game.synth && game.synth.playRazorSlice) game.synth.playRazorSlice();
            if (refreshAndCheckDone(consumeBladeUse(game, s.bladeIdx, e.x, sy, 1, hooks))) return;
            if (!isDual) break;
            continue;
          }
        }

        if (distToSeg(e.x, e.y, s.x1, s.y1, s.x2, s.y2) <= er + s.pad) {
          cdMap.set(key, WING_BLADES_HIT_INTERVAL);
          const ex = e.x;
          const ey = e.y;
          hooks.damageEnemy(game, e, sliceDmg, 'RAZOR');
          if (hooks.spawnBurst) {
            hooks.spawnBurst(game, ex, ey, COLORS.wraithBright, isDual ? 9 : 6, isDual ? 155 : 120);
          }
          if (game.synth && game.synth.playRazorSlice) game.synth.playRazorSlice();
          if (refreshAndCheckDone(consumeBladeUse(game, s.bladeIdx, ex, ey, 1, hooks))) return;
          if (!isDual) break;
        }
      }
    }
  }
}

/* -------------------------------------------------------------------------
   5. RENDERING: WRAITH TELEGRAPHS, DETACHED BLADES & PLAYER WING BLADES
   ------------------------------------------------------------------------- */
export function drawWraithTelegraphs(ctx, game, time) {
  if (!game.enemies || game.enemies.length === 0) return;
  for (const e of game.enemies) {
    if (e.type !== 'WRAITH' || e.hp <= 0) continue;

    // Speed burst / rotor afterimages
    if (e.wraithAfterimages && e.wraithAfterimages.length > 0) {
      for (const g of e.wraithAfterimages) {
        const a = clamp(g.life / g.maxLife, 0, 1) * 0.34;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(g.x, g.y);
        if (g.spinning) {
          ctx.strokeStyle = COLORS.wraithBright;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 27, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = COLORS.wraithJade;
          ctx.fillRect(-3, -14, 6, 28);
          if (g.bladesLeft >= 6) {
            ctx.fillRect(-26, -7, 22, 4);
            ctx.fillRect(4, -7, 22, 4);
            ctx.fillRect(-20, 1, 16, 4);
            ctx.fillRect(4, 1, 16, 4);
          }
        }
        ctx.restore();
      }
    }

    // Brief ranged lock-on laser sightlines
    if (e.state === 'WRAITH_RANGED' && e.wraithRangedState && e.wraithRangedState.shotIdx === 0) {
      const rs = e.wraithRangedState;
      const baseAngle = Math.atan2(rs.aimY - e.y, rs.aimX - e.x);
      const pulse = 0.45 + Math.sin(time * 42) * 0.25;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = COLORS.wraithBright;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      const spreads = rs.mode === 'SALVO' ? WRAITH_SALVO_SPREAD : [0];
      for (const sp of spreads) {
        const ang = baseAngle + sp;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y + 4);
        ctx.lineTo(e.x + Math.cos(ang) * 185, e.y + 4 + Math.sin(ang) * 185);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Melee short-range blitz stop-point reticle
    if (
      e.state === 'WRAITH_MELEE' &&
      e.wraithMeleeState &&
      (e.wraithMeleeState.phase === 'TELEGRAPH' || e.wraithMeleeState.phase === 'BLITZ')
    ) {
      const ms = e.wraithMeleeState;
      const pulse = 0.55 + Math.sin(time * 38) * 0.3;
      ctx.save();
      ctx.globalAlpha = ms.phase === 'TELEGRAPH' ? pulse : 0.36;
      ctx.strokeStyle = COLORS.wraithBright;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y);
      ctx.lineTo(ms.tx, ms.ty);
      ctx.stroke();
      ctx.setLineDash([]);
      const r = ms.phase === 'TELEGRAPH' ? 11 + Math.sin(time * 34) * 2.5 : 8;
      ctx.strokeStyle = COLORS.wraithChrome;
      ctx.beginPath();
      ctx.arc(ms.tx, ms.ty, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ms.tx - r - 3, ms.ty);
      ctx.lineTo(ms.tx + r + 3, ms.ty);
      ctx.moveTo(ms.tx, ms.ty - r - 3);
      ctx.lineTo(ms.tx, ms.ty + r + 3);
      ctx.stroke();
      ctx.restore();
    }
  }
}

export function drawWraithBlades(ctx, game, time, isPixel = true) {
  const blades = game.wraithBlades;
  if (!blades || blades.length === 0) return;

  for (const b of blades) {
    // Sleek streak trail
    if (b.trail && b.trail.length > 1) {
      ctx.save();
      for (let t = 0; t < b.trail.length - 1; t++) {
        ctx.globalAlpha = ((t + 1) / b.trail.length) * 0.38;
        ctx.strokeStyle = COLORS.wraithBright;
        ctx.lineWidth = 2 + t * 0.8;
        ctx.beginPath();
        ctx.moveTo(b.trail[t].x, b.trail[t].y);
        ctx.lineTo(b.trail[t + 1].x, b.trail[t + 1].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);

    if (isPixel) {
      // Crisp 32-bit stepped metallic dragonfly wing-blade dart pointing along +X
      ctx.fillStyle = COLORS.wraithOutline;
      ctx.fillRect(-13, -5, 22, 10);
      ctx.fillRect(8, -3, 6, 6);
      ctx.fillStyle = COLORS.wraithDark;
      ctx.fillRect(-11, -3, 18, 6);
      ctx.fillStyle = COLORS.wraithJade;
      ctx.fillRect(-9, -3, 17, 4);
      ctx.fillRect(7, -2, 5, 4);
      ctx.fillStyle = COLORS.wraithBright;
      ctx.fillRect(-6, -2, 14, 2);
      ctx.fillRect(8, -1, 4, 2);
      ctx.fillStyle = COLORS.wraithChrome;
      ctx.fillRect(-2, -1, 12, 1);
      // Shimmer glint pulsing toward tip
      const gx = -6 + ((Math.floor(time * 24) % 4) * 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx, -2, 3, 2);
    } else {
      ctx.strokeStyle = COLORS.wraithBright;
      ctx.fillStyle = 'rgba(22, 179, 143, 0.30)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(2, -5);
      ctx.lineTo(-12, -2);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-12, 2);
      ctx.lineTo(2, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawSteppedBladeLocal(ctx, length, halfW, flash, isPixel, hpRatio = 1) {
  if (!isPixel) {
    ctx.strokeStyle = flash ? '#ffffff' : (hpRatio <= 0.35 ? '#ffb86c' : COLORS.wraithBright);
    ctx.fillStyle = flash ? 'rgba(255,255,255,0.45)' : 'rgba(22, 179, 143, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -halfW * 0.48);
    ctx.lineTo(length * 0.72, -halfW);
    ctx.lineTo(length, 0);
    ctx.lineTo(length * 0.68, halfW * 0.72);
    ctx.lineTo(0, halfW * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return;
  }

  const u = 2; // crisp 2px Saturn texel grid
  const cols = Math.max(8, Math.round(length / u));
  const maxRows = Math.max(2, Math.round(halfW / u));
  const outline = COLORS.wraithOutline;
  const dark = flash ? COLORS.wraithJade : COLORS.wraithDark;
  const mid = flash ? COLORS.wraithBright : (hpRatio <= 0.35 ? '#36c9a4' : COLORS.wraithJade);
  const bright = flash ? '#ffffff' : COLORS.wraithBright;
  const chrome = '#ffffff';

  for (let c = 0; c < cols; c++) {
    const t = c / (cols - 1);
    const up = t < 0.72
      ? Math.max(1, Math.round((0.45 + (t / 0.72) * 0.55) * maxRows))
      : Math.max(0, Math.round(((1 - t) / 0.28) * maxRows));
    const dn = t < 0.65
      ? Math.max(1, Math.round((0.35 + (t / 0.65) * 0.42) * maxRows))
      : Math.max(0, Math.round(((1 - t) / 0.35) * maxRows * 0.75));
    const x = c * u;
    ctx.fillStyle = outline;
    ctx.fillRect(x, -(up + 1) * u, u, (up + dn + 2) * u);
    ctx.fillStyle = dark;
    ctx.fillRect(x, -up * u, u, (up + dn) * u);
    if (up > 0) {
      ctx.fillStyle = mid;
      ctx.fillRect(x, -up * u, u, Math.max(u, up * u));
      ctx.fillStyle = bright;
      ctx.fillRect(x, -up * u, u, u);
    }
    if (c >= 2 && c < cols - 1) {
      ctx.fillStyle = chrome;
      ctx.fillRect(x, -Math.max(1, up - 0) * u, u, 1);
    }
  }
  // Glowing hilt emitter gem
  ctx.fillStyle = flash ? '#ffffff' : (hpRatio <= 0.35 ? '#ffd447' : COLORS.wraithBright);
  ctx.fillRect(0, -u, u * 2, u * 2);
}

export function drawPlayerWingBlades(ctx, game, time, isPixel = true) {
  if (!isWingBladesActive(game)) return;
  const p = game.player;
  const ws = game.wingBladesState;
  if (!p || !p.alive || p.capturedById || !ws) return;

  const lowTimeBlink = ws.timer < 2.5 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  ctx.globalAlpha = lowTimeBlink ? 0.46 : 0.96;

  if (p.dual) {
    // Subtle translucent clockwise slash ring linking the Spinning Swords hub
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ws.spinAngle);
    ctx.strokeStyle = 'rgba(110, 255, 210, 0.26)';
    ctx.lineWidth = 3;
    for (let i = 0; i < WING_BLADES_DUAL_COUNT; i++) {
      if ((ws.blades[i] || 0) <= 0) continue;
      const a = i * (Math.PI * 0.5);
      ctx.beginPath();
      ctx.arc(0, 0, 56, a - 0.58, a);
      ctx.stroke();
    }
    ctx.restore();

    for (let i = 0; i < WING_BLADES_DUAL_COUNT; i++) {
      const hp = ws.blades[i] || 0;
      if (hp <= 0) continue;
      const a = ws.spinAngle + i * (Math.PI * 0.5);
      ctx.save();
      ctx.translate(p.x + Math.cos(a) * 18, p.y + Math.sin(a) * 18);
      ctx.rotate(a);
      drawSteppedBladeLocal(ctx, 48, 8.5, ws.bladeFlash[i] > 0, isPixel, hp / WING_BLADES_DUAL_USES_EACH);
      ctx.restore();
    }
  } else {
    // Solo: 2 swept razor wings mounted on each side of Aurex Fighter
    const flutter = Math.sin(time * 16) * 0.04;
    const hpRatio = ws.uses / Math.max(1, WING_BLADES_SOLO_USES);
    const flash = ws.flashTimer > 0;
    const mounts = [
      { ox: -12, oy: -2, ang: Math.PI + 0.46 - flutter, len: 31, hw: 5.5, flip: -1 },
      { ox: -11, oy:  7, ang: Math.PI - 0.28 + flutter, len: 27, hw: 4.8, flip: -1 },
      { ox:  12, oy: -2, ang: -0.46 + flutter,          len: 31, hw: 5.5, flip:  1 },
      { ox:  11, oy:  7, ang:  0.28 - flutter,          len: 27, hw: 4.8, flip:  1 }
    ];
    for (const m of mounts) {
      ctx.save();
      ctx.translate(p.x + m.ox, p.y + m.oy);
      ctx.rotate(m.ang);
      if (m.flip < 0) ctx.scale(1, -1);
      drawSteppedBladeLocal(ctx, m.len, m.hw, flash, isPixel, hpRatio);
      ctx.restore();
    }
  }

  ctx.restore();
}
