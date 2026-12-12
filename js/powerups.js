/* =========================================================================
   STACKABLE POWER-UP CAPSULES (CYAN HOMING / RED LASER / PURPLE ARC WAVE)
   Different power-ups stack simultaneously; same type refills its gauge to 100%.
   Capsules float randomly inside the mid-arena and are activated by shooting them.
   ========================================================================= */

import {
  ALPHA_CENTOID_DROP_CHANCE,
  BEACON_DURATION,
  BEACON_PULSE_INTERVAL,
  BEACON_SHIELD_POST_DUR,
  BIT_BUG_DROP_BEACON,
  BIT_BUG_DROP_CIPHER,
  BIT_RENDER_DUAL_MAX_SHOTS,
  BIT_RENDER_MAX_SHOTS,
  BIT_RENDER_SHOT_COST,
  CAPSULE_BOUNDS,
  CAPSULE_DROP_DELAY,
  CAPSULE_UNLOCK_SECTORS,
  CENTOPHAGE_DROP_CLONE,
  CENTOPHAGE_DROP_LIGHTNING,
  CENTOPHAGE_DROP_PLASMA,
  CLONE_BREAKOFF_TIME,
  CLONE_DURATION,
  CLONE_HP,
  CLONE_POWERUP_START_SECTOR,
  COLORS,
  CYAN_POWERUP_START_SECTOR,
  CYAN_POWERUP_START_WAVE,
  FORCEFIELD_MAX_HP,
  FORCE_QUIT_TOGGLE_INTERVAL,
  GHOST_DROP_PURGE,
  HARD_MODE_MAX_UNLOCK_SECTOR,
  LOGICAL_H,
  LOGICAL_W,
  MASTER_STREAK_REWARD_COUNT,
  MAX_ACTIVE_POWERUPS,
  METAMORPH_DROP_BEACON,
  METAMORPH_DROP_PAYLOAD,
  METAMORPH_DROP_PLASMA,
  METAMORPH_DROP_PURPLE,
  MIRAI_POLY_PAYLOAD_DROP,
  PLASMA_AIM_TIMEOUT,
  PLASMA_BORDER_DUR,
  PLASMA_POWERUP_START_SECTOR,
  PLASMA_RING_COUNT,
  POWERUP_MAX_ENERGY,
  PULSAR_DROP_CHANCE,
  PURPLE_POWERUP_START_SECTOR,
  RED_POWERUP_START_SECTOR,
  SENTRY_DROP_FORCEFIELD,
  SENTRY_DROP_PLASMA,
  SENTRY_DROP_PURPLE,
  SOLO_POLY_PAYLOAD_DROP,
  WING_BLADES_DUAL_USES,
  WING_BLADES_SOLO_COUNT,
  WING_BLADES_SOLO_USES_EACH,
  WRAITH_DROP_CIPHER,
  WRAITH_DROP_RAZOR,
  YELLOW_POWERUP_START_SECTOR,
  ZERO_DAY_BONUS_DUR,
  ZERO_DAY_CHARGE_DUR
} from './config.js';
import { clamp } from './utils.js';
import {
  createForceQuitState,
  isBitBugLineageAlive,
  isGaugeBurnActive,
  resetForceQuitState
} from './ghost_bitbug.js';
import {
  activateWingBlades,
  createWingBladesState,
  resetWingBladesState,
  syncWingBladesDualTransition
} from './wraith_razor.js';

export function createPowerupState() {
  return {
    slots: {
      CYAN: 0,
      RED: 0,
      PURPLE: 0,
      YELLOW: 0,
      CLONE: 0,
      PLASMA: 0,
      PAYLOAD: 0,
      BEACON: 0,
      FORCEFIELD: 0,
      CIPHER: 0,
      RAZOR: 0,
      PURGE: 0
    },
    order: [],  // Active distinct power-up types (max 6) in collection order
    paused: [], // Shifted-out standby power-ups ({ type, energy, snapshot }) waiting for a free 6th slot
    cipherMaxShots: BIT_RENDER_MAX_SHOTS,
    cipherDualBonusGranted: false
  };
}

/**
 * Tracks Solo <-> Dual Fighter transitions for Bit Render (CIPHER):
 * - When gaining Dual Fighter mid-gauge, immediately raises max ammo 20 -> 26 and grants the +6 bonus
 *   shots once for that gauge, and randomly chooses the left (-1) or right (+1) fighter to fire first.
 * - When losing a fighter, keeps any remaining shots above 20 untouched (cadence reverts to 1.0s in player.js).
 */
export function syncBitRenderDualTransition(game) {
  const p = game && game.player;
  if (!p || !game.powerup || !game.powerup.slots) return;
  const isDual = !!p.dual;
  const wasDual = !!p._wasDual;
  if (isDual === wasDual) return;
  p._wasDual = isDual;
  if (!isDual) return;

  if ((game.powerup.slots.CIPHER || 0) > 0) {
    p.bitRenderNextSide = Math.random() < 0.5 ? -1 : 1;
    if (!game.powerup.cipherDualBonusGranted) {
      const bonusShots = Math.max(0, BIT_RENDER_DUAL_MAX_SHOTS - BIT_RENDER_MAX_SHOTS);
      const capEnergy = BIT_RENDER_DUAL_MAX_SHOTS * BIT_RENDER_SHOT_COST;
      game.powerup.slots.CIPHER = Math.min(capEnergy, game.powerup.slots.CIPHER + bonusShots * BIT_RENDER_SHOT_COST);
      game.powerup.cipherMaxShots = BIT_RENDER_DUAL_MAX_SHOTS;
      game.powerup.cipherDualBonusGranted = true;
      if (bonusShots > 0 && game.spawnPopup) {
        game.spawnPopup(p.x, Math.max(48, p.y - 48), `BIT RENDER +${bonusShots} AMMO!`, COLORS.cipherBrightRed, 1.25);
      }
      if (game.updateStatusPills) game.updateStatusPills();
    }
  }
}

export function createForcefieldState() {
  return {
    hp: 0,
    maxHp: FORCEFIELD_MAX_HP,
    phase: 'OFF', // OFF | MATERIALIZING | ACTIVE | DEMATERIALIZING | DOWN
    prog: 0,
    iframes: 0,
    flashTimer: 0,
    fireHoldGrace: 0,
    pendingTapFire: false,
    pendingFreshPress: false
  };
}

export function resetForcefieldState(game) {
  if (!game.forcefieldState) {
    game.forcefieldState = createForcefieldState();
    return;
  }
  const ff = game.forcefieldState;
  ff.hp = 0;
  ff.maxHp = FORCEFIELD_MAX_HP;
  ff.phase = 'OFF';
  ff.prog = 0;
  ff.iframes = 0;
  ff.flashTimer = 0;
  ff.fireHoldGrace = 0;
  ff.pendingTapFire = false;
  ff.pendingFreshPress = false;
}

export function createPulseBeaconState() {
  return {
    phase: 'IDLE', // IDLE | READY | AIMING | PLACED
    x: LOGICAL_W * 0.5,
    y: LOGICAL_H * 0.5,
    orbX: LOGICAL_W * 0.5,
    orbY: LOGICAL_H - 80,
    orbDir: -1,
    tapGrace: 0,
    tapQueued: false,
    waitReleaseAfterPlace: false,
    placeSuppressTimer: 0,
    timer: 0,
    maxTimer: BEACON_DURATION,
    pulseCooldown: BEACON_PULSE_INTERVAL,
    pulsesEmitted: 0,
    maxPulses: Math.round(BEACON_DURATION / BEACON_PULSE_INTERVAL),
    nextBeaconId: 1,
    beacons: [],
    pulses: []
  };
}

export function resetPulseBeaconState(game) {
  if (!game.pulseBeaconState) {
    game.pulseBeaconState = createPulseBeaconState();
    return;
  }
  const bs = game.pulseBeaconState;
  bs.phase = 'IDLE';
  bs.x = LOGICAL_W * 0.5;
  bs.y = LOGICAL_H * 0.5;
  bs.orbX = LOGICAL_W * 0.5;
  bs.orbY = LOGICAL_H - 80;
  bs.orbDir = -1;
  bs.tapGrace = 0;
  bs.tapQueued = false;
  bs.waitReleaseAfterPlace = false;
  bs.placeSuppressTimer = 0;
  bs.timer = 0;
  bs.maxTimer = BEACON_DURATION;
  bs.pulseCooldown = BEACON_PULSE_INTERVAL;
  bs.pulsesEmitted = 0;
  bs.maxPulses = Math.round(BEACON_DURATION / BEACON_PULSE_INTERVAL);
  bs.beacons = [];
  bs.pulses = [];
}

