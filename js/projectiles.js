/* =========================================================================
   PROJECTILES: BULLETS, CYAN HOMING MISSILES, RED LASER BEAM & PURPLE ARC WAVES
   ========================================================================= */

import {
  ARC_WAVE_DMG,
  ARC_WAVE_SPEED,
  BEACON_DURATION,
  BEACON_METAMORPH_DMG_MULT,
  BEACON_PULSE_DMG,
  BEACON_PULSE_INTERVAL,
  BEACON_PULSE_RADIUS,
  BEACON_SHIELD_MAX_HP,
  BEACON_SHIELD_POST_DUR,
  BEACON_SHIELD_PULSE_STRIDE,
  CANNON_AOE_RADIUS,
  CANNON_SHOT_DMG,
  CANNON_SHOT_SPEED,
  CHAIN_LIGHTNING_ATOMIC_AOE_RADIUS,
  CHAIN_LIGHTNING_ATOMIC_BLAST_DUR,
  CHAIN_LIGHTNING_ATOMIC_DELAY,
  CHAIN_LIGHTNING_ATOMIC_MAT_DUR,
  CHAIN_LIGHTNING_ATOMIC_PUSH_DIST,
  CHAIN_LIGHTNING_CANNON_AOE_RADIUS,
  CHAIN_LIGHTNING_CANNON_DISABLE_DUR,
  CHAIN_LIGHTNING_CANNON_DMG,
  CHAIN_LIGHTNING_CANNON_MAX_JUMPS,
  CHAIN_LIGHTNING_CANNON_SPEED,
  CHAIN_LIGHTNING_DMG,
  CHAIN_LIGHTNING_JUMP_RANGE,
  CHAIN_LIGHTNING_MAX_JUMPS,
  CHAIN_LIGHTNING_RANGE,
  CHAIN_LIGHTNING_SHIELD_DUR,
  CLONE_FIRE_COOLDOWN,
  CLONE_IFRAMES,
  COLORS,
  FIRE_COOLDOWN,
  FLUX_THREAD_BULLET_SLOW,
  HOMING_MISSILE_SPEED,
  HOMING_TRACK_HALF_WIDTH,
  HOMING_VS_FLUX_MULT,
  HOMING_VS_NULL_MULT,
  LOGICAL_H,
  LOGICAL_W,
  METAMORPH_BULLET_SPEED,
  METAMORPH_SNIPER_ALLY_DMG,
  METAMORPH_SNIPER_NULL_THREAD_DMG,
  METAMORPH_SNIPER_TURN_RATE,
  PLASMA_RING_DMG,
  PLASMA_RING_HIT_COOLDOWN,
  PLASMA_RING_RADIUS,
  PLASMA_RING_SPEED,
  PLAYER_BULLET_SPEED,
  PLAYER_MAX_Y,
  PLAYER_MIN_Y,
  POWERUP_MAX_ENERGY,
  PULSAR_JAM_DUR,
  PULSAR_SPARK_SLOW_DUR,
  RED_LASER_DRAIN_PER_SEC,
  RED_LASER_FLUX_REFRACT_SPEED_MULT,
  RED_LASER_THREAD_CHIP,
  RED_LASER_TICK_DMG,
  RED_LASER_TICK_MULT,
  RED_LASER_VS_FLUX_MULT,
  RED_LASER_VS_NORMAL_MULT,
  RED_LASER_VS_NULL_MULT,
  SENTRY_SHIELD_HALF_W,
  SLOWED_BULLET_DISSOLVE_TIME,
  ZERO_DAY_BULLET_INFECT_CHANCE
} from './config.js';
import { clamp, distToSeg, lerp, verticalRaySegIntersectY } from './utils.js';
import {
  consumePowerupEnergy,
  destroyAndCollectCapsule,
  hasPowerup,
  removePowerupSlot
} from './powerups.js';
import { absorbForcefieldHit, getPlayerDamageMult, getPlayerFireCooldownMult, getPlayerMoveSpeedMult, handleGhostFireballPlayerHit, isForcefieldShieldActive, isLightningShieldActive, isPlasmaShieldActive, isPlayerShootingLightning } from './player.js';
import { damageEnforcerWing, shatterThreadTrail } from './enforcers.js';
import { damageEnemy, damageSentryByteShield, getSentryByteShieldNormal, getSentryByteShieldY, hitTestSentryByteShield, isSentryByteShieldActive } from './enemies.js';
import { tryInfectEnemy } from './mirai.js';
import { isGaugeBurnActive } from './ghost_bitbug.js';
import { interceptHomingMissileWithWraithBlades, isWraithSpinningMelee } from './wraith_razor.js';

export function spawnArcWaveFromPlayer(game) {
  const p = game.player;
  if (!p.alive || p.capturedById) return;
  const baseDmg = getPlayerDamageMult(game);
  const weakened = baseDmg < 0.999;

  game.arcWaves.push({
    x: p.x,
    y: p.y - 20,
    vy: -ARC_WAVE_SPEED,
    radius: p.dual ? 86 : 68,
    maxRadius: p.dual ? 132 : 108,
    dmg: baseDmg * ARC_WAVE_DMG,
    weakened,
    hitEnemyIds: new Set(),
    hitEnforcerWings: new Set(),
    hitThreadIds: new Set()
  });
  game.synth.playArcWave();
}

export function fireCannonShot(game) {
  const p = game.player;
  if (!p.alive || p.capturedById) return;
  const baseDmg = getPlayerDamageMult(game);

  game.cannonShots.push({
    x: p.x,
    y: p.y - 24,
    vy: -CANNON_SHOT_SPEED,
    dmg: baseDmg * CANNON_SHOT_DMG,
    radius: 13,
    aoeRadius: CANNON_AOE_RADIUS,
    trail: []
  });
  game.shotsFired++;
  game.shake = 0.16;
  game.synth.playArcWave();
  game.spawnPopup(p.x, p.y - 36, 'CANNON SHOT!', COLORS.purpleBright, 1.2);
}

export function detonateCannonShot(game, x, y, dmg, aoeRadius) {
  game.aoeBlasts.push({
    x,
    y,
    radius: 14,
    maxRadius: aoeRadius,
    life: 0.48,
    maxLife: 0.48
  });
  game.shake = 0.34;
  game.hitStop = 0.04;
  game.synth.playCannonBoom();
  game.spawnDeleteBurst(x, y, COLORS.purpleBright, 34, 260, 'PLAYER');
  game.spawnDeleteBurst(x, y, COLORS.purple, 22, 195, 'PLAYER');

  // Void all enemy projectiles inside the AOE blast
  for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
    const eb = game.enemyBullets[i];
    if (Math.hypot(eb.x - x, eb.y - y) <= aoeRadius) {
      game.spawnDeleteBurst(eb.x, eb.y, COLORS.purpleBright, 4, 80);
      game.enemyBullets.splice(i, 1);
    }
  }

  // Shatter any Thread trails caught inside the AOE blast
  for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
    const trail = game.threadTrails[ti];
    let inside = false;
    for (const seg of trail.segments) {
      if (distToSeg(x, y, seg.x1, seg.y1, seg.x2, seg.y2) <= aoeRadius) {
        inside = true;
        break;
      }
    }
    if (inside) {
      shatterThreadTrail(game, ti, x, y, COLORS.purpleBright);
    }
  }

  let cannonHitAny = false;

  // Damage all Enforcer Wings inside the AOE blast
  for (let li = game.enforcerWings.length - 1; li >= 0; li--) {
    const ew = game.enforcerWings[li];
    if (Math.hypot(ew.x - x, ew.y - y) <= aoeRadius + 14) {
      cannonHitAny = true;
      damageEnforcerWing(game, li, dmg);
    }
  }

  // Damage all Enemies inside the AOE blast (snapshot-safe against Centoid multi-segment splices)
  for (const e of [...game.enemies]) {
    const ei = game.enemies.indexOf(e);
    if (ei < 0) continue;
    if (Math.hypot(e.x - x, e.y - y) <= aoeRadius + e.hitRadius) {
      cannonHitAny = true;
      if (isSentryByteShieldActive(e) && y > e.y + 8) {
        damageSentryByteShield(game, e, dmg, e.x, getSentryByteShieldY(e, e.x), false);
      } else {
        damageEnemy(game, ei, dmg, e.x, e.y, COLORS.purpleBright, false, { source: 'PURPLE' });
      }
    }
  }

  // Pop any floating capsules caught inside the AOE blast
  for (let ci = game.capsules.length - 1; ci >= 0; ci--) {
    const cap = game.capsules[ci];
    if (Math.hypot(cap.x - x, cap.y - y) <= aoeRadius + cap.hitRadius) {
      cannonHitAny = true;
      destroyAndCollectCapsule(game, ci);
    }
  }
  if (cannonHitAny) game.shotsHit++;
}

/**
 * CYAN POWER-UP — Homing Missiles:
 * Twin forward-launched missiles per glider that only track targets within ±2 planes
 * (HOMING_TRACK_HALF_WIDTH = 76px on each side) ahead of the missile (no 360-degree spinning!),
 * break Null Threads in 1 hit, and deal 1.3x damage to Elite/Master Enforcers [Null].
 */
export function fireHomingMissiles(game, shipOffsets, baseDmg, weakened) {
  const p = game.player;

  for (const ox of shipOffsets) {
    const laneCenter = p.x + ox;
    const candidates = [];
    for (const cap of game.capsules) {
      if (cap.y > -24 && cap.y < p.y - 8 && Math.abs(cap.x - laneCenter) <= HOMING_TRACK_HALF_WIDTH) {
        candidates.push({ kind: 'CAPSULE', ref: cap });
      }
    }
    for (const e of game.enemies) {
      if (e.y > -24 && e.y < p.y - 8 && Math.abs(e.x - laneCenter) <= HOMING_TRACK_HALF_WIDTH) {
        candidates.push({ kind: 'ENEMY', ref: e });
      }
    }
    for (const ew of game.enforcerWings) {
      if (ew.y > -24 && ew.y < p.y - 8 && Math.abs(ew.x - laneCenter) <= HOMING_TRACK_HALF_WIDTH) {
        candidates.push({ kind: 'ENFORCER_WING', ref: ew });
      }
    }
    candidates.sort((a, b) => Math.hypot(a.ref.x - laneCenter, a.ref.y - p.y) - Math.hypot(b.ref.x - laneCenter, b.ref.y - p.y));

    let targetCursor = 0;
    const pairSpread = [-1, 1];
    for (const side of pairSpread) {
      const targetObj = candidates.length > 0
        ? candidates[targetCursor % candidates.length]
        : null;
      targetCursor++;

      const startX = laneCenter + side * 8;
      const startY = p.y - 16;
      const initAngle = -Math.PI / 2; // Both missiles fire straight forward!
      game.homingMissiles.push({
        x: startX,
        y: startY,
        vx: 0,
        vy: -HOMING_MISSILE_SPEED,
        angle: initAngle,
        dmg: baseDmg,
        weakened,
        targetKind: targetObj ? targetObj.kind : null,
        targetRef: targetObj ? targetObj.ref : null,
        life: 2.2,
        trail: []
      });
      game.shotsFired++;
    }
  }
  game.synth.playMissileLaunch();
}

/**
 * RED POWER-UP — High-Frequency Piercing Continuous Straight Laser Beam:
 * Shoots straight through ALL enemy ships, Enforcer Wings & capsules!
 * Deals 0.1 base dmg @ 20x tick rate (~121 ticks/sec = identical 2.0 dmg/cycle per glider)
 * so rapid mobile swipes never phase through targets.
 * Stopped ONLY by crimson Null Threads (chips -0.05/tick = same ~1s shatter) or cyan Flux
 * Threads (converts into slowed red laser-bullets that dissolve after 2.0s).
 */
