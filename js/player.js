/* =========================================================================
   AUREX FIGHTER STATE, 2D MOVEMENT, STACKABLE WEAPON FIRING & DEBUFFS
   ========================================================================= */

import {
  ARC_WAVE_INTERVAL,
  ARC_WAVE_MANUAL_COOLDOWN,
  ARC_WAVE_MAX,
  BEACON_DURATION,
  BEACON_MAX_ACTIVE,
  BEACON_ORB_SPEED,
  BEACON_PULSE_INTERVAL,
  BEACON_SHIELD_IFRAMES,
  BIT_RENDER_DUAL_FIRE_INTERVAL,
  BIT_RENDER_FIRE_INTERVAL,
  BIT_RENDER_SHOT_COST,
  CANNON_AUTO_FIRE_DELAY,
  CHAIN_LIGHTNING_BURST_COOLDOWN,
  CHAIN_LIGHTNING_BURST_COUNT,
  CHAIN_LIGHTNING_BURST_INTERVAL,
  CHAIN_LIGHTNING_CANNON_CHARGE_DUR,
  CHAIN_LIGHTNING_CANNON_DUAL_CHARGE_DUR,
  CHAIN_LIGHTNING_SHIELD_DUR,
  COLORS,
  CYAN_SHOT_ENERGY_COST,
  FIRE_COOLDOWN,
  FLUX_THREAD_SLOW_DUR,
  FORCEFIELD_DEMAT_DUR,
  FORCEFIELD_IFRAMES,
  FORCEFIELD_MAT_DUR,
  FORCEFIELD_MAX_HP,
  GHOST_BLAST_DEBUFF_DUR,
  GHOST_FATAL_BURN_DUR,
  GHOST_FIRE_AURA_DUR,
  LOGICAL_H,
  LOGICAL_W,
  NULL_FIELD_DMG_MULT,
  NULL_THREAD_DMG_DEBUFF_DUR,
  PLASMA_AIM_TIMEOUT,
  PLASMA_RING_SHOT_INTERVAL,
  PLAYER_BULLET_SPEED,
  PLAYER_DEFAULT_Y,
  PLAYER_MAX_Y,
  PLAYER_MIN_Y,
  PLAYER_SPEED,
  POWERUP_MAX_ENERGY,
  PRISM_SHIELD_HP,
  PRISM_SHIELD_IFRAMES,
  PULSAR_JAM_DUR,
  PULSAR_SPARK_SLOW_DUR,
  WRAITH_MELEE_SHRED_INTERVAL,
  YELLOW_SHOT_ENERGY_COST,
  ZERO_DAY_CHARGE_DUR
} from './config.js';
import { clamp } from './utils.js';
import {
  consumePowerupEnergy,
  getActivePowerups,
  hasPowerup,
  removePowerupSlot,
  syncBitRenderDualTransition
} from './powerups.js';
import { fireCannonShot, fireChainLightning, fireElectroBallCannon, fireHomingMissiles, fireSinglePlasmaRing, spawnArcWaveFromPlayer, triggerDeathCrossLightning } from './projectiles.js';
import { fireZeroDayBolt } from './mirai.js';
import { beginForceQuitPurge, fireBitRenderShot, isGaugeBurnActive, triggerGaugeBurn } from './ghost_bitbug.js';
import {
  damageWingBladesFromMeleeShred,
  destroyAllWingBlades,
  isWingBladesActive,
  syncWingBladesDualTransition
} from './wraith_razor.js';

export function createPlayerState() {
  return {
    x: LOGICAL_W * 0.5,
    y: PLAYER_DEFAULT_Y,
    prevX: LOGICAL_W * 0.5,
    prevY: PLAYER_DEFAULT_Y,
    vx: 0,
    vy: 0,
    bankAxis: 0,
    thrustAxis: 0,
    animClip: 'idle',
    bankFrame: 0,
    animClock: 0,
    dual: false,
    alive: true,
    respawnTimer: 0,
    invulnTimer: 0,
    wraithShredCooldown: 0,
    plasmaShieldTimer: 0,
    prismShieldMain: 0,
    prismShieldWing: 0,
    prismShieldMainIframes: 0,
    prismShieldWingIframes: 0,
    prismShieldMainFlash: 0,
    prismShieldWingFlash: 0,
    beaconShield: 0,
    beaconShieldTimer: 0,
    beaconShieldIframes: 0,
    beaconShieldFlash: 0,
    fireCooldown: 0,
    zeroDayBulletCooldown: 0,
    laserTickCooldown: 0,
    laserFxCooldown: 0,
    arcWaveCooldown: 0,
    lightningCooldown: 0,
    lightningBurstLeft: 0,
    lightningBurstTimer: 0,
    lightningBurstExclude: null,
    lightningActiveTimer: 0,
    lightningShieldTimer: 0,
    lightningCannonCharge: 0,
    _lightningCannonReady: false,
    bitRenderCooldown: 0,
    bitRenderNextSide: 0,
    _wasDual: false,
    vibrateAmp: 0,
    missileVibTimer: 0,
    slowTimer: 0,
    slowMax: FLUX_THREAD_SLOW_DUR,
    dmgDebuffTimer: 0,
    dmgDebuffMax: NULL_THREAD_DMG_DEBUFF_DUR,
    pwrDmgDebuffTimer: 0,
    pwrDmgDebuffMax: GHOST_BLAST_DEBUFF_DUR,
    gaugeBurnTimer: 0,
    gaugeBurnMax: GHOST_FATAL_BURN_DUR,
    ghostFireAuraTimer: 0,
    ghostFireAuraMax: GHOST_FIRE_AURA_DUR,
    fireJamTimer: 0,
    fireJamMax: PULSAR_JAM_DUR,
    sparkSlowTimer: 0,
    sparkSlowMax: PULSAR_SPARK_SLOW_DUR,
    capturedById: null
  };
}

export function clampPlayerPosition(game) {
  const margin = game.player.dual ? 34 : 20;
  game.player.x = clamp(game.player.x, margin, LOGICAL_W - margin);
  game.player.y = clamp(game.player.y, PLAYER_MIN_Y, PLAYER_MAX_Y);
}

export const clampPlayerX = clampPlayerPosition;

/**
 * True while the temporary Plasma Rings shield is active:
 * - While paused aiming/firing Plasma Rings (AIMING / FIRING)
 * - Plus 0.5s of non-blinking invincibility right after firing all 3 rings!
 */
export function isPlasmaShieldActive(game) {
  const p = game.player;
  if (!p || !p.alive) return false;
  const ps = game.plasmaRingState;
  if (ps && (ps.phase === 'AIMING' || ps.phase === 'FIRING')) return true;
  return (p.plasmaShieldTimer || 0) > 0;
}

/**
 * True while the player is actively discharging Chain Lightning (enables bullet ricochet!).
 */
export function isPlayerShootingLightning(game) {
  const p = game.player;
  if (!p || !p.alive || p.capturedById || p.fireJamTimer > 0 || isGaugeBurnActive(game)) return false;
  if (!hasPowerup(game, 'YELLOW')) return false;
  return p.lightningBurstLeft > 0 || (p.lightningActiveTimer || 0) > 0;
}

/**
 * True while Chain Lightning's 2.0s defensive electric shock invincibility & repel aura is active!
 */
export function isLightningShieldActive(game) {
  const p = game.player;
  if (!p || !p.alive || isGaugeBurnActive(game)) return false;
  return (p.lightningShieldTimer || 0) > 0;
}

/**
 * True while Aurex's 10-HP Forcefield power-up barrier is materialized & ready to block hits.
 */
export function isForcefieldShieldActive(game) {
  const p = game.player;
  const ff = game.forcefieldState;
  if (!p || !p.alive || !ff || isGaugeBurnActive(game)) return false;
  if (!hasPowerup(game, 'FORCEFIELD')) return false;
  return (ff.hp || 0) > 0 && (ff.prog || 0) >= 0.45;
}

export function absorbForcefieldHit(game, sx, sy) {
  if (!isForcefieldShieldActive(game)) return false;
  const p = game.player;
  const ff = game.forcefieldState;
  if ((ff.iframes || 0) > 0) return true;

  ff.hp = Math.max(0, ff.hp - 1);
  ff.iframes = FORCEFIELD_IFRAMES;
  ff.flashTimer = 0.22;
  game.shake = Math.max(game.shake, 0.10);
  game.powerup.slots.FORCEFIELD = (ff.hp / Math.max(1, ff.maxHp || FORCEFIELD_MAX_HP)) * POWERUP_MAX_ENERGY;

  if (ff.hp <= 0) {
    ff.iframes = 0;
    ff.flashTimer = 0;
    ff.prog = 0;
    ff.phase = 'OFF';
    p.invulnTimer = Math.max(p.invulnTimer || 0, 0.75);
    game.spawnDeleteBurst(sx, sy, COLORS.forcefieldIce, 16, 165, 'PLAYER');
    game.spawnDeleteBurst(sx, sy, COLORS.forcefieldBright, 10, 130, 'PLAYER');
    if (game.synth && game.synth.playByteShieldBreak) game.synth.playByteShieldBreak();
    else game.synth.playThreadShatter();
    removePowerupSlot(game, 'FORCEFIELD', true);
    game.spawnPopup(sx, sy - 28, 'FORCEFIELD SHATTERED!', COLORS.forcefieldIce, 1.3);
  } else {
    game.spawnDeleteBurst(sx, sy, COLORS.forcefieldIce, 7, 110, 'PLAYER');
    game.spawnDeleteBurst(sx, sy, COLORS.forcefieldBright, 4, 85, 'PLAYER');
    if (game.synth && game.synth.playByteShieldHit) game.synth.playByteShieldHit();
    else game.synth.playArmorPing();
  }
  if (game.updateHUD) game.updateHUD();
  if (game.updateStatusPills) game.updateStatusPills();
  if (game.sandboxMode && game.syncSandboxUI) game.syncSandboxUI();
  return true;
}