export function createZeroDayState() {
  return {
    phase: 'IDLE', // IDLE | READY | CHARGING | FIRED | BONUS
    chargeTimer: 0,
    chargeMax: ZERO_DAY_CHARGE_DUR,
    bonusTimer: 0,
    bonusMax: ZERO_DAY_BONUS_DUR,
    tapGrace: 0,
    waitReleaseAfterStart: false,
    chargeStartSuppressTimer: 0
  };
}

export function resetZeroDayState(game) {
  if (!game.zeroDayState) {
    game.zeroDayState = createZeroDayState();
    return;
  }
  const zd = game.zeroDayState;
  zd.phase = 'IDLE';
  zd.chargeTimer = 0;
  zd.chargeMax = ZERO_DAY_CHARGE_DUR;
  zd.bonusTimer = 0;
  zd.bonusMax = ZERO_DAY_BONUS_DUR;
  zd.tapGrace = 0;
  zd.waitReleaseAfterStart = false;
  zd.chargeStartSuppressTimer = 0;
}

export function createPlasmaRingState() {
  return {
    phase: 'IDLE', // IDLE | AIMING | FIRING | ACTIVE_BORDER
    aimAngle: -Math.PI / 2,
    aimGrace: 0,
    aimTimer: PLASMA_AIM_TIMEOUT,
    aimMax: PLASMA_AIM_TIMEOUT,
    randomAutoFire: false,
    shotsLeft: 0,
    shotTimer: 0,
    borderActive: false,
    borderTimer: PLASMA_BORDER_DUR,
    borderMax: PLASMA_BORDER_DUR,
    borderTimerStarted: false
  };
}

export function resetPlasmaRingState(game) {
  if (!game.plasmaRingState) {
    game.plasmaRingState = createPlasmaRingState();
    return;
  }
  const ps = game.plasmaRingState;
  ps.phase = 'IDLE';
  ps.aimAngle = -Math.PI / 2;
  ps.aimGrace = 0;
  ps.aimTimer = PLASMA_AIM_TIMEOUT;
  ps.aimMax = PLASMA_AIM_TIMEOUT;
  ps.randomAutoFire = false;
  ps.shotsLeft = 0;
  ps.shotTimer = 0;
  ps.borderActive = false;
  ps.borderTimer = PLASMA_BORDER_DUR;
  ps.borderMax = PLASMA_BORDER_DUR;
  ps.borderTimerStarted = false;
}

export function createArcWaveState() {
  return {
    phase: 'IDLE', // IDLE | READY | ACTIVE | CANNON_READY | CANNON_CHARGING
    wavesFired: 0,
    waveTimer: 0,
    triggerGrace: 0,
    cannonTapGrace: 0,
    firedBulletDuringWaves: false,
    cannonTimer: 0,
    auraFade: 0
  };
}

export function resetArcWaveState(game) {
  const aw = game.arcWaveState;
  aw.phase = 'IDLE';
  aw.wavesFired = 0;
  aw.waveTimer = 0;
  aw.triggerGrace = 0;
  aw.cannonTapGrace = 0;
  aw.firedBulletDuringWaves = false;
  aw.cannonTimer = 0;
}

export function hasPowerup(game, type) {
  return (game.powerup.slots[type] || 0) > 0;
}

export function getActivePowerups(game) {
  const awPhase = game.arcWaveState.phase;
  const ps = game.plasmaRingState;
  const zd = game.zeroDayState;
  const bs = game.pulseBeaconState;
  const fq = game.forceQuitState;
  return game.powerup.order.filter((type) => {
    if (type === 'PURPLE' && (awPhase === 'CANNON_READY' || awPhase === 'CANNON_CHARGING')) return true;
    if (type === 'PLASMA' && ps && (ps.phase === 'AIMING' || ps.phase === 'FIRING' || ps.borderActive)) return true;
    if (type === 'PAYLOAD' && zd && (zd.phase === 'READY' || zd.phase === 'CHARGING' || zd.phase === 'FIRED' || (zd.phase === 'BONUS' && zd.bonusTimer > 0))) return true;
    if (type === 'BEACON' && bs && (bs.phase === 'READY' || bs.phase === 'AIMING' || (Array.isArray(bs.beacons) && bs.beacons.length > 0))) return true;
    if (type === 'PURGE' && fq && (fq.phase === 'SELECTING' || fq.phase === 'PURGING')) return true;
    return (game.powerup.slots[type] || 0) > 0;
  });
}

export function getPausedPowerups(game) {
  return (game && game.powerup && Array.isArray(game.powerup.paused)) ? game.powerup.paused : [];
}

function pausePowerupSlot(game, type) {
  const energy = game.powerup.slots[type] || 0;
  let snapshot = null;

  if (type === 'PURPLE' && game.arcWaveState) {
    snapshot = { ...game.arcWaveState };
    resetArcWaveState(game);
  } else if (type === 'PLASMA' && game.plasmaRingState) {
    snapshot = { ...game.plasmaRingState };
    resetPlasmaRingState(game);
  } else if (type === 'CLONE') {
    snapshot = {
      cloneTimer: game.cloneTimer || 0,
      clones: (game.fighterClones || []).map(cl => ({ ...cl }))
    };
    game.fighterClones = [];
    game.cloneTimer = 0;
  } else if (type === 'RED') {
    game.redLaserActive = false;
    game.redLaserPulseTimer = 0;
    game.activeLaserBeams = [];
  } else if (type === 'YELLOW' && game.player) {
    snapshot = { lightningCannonCharge: game.player.lightningCannonCharge || 0 };
    game.player.lightningBurstLeft = 0;
    game.player.lightningBurstTimer = 0;
    game.player.lightningBurstExclude = null;
    game.player.lightningCannonCharge = 0;
  } else if (type === 'PAYLOAD' && game.zeroDayState) {
    snapshot = { ...game.zeroDayState };
    resetZeroDayState(game);
  } else if (type === 'BEACON' && game.pulseBeaconState) {
    const hadLiveBeacon = Array.isArray(game.pulseBeaconState.beacons) && game.pulseBeaconState.beacons.length > 0;
    if (hadLiveBeacon && game.player && (game.player.beaconShield || 0) > 0) {
      game.player.beaconShieldTimer = BEACON_SHIELD_POST_DUR;
      if (game.updateHUD) game.updateHUD();
    }
    snapshot = {
      ...game.pulseBeaconState,
      beacons: (game.pulseBeaconState.beacons || []).map(b => ({ ...b })),
      pulses: []
    };
    resetPulseBeaconState(game);
  } else if (type === 'FORCEFIELD' && game.forcefieldState) {
    snapshot = { ...game.forcefieldState };
    resetForcefieldState(game);
  } else if (type === 'CIPHER' && game.player) {
    snapshot = {
      bitRenderCooldown: game.player.bitRenderCooldown || 0,
      cipherMaxShots: (game.powerup && game.powerup.cipherMaxShots) || BIT_RENDER_MAX_SHOTS,
      cipherDualBonusGranted: !!(game.powerup && game.powerup.cipherDualBonusGranted)
    };
    game.player.bitRenderCooldown = 0;
  } else if (type === 'RAZOR' && game.wingBladesState) {
    const ws = game.wingBladesState;
    snapshot = {
      uses: ws.uses || 0,
      maxUses: ws.maxUses || (WING_BLADES_SOLO_COUNT * WING_BLADES_SOLO_USES_EACH),
      blades: [...(ws.blades || [0, 0, 0, 0])],
      dualBonusGranted: !!ws.dualBonusGranted,
      spinAngle: ws.spinAngle || 0,
      lastDual: !!ws.lastDual
    };
    resetWingBladesState(game);
  } else if (type === 'PURGE' && game.forceQuitState) {
    snapshot = { zone: game.forceQuitState.zone || 'ENEMY', phase: 'SELECTING' };
    resetForceQuitState(game);
  }

  game.powerup.slots[type] = 0;
  game.powerup.order = game.powerup.order.filter(t => t !== type);
  if (!Array.isArray(game.powerup.paused)) game.powerup.paused = [];
  game.powerup.paused = game.powerup.paused.filter(p => p.type !== type);
  game.powerup.paused.push({ type, energy, snapshot });

  if (game.player) {
    game.spawnPopup(
      game.player.x,
      game.player.y - 50,
      `${getPowerupDisplayName(type, true)} PAUSED`,
      COLORS.gold,
      1.15
    );
  }
}