export function updateContinuousLaserBeams(game, dt = 0) {
  const p = game.player;
    if (
      !p.alive ||
      p.capturedById ||
      isGaugeBurnActive(game) ||
      !hasPowerup(game, 'RED') ||
      !game.redLaserActive
    ) {
    p.laserTickCooldown = 0;
    p.laserFxCooldown = 0;
    game.activeLaserBeams = [];
    return;
  }

  const baseDmg = getPlayerDamageMult(game);
  const weakened = baseDmg < 0.999;
  const fireMult = getPlayerFireCooldownMult(game);
  const tickInterval = (FIRE_COOLDOWN * fireMult) / RED_LASER_TICK_MULT; // 0.00825s (~121 ticks/sec), 1.5x slower in Cyan Field
  const shipOffsets = p.dual ? [-14, 14] : [0];

  // Accumulate exact sub-ticks so 30Hz, 60Hz & 120Hz all produce identical DPS with zero swipe phasing
  p.laserTickCooldown -= dt;
  let tickMult = 0;
  if (p.laserTickCooldown <= 0) {
    tickMult = 1;
    p.laserTickCooldown += tickInterval;
    while (p.laserTickCooldown <= 0 && tickMult < 8) {
      tickMult++;
      p.laserTickCooldown += tickInterval;
    }
    if (p.laserTickCooldown < 0) p.laserTickCooldown = 0;
  }

  const shouldDamageTick = tickMult > 0;
  const shouldFxTick = p.laserFxCooldown <= 0;
  if (shouldFxTick) {
    p.laserFxCooldown = FIRE_COOLDOWN * fireMult; // Standard cadence for laser pulse SFX, refracted bolts & accuracy ticks
  }

  const tickBeamDmg = baseDmg * RED_LASER_TICK_DMG * tickMult; // 0.1 dmg per rapid tick (exact 2.0 dmg per 0.165s)
  const refractBoltDmg = baseDmg * 2.0; // Full 2.0 dmg per refracted Flux Thread red bolt
  const quietTick = !shouldFxTick;

  game.activeLaserBeams = [];

  for (const ox of shipOffsets) {
    const beamX = p.x + ox;
    const beamBottomY = p.y - 16;
    let stopY = 0;
    let threadBlock = null; // { y, kind: 'NULL_THREAD' | 'FLUX_THREAD', idx, trailId }

    // 1) Find the closest Null or Flux Thread blocking/refracting this glider's beam
    for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
      const trail = game.threadTrails[ti];
      let hitSegY = null;
      for (const seg of trail.segments) {
        const yCross = verticalRaySegIntersectY(beamX, beamBottomY, seg.x1, seg.y1, seg.x2, seg.y2);
        if (yCross !== null && (hitSegY === null || yCross > hitSegY)) {
          hitSegY = yCross;
        }
      }
      if (hitSegY !== null && (!threadBlock || hitSegY > threadBlock.y)) {
        threadBlock = {
          y: hitSegY,
          kind: trail.variant === 'NULL' ? 'NULL_THREAD' : 'FLUX_THREAD',
          idx: ti,
          trailId: trail.id
        };
      }
    }

    if (threadBlock) {
      stopY = threadBlock.y;
    }

    // 1b) Mirai Legion Botnets AND Mirai Legion Polymorphs CANNOT be pierced by Continuous Laser!
    // Find the closest Mirai Legion blocker along [stopY .. beamBottomY] and stop the beam on it.
    let botnetBlock = null;
    for (const e of game.enemies) {
      const isMiraiBlocker =
        (e.type === 'BOTNET' && !!e.miraiLegionId) ||
        (e.type === 'POLYMORPH' && !!e.miraiLegionId);
      if (!isMiraiBlocker) continue;
      const beamHalfW = e.hitRadius + 5;
      if (e.y <= beamBottomY && e.y >= stopY && Math.abs(e.x - beamX) <= beamHalfW) {
        if (!botnetBlock || e.y > botnetBlock.y) {
          botnetBlock = { enemy: e, y: e.y };
        }
      }
    }
    if (botnetBlock) {
      threadBlock = null;
      stopY = botnetBlock.y;
    }

    // 1c) Sentry Materialized ByteShield CANNOT be pierced by Continuous Laser!
    let byteShieldBlock = null;
    for (const e of game.enemies) {
      if (!isSentryByteShieldActive(e)) continue;
      const halfW = SENTRY_SHIELD_HALF_W * clamp(e.shieldProg || 0, 0, 1);
      if (Math.abs(beamX - e.x) > halfW + 4) continue;
      const arcY = getSentryByteShieldY(e, beamX);
      if (arcY <= beamBottomY && arcY >= stopY) {
        if (!byteShieldBlock || arcY > byteShieldBlock.y) {
          byteShieldBlock = { enemy: e, y: arcY };
        }
      }
    }
    if (byteShieldBlock) {
      threadBlock = null;
      botnetBlock = null;
      stopY = byteShieldBlock.y;
    }

    const hardStopBlock = !!(botnetBlock || byteShieldBlock);
    let beamHitAny = !!(threadBlock || byteShieldBlock);

    // 2) Pop any floating Power-Up Capsules pierced by the beam (stacks without canceling laser)
    for (let ci = game.capsules.length - 1; ci >= 0; ci--) {
      const cap = game.capsules[ci];
      if (cap.y <= beamBottomY && (hardStopBlock ? cap.y > stopY : cap.y >= stopY) && Math.abs(cap.x - beamX) <= cap.hitRadius + 4) {
        beamHitAny = true;
        destroyAndCollectCapsule(game, ci);
      }
    }

    const impacts = [];

    // 3) Pierce ALL Enforcer Wings along the beam segment [stopY .. beamBottomY]
    for (let li = game.enforcerWings.length - 1; li >= 0; li--) {
      const ew = game.enforcerWings[li];
      if (ew.y <= beamBottomY && (hardStopBlock ? ew.y > stopY : ew.y >= stopY) && Math.abs(ew.x - beamX) <= 18) {
        impacts.push(ew.y);
        beamHitAny = true;
        if (shouldDamageTick) {
          damageEnforcerWing(game, li, tickBeamDmg, quietTick);
        }
      }
    }

    // 4) Pierce ALL Enemy Ships along the beam segment [stopY .. beamBottomY] (snapshot-safe!)
    //    When blocked by a Mirai Legion Botnet or Sentry ByteShield, nothing behind stopY takes damage!
    for (const e of [...game.enemies]) {
      const ei = game.enemies.indexOf(e);
      if (ei < 0 || e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0) continue;
      const beamHalfW = e.hitRadius + 5;
      const withinSeg = byteShieldBlock
        ? (e.y <= beamBottomY && e.y > stopY + 0.001)
        : (botnetBlock
          ? (e === botnetBlock.enemy || (e.y <= beamBottomY && e.y > stopY + 0.001))
          : (e.y <= beamBottomY && e.y >= stopY));
      if (withinSeg && Math.abs(e.x - beamX) <= beamHalfW) {
        impacts.push(e.y);
        beamHitAny = true;
        if (shouldDamageTick) {
          const isFluxBoss = e.type === 'FLUX_ENFORCER' || e.type === 'MASTER_FLUX_ENFORCER';
          const isNullBoss = e.type === 'NULL_ENFORCER' || e.type === 'MASTER_NULL_ENFORCER';
          const isNormalTier = e.type === 'DRONE' || e.type === 'INTERCEPTOR';
          const finalDmg = isNormalTier
            ? tickBeamDmg * RED_LASER_VS_NORMAL_MULT
            : (isFluxBoss
              ? tickBeamDmg * RED_LASER_VS_FLUX_MULT
              : (isNullBoss ? tickBeamDmg * RED_LASER_VS_NULL_MULT : tickBeamDmg));
          damageEnemy(
            game,
            ei,
            finalDmg,
            beamX,
            e.y,
            isFluxBoss ? COLORS.nullRed : COLORS.white,
            quietTick,
            { source: 'RED' }
          );
        }
      }
    }

    if (byteShieldBlock) {
      impacts.push(stopY);
      if (shouldDamageTick) {
        damageSentryByteShield(game, byteShieldBlock.enemy, tickBeamDmg, beamX, stopY, quietTick);
      }
    }

    // 5) Resolve Null Thread chipping & Flux Thread laser refraction (1.5x faster than other refracted bullets; 10 refractions shatter Flux Thread!)
    if (shouldFxTick) {
      game.shotsFired++;
      if (beamHitAny) game.shotsHit++;
    }
    if (threadBlock && threadBlock.kind === 'NULL_THREAD' && shouldDamageTick) {
      const trail = game.threadTrails[threadBlock.idx];
      if (trail && trail.id === threadBlock.trailId) {
        trail.hitsRemaining -= RED_LASER_THREAD_CHIP * tickMult;
        trail.flashTimer = 0.14;
        if (trail.hitsRemaining <= 0.001) {
          shatterThreadTrail(game, threadBlock.idx, beamX, stopY, COLORS.nullRed);
        } else if (shouldFxTick) {
          game.synth.playThreadDeflect();
          game.spawnDeleteBurst(beamX, stopY, COLORS.amber, 5, 95);
        }
      }
    } else if (threadBlock && threadBlock.kind === 'FLUX_THREAD' && shouldFxTick) {
      // Refract Continuous Laser into slowed red laser-bullets moving 1.5x faster than regular refracted bullets!
      game.playerBullets.push({
        x: beamX,
        y: stopY - 6,
        vy: -(PLAYER_BULLET_SPEED / FLUX_THREAD_BULLET_SLOW) * RED_LASER_FLUX_REFRACT_SPEED_MULT,
        dmg: refractBoltDmg,
        weakened,
        purple: false,
        redLaserBullet: true,
        slowedByFlux: true,
        dissolveTimer: 0,
        dissolveMax: 0,
        skipAccuracyHit: true
      });
      const trail = game.threadTrails[threadBlock.idx];
      if (trail && trail.id === threadBlock.trailId) {
        trail.hitsRemaining -= 1;
        trail.flashTimer = 0.14;
        if (trail.hitsRemaining <= 0.001) {
          shatterThreadTrail(game, threadBlock.idx, beamX, stopY, COLORS.cyan);
        } else {
          game.synth.playShotSlow();
          game.spawnDeleteBurst(beamX, stopY, COLORS.cyan, 4, 65);
          game.spawnDeleteBurst(beamX, stopY, COLORS.nullRed, 3, 55);
        }
      }
    }

    const miraiHitCol = botnetBlock
      ? (botnetBlock.enemy.type === 'POLYMORPH'
        ? (botnetBlock.enemy.miraiArchetype === 'DEFENSE' ? COLORS.miraiDefCoral : COLORS.miraiOffViolet)
        : (botnetBlock.enemy.miraiArchetype === 'DEFENSE' ? COLORS.miraiDefCobalt : COLORS.miraiOffMint))
      : COLORS.nullRed;

    game.activeLaserBeams.push({
      offsetX: ox,
      x: beamX,
      y1: beamBottomY,
      y2: stopY,
      weakened,
      hit: !!(threadBlock || botnetBlock || byteShieldBlock),
      hitColor: byteShieldBlock
        ? COLORS.forcefieldIce
        : (botnetBlock ? miraiHitCol : (threadBlock && threadBlock.kind === 'FLUX_THREAD' ? COLORS.cyan : COLORS.nullRed)),
      impacts
    });
  }

  if (shouldFxTick) {
    game.synth.playContinuousLaserTick();
  }

  // Drain Red Laser slot ONLY while actively firing (single rate even in Dual-Fighter!)
  if (dt > 0) {
    consumePowerupEnergy(game, 'RED', RED_LASER_DRAIN_PER_SEC * dt);
  }
}

export function updateArcWavesAndCannon(game, dt) {
  const aw = game.arcWaveState;
  if (aw.auraFade > 0) aw.auraFade = Math.max(0, aw.auraFade - dt);

  // Double-tap Cannon Overcharge: 3.0s auto-fire fallback if user doesn't tap a 2nd time
  // (paused while fire-jammed or charging Zero-Day Payload!)
  const zeroDayCharging = !!(game.zeroDayState && game.zeroDayState.phase === 'CHARGING');
  if (
    aw.phase === 'CANNON_CHARGING' &&
    game.player.alive &&
    !game.player.capturedById &&
    (game.player.fireJamTimer || 0) <= 0 &&
    !zeroDayCharging &&
    !isGaugeBurnActive(game)
  ) {
    aw.cannonTimer -= dt;
    if (Math.random() < 0.35) {
      game.spawnDeleteBurst(
        game.player.x + (Math.random() - 0.5) * 26,
        game.player.y + (Math.random() - 0.5) * 20,
        COLORS.purpleBright,
        1,
        55,
        'PLAYER'
      );
    }
    if (aw.cannonTimer <= 0) {
      fireCannonShot(game);
      aw.auraFade = 0.55;
      removePowerupSlot(game, 'PURPLE', true);
    }
  }

  // Update active wider Arc Waves (void enemy projectiles + regular bullet damage)
  for (let i = game.arcWaves.length - 1; i >= 0; i--) {
    const w = game.arcWaves[i];
    w.y += w.vy * dt;
    w.radius = Math.min(w.maxRadius, w.radius + 48 * dt);

    if (w.y < -50) {
      game.arcWaves.splice(i, 1);
      continue;
    }

    // 1) Void enemy projectiles on contact
    for (let bi = game.enemyBullets.length - 1; bi >= 0; bi--) {
      const eb = game.enemyBullets[bi];
      const dx = eb.x - w.x;
      const dy = eb.y - w.y;
      if (Math.abs(dx) <= w.radius + 6 && dy >= -24 && dy <= 18) {
        game.spawnDeleteBurst(eb.x, eb.y, COLORS.purpleBright, 6, 95);
        game.synth.playProjectileVoid();
        game.enemyBullets.splice(bi, 1);
      }
    }

    // 2) Chip Null Threads once per wave
    for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
      const trail = game.threadTrails[ti];
      if (trail.variant !== 'NULL' || w.hitThreadIds.has(trail.id)) continue;
      let touched = false;
      for (const seg of trail.segments) {
        if (distToSeg(w.x, w.y, seg.x1, seg.y1, seg.x2, seg.y2) <= w.radius * 0.72) {
          touched = true;
          break;
        }
      }
      if (touched) {
        w.hitThreadIds.add(trail.id);
        trail.hitsRemaining -= 1;
        trail.flashTimer = 0.14;
        if (trail.hitsRemaining <= 0) {
          shatterThreadTrail(game, ti, w.x, w.y, COLORS.nullRed);
        } else {
          game.synth.playThreadDeflect();
        }
      }
    }

    // 3) Damage Enforcer Wings
    for (let li = game.enforcerWings.length - 1; li >= 0; li--) {
      const ew = game.enforcerWings[li];
      if (w.hitEnforcerWings.has(ew)) continue;
      if (Math.abs(ew.x - w.x) <= w.radius + 10 && Math.abs(ew.y - w.y) <= 22) {
        w.hitEnforcerWings.add(ew);
        damageEnforcerWing(game, li, w.dmg);
      }
    }

    // 3b) Sentry ByteShield stops Arc Waves (Arc Wave CANNOT phase through ByteShield!)
    let stoppedByByteShield = false;
    for (const e of [...game.enemies]) {
      if (!isSentryByteShieldActive(e)) continue;
      const halfW = SENTRY_SHIELD_HALF_W * clamp(e.shieldProg || 0, 0, 1);
      if (Math.abs(e.x - w.x) <= w.radius + halfW) {
        const hitX = clamp(w.x, e.x - halfW, e.x + halfW);
        const arcY = getSentryByteShieldY(e, hitX);
        if (w.y >= arcY - 14 && w.y <= arcY + 18) {
          damageSentryByteShield(game, e, w.dmg, hitX, arcY, false);
          game.spawnDeleteBurst(hitX, arcY, COLORS.purpleBright, 8, 120, 'PLAYER');
          stoppedByByteShield = true;
          break;
        }
      }
    }
    if (stoppedByByteShield) {
      game.arcWaves.splice(i, 1);
      continue;
    }

    // 4) Damage Enemies (snapshot-safe against Centoid multi-segment splices)
    for (const e of [...game.enemies]) {
      const ei = game.enemies.indexOf(e);
      if (ei < 0 || e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0 || w.hitEnemyIds.has(e.id)) continue;
      if (Math.abs(e.x - w.x) <= w.radius + e.hitRadius * 0.7 && Math.abs(e.y - w.y) <= e.hitRadius + 16) {
        w.hitEnemyIds.add(e.id);
        damageEnemy(game, ei, w.dmg, e.x, e.y, COLORS.purpleBright, false, { source: 'PURPLE' });
      }
    }

    // 5) Pop floating Power-Up Capsules swept by the Arc Wave
    for (let ci = game.capsules.length - 1; ci >= 0; ci--) {
      const cap = game.capsules[ci];
      if (Math.abs(cap.x - w.x) <= w.radius + cap.hitRadius * 0.7 && Math.abs(cap.y - w.y) <= cap.hitRadius + 16) {
        destroyAndCollectCapsule(game, ci);
      }
    }
  }

  // Update Purple Cannon Shots -> explode in AOE ONLY on hitting an enemy, wing, or capsule (never auto-detonates in midair!)
  for (let i = game.cannonShots.length - 1; i >= 0; i--) {
    const c = game.cannonShots[i];
    c.y += c.vy * dt;
    c.trail.push({ x: c.x, y: c.y });
    if (c.trail.length > 9) c.trail.shift();

    let detonated = false;
    const bsHit = hitTestSentryByteShield(game, c.x, c.y, c.radius);
    if (bsHit) {
      detonated = true;
    }
    if (!detonated) {
      for (const ew of game.enforcerWings) {
        if (Math.hypot(c.x - ew.x, c.y - ew.y) <= c.radius + 16) {
          detonated = true;
          break;
        }
      }
    }
    if (!detonated) {
      for (const e of game.enemies) {
        if (e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0) continue;
        if (Math.hypot(c.x - e.x, c.y - e.y) <= c.radius + e.hitRadius) {
          detonated = true;
          break;
        }
      }
    }
    if (!detonated) {
      for (const cap of game.capsules) {
        if (Math.hypot(c.x - cap.x, c.y - cap.y) <= c.radius + cap.hitRadius) {
          detonated = true;
          break;
        }
      }
    }

    if (detonated) {
      detonateCannonShot(game, c.x, c.y, c.dmg, c.aoeRadius);
      game.cannonShots.splice(i, 1);
    } else if (c.y < -40) {
      game.cannonShots.splice(i, 1);
    }
  }

  // Update expanding AOE blast shockwaves
  for (let i = game.aoeBlasts.length - 1; i >= 0; i--) {
    const bl = game.aoeBlasts[i];
    bl.life -= dt;
    const prog = clamp(1 - bl.life / bl.maxLife, 0, 1);
    bl.radius = lerp(18, bl.maxRadius, 1 - Math.pow(1 - prog, 2.6));
    if (bl.life <= 0) game.aoeBlasts.splice(i, 1);
  }
}

