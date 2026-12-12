/* =========================================================================
   SZARKK — GHOST PROCESS (FATAL.ERR), BIT BUGS, FORCE QUIT & BIT RENDER
   Sector 04 Elite: Bit Bugs (cell division + TRON-1982 grid crawl) + Cipher
                    Capsule (Bit Render 1.5s cadence 8-dmg X-cross slash).
   Sector 10 Elite: Ghost Process / 2nd Form Fatal.ERR (Obsidian Aurora skull,
                    off-screen wrap, shield wipe / 2-life contact, glitch flame
                    debuffs) + Purge Capsule (Force Quit 1s zone-alternating
                    2.6s staggered zone wipe).
   ========================================================================= */

import {
  BIT_BUG_CLONE_HP,
  BIT_BUG_DEATH_SPLIT_CHANCE,
  BIT_BUG_DEATH_SPLIT_IFRAMES,
  BIT_BUG_DOUBLE_SPLIT_CHANCE,
  BIT_BUG_FIRST_SPLIT_MAX,
  BIT_BUG_FIRST_SPLIT_MIN,
  BIT_BUG_GRID_SPEED,
  BIT_BUG_INIT_HP,
  BIT_BUG_MAX_DIVISIONS,
  BIT_BUG_MAX_LINEAGE_ALIVE,
  BIT_BUG_SPLIT_ANIM_DUR,
  BIT_BUG_SPLIT_COUNT,
  BIT_BUG_SPLIT_MAX,
  BIT_BUG_SPLIT_MIN,
  BIT_RENDER_BASE_DIAMETER,
  BIT_RENDER_DMG,
  BIT_RENDER_LEN_MAX,
  BIT_RENDER_LEN_MIN,
  BIT_RENDER_SPEED_MULT,
  COLORS,
  FLUX_THREAD_BULLET_SLOW,
  FORCE_QUIT_DUR,
  FORCE_QUIT_TOGGLE_INTERVAL,
  getForceQuitEntityLimit,
  GHOST_BLAST_DEBUFF_DUR,
  GHOST_BLAST_RADIUS,
  GHOST_FATAL_BLAST_RADIUS,
  GHOST_FATAL_BURN_DUR,
  GHOST_FATAL_FIRST_LOCK_MAX,
  GHOST_FATAL_FIRST_LOCK_MIN,
  GHOST_FATAL_HP,
  GHOST_FATAL_LINGER_MAX,
  GHOST_FATAL_LINGER_MIN,
  GHOST_FATAL_LOCK_COOLDOWN,
  GHOST_FATAL_LOCK_DUR,
  GHOST_FATAL_LOCK_SPEED_MULT,
  GHOST_FATAL_REGEN_AMT,
  GHOST_FATAL_REGEN_DUR,
  GHOST_FATAL_REGEN_INTERVAL,
  GHOST_FATAL_RELOCK_CHANCE,
  GHOST_FIREBALL_RADIUS,
  GHOST_FIREBALL_SPEED,
  GHOST_FIRE_MAX_INTERVAL,
  GHOST_FIRE_MIN_INTERVAL,
  GHOST_MOVE_SPEED,
  GHOST_PROCESS_HP,
  GHOST_TRANSFORM_ANIM,
  GHOST_TRANSFORM_DELAY,
  GHOST_WRAP_PAUSE,
  LOGICAL_H,
  LOGICAL_W,
  PLAYER_BULLET_SPEED,
  PLAYER_MAX_Y,
  PLAYER_MIN_Y,
  POWERUP_MAX_ENERGY,
  SENTRY_SHIELD_HALF_W,
  SLOWED_BULLET_DISSOLVE_TIME
} from './config.js';
import { clamp, distToSeg, lerp } from './utils.js';

// TRON 1982 Grid Bug 8-direction snapped headings (4 cardinal + 4 isometric diagonals)
const GRID_BUG_DIRS = [
  { dx: 1, dy: 0 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: 0, dy: -1 },
  { dx: Math.SQRT1_2, dy: Math.SQRT1_2 },
  { dx: -Math.SQRT1_2, dy: Math.SQRT1_2 },
  { dx: Math.SQRT1_2, dy: -Math.SQRT1_2 },
  { dx: -Math.SQRT1_2, dy: -Math.SQRT1_2 }
];

/* =========================================================================
   1) STATE FACTORIES FOR FORCE QUIT (PURGE CAPSULE)
   ========================================================================= */
export function createForceQuitState() {
  return {
    phase: 'IDLE', // IDLE | SELECTING | PURGING
    zone: 'ENEMY', // 'ENEMY' (y < PLAYER_MIN_Y) | 'PLAYER' (y >= PLAYER_MIN_Y)
    lockedZone: 'ENEMY',
    toggleTimer: FORCE_QUIT_TOGGLE_INTERVAL,
    tapGrace: 0,
    tapQueued: false,
    timer: 0,
    maxTimer: FORCE_QUIT_DUR,
    elapsed: 0,
    sfxCooldown: 0,
    queue: [],
    queuedEnemyIds: new Set(),
    queuedWingRefs: new Set(),
    queuedThreadIds: new Set(),
    queuedBulletRefs: new Set(),
    queuedElectroRefs: new Set(),
    queuedSparkRefs: new Set(),
    queuedShieldIds: new Set(),
    immuneNotifiedIds: new Set(),
    entityLimit: 14,
    entitiesPurged: 0,
    purgedCount: 0
  };
}

export function resetForceQuitState(game) {
  if (!game.forceQuitState) {
    game.forceQuitState = createForceQuitState();
    return;
  }
  const fq = game.forceQuitState;
  fq.phase = 'IDLE';
  fq.zone = 'ENEMY';
  fq.lockedZone = 'ENEMY';
  fq.toggleTimer = FORCE_QUIT_TOGGLE_INTERVAL;
  fq.tapGrace = 0;
  fq.tapQueued = false;
  fq.timer = 0;
  fq.maxTimer = FORCE_QUIT_DUR;
  fq.elapsed = 0;
  fq.sfxCooldown = 0;
  fq.queue = [];
  fq.queuedEnemyIds = new Set();
  fq.queuedWingRefs = new Set();
  fq.queuedThreadIds = new Set();
  fq.queuedBulletRefs = new Set();
  fq.queuedElectroRefs = new Set();
  fq.queuedSparkRefs = new Set();
  fq.queuedShieldIds = new Set();
  fq.immuneNotifiedIds = new Set();
  fq.entityLimit = getForceQuitEntityLimit(game.lives);
  fq.entitiesPurged = 0;
  fq.purgedCount = 0;
}

export function isGaugeBurnActive(game) {
  return !!(game && game.player && (game.player.gaugeBurnTimer || 0) > 0);
}

export function isPowerupDmgDebuffActive(game) {
  return !!(game && game.player && (game.player.pwrDmgDebuffTimer || 0) > 0);
}

export function isPointInForceQuitZone(zone, y) {
  return zone === 'PLAYER' ? (y >= PLAYER_MIN_Y) : (y < PLAYER_MIN_Y);
}

/* =========================================================================
   2) GHOST PROCESS (1st Form: 4 HP) & FATAL.ERR (2nd Form: 24 HP)
   ========================================================================= */
export function hasActiveFatalErr(game, excludeId = null) {
  if (!game || !Array.isArray(game.enemies)) return false;
  for (const o of game.enemies) {
    if (!o || o.type !== 'GHOST_PROCESS') continue;
    if (excludeId !== null && o.id === excludeId) continue;
    if (o.ghostPhase === 2 || (o.ghostTransforming || 0) > 0) return true;
  }
  return false;
}

function pickGhostDriftAngle(e, allowExit = true) {
  if (allowExit && Math.random() < 0.42) {
    // Steer steadily off a chosen edge so Ghost Process naturally phases off-screen & wraps!
    const edges = [0, Math.PI, -Math.PI * 0.5, Math.PI * 0.42, Math.PI * 0.58];
    return edges[Math.floor(Math.random() * edges.length)] + (Math.random() - 0.5) * 0.55;
  }
  // Gentle meandering drift across the upper/mid arena
  const tx = 64 + Math.random() * (LOGICAL_W - 128);
  const ty = 78 + Math.random() * ((e.ghostPhase === 2 ? LOGICAL_H - 190 : PLAYER_MIN_Y - 120));
  return Math.atan2(ty - e.y, tx - e.x) + (Math.random() - 0.5) * 0.45;
}

function respawnGhostFromNewEdge(game, e) {
  const prevEdge = e.ghostExitEdge || '';
  const edges = ['LEFT', 'RIGHT', 'TOP', 'LOWER_LEFT', 'LOWER_RIGHT'].filter(ed => ed !== prevEdge);
  const p = game.player;
  const px = p ? p.x : LOGICAL_W * 0.5;
  const py = p ? p.y : LOGICAL_H - 64;

  let chosen = edges[Math.floor(Math.random() * edges.length)] || 'TOP';
  let sx = LOGICAL_W * 0.5;
  let sy = -22;
  let ang = Math.PI * 0.5;

  for (let attempt = 0; attempt < 8; attempt++) {
    chosen = edges[Math.floor(Math.random() * edges.length)] || 'TOP';
    if (chosen === 'LEFT') {
      sx = -22;
      sy = 68 + Math.random() * (PLAYER_MIN_Y - 40);
      ang = (Math.random() - 0.5) * 0.72;
    } else if (chosen === 'RIGHT') {
      sx = LOGICAL_W + 22;
      sy = 68 + Math.random() * (PLAYER_MIN_Y - 40);
      ang = Math.PI + (Math.random() - 0.5) * 0.72;
    } else if (chosen === 'TOP') {
      sx = 56 + Math.random() * (LOGICAL_W - 112);
      sy = -22;
      ang = Math.PI * 0.5 + (Math.random() - 0.5) * 0.85;
    } else if (chosen === 'LOWER_LEFT') {
      sx = -22;
      sy = PLAYER_MIN_Y - 24 + Math.random() * (LOGICAL_H - PLAYER_MIN_Y - 78);
      ang = -0.35 + (Math.random() - 0.5) * 0.45;
    } else {
      sx = LOGICAL_W + 22;
      sy = PLAYER_MIN_Y - 24 + Math.random() * (LOGICAL_H - PLAYER_MIN_Y - 78);
      ang = Math.PI + 0.35 + (Math.random() - 0.5) * 0.45;
    }
    if (Math.hypot(sx - px, sy - py) >= 135) break;
  }

  e.x = sx;
  e.y = sy;
  e.homeX = clamp(sx, 48, LOGICAL_W - 48);
  e.homeY = clamp(sy, 72, PLAYER_MIN_Y - 44);
  e.ghostMoveAngle = ang;
  e.ghostTurnTimer = 1.9 + Math.random() * 1.8;
  e.ghostExitEdge = chosen;
  e.ghostOffscreen = false;
  e.ghostSmokeTrail = [];

  // Subtle Obsidian Aurora glitch entry ripple right inside the border (does NOT count as re-entry!)
  const rx = clamp(sx, 10, LOGICAL_W - 10);
  const ry = clamp(sy, 14, LOGICAL_H - 14);
  game.spawnDeleteBurst(rx, ry, COLORS.ghostCyan, 7, 90);
  game.spawnDeleteBurst(rx, ry, COLORS.ghostViolet, 5, 75);
}