function resumeNextPausedPowerup(game) {
  if (!game || !game.powerup || !Array.isArray(game.powerup.paused) || game.powerup.paused.length === 0) return;
  while (getActivePowerups(game).length < MAX_ACTIVE_POWERUPS && game.powerup.paused.length > 0) {
    const entry = game.powerup.paused.shift();
    if (!entry || !entry.type) continue;
    const { type, energy, snapshot } = entry;
    if (game.powerup.order.includes(type)) continue;

    game.powerup.order.push(type);
    game.powerup.slots[type] = energy;

    if (type === 'PURPLE' && snapshot && game.arcWaveState) {
      Object.assign(game.arcWaveState, snapshot);
    } else if (type === 'PLASMA' && snapshot && game.plasmaRingState) {
      Object.assign(game.plasmaRingState, snapshot);
    } else if (type === 'CLONE' && snapshot) {
      game.cloneTimer = snapshot.cloneTimer || 0;
      game.fighterClones = (snapshot.clones || []).map(cl => ({
        ...cl,
        x: clamp(cl.x, 20, LOGICAL_W - 20),
        y: clamp(cl.y, 360, LOGICAL_H - 18)
      }));
    } else if (type === 'YELLOW' && snapshot && game.player) {
      game.player.lightningCannonCharge = snapshot.lightningCannonCharge || 0;
    } else if (type === 'PAYLOAD' && snapshot && game.zeroDayState) {
      Object.assign(game.zeroDayState, snapshot);
    } else if (type === 'BEACON' && snapshot && game.pulseBeaconState) {
      Object.assign(game.pulseBeaconState, snapshot, {
        beacons: (snapshot.beacons || []).map(b => ({ ...b })),
        pulses: []
      });
      if (game.pulseBeaconState.beacons.length > 0 && game.player && (game.player.beaconShieldTimer || 0) > 0) {
        game.player.beaconShieldTimer = 0;
        if (game.updateHUD) game.updateHUD();
      }
    } else if (type === 'FORCEFIELD' && snapshot && game.forcefieldState) {
      Object.assign(game.forcefieldState, snapshot, {
        phase: 'MATERIALIZING',
        prog: Math.max(0.1, snapshot.prog || 0),
        pendingTapFire: false,
        pendingFreshPress: false
      });
    } else if (type === 'CIPHER' && snapshot && game.player) {
      game.player.bitRenderCooldown = snapshot.bitRenderCooldown || 0;
      if (game.powerup) {
        game.powerup.cipherMaxShots = snapshot.cipherMaxShots || BIT_RENDER_MAX_SHOTS;
        game.powerup.cipherDualBonusGranted = !!snapshot.cipherDualBonusGranted;
        if (game.player.dual) {
          game.player.bitRenderNextSide = Math.random() < 0.5 ? -1 : 1;
          if (!game.powerup.cipherDualBonusGranted) {
            const bonusShots = Math.max(0, BIT_RENDER_DUAL_MAX_SHOTS - BIT_RENDER_MAX_SHOTS);
            const capEnergy = BIT_RENDER_DUAL_MAX_SHOTS * BIT_RENDER_SHOT_COST;
            game.powerup.slots.CIPHER = Math.min(capEnergy, (game.powerup.slots.CIPHER || 0) + bonusShots * BIT_RENDER_SHOT_COST);
            game.powerup.cipherMaxShots = BIT_RENDER_DUAL_MAX_SHOTS;
            game.powerup.cipherDualBonusGranted = true;
          }
        }
      }
    } else if (type === 'RAZOR' && snapshot) {
    const ws = createWingBladesState();
    Object.assign(ws, snapshot, {
      blades: [...(snapshot.blades || [0, 0, 0, 0])]
    });
    game.wingBladesState = ws;
    syncWingBladesDualTransition(game);
  } else if (type === 'PURGE' && game.forceQuitState) {
      resetForceQuitState(game);
      game.forceQuitState.phase = 'SELECTING';
      game.forceQuitState.zone = (snapshot && snapshot.zone) || 'ENEMY';
      game.forceQuitState.toggleTimer = FORCE_QUIT_TOGGLE_INTERVAL;
      game.forceQuitState.tapGrace = 0.14;
    }

    if (game.player) {
      game.spawnPopup(
        game.player.x,
        game.player.y - 46,
        `${getPowerupDisplayName(type, true)} RESUMED!`,
        capsuleColorForType(type),
        1.2
      );
    }
  }
}

export function clearActivePowerup(game) {
  game.powerup.slots.CYAN = 0;
  game.powerup.slots.RED = 0;
  game.powerup.slots.PURPLE = 0;
  game.powerup.slots.YELLOW = 0;
  game.powerup.slots.CLONE = 0;
  game.powerup.slots.PLASMA = 0;
  game.powerup.slots.PAYLOAD = 0;
  game.powerup.slots.BEACON = 0;
  game.powerup.slots.FORCEFIELD = 0;
  game.powerup.slots.CIPHER = 0;
  game.powerup.slots.RAZOR = 0;
  game.powerup.slots.PURGE = 0;
  game.powerup.order = [];
  game.powerup.paused = [];
  game.powerup.cipherMaxShots = BIT_RENDER_MAX_SHOTS;
  game.powerup.cipherDualBonusGranted = false;
  game.readyPowerups = [];
  resetArcWaveState(game);
  game.arcWaveState.auraFade = 0;
  resetPlasmaRingState(game);
  resetZeroDayState(game);
  resetPulseBeaconState(game);
  resetForcefieldState(game);
  resetWingBladesState(game);
  resetForceQuitState(game);
  game.plasmaRings = [];
  game.zeroDayBolts = [];
  game.virusBullets = [];
  game.bitRenderShots = [];
  game.bitRenderSlashes = [];
  game.redLaserActive = false;
  game.redLaserPulseTimer = 0;
  game.activeLaserBeams = [];
  game.fighterClones = [];
  game.cloneTimer = 0;
  if (game.player) {
    game.player.lightningBurstLeft = 0;
    game.player.lightningBurstTimer = 0;
    game.player.lightningBurstExclude = null;
    game.player.lightningShieldTimer = 0;
    game.player.lightningCannonCharge = 0;
    game.player.beaconShieldTimer = 0;
    game.player.bitRenderCooldown = 0;
  }
}

export function removePowerupSlot(game, type, silent = false) {
  game.powerup.slots[type] = 0;
  game.powerup.order = game.powerup.order.filter(t => t !== type);
  if (Array.isArray(game.powerup.paused)) {
    game.powerup.paused = game.powerup.paused.filter(p => p.type !== type);
  }

  if (type === 'RED') {
    game.redLaserActive = false;
    game.redLaserPulseTimer = 0;
    game.activeLaserBeams = [];
  } else if (type === 'PURPLE') {
    resetArcWaveState(game);
  } else if (type === 'PLASMA') {
    resetPlasmaRingState(game);
  } else if (type === 'PAYLOAD') {
    resetZeroDayState(game);
  } else if (type === 'BEACON') {
    const hadLiveBeacon = !!(
      game.pulseBeaconState &&
      Array.isArray(game.pulseBeaconState.beacons) &&
      game.pulseBeaconState.beacons.length > 0
    );
    if (
      hadLiveBeacon &&
      game.player &&
      (game.player.beaconShield || 0) > 0
    ) {
      game.player.beaconShieldTimer = BEACON_SHIELD_POST_DUR;
      if (game.updateHUD) game.updateHUD();
    }
    resetPulseBeaconState(game);
  } else if (type === 'FORCEFIELD') {
    resetForcefieldState(game);
  } else if (type === 'RAZOR') {
    resetWingBladesState(game);
  } else if (type === 'PURGE') {
    resetForceQuitState(game);
  } else if (type === 'CIPHER' && game.player) {
    game.player.bitRenderCooldown = 0;
    if (game.powerup) {
      game.powerup.cipherMaxShots = BIT_RENDER_MAX_SHOTS;
      game.powerup.cipherDualBonusGranted = false;
    }
  } else if (type === 'YELLOW' && game.player) {
    game.player.lightningBurstLeft = 0;
    game.player.lightningBurstTimer = 0;
    game.player.lightningBurstExclude = null;
    game.player.lightningCannonCharge = 0;
  } else if (type === 'CLONE') {
    game.fighterClones = [];
    game.cloneTimer = 0;
  }

  // If the 6th slot just opened up, automatically bring back the oldest paused power-up!
  resumeNextPausedPowerup(game);

  if (!silent) {
    const remaining = getActivePowerups(game);
    if (remaining.length === 0) {
      game.spawnPopup(game.player.x, game.player.y - 28, 'STANDARD PULSE RESTORED', COLORS.white, 1.1);
    } else {
      const label = type === 'CYAN'
        ? 'HOMING EMPTY'
        : (type === 'RED'
          ? 'LASER EMPTY'
          : (type === 'YELLOW'
            ? 'LIGHTNING EMPTY'
            : (type === 'PLASMA'
              ? 'PLASMA BORDER DOWN'
              : (type === 'PAYLOAD'
                ? 'ZERO-DAY ENDED'
                : (type === 'BEACON'
                  ? 'PULSE BEACON ENDED'
                  : (type === 'FORCEFIELD'
                    ? 'FORCEFIELD DOWN'
                    : (type === 'CIPHER'
                      ? 'BIT RENDER EMPTY'
                      : (type === 'RAZOR'
                        ? 'WING BLADES ENDED'
                        : (type === 'PURGE'
                          ? 'FORCE QUIT COMPLETE'
                          : (type === 'CLONE' ? 'CLONES EXPIRED' : 'ARC WAVE EMPTY'))))))))));
      const col = type === 'CYAN'
        ? COLORS.cyan
        : (type === 'RED'
          ? COLORS.nullRed
          : (type === 'YELLOW'
            ? COLORS.yellow
            : (type === 'PLASMA'
              ? COLORS.centophageAcid
              : (type === 'PAYLOAD'
                ? COLORS.payloadMagenta
                : (type === 'BEACON'
                  ? COLORS.beaconEmerald
                  : (type === 'FORCEFIELD'
                    ? COLORS.forcefieldIce
                    : (type === 'CIPHER'
                      ? COLORS.cipherBrightRed
                      : (type === 'RAZOR'
                        ? COLORS.wraithBright
                        : (type === 'PURGE'
                          ? COLORS.ghostCyan
                          : (type === 'CLONE' ? COLORS.clonePurple : COLORS.purpleBright))))))))));
      game.spawnPopup(game.player.x, game.player.y - 28, label, col, 0.95);
    }
  }
}