export function updatePlayerBullets(game, dt) {
  for (let i = game.playerBullets.length - 1; i >= 0; i--) {
    const b = game.playerBullets[i];
    if (b.vx) b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Regular bullets slowed by a cyan Flux Thread dissolve after 2.0 seconds (converted Red Laser bolts never dissolve!)
    if (b.slowedByFlux && !b.redLaserBullet && b.dissolveMax > 0) {
      b.dissolveTimer -= dt;
      if (b.dissolveTimer <= 0) {
        game.spawnDeleteBurst(b.x, b.y, COLORS.cyan, 3, 45);
        game.playerBullets.splice(i, 1);
        continue;
      }
    }

    if (b.y < -24 || b.y > LOGICAL_H + 24 || b.x < -24 || b.x > LOGICAL_W + 24) {
      game.playerBullets.splice(i, 1);
      continue;
    }

    let removed = false;

    // 1) Check Threads
    for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
      const trail = game.threadTrails[ti];
      let hitThread = false;
      for (const seg of trail.segments) {
        if (distToSeg(b.x, b.y, seg.x1, seg.y1, seg.x2, seg.y2) < 9) {
          hitThread = true;
          break;
        }
      }
      if (hitThread) {
        if (trail.variant === 'FLUX') {
          if (!b.slowedByFlux) {
            b.slowedByFlux = true;
            b.vy /= FLUX_THREAD_BULLET_SLOW;
            if (!b.redLaserBullet) {
              b.dissolveTimer = SLOWED_BULLET_DISSOLVE_TIME;
              b.dissolveMax = SLOWED_BULLET_DISSOLVE_TIME;
            }
            trail.hitsRemaining -= 1;
            trail.flashTimer = 0.14;
            if (trail.hitsRemaining <= 0) {
              shatterThreadTrail(game, ti, b.x, b.y, COLORS.cyan);
            } else {
              game.synth.playShotSlow();
              game.spawnDeleteBurst(b.x, b.y, COLORS.cyan, 4, 55);
            }
            break;
          }
        } else {
          // Crimson Null Threads block regular/purple/laser-bolt shots (5 hits to shatter)
          trail.hitsRemaining -= 1;
          trail.flashTimer = 0.14;
          removed = true;
          if (trail.hitsRemaining <= 0) {
            shatterThreadTrail(game, ti, b.x, b.y, COLORS.nullRed);
          } else {
            game.synth.playThreadDeflect();
            game.spawnDeleteBurst(b.x, b.y, COLORS.amber, 5, 95);
          }
          break;
        }
      }
    }
    if (removed) {
      game.playerBullets.splice(i, 1);
      continue;
    }

    // 2) Friendly-fire against Captured Fighter(s) (respect brief capture grace)
    const capList = Array.isArray(game.capturedFighters) ? game.capturedFighters : [];
    for (let cfi = capList.length - 1; cfi >= 0; cfi--) {
      const cf = capList[cfi];
      if (cf.friendlyFireGrace <= 0 && Math.hypot(b.x - cf.x, b.y - cf.y) < 15) {
        const owner = game.enemies.find(e => e.id === cf.ownerId);
        if (owner) owner.hasCapturedShip = false;
        game.spawnDeleteBurst(cf.x, cf.y, '#ffffff', 22, 190);
        game.spawnPopup(cf.x, cf.y, 'CAPTURED SHIP DESTROYED', COLORS.nullRed, 1.3);
        capList.splice(cfi, 1);
        game.capturedFighter = capList[0] || null;
        game.synth.playDeleteBurst(true);
        removed = true;
        break;
      }
    }
    if (removed) {
      game.playerBullets.splice(i, 1);
      continue;
    }

    // 2b) Destructible floating Power-Up Capsules (shoot to break & activate)
    for (let ci = game.capsules.length - 1; ci >= 0; ci--) {
      const cap = game.capsules[ci];
      if (Math.hypot(b.x - cap.x, b.y - cap.y) < cap.hitRadius) {
        if (!b.skipAccuracyHit) game.shotsHit++;
        destroyAndCollectCapsule(game, ci);
        removed = true;
        break;
      }
    }
    if (removed) {
      game.playerBullets.splice(i, 1);
      continue;
    }

    // 3) Check Enforcer Wings
    for (let li = game.enforcerWings.length - 1; li >= 0; li--) {
      const ew = game.enforcerWings[li];
      if (Math.hypot(b.x - ew.x, b.y - ew.y) < 16) {
        if (!b.skipAccuracyHit) game.shotsHit++;
        damageEnforcerWing(game, li, b.dmg);
        removed = true;
        break;
      }
    }
    if (removed) {
      game.playerBullets.splice(i, 1);
      continue;
    }

    // 3b) Check Sentry ByteShields (intercept shots cleanly in front of Sentry & backline)
    const bsHitBullet = hitTestSentryByteShield(game, b.x, b.y, 4);
    if (bsHitBullet) {
      if (!b.skipAccuracyHit) game.shotsHit++;
      damageSentryByteShield(game, bsHitBullet, b.dmg, b.x, b.y, false);
      game.playerBullets.splice(i, 1);
      continue;
    }

    // 4) Check Enemies
    for (let ei = game.enemies.length - 1; ei >= 0; ei--) {
      const e = game.enemies[ei];
      if (e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0) continue;
      if (Math.hypot(b.x - e.x, b.y - e.y) < e.hitRadius) {
        if (!b.skipAccuracyHit) game.shotsHit++;
        const isFluxBoss = e.type === 'FLUX_ENFORCER' || e.type === 'MASTER_FLUX_ENFORCER';
        const isNullBoss = e.type === 'NULL_ENFORCER' || e.type === 'MASTER_NULL_ENFORCER';
        const isNormalTier = e.type === 'DRONE' || e.type === 'INTERCEPTOR';
        const finalDmg = b.redLaserBullet
          ? (isNormalTier
            ? b.dmg * RED_LASER_VS_NORMAL_MULT
            : (isFluxBoss
              ? b.dmg * RED_LASER_VS_FLUX_MULT
              : (isNullBoss ? b.dmg * RED_LASER_VS_NULL_MULT : b.dmg)))
          : b.dmg;
        const sparkCol = b.zeroDayBullet
          ? COLORS.payloadTeal
          : (b.redLaserBullet ? COLORS.nullRed : COLORS.white);
        const bSrc = b.cloneBolt
          ? 'CLONE'
          : (b.redLaserBullet
            ? 'RED'
            : (b.ricochet
              ? 'YELLOW'
              : (b.zeroDayBullet ? 'PAYLOAD' : (b.purple ? 'PURPLE' : 'STANDARD'))));
        damageEnemy(game, ei, finalDmg, b.x, b.y, sparkCol, false, { source: bSrc });
        // Zero-Day bullets: 5% chance to infect non-infected entities OR restart the 8s timer on infected entities!
        if (b.zeroDayBullet && game.enemies.indexOf(e) >= 0 && Math.random() < ZERO_DAY_BULLET_INFECT_CHANCE) {
          tryInfectEnemy(game, e, 4, false, { allowRefresh: true });
        }
        removed = true;
        break;
      }
    }
    if (removed) {
      game.playerBullets.splice(i, 1);
    }
  }
}

export function updateHomingMissiles(game, dt) {
  const isTrackableAhead = (m, ref) => {
    if (!ref || ref.ghostOffscreen || ref.bitBugHidden) return false;
    // Strict ±2 planes (76px each side) forward tracking corridor — never spins back or chases cross-screen!
    return ref.y <= m.y - 4 && Math.abs(ref.x - m.x) <= HOMING_TRACK_HALF_WIDTH;
  };

  for (let i = game.homingMissiles.length - 1; i >= 0; i--) {
    const m = game.homingMissiles[i];
    m.life -= dt;

    let validTarget = null;
    if (m.targetKind === 'CAPSULE' && game.capsules.includes(m.targetRef) && isTrackableAhead(m, m.targetRef)) {
      validTarget = m.targetRef;
    } else if (m.targetKind === 'ENEMY' && game.enemies.includes(m.targetRef) && isTrackableAhead(m, m.targetRef)) {
      validTarget = m.targetRef;
    } else if (m.targetKind === 'ENFORCER_WING' && game.enforcerWings.includes(m.targetRef) && isTrackableAhead(m, m.targetRef)) {
      validTarget = m.targetRef;
    } else {
      m.targetKind = null;
      m.targetRef = null;
      let bestD = Infinity;
      for (const cap of game.capsules) {
        if (!isTrackableAhead(m, cap)) continue;
        const d = Math.hypot(cap.x - m.x, cap.y - m.y);
        if (d < bestD) {
          bestD = d;
          validTarget = cap;
          m.targetKind = 'CAPSULE';
          m.targetRef = cap;
        }
      }
      for (const e of game.enemies) {
        if (!isTrackableAhead(m, e)) continue;
        const d = Math.hypot(e.x - m.x, e.y - m.y);
        if (d < bestD) {
          bestD = d;
          validTarget = e;
          m.targetKind = 'ENEMY';
          m.targetRef = e;
        }
      }
      for (const ew of game.enforcerWings) {
        if (!isTrackableAhead(m, ew)) continue;
        const d = Math.hypot(ew.x - m.x, ew.y - m.y);
        if (d < bestD) {
          bestD = d;
          validTarget = ew;
          m.targetKind = 'ENFORCER_WING';
          m.targetRef = ew;
        }
      }
    }

    const forwardAng = -Math.PI / 2;
    const desired = validTarget ? Math.atan2(validTarget.y - m.y, validTarget.x - m.x) : forwardAng;
    let diff = desired - m.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const maxTurn = (validTarget ? 5.0 : 3.2) * dt;
    // Clamp strictly inside a forward cone (±48 deg) so missiles never spin in circles!
    m.angle = clamp(m.angle + clamp(diff, -maxTurn, maxTurn), forwardAng - 0.84, forwardAng + 0.84);

    m.vx = Math.cos(m.angle) * HOMING_MISSILE_SPEED;
    m.vy = Math.sin(m.angle) * HOMING_MISSILE_SPEED;
    m.x += m.vx * dt;
    m.y += m.vy * dt;

    m.trail.push({ x: m.x, y: m.y });
    if (m.trail.length > 12) m.trail.shift();

    if (m.life <= 0 || m.y < -30 || m.y > LOGICAL_H + 30 || m.x < -30 || m.x > LOGICAL_W + 30) {
      game.homingMissiles.splice(i, 1);
      continue;
    }

    let removed = false;

    // 0) Detached Wraith ranged blades intercept & block Homing Missiles
    if (interceptHomingMissileWithWraithBlades(game, m, {
      spawnBurst: (g, x, y, col, n, spd) => g.spawnDeleteBurst(x, y, col, n, spd, 'PLAYER'),
      spawnScorePopup: (g, x, y, txt, col) => g.spawnPopup(x, y, txt, col, 0.72)
    })) {
      game.homingMissiles.splice(i, 1);
      continue;
    }

    // 1) Breaks crimson Null Threads in ONE HIT
    for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
      const trail = game.threadTrails[ti];
      if (trail.variant !== 'NULL') continue;
      let hitNullThread = false;
      for (const seg of trail.segments) {
        if (distToSeg(m.x, m.y, seg.x1, seg.y1, seg.x2, seg.y2) < 11) {
          hitNullThread = true;
          break;
        }
      }
      if (hitNullThread) {
        shatterThreadTrail(game, ti, m.x, m.y, COLORS.nullRed);
        removed = true;
        break;
      }
    }
    if (removed) {
      game.homingMissiles.splice(i, 1);
      continue;
    }

    // 2) Check Enforcer Wings
    for (let li = game.enforcerWings.length - 1; li >= 0; li--) {
      const ew = game.enforcerWings[li];
      if (Math.hypot(m.x - ew.x, m.y - ew.y) < 18) {
        game.shotsHit++;
        damageEnforcerWing(game, li, m.dmg);
        removed = true;
        break;
      }
    }
    if (removed) {
      game.homingMissiles.splice(i, 1);
      continue;
    }

    // 2b) Check destructible floating Power-Up Capsules
    for (let ci = game.capsules.length - 1; ci >= 0; ci--) {
      const cap = game.capsules[ci];
      if (Math.hypot(m.x - cap.x, m.y - cap.y) < cap.hitRadius) {
        game.shotsHit++;
        destroyAndCollectCapsule(game, ci);
        removed = true;
        break;
      }
    }
    if (removed) {
      game.homingMissiles.splice(i, 1);
      continue;
    }

    // 2c) Check Sentry ByteShields (block missiles in front of Sentry)
    const bsHitMissile = hitTestSentryByteShield(game, m.x, m.y, 5);
    if (bsHitMissile) {
      game.shotsHit++;
      damageSentryByteShield(game, bsHitMissile, m.dmg, m.x, m.y, false);
      game.homingMissiles.splice(i, 1);
      continue;
    }

    // 3) Check Enemies (+50% damage vs Elite/Master Null Enforcers; -50% damage vs Elite/Master Flux Enforcers)
    for (let ei = game.enemies.length - 1; ei >= 0; ei--) {
      const e = game.enemies[ei];
      if (e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0) continue;
      if (Math.hypot(m.x - e.x, m.y - e.y) < e.hitRadius + 3) {
        game.shotsHit++;
        const isNullBoss = e.type === 'NULL_ENFORCER' || e.type === 'MASTER_NULL_ENFORCER';
        const isFluxBoss = e.type === 'FLUX_ENFORCER' || e.type === 'MASTER_FLUX_ENFORCER';
        const finalDmg = isNullBoss
          ? m.dmg * HOMING_VS_NULL_MULT
          : (isFluxBoss ? m.dmg * HOMING_VS_FLUX_MULT : m.dmg);
        damageEnemy(game, ei, finalDmg, m.x, m.y, COLORS.cyan, false, { source: 'CYAN' });
        removed = true;
        break;
      }
    }
    if (removed) {
      game.homingMissiles.splice(i, 1);
    }
  }
}

function buildLightningPath(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(3, Math.min(8, Math.round(dist / 22)));
  const nx = dist > 0.1 ? -dy / dist : 1;
  const ny = dist > 0.1 ? dx / dist : 0;
  const pts = [{ x: x1, y: y1 }];
  for (let s = 1; s < steps; s++) {
    const f = s / steps;
    const jitter = (Math.random() - 0.5) * 18;
    pts.push({ x: x1 + dx * f + nx * jitter, y: y1 + dy * f + ny * jitter });
  }
  pts.push({ x: x2, y: y2 });
  return pts;
}

function inFront270Arc(dx, dy) {
  // Screen-space straight down (rear) is +PI/2 (+90 deg).
  // Front 270-degree arc excludes ONLY the rear 90-degree wedge (+45 deg .. +135 deg).
  if (dx === 0 && dy === 0) return true;
  const ang = Math.atan2(dy, dx);
  return !(ang > Math.PI * 0.25 && ang < Math.PI * 0.75);
}

/**
 * YELLOW POWER-UP — Chain Lightning (Reworked):
 * Fires 3 individual lightning bolt lines over 0.50s (1 shot each = 3 ammo, 0.80s cooldown)
 * across a front 270-degree radius (~4 fighters = 152px, edge-to-edge);
 * each bolt independently prefers an unhit target inside the arc (enemies, Enforcer Wings,
 * capsules, AND enemy bullets), deals 1.0 base dmg, and chains edge-to-edge (118px) to +4 targets!
 */