export function updateGhostProcess(game, e, dt, spdMult, infected) {
  if (!e || e.type !== 'GHOST_PROCESS') return;

  // Smoke glitch trail maintenance
  if (!Array.isArray(e.ghostSmokeTrail)) e.ghostSmokeTrail = [];
  if (!e.ghostOffscreen && !game.sandboxPauseAnim) {
    e.ghostSmokeTimer = (e.ghostSmokeTimer || 0) - dt;
    if (e.ghostSmokeTimer <= 0) {
      e.ghostSmokeTimer = e.ghostPhase === 2 ? 0.045 : 0.075;
      const spread = e.ghostPhase === 2 ? 15 : 10;
      e.ghostSmokeTrail.push({
        x: e.x + (Math.random() - 0.5) * spread * 2,
        y: e.y + (Math.random() - 0.5) * spread + 4,
        w: e.ghostPhase === 2 ? (4 + Math.floor(Math.random() * 8)) : (3 + Math.floor(Math.random() * 6)),
        h: e.ghostPhase === 2 ? (2 + Math.floor(Math.random() * 5)) : (2 + Math.floor(Math.random() * 3)),
        vx: (Math.random() - 0.5) * (e.ghostPhase === 2 ? 26 : 14),
        vy: -(18 + Math.random() * (e.ghostPhase === 2 ? 30 : 18)),
        life: e.ghostPhase === 2 ? 0.55 : 0.42,
        maxLife: e.ghostPhase === 2 ? 0.55 : 0.42,
        colIdx: Math.floor(Math.random() * 4)
      });
      if (e.ghostSmokeTrail.length > (e.ghostPhase === 2 ? 24 : 14)) {
        e.ghostSmokeTrail.shift();
      }
    }
  }
  for (let si = e.ghostSmokeTrail.length - 1; si >= 0; si--) {
    const sm = e.ghostSmokeTrail[si];
    sm.x += sm.vx * dt;
    sm.y += sm.vy * dt;
    sm.life -= dt;
    if (sm.life <= 0) e.ghostSmokeTrail.splice(si, 1);
  }

  // Sandbox IDLE or active Formation Designer lock: float gently in place without morphing or wandering off
  const lockToHome = !!(
    game.sandboxMode &&
    game.sandbox &&
    game.sandbox.deployMode !== 'OFF' &&
    (game.sandbox.designerActive ||
      game.sandboxPauseAnim ||
      (game.sandbox.snapStep || 0) > 0 ||
      game.sandbox.mirrorX)
  );
  if (game.sandboxIdle || lockToHome) {
    if (lockToHome) {
      e.x = e.homeX;
      e.y = e.homeY;
    } else if (!game.sandboxPauseAnim) {
      e.x = e.homeX + Math.sin(game.formationClock * 1.4 + (e.animPhase || 0)) * 10;
      e.y = e.homeY + Math.cos(game.formationClock * 2.1 + (e.animPhase || 0)) * 6;
    }
    e.angle = 0;
    return;
  }

  // Currently playing brief 0.65s morph distortion into Fatal.ERR (2nd Form)
  if ((e.ghostTransforming || 0) > 0) {
    e.ghostTransforming -= dt;
    if (Math.random() < 0.55) {
      game.spawnDeleteBurst(
        e.x + (Math.random() - 0.5) * 30,
        e.y + (Math.random() - 0.5) * 30,
        Math.random() < 0.5 ? COLORS.ghostCyan : COLORS.ghostViolet,
        2,
        110
      );
    }
    if (e.ghostTransforming <= 0) {
      e.ghostTransforming = 0;
      e.ghostPhase = 2;
      e.maxHp = GHOST_FATAL_HP;
      e.hp = GHOST_FATAL_HP;
      e.hitRadius = 30;
      e.ptsForm = 1100;
      e.ptsDive = 1600;
      e.ghostFatalAge = 0;
      e.ghostChasing = false;
      e.ghostLockState = 'INITIAL_WAIT';
      e.ghostLockTimer = GHOST_FATAL_FIRST_LOCK_MIN + Math.random() * (GHOST_FATAL_FIRST_LOCK_MAX - GHOST_FATAL_FIRST_LOCK_MIN);
      e.ghostRegenTimer = 0;
      e.ghostRegenTick = 0;
      e.ghostRegenTicksLeft = 0;
      e.ghostFireTimer = 999; // 2nd Form has NO ranged attacks!
      if (game.spawnGlitchBlast) {
        game.spawnGlitchBlast(e.x, e.y, 58, 'FORCE_QUIT');
      }
      game.spawnDeleteBurst(e.x, e.y, COLORS.ghostCyan, 20, 190);
      game.spawnDeleteBurst(e.x, e.y, COLORS.ghostViolet, 16, 175);
      game.shake = Math.max(game.shake, 0.24);
      if (game.synth && game.synth.playGhostTransform) game.synth.playGhostTransform();
      game.spawnPopup(e.x, Math.max(46, e.y - 38), `FATAL.ERR [${GHOST_FATAL_HP} HP]!`, COLORS.ghostViolet, 1.65);
    }
    e.angle = 0;
    return;
  }

  // Off-screen wrap phase wait -> re-emerge from another direction (explicitly NOT a re-entry!)
  if (e.ghostOffscreen) {
    if (e.ghostPhase === 2 && e.ghostLockState === 'COOLDOWN') {
      tickFatalErrCooldownRegen(game, e, dt, false);
      e.ghostLockTimer = Math.max(0, (e.ghostLockTimer || 0) - dt);
    }
    e.ghostWrapTimer = (e.ghostWrapTimer || 0) - dt;
    if (e.ghostWrapTimer <= 0) {
      respawnGhostFromNewEdge(game, e);
    }
    return;
  }

  const p = game.player;
  const visible = e.x >= 18 && e.x <= LOGICAL_W - 18 && e.y >= 18 && e.y <= LOGICAL_H - 18;

  // 1st Form 6-second transform check (ONLY 1 Ghost Process can transform at a time!)
  if ((e.ghostPhase || 1) === 1 && !infected) {
    e.ghostAliveTimer = (e.ghostAliveTimer || 0) + dt;
    if (e.ghostAliveTimer >= GHOST_TRANSFORM_DELAY && visible && !hasActiveFatalErr(game, e.id)) {
      e.ghostTransforming = GHOST_TRANSFORM_ANIM;
      if (game.synth && game.synth.playGhostWarn) game.synth.playGhostWarn();
      game.spawnPopup(e.x, Math.max(46, e.y - 34), 'CORRUPTING -> FATAL.ERR!', COLORS.ghostCyan, 1.25);
      return;
    }
  } else if (e.ghostPhase === 2) {
    // 2nd Form Fatal.ERR lock-on & cooldown-regen state machine:
    // - 100% initial lock-on 2–4s after turning into Fatal.ERR
    // - Lock-on lasts 16s at HALF movement speed
    // - Cooldown lasts 6s; during first 3s regenerates +0.25 HP every 0.25s (+3.0 HP max)
    // - After cooldown, retries lock-on at 50% chance (miss starts another 6s cooldown)
    e.ghostFatalAge = (e.ghostFatalAge || 0) + dt;
    if (!e.ghostLockState) {
      e.ghostLockState = 'INITIAL_WAIT';
      e.ghostLockTimer = GHOST_FATAL_FIRST_LOCK_MIN + Math.random() * (GHOST_FATAL_FIRST_LOCK_MAX - GHOST_FATAL_FIRST_LOCK_MIN);
    }
    const startLockOn = () => {
      e.ghostLockState = 'LOCKED';
      e.ghostLockTimer = GHOST_FATAL_LOCK_DUR;
      e.ghostChasing = true;
      e.ghostRegenTimer = 0;
      e.ghostRegenTicksLeft = 0;
      if (game.synth && game.synth.playGhostWarn) game.synth.playGhostWarn();
      game.spawnPopup(
        clamp(e.x, 84, LOGICAL_W - 84),
        clamp(e.y - 34, 48, LOGICAL_H - 48),
        'FATAL.ERR // LOCK-ON!',
        COLORS.ghostCyan,
        1.45
      );
    };
    const startCooldown = (announce = false) => {
      e.ghostLockState = 'COOLDOWN';
      e.ghostLockTimer = GHOST_FATAL_LOCK_COOLDOWN;
      e.ghostChasing = false;
      e.ghostRegenTimer = GHOST_FATAL_REGEN_DUR;
      e.ghostRegenTick = GHOST_FATAL_REGEN_INTERVAL;
      e.ghostRegenTicksLeft = Math.round(GHOST_FATAL_REGEN_DUR / GHOST_FATAL_REGEN_INTERVAL); // exact 12 ticks = +3.0 HP
      if (announce) {
        game.spawnPopup(
          clamp(e.x, 84, LOGICAL_W - 84),
          clamp(e.y - 34, 48, LOGICAL_H - 48),
          'FATAL.ERR // COOLDOWN',
          COLORS.ghostViolet,
          1.1
        );
      }
    };

    if (e.ghostLockState === 'INITIAL_WAIT') {
      e.ghostLockTimer = Math.max(0, (e.ghostLockTimer || 0) - dt);
      if (e.ghostLockTimer <= 0 && visible && !infected) {
        startLockOn();
      }
    } else if (e.ghostLockState === 'LOCKED') {
      e.ghostChasing = true;
      e.ghostLockTimer = (e.ghostLockTimer || 0) - dt;
      if (e.ghostLockTimer <= 0) {
        startCooldown(true);
      }
    } else if (e.ghostLockState === 'COOLDOWN') {
      e.ghostChasing = false;
      tickFatalErrCooldownRegen(game, e, dt, visible);
      e.ghostLockTimer = Math.max(0, (e.ghostLockTimer || 0) - dt);
      if (e.ghostLockTimer <= 0 && visible && !infected) {
        if (Math.random() < GHOST_FATAL_RELOCK_CHANCE) {
          startLockOn();
        } else {
          startCooldown(false);
        }
      }
    }
  }

  // Ensure roaming angle initialized
  if (!Number.isFinite(e.ghostMoveAngle)) {
    e.ghostMoveAngle = pickGhostDriftAngle(e, false);
    e.ghostTurnTimer = 1.6 + Math.random() * 1.4;
  }

  // Movement at electro-ball speed (112 px/s), halved (56 px/s) when Fatal.ERR is locked on!
  const infSlow = infected ? 0.55 : 1.0;
  const isLockedOn = !!(e.ghostPhase === 2 && e.ghostChasing && !infected);
  const spd = GHOST_MOVE_SPEED * spdMult * infSlow * (isLockedOn ? GHOST_FATAL_LOCK_SPEED_MULT : 1.0);

  if (isLockedOn && p && p.alive && !p.capturedById) {
    // Deliberate slow creepy pursuit closer to the player (half speed!)
    const desired = Math.atan2(p.y - e.y, p.x - e.x);
    let diff = desired - e.ghostMoveAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turnRate = 2.15;
    e.ghostMoveAngle += clamp(diff, -turnRate * dt, turnRate * dt);
    const sway = Math.sin((game.clock || 0) * 3.4 + (e.animPhase || 0)) * 9;
    const perpX = -Math.sin(e.ghostMoveAngle);
    const perpY = Math.cos(e.ghostMoveAngle);
    e.x += (Math.cos(e.ghostMoveAngle) * spd + perpX * sway) * dt;
    e.y += (Math.sin(e.ghostMoveAngle) * spd + perpY * sway) * dt;
  } else {
    e.ghostTurnTimer = (e.ghostTurnTimer || 0) - dt;
    if (e.ghostTurnTimer <= 0 && visible) {
      e.ghostMoveAngle = pickGhostDriftAngle(e, true);
      e.ghostTurnTimer = 2.0 + Math.random() * 1.8;
    }
    const wave = Math.sin((game.clock || 0) * 2.8 + (e.animPhase || 0)) * 22;
    const perpX = -Math.sin(e.ghostMoveAngle);
    const perpY = Math.cos(e.ghostMoveAngle);
    e.x += (Math.cos(e.ghostMoveAngle) * spd + perpX * wave) * dt;
    e.y += (Math.sin(e.ghostMoveAngle) * spd + perpY * wave) * dt;
  }
  e.angle = 0;

  // Off-screen wrap detection (never triggers during deliberate pursuit if still inside padding)
  const pad = 34;
  if (e.x < -pad || e.x > LOGICAL_W + pad || e.y < -pad || e.y > LOGICAL_H + pad) {
    if (e.x < -pad) e.ghostExitEdge = 'LEFT';
    else if (e.x > LOGICAL_W + pad) e.ghostExitEdge = 'RIGHT';
    else if (e.y < -pad) e.ghostExitEdge = 'TOP';
    else e.ghostExitEdge = e.x < LOGICAL_W * 0.5 ? 'LOWER_LEFT' : 'LOWER_RIGHT';
    e.ghostOffscreen = true;
    e.ghostWrapTimer = GHOST_WRAP_PAUSE;
    return;
  }

  // 1st Form ONLY: shoots 1 glitch fireball 3x bigger than regular enemy bullets!
  // 2nd Form (Fatal.ERR) has NO ranged attacks.
  if (
    (e.ghostPhase || 1) === 1 &&
    !infected &&
    !(e.fireDisabledTimer > 0) &&
    visible &&
    p &&
    p.alive &&
    !p.capturedById
  ) {
    e.ghostFireTimer = (e.ghostFireTimer !== undefined ? e.ghostFireTimer : (1.2 + Math.random() * 0.9)) - dt;
    if (e.ghostFireTimer <= 0) {
      e.ghostFireTimer = GHOST_FIRE_MIN_INTERVAL + Math.random() * (GHOST_FIRE_MAX_INTERVAL - GHOST_FIRE_MIN_INTERVAL);
      const ang = Math.atan2(p.y - (e.y + 12), p.x - e.x);
      game.enemyBullets.push({
        x: e.x,
        y: e.y + 12,
        vx: Math.cos(ang) * GHOST_FIREBALL_SPEED,
        vy: Math.sin(ang) * GHOST_FIREBALL_SPEED,
        color: COLORS.ghostCyan,
        ghostFireball: true,
        radius: GHOST_FIREBALL_RADIUS, // 13px (~3x regular 4.2px bullet!)
        age: 0,
        trail: []
      });
      if (game.synth && game.synth.playGhostFireball) game.synth.playGhostFireball();
      game.spawnDeleteBurst(e.x, e.y + 12, COLORS.ghostCyan, 5, 80);
    }
  }
}