/**
 * Movement speed multiplier — Flux Field (1.5x slower) does NOT stack with Cyan Flux Thread slow.
 */
export function getPlayerMoveSpeedMult(game) {
  const threadSlow = game.player.slowTimer > 0 ? 0.45 : 1.0;
  const fieldSlow = (game.fieldDebuff && game.fieldDebuff.type === 'CYAN') ? (1 / 1.5) : 1.0;
  return Math.min(threadSlow, fieldSlow);
}

/**
 * Fire cooldown multiplier (>1 = slower fire rate) — Flux Field (1.5x) & Pulsar Sparks (2x).
 */
export function getPlayerFireCooldownMult(game) {
  const fieldSlow = (game.fieldDebuff && game.fieldDebuff.type === 'CYAN') ? 1.5 : 1.0;
  const sparkSlow = game.player.sparkSlowTimer > 0 ? 2.0 : 1.0;
  return Math.max(fieldSlow, sparkSlow);
}

/**
 * Outgoing damage multiplier — Null Field (0.33x dmg) does NOT stack with Null Thread -20% dmg.
 */
export function getPlayerDamageMult(game) {
  const threadDmg = game.player.dmgDebuffTimer > 0 ? 0.8 : 1.0;
  const fieldDmg = (game.fieldDebuff && game.fieldDebuff.type === 'RED') ? NULL_FIELD_DMG_MULT : 1.0;
  return Math.min(threadDmg, fieldDmg);
}

function fireStandardWhiteBullets(game, shipOffsets, baseDmg, weakened, isZeroDay = false) {
  const p = game.player;
  if (isZeroDay) {
    p.zeroDayBulletCooldown = FIRE_COOLDOWN * 1.35 * getPlayerFireCooldownMult(game);
  }
  p.fireCooldown = FIRE_COOLDOWN * getPlayerFireCooldownMult(game);
  for (const ox of shipOffsets) {
    game.playerBullets.push({
      x: p.x + ox,
      y: p.y - 16,
      vy: -PLAYER_BULLET_SPEED,
      dmg: baseDmg,
      weakened,
      purple: false,
      redLaserBullet: false,
      zeroDayBullet: isZeroDay,
      slowedByFlux: false,
      dissolveTimer: 0,
      dissolveMax: 0
    });
    game.shotsFired++;
  }
  game.synth.playLaser(weakened);
}

function fireStackedZeroDayBullets(game, shipOffsets, baseDmg, weakened) {
  const p = game.player;
  p.zeroDayBulletCooldown = FIRE_COOLDOWN * 1.45 * getPlayerFireCooldownMult(game);
  for (const ox of shipOffsets) {
    game.playerBullets.push({
      x: p.x + ox,
      y: p.y - 16,
      vy: -PLAYER_BULLET_SPEED,
      dmg: baseDmg,
      weakened,
      purple: false,
      redLaserBullet: false,
      zeroDayBullet: true,
      slowedByFlux: false,
      dissolveTimer: 0,
      dissolveMax: 0
    });
    game.shotsFired++;
  }
}

function fireSingleArcWave(game) {
  const p = game.player;
  const aw = game.arcWaveState;
  if (aw.phase === 'CANNON_READY' || aw.phase === 'CANNON_CHARGING' || !hasPowerup(game, 'PURPLE')) {
    return false;
  }

  aw.wavesFired++;
  aw.phase = 'ACTIVE';
  p.arcWaveCooldown = (game.autoFire ? ARC_WAVE_INTERVAL : ARC_WAVE_MANUAL_COOLDOWN) * getPlayerFireCooldownMult(game);
  spawnArcWaveFromPlayer(game);

  const remaining = Math.max(0, ARC_WAVE_MAX - aw.wavesFired);
  game.powerup.slots.PURPLE = (remaining / ARC_WAVE_MAX) * POWERUP_MAX_ENERGY;

  if (aw.wavesFired >= ARC_WAVE_MAX) {
    // Ready for double-tap / double-click Cannon Shot finisher!
    aw.phase = 'CANNON_READY';
    aw.cannonTapGrace = 0.22;
    game.spawnPopup(p.x, p.y - 36, 'CANNON PRIMED! 2x TAP!', COLORS.purpleBright, 1.4);
  } else {
    game.spawnPopup(p.x, p.y - 32, `ARC WAVE ${aw.wavesFired}/${ARC_WAVE_MAX}`, COLORS.purpleBright, 0.95);
  }
  return true;
}

function absorbPrismShieldHit(game, side, sx, sy) {
  const p = game.player;
  const isWing = side === 'WING';
  const hpKey = isWing ? 'prismShieldWing' : 'prismShieldMain';
  const ifKey = isWing ? 'prismShieldWingIframes' : 'prismShieldMainIframes';
  const flKey = isWing ? 'prismShieldWingFlash' : 'prismShieldMainFlash';
  if ((p[hpKey] || 0) <= 0) return false;
  if ((p[ifKey] || 0) > 0) return true; // Clone-style brief shield i-frames absorb overlapping hits safely

  p[hpKey] = Math.max(0, p[hpKey] - 1);
  p[ifKey] = PRISM_SHIELD_IFRAMES;
  p[flKey] = 0.22;
  game.shake = Math.max(game.shake, 0.12);

  if (p[hpKey] <= 0) {
    // Glitch dissolve effect + pilot invincibility blinking frames when this fighter's Prism Shield breaks!
    p[ifKey] = 0;
    p[flKey] = 0;
    p.invulnTimer = Math.max(p.invulnTimer || 0, 1.5);
    if (game.spawnGlitchBlast) {
      game.spawnGlitchBlast(sx, sy, 34, 'PRISM_DISSOLVE');
    }
    game.spawnDeleteBurst(sx, sy, '#7efaff', 14, 150, 'PLAYER');
    game.spawnDeleteBurst(sx, sy, '#ff52c8', 8, 125, 'PLAYER');
    if (game.synth && game.synth.playPrismGlitch) {
      game.synth.playPrismGlitch();
    } else {
      game.synth.playThreadShatter();
    }
    game.spawnPopup(sx, sy - 26, 'PRISM SHIELD DISSOLVED!', '#ff52c8', 1.25);
  } else {
    game.spawnDeleteBurst(sx, sy, '#7efaff', 6, 95, 'PLAYER');
    game.synth.playArmorPing();
  }
  if (game.updateHUD) {
    game.updateHUD();
  }
  if (game.sandboxMode && game.syncSandboxUI) {
    game.syncSandboxUI();
  }
  return true;
}

function absorbBeaconShieldHit(game, sx, sy) {
  const p = game.player;
  if ((p.beaconShield || 0) <= 0) return false;
  if ((p.beaconShieldIframes || 0) > 0) return true;

  p.beaconShield = Math.max(0, p.beaconShield - 1);
  p.beaconShieldIframes = BEACON_SHIELD_IFRAMES;
  p.beaconShieldFlash = 0.24;
  game.shake = Math.max(game.shake, 0.11);

  if (p.beaconShield <= 0) {
    p.beaconShieldTimer = 0;
    p.beaconShieldIframes = 0;
    p.beaconShieldFlash = 0;
    p.invulnTimer = Math.max(p.invulnTimer || 0, 0.85);
    game.spawnDeleteBurst(sx, sy, COLORS.beaconEmerald, 14, 150, 'PLAYER');
    game.spawnDeleteBurst(sx, sy, '#ffffff', 8, 120, 'PLAYER');
    game.synth.playThreadShatter();
    game.spawnPopup(sx, sy - 26, 'BEACON SHIELD BROKEN!', COLORS.beaconEmerald, 1.2);
  } else {
    game.spawnDeleteBurst(sx, sy, COLORS.beaconEmerald, 7, 105, 'PLAYER');
    game.synth.playArmorPing();
  }
  if (game.updateHUD) game.updateHUD();
  if (game.sandboxMode && game.syncSandboxUI) game.syncSandboxUI();
  return true;
}

/**
 * Fatal.ERR (Ghost Process 2nd Form) contact handler:
 * - If player has ANY shield (Forcefield, Beacon, Prism Main/Wing, Plasma, Lightning),
 *   wipes ALL of them at once including Prism Shields!
 * - If player has NO shields, deducts 2 lives instead of 1!
 */