export function fireChainLightning(game, shipOffsets, baseDmg, _weakened, boltIdx = 0, burstExcludeSet = null) {
  const p = game.player;
  p.lightningActiveTimer = 0.36;
  p.lightningShieldTimer = CHAIN_LIGHTNING_SHIELD_DUR;
  const dmg = baseDmg * CHAIN_LIGHTNING_DMG;
  // Randomized forward-hull emitter jitter so bolts spark out organically rather than on a fixed grid
  const emitX = (Math.random() - 0.5) * 14;
  const emitY = -4 - Math.random() * 7;

  for (const ox of shipOffsets) {
    const startX = p.x + ox + emitX;
    const startY = p.y + emitY;
    const noseY = p.y - 16;
    game.shotsFired++;

    // 1) Find closest primary target inside the front 270-degree radius (edge-to-edge!),
    //    strongly preferring a fresh target not yet picked by an earlier bolt in this 3-bolt salvo.
    let bestFresh = null;
    let bestFreshDist = CHAIN_LIGHTNING_RANGE;
    let bestAny = null;
    let bestAnyDist = CHAIN_LIGHTNING_RANGE;

    const considerPrimary = (kind, ref, tx, ty, r) => {
      const dx = tx - startX;
      const dy = ty - startY;
      if (!inFront270Arc(dx, dy)) return;
      const edgeDist = Math.max(0, Math.hypot(dx, dy) - r);
      if (edgeDist > CHAIN_LIGHTNING_RANGE) return;

      const alreadyUsed = burstExcludeSet && burstExcludeSet.has(ref);
      if (!alreadyUsed && edgeDist <= bestFreshDist) {
        bestFreshDist = edgeDist;
        bestFresh = { kind, ref, x: tx, y: ty, radius: r };
      }
      if (edgeDist <= bestAnyDist) {
        bestAnyDist = edgeDist;
        bestAny = { kind, ref, x: tx, y: ty, radius: r };
      }
    };

    for (const e of game.enemies) {
      if (e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0) continue;
      if (isSentryByteShieldActive(e) && startY > e.y + 8) {
        const halfW = SENTRY_SHIELD_HALF_W * clamp(e.shieldProg || 0, 0, 1);
        const bx = clamp(startX, e.x - halfW, e.x + halfW);
        const by = getSentryByteShieldY(e, bx);
        considerPrimary('BYTESHIELD', e, bx, by, 10);
      } else {
        considerPrimary('ENEMY', e, e.x, e.y, e.hitRadius);
      }
    }
    for (const ew of game.enforcerWings) {
      considerPrimary('ENFORCER_WING', ew, ew.x, ew.y, 14);
    }
    for (const cap of game.capsules) {
      considerPrimary('CAPSULE', cap, cap.x, cap.y, cap.hitRadius);
    }
    for (const eb of game.enemyBullets) {
      considerPrimary('ENEMY_BULLET', eb, eb.x, eb.y, 6);
    }

    const primary = bestFresh || bestAny;
    if (primary && burstExcludeSet) {
      burstExcludeSet.add(primary.ref);
    }

    if (!primary) {
      // No target in 270-degree radius: check if a crimson Null Thread lies straight ahead to chip it
      const endY = Math.max(8, noseY - CHAIN_LIGHTNING_RANGE);
      let blockedY = endY;
      let blockedTrailIdx = -1;
      for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
        const trail = game.threadTrails[ti];
        if (trail.variant !== 'NULL') continue;
        for (const seg of trail.segments) {
          const yCross = verticalRaySegIntersectY(startX, noseY, seg.x1, seg.y1, seg.x2, seg.y2);
          if (yCross !== null && yCross >= endY && yCross > blockedY) {
            blockedY = yCross;
            blockedTrailIdx = ti;
          }
        }
      }
      if (blockedTrailIdx >= 0) {
        const trail = game.threadTrails[blockedTrailIdx];
        if (trail) {
          trail.hitsRemaining -= 1;
          trail.flashTimer = 0.14;
          if (trail.hitsRemaining <= 0.001) {
            shatterThreadTrail(game, blockedTrailIdx, startX, blockedY, COLORS.nullRed);
          } else {
            game.synth.playThreadDeflect();
          }
        }
        game.lightningBolts.push({
          segments: [buildLightningPath(startX, noseY, startX, blockedY)],
          life: 0.28,
          maxLife: 0.28
        });
      } else {
        // Organic, randomized real-lightning discharge across the front 270-degree arc (never clockwork!)
        const recentAngles = Array.isArray(game._recentLightningAngles) ? game._recentLightningAngles : [];
        let arcAngle = -Math.PI * 0.5 + (Math.random() - 0.5) * (Math.PI * 1.44);
        let bestCandidate = arcAngle;
        let bestMinSep = -1;
        for (let attempt = 0; attempt < 12; attempt++) {
          const cand = -Math.PI * 0.5 + (Math.random() - 0.5) * (Math.PI * 1.44);
          let minSep = Math.PI;
          for (const prevAng of recentAngles) {
            const sep = Math.abs(cand - prevAng);
            if (sep < minSep) minSep = sep;
          }
          if (minSep > bestMinSep) {
            bestMinSep = minSep;
            bestCandidate = cand;
          }
          if (minSep >= 0.62) {
            bestCandidate = cand;
            break;
          }
        }
        arcAngle = bestCandidate;
        recentAngles.push(arcAngle);
        if (recentAngles.length > 3) recentAngles.shift();
        game._recentLightningAngles = recentAngles;

        const reach = CHAIN_LIGHTNING_RANGE * (0.72 + Math.random() * 0.28);
        const ex = clamp(startX + Math.cos(arcAngle) * reach, 10, LOGICAL_W - 10);
        const ey = clamp(startY + Math.sin(arcAngle) * reach, 10, LOGICAL_H - 10);
        const mainTrunk = buildLightningPath(startX, startY, ex, ey);
        const boltSegments = [mainTrunk];

        // Sprout 1-2 natural forked lightning offshoots along the main trunk
        if (mainTrunk.length >= 4) {
          const branchCount = Math.random() < 0.65 ? 2 : 1;
          const firstForkSign = Math.random() < 0.5 ? -1 : 1;
          for (let b = 0; b < branchCount; b++) {
            const pivotIdx = 1 + Math.floor(Math.random() * (mainTrunk.length - 2));
            const pivot = mainTrunk[pivotIdx];
            const forkSign = b === 0 ? firstForkSign : -firstForkSign;
            const forkDir = forkSign * (0.34 + Math.random() * 0.48);
            const forkAngle = arcAngle + forkDir;
            const forkLen = reach * (0.24 + Math.random() * 0.22);
            const fx = clamp(pivot.x + Math.cos(forkAngle) * forkLen, 8, LOGICAL_W - 8);
            const fy = clamp(pivot.y + Math.sin(forkAngle) * forkLen, 8, LOGICAL_H - 8);
            boltSegments.push(buildLightningPath(pivot.x, pivot.y, fx, fy));
          }
        }

        const boltLife = 0.24 + Math.random() * 0.12;
        game.lightningBolts.push({
          segments: boltSegments,
          branchStartIdx: 1,
          life: boltLife,
          maxLife: boltLife
        });
      }
      continue;
    }

    // 2) Build chain sequence: 1 primary + up to 8 additional edge-to-edge short-range jumps!
    //    BYTESHIELD & PULSAR RULE: Chain Lightning CANNOT chain off or onto Sentry ByteShields or Pulsars!
    const chainTargets = [primary];
    const visitedRefs = new Set([primary.ref]);
    let curX = primary.x;
    let curY = primary.y;
    let curRadius = primary.radius;

    const primaryBlocksChain =
      primary.kind === 'BYTESHIELD' ||
      (primary.kind === 'ENEMY' && primary.ref && primary.ref.type === 'PULSAR');
    if (!primaryBlocksChain) {
      for (let jump = 0; jump < CHAIN_LIGHTNING_MAX_JUMPS; jump++) {
        let nextTarget = null;
        let bestJumpDist = CHAIN_LIGHTNING_JUMP_RANGE;

        const considerJump = (kind, ref, tx, ty, r) => {
          if (visitedRefs.has(ref)) return;
          const edgeDist = Math.max(0, Math.hypot(tx - curX, ty - curY) - curRadius - r);
          if (edgeDist <= bestJumpDist) {
            bestJumpDist = edgeDist;
            nextTarget = { kind, ref, x: tx, y: ty, radius: r };
          }
        };

        for (const e of game.enemies) {
          if (isSentryByteShieldActive(e) || e.type === 'PULSAR') continue; // Cannot chain onto ByteShielded Sentry or Pulsar!
          considerJump('ENEMY', e, e.x, e.y, e.hitRadius);
        }
        for (const ew of game.enforcerWings) {
          considerJump('ENFORCER_WING', ew, ew.x, ew.y, 14);
        }
        for (const cap of game.capsules) {
          considerJump('CAPSULE', cap, cap.x, cap.y, cap.hitRadius);
        }
        for (const eb of game.enemyBullets) {
          considerJump('ENEMY_BULLET', eb, eb.x, eb.y, 6);
        }

        if (!nextTarget) break;
        visitedRefs.add(nextTarget.ref);
        chainTargets.push(nextTarget);
        curX = nextTarget.x;
        curY = nextTarget.y;
        curRadius = nextTarget.radius;
      }
    }

    // 3) Record jagged lightning arcs and apply damage / void enemy bullets across the entire chain
    //    Count at most 1 hit per fired lightning bolt toward accuracy!
    if (chainTargets.length > 0) game.shotsHit++;
    const segments = [];
    let prevX = startX;
    let prevY = startY;
    for (const tgt of chainTargets) {
      segments.push(buildLightningPath(prevX, prevY, tgt.x, tgt.y));
      prevX = tgt.x;
      prevY = tgt.y;

      game.spawnDeleteBurst(tgt.x, tgt.y, tgt.kind === 'BYTESHIELD' ? COLORS.forcefieldIce : COLORS.yellow, tgt.kind === 'ENEMY_BULLET' ? 4 : 5, 95);
      if (tgt.kind === 'BYTESHIELD') {
        damageSentryByteShield(game, tgt.ref, dmg, tgt.x, tgt.y, false);
      } else if (tgt.kind === 'ENEMY_BULLET') {
        const bi = game.enemyBullets.indexOf(tgt.ref);
        if (bi >= 0) game.enemyBullets.splice(bi, 1);
      } else if (tgt.kind === 'CAPSULE') {
        const ci = game.capsules.indexOf(tgt.ref);
        if (ci >= 0) destroyAndCollectCapsule(game, ci);
      } else if (tgt.kind === 'ENFORCER_WING') {
        const li = game.enforcerWings.indexOf(tgt.ref);
        if (li >= 0) damageEnforcerWing(game, li, dmg);
      } else if (tgt.kind === 'ENEMY') {
        const ei = game.enemies.indexOf(tgt.ref);
        if (ei >= 0) damageEnemy(game, ei, dmg, tgt.x, tgt.y, COLORS.yellow, false, { source: 'YELLOW' });
      }
    }

    game.lightningBolts.push({
      segments,
      life: 0.32,
      maxLife: 0.32
    });
  }

  game.synth.playChainLightning();
}

/**
 * ELECTRO BALL CANNON (Chain Lightning 4s no-shoot overlay charge finisher):
 * - Fires an electric cannon orb with a moderate AOE (radius 56px = 112px diameter, fits 2 Elites) dealing 3 dmg.
 * - Direct-hit target has ALL ranged attacks, summons (Enforcer Wings, Tractor Beam, Pulsar Orbs, Polymorph magnet)
 *   and Botnet attacks disabled for 5.0 seconds!
 * - Chains lightning off the impact to at most 2 other targets (CHAIN_LIGHTNING_CANNON_MAX_JUMPS = 2).
 */
export function fireElectroBallCannon(game, baseDmg) {
  const p = game.player;
  if (!p || !p.alive || p.capturedById) return;
  if (!game.electroCannonShots) game.electroCannonShots = [];
  const fromDual = !!p.dual;
  game.electroCannonShots.push({
    x: p.x,
    y: p.y - 22,
    vy: -CHAIN_LIGHTNING_CANNON_SPEED,
    radius: 13,
    dmg: baseDmg * CHAIN_LIGHTNING_CANNON_DMG,
    aoeRadius: CHAIN_LIGHTNING_CANNON_AOE_RADIUS,
    fromDual,
    trail: []
  });
  game.shotsFired++;
  game.shake = Math.max(game.shake, 0.14);
  game.synth.playChainLightning();
  game.spawnDeleteBurst(p.x, p.y - 18, COLORS.yellow, 10, 145, 'PLAYER');
  game.spawnPopup(p.x, p.y - 36, fromDual ? 'DUAL ELECTRO CANNON!' : 'ELECTRO CANNON!', COLORS.yellow, 1.2);
}

function disableEnemyFromLightningCannon(game, target, showPopup = false) {
  if (!target || game.enemies.indexOf(target) < 0) return false;
  target.fireDisabledTimer = Math.max(target.fireDisabledTimer || 0, CHAIN_LIGHTNING_CANNON_DISABLE_DUR);
  target.wingSurgeQueue = 0;
  if (target.state === 'BOTNET_LOCK') {
    target.angle = 0;
    target.state = target.miraiLegionId
      ? 'MIRAI_FORMATION'
      : (target.selfOwnerId ? 'POLY_ORBIT' : 'FORMATION');
  }
  if (target.state === 'BEAM_APPROACH' || target.state === 'BEAMING') {
    if (game.activeBeamBoss === target) {
      game.activeBeamBoss = null;
      game.synth.stopTractorBeam();
    }
    target.state = 'FORMATION';
  }
  if (target.isCentoid) {
    const head = game.enemies.find(o => o.isCentoid && o.centoidChainId === target.centoidChainId && o.isCentoidHead);
    if (head) head.fireDisabledTimer = Math.max(head.fireDisabledTimer || 0, CHAIN_LIGHTNING_CANNON_DISABLE_DUR);
  }
  if (showPopup) {
    game.spawnPopup(target.x, target.y - 26, `ATTACKS DISABLED ${CHAIN_LIGHTNING_CANNON_DISABLE_DUR}s!`, COLORS.yellow, 1.25);
  }
  return true;
}

function applyAtomicLightningPushback(game, e, cx, cy, aoeRadius) {
  if (!e || game.enemies.indexOf(e) < 0) return;
  if (e.ghostOffscreen || e.bitBugHidden || e.isCentoid) return;
  if (e.state === 'ENTERING' || e.state === 'MAGNETIZED' || e.state === 'MIRAI_FORMATION' || e.state === 'POLY_ORBIT') return;
  if (e.state === 'BIT_BUG_SPLITTING' || e.state === 'CHALLENGE_ELITE' || e.state === 'CHALLENGE_GUARD' || e.state === 'CHALLENGE_EXTRA') return;

  let dx = e.x - cx;
  let dy = e.y - cy;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    const ang = ((e.id || 1) * 1.6180339) * Math.PI * 2;
    dx = Math.cos(ang);
    dy = Math.sin(ang) - 0.35;
  }
  const norm = Math.max(0.001, Math.hypot(dx, dy));
  const ux = dx / norm;
  const uy = dy / norm;
  const falloff = clamp(1 - (dist / Math.max(1, aoeRadius + (e.hitRadius || 16))) * 0.45, 0.55, 1);

  if (e.state === 'MIRAI_CORE' && e.miraiLegionId && game.miraiLegions && game.miraiLegions.has(e.miraiLegionId)) {
    const leg = game.miraiLegions.get(e.miraiLegionId);
    const shift = Math.round(CHAIN_LIGHTNING_ATOMIC_PUSH_DIST * 0.52 * falloff);
    leg.baseX = clamp((leg.baseX ?? leg.x) + ux * shift, 108, LOGICAL_W - 108);
    leg.baseY = clamp((leg.baseY ?? leg.y) + uy * shift, 96, 256);
    leg.x = clamp(leg.x + ux * shift, 108, LOGICAL_W - 108);
    leg.y = clamp(leg.y + uy * shift, 96, 256);
    return;
  }

  const pushDist = CHAIN_LIGHTNING_ATOMIC_PUSH_DIST * falloff;
  const fromFormation = e.state === 'FORMATION';
  if (fromFormation && !Number.isFinite(e.origHomeX)) {
    e.origHomeX = e.homeX;
    e.origHomeY = e.homeY;
  }
  const maxY = (e.type === 'GHOST_PROCESS' || e.type === 'BIT_BUG')
    ? (LOGICAL_H - 96)
    : (PLAYER_MIN_Y - 28);
  e.bounceStartX = e.x;
  e.bounceStartY = e.y;
  e.bounceEndX = clamp(e.x + ux * pushDist, 28, LOGICAL_W - 28);
  e.bounceEndY = clamp(e.y + uy * pushDist, 48, maxY);
  e.bounceT = 0;
  e.bounceDur = 0.26;
  e.bounceToFormation = fromFormation;
  e.bouncePreserveShield = e.type === 'SENTRY' && e.shieldState === 'ACTIVE' && (e.shieldHp || 0) > 0;
  if (e.type === 'BIT_BUG') {
    e.bitBugBudT = 1;
  }
  e.state = 'BOUNCING';
}