function tickFatalErrCooldownRegen(game, e, dt, emitFx = true) {
  if ((e.ghostRegenTicksLeft || 0) <= 0 || (e.ghostRegenTimer || 0) <= 0 || (e.hp || 0) <= 0) {
    e.ghostRegenTimer = 0;
    return;
  }
  e.ghostRegenTimer = Math.max(0, e.ghostRegenTimer - dt);
  e.ghostRegenTick = (e.ghostRegenTick !== undefined ? e.ghostRegenTick : GHOST_FATAL_REGEN_INTERVAL) - dt;
  while (e.ghostRegenTick <= 0 && (e.ghostRegenTicksLeft || 0) > 0) {
    e.ghostRegenTick += GHOST_FATAL_REGEN_INTERVAL;
    e.ghostRegenTicksLeft--;
    if (e.hp < e.maxHp) {
      e.hp = Math.min(e.maxHp, Number((e.hp + GHOST_FATAL_REGEN_AMT).toFixed(2)));
      if (emitFx) {
        game.spawnDeleteBurst(
          e.x + (Math.random() - 0.5) * 26,
          e.y + (Math.random() - 0.5) * 18,
          COLORS.ghostCyan,
          2,
          48
        );
      }
    }
  }
  if ((e.ghostRegenTicksLeft || 0) <= 0) e.ghostRegenTimer = 0;
}

export function triggerGaugeBurn(game, opts = null) {
  const p = game && game.player;
  if (!p) return;
  const silentPopup = !!(opts && opts.silentPopup);
  p.gaugeBurnTimer = GHOST_FATAL_BURN_DUR;
  p.gaugeBurnMax = GHOST_FATAL_BURN_DUR;
  game.redLaserActive = false;
  game.redLaserPulseTimer = 0;
  game.activeLaserBeams = [];
  p.lightningBurstLeft = 0;
  p.lightningBurstTimer = 0;
  p.lightningBurstExclude = null;
  p.lightningShieldTimer = 0;
  if (game.zeroDayState && game.zeroDayState.phase === 'CHARGING') {
    game.zeroDayState.phase = 'READY';
    game.zeroDayState.chargeTimer = game.zeroDayState.chargeMax;
  }
  if (game.pulseBeaconState && game.pulseBeaconState.phase === 'AIMING') {
    game.pulseBeaconState.phase = 'READY';
  }
  if (game.forcefieldState && game.forcefieldState.hp > 0) {
    game.forcefieldState.prog = 0;
    game.forcefieldState.phase = 'DOWN';
    game.forcefieldState.pendingTapFire = false;
    game.forcefieldState.pendingFreshPress = false;
  }
  if (game.synth && game.synth.playGaugeBurn) game.synth.playGaugeBurn();
  else if (game.synth && game.synth.playDebuff) game.synth.playDebuff(true);
  game.spawnDeleteBurst(p.x, p.y, COLORS.ghostViolet, 14, 145);
  game.spawnDeleteBurst(p.x, p.y, COLORS.ghostCyan, 10, 120);
  if (!silentPopup) {
    game.spawnPopup(p.x, Math.max(48, p.y - 34), `GAUGE BURNING! PWR LOCKED ${GHOST_FATAL_BURN_DUR.toFixed(0)}s`, COLORS.ghostViolet, 1.55);
  }
  if (game.updateStatusPills) game.updateStatusPills();
  if (game.sandboxMode && game.syncSandboxUI) game.syncSandboxUI();
}

export function spawnGhostDeathFlame(game, e, opts = null) {
  if (!e || e.type !== 'GHOST_PROCESS') return;
  if (opts && opts.fromForceQuit) return; // Force Quit cleanly terminates without self-burning!
  const isFatal = e.ghostPhase === 2;
  const maxR = isFatal ? GHOST_FATAL_BLAST_RADIUS : GHOST_BLAST_RADIUS;
  const blastDur = isFatal ? 0.96 : 0.80;
  const lingerDur = isFatal
    ? (GHOST_FATAL_LINGER_MIN + Math.random() * (GHOST_FATAL_LINGER_MAX - GHOST_FATAL_LINGER_MIN))
    : 0;
  if (!Array.isArray(game.ghostFlames)) game.ghostFlames = [];
  game.ghostFlames.push({
    x: clamp(e.x, 12, LOGICAL_W - 12),
    y: clamp(e.y, 12, LOGICAL_H - 12),
    radius: 14,
    maxRadius: maxR,
    isFatal,
    age: 0,
    blastDur,
    lingerDur,
    maxLife: blastDur + lingerDur,
    animPhase: 0,
    isLingering: false,
    hitPlayer: false,
    seed: Math.floor(Math.random() * 9999)
  });
  if (game.synth && game.synth.playGhostFlame) game.synth.playGhostFlame(isFatal);
  game.shake = Math.max(game.shake, isFatal ? 0.34 : 0.22);
}