export function handleFatalErrPlayerContact(game, enemy) {
  const p = game.player;
  if (!p || !p.alive || p.capturedById || p.invulnTimer > 0) return;

  const ff = game.forcefieldState;
  const hasForcefield = !!(hasPowerup(game, 'FORCEFIELD') && ff && (ff.hp || 0) > 0);
  const hasBeacon = (p.beaconShield || 0) > 0;
  const hasPrismMain = (p.prismShieldMain || 0) > 0;
  const hasPrismWing = !!(p.dual && (p.prismShieldWing || 0) > 0);
  const hasPlasma = isPlasmaShieldActive(game);
  const hasLightning = (p.lightningShieldTimer || 0) > 0;
  const hasWingBlades = isWingBladesActive(game, true);

  if (hasForcefield || hasBeacon || hasPrismMain || hasPrismWing || hasPlasma || hasLightning || hasWingBlades) {
    if (hasWingBlades) {
      destroyAllWingBlades(game, {
        removePowerupSlot,
        spawnBurst: (g, x, y, col, n, spd) => g.spawnDeleteBurst(x, y, col, n, spd, 'PLAYER')
      });
    }
    if (hasForcefield) {
      ff.hp = 0;
      ff.prog = 0;
      ff.iframes = 0;
      ff.flashTimer = 0;
      ff.phase = 'OFF';
      removePowerupSlot(game, 'FORCEFIELD', true);
    }
    if (hasBeacon) {
      p.beaconShield = 0;
      p.beaconShieldTimer = 0;
      p.beaconShieldIframes = 0;
      p.beaconShieldFlash = 0;
    }
    if (hasPrismMain || hasPrismWing) {
      if (game.spawnGlitchBlast) {
        if (hasPrismMain) game.spawnGlitchBlast(p.dual ? p.x - 14 : p.x, p.y, 38, 'PRISM_DISSOLVE');
        if (hasPrismWing) game.spawnGlitchBlast(p.x + 14, p.y, 38, 'PRISM_DISSOLVE');
      }
      p.prismShieldMain = 0;
      p.prismShieldWing = 0;
      p.prismShieldMainIframes = 0;
      p.prismShieldWingIframes = 0;
      p.prismShieldMainFlash = 0;
      p.prismShieldWingFlash = 0;
    }
    if (hasPlasma) {
      p.plasmaShieldTimer = 0;
      if (game.plasmaRingState && (game.plasmaRingState.phase === 'AIMING' || game.plasmaRingState.phase === 'FIRING')) {
        game.plasmaRingState.phase = 'ACTIVE_BORDER';
      }
    }
    if (hasLightning) {
      p.lightningShieldTimer = 0;
    }

    p.invulnTimer = 1.5;
    if (enemy) enemy.repelGrace = 0.7;
    game.shake = Math.max(game.shake, 0.36);
    game.hitStop = 0.045;
    if (game.spawnGlitchBlast) {
      game.spawnGlitchBlast(p.x, p.y, 48, 'FORCE_QUIT');
    }
    game.spawnDeleteBurst(p.x, p.y, COLORS.ghostCyan, 18, 185, 'PLAYER');
    game.spawnDeleteBurst(p.x, p.y, COLORS.ghostViolet, 16, 165, 'PLAYER');
    if (game.synth && game.synth.playGhostShieldWipe) game.synth.playGhostShieldWipe();
    else game.synth.playByteShieldBreak();
    game.spawnPopup(p.x, Math.max(48, p.y - 34), 'FATAL.ERR // ALL SHIELDS WIPED!', COLORS.ghostViolet, 1.55);
    if (game.updateHUD) game.updateHUD();
    if (game.updateStatusPills) game.updateStatusPills();
    if (game.sandboxMode && game.syncSandboxUI) game.syncSandboxUI();
    return;
  }

  // Unshielded touch -> deduct 2 lives instead of 1!
  if (enemy) enemy.repelGrace = 0.7;
  damagePlayer(game, enemy ? enemy.x : p.x, enemy ? enemy.y : p.y, { fatalDoubleLife: true });
}

/**
 * Wraith melee helicopter-spin contact handler:
 * Rapidly shreds active shields on short intervals (Wing Blades, Forcefield, Beacon, Prism Main/Wing);
 * once all shields are stripped, falls through to standard damagePlayer().
 */
export function handleWraithMeleeSpinContact(game, enemy) {
  const p = game.player;
  if (!p || !p.alive || p.capturedById) return;
  const ex = enemy ? enemy.x : p.x;
  const ey = enemy ? enemy.y : p.y;

  // Brief per-shred cooldown lets the spinning rotor aggressively chew through shield layers without instant single-frame deletion
  if ((p.wraithShredCooldown || 0) > 0) return;

  const hooks = {
    removePowerupSlot,
    spawnBurst: (g, x, y, col, n, spd) => g.spawnDeleteBurst(x, y, col, n, spd, 'PLAYER'),
    spawnScorePopup: (g, x, y, txt, col) => g.spawnPopup(x, y, txt, col, 0.85)
  };
  let shredded = false;
  let shredCol = COLORS.wraithBright;

  if (isWingBladesActive(game)) {
    shredded = damageWingBladesFromMeleeShred(game, (p.x + ex) * 0.5, (p.y + ey) * 0.5, hooks);
    shredCol = COLORS.wraithBright;
  } else {
    const ff = game.forcefieldState;
    if (hasPowerup(game, 'FORCEFIELD') && ff && (ff.hp || 0) > 0) {
      ff.hp = Math.max(0, ff.hp - 1);
      ff.flashTimer = 0.16;
      ff.iframes = 0.08;
      game.powerup.slots.FORCEFIELD = (ff.hp / Math.max(1, ff.maxHp || FORCEFIELD_MAX_HP)) * POWERUP_MAX_ENERGY;
      if (ff.hp <= 0) {
        ff.prog = 0;
        ff.phase = 'OFF';
        removePowerupSlot(game, 'FORCEFIELD', true);
      }
      shredded = true;
      shredCol = COLORS.forcefieldIce;
    } else if ((p.beaconShield || 0) > 0) {
      p.beaconShield = Math.max(0, p.beaconShield - 1);
      p.beaconShieldFlash = 0.16;
      p.beaconShieldIframes = 0.08;
      if (p.beaconShield <= 0) p.beaconShieldTimer = 0;
      shredded = true;
      shredCol = COLORS.beaconEmerald;
    } else if (p.dual && (p.prismShieldWing || 0) > 0 && ex >= p.x) {
      p.prismShieldWing = Math.max(0, p.prismShieldWing - 1);
      p.prismShieldWingFlash = 0.16;
      p.prismShieldWingIframes = 0.08;
      if (p.prismShieldWing <= 0 && game.spawnGlitchBlast) {
        game.spawnGlitchBlast(p.x + 14, p.y, 34, 'PRISM_DISSOLVE');
      }
      shredded = true;
      shredCol = '#e8a6ff';
    } else if ((p.prismShieldMain || 0) > 0) {
      p.prismShieldMain = Math.max(0, p.prismShieldMain - 1);
      p.prismShieldMainFlash = 0.16;
      p.prismShieldMainIframes = 0.08;
      if (p.prismShieldMain <= 0 && game.spawnGlitchBlast) {
        game.spawnGlitchBlast(p.dual ? p.x - 14 : p.x, p.y, 34, 'PRISM_DISSOLVE');
      }
      shredded = true;
      shredCol = '#e8a6ff';
    } else if (p.dual && (p.prismShieldWing || 0) > 0) {
      p.prismShieldWing = Math.max(0, p.prismShieldWing - 1);
      p.prismShieldWingFlash = 0.16;
      p.prismShieldWingIframes = 0.08;
      shredded = true;
      shredCol = '#e8a6ff';
    } else if ((p.lightningShieldTimer || 0) > 0) {
      p.lightningShieldTimer = Math.max(0, p.lightningShieldTimer - 0.35);
      shredded = true;
      shredCol = COLORS.yellow;
    }
  }

  if (shredded) {
    p.wraithShredCooldown = WRAITH_MELEE_SHRED_INTERVAL;
    game.shake = Math.max(game.shake, 0.14);
    game.spawnDeleteBurst((p.x + ex) * 0.5, (p.y + ey) * 0.5, shredCol, 9, 165, 'PLAYER');
    if (game.synth && game.synth.playRazorSlice) game.synth.playRazorSlice();
    game.spawnPopup(p.x, Math.max(48, p.y - 30), 'SHIELD SHRED!', COLORS.wraithBright, 0.72);
    if (game.updateHUD) game.updateHUD();
    if (game.updateStatusPills) game.updateStatusPills();
    return;
  }

  if (p.invulnTimer <= 0 && !isPlasmaShieldActive(game)) {
    damagePlayer(game, ex, ey);
  }
}

/**
 * Ghost Process 1st-Form oversized Fireball hit handler (2 hits to kill!):
 * - Active Beacon / Prism shields absorb normally first (Forcefield / Plasma / Lightning checked in projectiles.js).
 * - 1st unshielded hit: does NOT kill the player — burns the Power-Up Gauge (8s) and marks the player
 *   with a subtle Obsidian Aurora burning aura for 10.0s.
 * - 2nd hit (while Ghost Fire aura is active): IGNITES and kills the player!
 */
export function handleGhostFireballPlayerHit(game, hitX = null, hitY = null) {
  const p = game.player;
  if (!p || !p.alive || p.capturedById || p.invulnTimer > 0) return;
  if (isPlasmaShieldActive(game) || isLightningShieldActive(game)) return;
  const hx = hitX !== null ? hitX : p.x;
  const hy = hitY !== null ? hitY : p.y;

  if (absorbForcefieldHit(game, hx, hy)) return;
  if (absorbBeaconShieldHit(game, p.x, p.y)) return;
  if (p.dual) {
    const hitWing = hitX !== null
      ? (hitX >= p.x)
      : ((p.prismShieldWing || 0) > 0 || (p.prismShieldMain || 0) <= 0);
    if (hitWing && absorbPrismShieldHit(game, 'WING', p.x + 14, p.y)) return;
    if (!hitWing && absorbPrismShieldHit(game, 'MAIN', p.x - 14, p.y)) return;
  } else if (absorbPrismShieldHit(game, 'MAIN', p.x, p.y)) {
    return;
  }

  // Already marked with 10s Ghost Fire Aura -> lethal 2nd hit!
  if ((p.ghostFireAuraTimer || 0) > 0) {
    p.ghostFireAuraTimer = 0;
    if (game.spawnGlitchBlast) {
      game.spawnGlitchBlast(p.x, p.y, 44, 'FORCE_QUIT');
    }
    game.spawnDeleteBurst(p.x, p.y, COLORS.ghostViolet, 16, 175, 'PLAYER');
    game.spawnDeleteBurst(p.x, p.y, COLORS.ghostCyan, 12, 155, 'PLAYER');
    game.spawnPopup(p.x, Math.max(48, p.y - 34), 'GHOST FIRE // IGNITED!', COLORS.ghostViolet, 1.5);
    damagePlayer(game, hx, hy);
    return;
  }

  // 1st hit: burn gauge (8s) + apply subtle burning Ghost Fire aura (10s) — survives!
  p.ghostFireAuraTimer = GHOST_FIRE_AURA_DUR;
  p.ghostFireAuraMax = GHOST_FIRE_AURA_DUR;
  p.invulnTimer = 0.55;
  game.shake = Math.max(game.shake, 0.2);
  triggerGaugeBurn(game, { silentPopup: true });
  game.spawnPopup(
    p.x,
    Math.max(48, p.y - 34),
    `GHOST FIRE (${GHOST_FIRE_AURA_DUR.toFixed(0)}s) • GAUGE BURNED!`,
    COLORS.ghostViolet,
    1.4
  );
  if (game.updateStatusPills) game.updateStatusPills();
  if (game.sandboxMode && game.syncSandboxUI) game.syncSandboxUI();
}