function detonateElectroBallCannon(game, x, y, dmg, aoeRadius, directTarget = null, opts = null) {
  const isAtomic = !!(opts && opts.isAtomic);
  const fromDual = !!(opts && opts.fromDual);
  if (!game.electroAoeBlasts) game.electroAoeBlasts = [];
  const blastDur = isAtomic ? CHAIN_LIGHTNING_ATOMIC_BLAST_DUR : 0.56;
  game.electroAoeBlasts.push({
    x,
    y,
    radius: isAtomic ? 10 : 12,
    maxRadius: aoeRadius,
    life: blastDur,
    maxLife: blastDur,
    variant: isAtomic ? 'ATOMIC' : 'PRIMARY',
    seed: Math.floor(Math.random() * 9999),
    spawnAtomicAfter: (!isAtomic && fromDual)
      ? {
          x: clamp(x, 36, LOGICAL_W - 36),
          y: clamp(y, 52, LOGICAL_H - 48),
          dmg,
          aoeRadius: CHAIN_LIGHTNING_ATOMIC_AOE_RADIUS
        }
      : null
  });
  game.shake = Math.max(game.shake, isAtomic ? 0.30 : 0.24);
  game.hitStop = Math.max(game.hitStop || 0, isAtomic ? 0.036 : 0.03);
  game.synth.playChainLightning();
  game.synth.playCannonBoom();
  game.spawnDeleteBurst(x, y, isAtomic ? COLORS.cyan : COLORS.yellow, isAtomic ? 24 : 22, isAtomic ? 225 : 200, 'PLAYER');
  game.spawnDeleteBurst(x, y, isAtomic ? COLORS.yellow : '#ffffff', isAtomic ? 16 : 12, isAtomic ? 175 : 155, 'PLAYER');
  if (isAtomic) {
    game.spawnDeleteBurst(x, y, '#ffffff', 10, 140, 'PLAYER');
  }

  // 1) Disable the direct-hit target's ranged attacks, summons (Enforcer Wings, Tractor Beam) & Botnet attacks for 5.0s!
  if (!isAtomic && directTarget && game.enemies.indexOf(directTarget) >= 0) {
    disableEnemyFromLightningCannon(game, directTarget, true);
  }

  // 2) Void enemy bullets inside AOE
  for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
    const eb = game.enemyBullets[i];
    if (Math.hypot(eb.x - x, eb.y - y) <= aoeRadius) {
      game.spawnDeleteBurst(eb.x, eb.y, isAtomic ? COLORS.cyan : COLORS.yellow, 3, 75);
      game.enemyBullets.splice(i, 1);
    }
  }

  // 3) Track refs hit by AOE so the lightning chain jumps to OTHER targets without double-hitting!
  const aoeHitRefs = new Set();
  if (directTarget) aoeHitRefs.add(directTarget);
  let electroHitAny = !!directTarget;
  let atomicDisabledCount = 0;

  for (let li = game.enforcerWings.length - 1; li >= 0; li--) {
    const ew = game.enforcerWings[li];
    if (Math.hypot(ew.x - x, ew.y - y) <= aoeRadius + 14) {
      aoeHitRefs.add(ew);
      electroHitAny = true;
      damageEnforcerWing(game, li, dmg);
    }
  }

  // Snapshot-safe AOE damage across enemies (+ radial knockback & 5.0s attack disable on Dual Fighter's 2nd atomic pulse!)
  for (const e of [...game.enemies]) {
    const ei = game.enemies.indexOf(e);
    if (ei < 0 || e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0) continue;
    if (e === directTarget || Math.hypot(e.x - x, e.y - y) <= aoeRadius + (e.hitRadius || 16)) {
      aoeHitRefs.add(e);
      electroHitAny = true;
      if (isSentryByteShieldActive(e) && y > e.y + 8) {
        damageSentryByteShield(game, e, dmg, e.x, getSentryByteShieldY(e, e.x), false);
      } else {
        damageEnemy(game, ei, dmg, e.x, e.y, isAtomic ? COLORS.cyan : COLORS.yellow, false, { source: 'YELLOW' });
      }
      if (isAtomic && game.enemies.indexOf(e) >= 0) {
        if (disableEnemyFromLightningCannon(game, e, false)) {
          atomicDisabledCount++;
        }
        applyAtomicLightningPushback(game, e, x, y, aoeRadius);
      }
    }
  }
  if (isAtomic && atomicDisabledCount > 0) {
    game.spawnPopup(x, Math.max(46, y - 28), `ATOMIC PULSE • DISABLED ${CHAIN_LIGHTNING_CANNON_DISABLE_DUR}s!`, COLORS.cyan, 1.25);
  }

  // Pop floating capsules caught in the AOE
  for (let ci = game.capsules.length - 1; ci >= 0; ci--) {
    const cap = game.capsules[ci];
    if (Math.hypot(cap.x - x, cap.y - y) <= aoeRadius + cap.hitRadius) {
      electroHitAny = true;
      destroyAndCollectCapsule(game, ci);
    }
  }

  // 4) Lightning Cannon Chain: jump to up to CHAIN_LIGHTNING_CANNON_MAX_JUMPS (6) OTHER targets (cannot chain on Pulsars or ByteShields!)
  const visitedRefs = new Set(aoeHitRefs);
  let curX = x;
  let curY = y;
  let curR = directTarget ? (directTarget.hitRadius || 18) : 18;
  const segments = [];

  if (!(directTarget && directTarget.type === 'PULSAR')) {
    for (let jump = 0; jump < CHAIN_LIGHTNING_CANNON_MAX_JUMPS; jump++) {
      let nextTarget = null;
      let bestDist = CHAIN_LIGHTNING_JUMP_RANGE;

      const consider = (kind, ref, tx, ty, r) => {
        if (visitedRefs.has(ref)) return;
        const edgeDist = Math.max(0, Math.hypot(tx - curX, ty - curY) - curR - r);
        if (edgeDist <= bestDist) {
          bestDist = edgeDist;
          nextTarget = { kind, ref, x: tx, y: ty, radius: r };
        }
      };

      for (const e of game.enemies) {
        if (e.ghostOffscreen || e.bitBugHidden || isSentryByteShieldActive(e) || e.type === 'PULSAR') continue; // Cannot chain onto hidden, ByteShielded Sentry or Pulsar!
        consider('ENEMY', e, e.x, e.y, e.hitRadius || 16);
      }
      for (const ew of game.enforcerWings) consider('ENFORCER_WING', ew, ew.x, ew.y, 14);

      if (!nextTarget) break;
      visitedRefs.add(nextTarget.ref);
      segments.push(buildLightningPath(curX, curY, nextTarget.x, nextTarget.y));
      curX = nextTarget.x;
      curY = nextTarget.y;
      curR = nextTarget.radius;

      electroHitAny = true;
      game.spawnDeleteBurst(nextTarget.x, nextTarget.y, COLORS.yellow, 6, 110, 'PLAYER');
      if (nextTarget.kind === 'ENFORCER_WING') {
        const li = game.enforcerWings.indexOf(nextTarget.ref);
        if (li >= 0) damageEnforcerWing(game, li, dmg);
      } else if (nextTarget.kind === 'ENEMY') {
        const ei = game.enemies.indexOf(nextTarget.ref);
        if (ei >= 0) damageEnemy(game, ei, dmg, nextTarget.x, nextTarget.y, COLORS.yellow, false, { source: 'YELLOW' });
      }
    }
  }

  // Count at most 1 hit toward accuracy for this Electro Ball Cannon shot (excluding bonus Dual atomic pulse)!
  if (!isAtomic && electroHitAny) game.shotsHit++;

  if (segments.length > 0) {
    game.lightningBolts.push({
      segments,
      life: 0.38,
      maxLife: 0.38
    });
  }
}

/**
 * Triggers full-screen Vertical + Horizontal Cross Lightning immediately at the player's
 * death position when dying while holding Chain Lightning:
 * - ONE-SHOTS every enemy, Enforcer Wing, projectile & thread intersecting the cross beams!
 * - Triggers regular-damage Chain Lightning jumps (200px, up to 8 targets) off struck targets!
 */
export function triggerDeathCrossLightning(game, dx, dy) {
  if (!game.deathCrossLightnings) game.deathCrossLightnings = [];
  game.deathCrossLightnings.push({
    x: dx,
    y: dy,
    age: 0,
    maxLife: 0.72,
    seed: Math.random() * 100
  });

  const beamHalfW = 18;
  const inCross = (tx, ty, r = 0) => (
    Math.abs(tx - dx) <= beamHalfW + r || Math.abs(ty - dy) <= beamHalfW + r
  );

  // 1) Instantly vaporize hostile bullets, electro balls, pulsar sparks & threads in the cross!
  for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
    const eb = game.enemyBullets[i];
    if (inCross(eb.x, eb.y, 6)) {
      game.spawnDeleteBurst(eb.x, eb.y, COLORS.yellow, 4, 80);
      game.enemyBullets.splice(i, 1);
    }
  }
  for (let i = game.electroBalls.length - 1; i >= 0; i--) {
    const eb = game.electroBalls[i];
    if (inCross(eb.x, eb.y, eb.radius || 13)) {
      game.spawnDeleteBurst(eb.x, eb.y, COLORS.yellow, 6, 95);
      game.electroBalls.splice(i, 1);
    }
  }
  for (let i = game.pulsarSparks.length - 1; i >= 0; i--) {
    const sp = game.pulsarSparks[i];
    if (inCross(sp.x, sp.y, 8)) {
      game.pulsarSparks.splice(i, 1);
    }
  }
  for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
    const trail = game.threadTrails[ti];
    let hit = false;
    for (const seg of trail.segments) {
      if (inCross(seg.x1, seg.y1, 8) || inCross(seg.x2, seg.y2, 8) || inCross((seg.x1 + seg.x2) * 0.5, (seg.y1 + seg.y2) * 0.5, 8)) {
        hit = true;
        break;
      }
    }
    if (hit) {
      shatterThreadTrail(game, ti, dx, dy, COLORS.yellow);
    }
  }

  // 2) Pop any floating power-up capsules inside the cross
  for (let ci = game.capsules.length - 1; ci >= 0; ci--) {
    const cap = game.capsules[ci];
    if (inCross(cap.x, cap.y, cap.hitRadius)) {
      destroyAndCollectCapsule(game, ci);
    }
  }

  // 3) Collect cross-hit anchors and ONE-SHOT all Enforcer Wings & Enemies inside the cross!
  const crossAnchors = [];
  for (let li = game.enforcerWings.length - 1; li >= 0; li--) {
    const ew = game.enforcerWings[li];
    if (inCross(ew.x, ew.y, 14)) {
      crossAnchors.push({ x: ew.x, y: ew.y, radius: 14 });
      damageEnforcerWing(game, li, (ew.hp || 1) + 999);
    }
  }
  // Snapshot matching enemies first since Centoid headshots splice multiple entries
  const crossEnemies = game.enemies.filter(e => inCross(e.x, e.y, e.hitRadius));
  for (const e of crossEnemies) {
    const idx = game.enemies.indexOf(e);
    if (idx < 0) continue;
    crossAnchors.push({ x: e.x, y: e.y, radius: e.hitRadius });
    e.beamShield = 0; // Cross lightning one-shots through tractor capacitor shield too!
    damageEnemy(game, idx, (e.hp || 1) + 999, e.x, e.y, COLORS.yellow, false, { source: 'YELLOW' });
  }

  // 4) Trigger regular-damage Chain Lightning branching from cross-hit targets (or death origin)
  const seeds = crossAnchors.length > 0 ? crossAnchors : [{ x: dx, y: dy, radius: 18 }];
  const regularDmg = getPlayerDamageMult(game) * CHAIN_LIGHTNING_DMG;
  const visitedRefs = new Set();
  let remainingJumps = CHAIN_LIGHTNING_MAX_JUMPS;

  for (const seed of seeds) {
    if (remainingJumps <= 0) break;
    let curX = seed.x;
    let curY = seed.y;
    let curRadius = seed.radius;
    const segments = [];

    while (remainingJumps > 0) {
      let nextTarget = null;
      let bestDist = CHAIN_LIGHTNING_JUMP_RANGE;

      const consider = (kind, ref, tx, ty, r) => {
        if (visitedRefs.has(ref)) return;
        const edgeDist = Math.max(0, Math.hypot(tx - curX, ty - curY) - curRadius - r);
        if (edgeDist <= bestDist) {
          bestDist = edgeDist;
          nextTarget = { kind, ref, x: tx, y: ty, radius: r };
        }
      };

      for (const e of game.enemies) {
        if (isSentryByteShieldActive(e) || e.type === 'PULSAR') continue; // Cannot chain onto ByteShielded Sentry or Pulsar!
        consider('ENEMY', e, e.x, e.y, e.hitRadius);
      }
      for (const ew of game.enforcerWings) consider('ENFORCER_WING', ew, ew.x, ew.y, 14);
      for (const eb of game.enemyBullets) consider('ENEMY_BULLET', eb, eb.x, eb.y, 6);

      if (!nextTarget) break;
      visitedRefs.add(nextTarget.ref);
      remainingJumps--;
      segments.push(buildLightningPath(curX, curY, nextTarget.x, nextTarget.y));
      curX = nextTarget.x;
      curY = nextTarget.y;
      curRadius = nextTarget.radius;

      game.spawnDeleteBurst(nextTarget.x, nextTarget.y, COLORS.yellow, 5, 95);
      if (nextTarget.kind === 'ENEMY_BULLET') {
        const bi = game.enemyBullets.indexOf(nextTarget.ref);
        if (bi >= 0) game.enemyBullets.splice(bi, 1);
      } else if (nextTarget.kind === 'ENFORCER_WING') {
        const li = game.enforcerWings.indexOf(nextTarget.ref);
        if (li >= 0) damageEnforcerWing(game, li, regularDmg);
      } else if (nextTarget.kind === 'ENEMY') {
        const ei = game.enemies.indexOf(nextTarget.ref);
        if (ei >= 0) damageEnemy(game, ei, regularDmg, nextTarget.x, nextTarget.y, COLORS.yellow, false, { source: 'YELLOW' });
      }
    }

    if (segments.length > 0) {
      game.lightningBolts.push({
        segments,
        life: 0.42,
        maxLife: 0.42
      });
    }
  }

  game.synth.playChainLightning();
  game.spawnPopup(dx, Math.max(48, dy - 36), 'CROSS LIGHTNING!', COLORS.yellow, 1.45);
}