export function updateGhostFlames(game, dt, isPlasmaShieldFn, isLightningShieldFn) {
  if (!Array.isArray(game.ghostFlames) || game.ghostFlames.length === 0) return;
  const p = game.player;
  for (let i = game.ghostFlames.length - 1; i >= 0; i--) {
    const fl = game.ghostFlames[i];
    fl.age += dt;
    const blastDur = Math.max(0.01, fl.blastDur || fl.maxLife);
    const lingerDur = Math.max(0, fl.lingerDur || 0);
    const hasLinger = !!fl.isFatal && lingerDur > 0;
    const uBlast = clamp(fl.age / blastDur, 0, 1);
    const settle = hasLinger ? clamp((uBlast - 0.56) / 0.44, 0, 1) : 0;
    const lingerMix = settle * settle * (3 - 2 * settle);
    fl.animPhase = (fl.animPhase || 0) + dt * (1 - 0.56 * lingerMix);
    fl.isLingering = hasLinger && fl.age > blastDur;
    const expand = 1 - Math.pow(1 - Math.min(1, uBlast * 1.65), 3);
    fl.radius = lerp(16, fl.maxRadius, expand);
    const hazardActive = hasLinger ? (fl.age <= fl.maxLife - 0.22) : (uBlast <= 0.78);

    if (
      !fl.hitPlayer &&
      hazardActive &&
      p &&
      p.alive &&
      !p.capturedById &&
      !(isPlasmaShieldFn && isPlasmaShieldFn(game)) &&
      !(isLightningShieldFn && isLightningShieldFn(game))
    ) {
      const shipOffsets = p.dual ? [-14, 14] : [0];
      const hit = shipOffsets.some(ox => Math.hypot((p.x + ox) - fl.x, p.y - fl.y) <= fl.radius + 10);
      if (hit) {
        fl.hitPlayer = true;
        // If marked by Ghost Process Fireball's 10s burning aura, getting caught in ANY Ghost / Fatal.ERR death AoE kills the player!
        if ((p.ghostFireAuraTimer || 0) > 0 && p.invulnTimer <= 0) {
          p.ghostFireAuraTimer = 0;
          if (game.spawnGlitchBlast) {
            game.spawnGlitchBlast(p.x, p.y, 48, 'FORCE_QUIT');
          }
          game.spawnDeleteBurst(p.x, p.y, COLORS.ghostViolet, 18, 180);
          game.spawnDeleteBurst(p.x, p.y, COLORS.ghostCyan, 14, 160);
          game.spawnPopup(p.x, Math.max(48, p.y - 34), 'GHOST FIRE // DETONATED!', COLORS.ghostViolet, 1.55);
          if (game.damagePlayer) game.damagePlayer(fl.x, fl.y);
          if (game.updateStatusPills) game.updateStatusPills();
        } else if (fl.isFatal) {
          // 2nd Form Fatal.ERR flame -> sets power-up gauge on fire with glitch effect for 8.0s!
          // Disables ALL power-ups & power-up buttons EXCEPT Force Quit & Purge Capsule!
          triggerGaugeBurn(game);
        } else {
          // 1st Form Ghost Process flame -> -50% power-up damage for 8.0s!
          p.pwrDmgDebuffTimer = GHOST_BLAST_DEBUFF_DUR;
          p.pwrDmgDebuffMax = GHOST_BLAST_DEBUFF_DUR;
          game.synth.playDebuff(true);
          game.spawnDeleteBurst(p.x, p.y, COLORS.ghostCyan, 12, 130);
          game.spawnPopup(p.x, Math.max(48, p.y - 32), `PWR DMG -50% (${GHOST_BLAST_DEBUFF_DUR.toFixed(0)}s)!`, COLORS.ghostCyan, 1.4);
          if (game.updateStatusPills) game.updateStatusPills();
        }
      }
    }

    if (fl.age >= fl.maxLife) {
      game.ghostFlames.splice(i, 1);
    }
  }
}

/* =========================================================================
   3) BIT BUGS (Sector 04 Elite — 12 HP -> 2 HP Cell Division + Grid Crawl)
   ========================================================================= */
export function rollBitBugFirstSplitDelay() {
  return BIT_BUG_FIRST_SPLIT_MIN + Math.random() * (BIT_BUG_FIRST_SPLIT_MAX - BIT_BUG_FIRST_SPLIT_MIN);
}

export function rollBitBugCloneSplitDelay() {
  return BIT_BUG_SPLIT_MIN + Math.random() * (BIT_BUG_SPLIT_MAX - BIT_BUG_SPLIT_MIN);
}

export function countBitBugLineageAlive(game, rootId, excludeId = null) {
  if (!game || rootId === null || rootId === undefined) return 0;
  let count = 0;
  for (const o of game.enemies) {
    if (!o) continue;
    if (excludeId !== null && o.id === excludeId) continue;
    if (o.type === 'BIT_BUG' && o.bitBugRootId === rootId) count++;
    else if (o.corruptedFrom && o.corruptedFrom.type === 'BIT_BUG' && o.corruptedFrom.bitBugRootId === rootId) count++;
  }
  return count;
}

export function isBitBugLineageAlive(game, rootId, excludeId = null) {
  return countBitBugLineageAlive(game, rootId, excludeId) > 0;
}

function pickGridBugDirection(e, biasDown = true) {
  const candidates = [];
  for (const d of GRID_BUG_DIRS) {
    // Keep away from edges when already close
    if (e.x < 42 && d.dx < 0) continue;
    if (e.x > LOGICAL_W - 42 && d.dx > 0) continue;
    if (e.y < 64 && d.dy < 0) continue;
    if (e.y > PLAYER_MAX_Y - 24 && d.dy > 0) continue;
    // Slight preference against immediate 180 reversal unless stuck
    if (Math.abs(d.dx + (e.gridDx || 0)) < 0.01 && Math.abs(d.dy + (e.gridDy || 0)) < 0.01 && Math.random() < 0.72) continue;
    const weight = (biasDown && e.y < PLAYER_MIN_Y + 48 && d.dy > 0) ? 3 : ((d.dy === 0) ? 2 : 1);
    for (let w = 0; w < weight; w++) candidates.push(d);
  }
  const picked = candidates.length > 0
    ? candidates[Math.floor(Math.random() * candidates.length)]
    : GRID_BUG_DIRS[Math.floor(Math.random() * GRID_BUG_DIRS.length)];
  e.gridDx = picked.dx;
  e.gridDy = picked.dy;
  e.gridStepLeft = 36 + Math.floor(Math.random() * 46);
  e.angle = 0;
}

function spawnBitBugDaughters(game, parent, opts = null) {
  const fromDeath = !!(opts && opts.fromDeath);
  const nextDiv = (parent.bitBugDivCount || 0) + 1;
  const rootId = parent.bitBugRootId || (game.bitBugRootSeq = (game.bitBugRootSeq || 1) + 1);
  const px = clamp(parent.x, 38, LOGICAL_W - 38);
  const py = clamp(parent.y, 64, PLAYER_MAX_Y - 36);
  // Every division has a 50% chance to produce 2 fertile daughters instead of 1 (each with its own independent 1-6s timer!)
  const fertileSet = new Set();
  if (nextDiv < BIT_BUG_MAX_DIVISIONS) {
    const desiredFertile = Math.random() < BIT_BUG_DOUBLE_SPLIT_CHANCE ? 2 : 1;
    const targetCount = Math.min(desiredFertile, BIT_BUG_SPLIT_COUNT);
    while (fertileSet.size < targetCount) {
      fertileSet.add(Math.floor(Math.random() * BIT_BUG_SPLIT_COUNT));
    }
  }
  const baseAng = Math.PI * 0.25 + (Math.random() - 0.5) * 0.35;

  game.spawnDeleteBurst(px, py, parent.isBitBugClone ? COLORS.bitBugInvCyan : COLORS.cipherBrightRed, 10, 105);
  game.spawnDeleteBurst(px, py, COLORS.bitBugInvLime, 8, 85);
  if (game.synth && game.synth.playBitBugSplit) game.synth.playBitBugSplit();

  for (let k = 0; k < BIT_BUG_SPLIT_COUNT; k++) {
    const a = baseAng + (k / BIT_BUG_SPLIT_COUNT) * Math.PI * 2;
    const spread = 24;
    const tx = clamp(px + Math.cos(a) * spread, 26, LOGICAL_W - 26);
    const ty = clamp(py + Math.sin(a) * spread, 56, PLAYER_MAX_Y - 22);
    const isFertile = fertileSet.has(k);

    const child = {
      id: game.enemyIdSeq++,
      type: 'BIT_BUG',
      isEnforcer: false,
      isElite: true,
      isMaster: false,
      isCentoid: false,
      isChallengeElite: false,
      isChallengeExtra: false,
      isChallengeGuard: false,
      hitRadius: 15,
      maxHp: BIT_BUG_CLONE_HP, // 2 HP!
      hp: BIT_BUG_CLONE_HP,
      ptsForm: 110,
      ptsDive: 140,
      x: px,
      y: py,
      homeX: tx,
      homeY: ty,
      rowIdx: parent.rowIdx || 1,
      angle: 0,
      state: 'BIT_BUG_CRAWL',
      path: null,
      entryPoints: null,
      pathT: 1,
      pathDur: 1,
      hitFlash: fromDeath ? 0.14 : 0.08,
      animPhase: Math.random() * Math.PI * 2,
      diveT: 0,
      diveDur: 2.0,
      divePattern: 'SWOOP',
      divePath: null,
      beamTimer: 0,
      beamShield: 0,
      hasCapturedShip: false,
      diveReadyTimer: 999,
      shotCooldown: 999,
      wingSurgeQueue: 0,
      wingSurgeTimer: 0,
      surgePulse: 0,
      v1Synergy: null,
      speedBuffed: !!parent.speedBuffed,
      hpBuffed: false,
      miraiLegionId: null,
      miraiArchetype: null,
      selfOwnerId: null,
      infectedTimer: 0,
      infectedFireCooldown: 0,
      // Bit Bug lineage & blue/purple/red clone fields
      isBitBugClone: true,
      bitBugRootId: rootId,
      bitBugDivCount: nextDiv,
      bitBugCanSplit: isFertile,
      bitBugSplitTimer: isFertile ? rollBitBugCloneSplitDelay() : 0,
      bitBugSplitAnim: 0,
      bitBugSplitDur: BIT_BUG_SPLIT_ANIM_DUR,
      bitBugMaterializing: false,
      bitBugMatProg: 1,
      bitBugHidden: false,
      bitBugSpawnGrace: fromDeath ? BIT_BUG_DEATH_SPLIT_IFRAMES : 0,
      bitBugBudT: 0,
      bitBugBudDur: 0.28,
      bitBugBudStartX: px,
      bitBugBudStartY: py,
      bitBugBudEndX: tx,
      bitBugBudEndY: ty,
      gridDx: Math.cos(a) >= 0 ? (Math.abs(Math.cos(a)) > 0.4 ? Math.SQRT1_2 : 0) : -Math.SQRT1_2,
      gridDy: Math.sin(a) >= 0 ? Math.SQRT1_2 : -Math.SQRT1_2,
      gridStepLeft: 32 + Math.floor(Math.random() * 44),
      legClock: Math.random() * 10
    };
    pickGridBugDirection(child, true);
    game.enemies.push(child);
  }
  return fertileSet.size;
}