export function damagePlayer(game, hitX = null, hitY = null, opts = null) {
  const p = game.player;
  const fatalDoubleLife = !!(opts && opts.fatalDoubleLife);
  if (!p.alive || p.invulnTimer > 0) return;
  if (!fatalDoubleLife && (isPlasmaShieldActive(game) || isLightningShieldActive(game))) return;

  // Personal Forcefield (when materialized) absorbs hits BEFORE Beacon Shield, Prism Shield, Wingman, or Lives!
  if (!fatalDoubleLife && absorbForcefieldHit(game, hitX !== null ? hitX : p.x, hitY !== null ? hitY : p.y)) return;

  // Pulse Beacon 3-HP tactical shield absorbs hits BEFORE Prism Shield, Wingman, or Lives!
  if (!fatalDoubleLife && absorbBeaconShieldHit(game, p.x, p.y)) return;

  const active = getActivePowerups(game);
  const lead = active[0] || null;
  const shipCol = lead === 'RED'
    ? COLORS.nullRed
    : (lead === 'PURPLE'
      ? COLORS.purple
      : (lead === 'YELLOW'
        ? COLORS.yellow
        : (lead === 'PLASMA'
          ? COLORS.centophageAcid
          : (lead === 'PAYLOAD'
            ? COLORS.payloadMagenta
            : (lead === 'BEACON'
              ? COLORS.beaconEmerald
              : (lead === 'FORCEFIELD'
                ? COLORS.forcefieldIce
                : (lead === 'CIPHER'
                  ? COLORS.cipherBrightRed
                  : (lead === 'RAZOR'
                    ? COLORS.wraithBright
                    : (lead === 'PURGE'
                      ? COLORS.ghostCyan
                      : (lead === 'CLONE' ? COLORS.clonePurple : (lead === 'CYAN' ? COLORS.cyan : '#ffffff')))))))))));

  if (p.dual && !fatalDoubleLife) {
    // Each fighter has its own independent 8 HP Prism Shield (main at p.x - 14, wingman at p.x + 14)
    const hitWing = hitX !== null
      ? (hitX >= p.x)
      : ((p.prismShieldWing || 0) > 0 || (p.prismShieldMain || 0) <= 0);
    if (hitWing) {
      if (absorbPrismShieldHit(game, 'WING', p.x + 14, p.y)) return;
      // Right wingman had no shield left -> wingman deleted, main keeps its own Prism Shield intact!
      p.dual = false;
      p.prismShieldWing = 0;
      p.prismShieldWingIframes = 0;
      p.prismShieldWingFlash = 0;
      p.invulnTimer = 1.6;
      game.activeLaserBeams = [];
      game.shake = 0.24;
      game.spawnDeleteBurst(p.x + 14, p.y, shipCol, 20, 180, 'PLAYER');
      game.spawnPopup(p.x, p.y - 24, 'WINGMAN DELETED', COLORS.amber, 1.2);
      game.synth.playDeleteBurst(true);
      if (game.updateHUD) game.updateHUD();
      if (game.sandboxMode && game.syncSandboxUI) game.syncSandboxUI();
      return;
    }
    if (absorbPrismShieldHit(game, 'MAIN', p.x - 14, p.y)) return;
    // Left fighter had no shield left -> left fighter deleted; surviving wingman promotes to sole fighter & keeps its own Prism Shield!
    p.dual = false;
    p.prismShieldMain = p.prismShieldWing || 0;
    p.prismShieldMainIframes = p.prismShieldWingIframes || 0;
    p.prismShieldMainFlash = p.prismShieldWingFlash || 0;
    p.prismShieldWing = 0;
    p.prismShieldWingIframes = 0;
    p.prismShieldWingFlash = 0;
    p.invulnTimer = 1.6;
    game.activeLaserBeams = [];
    game.shake = 0.24;
    game.spawnDeleteBurst(p.x - 14, p.y, shipCol, 20, 180, 'PLAYER');
    game.spawnPopup(p.x, p.y - 24, 'FIGHTER DELETED', COLORS.amber, 1.2);
    game.synth.playDeleteBurst(true);
    if (game.updateHUD) game.updateHUD();
    if (game.sandboxMode && game.syncSandboxUI) game.syncSandboxUI();
    return;
  }

  // Single fighter: independent Prism Shield absorbs hits like Clone lives!
  if (!fatalDoubleLife && absorbPrismShieldHit(game, 'MAIN', p.x, p.y)) return;

  // Dying with Chain Lightning immediately unleashes full-screen Vertical + Horizontal Cross Lightning!
  const hadChainLightning = !isGaugeBurnActive(game) && hasPowerup(game, 'YELLOW');
  const deathX = p.x;
  const deathY = p.y;

  // Dying preserves conserved weapons & active Fighter Clones (fair like other power-ups), while resetting Master no-death streaks!
  if (fatalDoubleLife && p.dual) {
    p.dual = false;
    game.spawnDeleteBurst(p.x + 14, p.y, COLORS.ghostViolet, 18, 175, 'PLAYER');
  }
  p.alive = false;
  p.respawnTimer = 1.75;
  p.prismShieldMain = 0;
  p.prismShieldWing = 0;
  p.prismShieldMainIframes = 0;
  p.prismShieldWingIframes = 0;
  p.prismShieldMainFlash = 0;
  p.prismShieldWingFlash = 0;
  p.beaconShield = 0;
  p.beaconShieldTimer = 0;
  p.beaconShieldIframes = 0;
  p.beaconShieldFlash = 0;
  p.vibrateAmp = 0;
  p.missileVibTimer = 0;
  p.slowTimer = 0;
  p.dmgDebuffTimer = 0;
  p.pwrDmgDebuffTimer = 0;
  p.gaugeBurnTimer = 0;
  p.ghostFireAuraTimer = 0;
  p.fireJamTimer = 0;
  p.sparkSlowTimer = 0;
  p.lightningBurstLeft = 0;
  p.lightningBurstTimer = 0;
  p.lightningActiveTimer = 0;
  p.lightningShieldTimer = 0;
  p.wraithShredCooldown = 0;
  game.masterFluxStreak = 0;
  game.masterNullStreak = 0;
  game.masterFluxRewardSpawned = false;
  game.masterNullRewardSpawned = false;
  game.redLaserActive = false;
  game.redLaserPulseTimer = 0;
  game.activeLaserBeams = [];

  const lifeCost = fatalDoubleLife ? 2 : 1;
  const deductLives = !game.sandboxMode || !game.sandboxInfiniteLives;
  if (deductLives) {
    game.lives = Math.max(0, game.lives - lifeCost);
    if (!game.sandboxMode) {
      game.livesLost = (game.livesLost || 0) + lifeCost;
    }
  }
  if (fatalDoubleLife) {
    if (game.spawnGlitchBlast) game.spawnGlitchBlast(deathX, deathY, 54, 'FORCE_QUIT');
    game.spawnPopup(deathX, Math.max(48, deathY - 30), 'FATAL.ERR // -2 LIVES!', COLORS.ghostViolet, 1.65);
  }
  if (game.sandboxMode && !game.sandboxInfiniteLives && game.lives <= 0) {
    // Training limited-lives mode never shows Game Over — loops back to default 3 lives!
    game.lives = 3;
    game.spawnPopup(deathX, Math.max(48, deathY - 34), 'TRAINING LIVES LOOP -> 3', COLORS.emerald, 1.45);
  }
  game.shake = hadChainLightning ? 0.46 : 0.34;
  game.hitStop = 0.05;
  game.spawnDeleteBurst(deathX, deathY, shipCol, 30, 225, 'PLAYER');
  game.synth.playDeleteBurst(true);
  if (hadChainLightning) {
    triggerDeathCrossLightning(game, deathX, deathY);
  }
  game.updateHUD();
  game.updateStatusPills();
  if (game.sandboxMode && game.syncSandboxUI) {
    game.syncSandboxUI();
  }

  if (!game.sandboxMode && game.lives <= 0) {
    game.gameOverTimer = 1.05;
  }
}

export function applyThreadDebuff(game, variant) {
  const p = game.player;
  if (!p.alive || isPlasmaShieldActive(game) || isLightningShieldActive(game)) return;
  if (variant === 'FLUX') {
    if (p.slowTimer < FLUX_THREAD_SLOW_DUR - 0.4) {
      game.synth.playDebuff(false);
      game.spawnPopup(p.x, p.y - 26, `STASIS SLOW ${FLUX_THREAD_SLOW_DUR.toFixed(1)}S`, COLORS.cyan, 1.15);
    }
    p.slowTimer = FLUX_THREAD_SLOW_DUR;
    p.slowMax = FLUX_THREAD_SLOW_DUR;
  } else {
    // Null Thread: NO stasis slow; inflicts -20% outgoing damage for 10.0s!
    if (p.dmgDebuffTimer < NULL_THREAD_DMG_DEBUFF_DUR - 0.4) {
      game.synth.playDebuff(true);
      game.spawnPopup(p.x, p.y - 26, `-20% DMG ${NULL_THREAD_DMG_DEBUFF_DUR.toFixed(1)}S`, COLORS.nullRed, 1.15);
    }
    p.dmgDebuffTimer = NULL_THREAD_DMG_DEBUFF_DUR;
    p.dmgDebuffMax = NULL_THREAD_DMG_DEBUFF_DUR;
  }
}