export function updateFighterClonesAndBolts(game, dt) {
  // 1) Fade visual Chain Lightning arcs, Electro Ball Cannon shots/AOEs & Death Cross Lightning blasts
  for (let i = game.lightningBolts.length - 1; i >= 0; i--) {
    game.lightningBolts[i].life -= dt;
    if (game.lightningBolts[i].life <= 0) game.lightningBolts.splice(i, 1);
  }
  if (game.electroAoeBlasts && game.electroAoeBlasts.length > 0) {
    for (let i = game.electroAoeBlasts.length - 1; i >= 0; i--) {
      const bl = game.electroAoeBlasts[i];
      bl.life -= dt;
      const prog = clamp(1 - bl.life / Math.max(0.01, bl.maxLife), 0, 1);
      bl.radius = lerp(12, bl.maxRadius, 1 - Math.pow(1 - prog, 2.5));
      if (bl.life <= 0) {
        const nextAtomic = bl.spawnAtomicAfter;
        game.electroAoeBlasts.splice(i, 1);
        if (nextAtomic) {
          if (!Array.isArray(game.electroAtomicOrbs)) game.electroAtomicOrbs = [];
          game.electroAtomicOrbs.push({
            x: nextAtomic.x,
            y: nextAtomic.y,
            dmg: nextAtomic.dmg,
            aoeRadius: nextAtomic.aoeRadius,
            phase: 'WAIT', // 0.2s pause after 1st AoE ends -> 0.5s atomic orb materialization -> 2nd AoE!
            timer: CHAIN_LIGHTNING_ATOMIC_DELAY,
            matDur: CHAIN_LIGHTNING_ATOMIC_MAT_DUR,
            age: 0,
            seed: Math.floor(Math.random() * 9999)
          });
        }
      }
    }
  }
  if (game.electroAtomicOrbs && game.electroAtomicOrbs.length > 0) {
    for (let i = game.electroAtomicOrbs.length - 1; i >= 0; i--) {
      const orb = game.electroAtomicOrbs[i];
      orb.age = (orb.age || 0) + dt;
      orb.timer -= dt;
      if (orb.phase === 'WAIT') {
        if (orb.timer <= 0) {
          orb.phase = 'MATERIALIZING';
          orb.timer = orb.matDur || CHAIN_LIGHTNING_ATOMIC_MAT_DUR;
          orb.age = 0;
          if (game.synth && game.synth.playArmorPing) game.synth.playArmorPing();
          game.spawnDeleteBurst(orb.x, orb.y, COLORS.cyan, 6, 65, 'PLAYER');
        }
      } else if (orb.timer <= 0) {
        game.electroAtomicOrbs.splice(i, 1);
        detonateElectroBallCannon(game, orb.x, orb.y, orb.dmg, orb.aoeRadius, null, { isAtomic: true });
      }
    }
  }
  if (game.electroCannonShots && game.electroCannonShots.length > 0) {
    for (let i = game.electroCannonShots.length - 1; i >= 0; i--) {
      const ec = game.electroCannonShots[i];
      ec.trail.push({ x: ec.x, y: ec.y });
      if (ec.trail.length > 7) ec.trail.shift();
      ec.y += ec.vy * dt;

      // Pop capsules on pass-through without wasting the cannon shot
      for (let ci = game.capsules.length - 1; ci >= 0; ci--) {
        const cap = game.capsules[ci];
        if (Math.hypot(cap.x - ec.x, cap.y - ec.y) <= ec.radius + cap.hitRadius) {
          destroyAndCollectCapsule(game, ci);
        }
      }

      let detonated = false;
      let directEnemy = null;
      const bsEcHit = hitTestSentryByteShield(game, ec.x, ec.y, ec.radius);
      if (bsEcHit) {
        detonated = true;
      }
      if (!detonated) {
        for (const e of game.enemies) {
          if (e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0) continue;
          if (Math.hypot(e.x - ec.x, e.y - ec.y) <= ec.radius + (e.hitRadius || 16)) {
            directEnemy = e;
            detonated = true;
            break;
          }
        }
      }
      if (!detonated) {
        for (const ew of game.enforcerWings) {
          if (Math.hypot(ew.x - ec.x, ew.y - ec.y) <= ec.radius + 14) {
            detonated = true;
            break;
          }
        }
      }
      if (!detonated) {
        for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
          const trail = game.threadTrails[ti];
          if (trail.variant !== 'NULL') continue;
          let hitSeg = false;
          for (const seg of trail.segments) {
            if (distToSeg(ec.x, ec.y, seg.x1, seg.y1, seg.x2, seg.y2) <= ec.radius + 4) {
              hitSeg = true;
              break;
            }
          }
          if (hitSeg) {
            shatterThreadTrail(game, ti, ec.x, ec.y, COLORS.yellow);
            detonated = true;
            break;
          }
        }
      }

      if (detonated) {
        game.electroCannonShots.splice(i, 1);
        detonateElectroBallCannon(game, ec.x, ec.y, ec.dmg, ec.aoeRadius, directEnemy, { fromDual: !!ec.fromDual });
      } else if (ec.y < -28) {
        game.electroCannonShots.splice(i, 1);
      }
    }
  }
  if (game.deathCrossLightnings && game.deathCrossLightnings.length > 0) {
    for (let i = game.deathCrossLightnings.length - 1; i >= 0; i--) {
      const cl = game.deathCrossLightnings[i];
      cl.age += dt;
      if (cl.age >= cl.maxLife) game.deathCrossLightnings.splice(i, 1);
    }
  }

  // 2) Update Fighter Clones (0.8s tethered left/right/back -> detach w/ 1.0s i-frames & 3 HP, 2x dark-purple bolts!)
  const p = game.player;
  if (!game.fighterClones || game.fighterClones.length === 0) return;

  const moveMult = getPlayerMoveSpeedMult(game);
  const fireMult = getPlayerFireCooldownMult(game);
  const dmgMult = getPlayerDamageMult(game);
  const inPauseWindow =
    game.sectorPhase === 'BANNER' ||
    game.sectorPhase === 'CHALLENGE_BANNER' ||
    game.sectorPhase === 'CLEARED' ||
    game.sectorPhase === 'WAVE_GAP';

  for (let i = game.fighterClones.length - 1; i >= 0; i--) {
    const cl = game.fighterClones[i];
    const prevX = cl.x;
    const prevY = cl.y;
    if (cl.invulnTimer > 0) cl.invulnTimer = Math.max(0, cl.invulnTimer - dt);
    if (cl.hitFlash > 0) cl.hitFlash = Math.max(0, cl.hitFlash - dt);

    if (!cl.detached) {
      // If player dies or is captured mid-tether, break off immediately so clones keep fighting!
      if (!p.alive || p.capturedById) {
        cl.detached = true;
        cl.invulnTimer = Math.max(cl.invulnTimer || 0, CLONE_IFRAMES);
      } else {
        // Tethered in left / right / back formation around player for 0.8s
        cl.x = clamp(p.x + cl.ox, 22, LOGICAL_W - 22);
        cl.y = clamp(p.y + cl.oy, PLAYER_MIN_Y - 12, LOGICAL_H - 18);
        if (!inPauseWindow) {
          cl.tetherTimer -= dt;
          if (cl.tetherTimer <= 0) {
            cl.detached = true;
            cl.invulnTimer = CLONE_IFRAMES; // 1.0s invincibility frames upon breaking off (clean disperse, no explosion!)
          }
        }
      }
    } else {
      // Autonomous patrol & targeting AI
      cl.patrolPhase += dt * 2.2 * moveMult;
      const laneSpread = (cl.role === 'LEFT' ? -95 : (cl.role === 'RIGHT' ? 95 : 0));
      let desiredX = clamp(LOGICAL_W * 0.5 + laneSpread + Math.sin(cl.patrolPhase) * 72, 28, LOGICAL_W - 28);
      let desiredY = clamp(PLAYER_MIN_Y + 70 + (cl.role === 'BACK' ? 75 : 22) + Math.cos(cl.patrolPhase * 1.3) * 32, PLAYER_MIN_Y + 12, PLAYER_MAX_Y - 14);

      if (game.enemies.length > 0) {
        // Spread each clone onto its own target index so all 3 engage across the formation!
        const tgt = game.enemies[(cl.id - 1) % game.enemies.length];
        if (tgt) {
          desiredX = clamp(tgt.x + Math.sin(cl.patrolPhase * 1.4) * 28, 28, LOGICAL_W - 28);
        }
      }

      const dx = desiredX - cl.x;
      const dy = desiredY - cl.y;
      const dist = Math.hypot(dx, dy);
      const maxStep = 235 * moveMult * dt;
      if (dist > maxStep) {
        cl.x += (dx / dist) * maxStep;
        cl.y += (dy / dist) * maxStep;
      } else {
        cl.x = desiredX;
        cl.y = desiredY;
      }

      // Autonomous rapid dark-purple bolts at 2x speed (paused during Fatal.ERR burning gauge lockout!)
      if (!inPauseWindow && !isGaugeBurnActive(game) && (game.enemies.length > 0 || game.enforcerWings.length > 0 || game.capsules.length > 0)) {
        cl.fireCooldown -= dt;
        if (cl.fireCooldown <= 0) {
          cl.fireCooldown = CLONE_FIRE_COOLDOWN * fireMult;
          game.playerBullets.push({
            x: cl.x,
            y: cl.y - 14,
            vy: -PLAYER_BULLET_SPEED * 2.0,
            dmg: dmgMult,
            weakened: dmgMult < 0.999,
            purple: true,
            cloneBolt: true,
            redLaserBullet: false,
            slowedByFlux: false,
            dissolveTimer: 0,
            dissolveMax: 0
          });
          game.shotsFired++;
        }
      }
    }

    // Smooth clone banking & thruster state so skin-matched clones bank naturally!
    const safeDt = Math.max(0.001, dt);
    const instVx = (cl.x - prevX) / safeDt;
    const instVy = (cl.y - prevY) / safeDt;
    const smooth = Math.min(1, dt * 14);
    cl.vx = (cl.vx || 0) + (instVx - (cl.vx || 0)) * smooth;
    cl.vy = (cl.vy || 0) + (instVy - (cl.vy || 0)) * smooth;
    const targetBank = Math.abs(cl.vx) > 20 ? clamp(cl.vx / 200, -1, 1) : 0;
    const targetThrust = Math.abs(cl.vy) > 20 ? clamp(-cl.vy / 200, -1, 1) : 0;
    cl.bankAxis = (cl.bankAxis || 0) + (targetBank - (cl.bankAxis || 0)) * Math.min(1, dt * 12);
    cl.thrustAxis = (cl.thrustAxis || 0) + (targetThrust - (cl.thrustAxis || 0)) * Math.min(1, dt * 12);
    if (Math.abs(cl.bankAxis) < 0.02 && targetBank === 0) cl.bankAxis = 0;
    cl.animClip = cl.bankAxis <= -0.22
      ? 'bank_left'
      : (cl.bankAxis >= 0.22 ? 'bank_right' : (cl.thrustAxis >= 0.25 ? 'thrust_up' : 'idle'));
    cl.bankFrame = Math.min(3, Math.round(Math.abs(cl.bankAxis) * 3));
  }
}

export function damageFighterClone(game, cloneIdx) {
  const cl = game.fighterClones[cloneIdx];
  if (!cl || !cl.detached || cl.invulnTimer > 0) return false;
  cl.hp -= 1;
  cl.hitFlash = 0.16;
  cl.invulnTimer = 0.28;
  if (cl.hp <= 0) {
    game.spawnDeleteBurst(cl.x, cl.y, COLORS.clonePurple, 14, 145, 'PLAYER');
    game.synth.playDeleteBurst(false);
    game.fighterClones.splice(cloneIdx, 1);
    if (game.fighterClones.length === 0 && hasPowerup(game, 'CLONE')) {
      removePowerupSlot(game, 'CLONE', false);
    }
  } else {
    game.spawnDeleteBurst(cl.x, cl.y, COLORS.cloneBlue, 6, 85, 'PLAYER');
    game.synth.playArmorPing();
  }
  return true;
}

export function updatePulsarHazards(game, dt) {
  const p = game.player;

  // 1) Yellow Electro Balls (size of a Drone, falls like a leaf -> 2.0s Fire Jam, NO damage!)
  for (let i = game.electroBalls.length - 1; i >= 0; i--) {
    const eb = game.electroBalls[i];
    eb.age += dt;
    eb.x = clamp(eb.baseX + Math.sin(eb.age * eb.swayFreq + eb.phase) * eb.swayAmp, 16, LOGICAL_W - 16);
    eb.y += eb.vy * dt;
    if (eb.y > LOGICAL_H + 26) {
      game.electroBalls.splice(i, 1);
      continue;
    }
    if (p.alive && !p.capturedById && (isPlasmaShieldActive(game) || isLightningShieldActive(game)) && Math.hypot(eb.x - p.x, eb.y - p.y) < (p.dual ? 34 : 26)) {
      game.spawnDeleteBurst(eb.x, eb.y, isPlasmaShieldActive(game) ? COLORS.centophageAcid : COLORS.yellow, 5, 100, 'PLAYER');
      game.synth.playThreadDeflect();
      game.electroBalls.splice(i, 1);
      continue;
    }
    if (p.alive && !p.capturedById && isForcefieldShieldActive(game) && Math.hypot(eb.x - p.x, eb.y - p.y) < (p.dual ? 34 : 25)) {
      game.electroBalls.splice(i, 1);
      absorbForcefieldHit(game, eb.x, eb.y);
      continue;
    }
    if (p.alive && !p.capturedById && p.invulnTimer <= 0 && Math.hypot(eb.x - p.x, eb.y - p.y) < (p.dual ? 26 : 19)) {
      p.fireJamTimer = PULSAR_JAM_DUR;
      p.fireJamMax = PULSAR_JAM_DUR;
      game.redLaserActive = false;
      game.activeLaserBeams = [];
      game.synth.playShockJam();
      game.spawnDeleteBurst(eb.x, eb.y, '#ffffff', 12, 120);
      game.spawnPopup(p.x, p.y - 30, 'WEAPONS JAMMED 2.0s!', COLORS.yellow, 1.25);
      game.electroBalls.splice(i, 1);
    }
  }

  // 2) Pulsar Death Spark Lines (3-4 omnidirectional burst lines that curve & trail downward -> 4.0s 2x fire rate slow, NO damage!)
  for (let i = game.pulsarSparks.length - 1; i >= 0; i--) {
    const sp = game.pulsarSparks[i];
    sp.age += dt;
    if (sp.age < sp.burstDur) {
      sp.x += sp.burstVx * dt;
      sp.y += sp.burstVy * dt;
    } else {
      // Smoothly transition into downward-trailing spark arcs
      sp.vx = lerp(sp.vx, sp.driftVx, Math.min(1, dt * 4.5));
      sp.vy = lerp(sp.vy, sp.fallVy, Math.min(1, dt * 4.5));
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
    }
    sp.trail.push({ x: sp.x, y: sp.y });
    if (sp.trail.length > 9) sp.trail.shift();

    if (sp.y > LOGICAL_H + 34 || sp.x < -34 || sp.x > LOGICAL_W + 34) {
      game.pulsarSparks.splice(i, 1);
      continue;
    }

    if (p.alive && !p.capturedById && (isPlasmaShieldActive(game) || isLightningShieldActive(game)) && Math.hypot(sp.x - p.x, sp.y - p.y) < (p.dual ? 32 : 24)) {
      game.spawnDeleteBurst(sp.x, sp.y, isPlasmaShieldActive(game) ? COLORS.centophageAcid : COLORS.yellow, 4, 85, 'PLAYER');
      game.synth.playThreadDeflect();
      game.pulsarSparks.splice(i, 1);
      continue;
    }
    if (p.alive && !p.capturedById && isForcefieldShieldActive(game) && Math.hypot(sp.x - p.x, sp.y - p.y) < (p.dual ? 32 : 24)) {
      game.pulsarSparks.splice(i, 1);
      absorbForcefieldHit(game, sp.x, sp.y);
      continue;
    }
    if (p.alive && !p.capturedById && p.invulnTimer <= 0 && Math.hypot(sp.x - p.x, sp.y - p.y) < (p.dual ? 22 : 14)) {
      p.sparkSlowTimer = PULSAR_SPARK_SLOW_DUR;
      p.sparkSlowMax = PULSAR_SPARK_SLOW_DUR;
      game.synth.playShockJam();
      game.spawnDeleteBurst(sp.x, sp.y, '#ffffff', 8, 90);
      game.spawnPopup(p.x, p.y - 30, 'FIRE RATE 2x SLOW 4.0s!', '#ffffff', 1.25);
      game.pulsarSparks.splice(i, 1);
    }
  }
}