function executeBitBugDivision(game, parent) {
  const pIdx = game.enemies.indexOf(parent);
  if (pIdx < 0) return;
  game.enemies.splice(pIdx, 1);
  spawnBitBugDaughters(game, parent, { fromDeath: false });
}

/**
 * When a fertile Bit Bug (initial 12-HP parent OR a fertile 2-HP clone,
 * up to max 5 split generations and per-lineage living cap) is defeated,
 * rolls a 50% chance to split 1 -> 4 with 1.5s spawn i-frames!
 * Suppressed on Force Quit clean termination or chain wipes.
 */
export function tryBitBugDeathSplit(game, e, opts = null) {
  if (!e || e.type !== 'BIT_BUG') return false;
  if (opts && (opts.fromForceQuit || opts.chainKilled || opts.skipDeathSplit)) return false;
  if (!e.bitBugCanSplit || (e.bitBugDivCount || 0) >= BIT_BUG_MAX_DIVISIONS) return false;
  if (countBitBugLineageAlive(game, e.bitBugRootId, e.id) >= BIT_BUG_MAX_LINEAGE_ALIVE) return false;
  if (Math.random() >= BIT_BUG_DEATH_SPLIT_CHANCE) return false;
  const fertileMade = spawnBitBugDaughters(game, e, { fromDeath: true });
  game.spawnPopup(e.x, Math.max(46, e.y - 20), fertileMade >= 2 ? '2x SPLIT!' : 'SPLIT!', COLORS.bitBugInvLime, 0.92);
  return true;
}

export function updateBitBug(game, e, dt, spdMult, infected) {
  if (!e || e.type !== 'BIT_BUG') return;
  if (!game.sandboxPauseAnim) {
    e.legClock = (e.legClock || 0) + dt * (e.state === 'BIT_BUG_CRAWL' ? 6.5 : 3.2);
  }

  // Sandbox IDLE or active Formation Designer lock: hold position without crawling or dividing
  const lockToHome = !!(
    game.sandboxMode &&
    game.sandbox &&
    game.sandbox.deployMode !== 'OFF' &&
    (game.sandbox.designerActive ||
      game.sandboxPauseAnim ||
      (game.sandbox.snapStep || 0) > 0 ||
      game.sandbox.mirrorX)
  );
  if (game.sandboxIdle || lockToHome) {
    if (lockToHome) {
      e.x = e.homeX;
      e.y = e.homeY;
    }
    if (e.state === 'BIT_BUG_SPLITTING') {
      e.bitBugSplitAnim = 0;
      e.state = e.isBitBugClone ? 'BIT_BUG_CRAWL' : 'FORMATION';
    }
    return;
  }

  // Active cell-division mitosis stretch animation (0.52s) -> splits 1 -> 4!
  if (e.state === 'BIT_BUG_SPLITTING') {
    e.bitBugSplitAnim = (e.bitBugSplitAnim || 0) + dt;
    if (e.bitBugSplitAnim >= (e.bitBugSplitDur || BIT_BUG_SPLIT_ANIM_DUR)) {
      executeBitBugDivision(game, e);
    }
    return;
  }

  // Both initial Bit Bugs and cell-divided clones immediately walk across the grid once active!
  if (e.state === 'FORMATION') {
    e.state = 'BIT_BUG_CRAWL';
    e.bitBugBudT = 1;
    if (!e.isBitBugClone && e.bitBugSplitTimer === undefined) {
      e.bitBugSplitTimer = rollBitBugFirstSplitDelay();
    }
  }

  // Cell-divided 1-HP Bit Bug: slow TRON 1982 Grid Bug crawler!
  if (e.state === 'BIT_BUG_CRAWL') {
    if ((e.bitBugBudT || 0) < 1 && (e.bitBugBudDur || 0) > 0) {
      e.bitBugBudT = Math.min(1, (e.bitBugBudT || 0) + dt / e.bitBugBudDur);
      const ease = 1 - Math.pow(1 - e.bitBugBudT, 3);
      e.x = lerp(e.bitBugBudStartX, e.bitBugBudEndX, ease);
      e.y = lerp(e.bitBugBudStartY, e.bitBugBudEndY, ease);
      e.homeX = e.x;
      e.homeY = e.y;
      return;
    }

    const infSlow = infected ? 0.5 : 1.0;
    const step = BIT_BUG_GRID_SPEED * spdMult * infSlow * dt;
    if (!Number.isFinite(e.gridDx) || !Number.isFinite(e.gridDy) || (e.gridDx === 0 && e.gridDy === 0)) {
      pickGridBugDirection(e, true);
    }
    e.x += e.gridDx * step;
    e.y += e.gridDy * step;
    e.gridStepLeft = (e.gridStepLeft || 0) - step;

    let hitWall = false;
    if (e.x <= 24) { e.x = 24; hitWall = true; }
    else if (e.x >= LOGICAL_W - 24) { e.x = LOGICAL_W - 24; hitWall = true; }
    if (e.y <= 54) { e.y = 54; hitWall = true; }
    else if (e.y >= PLAYER_MAX_Y - 14) { e.y = PLAYER_MAX_Y - 14; hitWall = true; }

    if (hitWall || e.gridStepLeft <= 0) {
      pickGridBugDirection(e, e.y < PLAYER_MIN_Y + 60);
    }
    e.homeX = e.x;
    e.homeY = e.y;
    e.angle = 0;

    // Fertile Bit Bugs (initial: 3–6s first split; clones: 1–10s unsynchronized) divide while crawling!
    if (e.bitBugCanSplit && (e.bitBugDivCount || 0) < BIT_BUG_MAX_DIVISIONS && !infected) {
      const fallbackDelay = e.isBitBugClone ? rollBitBugCloneSplitDelay() : rollBitBugFirstSplitDelay();
      e.bitBugSplitTimer = (e.bitBugSplitTimer !== undefined ? e.bitBugSplitTimer : fallbackDelay) - dt;
      if (e.bitBugSplitTimer <= 0) {
        if (countBitBugLineageAlive(game, e.bitBugRootId) >= BIT_BUG_MAX_LINEAGE_ALIVE) {
          e.bitBugSplitTimer = 0.35;
        } else {
          e.state = 'BIT_BUG_SPLITTING';
          e.bitBugSplitAnim = 0;
          e.bitBugSplitDur = BIT_BUG_SPLIT_ANIM_DUR;
          if (game.synth && game.synth.playBitBugCharge) game.synth.playBitBugCharge();
        }
      }
    }
  }
}

/* =========================================================================
   4) FORCE QUIT (PURGE CAPSULE) — 1s ZONE ALTERNATION + 2.6s STAGGERED WIPE
   ========================================================================= */
function threadTouchesZone(trail, zone) {
  if (!trail || !Array.isArray(trail.segments)) return false;
  for (const seg of trail.segments) {
    if (isPointInForceQuitZone(zone, seg.y1) || isPointInForceQuitZone(zone, seg.y2)) return true;
    const minY = Math.min(seg.y1, seg.y2);
    const maxY = Math.max(seg.y1, seg.y2);
    if (minY <= PLAYER_MIN_Y && maxY >= PLAYER_MIN_Y) return true;
  }
  return false;
}

function isFatalErrImmuneToForceQuit(e) {
  return !!(e && e.type === 'GHOST_PROCESS' && e.ghostPhase === 2);
}

function isLivingMiraiLegionCore(game, e) {
  return !!(
    e &&
    (e.type === 'POLYMORPH' || e.type === 'METAMORPH') &&
    e.miraiLegionId &&
    game.miraiLegions &&
    game.miraiLegions.has(e.miraiLegionId)
  );
}

function countLivingLegionBots(game, legionId) {
  if (!legionId || !Array.isArray(game.enemies)) return 0;
  let count = 0;
  for (const o of game.enemies) {
    if (o && o.type === 'BOTNET' && o.miraiLegionId === legionId) count++;
  }
  return count;
}

function notifyFatalErrImmune(game, fq, e) {
  if (!e || !fq) return;
  if (!fq.immuneNotifiedIds) fq.immuneNotifiedIds = new Set();
  if (fq.immuneNotifiedIds.has(e.id)) return;
  fq.immuneNotifiedIds.add(e.id);
  e.hitFlash = Math.max(e.hitFlash || 0, 0.22);
  game.spawnDeleteBurst(e.x, e.y, COLORS.ghostViolet, 8, 115);
  game.spawnDeleteBurst(e.x, e.y, '#f5f8ff', 4, 85);
  if (game.synth && game.synth.playArmorPing) game.synth.playArmorPing();
  game.spawnPopup(
    clamp(e.x, 82, LOGICAL_W - 82),
    Math.max(46, e.y - 36),
    'FATAL.ERR // IMMUNE!',
    COLORS.ghostViolet,
    1.45
  );
}

function countPendingForceQuitEnemies(game, fq) {
  if (!fq || !Array.isArray(fq.queue)) return 0;
  let count = 0;
  for (const task of fq.queue) {
    if (task.kind === 'ENEMY' && task.ref && game.enemies.includes(task.ref) && !isFatalErrImmuneToForceQuit(task.ref)) {
      count++;
    }
  }
  return count;
}

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