export function updatePlayer(game, dt) {
  const p = game.player;
  const aw = game.arcWaveState;
  syncBitRenderDualTransition(game);
  syncWingBladesDualTransition(game);

  if (!p.alive && game.lives > 0) {
    p.respawnTimer -= dt;
    if (p.respawnTimer <= 0) {
      p.alive = true;
      p.x = LOGICAL_W * 0.5;
      p.y = PLAYER_DEFAULT_Y;
      p.prevX = p.x;
      p.prevY = p.y;
      p.vx = 0;
      p.vy = 0;
      p.bankAxis = 0;
      p.thrustAxis = 0;
      p.animClip = 'idle';
      p.bankFrame = 0;
      p.invulnTimer = 2.0;
      p.plasmaShieldTimer = 0;
    }
  }
  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.wraithShredCooldown > 0) p.wraithShredCooldown = Math.max(0, p.wraithShredCooldown - dt);
  if (p.plasmaShieldTimer > 0) p.plasmaShieldTimer = Math.max(0, p.plasmaShieldTimer - dt);
  if (p.prismShieldMainIframes > 0) p.prismShieldMainIframes = Math.max(0, p.prismShieldMainIframes - dt);
  if (p.prismShieldWingIframes > 0) p.prismShieldWingIframes = Math.max(0, p.prismShieldWingIframes - dt);
  if (p.prismShieldMainFlash > 0) p.prismShieldMainFlash = Math.max(0, p.prismShieldMainFlash - dt);
  if (p.prismShieldWingFlash > 0) p.prismShieldWingFlash = Math.max(0, p.prismShieldWingFlash - dt);
  if (p.beaconShieldIframes > 0) p.beaconShieldIframes = Math.max(0, p.beaconShieldIframes - dt);
  if (p.beaconShieldFlash > 0) p.beaconShieldFlash = Math.max(0, p.beaconShieldFlash - dt);
  const beaconCurrentlyPlaced = !!(
    game.pulseBeaconState &&
    Array.isArray(game.pulseBeaconState.beacons) &&
    game.pulseBeaconState.beacons.length > 0
  );
  const inBeaconPauseWindow =
    game.sectorPhase === 'PRISM_INTRO' ||
    game.sectorPhase === 'BANNER' ||
    game.sectorPhase === 'CHALLENGE_BANNER' ||
    game.sectorPhase === 'CHALLENGE_REWARD' ||
    game.sectorPhase === 'CLEARED' ||
    game.sectorPhase === 'WAVE_GAP';
  if (beaconCurrentlyPlaced) {
    if ((p.beaconShieldTimer || 0) > 0) {
      p.beaconShieldTimer = 0;
      if (game.updateHUD) game.updateHUD();
    }
  } else if ((p.beaconShield || 0) > 0 && (p.beaconShieldTimer || 0) > 0 && !inBeaconPauseWindow) {
    const prevSec = Math.ceil(p.beaconShieldTimer);
    p.beaconShieldTimer = Math.max(0, p.beaconShieldTimer - dt);
    if (p.beaconShieldTimer <= 0.001) {
      p.beaconShieldTimer = 0;
      p.beaconShield = 0;
      p.beaconShieldIframes = 0;
      p.beaconShieldFlash = 0;
      if (p.alive) {
        game.spawnDeleteBurst(p.x, p.y, COLORS.beaconEmerald, 10, 120, 'PLAYER');
        game.spawnPopup(p.x, p.y - 28, 'BEACON SHIELD EXPIRED', COLORS.beaconEmerald, 1.1);
      }
      if (game.updateHUD) game.updateHUD();
      if (game.sandboxMode && game.syncSandboxUI) game.syncSandboxUI();
    } else if (Math.ceil(p.beaconShieldTimer) !== prevSec) {
      if (game.updateHUD) game.updateHUD();
    }
  }
  if (game.forcefieldState) {
    if (game.forcefieldState.iframes > 0) game.forcefieldState.iframes = Math.max(0, game.forcefieldState.iframes - dt);
    if (game.forcefieldState.flashTimer > 0) game.forcefieldState.flashTimer = Math.max(0, game.forcefieldState.flashTimer - dt);
  }
  if (game.pulseBeaconState && game.pulseBeaconState.tapGrace > 0) {
    game.pulseBeaconState.tapGrace = Math.max(0, game.pulseBeaconState.tapGrace - dt);
  }
  if (p.slowTimer > 0) p.slowTimer = Math.max(0, p.slowTimer - dt);
  if (p.dmgDebuffTimer > 0) p.dmgDebuffTimer = Math.max(0, p.dmgDebuffTimer - dt);
  if (p.pwrDmgDebuffTimer > 0) p.pwrDmgDebuffTimer = Math.max(0, p.pwrDmgDebuffTimer - dt);
  const wasGaugeBurn = (p.gaugeBurnTimer || 0) > 0;
  if (wasGaugeBurn) {
    p.gaugeBurnTimer = Math.max(0, p.gaugeBurnTimer - dt);
    if (p.gaugeBurnTimer <= 0 && game.sandboxMode && game.syncSandboxUI) {
      game.syncSandboxUI();
    }
  }
  if ((p.ghostFireAuraTimer || 0) > 0) {
    p.ghostFireAuraTimer = Math.max(0, p.ghostFireAuraTimer - dt);
  }
  if (p.fireJamTimer > 0) p.fireJamTimer = Math.max(0, p.fireJamTimer - dt);
  if (p.sparkSlowTimer > 0) p.sparkSlowTimer = Math.max(0, p.sparkSlowTimer - dt);
  if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
  if (p.bitRenderCooldown > 0 && (p.gaugeBurnTimer || 0) <= 0) {
    p.bitRenderCooldown = Math.max(0, p.bitRenderCooldown - dt);
  }
  if (p.zeroDayBulletCooldown > 0) p.zeroDayBulletCooldown = Math.max(0, p.zeroDayBulletCooldown - dt);
  if (p.laserFxCooldown > 0) p.laserFxCooldown = Math.max(0, p.laserFxCooldown - dt);
  if (p.arcWaveCooldown > 0) p.arcWaveCooldown = Math.max(0, p.arcWaveCooldown - dt);
  if (p.lightningCooldown > 0) p.lightningCooldown = Math.max(0, p.lightningCooldown - dt);
  if (p.lightningActiveTimer > 0) p.lightningActiveTimer = Math.max(0, p.lightningActiveTimer - dt);
  if (p.lightningShieldTimer > 0) p.lightningShieldTimer = Math.max(0, p.lightningShieldTimer - dt);
  if (p.missileVibTimer > 0) p.missileVibTimer = Math.max(0, p.missileVibTimer - dt);
  if (aw.cannonTapGrace > 0) aw.cannonTapGrace = Math.max(0, aw.cannonTapGrace - dt);
  if (game.zeroDayState && game.zeroDayState.tapGrace > 0) {
    game.zeroDayState.tapGrace = Math.max(0, game.zeroDayState.tapGrace - dt);
  }
  if (game.tapFireBuffer > 0) game.tapFireBuffer = Math.max(0, game.tapFireBuffer - dt);

  if (!p.alive || p.capturedById) {
    p.vibrateAmp = 0;
    p.lightningBurstLeft = 0;
    p.lightningBurstTimer = 0;
    p.lightningBurstExclude = null;
    if (game.forcefieldState && hasPowerup(game, 'FORCEFIELD')) {
      game.forcefieldState.prog = 0;
      game.forcefieldState.phase = 'DOWN';
      game.forcefieldState.fireHoldGrace = 0;
      game.forcefieldState.pendingTapFire = false;
      game.forcefieldState.pendingFreshPress = false;
    }
    game.redLaserActive = false;
    game.activeLaserBeams = [];
    game.freshFirePress = false;
    return;
  }

  // Plasma Rings Aim & Rapid 3-Ring Burst Stasis (ship stops until all 3 Plasma Rings are fired!)
  const ps = game.plasmaRingState;
  if (ps && (ps.phase === 'AIMING' || ps.phase === 'FIRING')) {
    p.vx = 0;
    p.vy = 0;
    p.bankAxis = 0;
    p.thrustAxis = 0;
    p.vibrateAmp = ps.phase === 'FIRING' ? 1.6 : 0;
    game.redLaserActive = false;
    game.activeLaserBeams = [];
    if (ps.aimGrace > 0) ps.aimGrace = Math.max(0, ps.aimGrace - dt);

    // Keyboard 360-degree guided-line rotation (A/Left CCW, D/Right CW, W/Up & S/Down nudge toward vertical)
    if (!ps.randomAutoFire) {
      const rotLeft = game.keys.has('ArrowLeft') || game.keys.has('KeyA');
      const rotRight = game.keys.has('ArrowRight') || game.keys.has('KeyD');
      const rotUp = game.keys.has('ArrowUp') || game.keys.has('KeyW');
      const rotDown = game.keys.has('ArrowDown') || game.keys.has('KeyS');
      const turnSpeed = 2.75;
      if (rotLeft) ps.aimAngle -= turnSpeed * dt;
      if (rotRight) ps.aimAngle += turnSpeed * dt;
      if (!rotLeft && !rotRight && (rotUp || rotDown)) {
        const targetAng = rotUp ? -Math.PI * 0.5 : Math.PI * 0.5;
        let diff = Math.atan2(Math.sin(targetAng - ps.aimAngle), Math.cos(targetAng - ps.aimAngle));
        const maxStep = turnSpeed * dt;
        if (Math.abs(diff) <= maxStep) ps.aimAngle = targetAng;
        else ps.aimAngle += Math.sign(diff) * maxStep;
      }
    }

    if (ps.phase === 'AIMING') {
      ps.aimTimer = Math.max(0, (ps.aimTimer !== undefined ? ps.aimTimer : PLASMA_AIM_TIMEOUT) - dt);
      const fireTrigger = ps.aimGrace <= 0 && (game.freshFirePress || game.tapFireBuffer > 0);
      if (fireTrigger) {
        ps.phase = 'FIRING';
        ps.randomAutoFire = false;
        ps.shotTimer = 0;
        game.tapFireBuffer = 0;
        game.freshFirePress = false;
      } else if (ps.aimTimer <= 0) {
        // 4s aim timeout: auto-fire 3 Plasma Rings in 3 random directions!
        ps.phase = 'FIRING';
        ps.randomAutoFire = true;
        ps.shotTimer = 0;
        game.tapFireBuffer = 0;
        game.freshFirePress = false;
        game.spawnPopup(p.x, p.y - 34, 'AUTO-FIRE! RANDOM 3x', COLORS.yellow, 1.15);
      }
    }

    if (ps.phase === 'FIRING') {
      ps.shotTimer -= dt;
      if (ps.shotTimer <= 0 && ps.shotsLeft > 0) {
        const fireAng = ps.randomAutoFire ? (Math.random() * Math.PI * 2) : ps.aimAngle;
        ps.aimAngle = fireAng;
        fireSinglePlasmaRing(game, fireAng);
        ps.shotsLeft--;
        ps.shotTimer = PLASMA_RING_SHOT_INTERVAL;
        if (ps.shotsLeft <= 0) {
          // Ship unlocks with 0.5s non-blinking invincibility shield right after firing all 3 Plasma Rings!
          // Re-anchor any active drag pointer so ship NEVER teleports to where the user aimed!
          ps.phase = 'ACTIVE_BORDER';
          ps.randomAutoFire = false;
          p.plasmaShieldTimer = 0.5;
          p.vibrateAmp = 0;
          game._resetDragAnchor = true;
          game.plasmaAimPointerId = null;
          game.spawnPopup(p.x, p.y - 30, 'RINGS AWAY!', COLORS.centophageAcid, 0.9);
        }
      }
    }

    game.freshFirePress = false;
    return;
  }

  // Free 2D Touhou-style movement in the bottom 2/5ths of the arena (WASD / Arrow Keys)
  let moveX = 0;
  let moveY = 0;
  if (game.keys.has('ArrowLeft') || game.keys.has('KeyA')) moveX -= 1;
  if (game.keys.has('ArrowRight') || game.keys.has('KeyD')) moveX += 1;
  if (game.keys.has('ArrowUp') || game.keys.has('KeyW')) moveY -= 1;
  if (game.keys.has('ArrowDown') || game.keys.has('KeyS')) moveY += 1;

  if (moveX !== 0 && moveY !== 0) {
    const inv = 1 / Math.SQRT2;
    moveX *= inv;
    moveY *= inv;
  }

  if (moveX !== 0 || moveY !== 0) {
    const slowMult = getPlayerMoveSpeedMult(game);
    p.x += moveX * PLAYER_SPEED * slowMult * dt;
    p.y += moveY * PLAYER_SPEED * slowMult * dt;
    clampPlayerPosition(game);
  }

  // Firing check (Manual Hold / Tap Buffer / Explicit Auto-Fire — never drains while idle!)
  const manualHold =
    game.keys.has('Space') ||
    game.keys.has('KeyZ') ||
    game.keys.has('KeyJ') ||
    game.firePointerIds.size > 0;
  const inBannerOrCleared =
    game.sectorPhase === 'BANNER' ||
    game.sectorPhase === 'CHALLENGE_BANNER' ||
    game.sectorPhase === 'CLEARED' ||
    (game.sectorPhase === 'WAVE_GAP' && game.capsules.length === 0);
  const autoActive = game.autoFire && !inBannerOrCleared;
  const fireJammed = p.fireJamTimer > 0;
  const gaugeBurn = isGaugeBurnActive(game);

  // Force Quit (Purge Capsule) State Machine — ALWAYS usable even while Power-Up Gauge is on fire!
  // Placement mode alternates between Enemy Zone & Player Dodge Zone with no timer; tap Fire to lock
  // and execute a 4.0s staggered purge (player CAN fire freely while purging!).
  const fq = game.forceQuitState;
  let forceQuitBlocksFire = false;
  if (fq && fq.phase === 'SELECTING' && !fireJammed) {
    if ((fq.tapGrace || 0) > 0) {
      if (game.freshFirePress || fq.tapQueued) {
        fq.tapQueued = true;
        game.freshFirePress = false;
        game.tapFireBuffer = 0;
        forceQuitBlocksFire = true;
      }
    } else if (game.freshFirePress || fq.tapQueued) {
      fq.tapQueued = false;
      beginForceQuitPurge(game);
      forceQuitBlocksFire = true;
    }
  }

  const zd = game.zeroDayState;

  // Zero-Day Payload State Machine:
  // Tap fire to start the 3.0s charge — ALL player firing is strictly blocked
  // on the start tap and for the entire 3.0s charge until the Zero-Day bolt fires!
  let startedZeroDayChargeThisFrame = false;
  let queuedZeroDayDuringGrace = false;
  if (!gaugeBurn && !forceQuitBlocksFire && zd && zd.phase === 'READY' && !fireJammed) {
    if (zd.tapGrace > 0) {
      if (game.freshFirePress || game.zeroDayTapQueued) {
        game.zeroDayTapQueued = true;
        game.tapFireBuffer = 0;
        queuedZeroDayDuringGrace = true;
      }
    } else if (game.freshFirePress || game.zeroDayTapQueued) {
      zd.phase = 'CHARGING';
      zd.chargeTimer = ZERO_DAY_CHARGE_DUR;
      zd.chargeMax = ZERO_DAY_CHARGE_DUR;
      zd.waitReleaseAfterStart = true;
      zd.chargeStartSuppressTimer = 0.14;
      startedZeroDayChargeThisFrame = true;
      game.zeroDayTapQueued = false;
      game.freshFirePress = false;
      game.tapFireBuffer = 0;
      game.synth.playZeroDayCharge();
      game.spawnPopup(p.x, p.y - 38, `ZERO-DAY CHARGING (${ZERO_DAY_CHARGE_DUR.toFixed(1)}s)!`, COLORS.payloadMagenta, 1.35);
    }
  } else if (zd && zd.phase === 'CHARGING') {
    if ((zd.chargeStartSuppressTimer || 0) > 0) {
      zd.chargeStartSuppressTimer = Math.max(0, zd.chargeStartSuppressTimer - dt);
    }
    if (zd.waitReleaseAfterStart) {
      if (!manualHold || game.freshFirePress) {
        zd.waitReleaseAfterStart = false;
      }
    }
    zd.chargeTimer = Math.max(0, zd.chargeTimer - dt);
    game.powerup.slots.PAYLOAD = clamp(
      (1 - zd.chargeTimer / Math.max(0.1, zd.chargeMax || ZERO_DAY_CHARGE_DUR)) * POWERUP_MAX_ENERGY,
      4,
      POWERUP_MAX_ENERGY
    );
    if (zd.chargeTimer <= 0.001) {
      zd.phase = 'FIRED';
      zd.chargeTimer = 0;
      zd.waitReleaseAfterStart = false;
      zd.chargeStartSuppressTimer = 0;
      fireZeroDayBolt(game);
    }
  }
  const hadZeroDayReadyTap = !!(zd && zd.phase === 'READY' && (game.freshFirePress || game.zeroDayTapQueued || queuedZeroDayDuringGrace));
  if (!queuedZeroDayDuringGrace) {
    game.zeroDayTapQueued = false;
  }

  const zeroDayCharging = !!(zd && zd.phase === 'CHARGING');
  // Strictly block ALL weapon firing during the entire Zero-Day Payload charge (and on the tap that starts charging)!
  const zeroDayBlocksFire = zeroDayCharging || startedZeroDayChargeThisFrame || hadZeroDayReadyTap;
  if (zeroDayBlocksFire) {
    game.tapFireBuffer = 0;
  }

  // Pulse Beacon Deployment State Machine (Tap 1 launches rapid vertical oscillating orb; Tap 2 places it for 12s!)
  const bs = game.pulseBeaconState;
  let beaconConsumedFire = false;
  let queuedBeaconDuringGrace = false;
  if (!gaugeBurn && !forceQuitBlocksFire && bs && bs.phase === 'READY' && !fireJammed && !zeroDayBlocksFire) {
    if (bs.tapGrace > 0) {
      if (game.freshFirePress || bs.tapQueued) {
        bs.tapQueued = true;
        queuedBeaconDuringGrace = true;
        game.freshFirePress = false;
        game.tapFireBuffer = 0;
      }
    } else if (game.freshFirePress || bs.tapQueued) {
      bs.phase = 'AIMING';
      bs.orbX = p.x;
      bs.orbY = Math.max(48, p.y - 22);
      bs.orbDir = -1;
      bs.tapGrace = 0.14;
      bs.tapQueued = false;
      bs.waitReleaseAfterPlace = false;
      bs.placeSuppressTimer = 0;
      beaconConsumedFire = true;
      game.freshFirePress = false;
      game.tapFireBuffer = 0;
      game.redLaserPulseTimer = 0;
      if (game.synth && game.synth.playBeaconDeploy) game.synth.playBeaconDeploy();
      game.spawnPopup(p.x, p.y - 36, 'BEACON SWEEP! FIRE TO PLACE', COLORS.beaconEmerald, 1.35);
    }
  } else if (bs && bs.phase === 'AIMING') {
    // Oscillate orb quickly up & down relative to user's X from top of map back down to user!
    bs.orbX = p.x;
    const minY = 30;
    const maxY = Math.max(64, p.y - 22);
    bs.orbY += bs.orbDir * BEACON_ORB_SPEED * dt;
    if (bs.orbY <= minY) {
      bs.orbY = minY;
      bs.orbDir = 1;
    } else if (bs.orbY >= maxY) {
      bs.orbY = maxY;
      bs.orbDir = -1;
    }
    if (!fireJammed && !zeroDayBlocksFire && game.freshFirePress && bs.tapGrace <= 0) {
      if (!Array.isArray(bs.beacons)) bs.beacons = [];
      if (bs.beacons.length >= BEACON_MAX_ACTIVE) {
        bs.beacons.shift();
      }
      const newBeacon = {
        id: (bs.nextBeaconId = (bs.nextBeaconId || 0) + 1),
        x: bs.orbX,
        y: bs.orbY,
        timer: BEACON_DURATION,
        maxTimer: BEACON_DURATION,
        pulseCooldown: BEACON_PULSE_INTERVAL, // Strictly emits once every 1.0s (16 pulses total over 16s)!
        pulsesEmitted: 0,
        maxPulses: Math.round(BEACON_DURATION / BEACON_PULSE_INTERVAL)
      };
      bs.beacons.push(newBeacon);
      bs.phase = 'PLACED';
      bs.x = newBeacon.x;
      bs.y = newBeacon.y;
      bs.timer = BEACON_DURATION;
      bs.maxTimer = BEACON_DURATION;
      bs.pulseCooldown = BEACON_PULSE_INTERVAL;
      bs.pulsesEmitted = 0;
      bs.maxPulses = newBeacon.maxPulses;
      bs.waitReleaseAfterPlace = true;
      bs.placeSuppressTimer = 0.22;
      if ((p.beaconShieldTimer || 0) > 0) {
        p.beaconShieldTimer = 0;
        if (game.updateHUD) game.updateHUD();
      }
      beaconConsumedFire = true;
      game.freshFirePress = false;
      game.tapFireBuffer = 0;
      game.redLaserPulseTimer = 0;
      if (game.synth && game.synth.playBeaconPlace) game.synth.playBeaconPlace();
      const placeLabel = bs.beacons.length >= 2 ? 'PULSE BEACON x2 ACTIVE!' : 'PULSE BEACON ACTIVE!';
      game.spawnPopup(newBeacon.x, Math.max(46, newBeacon.y - 26), placeLabel, COLORS.beaconEmerald, 1.35);
    }
  } else if (bs && bs.phase === 'PLACED') {
    if ((bs.placeSuppressTimer || 0) > 0) {
      bs.placeSuppressTimer = Math.max(0, bs.placeSuppressTimer - dt);
    }
    if (bs.waitReleaseAfterPlace) {
      if (!manualHold || (game.freshFirePress && (bs.placeSuppressTimer || 0) <= 0)) {
        bs.waitReleaseAfterPlace = false;
      }
    }
  }
  const beaconBlocksFire =
    beaconConsumedFire ||
    queuedBeaconDuringGrace ||
    !!(bs && (bs.phase === 'AIMING' || bs.waitReleaseAfterPlace || (bs.placeSuppressTimer || 0) > 0));
  if (beaconBlocksFire) {
    game.tapFireBuffer = 0;
    game.redLaserPulseTimer = 0;
    game.redLaserActive = false;
    game.activeLaserBeams = [];
  }

  // Forcefield Auto-Materialize / Quick Dematerialize-Before-Fire State Machine:
  // - Automatically materializes quickly when NOT shooting.
  // - When user fires, quickly dematerializes FIRST (waits for demat animation to hit 0, then allows firing!).
  const ff = game.forcefieldState;
  let forcefieldBlocksFire = false;
  if (!gaugeBurn && hasPowerup(game, 'FORCEFIELD') && ff && ff.hp > 0) {
    const playerIntentsFire =
      !fireJammed &&
      !zeroDayBlocksFire &&
      !beaconBlocksFire &&
      (
        manualHold ||
        autoActive ||
        game.tapFireBuffer > 0 ||
        game.freshFirePress ||
        ff.pendingTapFire ||
        p.lightningBurstLeft > 0 ||
        aw.phase === 'CANNON_CHARGING'
      );

    if (playerIntentsFire) {
      if ((game.freshFirePress || game.tapFireBuffer > 0) && ff.prog > 0.001) {
        ff.pendingTapFire = true;
        if (game.freshFirePress) ff.pendingFreshPress = true;
      }
      ff.fireHoldGrace = 0.14;
      if (ff.prog > 0.001) {
        if (ff.phase !== 'DEMATERIALIZING' && game.synth && game.synth.playForcefieldDemat) {
          game.synth.playForcefieldDemat();
        }
        ff.phase = 'DEMATERIALIZING';
        ff.prog = Math.max(0, ff.prog - dt / Math.max(0.05, FORCEFIELD_DEMAT_DUR));
        if (ff.prog > 0.001) {
          forcefieldBlocksFire = true;
        }
      }
      if (ff.prog <= 0.001) {
        ff.prog = 0;
        ff.phase = 'DOWN';
        forcefieldBlocksFire = false;
        if (ff.pendingTapFire) {
          game.tapFireBuffer = Math.max(game.tapFireBuffer, 0.12);
          if (ff.pendingFreshPress) game.freshFirePress = true;
          ff.pendingTapFire = false;
          ff.pendingFreshPress = false;
        }
      }
    } else {
      ff.pendingTapFire = false;
      ff.pendingFreshPress = false;
      if (ff.fireHoldGrace > 0) {
        ff.fireHoldGrace = Math.max(0, ff.fireHoldGrace - dt);
      } else {
        if (ff.prog < 1) {
          if (ff.phase !== 'MATERIALIZING' && ff.prog <= 0.05 && game.synth && game.synth.playForcefieldMat) {
            game.synth.playForcefieldMat();
          }
          ff.phase = 'MATERIALIZING';
          ff.prog = Math.min(1, ff.prog + dt / Math.max(0.05, FORCEFIELD_MAT_DUR));
        }
        if (ff.prog >= 0.999) {
          ff.prog = 1;
          ff.phase = 'ACTIVE';
        }
      }
    }
    if (forcefieldBlocksFire) {
      game.redLaserPulseTimer = 0;
      game.redLaserActive = false;
      game.activeLaserBeams = [];
    }
  } else if (ff && ff.phase !== 'OFF') {
    ff.phase = 'OFF';
    ff.prog = 0;
    ff.pendingTapFire = false;
    ff.pendingFreshPress = false;
  }

  const fireSuppressed = forceQuitBlocksFire || zeroDayBlocksFire || beaconBlocksFire || forcefieldBlocksFire;
  const wantsFire = !fireJammed && !fireSuppressed && (manualHold || autoActive || game.tapFireBuffer > 0);

  // Double-Tap / Double-Click Purple Cannon Finisher State Machine (paused while fire-jammed, gauge burning, charging Zero-Day, or aiming Beacon!)
  if (!gaugeBurn && !fireJammed && !fireSuppressed && aw.phase === 'CANNON_READY') {
    if ((game.freshFirePress || autoActive) && aw.cannonTapGrace <= 0) {
      // Tap 1: Violent vibration + bright purple overcharge + 3.0s auto-fire countdown
      aw.phase = 'CANNON_CHARGING';
      aw.cannonTimer = CANNON_AUTO_FIRE_DELAY;
      aw.cannonTapGrace = 0.16;
      game.synth.playCannonCharge();
      game.spawnPopup(p.x, p.y - 38, 'OVERCHARGE! TAP AGAIN!', COLORS.purpleBright, 1.35);
      game.freshFirePress = false;
    }
  } else if (!gaugeBurn && !fireJammed && !fireSuppressed && aw.phase === 'CANNON_CHARGING') {
    if (game.freshFirePress && aw.cannonTapGrace <= 0) {
      // Tap 2: Immediately fire AOE Cannon Shot!
      fireCannonShot(game);
      aw.auraFade = 0.55;
      removePowerupSlot(game, 'PURPLE', true);
      game.freshFirePress = false;
    }
  }

  const hasCyan = !gaugeBurn && hasPowerup(game, 'CYAN');
  const hasRed = !gaugeBurn && hasPowerup(game, 'RED');
  const hasPurple = !gaugeBurn && hasPowerup(game, 'PURPLE');
  const hasYellow = !gaugeBurn && hasPowerup(game, 'YELLOW');
  const hasPayload = !gaugeBurn && hasPowerup(game, 'PAYLOAD');
  const hasCipher = !gaugeBurn && hasPowerup(game, 'CIPHER');
  const purplePendingCannon = !gaugeBurn && (aw.phase === 'CANNON_READY' || aw.phase === 'CANNON_CHARGING');
  // Zero-Day bullets fire while PAYLOAD is live in BONUS/FIRED, and are strictly blocked while CHARGING, burning, or aiming Beacon!
  const zeroDayBulletsActive = !!(hasPayload && !fireSuppressed && zd && (zd.phase === 'BONUS' || zd.phase === 'FIRED'));
  // Bit Render (CIPHER) replaces regular white Aurex bolts while active (auto-resumes if gauge burns or ammo finishes!)
  const hasAnyWeaponPowerup = hasCyan || hasRed || hasPurple || hasYellow || hasCipher || purplePendingCannon;

  const baseDmg = getPlayerDamageMult(game);
  const weakened = baseDmg < 0.999;
  const shipOffsets = p.dual ? [-14, 14] : [0];
  let consumedTap = false;

  // 1) Red Continuous Laser layer (strictly disabled while fire-jammed, charging Zero-Day, or aiming Beacon!)
  if (hasRed && !fireJammed && !fireSuppressed) {
    if (game.tapFireBuffer > 0) {
      game.redLaserPulseTimer = Math.max(game.redLaserPulseTimer, FIRE_COOLDOWN);
      consumedTap = true;
    }
    if (manualHold || autoActive) {
      game.redLaserActive = true;
    } else if (game.redLaserPulseTimer > 0) {
      game.redLaserPulseTimer = Math.max(0, game.redLaserPulseTimer - dt);
      game.redLaserActive = game.redLaserPulseTimer > 0;
    } else {
      game.redLaserActive = false;
    }
  } else {
    game.redLaserActive = false;
    game.activeLaserBeams = [];
  }

  // 2) Cyan Homing Missiles layer (30 volleys, slight fighter vibration!)
  if (hasCyan && wantsFire && p.fireCooldown <= 0) {
    p.fireCooldown = FIRE_COOLDOWN * getPlayerFireCooldownMult(game);
    p.missileVibTimer = 0.16;
    fireHomingMissiles(game, shipOffsets, baseDmg, weakened);
    consumePowerupEnergy(game, 'CYAN', CYAN_SHOT_ENERGY_COST);
    consumedTap = true;
  }

  // 3) Purple Arc Wave layer (6 wide waves @ 0.5 dmg, stacks simultaneously!)
  if (hasPurple && wantsFire && p.arcWaveCooldown <= 0 && !purplePendingCannon) {
    if (fireSingleArcWave(game)) {
      consumedTap = true;
    }
  }

  // 4) Yellow Chain Lightning layer:
  //    - Overlay Electro Ball Cannon charge bar fills while user is NOT shooting (4.0s solo / 3.0s Dual Fighter)!
  //    - Firing when charged unleashes the Electro Ball Cannon (AOE + chains + 3.0s attack disable; Dual adds atomic 2nd AoE!).
  //    - Any Chain Lightning fire grants a 1.0s defensive electric shock invincibility + repel aura!
  if (fireJammed || fireSuppressed || !hasYellow) {
    p.lightningBurstLeft = 0;
    p.lightningBurstTimer = 0;
    p.lightningBurstExclude = null;
    if (!hasYellow) {
      p.lightningCannonCharge = 0;
      p._lightningCannonReady = false;
    }
  } else {
    const cannonChargeDur = p.dual ? CHAIN_LIGHTNING_CANNON_DUAL_CHARGE_DUR : CHAIN_LIGHTNING_CANNON_CHARGE_DUR;
    if ((p.lightningCannonCharge || 0) < cannonChargeDur) {
      p._lightningCannonReady = false;
    }
    const isActivelyShooting = wantsFire || game.redLaserActive || p.lightningBurstLeft > 0 || aw.phase === 'CANNON_CHARGING';
    if (!isActivelyShooting && !inBannerOrCleared) {
      const prevCharge = p.lightningCannonCharge || 0;
      const wasReady = !!p._lightningCannonReady;
      p.lightningCannonCharge = Math.min(cannonChargeDur, prevCharge + dt);
      if (!wasReady && p.lightningCannonCharge >= cannonChargeDur) {
        p._lightningCannonReady = true;
        game.synth.playArmorPing();
        game.spawnPopup(p.x, p.y - 34, 'ELECTRO CANNON READY!', COLORS.yellow, 1.15);
      }
    } else if (isActivelyShooting && (p.lightningCannonCharge || 0) < cannonChargeDur) {
      // Attacking before the Electro Ball charge finishes resets the charge back to 0!
      p.lightningCannonCharge = 0;
      p._lightningCannonReady = false;
    }

    if (p.lightningBurstLeft > 0) {
      p.lightningBurstTimer -= dt;
      if (p.lightningBurstTimer <= 0) {
        const boltIdx = CHAIN_LIGHTNING_BURST_COUNT - p.lightningBurstLeft;
        fireChainLightning(game, shipOffsets, baseDmg, weakened, boltIdx, p.lightningBurstExclude);
        consumePowerupEnergy(game, 'YELLOW', YELLOW_SHOT_ENERGY_COST);
        p.lightningBurstLeft--;
        const fireMult = getPlayerFireCooldownMult(game);
        if (p.lightningBurstLeft > 0 && hasPowerup(game, 'YELLOW')) {
          p.lightningBurstTimer = CHAIN_LIGHTNING_BURST_INTERVAL * fireMult;
        } else {
          p.lightningBurstLeft = 0;
          p.lightningBurstTimer = 0;
          p.lightningBurstExclude = null;
          p.lightningCooldown = CHAIN_LIGHTNING_BURST_COOLDOWN * fireMult;
        }
      }
    } else if (wantsFire && (p.lightningCannonCharge || 0) >= cannonChargeDur) {
      const fireMult = getPlayerFireCooldownMult(game);
      p.lightningCannonCharge = 0;
      p._lightningCannonReady = false;
      p.lightningShieldTimer = CHAIN_LIGHTNING_SHIELD_DUR;
      fireElectroBallCannon(game, baseDmg);
      consumePowerupEnergy(game, 'YELLOW', YELLOW_SHOT_ENERGY_COST);
      p.lightningCooldown = CHAIN_LIGHTNING_BURST_COOLDOWN * fireMult;
      consumedTap = true;
    } else if (wantsFire && p.lightningCooldown <= 0) {
      const fireMult = getPlayerFireCooldownMult(game);
      p.lightningBurstExclude = new Set();
      fireChainLightning(game, shipOffsets, baseDmg, weakened, 0, p.lightningBurstExclude);
      consumePowerupEnergy(game, 'YELLOW', YELLOW_SHOT_ENERGY_COST);
      if (hasPowerup(game, 'YELLOW')) {
        p.lightningBurstLeft = Math.max(0, CHAIN_LIGHTNING_BURST_COUNT - 1);
        p.lightningBurstTimer = CHAIN_LIGHTNING_BURST_INTERVAL * fireMult;
      } else {
        p.lightningBurstLeft = 0;
        p.lightningBurstTimer = 0;
        p.lightningBurstExclude = null;
        p.lightningCooldown = CHAIN_LIGHTNING_BURST_COOLDOWN * fireMult;
      }
      consumedTap = true;
    }
  }

  // 4b) Cipher Capsule — Bit Render layer (Solo: 1.0s cadence / 20 shots; Dual Fighter: 0.25s cadence / 26 shots, firing from both noses!)
  if (hasCipher) {
    const bitInterval = (p.dual ? BIT_RENDER_DUAL_FIRE_INTERVAL : BIT_RENDER_FIRE_INTERVAL) * getPlayerFireCooldownMult(game);
    // If the player upgrades to Dual Fighter mid-cooldown, trim leftover 1.0s cooldown immediately to 0.25s
    if (p.dual && (p.bitRenderCooldown || 0) > bitInterval) {
      p.bitRenderCooldown = bitInterval;
    }
    if (wantsFire && (p.bitRenderCooldown || 0) <= 0) {
      fireBitRenderShot(game, baseDmg);
      consumePowerupEnergy(game, 'CIPHER', BIT_RENDER_SHOT_COST);
      p.bitRenderCooldown = bitInterval;
      consumedTap = true;
    }
  }

  // 5) Zero-Day Bullets (when PAYLOAD bonus active & NOT charging) OR Standard White Pulse Cannon
  if (zeroDayBulletsActive && wantsFire) {
    if (!hasAnyWeaponPowerup && p.fireCooldown <= 0) {
      fireStandardWhiteBullets(game, shipOffsets, baseDmg, weakened, true);
      consumedTap = true;
    } else if (hasAnyWeaponPowerup && (p.zeroDayBulletCooldown || 0) <= 0) {
      fireStackedZeroDayBullets(game, shipOffsets, baseDmg, weakened);
      consumedTap = true;
    }
  } else if (!hasAnyWeaponPowerup && wantsFire && p.fireCooldown <= 0) {
    fireStandardWhiteBullets(game, shipOffsets, baseDmg, weakened, false);
    consumedTap = true;
  }

  if (consumedTap) {
    game.tapFireBuffer = 0;
  }
  game.freshFirePress = false;

  // Compute Fighter Vibration Amplitude (subtle for Laser/Missiles, mild for Electro Jam, violent for Cannon Overcharge!)
  // NOTE: Pulsar spark fire-rate slow has white shock aura with NO vibration!
  let vib = 0;
  if (game.redLaserActive) vib = Math.max(vib, 1.45);
  if (p.missileVibTimer > 0) vib = Math.max(vib, 1.35);
  if (fireJammed) vib = Math.max(vib, 1.75);
  if (zeroDayCharging && zd) {
    const zProg = 1 - clamp(zd.chargeTimer / Math.max(0.1, zd.chargeMax || ZERO_DAY_CHARGE_DUR), 0, 1);
    vib = Math.max(vib, 1.1 + zProg * 2.1);
  }
  if (aw.phase === 'CANNON_CHARGING') {
    const urgency = 1 - clamp(aw.cannonTimer / CANNON_AUTO_FIRE_DELAY, 0, 1);
    vib = Math.max(vib, 3.6 + urgency * 1.9);
  }
  p.vibrateAmp = vib;
}