export function updateEnemyBullets(game, dt) {
  const p = game.player;
  // Snapshot-safe iteration: Death Cross Lightning inside damagePlayer() can vaporize
  // multiple enemy bullets in the same tick, which previously shifted indices out of bounds!
  for (const eb of [...game.enemyBullets]) {
    const curIdx = game.enemyBullets.indexOf(eb);
    if (curIdx < 0) continue;

    // Metamorph high-velocity sniper lance (828 px/s) with gentle half-turn-rate homing (1.32 rad/s)!
    if (eb.metamorphLock) {
      if (!eb.trail) eb.trail = [];
      eb.trail.push({ x: eb.x, y: eb.y });
      if (eb.trail.length > 8) eb.trail.shift();
      eb.life = (eb.life ?? 2.2) - dt;
      if (eb.life <= 0) {
        game.enemyBullets.splice(curIdx, 1);
        continue;
      }
      if ((eb.homingTimer || 0) > 0 && p.alive && !p.capturedById && eb.y <= p.y + 18) {
        eb.homingTimer -= dt;
        const curAng = Math.atan2(eb.vy, eb.vx);
        const targetAng = Math.atan2(p.y - eb.y, p.x - eb.x);
        let diff = targetAng - curAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = (eb.turnRate || METAMORPH_SNIPER_TURN_RATE) * dt;
        const nextAng = curAng + clamp(diff, -maxTurn, maxTurn);
        const spd = eb.speed || METAMORPH_BULLET_SPEED;
        eb.vx = Math.cos(nextAng) * spd;
        eb.vy = Math.sin(nextAng) * spd;
      }
    }

    // Ghost Process 1st Form oversized 3x glitch fireball trail
    if (eb.ghostFireball) {
      eb.age = (eb.age || 0) + dt;
      if (!eb.trail) eb.trail = [];
      eb.trail.push({ x: eb.x, y: eb.y });
      if (eb.trail.length > 8) eb.trail.shift();
    }

    const prevX = eb.x;
    const prevY = eb.y;
    eb.x += eb.vx * dt;
    eb.y += eb.vy * dt;
    const offPad = eb.ghostFireball ? 40 : 28;
    if (eb.y > LOGICAL_H + offPad || eb.y < -offPad || eb.x < -offPad || eb.x > LOGICAL_W + offPad) {
      game.enemyBullets.splice(curIdx, 1);
      continue;
    }

    // Metamorph Sniper Friendly-Fire Rip:
    // Rips straight through allies (including non-piercable enemies & shields) for 0.5 dmg (0 score on ally kill!),
    // ignores cyan Flux Threads completely, and rips through crimson Null Threads dealing 1 dmg!
    if (eb.metamorphLock) {
      if (!eb.hitAllyIds) eb.hitAllyIds = new Set();
      if (!eb.hitShieldIds) eb.hitShieldIds = new Set();
      if (!eb.hitWingIds) eb.hitWingIds = new Set();
      if (!eb.hitThreadIds) eb.hitThreadIds = new Set();
      const midX = (prevX + eb.x) * 0.5;
      const midY = (prevY + eb.y) * 0.5;

      // 1) Null Threads: deal 1 dmg and keep ripping right through (Flux Threads ignored!)
      for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
        const trail = game.threadTrails[ti];
        if (trail.variant !== 'NULL' || eb.hitThreadIds.has(trail.id)) continue;
        let touched = false;
        for (const seg of trail.segments) {
          if (
            distToSeg(eb.x, eb.y, seg.x1, seg.y1, seg.x2, seg.y2) <= 10 ||
            distToSeg(midX, midY, seg.x1, seg.y1, seg.x2, seg.y2) <= 10
          ) {
            touched = true;
            break;
          }
        }
        if (touched) {
          eb.hitThreadIds.add(trail.id);
          trail.hitsRemaining -= METAMORPH_SNIPER_NULL_THREAD_DMG;
          trail.flashTimer = 0.14;
          if (trail.hitsRemaining <= 0.001) {
            shatterThreadTrail(game, ti, eb.x, eb.y, COLORS.nullRed);
          } else {
            game.synth.playThreadDeflect();
            game.spawnDeleteBurst(eb.x, eb.y, COLORS.nullRed, 4, 85);
          }
        }
      }

      // 2) Sentry Materialized ByteShields: rip through dealing 0.5 dmg (still continues to hit hull/allies behind!)
      for (const ally of [...game.enemies]) {
        if (!ally || ally.id === eb.sourceEnemyId || eb.hitShieldIds.has(ally.id)) continue;
        if (!isSentryByteShieldActive(ally)) continue;
        const halfW = SENTRY_SHIELD_HALF_W * clamp(ally.shieldProg || 0, 0, 1);
        const testPts = [[eb.x, eb.y], [midX, midY]];
        for (const [tx, ty] of testPts) {
          if (Math.abs(tx - ally.x) <= halfW + 5) {
            const arcY = getSentryByteShieldY(ally, tx);
            if (Math.abs(ty - arcY) <= 12) {
              eb.hitShieldIds.add(ally.id);
              damageSentryByteShield(game, ally, METAMORPH_SNIPER_ALLY_DMG, tx, arcY, false);
              break;
            }
          }
        }
      }

      // 3) All Ally Enemies (including non-piercable Mirai Legion Polymorphs/Botnets & shielded hulls): 0.5 dmg, 0 score if killed!
      for (const ally of [...game.enemies]) {
        if (!ally || ally.id === eb.sourceEnemyId || eb.hitAllyIds.has(ally.id)) continue;
        const ai = game.enemies.indexOf(ally);
        if (ai < 0) continue;
        if (distToSeg(ally.x, ally.y, prevX, prevY, eb.x, eb.y) <= (ally.hitRadius || 16) + 5) {
          eb.hitAllyIds.add(ally.id);
          damageEnemy(
            game,
            ai,
            METAMORPH_SNIPER_ALLY_DMG,
            eb.x,
            eb.y,
            eb.color || COLORS.metamorphGold,
            false,
            { source: 'FRIENDLY_FIRE', friendlyFire: true, skipDrop: true }
          );
        }
      }

      // 4) Ally Enforcer Wings: 0.5 dmg, 0 score if killed!
      for (let wi = game.enforcerWings.length - 1; wi >= 0; wi--) {
        const ew = game.enforcerWings[wi];
        if (!ew || eb.hitWingIds.has(ew)) continue;
        if (distToSeg(ew.x, ew.y, prevX, prevY, eb.x, eb.y) <= 17) {
          eb.hitWingIds.add(ew);
          damageEnforcerWing(game, wi, METAMORPH_SNIPER_ALLY_DMG, false, false);
        }
      }
    }

    const ebHitPad = eb.ghostFireball ? Math.max(0, (eb.radius || 13) - 4) : 0;

    // Check hits against detached Fighter Clones (3 HP each, respects 1.0s i-frames)
    let hitClone = false;
    if (game.fighterClones && game.fighterClones.length > 0) {
      for (let ci = game.fighterClones.length - 1; ci >= 0; ci--) {
        const cl = game.fighterClones[ci];
        if (cl.detached && cl.invulnTimer <= 0 && Math.hypot(eb.x - cl.x, eb.y - cl.y) < 13 + ebHitPad) {
          damageFighterClone(game, ci);
          const rmIdx = game.enemyBullets.indexOf(eb);
          if (rmIdx >= 0) game.enemyBullets.splice(rmIdx, 1);
          hitClone = true;
          break;
        }
      }
    }
    if (hitClone) continue;

    // Temporary Plasma Aim/Post-Fire Shield absorbs enemy bullets cleanly with zero damage!
    if (p.alive && !p.capturedById && isPlasmaShieldActive(game) && Math.hypot(eb.x - p.x, eb.y - p.y) < (p.dual ? 33 : 25) + ebHitPad) {
      game.spawnDeleteBurst(eb.x, eb.y, COLORS.centophageAcid, 5, 105, 'PLAYER');
      game.synth.playThreadDeflect();
      const rmIdx = game.enemyBullets.indexOf(eb);
      if (rmIdx >= 0) game.enemyBullets.splice(rmIdx, 1);
      continue;
    }

    // Personal 10-HP Forcefield (when materialized) intercepts enemy bullets cleanly on its outer dome!
    if (p.alive && !p.capturedById && isForcefieldShieldActive(game) && Math.hypot(eb.x - p.x, eb.y - p.y) < (p.dual ? 33 : 24) + ebHitPad) {
      const rmIdx = game.enemyBullets.indexOf(eb);
      if (rmIdx >= 0) game.enemyBullets.splice(rmIdx, 1);
      absorbForcefieldHit(game, eb.x, eb.y);
      continue;
    }

    if (p.alive && !p.capturedById && (p.invulnTimer <= 0 || isLightningShieldActive(game)) && Math.hypot(eb.x - p.x, eb.y - p.y) < (p.dual ? 22 : 13) + ebHitPad) {
      if (isPlayerShootingLightning(game)) {
        // Bullet touches user while shooting Chain Lightning -> RICOCHET back to hit enemies!
        const speed = 560;
        let aimTarget = null;
        let bestD = Infinity;
        for (const e of game.enemies) {
          const d = Math.hypot(e.x - eb.x, e.y - eb.y);
          if (d < bestD) { bestD = d; aimTarget = e; }
        }
        if (!aimTarget) {
          for (const ew of game.enforcerWings) {
            const d = Math.hypot(ew.x - eb.x, ew.y - eb.y);
            if (d < bestD) { bestD = d; aimTarget = ew; }
          }
        }
        let rvx;
        let rvy;
        if (aimTarget) {
          const ang = Math.atan2(aimTarget.y - eb.y, aimTarget.x - eb.x);
          rvx = Math.cos(ang) * speed;
          rvy = Math.sin(ang) * speed;
        } else {
          const ang = Math.atan2(-Math.abs(eb.vy || 200) - 160, (eb.x - p.x) * 6 - (eb.vx || 0));
          rvx = Math.cos(ang) * speed;
          rvy = Math.sin(ang) * speed;
        }
        game.playerBullets.push({
          x: eb.x,
          y: eb.y,
          vx: rvx,
          vy: rvy,
          dmg: getPlayerDamageMult(game) * 1.5,
          weakened: false,
          purple: false,
          cloneBolt: false,
          redLaserBullet: false,
          ricochet: true,
          slowedByFlux: false,
          dissolveTimer: 0,
          dissolveMax: 0
        });
        game.spawnDeleteBurst(eb.x, eb.y, COLORS.yellow, 6, 115, 'PLAYER');
        game.synth.playThreadDeflect();
        game.spawnPopup(p.x, p.y - 26, 'RICOCHET!', COLORS.yellow, 0.85);
        const rmIdx = game.enemyBullets.indexOf(eb);
        if (rmIdx >= 0) game.enemyBullets.splice(rmIdx, 1);
        continue;
      }
      if (isLightningShieldActive(game)) {
        // 2.0s defensive electric shock invincibility aura absorbs incoming enemy bullets cleanly!
        game.spawnDeleteBurst(eb.x, eb.y, COLORS.yellow, 5, 105, 'PLAYER');
        game.synth.playThreadDeflect();
        const rmIdx = game.enemyBullets.indexOf(eb);
        if (rmIdx >= 0) game.enemyBullets.splice(rmIdx, 1);
        continue;
      }
      // Remove the hitting bullet BEFORE damagePlayer() (which may fire Death Cross Lightning!)
      const rmIdx = game.enemyBullets.indexOf(eb);
      if (rmIdx >= 0) game.enemyBullets.splice(rmIdx, 1);
      if (eb.ghostFireball) {
        handleGhostFireballPlayerHit(game, eb.x, eb.y);
      } else {
        game.damagePlayer(eb.x, eb.y);
      }
    }
  }
}

/* =========================================================================
   PLASMA RINGS (PIERCING, BORDER-RICOCHETING, 8s ARENA CONTAINMENT BORDER)
   ========================================================================= */
export function fireSinglePlasmaRing(game, angle) {
  const p = game.player;
  if (!p || !p.alive || p.capturedById) return;
  const dmgMult = getPlayerDamageMult(game);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const startX = clamp(p.x + cosA * 18, PLASMA_RING_RADIUS + 2, LOGICAL_W - PLASMA_RING_RADIUS - 2);
  const startY = clamp(p.y + sinA * 18, PLASMA_RING_RADIUS + 2, LOGICAL_H - PLASMA_RING_RADIUS - 2);

  if (!game.plasmaRings) game.plasmaRings = [];
  game.plasmaRings.push({
    x: startX,
    y: startY,
    vx: cosA * PLASMA_RING_SPEED,
    vy: sinA * PLASMA_RING_SPEED,
    radius: PLASMA_RING_RADIUS,
    dmg: dmgMult * PLASMA_RING_DMG,
    angle,
    spin: 0,
    bounces: 0,
    trail: [],
    hitCooldowns: new Map()
  });

  game.shotsFired++;
  game.shake = Math.max(game.shake, 0.08);
  game.synth.playPlasmaRingLaunch();
  game.spawnDeleteBurst(startX, startY, COLORS.centophageAcid, 7, 130, 'PLAYER');
}