function collectForceQuitTargets(game, fq, minAt, maxAt) {
  const zone = fq.lockedZone;
  const isCapped = Number.isFinite(fq.entityLimit);
  const remainingSlots = isCapped
    ? Math.max(0, fq.entityLimit - (fq.entitiesPurged || 0) - countPendingForceQuitEnemies(game, fq))
    : Infinity;
  const enemyCandidates = [];
  const fresh = [];

  for (const e of game.enemies) {
    if (!e || e.ghostOffscreen || e.bitBugHidden) continue;
    if (isPointInForceQuitZone(zone, e.y)) {
      if (isFatalErrImmuneToForceQuit(e)) {
        notifyFatalErrImmune(game, fq, e);
        continue;
      }
      if (fq.queuedEnemyIds.has(e.id)) continue;
      // Under a life-scaled cap (< 5 lives), pick individual Mirai Legion Botnets first so shattering
      // a core cannot chain-delete extra Botnets beyond the player's entity cap; once all Botnets fall,
      // the exposed core joins the pool automatically.
      if (isCapped && isLivingMiraiLegionCore(game, e) && countLivingLegionBots(game, e.miraiLegionId) > 0) {
        continue;
      }
      enemyCandidates.push(e);
    } else if (e.type === 'SENTRY' && (e.shieldHp || 0) > 0 && (e.shieldProg || 0) >= 0.35) {
      // ByteShield protruding across the boundary line into the purged zone
      if (isPointInForceQuitZone(zone, e.y + 30) && !fq.queuedShieldIds.has(e.id)) {
        fq.queuedShieldIds.add(e.id);
        fresh.push({ kind: 'SHIELD', id: e.id, ref: e });
      }
    }
  }

  if (enemyCandidates.length > 0 && remainingSlots > 0) {
    shuffleInPlace(enemyCandidates);
    const takeCount = isCapped ? Math.min(remainingSlots, enemyCandidates.length) : enemyCandidates.length;
    for (let i = 0; i < takeCount; i++) {
      const e = enemyCandidates[i];
      fq.queuedEnemyIds.add(e.id);
      fresh.push({ kind: 'ENEMY', id: e.id, ref: e });
    }
  }
  for (const ew of game.enforcerWings) {
    if (!ew || fq.queuedWingRefs.has(ew)) continue;
    if (isPointInForceQuitZone(zone, ew.y)) {
      fq.queuedWingRefs.add(ew);
      fresh.push({ kind: 'WING', ref: ew });
    }
  }
  for (const tr of game.threadTrails) {
    if (!tr || fq.queuedThreadIds.has(tr.id)) continue;
    if (threadTouchesZone(tr, zone)) {
      fq.queuedThreadIds.add(tr.id);
      fresh.push({ kind: 'THREAD', id: tr.id, ref: tr });
    }
  }
  for (const eb of game.enemyBullets) {
    if (!eb || fq.queuedBulletRefs.has(eb)) continue;
    if (isPointInForceQuitZone(zone, eb.y)) {
      fq.queuedBulletRefs.add(eb);
      fresh.push({ kind: 'BULLET', ref: eb });
    }
  }
  for (const el of (game.electroBalls || [])) {
    if (!el || fq.queuedElectroRefs.has(el)) continue;
    if (isPointInForceQuitZone(zone, el.y)) {
      fq.queuedElectroRefs.add(el);
      fresh.push({ kind: 'ELECTRO', ref: el });
    }
  }
  for (const sp of (game.pulsarSparks || [])) {
    if (!sp || fq.queuedSparkRefs.has(sp)) continue;
    if (isPointInForceQuitZone(zone, sp.y)) {
      fq.queuedSparkRefs.add(sp);
      fresh.push({ kind: 'SPARK', ref: sp });
    }
  }
  for (const wb of (game.wraithBlades || [])) {
    if (!wb || fq.queuedBulletRefs.has(wb)) continue;
    if (isPointInForceQuitZone(zone, wb.y)) {
      fq.queuedBulletRefs.add(wb);
      fresh.push({ kind: 'WRAITH_BLADE', ref: wb });
    }
  }

  // Shuffle into random destruction order and spread evenly + jittered across [minAt, maxAt]
  shuffleInPlace(fresh);
  const span = Math.max(0.05, maxAt - minAt);
  for (let i = 0; i < fresh.length; i++) {
    const frac = fresh.length <= 1 ? Math.random() * 0.25 : (i / (fresh.length - 1));
    const jitter = (Math.random() - 0.5) * Math.min(0.18, span * 0.12);
    fresh[i].at = clamp(minAt + frac * span + jitter, minAt, maxAt);
    fq.queue.push(fresh[i]);
  }
}

export function beginForceQuitPurge(game) {
  const fq = game.forceQuitState;
  if (!fq) return;
  fq.phase = 'PURGING';
  fq.lockedZone = fq.zone === 'PLAYER' ? 'PLAYER' : 'ENEMY';
  fq.maxTimer = FORCE_QUIT_DUR;
  fq.timer = FORCE_QUIT_DUR;
  fq.elapsed = 0;
  fq.sfxCooldown = 0;
  fq.queue = [];
  fq.queuedEnemyIds = new Set();
  fq.queuedWingRefs = new Set();
  fq.queuedThreadIds = new Set();
  fq.queuedBulletRefs = new Set();
  fq.queuedElectroRefs = new Set();
  fq.queuedSparkRefs = new Set();
  fq.queuedShieldIds = new Set();
  fq.immuneNotifiedIds = new Set();
  fq.entityLimit = getForceQuitEntityLimit(game.lives);
  fq.entitiesPurged = 0;
  fq.purgedCount = 0;

  // Consume only the confirmation tap frame — user CAN continue firing normally during the 4.0s purge!
  game.tapFireBuffer = 0;
  game.freshFirePress = false;

  // Spread captured targets randomly over 0.10s .. 3.65s (leaving a brief beat for any exposed Legion core)
  collectForceQuitTargets(game, fq, 0.10, FORCE_QUIT_DUR - 0.35);
  if (game.synth && game.synth.playForceQuitStart) game.synth.playForceQuitStart();
  game.shake = Math.max(game.shake, 0.22);
  const capTag = Number.isFinite(fq.entityLimit) ? `MAX ${fq.entityLimit}` : 'ALL';
  const label = fq.lockedZone === 'PLAYER'
    ? `FORCE QUIT // PLAYER ZONE (${capTag})!`
    : `FORCE QUIT // ENEMY ZONE (${capTag})!`;
  game.spawnPopup(LOGICAL_W * 0.5, fq.lockedZone === 'PLAYER' ? PLAYER_MIN_Y + 42 : 168, label, COLORS.ghostCyan, 1.55);
}