export function consumePowerupEnergy(game, type, amount) {
  if (!hasPowerup(game, type)) return false;
  game.powerup.slots[type] = Math.max(0, game.powerup.slots[type] - amount);
  if (game.powerup.slots[type] <= 0.001) {
    game.powerup.slots[type] = 0;
    if (type !== 'PURPLE') {
      removePowerupSlot(game, type, false);
    }
    return true;
  }
  return false;
}

export function getUnlockedCapsuleTypes(effSec, waveNum = 1, hardMode = false, inChallenge = false) {
  const sec = hardMode ? Math.max(effSec, HARD_MODE_MAX_UNLOCK_SECTOR) : effSec;
  const unlocked = [];
  for (const [type, minSec] of Object.entries(CAPSULE_UNLOCK_SECTORS)) {
    if (type === 'CYAN') {
      if (sec >= minSec && (inChallenge || hardMode || sec > minSec || waveNum >= CYAN_POWERUP_START_WAVE)) {
        unlocked.push(type);
      }
    } else if (sec >= minSec) {
      unlocked.push(type);
    }
  }
  return unlocked;
}

export function pickRandomCapsuleType(effSec, waveNum = 4, hardMode = false, inChallenge = false, excludeTypes = null) {
  let pool = getUnlockedCapsuleTypes(effSec, waveNum, hardMode, inChallenge);
  if (Array.isArray(excludeTypes) && excludeTypes.length > 0) {
    pool = pool.filter(t => !excludeTypes.includes(t));
  }
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function rollEnemyCapsuleDrop(game, enemy, opts = null) {
  const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;

  // Hard Mode Round 1 (H01) opener ONLY: after the very first Master kill in Sector 1,
  // guarantee 1 random unlocked capsule floats in (never repeats in H02+ or later waves!)
  const isMasterEnemy = !!(
    enemy.isMaster ||
    enemy.type === 'MASTER_FLUX_ENFORCER' ||
    enemy.type === 'MASTER_NULL_ENFORCER' ||
    enemy.type === 'CENTOPHAGE' ||
    enemy.type === 'METAMORPH'
  );
  if (
    game.hardMode &&
    game.sector === 1 &&
    !game.isChallengeStage &&
    !game.hardFirstMasterBonusUsed &&
    (!game.sandboxMode || game.sandboxTrainingRound) &&
    isMasterEnemy
  ) {
    game.hardFirstMasterBonusUsed = true;
    const bonusType = pickRandomCapsuleType(effSec, game.sectorWave || 1, true, game.isChallengeStage);
    if (bonusType) {
      spawnCapsule(game, 0, 0, bonusType, 'FLOAT');
    }
  }

  // Track Master 10-kill no-death streak pity reward (works across any unlocked sector/Hard Mode!)
  if (enemy.type === 'MASTER_FLUX_ENFORCER') {
    game.masterFluxStreak = (game.masterFluxStreak || 0) + 1;
    if (game.masterFluxStreak >= MASTER_STREAK_REWARD_COUNT && !game.masterFluxRewardSpawned) {
      game.masterFluxRewardSpawned = true;
      game.pendingCapsuleDrops.push({
        x: clamp(enemy.x, 48, LOGICAL_W - 48),
        y: clamp(enemy.y, 70, LOGICAL_H - 120),
        type: 'CYAN',
        timer: 0.45,
        glowReward: 'FLUX'
      });
      game.spawnPopup(enemy.x, enemy.y - 36, '10x MASTER FLUX // GLOWING CYAN!', COLORS.cyan, 1.6);
    }
  } else if (enemy.type === 'MASTER_NULL_ENFORCER') {
    game.masterNullStreak = (game.masterNullStreak || 0) + 1;
    if (game.masterNullStreak >= MASTER_STREAK_REWARD_COUNT && !game.masterNullRewardSpawned) {
      game.masterNullRewardSpawned = true;
      game.pendingCapsuleDrops.push({
        x: clamp(enemy.x, 48, LOGICAL_W - 48),
        y: clamp(enemy.y, 70, LOGICAL_H - 120),
        type: 'RED',
        timer: 0.45,
        glowReward: 'NULL'
      });
      game.spawnPopup(enemy.x, enemy.y - 36, '10x MASTER NULL // GLOWING RED!', COLORS.nullRed, 1.6);
    }
  }

  const unlocked = getUnlockedCapsuleTypes(effSec, game.sectorWave || 1, game.hardMode, game.isChallengeStage);
  const isMiraiLegionPoly = enemy.type === 'POLYMORPH' && !!enemy.miraiLegionId;
  const isMiraiLegionBotnet = enemy.type === 'BOTNET' && !!enemy.miraiLegionId;
  // Mirai Legion Botnets never drop power-ups (Solo Botnets keep standard 0.1% Normal-tier drop!)
  if (isMiraiLegionBotnet) return;
  if (
    unlocked.length === 0 &&
    enemy.type !== 'CENTOPHAGE' &&
    enemy.type !== 'METAMORPH' &&
    enemy.type !== 'POLYMORPH' &&
    enemy.type !== 'SENTRY' &&
    enemy.type !== 'BIT_BUG' &&
    enemy.type !== 'GHOST_PROCESS' &&
    !isMiraiLegionPoly
  ) return;

  const allowCyan = unlocked.includes('CYAN');
  const allowRed = unlocked.includes('RED');
  const allowPurple = unlocked.includes('PURPLE');
  const drops = [];

  if (enemy.type === 'GHOST_PROCESS') {
    // Sector 10 Elite Ghost Process / Fatal.ERR: 10% Purge Capsule (Force Quit)
    if (Math.random() < GHOST_DROP_PURGE) drops.push('PURGE');
  } else if (enemy.type === 'BIT_BUG') {
    // Sector 04 Elite Bit Bug: Rolls once per lineage when the last bug of that lineage is defeated!
    // Independent rolls: 10% Cipher Capsule (Bit Render) & 1% Pulse Beacon (rare early drop!).
    if (!isBitBugLineageAlive(game, enemy.bitBugRootId, enemy.id)) {
      if (Math.random() < BIT_BUG_DROP_CIPHER) drops.push('CIPHER');
      if (Math.random() < BIT_BUG_DROP_BEACON) drops.push('BEACON');
    }
  } else if (enemy.type === 'METAMORPH') {
    // Sector 9 Master Metamorph: Independent rolls — 30% Pulse Beacon, 10% Zero-Day, 4% Plasma Rings, 2% Arc Wave!
    if (Math.random() < METAMORPH_DROP_BEACON) drops.push('BEACON');
    if (Math.random() < METAMORPH_DROP_PAYLOAD) drops.push('PAYLOAD');
    if (Math.random() < METAMORPH_DROP_PLASMA) drops.push('PLASMA');
    if (Math.random() < METAMORPH_DROP_PURPLE) drops.push('PURPLE');
  } else if (isMiraiLegionPoly) {
    // Mirai Legion Polymorph ONLY: drops Payload Capsule at typical Master rate (25%)!
    if (Math.random() < MIRAI_POLY_PAYLOAD_DROP) drops.push('PAYLOAD');
  } else if (enemy.type === 'WRAITH') {
    // Sector 5 Elite Wraith: Independent rolls — 10% Razor Capsule (Wing Blades), 1% Cipher Capsule (Bit Render)
    if (Math.random() < WRAITH_DROP_RAZOR) drops.push('RAZOR');
    if (Math.random() < WRAITH_DROP_CIPHER) drops.push('CIPHER');
  } else if (enemy.type === 'SENTRY') {
    // Sector 6 Elite Sentry: Independent rolls — 10% Forcefield, 1% Arc Wave, 1% Plasma Rings!
    if (Math.random() < SENTRY_DROP_FORCEFIELD) drops.push('FORCEFIELD');
    if (Math.random() < SENTRY_DROP_PURPLE) drops.push('PURPLE');
    if (Math.random() < SENTRY_DROP_PLASMA) drops.push('PLASMA');
  } else if (enemy.type === 'PULSAR') {
    // Pulsar: 10% chance to drop Chain Lightning ONLY (never drops other capsules!)
    if (Math.random() < PULSAR_DROP_CHANCE) drops.push('YELLOW');
  } else if (enemy.type === 'ALPHA_CENTOID') {
    // Super Centoid: 20% chance to drop Fighter Clones ONLY (rolled once when chain/head defeated!)
    if (Math.random() < ALPHA_CENTOID_DROP_CHANCE) drops.push('CLONE');
  } else if (enemy.type === 'CENTOPHAGE') {
    // Master Centophage: Independent rolls — 7% Fighter Clones, 7% Chain Lightning, 25% Plasma Rings!
    if (Math.random() < CENTOPHAGE_DROP_CLONE) drops.push('CLONE');
    if (Math.random() < CENTOPHAGE_DROP_LIGHTNING) drops.push('YELLOW');
    if (Math.random() < CENTOPHAGE_DROP_PLASMA) drops.push('PLASMA');
  } else if (enemy.type === 'MASTER_FLUX_ENFORCER') {
    // Master Enforcer [Flux]: Independent rolls — 25% Cyan, 5% Red, 10% Purple (Sec 04+)
    if (allowCyan && Math.random() < 0.25) drops.push('CYAN');
    if (allowRed && Math.random() < 0.05) drops.push('RED');
    if (allowPurple && Math.random() < 0.10) drops.push('PURPLE');
  } else if (enemy.type === 'MASTER_NULL_ENFORCER') {
    // Master Enforcer [Null]: Independent rolls — 25% Red, 5% Cyan, 10% Purple (Sec 04+)
    if (allowRed && Math.random() < 0.25) drops.push('RED');
    if (allowCyan && Math.random() < 0.05) drops.push('CYAN');
    if (allowPurple && Math.random() < 0.10) drops.push('PURPLE');
  } else if (enemy.type === 'FLUX_ENFORCER') {
    // Elite Enforcer [Flux]: Cyan 10%, Red 2% (Sec 03+), Purple 2% (Sec 04+)
    const r = Math.random();
    if (allowCyan && r < 0.10) drops.push('CYAN');
    else if (allowRed && r < 0.12) drops.push('RED');
    else if (allowPurple && r < 0.14) drops.push('PURPLE');
  } else if (enemy.type === 'NULL_ENFORCER') {
    // Elite Enforcer [Null]: Red 10%, Cyan 2%, Purple 2% (Sec 04+)
    const r = Math.random();
    if (allowRed && r < 0.10) drops.push('RED');
    else if (allowCyan && r < 0.12) drops.push('CYAN');
    else if (allowPurple && r < 0.14) drops.push('PURPLE');
  } else if (enemy.type === 'POLYMORPH') {
    // Solo Polymorph (Elite): 10% chance to drop Zero-Day Payload Capsule!
    if (Math.random() < SOLO_POLY_PAYLOAD_DROP) {
      drops.push('PAYLOAD');
    } else {
      const picked = pickRandomCapsuleType(effSec, game.sectorWave || 1, game.hardMode, game.isChallengeStage, ['PAYLOAD']);
      if (picked && Math.random() < 0.04) drops.push(picked);
    }
  } else if (enemy.type === 'V1_ENFORCER' || enemy.type === 'LANCER' || enemy.type === 'CENTOID') {
    // Advanced Tier (V1 Enforcer / Centoid): 1% total drop chance
    if (Math.random() < 0.01) {
      const picked = pickRandomCapsuleType(effSec, game.sectorWave || 1, game.hardMode, game.isChallengeStage, ['PAYLOAD']);
      if (picked) drops.push(picked);
    }
  } else {
    // Normal ships (Drones, Interceptors): 0.1% drop chance
    if (Math.random() < 0.001) {
      const picked = pickRandomCapsuleType(effSec, game.sectorWave || 1, game.hardMode, game.isChallengeStage, ['PAYLOAD']);
      if (picked) drops.push(picked);
    }
  }

  drops.forEach((dropType, idx) => {
    const spreadX = drops.length > 1 ? (idx - (drops.length - 1) * 0.5) * 32 : 0;
    // Materializes 1.0 second after enemy is destroyed
    game.pendingCapsuleDrops.push({
      x: clamp(enemy.x + spreadX, 42, LOGICAL_W - 42),
      y: clamp(enemy.y, 60, LOGICAL_H - 120),
      type: dropType,
      timer: CAPSULE_DROP_DELAY + idx * 0.12
    });
  });
}

function capsuleColorForType(type) {
  if (type === 'CYAN') return COLORS.cyan;
  if (type === 'PURPLE') return COLORS.purple;
  if (type === 'YELLOW') return COLORS.yellow;
  if (type === 'CLONE') return COLORS.clonePurple;
  if (type === 'PLASMA') return COLORS.centophageAcid;
  if (type === 'PAYLOAD') return COLORS.payloadMagenta;
  if (type === 'BEACON') return COLORS.beaconEmerald;
  if (type === 'FORCEFIELD') return COLORS.forcefieldIce;
  if (type === 'CIPHER') return COLORS.cipherBrightRed;
  if (type === 'RAZOR') return COLORS.wraithBright;
  if (type === 'PURGE') return COLORS.ghostIndigo;
  return COLORS.nullRed;
}

export function spawnFighterClones(game) {
  const p = game.player;
  const isDual = !!(p && p.dual);
  // Solo: 3 clones (left, right, back). Dual Fighter: 4 clones (left & back of left fighter, right & back of right fighter)!
  const slots = isDual
    ? [
        { role: 'LEFT', ox: -46, oy: 4, anchorOx: -14 },
        { role: 'BACK_LEFT', ox: -14, oy: 30, anchorOx: -14 },
        { role: 'RIGHT', ox: 46, oy: 4, anchorOx: 14 },
        { role: 'BACK_RIGHT', ox: 14, oy: 30, anchorOx: 14 }
      ]
    : [
        { role: 'LEFT', ox: -34, oy: 4, anchorOx: 0 },
        { role: 'RIGHT', ox: 34, oy: 4, anchorOx: 0 },
        { role: 'BACK', ox: 0, oy: 30, anchorOx: 0 }
      ];
  game.fighterClones = slots.map((slot, idx) => ({
    id: idx + 1,
    role: slot.role,
    ox: slot.ox,
    oy: slot.oy,
    anchorOx: slot.anchorOx,
    x: clamp(p.x + slot.ox, 20, LOGICAL_W - 20),
    y: clamp(p.y + slot.oy, 360, LOGICAL_H - 18),
    hp: CLONE_HP,
    maxHp: CLONE_HP,
    tetherTimer: CLONE_BREAKOFF_TIME,
    detached: false,
    invulnTimer: 0,
    hitFlash: 0,
    fireCooldown: 0.14 + idx * 0.08,
    patrolPhase: idx * (isDual ? 1.57 : 2.1),
    targetX: clamp(p.x + slot.ox, 32, LOGICAL_W - 32),
    targetY: clamp(p.y - 34 + idx * 18, 385, LOGICAL_H - 36)
  }));
  game.cloneTimer = CLONE_DURATION;
  game.synth.playCloneSpawn();
}

export function spawnCapsule(game, x, y, type, mode = 'DROP', glowReward = null) {
  game.synth.playCapsuleSpawn();
  const col = capsuleColorForType(type);
  const { minX, maxX, minY, maxY } = CAPSULE_BOUNDS;
  const targetX = minX + Math.random() * (maxX - minX);
  const targetY = minY + Math.random() * (maxY - minY);

  if (mode === 'FLOAT') {
    const fromLeft = Math.random() < 0.5;
    const startX = fromLeft ? -18 : LOGICAL_W + 18;
    const startY = minY + 24 + Math.random() * (maxY - minY - 48);
    const dx = targetX - startX;
    const dy = targetY - startY;
    const d = Math.max(1, Math.hypot(dx, dy));
    game.capsules.push({
      type,
      mode: 'FLOAT',
      glowReward,
      x: startX,
      y: startY,
      vx: (dx / d) * 105,
      vy: (dy / d) * 105,
      targetX,
      targetY,
      enteredArena: false,
      wanderTimer: 1.0 + Math.random() * 0.9,
      age: 0,
      driftClock: 0,
      maxLife: 16.0,
      hitRadius: 21
    });

    const driftLabel = type === 'CYAN'
      ? 'HOMING CAPSULE — SHOOT!'
      : (type === 'PURPLE'
        ? 'ARC WAVE CAPSULE — SHOOT!'
        : (type === 'YELLOW'
          ? 'LIGHTNING CAPSULE — SHOOT!'
          : (type === 'PLASMA'
            ? 'PLASMA CAPSULE — SHOOT!'
            : (type === 'PAYLOAD'
              ? 'PAYLOAD CAPSULE — SHOOT!'
              : (type === 'BEACON'
                ? 'PULSE BEACON CAPSULE — SHOOT!'
                : (type === 'FORCEFIELD'
                  ? 'FORCEFIELD CAPSULE — SHOOT!'
                  : (type === 'CIPHER'
                    ? 'CIPHER CAPSULE — SHOOT!'
                    : (type === 'PURGE'
                      ? 'PURGE CAPSULE — SHOOT!'
                      : (type === 'CLONE' ? 'CLONE CAPSULE — SHOOT!' : 'LASER CAPSULE — SHOOT!')))))))));
    game.spawnPopup(LOGICAL_W * 0.5, startY - 26, driftLabel, col, 1.35);
  } else if (mode === 'SANDBOX_PLACE') {
    const px = clamp(x, 28, LOGICAL_W - 28);
    const py = clamp(y, 58, LOGICAL_H - 96);
    game.capsules.push({
      type,
      mode: 'SANDBOX_PLACE',
      sandboxPinned: true,
      anchorX: px,
      anchorY: py,
      glowReward,
      x: px,
      y: py,
      vx: 0,
      vy: 0,
      targetX: px,
      targetY: py,
      enteredArena: true,
      wanderTimer: 99,
      age: 0,
      driftClock: 0,
      maxLife: 9999,
      hitRadius: 21
    });
    game.spawnPowerupFx(px, py, col, 'CAPSULE_SPAWN');
  } else {
    const startX = clamp(x, 66, LOGICAL_W - 66);
    const startY = clamp(y, 130, maxY);
    const alreadyInArena = startX >= minX && startX <= maxX && startY >= minY && startY <= maxY;
    const randAngle = Math.random() * Math.PI * 2;
    const driftSpd = 52 + Math.random() * 28;
    const dx = targetX - startX;
    const dy = targetY - startY;
    const d = Math.max(1, Math.hypot(dx, dy));

    game.capsules.push({
      type,
      mode: 'DROP',
      glowReward,
      x: startX,
      y: startY,
      vx: alreadyInArena ? Math.cos(randAngle) * driftSpd : (dx / d) * 105,
      vy: alreadyInArena ? Math.sin(randAngle) * driftSpd : (dy / d) * 105,
      targetX,
      targetY,
      enteredArena: alreadyInArena,
      wanderTimer: 0.9 + Math.random() * 1.1,
      age: 0,
      driftClock: 0,
      maxLife: glowReward ? 20.0 : 15.0,
      hitRadius: 21
    });
    game.spawnPowerupFx(startX, startY, col, 'CAPSULE_SPAWN');
  }
}

export function destroyAndCollectCapsule(game, capIdx) {
  const cap = game.capsules[capIdx];
  if (!cap) return;
  game.capsules.splice(capIdx, 1);
  // Restart Master 10-kill streak counter after obtaining the glowing reward capsule
  if (cap.glowReward === 'FLUX') {
    game.masterFluxStreak = 0;
    game.masterFluxRewardSpawned = false;
  } else if (cap.glowReward === 'NULL') {
    game.masterNullStreak = 0;
    game.masterNullRewardSpawned = false;
  }
  const col = capsuleColorForType(cap.type);
  const distToPlayer = game.player ? Math.hypot(cap.x - game.player.x, cap.y - game.player.y) : 0;
  game.spawnPowerupFx(cap.x, cap.y, col, 'CAPSULE_OPEN', { streamToPlayer: distToPlayer > 32 });
  collectCapsule(game, cap);
}

export function collectCapsule(game, cap) {
  // Fatal.ERR 8s burning-gauge lockout: ALL power-ups EXCEPT Purge Capsule (Force Quit) are disabled!
  // Safely bank shot capsules into Ready queue (locked until the fire clears) so no drop is wasted.
  if (cap && cap.type && cap.type !== 'PURGE' && isGaugeBurnActive(game)) {
    queueReadyPowerup(game, cap.type);
    if (game.synth && game.synth.playThreadDeflect) game.synth.playThreadDeflect();
    const px = game.player ? game.player.x : (cap.x || LOGICAL_W * 0.5);
    const py = game.player ? game.player.y : (cap.y || LOGICAL_H * 0.6);
    game.spawnPopup(px, Math.max(48, py - 34), 'GAUGE BURNING! BANKED (LOCKED)', COLORS.ghostViolet, 1.3);
    game.updateStatusPills();
    return;
  }

  if (!game.sandboxMode && cap && cap.type) {
    if (!game.powerupUsage || typeof game.powerupUsage !== 'object') {
      game.powerupUsage = {};
    }
    game.powerupUsage[cap.type] = (game.powerupUsage[cap.type] || 0) + 1;
  }
  // If this power-up was sitting in paused standby, remove the old paused entry before activating fresh!
  if (Array.isArray(game.powerup.paused)) {
    game.powerup.paused = game.powerup.paused.filter(p => p.type !== cap.type);
  }

  const activeBefore = getActivePowerups(game);
  const alreadyHasSame = activeBefore.includes(cap.type);
  const isStacking = !alreadyHasSame && activeBefore.length > 0;

  // Power-Up Max 6 Active: shift oldest active power-up into paused standby (never pause an executing Force Quit)!
  if (!alreadyHasSame && activeBefore.length >= MAX_ACTIVE_POWERUPS) {
    const oldest = activeBefore.find(t => !(t === 'PURGE' && game.forceQuitState && game.forceQuitState.phase === 'PURGING')) || activeBefore[0];
    if (oldest) {
      pausePowerupSlot(game, oldest);
    }
  }

  game.synth.playPowerupPickup(cap.type);
  const col = capsuleColorForType(cap.type);
  const px = game.player ? game.player.x : cap.x;
  const py = game.player ? game.player.y : cap.y;
  game.spawnPowerupFx(px, py, col, 'SHIP_SYNC');

  if (!game.powerup.order.includes(cap.type)) {
    game.powerup.order.push(cap.type);
  }
  const prevSlotEnergy = game.powerup.slots[cap.type] || 0;
  game.powerup.slots[cap.type] = POWERUP_MAX_ENERGY;

  if (cap.type === 'PURPLE') {
    game.arcWaveState.phase = 'READY';
    game.arcWaveState.wavesFired = 0;
    game.arcWaveState.waveTimer = 0;
    game.arcWaveState.triggerGrace = 0;
    game.arcWaveState.cannonTapGrace = 0;
    game.arcWaveState.firedBulletDuringWaves = false;
    game.arcWaveState.cannonTimer = 0;
    const label = alreadyHasSame
      ? 'ARC WAVE RECHARGED!'
      : (isStacking ? 'STACKED // ARC WAVE!' : 'ARC WAVE CHARGED!');
    game.spawnPopup(game.player.x, game.player.y - 34, label, COLORS.purpleBright, 1.4);
  } else if (cap.type === 'CYAN') {
    const label = alreadyHasSame
      ? 'HOMING RECHARGED 100%'
      : (isStacking ? 'STACKED // HOMING!' : 'HOMING MISSILES!');
    game.spawnPopup(game.player.x, game.player.y - 34, label, col, 1.35);
  } else if (cap.type === 'YELLOW') {
    const label = alreadyHasSame
      ? 'LIGHTNING RECHARGED 100%'
      : (isStacking ? 'STACKED // LIGHTNING!' : 'CHAIN LIGHTNING!');
    game.spawnPopup(game.player.x, game.player.y - 34, label, col, 1.35);
  } else if (cap.type === 'CLONE') {
    spawnFighterClones(game);
    const cloneCnt = (game.fighterClones || []).length || 3;
    const label = alreadyHasSame
      ? `CLONES x${cloneCnt} REFRESHED ${Math.round(CLONE_DURATION)}s!`
      : (isStacking ? `STACKED // CLONES x${cloneCnt}!` : `FIGHTER CLONES x${cloneCnt}!`);
    game.spawnPopup(game.player.x, game.player.y - 34, label, '#b9a6ff', 1.45);
  } else if (cap.type === 'PLASMA') {
    // Activate Plasma Rings aim-pause! Ship stops & arena border lights up green/dark-purple/yellow!
    if (!game.plasmaRingState) game.plasmaRingState = createPlasmaRingState();
    const ps = game.plasmaRingState;
    ps.phase = 'AIMING';
    ps.aimAngle = -Math.PI / 2;
    ps.aimGrace = 0.22;
    ps.aimTimer = PLASMA_AIM_TIMEOUT;
    ps.aimMax = PLASMA_AIM_TIMEOUT;
    ps.randomAutoFire = false;
    ps.shotsLeft = PLASMA_RING_COUNT;
    ps.shotTimer = 0;
    ps.borderActive = true;
    ps.borderTimer = PLASMA_BORDER_DUR;
    ps.borderMax = PLASMA_BORDER_DUR;
    ps.borderTimerStarted = false;
    if (game.player) {
      game.player.vx = 0;
      game.player.vy = 0;
      game.player.bankAxis = 0;
      game.player.thrustAxis = 0;
    }
    game.redLaserActive = false;
    game.activeLaserBeams = [];
    game.freshFirePress = false;
    game.tapFireBuffer = 0;
    game._resetDragAnchor = true;
    game.plasmaAimPointerId = null;
    game.spawnPopup(game.player.x, game.player.y - 36, 'PLASMA RINGS! AIM & FIRE (3)', COLORS.centophageAcid, 1.55);
  } else if (cap.type === 'PAYLOAD') {
    if (!game.zeroDayState) game.zeroDayState = createZeroDayState();
    const zd = game.zeroDayState;
    zd.phase = 'READY';
    zd.chargeTimer = ZERO_DAY_CHARGE_DUR;
    zd.chargeMax = ZERO_DAY_CHARGE_DUR;
    zd.bonusTimer = 0;
    zd.bonusMax = ZERO_DAY_BONUS_DUR;
    zd.tapGrace = 0.06;
    zd.waitReleaseAfterStart = false;
    zd.chargeStartSuppressTimer = 0;
    game.freshFirePress = false;
    game.tapFireBuffer = 0;
    game.zeroDayTapQueued = false;
    const label = alreadyHasSame
      ? 'ZERO-DAY REARMED! TAP FIRE!'
      : 'ZERO-DAY READY! TAP TO CHARGE';
    game.spawnPopup(game.player.x, game.player.y - 36, label, COLORS.payloadMagenta, 1.5);
  } else if (cap.type === 'BEACON') {
    if (!game.pulseBeaconState) game.pulseBeaconState = createPulseBeaconState();
    const bs = game.pulseBeaconState;
    if (!Array.isArray(bs.beacons)) bs.beacons = [];
    // Keep existing placed Beacon(s) active on the field (up to 2 concurrent Beacons!) while arming the next orb!
    const liveCount = bs.beacons.length;
    bs.phase = 'READY';
    bs.orbX = game.player ? game.player.x : LOGICAL_W * 0.5;
    bs.orbY = game.player ? Math.max(48, game.player.y - 24) : LOGICAL_H - 80;
    bs.orbDir = -1;
    bs.tapGrace = 0.08;
    bs.tapQueued = false;
    bs.waitReleaseAfterPlace = false;
    bs.placeSuppressTimer = 0;
    game.freshFirePress = false;
    game.tapFireBuffer = 0;
    const label = liveCount >= 1
      ? `BEACON ${Math.min(2, liveCount + 1)} READY! TAP FIRE!`
      : (alreadyHasSame ? 'BEACON REARMED! TAP FIRE!' : 'PULSE BEACON READY! TAP FIRE');
    game.spawnPopup(game.player.x, game.player.y - 36, label, COLORS.beaconEmerald, 1.5);
  } else if (cap.type === 'FORCEFIELD') {
    if (!game.forcefieldState) game.forcefieldState = createForcefieldState();
    const ff = game.forcefieldState;
    ff.hp = FORCEFIELD_MAX_HP;
    ff.maxHp = FORCEFIELD_MAX_HP;
    ff.iframes = 0;
    ff.flashTimer = 0.16;
    ff.fireHoldGrace = 0;
    ff.pendingTapFire = false;
    ff.pendingFreshPress = false;
    ff.phase = 'MATERIALIZING';
    ff.prog = Math.max(ff.prog || 0, 0.14);
    if (game.synth && game.synth.playForcefieldMat) game.synth.playForcefieldMat();
    const label = alreadyHasSame
      ? `FORCEFIELD RECHARGED ${FORCEFIELD_MAX_HP}/${FORCEFIELD_MAX_HP}!`
      : (isStacking ? `STACKED // FORCEFIELD (${FORCEFIELD_MAX_HP} HP)!` : `FORCEFIELD ONLINE (${FORCEFIELD_MAX_HP} HP)!`);
    game.spawnPopup(game.player.x, game.player.y - 36, label, COLORS.forcefieldIce, 1.45);
  } else if (cap.type === 'CIPHER') {
    const isDual = !!(game.player && game.player.dual);
    const targetShots = isDual ? BIT_RENDER_DUAL_MAX_SHOTS : BIT_RENDER_MAX_SHOTS;
    const targetEnergy = targetShots * BIT_RENDER_SHOT_COST;
    // Never reduce remaining ammo below what a solo fighter still carries over 20 from Dual Fighter!
    const grantedEnergy = Math.max(alreadyHasSame ? prevSlotEnergy : 0, targetEnergy);
    const grantedShots = Math.round(grantedEnergy / BIT_RENDER_SHOT_COST);
    game.powerup.slots.CIPHER = grantedEnergy;
    const hasDualCap = isDual || grantedShots > BIT_RENDER_MAX_SHOTS;
    game.powerup.cipherMaxShots = hasDualCap ? BIT_RENDER_DUAL_MAX_SHOTS : BIT_RENDER_MAX_SHOTS;
    game.powerup.cipherDualBonusGranted = hasDualCap;
    if (game.player) {
      game.player.bitRenderCooldown = 0;
      game.player._wasDual = isDual;
      if (isDual) {
        game.player.bitRenderNextSide = Math.random() < 0.5 ? -1 : 1;
      }
    }
    const label = alreadyHasSame
      ? `BIT RENDER RECHARGED (${grantedShots})!`
      : (isStacking ? `STACKED // BIT RENDER (${grantedShots})!` : `BIT RENDER! (${grantedShots}x X-SLASH)`);
    game.spawnPopup(game.player.x, game.player.y - 36, label, COLORS.cipherBrightRed, 1.45);
  } else if (cap.type === 'RAZOR') {
    activateWingBlades(game);
    const isDual = !!(game.player && game.player.dual);
    const title = isDual ? 'SPINNING SWORDS!' : 'WING BLADES!';
    const tag = isDual ? `${WING_BLADES_DUAL_USES} USES` : `${WING_BLADES_SOLO_COUNT}x${WING_BLADES_SOLO_USES_EACH} USES`;
    const label = alreadyHasSame
      ? (isDual ? `SPINNING SWORDS RECHARGED (${tag})!` : `WING BLADES RECHARGED (${tag})!`)
      : (isStacking ? `STACKED // ${title}` : `${title} (${tag})`);
    game.spawnPopup(game.player.x, game.player.y - 36, label, COLORS.wraithBright, 1.45);
  } else if (cap.type === 'PURGE') {
    if (!game.forceQuitState) game.forceQuitState = createForceQuitState();
    const fq = game.forceQuitState;
    if (fq.phase !== 'PURGING') {
      resetForceQuitState(game);
      fq.phase = 'SELECTING';
      fq.zone = 'ENEMY';
      fq.toggleTimer = FORCE_QUIT_TOGGLE_INTERVAL;
      fq.tapGrace = 0.16;
      fq.tapQueued = false;
      game.freshFirePress = false;
      game.tapFireBuffer = 0;
    }
    const label = alreadyHasSame
      ? 'FORCE QUIT REARMED! TAP FIRE!'
      : 'FORCE QUIT! TAP FIRE TO LOCK ZONE';
    game.spawnPopup(game.player.x, game.player.y - 38, label, COLORS.ghostCyan, 1.55);
  } else {
    const label = alreadyHasSame
      ? 'LASER RECHARGED 100%'
      : (isStacking ? 'STACKED // LASER!' : 'CONTINUOUS LASER!');
    game.spawnPopup(game.player.x, game.player.y - 34, label, col, 1.35);
  }

  game.updateStatusPills();
}

export function getPowerupDisplayName(type, compact = false) {
  if (type === 'CYAN') return compact ? 'HOMING' : 'HOMING MISSILES';
  if (type === 'RED') return compact ? 'LASER' : 'CONTINUOUS LASER';
  if (type === 'PURPLE') return 'ARC WAVE';
  if (type === 'YELLOW') return compact ? 'LIGHTNING' : 'CHAIN LIGHTNING';
  if (type === 'CLONE') return compact ? 'CLONES' : 'FIGHTER CLONES';
  if (type === 'PLASMA') return compact ? 'PLASMA' : 'PLASMA RINGS';
  if (type === 'PAYLOAD') return compact ? 'ZERO-DAY' : 'ZERO-DAY PAYLOAD';
  if (type === 'BEACON') return compact ? 'BEACON' : 'PULSE BEACON';
  if (type === 'FORCEFIELD') return compact ? 'FORCEFIELD' : 'FORCEFIELD';
  if (type === 'CIPHER') return compact ? 'BIT RNDR' : 'BIT RENDER';
  if (type === 'RAZOR') return compact ? 'BLADES' : 'WING BLADES';
  if (type === 'PURGE') return compact ? 'F-QUIT' : 'FORCE QUIT';
  return 'POWER-UP';
}

export function getReadyDistinctTypes(game) {
  const seen = [];
  if (!game || !Array.isArray(game.readyPowerups)) return seen;
  for (const item of game.readyPowerups) {
    const t = typeof item === 'string' ? item : (item && item.type);
    if (t && !seen.includes(t)) seen.push(t);
  }
  return seen;
}

export function queueReadyPowerup(game, type) {
  if (!game || !type) return null;
  if (!Array.isArray(game.readyPowerups)) game.readyPowerups = [];
  const id = (game.readyIdSeq = (game.readyIdSeq || 0) + 1);
  const entry = { id, type };
  game.readyPowerups.push(entry);
  return entry;
}

export function activateReadyPowerup(game, typeOrId = null) {
  if (!game || game.state !== 'PLAYING') return false;
  if (game.prismReveal && game.prismReveal.active) return false;
  if (!game.player || !game.player.alive || game.player.capturedById) return false;
  if (!Array.isArray(game.readyPowerups) || game.readyPowerups.length === 0) return false;

  let idx = 0;
  if (typeof typeOrId === 'string') {
    idx = game.readyPowerups.findIndex(r => (typeof r === 'string' ? r : (r && r.type)) === typeOrId);
  } else if (typeOrId !== null) {
    idx = game.readyPowerups.findIndex(r => r && r.id === typeOrId);
  }
  if (idx < 0) return false;

  const peek = game.readyPowerups[idx];
  const peekType = typeof peek === 'string' ? peek : peek.type;
  // Fatal.ERR burning gauge disables all power-up buttons EXCEPT Purge Capsule (Force Quit)!
  if (peekType !== 'PURGE' && isGaugeBurnActive(game)) {
    if (game.synth && game.synth.playThreadDeflect) game.synth.playThreadDeflect();
    game.spawnPopup(game.player.x, Math.max(48, game.player.y - 34), 'LOCKED! ONLY PURGE WORKS', COLORS.ghostViolet, 1.2);
    return false;
  }

  const [entry] = game.readyPowerups.splice(idx, 1);
  const type = typeof entry === 'string' ? entry : entry.type;
  collectCapsule(game, {
    type,
    x: game.player.x,
    y: game.player.y
  });
  if (game.sandboxMode && game.syncSandboxUI) {
    game.syncSandboxUI();
  }
  return true;
}

export function updatePowerupTimers(game, dt) {
  const inPauseWindow =
    isGaugeBurnActive(game) ||
    game.sectorPhase === 'PRISM_INTRO' ||
    game.sectorPhase === 'BANNER' ||
    game.sectorPhase === 'CHALLENGE_BANNER' ||
    game.sectorPhase === 'CHALLENGE_REWARD' ||
    game.sectorPhase === 'CLEARED' ||
    game.sectorPhase === 'WAVE_GAP';

  // Conserved weapons (Cyan/Red/Purple/Yellow) never passively decay;
  // Fighter Clones run a 20.0s timer that PAUSES between sectors, waves, and challenge banners!
  if (hasPowerup(game, 'CLONE')) {
    if (!game.fighterClones || game.fighterClones.length === 0) {
      removePowerupSlot(game, 'CLONE', false);
    } else if (!inPauseWindow) {
      game.cloneTimer = Math.max(0, (game.cloneTimer || 0) - dt);
      game.powerup.slots.CLONE = (game.cloneTimer / CLONE_DURATION) * POWERUP_MAX_ENERGY;
      if (game.cloneTimer <= 0.001) {
        for (const cl of game.fighterClones) {
          game.spawnPowerupFx(cl.x, cl.y, COLORS.clonePurple, 'CAPSULE_SPAWN');
        }
        removePowerupSlot(game, 'CLONE', false);
      }
    }
  }

  // Zero-Day 11.0s Damage Bonus countdown (pauses during banners/wave gaps just like Clones!)
  const zd = game.zeroDayState;
  if (zd && zd.phase === 'BONUS') {
    if (!inPauseWindow) {
      zd.bonusTimer = Math.max(0, zd.bonusTimer - dt);
      game.powerup.slots.PAYLOAD = (zd.bonusTimer / Math.max(0.1, zd.bonusMax || ZERO_DAY_BONUS_DUR)) * POWERUP_MAX_ENERGY;
      if (zd.bonusTimer <= 0.001) {
        removePowerupSlot(game, 'PAYLOAD', false);
      }
    }
  }
}

export function updatePowerupCapsules(game, dt) {
  const inTransition =
    game.sectorPhase === 'PRISM_INTRO' ||
    game.sectorPhase === 'BANNER' ||
    game.sectorPhase === 'CHALLENGE_BANNER' ||
    game.sectorPhase === 'CHALLENGE_REWARD' ||
    game.sectorPhase === 'CLEARED';

  // 1) Process 50% per-wave Floating Capsule spawn (Sec 02 W3+: Cyan; Sec 03: Cyan/Red; Sec 04+/Hard: All 3)
  if (
    game.floatingCapsulePlan &&
    !game.floatingCapsulePlan.spawned &&
    game.sectorPhase === 'COMBAT'
  ) {
    game.floatingCapsulePlan.timer -= dt;
    if (game.floatingCapsulePlan.timer <= 0) {
      game.floatingCapsulePlan.spawned = true;
      const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;
      const type = pickRandomCapsuleType(effSec, game.sectorWave || 1, game.hardMode, game.isChallengeStage);
      if (type) {
        spawnCapsule(game, 0, 0, type, 'FLOAT');
      }
    }
  }

  // 2) Process 1-second delayed drops from destroyed enemies (paused during sector banners so none are lost)
  if (!inTransition) {
    for (let i = game.pendingCapsuleDrops.length - 1; i >= 0; i--) {
      const pend = game.pendingCapsuleDrops[i];
      pend.timer -= dt;
      if (pend.timer <= 0) {
        spawnCapsule(game, pend.x, pend.y, pend.type, 'DROP', pend.glowReward || null);
        game.pendingCapsuleDrops.splice(i, 1);
      }
    }
  }

  // 3) Update active capsules floating randomly in the mid-arena (persist across sector transitions!)
  const { minX, maxX, minY, maxY } = CAPSULE_BOUNDS;

  for (let i = game.capsules.length - 1; i >= 0; i--) {
    const cap = game.capsules[i];
    cap.driftClock = (cap.driftClock || 0) + dt;
    // Pause despawn aging during CLEARED / BANNER screens so capsules never expire during sector transitions
    if (!inTransition) {
      cap.age += dt;
      if (cap.age >= cap.maxLife) {
        if (cap.glowReward === 'FLUX') {
          game.masterFluxStreak = 0;
          game.masterFluxRewardSpawned = false;
        } else if (cap.glowReward === 'NULL') {
          game.masterNullStreak = 0;
          game.masterNullRewardSpawned = false;
        }
        game.capsules.splice(i, 1);
        continue;
      }
    }

    if (cap.sandboxPinned) {
      cap.x = cap.anchorX;
      cap.y = game.sandboxPauseAnim
        ? cap.anchorY
        : cap.anchorY + Math.sin(cap.driftClock * 3.2) * 4.5;
      continue;
    }

    if (!cap.enteredArena) {
      const dx = cap.targetX - cap.x;
      const dy = cap.targetY - cap.y;
      const d = Math.hypot(dx, dy);
      if (d > 1) {
        cap.vx = (dx / d) * 105;
        cap.vy = (dy / d) * 105;
      }
      cap.x += cap.vx * dt;
      cap.y += (cap.vy + Math.sin(cap.driftClock * 3.4) * 10) * dt;

      if (cap.x >= minX && cap.x <= maxX && cap.y >= minY && cap.y <= maxY) {
        cap.enteredArena = true;
        cap.wanderTimer = 0.25;
      }
    } else {
      cap.wanderTimer -= dt;
      if (cap.wanderTimer <= 0) {
        cap.wanderTimer = 1.3 + Math.random() * 1.3;
        const tx = minX + Math.random() * (maxX - minX);
        const ty = minY + Math.random() * (maxY - minY);
        const dx = tx - cap.x;
        const dy = ty - cap.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const spd = 46 + Math.random() * 34;
        cap.vx = (dx / d) * spd;
        cap.vy = (dy / d) * spd;
      }

      cap.x += cap.vx * dt;
      cap.y += (cap.vy + Math.sin(cap.driftClock * 3.4) * 14) * dt;

      if (cap.x < minX) {
        cap.x = minX;
        cap.vx = Math.abs(cap.vx);
      } else if (cap.x > maxX) {
        cap.x = maxX;
        cap.vx = -Math.abs(cap.vx);
      }
      if (cap.y < minY) {
        cap.y = minY;
        cap.vy = Math.abs(cap.vy);
      } else if (cap.y > maxY) {
        cap.y = maxY;
        cap.vy = -Math.abs(cap.vy);
      }
    }
  }
}