export function updatePlasmaRings(game, dt) {
  const ps = game.plasmaRingState;
  const inBanner =
    game.sectorPhase === 'BANNER' ||
    game.sectorPhase === 'CHALLENGE_BANNER' ||
    game.sectorPhase === 'CLEARED';

  const startBorderTimerIfNeeded = () => {
    if (ps && ps.borderActive && !ps.borderTimerStarted && ps.phase !== 'AIMING') {
      ps.borderTimerStarted = true;
    }
  };

  // Tick the 8-second glowing border countdown ONLY after the first ring hits an enemy or border
  if (ps && ps.borderActive && ps.borderTimerStarted && !inBanner) {
    ps.borderTimer = Math.max(0, ps.borderTimer - dt);
    if (hasPowerup(game, 'PLASMA')) {
      game.powerup.slots.PLASMA = (ps.borderTimer / Math.max(0.1, ps.borderMax)) * POWERUP_MAX_ENERGY;
    }
    if (ps.borderTimer <= 0.001) {
      ps.borderActive = false;
      ps.borderTimer = 0;
      if (ps.phase === 'ACTIVE_BORDER') {
        removePowerupSlot(game, 'PLASMA', false);
      }
    }
  }

  if (!game.plasmaRings || game.plasmaRings.length === 0) return;

  for (const ring of [...game.plasmaRings]) {
    const curIdx = game.plasmaRings.indexOf(ring);
    if (curIdx < 0) continue;

    // Tick down per-target pass-through hit cooldowns so rings pierce cleanly without instant-deleting bosses
    for (const [k, cd] of ring.hitCooldowns.entries()) {
      const next = cd - dt;
      if (next <= 0) ring.hitCooldowns.delete(k);
      else ring.hitCooldowns.set(k, next);
    }

    ring.x += ring.vx * dt;
    ring.y += ring.vy * dt;
    ring.spin += dt * 8.5;
    ring.trail.push({ x: ring.x, y: ring.y });
    if (ring.trail.length > 8) ring.trail.shift();

    const r = ring.radius || PLASMA_RING_RADIUS;
    if (ps && ps.borderActive) {
      // Ricochet cleanly off all 4 glowing arena borders
      let bounced = false;
      if (ring.x <= r) {
        ring.x = r;
        ring.vx = Math.abs(ring.vx);
        bounced = true;
      } else if (ring.x >= LOGICAL_W - r) {
        ring.x = LOGICAL_W - r;
        ring.vx = -Math.abs(ring.vx);
        bounced = true;
      }
      if (ring.y <= r) {
        ring.y = r;
        ring.vy = Math.abs(ring.vy);
        bounced = true;
      } else if (ring.y >= LOGICAL_H - r) {
        ring.y = LOGICAL_H - r;
        ring.vy = -Math.abs(ring.vy);
        bounced = true;
      }
      if (bounced) {
        ring.bounces++;
        ring.angle = Math.atan2(ring.vy, ring.vx);
        ring.hitCooldowns.clear();
        startBorderTimerIfNeeded();
        game.synth.playPlasmaRingBounce();
        game.spawnDeleteBurst(ring.x, ring.y, COLORS.centophageAcid, 6, 130, 'PLAYER');
        game.spawnDeleteBurst(ring.x, ring.y, COLORS.yellow, 3, 95, 'PLAYER');
      }
    } else {
      // Once border has vanished, rings keep flying until fully out of frame!
      if (
        ring.x < -(r + 18) ||
        ring.x > LOGICAL_W + r + 18 ||
        ring.y < -(r + 18) ||
        ring.y > LOGICAL_H + r + 18
      ) {
        const rmIdx = game.plasmaRings.indexOf(ring);
        if (rmIdx >= 0) game.plasmaRings.splice(rmIdx, 1);
        continue;
      }
    }

    // 1) Pop floating power-up capsules on pass-through
    for (let ci = game.capsules.length - 1; ci >= 0; ci--) {
      const cap = game.capsules[ci];
      if (Math.hypot(cap.x - ring.x, cap.y - ring.y) <= r + cap.hitRadius) {
        if (!ring.countedHit) { ring.countedHit = true; game.shotsHit++; }
        destroyAndCollectCapsule(game, ci);
      }
    }

    // 1b) Sentry Materialized ByteShield BOUNCES Plasma Rings off its curved face!
    let bouncedOffByteShield = false;
    for (const e of [...game.enemies]) {
      if (!isSentryByteShieldActive(e)) continue;
      const halfW = SENTRY_SHIELD_HALF_W * clamp(e.shieldProg || 0, 0, 1);
      const clampedX = clamp(ring.x, e.x - halfW, e.x + halfW);
      const arcY = getSentryByteShieldY(e, clampedX);
      if (Math.hypot(ring.x - clampedX, ring.y - arcY) <= r + 4) {
        const bsKey = `BS_${e.id}`;
        if ((ring.hitCooldowns.get(bsKey) || 0) <= 0) {
          const { nx, ny } = getSentryByteShieldNormal(e, clampedX);
          const dot = ring.vx * nx + ring.vy * ny;
          if (dot < 0) {
            ring.vx -= 2 * dot * nx;
            ring.vy -= 2 * dot * ny;
            ring.x = clampedX + nx * (r + 6);
            ring.y = arcY + ny * (r + 6);
          } else {
            ring.vx -= 2 * dot * nx;
            ring.vy -= 2 * dot * ny;
            ring.x = clampedX - nx * (r + 6);
            ring.y = arcY - ny * (r + 6);
          }
          const spd = Math.hypot(ring.vx, ring.vy) || PLASMA_RING_SPEED;
          ring.vx = (ring.vx / spd) * PLASMA_RING_SPEED;
          ring.vy = (ring.vy / spd) * PLASMA_RING_SPEED;
          ring.bounces++;
          ring.angle = Math.atan2(ring.vy, ring.vx);
          ring.hitCooldowns.clear();
          ring.hitCooldowns.set(bsKey, 0.14);
          startBorderTimerIfNeeded();
          if (!ring.countedHit) { ring.countedHit = true; game.shotsHit++; }
          damageSentryByteShield(game, e, ring.dmg, clampedX, arcY, false);
          game.synth.playPlasmaRingBounce();
          game.spawnDeleteBurst(clampedX, arcY, COLORS.forcefieldIce, 8, 135, 'PLAYER');
          game.spawnDeleteBurst(clampedX, arcY, COLORS.centophageAcid, 5, 115, 'PLAYER');
          bouncedOffByteShield = true;
          break;
        }
      }
    }
    if (bouncedOffByteShield) continue;

    // 2) Slice through enemies like lasers (snapshot-safe against Centoid/Centophage headshots!)
    for (const e of [...game.enemies]) {
      const ei = game.enemies.indexOf(e);
      if (ei < 0 || e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0) continue;
      if (Math.hypot(e.x - ring.x, e.y - ring.y) <= r + (e.hitRadius || 16)) {
        // Wraith spinning helicopter melee wings deflect Plasma Rings cleanly for 0 damage!
        if (isWraithSpinningMelee(e)) {
          const wKey = `WRAITH_${e.id}`;
          if ((ring.hitCooldowns.get(wKey) || 0) <= 0) {
            const nx0 = ring.x - e.x;
            const ny0 = ring.y - e.y;
            const nd = Math.max(0.001, Math.hypot(nx0, ny0));
            const nx = nx0 / nd;
            const ny = ny0 / nd;
            const dot = ring.vx * nx + ring.vy * ny;
            const rvx = dot < 0 ? (ring.vx - 2 * dot * nx) : (nx * PLASMA_RING_SPEED);
            const rvy = dot < 0 ? (ring.vy - 2 * dot * ny) : (ny * PLASMA_RING_SPEED);
            const mag = Math.max(0.001, Math.hypot(rvx, rvy));
            ring.vx = (rvx / mag) * PLASMA_RING_SPEED;
            ring.vy = (rvy / mag) * PLASMA_RING_SPEED;
            ring.angle = Math.atan2(ring.vy, ring.vx);
            ring.x = e.x + nx * (r + (e.hitRadius || 24) + 3);
            ring.y = e.y + ny * (r + (e.hitRadius || 24) + 3);
            ring.hitCooldowns.clear();
            ring.hitCooldowns.set(wKey, 0.16);
            startBorderTimerIfNeeded();
            game.synth.playPlasmaRingBounce();
            game.spawnDeleteBurst(e.x + nx * 22, e.y + ny * 22, COLORS.wraithChrome, 10, 155, 'PLAYER');
            game.spawnPopup(e.x, e.y - 24, 'DEFLECTED!', COLORS.wraithBright, 0.8);
          }
          continue;
        }
        const key = `E_${e.id}`;
        if ((ring.hitCooldowns.get(key) || 0) <= 0) {
          ring.hitCooldowns.set(key, PLASMA_RING_HIT_COOLDOWN);
          startBorderTimerIfNeeded();
          if (!ring.countedHit) { ring.countedHit = true; game.shotsHit++; }
          damageEnemy(game, ei, ring.dmg, e.x, e.y, COLORS.centophageAcid, false, { source: 'PLASMA' });
          game.spawnDeleteBurst(e.x, e.y, COLORS.centophageViolet, 4, 110, 'PLAYER');
        }
      }
    }

    // 3) Slice through Enforcer Wings (snapshot-safe)
    for (const ew of [...game.enforcerWings]) {
      const wi = game.enforcerWings.indexOf(ew);
      if (wi < 0) continue;
      if (Math.hypot(ew.x - ring.x, ew.y - ring.y) <= r + 14) {
        const key = `W_${ew.id}`;
        if ((ring.hitCooldowns.get(key) || 0) <= 0) {
          ring.hitCooldowns.set(key, PLASMA_RING_HIT_COOLDOWN);
          startBorderTimerIfNeeded();
          if (!ring.countedHit) { ring.countedHit = true; game.shotsHit++; }
          damageEnforcerWing(game, wi, ring.dmg);
        }
      }
    }

    // 4) Chip Null Threads cleanly on pass-through without stopping the ring
    for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
      const trail = game.threadTrails[ti];
      if (trail.variant !== 'NULL') continue;
      const key = `T_${trail.id}`;
      if ((ring.hitCooldowns.get(key) || 0) > 0) continue;
      let hitThread = false;
      for (const seg of trail.segments) {
        if (distToSeg(ring.x, ring.y, seg.x1, seg.y1, seg.x2, seg.y2) <= r + 4) {
          hitThread = true;
          break;
        }
      }
      if (hitThread) {
        ring.hitCooldowns.set(key, PLASMA_RING_HIT_COOLDOWN);
        trail.hitsRemaining -= 2;
        trail.flashTimer = 0.14;
        if (trail.hitsRemaining <= 0) {
          shatterThreadTrail(game, ti);
        } else {
          game.synth.playThreadDeflect();
        }
      }
    }
  }
}

/* =========================================================================
   PULSE BEACON POWER-UP (DEPLOYABLE PULSING ORB: 1 DMG / 2x VS METAMORPH / +1 SHIELD)
   - Up to 2 Pulse Beacons can exist simultaneously on the field!
   - 16.0s duration per Beacon (pauses during banners & wave gaps)
   - Pulses once every 1.0s: 1 dmg to enemies inside radius (2x to Metamorphs!),
     grants +1 HP shield (max 3 HP) on Pulse 1 and once every 2 pulses thereafter.
   - Once the last Beacon disappears, any active Beacon Shield lasts for 8.0 seconds.
   ========================================================================= */
function triggerBeaconPulse(game, beacon, bs) {
  const bx = beacon.x;
  const by = beacon.y;
  const r = BEACON_PULSE_RADIUS;
  const pulseIdx = Math.max(1, beacon.pulsesEmitted || 1);
  const isShieldPulse = ((pulseIdx - 1) % BEACON_SHIELD_PULSE_STRIDE) === 0;

  if (!Array.isArray(bs.pulses)) bs.pulses = [];
  bs.pulses.push({
    x: bx,
    y: by,
    radius: 12,
    maxRadius: r,
    life: 0.58,
    maxLife: 0.58,
    isShieldPulse
  });

  if (game.synth && game.synth.playBeaconPulse) {
    game.synth.playBeaconPulse();
  }
  game.spawnDeleteBurst(bx, by, COLORS.beaconEmerald, 6, 90, 'PLAYER');

  const baseDmg = BEACON_PULSE_DMG * getPlayerDamageMult(game);

  // 1) Damage all enemies inside the Beacon pulse radius (2x damage to Metamorphs! Snapshot-safe!)
  for (const e of [...game.enemies]) {
    const ei = game.enemies.indexOf(e);
    if (ei < 0 || e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0) continue;
    if (Math.hypot(e.x - bx, e.y - by) <= r + (e.hitRadius || 16)) {
      const dmg = e.type === 'METAMORPH' ? (baseDmg * BEACON_METAMORPH_DMG_MULT) : baseDmg;
      if (isSentryByteShieldActive(e) && by > e.y + 8) {
        damageSentryByteShield(game, e, dmg, e.x, getSentryByteShieldY(e, e.x), false);
      } else {
        damageEnemy(game, ei, dmg, e.x, e.y, COLORS.beaconEmerald, false, { source: 'BEACON' });
      }
    }
  }

  // 2) Damage Enforcer Wings inside the pulse radius
  for (let li = game.enforcerWings.length - 1; li >= 0; li--) {
    const ew = game.enforcerWings[li];
    if (Math.hypot(ew.x - bx, ew.y - by) <= r + 14) {
      damageEnforcerWing(game, li, baseDmg);
    }
  }

  // 3) Pop floating capsules inside the pulse radius
  for (let ci = game.capsules.length - 1; ci >= 0; ci--) {
    const cap = game.capsules[ci];
    if (Math.hypot(cap.x - bx, cap.y - by) <= r + cap.hitRadius) {
      destroyAndCollectCapsule(game, ci);
    }
  }

  // 4) Grant +1 HP Beacon Shield (up to max 3 HP) on the 1st pulse and once every 2 pulses thereafter!
  const p = game.player;
  if (isShieldPulse && p && p.alive && !p.capturedById) {
    const shipOffsets = p.dual ? [-14, 14] : [0];
    const inRange = shipOffsets.some(ox => Math.hypot((p.x + ox) - bx, p.y - by) <= r + 18);
    if (inRange) {
      p.beaconShieldTimer = 0;
      const prev = p.beaconShield || 0;
      if (prev < BEACON_SHIELD_MAX_HP) {
        p.beaconShield = Math.min(BEACON_SHIELD_MAX_HP, prev + 1);
        p.beaconShieldFlash = 0.28;
        if (game.synth && game.synth.playBeaconShield) game.synth.playBeaconShield();
        game.spawnDeleteBurst(p.x, p.y, COLORS.beaconEmerald, 8, 110, 'PLAYER');
        game.spawnPopup(p.x, p.y - 30, `BEACON SHIELD ${p.beaconShield}/${BEACON_SHIELD_MAX_HP}`, COLORS.beaconEmerald, 1.05);
        if (game.updateHUD) game.updateHUD();
      } else {
        p.beaconShieldFlash = 0.16;
      }
    }
  }
}

export function updatePulseBeacon(game, dt) {
  const bs = game.pulseBeaconState;
  if (!bs) return;

  // Always animate expanding visual pulse shockwave rings
  if (Array.isArray(bs.pulses) && bs.pulses.length > 0) {
    for (let i = bs.pulses.length - 1; i >= 0; i--) {
      const pr = bs.pulses[i];
      pr.life -= dt;
      const prog = clamp(1 - pr.life / Math.max(0.01, pr.maxLife), 0, 1);
      pr.radius = lerp(12, pr.maxRadius, 1 - Math.pow(1 - prog, 2.3));
      if (pr.life <= 0) bs.pulses.splice(i, 1);
    }
  }

  if (!Array.isArray(bs.beacons) || bs.beacons.length === 0) return;

  const inPauseWindow =
    isGaugeBurnActive(game) ||
    game.sectorPhase === 'PRISM_INTRO' ||
    game.sectorPhase === 'BANNER' ||
    game.sectorPhase === 'CHALLENGE_BANNER' ||
    game.sectorPhase === 'CHALLENGE_REWARD' ||
    game.sectorPhase === 'CLEARED' ||
    game.sectorPhase === 'WAVE_GAP';

  if (inPauseWindow) return;

  let anyExpired = false;
  for (let bi = bs.beacons.length - 1; bi >= 0; bi--) {
    const b = bs.beacons[bi];
    b.timer = Math.max(0, (b.timer || 0) - dt);
    const maxPulses = b.maxPulses || Math.round(BEACON_DURATION / BEACON_PULSE_INTERVAL);
    b.pulseCooldown = (b.pulseCooldown ?? BEACON_PULSE_INTERVAL) - dt;
    if (b.pulseCooldown <= 0 && (b.pulsesEmitted || 0) < maxPulses) {
      // Strict 1.0s heartbeat cadence — clamp carryover so a frame hitch can never double-fire!
      b.pulseCooldown = BEACON_PULSE_INTERVAL + Math.max(-0.05, b.pulseCooldown);
      b.pulsesEmitted = (b.pulsesEmitted || 0) + 1;
      triggerBeaconPulse(game, b, bs);
    }

    if (b.timer <= 0.001) {
      // Emit the exact final (16th) pulse cleanly on expiry if timing fell a hair short of 16.00s
      if ((b.pulsesEmitted || 0) < maxPulses) {
        b.pulsesEmitted = maxPulses;
        triggerBeaconPulse(game, b, bs);
      }
      bs.beacons.splice(bi, 1);
      anyExpired = true;
    }
  }

  // Sync top-level summary timer & power-up gauge fill to longest-lived active Beacon
  if (bs.beacons.length > 0) {
    const maxLeft = bs.beacons.reduce((m, b) => Math.max(m, b.timer || 0), 0);
    const newest = bs.beacons[bs.beacons.length - 1];
    bs.x = newest.x;
    bs.y = newest.y;
    bs.timer = maxLeft;
    bs.maxTimer = BEACON_DURATION;
    if (hasPowerup(game, 'BEACON') && bs.phase === 'PLACED') {
      game.powerup.slots.BEACON = (maxLeft / Math.max(0.1, BEACON_DURATION)) * POWERUP_MAX_ENERGY;
    }
  } else if (anyExpired) {
    // Last deployed Beacon just vanished -> start the 8.0s post-disappear Beacon Shield countdown!
    if (game.player && (game.player.beaconShield || 0) > 0) {
      game.player.beaconShieldTimer = BEACON_SHIELD_POST_DUR;
      if (game.updateHUD) game.updateHUD();
    }
    if (bs.phase === 'PLACED') {
      const leftoverPulses = Array.isArray(bs.pulses) ? bs.pulses : [];
      removePowerupSlot(game, 'BEACON', false);
      // Preserve last fading shockwave rings visually after slot expires
      if (game.pulseBeaconState) {
        game.pulseBeaconState.pulses = leftoverPulses;
      }
    }
  }
}