export function updateForceQuit(game, dt, hooks) {
  const fq = game.forceQuitState;
  if (!fq || fq.phase === 'IDLE') return;

  if (fq.tapGrace > 0) fq.tapGrace = Math.max(0, fq.tapGrace - dt);

  if (fq.phase === 'SELECTING') {
    // 1.0-second alternation between Enemy Zone and Player Dodge Zone!
    fq.toggleTimer -= dt;
    if (fq.toggleTimer <= 0) {
      fq.toggleTimer += FORCE_QUIT_TOGGLE_INTERVAL;
      fq.zone = fq.zone === 'ENEMY' ? 'PLAYER' : 'ENEMY';
      if (game.synth && game.synth.playForceQuitTick) game.synth.playForceQuitTick(fq.zone === 'PLAYER');
    }
    if (game.powerup && game.powerup.slots) {
      game.powerup.slots.PURGE = POWERUP_MAX_ENERGY;
    }
    return;
  }

  if (fq.phase === 'PURGING') {
    const isCapped = Number.isFinite(fq.entityLimit);
    fq.elapsed += dt;
    fq.timer = Math.max(0, fq.timer - dt);
    if (fq.sfxCooldown > 0) fq.sfxCooldown = Math.max(0, fq.sfxCooldown - dt);
    if (game.powerup && game.powerup.slots) {
      game.powerup.slots.PURGE = clamp((fq.timer / Math.max(0.1, fq.maxTimer)) * POWERUP_MAX_ENERGY, 0, POWERUP_MAX_ENERGY);
    }

    // Dynamically pick up threats drifting into the locked zone (and newly exposed Legion cores / freed cap slots)
    if (fq.timer > 0.04) {
      const winStart = fq.elapsed + 0.04;
      const winEnd = Math.max(winStart, Math.min(fq.maxTimer - 0.02, fq.elapsed + 0.30));
      collectForceQuitTargets(game, fq, winStart, winEnd);
    }

    const playPop = (isBig) => {
      if (fq.sfxCooldown <= 0) {
        fq.sfxCooldown = isBig ? 0.055 : 0.085;
        if (game.synth && game.synth.playForceQuitPop) game.synth.playForceQuitPop(isBig);
      }
    };

    const spawnPurgeBlast = (x, y, rad, big = false) => {
      if (game.spawnGlitchBlast) {
        game.spawnGlitchBlast(x, y, rad, 'FORCE_QUIT');
      }
      game.spawnDeleteBurst(x, y, COLORS.ghostCyan, big ? 10 : 4, big ? 150 : 90, 'PLAYER');
      game.spawnDeleteBurst(x, y, COLORS.ghostViolet, big ? 8 : 3, big ? 130 : 75, 'PLAYER');
    };

    const tryPurgeEnemyRef = (targetRef, playAudio = true) => {
      const ei = game.enemies.indexOf(targetRef);
      if (ei < 0) return false;
      const e = game.enemies[ei];
      if (isFatalErrImmuneToForceQuit(e)) {
        notifyFatalErrImmune(game, fq, e);
        return false;
      }
      if (isCapped && (fq.entitiesPurged || 0) >= fq.entityLimit) return false;
      if (isCapped && isLivingMiraiLegionCore(game, e) && countLivingLegionBots(game, e.miraiLegionId) > 0) {
        fq.queuedEnemyIds.delete(e.id);
        return false;
      }
      const ex = e.x;
      const ey = e.y;
      const isBig = !!(e.isElite || e.isMaster || e.type === 'GHOST_PROCESS');
      if (e.type === 'SENTRY' && (e.shieldHp || 0) > 0) {
        e.shieldHp = 0;
        e.shieldProg = 0;
        e.shieldState = 'BROKEN';
      }
      spawnPurgeBlast(ex, ey, isBig ? 44 : 28, isBig);
      if (playAudio) playPop(isBig);
      hooks.destroyEnemy(game, ei, true, { source: 'PURGE', fromForceQuit: true, singleEntityPurge: isCapped });
      fq.entitiesPurged = (fq.entitiesPurged || 0) + 1;
      fq.purgedCount++;
      return true;
    };

    for (let qi = fq.queue.length - 1; qi >= 0; qi--) {
      const task = fq.queue[qi];
      if (task.at > fq.elapsed) continue;
      fq.queue.splice(qi, 1);

      if (task.kind === 'ENEMY') {
        tryPurgeEnemyRef(task.ref, true);
      } else if (task.kind === 'SHIELD') {
        const e = task.ref;
        if (e && game.enemies.includes(e) && (e.shieldHp || 0) > 0) {
          e.shieldHp = 0;
          e.shieldProg = 0;
          e.shieldState = 'BROKEN';
          spawnPurgeBlast(e.x, e.y + 26, 36, false);
          playPop(false);
          fq.purgedCount++;
        }
      } else if (task.kind === 'WING') {
        const wi = game.enforcerWings.indexOf(task.ref);
        if (wi >= 0) {
          const ew = game.enforcerWings[wi];
          spawnPurgeBlast(ew.x, ew.y, 24, false);
          playPop(false);
          hooks.damageEnforcerWing(game, wi, 999, true);
          fq.purgedCount++;
        }
      } else if (task.kind === 'THREAD') {
        const ti = game.threadTrails.indexOf(task.ref);
        if (ti >= 0) {
          const tr = game.threadTrails[ti];
          const mid = tr.segments && tr.segments[Math.floor(tr.segments.length * 0.5)];
          const mx = mid ? (mid.x1 + mid.x2) * 0.5 : LOGICAL_W * 0.5;
          const my = mid ? (mid.y1 + mid.y2) * 0.5 : (fq.lockedZone === 'PLAYER' ? PLAYER_MIN_Y + 80 : 200);
          spawnPurgeBlast(mx, my, 34, false);
          playPop(false);
          hooks.shatterThreadTrail(game, ti, mx, my, COLORS.ghostCyan);
          fq.purgedCount++;
        }
      } else if (task.kind === 'BULLET') {
        const bi = game.enemyBullets.indexOf(task.ref);
        if (bi >= 0) {
          const eb = game.enemyBullets[bi];
          spawnPurgeBlast(eb.x, eb.y, eb.ghostFireball ? 26 : 14, !!eb.ghostFireball);
          playPop(false);
          game.enemyBullets.splice(bi, 1);
          fq.purgedCount++;
        }
      } else if (task.kind === 'ELECTRO') {
        const eli = game.electroBalls.indexOf(task.ref);
        if (eli >= 0) {
          const el = game.electroBalls[eli];
          spawnPurgeBlast(el.x, el.y, 24, false);
          playPop(false);
          game.electroBalls.splice(eli, 1);
          fq.purgedCount++;
        }
      } else if (task.kind === 'SPARK') {
        const spi = game.pulsarSparks.indexOf(task.ref);
        if (spi >= 0) {
          const sp = game.pulsarSparks[spi];
          spawnPurgeBlast(sp.x, sp.y, 16, false);
          playPop(false);
          game.pulsarSparks.splice(spi, 1);
          fq.purgedCount++;
        }
      } else if (task.kind === 'WRAITH_BLADE') {
        const wbi = (game.wraithBlades || []).indexOf(task.ref);
        if (wbi >= 0) {
          const wb = game.wraithBlades[wbi];
          spawnPurgeBlast(wb.x, wb.y, 18, false);
          playPop(false);
          game.wraithBlades.splice(wbi, 1);
          fq.purgedCount++;
        }
      }
    }

    if (fq.timer <= 0.001) {
      // Final sweep of anything left in queue at the exact end timestamp (respecting cap & Fatal.ERR immunity)
      for (const rem of fq.queue) {
        if (rem.kind === 'ENEMY') {
          tryPurgeEnemyRef(rem.ref, false);
        } else if (rem.kind === 'SHIELD') {
          const e = rem.ref;
          if (e && game.enemies.includes(e) && (e.shieldHp || 0) > 0) {
            e.shieldHp = 0;
            e.shieldProg = 0;
            e.shieldState = 'BROKEN';
            spawnPurgeBlast(e.x, e.y + 26, 36, false);
            fq.purgedCount++;
          }
        } else if (rem.kind === 'BULLET') {
          const bi = game.enemyBullets.indexOf(rem.ref);
          if (bi >= 0) game.enemyBullets.splice(bi, 1);
        } else if (rem.kind === 'THREAD') {
          const ti = game.threadTrails.indexOf(rem.ref);
          if (ti >= 0) hooks.shatterThreadTrail(game, ti, LOGICAL_W * 0.5, 220, COLORS.ghostCyan);
        } else if (rem.kind === 'WING') {
          const wi = game.enforcerWings.indexOf(rem.ref);
          if (wi >= 0) hooks.damageEnforcerWing(game, wi, 999, true);
        } else if (rem.kind === 'ELECTRO') {
          const eli = game.electroBalls.indexOf(rem.ref);
          if (eli >= 0) game.electroBalls.splice(eli, 1);
        } else if (rem.kind === 'SPARK') {
          const spi = game.pulsarSparks.indexOf(rem.ref);
          if (spi >= 0) game.pulsarSparks.splice(spi, 1);
        }
      }
      // Spend any remaining entity cap slots on valid targets (e.g., a Mirai Legion core whose final Botnet just popped)
      if (!isCapped || (fq.entitiesPurged || 0) < fq.entityLimit) {
        const leftovers = game.enemies.filter(e =>
          e &&
          !e.ghostOffscreen &&
          !e.bitBugHidden &&
          !isFatalErrImmuneToForceQuit(e) &&
          isPointInForceQuitZone(fq.lockedZone, e.y) &&
          (!isCapped || !(isLivingMiraiLegionCore(game, e) && countLivingLegionBots(game, e.miraiLegionId) > 0))
        );
        shuffleInPlace(leftovers);
        for (const e of leftovers) {
          if (isCapped && (fq.entitiesPurged || 0) >= fq.entityLimit) break;
          tryPurgeEnemyRef(e, false);
        }
      }
      fq.queue = [];
      hooks.removePowerupSlot(game, 'PURGE', false);
    }
  }
}

/* =========================================================================
   5) BIT RENDER (CIPHER CAPSULE) — 1.5s CADENCE, 8 DMG ORGANIC X-CROSS SLASH
   ========================================================================= */
export function fireBitRenderShot(game, baseDmg) {
  const p = game.player;
  if (!p || !p.alive || p.capturedById) return;
  if (!Array.isArray(game.bitRenderShots)) game.bitRenderShots = [];
  let ox = 0;
  if (p.dual) {
    if (p.bitRenderNextSide !== -1 && p.bitRenderNextSide !== 1) {
      p.bitRenderNextSide = Math.random() < 0.5 ? -1 : 1;
    }
    ox = p.bitRenderNextSide * 14;
    p.bitRenderNextSide = -p.bitRenderNextSide;
  }
  const sx = p.x + ox;
  game.bitRenderShots.push({
    x: sx,
    y: p.y - 20,
    vy: -Math.round(PLAYER_BULLET_SPEED * BIT_RENDER_SPEED_MULT), // 1.5x faster than regular Aurex (1140 px/s)
    dmg: baseDmg * BIT_RENDER_DMG,
    radius: 8,
    spin: 0,
    slowedByFlux: false,
    dissolveTimer: 0,
    dissolveMax: 0,
    trail: []
  });
  game.shotsFired++;
  game.spawnDeleteBurst(sx, p.y - 18, COLORS.cipherBrightRed, 5, 110, 'PLAYER');
  game.shake = Math.max(game.shake, 0.06);
  if (game.synth && game.synth.playBitRenderFire) game.synth.playBitRenderFire();
}

function buildOrganicSlashArm(ix, iy, baseAngle) {
  const angle = baseAngle + (Math.random() - 0.5) * 0.28; // ±8° natural tilt variance
  const totalLen = BIT_RENDER_BASE_DIAMETER * (
    BIT_RENDER_LEN_MIN + Math.random() * (BIT_RENDER_LEN_MAX - BIT_RENDER_LEN_MIN)
  ); // 140.4px .. 202.8px (10% shorter to 30% longer than 156px Lightning Cannon AoE diameter!)
  const splitFrac = 0.45 + Math.random() * 0.10; // Slight natural asymmetry around crossing center
  const lenA = totalLen * splitFrac;
  const lenB = totalLen * (1 - splitFrac);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const x1 = ix - cos * lenA;
  const y1 = iy - sin * lenA;
  const x2 = ix + cos * lenB;
  const y2 = iy + sin * lenB;
  const bend = (Math.random() - 0.5) * 14; // Subtle natural arc/whip bend
  const thick = 8.5 + Math.random() * 3.5;
  return { x1, y1, x2, y2, angle, totalLen, bend, thick };
}

export function detonateBitRenderSlash(game, ix, iy, dmg, hooks, directEnemy = null, directShieldEnemy = null) {
  const arm1 = buildOrganicSlashArm(ix, iy, Math.PI * 0.25);
  const arm2 = buildOrganicSlashArm(ix, iy, -Math.PI * 0.25);
  const arms = [arm1, arm2];

  // Decorative trailing slash sparks in dark red, crimson, dark purple & dark blue
  const flecks = [];
  const fleckCols = [
    COLORS.cipherDarkRed,
    COLORS.cipherRed,
    COLORS.cipherBrightRed,
    COLORS.cipherDarkPurple,
    COLORS.cipherDarkBlue,
    COLORS.cipherGlint
  ];
  for (let i = 0; i < 24; i++) {
    const arm = arms[i % 2];
    const u = 0.06 + Math.random() * 0.88;
    const fx = lerp(arm.x1, arm.x2, u) + (Math.random() - 0.5) * 14;
    const fy = lerp(arm.y1, arm.y2, u) + (Math.random() - 0.5) * 14;
    const push = 22 + Math.random() * 58;
    const perpA = arm.angle + (Math.random() < 0.5 ? Math.PI * 0.5 : -Math.PI * 0.5);
    flecks.push({
      x: fx,
      y: fy,
      vx: Math.cos(perpA) * push,
      vy: Math.sin(perpA) * push,
      sz: i % 3 === 0 ? 4 : 2,
      col: fleckCols[i % fleckCols.length]
    });
  }

  if (!Array.isArray(game.bitRenderSlashes)) game.bitRenderSlashes = [];
  game.bitRenderSlashes.push({
    x: ix,
    y: iy,
    arms,
    flecks,
    age: 0,
    maxLife: 0.46,
    seed: Math.floor(Math.random() * 9999)
  });

  if (game.synth && game.synth.playBitRenderSlash) game.synth.playBitRenderSlash();
  game.shake = Math.max(game.shake, 0.16);
  game.spawnDeleteBurst(ix, iy, COLORS.cipherBrightRed, 10, 165, 'PLAYER');
  game.spawnDeleteBurst(ix, iy, COLORS.cipherDarkPurple, 6, 130, 'PLAYER');
  game.spawnDeleteBurst(ix, iy, COLORS.cipherDarkBlue, 5, 115, 'PLAYER');

  const slashPad = 11;
  const hitsAnyArm = (tx, ty, r) =>
    distToSeg(tx, ty, arm1.x1, arm1.y1, arm1.x2, arm1.y2) <= slashPad + r ||
    distToSeg(tx, ty, arm2.x1, arm2.y1, arm2.x2, arm2.y2) <= slashPad + r;

  // Power-up damage debuff (-50% from Ghost Process 1st form blast) applies cleanly to wing/shield/enemy hits!
  const pwrMult = isPowerupDmgDebuffActive(game) ? 0.5 : 1.0;

  // 1) Deduplicated enemy damage across both arms of the X (8.0 base dmg once per enemy!)
  const hitEnemyIds = new Set();
  if (directShieldEnemy) hitEnemyIds.add(directShieldEnemy.id);
  for (const e of [...game.enemies]) {
    if (!e || e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0 || hitEnemyIds.has(e.id)) continue;
    const ei = game.enemies.indexOf(e);
    if (ei < 0) continue;
    if (e === directEnemy || hitsAnyArm(e.x, e.y, e.hitRadius || 16)) {
      hitEnemyIds.add(e.id);
      if (e !== directEnemy && hooks.isSentryByteShieldActive(e) && iy > e.y + 8) {
        hooks.damageSentryByteShield(game, e, dmg * pwrMult, e.x, hooks.getSentryByteShieldY(e, e.x), false);
      } else {
        hooks.damageEnemy(game, ei, dmg, e.x, e.y, COLORS.cipherBrightRed, false, { source: 'CIPHER' });
      }
    }
  }

  // 2) Sentry ByteShields intersected by the X when the Sentry hull itself wasn't hit
  for (const e of [...game.enemies]) {
    if (!e || hitEnemyIds.has(e.id) || !hooks.isSentryByteShieldActive(e)) continue;
    const halfW = SENTRY_SHIELD_HALF_W * clamp(e.shieldProg || 0, 0, 1);
    const sy = e.y + 26;
    if (hitsAnyArm(e.x, sy, halfW * 0.72)) {
      hitEnemyIds.add(e.id);
      hooks.damageSentryByteShield(game, e, dmg * pwrMult, e.x, hooks.getSentryByteShieldY(e, e.x), false);
    }
  }

  // 3) Enforcer Wings intersected by the X
  for (let wi = game.enforcerWings.length - 1; wi >= 0; wi--) {
    const ew = game.enforcerWings[wi];
    if (hitsAnyArm(ew.x, ew.y, 14)) {
      hooks.damageEnforcerWing(game, wi, dmg * pwrMult);
    }
  }

  // 4) Null Threads cleaved by the X (heavy 4-hit slash cleave)
  for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
    const tr = game.threadTrails[ti];
    if (tr.variant !== 'NULL') continue;
    let cut = false;
    for (const seg of tr.segments) {
      const mx = (seg.x1 + seg.x2) * 0.5;
      const my = (seg.y1 + seg.y2) * 0.5;
      if (hitsAnyArm(seg.x1, seg.y1, 8) || hitsAnyArm(seg.x2, seg.y2, 8) || hitsAnyArm(mx, my, 8)) {
        cut = true;
        break;
      }
    }
    if (cut) {
      tr.hitsRemaining -= 4 * pwrMult;
      tr.flashTimer = 0.16;
      if (tr.hitsRemaining <= 0.001) {
        hooks.shatterThreadTrail(game, ti, ix, iy, COLORS.cipherBrightRed);
      } else {
        game.synth.playThreadDeflect();
      }
    }
  }
}

export function updateBitRender(game, dt, hooks) {
  // 1) Update visual X-cross slash bursts
  if (Array.isArray(game.bitRenderSlashes)) {
    for (let i = game.bitRenderSlashes.length - 1; i >= 0; i--) {
      const sl = game.bitRenderSlashes[i];
      sl.age += dt;
      for (const fl of sl.flecks) {
        fl.x += fl.vx * dt;
        fl.y += fl.vy * dt;
        fl.vx *= Math.max(0, 1 - dt * 4.5);
        fl.vy *= Math.max(0, 1 - dt * 4.5);
      }
      if (sl.age >= sl.maxLife) game.bitRenderSlashes.splice(i, 1);
    }
  }

  // 2) Update in-flight high-velocity Bit Render bolts (1.5x regular Aurex bullet speed)
  if (!Array.isArray(game.bitRenderShots) || game.bitRenderShots.length === 0) return;

  for (let i = game.bitRenderShots.length - 1; i >= 0; i--) {
    const b = game.bitRenderShots[i];
    const prevY = b.y;
    b.y += b.vy * dt;
    b.spin = (b.spin || 0) + dt * 16;
    b.trail.push({ x: b.x, y: b.y });
    if (b.trail.length > 8) b.trail.shift();

    if (b.slowedByFlux && b.dissolveMax > 0) {
      b.dissolveTimer -= dt;
      if (b.dissolveTimer <= 0) {
        game.spawnDeleteBurst(b.x, b.y, COLORS.cyan, 4, 55);
        game.bitRenderShots.splice(i, 1);
        continue;
      }
    }

    if (b.y < -36 || b.y > LOGICAL_H + 36) {
      game.bitRenderShots.splice(i, 1);
      continue;
    }

    const midY = (prevY + b.y) * 0.5;
    let detonated = false;

    // A) Flux & Null Threads
    for (let ti = game.threadTrails.length - 1; ti >= 0; ti--) {
      const trail = game.threadTrails[ti];
      let hitThread = false;
      for (const seg of trail.segments) {
        if (
          distToSeg(b.x, b.y, seg.x1, seg.y1, seg.x2, seg.y2) < 10 ||
          distToSeg(b.x, midY, seg.x1, seg.y1, seg.x2, seg.y2) < 10
        ) {
          hitThread = true;
          break;
        }
      }
      if (hitThread) {
        if (trail.variant === 'FLUX') {
          if (!b.slowedByFlux) {
            b.slowedByFlux = true;
            b.vy /= FLUX_THREAD_BULLET_SLOW;
            b.dissolveTimer = SLOWED_BULLET_DISSOLVE_TIME;
            b.dissolveMax = SLOWED_BULLET_DISSOLVE_TIME;
            trail.hitsRemaining -= 1;
            trail.flashTimer = 0.14;
            if (trail.hitsRemaining <= 0) hooks.shatterThreadTrail(game, ti, b.x, b.y, COLORS.cyan);
            else game.synth.playShotSlow();
          }
        } else {
          // Hits Null Thread -> detonates the full X-cross slash right on it!
          game.shotsHit++;
          detonateBitRenderSlash(game, b.x, b.y, b.dmg, hooks, null);
          detonated = true;
        }
        break;
      }
    }
    if (detonated) { game.bitRenderShots.splice(i, 1); continue; }

    // B) Floating Power-Up Capsules (pops cleanly without wasting explosion, or triggers X if desired)
    for (let ci = game.capsules.length - 1; ci >= 0; ci--) {
      const cap = game.capsules[ci];
      if (distToSeg(cap.x, cap.y, b.x, prevY, b.x, b.y) <= cap.hitRadius + 4) {
        game.shotsHit++;
        hooks.destroyAndCollectCapsule(game, ci);
        detonateBitRenderSlash(game, cap.x, cap.y, b.dmg, hooks, null);
        detonated = true;
        break;
      }
    }
    if (detonated) { game.bitRenderShots.splice(i, 1); continue; }

    // C) Sentry ByteShields
    const bsHit = hooks.hitTestSentryByteShield(game, b.x, b.y, b.radius) ||
      hooks.hitTestSentryByteShield(game, b.x, midY, b.radius);
    if (bsHit) {
      game.shotsHit++;
      const pwrMult = isPowerupDmgDebuffActive(game) ? 0.5 : 1.0;
      const sy = hooks.getSentryByteShieldY(bsHit, b.x);
      hooks.damageSentryByteShield(game, bsHit, b.dmg * pwrMult, b.x, sy, false);
      detonateBitRenderSlash(game, b.x, sy, b.dmg, hooks, null, bsHit);
      game.bitRenderShots.splice(i, 1);
      continue;
    }

    // D) Enforcer Wings
    for (let wi = game.enforcerWings.length - 1; wi >= 0; wi--) {
      const ew = game.enforcerWings[wi];
      if (distToSeg(ew.x, ew.y, b.x, prevY, b.x, b.y) <= 18) {
        game.shotsHit++;
        detonateBitRenderSlash(game, ew.x, ew.y, b.dmg, hooks, null);
        detonated = true;
        break;
      }
    }
    if (detonated) { game.bitRenderShots.splice(i, 1); continue; }

    // E) Enemies (swept segment test because 1140 px/s travels ~19px per frame!)
    for (let ei = game.enemies.length - 1; ei >= 0; ei--) {
      const e = game.enemies[ei];
      if (e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0) continue;
      if (distToSeg(e.x, e.y, b.x, prevY, b.x, b.y) <= (e.hitRadius || 16) + b.radius * 0.65) {
        game.shotsHit++;
        detonateBitRenderSlash(game, e.x, e.y, b.dmg, hooks, e);
        detonated = true;
        break;
      }
    }
    if (detonated) {
      game.bitRenderShots.splice(i, 1);
    }
  }
}
