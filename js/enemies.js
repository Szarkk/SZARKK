/* =========================================================================
   ENEMY SPAWNING, SECTORS, CHALLENGE STAGES & UNPREDICTABLE FORMATION / DIVE AI
   ========================================================================= */

import {
  ALPHA_CENTOID_START_SECTOR,
  BIT_BUG_INIT_HP,
  BIT_BUG_MAT_START_U,
  BIT_BUG_MAX_INITIAL,
  BIT_BUG_RESIST_MULT,
  BIT_BUG_START_SECTOR,
  BOTNET_HP,
  BOTNET_POST_ENTRY_MAX_DELAY,
  BOTNET_POST_ENTRY_MIN_DELAY,
  BOTNET_START_SECTOR,
  CAPSULE_BOUNDS,
  CENTOID_ARC_DMG_MULT,
  CENTOID_START_SECTOR,
  CENTOPHAGE_CHASE_CHANCE,
  CENTOPHAGE_CHECK_INTERVAL,
  CENTOPHAGE_FAIL_COOLDOWN,
  CENTOPHAGE_SPEED_MULT,
  CENTOPHAGE_START_SECTOR,
  CHAIN_LIGHTNING_DISABLE_DUR,
  CHAIN_LIGHTNING_REPEL_DIST,
  CHALLENGE_BOTNET_BLITZ_MAX,
  CHALLENGE_BOTNET_BLITZ_MIN,
  CHALLENGE_CENTOID_TIME_LIMIT,
  CHALLENGE_ELITE_START,
  CHALLENGE_EXTRA_ROUND_START,
  CHALLENGE_INTERVAL,
  CHALLENGE_MASTER_START,
  CHALLENGE_MIRAI_SWAP_CHANCE,
  COLORS,
  ELITE_ABDUCTION_CHANCE,
  ELITE_ENFORCER_HP,
  ELITE_FLUX_START_SECTOR,
  ELITE_FLUX_START_WAVE,
  ELITE_NULL_START_SECTOR,
  ELITE_SURGE_INTERVAL,
  FLOATING_CAPSULE_CHANCE,
  GHOST_BLAST_PWR_DMG_MULT,
  GHOST_PROCESS_HP,
  GHOST_PROCESS_START_SECTOR,
  HARD_FIELD_DEBUFF_CHANCE,
  HARD_FIELD_DEBUFF_DUR,
  HARD_FIELD_ELITES_TRIGGER,
  HARD_FIELD_MIN_POWERUPS,
  HARD_MODE_MAX_UNLOCK_SECTOR,
  LANCER_DIVE_FIRE_INTERVAL,
  LANCER_HP,
  LANCER_LANE_SWAY_AMP,
  LANCER_MARCH_BRACE_SPEED,
  LANCER_MARCH_FAST_SPEED,
  LANCER_START_WAVE,
  LOGICAL_H,
  LOGICAL_W,
  MASTER_ABDUCTION_CHANCE,
  MASTER_DIVE_VOLLEY_CAP,
  MASTER_ENFORCER_HP,
  MASTER_START_SECTOR,
  METAMORPH_ABSORB_HP,
  METAMORPH_ADAPT_HP,
  METAMORPH_BULLET_SPEED,
  METAMORPH_FIRE_MAX_INTERVAL,
  METAMORPH_FIRE_MIN_INTERVAL,
  METAMORPH_HP,
  METAMORPH_REGEN_INTERVAL,
  METAMORPH_REGEN_TOTAL,
  METAMORPH_RESIST_MULT,
  METAMORPH_SNIPER_HOMING_DUR,
  METAMORPH_SNIPER_TELEGRAPH,
  METAMORPH_SNIPER_TURN_RATE,
  METAMORPH_START_SECTOR,
  MIRAI_LASER_DMG_MULT,
  MIRAI_LEGION_MAX_REPLACEMENTS,
  MIRAI_LEGION_REPLACE_DELAY,
  MIRAI_LEGION_START_SECTOR,
  MIRAI_PALETTES,
  MIXED_ENTRY_CHANCE,
  PLAYER_MAX_Y,
  POLYMORPH_BOTNET_FIRE_INTERVAL,
  POLYMORPH_FORMATION_INFECT_DELAY,
  POLYMORPH_HP,
  POLYMORPH_SPAWN_INFECT_MAX_DELAY,
  POLYMORPH_SPAWN_INFECT_MIN_DELAY,
  POLYMORPH_START_SECTOR,
  PULSAR_FIRE_INTERVAL,
  PULSAR_HP,
  PULSAR_LIGHTNING_DMG_MULT,
  PULSAR_START_SECTOR,
  SENTRY_BURST_COUNT,
  SENTRY_BURST_INTERVAL,
  SENTRY_FIRE_CHANCE,
  SENTRY_FIRE_CHECK_INTERVAL,
  SENTRY_HP,
  SENTRY_SHIELD_DEMAT_DUR,
  SENTRY_SHIELD_HALF_W,
  SENTRY_SHIELD_HP,
  SENTRY_SHIELD_MAT_DUR,
  SENTRY_START_SECTOR,
  SPOOF_DIVE_RATE_MULT,
  SPOOF_DIVE_SPEED_MULT,
  SPOOF_EARLY_BREAK_CHANCE,
  SPOOF_FAKEOUT_CHANCE,
  SPOOF_HP,
  SPOOF_START_WAVE,
  STANDARD_WAVES_PER_SECTOR,
  TRACTOR_INITIAL_DELAY,
  TRACTOR_INTERVAL,
  TRACTOR_MAX_PER_SECTOR,
  TRACTOR_POST_CHALLENGE_CHANCE,
  UNIT_META,
  V1_BUFF_AOE_RADIUS,
  V1_ENFORCER_HP,
  V1_SYNERGY_RADIUS,
  WRAITH_HP,
  WRAITH_MELEE_COOLDOWN,
  WRAITH_START_SECTOR,
  ZERO_DAY_BONUS_DMG_MULT
} from './config.js';
import { clamp, evalCubic, lerp } from './utils.js';
import {
  getActivePowerups,
  getPowerupDisplayName,
  getUnlockedCapsuleTypes,
  pickRandomCapsuleType,
  rollEnemyCapsuleDrop,
  spawnCapsule,
  syncBitRenderDualTransition
} from './powerups.js';
import { handleFatalErrPlayerContact, handleWraithMeleeSpinContact, isLightningShieldActive, isPlasmaShieldActive } from './player.js';
import {
  handleEnforcerDestroyed,
  spawnEnforcerWing,
  startEnforcerBeam,
  updateCapturedFighterTether,
  updateEnforcerBeamApproach,
  updateEnforcerBeaming
} from './enforcers.js';
import { damageFighterClone } from './projectiles.js';
import {
  applyCostBasedSwaps,
  handleCentoidSegmentDestroyed,
  spawnCentoidChain,
  spawnPulsarDeathSparks,
  updateCentoids,
  updatePulsarAttacks
} from './special_enemies.js';
import {
  attachMiraiLegionToMetamorph,
  handleMiraiEnemyDestroyed,
  isEnemyInfected,
  releaseSoloPolymorphBotnets,
  spawnMiraiLegion,
  startBotnetBlitz,
  triggerInfectedDeathGlitchExplosion,
  updateMiraiSystem
} from './mirai.js';
import {
  isPowerupDmgDebuffActive,
  rollBitBugFirstSplitDelay,
  spawnGhostDeathFlame,
  tryBitBugDeathSplit,
  updateBitBug,
  updateGhostProcess
} from './ghost_bitbug.js';
import {
  getWraithMoveSpeed,
  initWraithFields,
  isWraithSpinningMelee,
  syncWingBladesDualTransition,
  updateWraith
} from './wraith_razor.js';

export const BASE_FORMATION_STYLES = ['PHALANX', 'CHEVRON', 'TWIN_FLANKS', 'DIAMOND', 'ARCH'];
export const VANGUARD_FORMATIONS = [
  'MIRAGE_SWEEP',
  'LANCER_SPEARHEAD'
];
export const BREACH_FORMATIONS = [
  'BREACH_POLYMORPH_NEST',
  'BREACH_BOTNET_PINCER',
  'BREACH_SWARM_CELL'
];
export const CENTOID_FORMATIONS = [
  'CENTOID_SERPENT_NEST',
  'CENTOID_COIL_WALL',
  'CENTOID_GAUNTLET',
  'CENTOID_SWARM_NEXUS'
];
export const BIT_BUG_FORMATIONS = [
  'CIPHER_MATRIX',
  'SWARM_LOCKDOWN'
];
const BIT_BUG_EARLY_FORMATIONS = BIT_BUG_FORMATIONS.filter(f => f !== 'SWARM_LOCKDOWN');
export const MIRAI_FORMATIONS = [
  'MIRAI_LEGION_SPEAR',
  'MIRAI_LEGION_BASTION',
  'MIRAI_TWIN_VECTOR'
];
export const WRAITH_FORMATIONS = [
  'BLADE_SWARM',
  'RAZOR_CITADEL',
  'DRAGONFLY_NEST'
];
export const SENTRY_FORMATIONS = [
  'SENTRY_BYTESHIELD_LINE',
  'SENTRY_AEGIS_CHEVRON',
  'SENTRY_TWIN_GATE'
];
export const PULSAR_FORMATIONS = [
  'PULSAR_TESLA_ARC',
  'PULSAR_STORM_BATTERY',
  'PULSAR_DIAMOND_COIL',
  'PULSAR_TWIN_CONDUIT'
];
export const CENTOPHAGE_FORMATIONS = [
  'CENTOPHAGE_FEEDING_GROUNDS',
  'CENTOPHAGE_HIVE_AMBUSH',
  'CENTOPHAGE_APEX_GAUNTLET',
  'CENTOPHAGE_PARASITE_NEXUS',
  'PHAGE_OVERFLOW'
];
const CENTOPHAGE_BUILDUP_FORMATIONS = CENTOPHAGE_FORMATIONS.filter(f => f !== 'PHAGE_OVERFLOW');
export const METAMORPH_FORMATIONS = [
  'METAMORPH_PRISM_CROWN',
  'METAMORPH_SNIPER_CITADEL'
];
export const MALWARE_SYNDICATE_FORMATIONS = [
  'SYNDICATE_MIRAI_HIVE',
  'SYNDICATE_APEX_CITADEL',
  'SYNDICATE_AEGIS_BASTION',
  'SYNDICATE_VANGUARD_TRAP',
  'SYNDICATE_FIREWALL_BLITZ'
];
export const GHOST_FORMATIONS = [
  'GHOST_PROTOCOL',
  'BROOD_FEAST',
  'SPECTRAL_VAULT',
  'DEAD_SIGNAL'
];
export const FORMATION_STYLES = [
  ...BASE_FORMATION_STYLES,
  ...VANGUARD_FORMATIONS,
  ...BREACH_FORMATIONS,
  ...CENTOID_FORMATIONS,
  ...BIT_BUG_FORMATIONS,
  ...MIRAI_FORMATIONS,
  ...WRAITH_FORMATIONS,
  ...SENTRY_FORMATIONS,
  ...PULSAR_FORMATIONS,
  ...CENTOPHAGE_FORMATIONS,
  ...METAMORPH_FORMATIONS,
  ...MALWARE_SYNDICATE_FORMATIONS,
  ...GHOST_FORMATIONS
];
const SINGLE_ENTRY_PATTERNS = [
  'CROSS',
  'SPIRAL',
  'TOP_DROP',
  'PINCER',
  'GALAGA_TWIN_LOOP',
  'DOUBLE_HELIX_FIG8',
  'FOUR_CORNER_PINWHEEL',
  'SCISSOR_WATERFALL'
];
export const ENTRY_PATTERNS = [
  ...SINGLE_ENTRY_PATTERNS,
  'MIXED_SQUADS'
];
const CHOREO_ENTRY_PATTERNS = new Set([
  'GALAGA_TWIN_LOOP',
  'DOUBLE_HELIX_FIG8',
  'FOUR_CORNER_PINWHEEL',
  'SCISSOR_WATERFALL'
]);
export const SWAY_MODES = ['SWAY', 'FIGURE8', 'COUNTER_ROW', 'ACCORDION'];

export const EXTRA_ROUND_MODES = [
  { id: 'DIAMOND_VORTEX', title: 'ORBITAL DIAMOND VORTEX', color: COLORS.cyan, minEffChallenge: 2 },
  { id: 'TWIN_PINCER', title: 'TWIN PINCER SPEARHEAD', color: COLORS.amber, minEffChallenge: 2 },
  { id: 'HELIX_BARRAGE', title: 'DOUBLE HELIX BARRAGE', color: COLORS.purpleBright, minEffChallenge: 2 },
  { id: 'PHALANX_ASSAULT', title: 'IRON PHALANX ASSAULT', color: COLORS.nullRed, minEffChallenge: 2 },
  { id: 'TESLA_SURGE_TRIAL', title: 'TESLA SURGE TRIAL [PULSARS]', color: COLORS.yellow, minEffChallenge: 3 },
  { id: 'SERPENT_STAMPEDE', title: 'SERPENT STAMPEDE [CENTOIDS]', color: COLORS.centoidGreen, minEffChallenge: 3 },
  { id: 'MIRAI_LEGION_SIEGE', title: 'MIRAI LEGION SIEGE [BOTNETS]', color: COLORS.miraiOffViolet, minEffChallenge: 3 },
  { id: 'PREDATOR_FEEDING_FRENZY', title: 'PREDATOR FRENZY [CENTOPHAGE]', color: COLORS.centophageAcid, minEffChallenge: 4 },
  { id: 'APEX_NEXUS_GAUNTLET', title: 'APEX NEXUS GAUNTLET [ALL]', color: COLORS.centophageViolet, minEffChallenge: 4 }
];

function pickDifferent(pool, avoid) {
  const choices = pool.filter(v => v !== avoid);
  return choices[Math.floor(Math.random() * choices.length)] || pool[0];
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function fireAimedBullet(game, x, y, speed, color, angleOffset = 0, leadFactor = 0) {
  const p = game.player;
  if (!p.alive) return;
  let targetX = p.x;
  if (leadFactor > 0) {
    // Predict player lateral movement slightly for sharper pressure
    let playerDir = 0;
    if (game.keys.has('ArrowLeft') || game.keys.has('KeyA')) playerDir -= 1;
    if (game.keys.has('ArrowRight') || game.keys.has('KeyD')) playerDir += 1;
    targetX = clamp(p.x + playerDir * 72 * leadFactor, 26, LOGICAL_W - 26);
  }
  const baseAngle = Math.atan2(p.y - y, targetX - x) + angleOffset;
  game.enemyBullets.push({
    x,
    y,
    vx: Math.cos(baseAngle) * speed,
    vy: Math.sin(baseAngle) * speed,
    color
  });
}

function fireDirectedBullet(game, x, y, angle, speed, color) {
  game.enemyBullets.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    color
  });
}

function rollFloatingCapsuleForWave(game, effSec, waveNum) {
  const unlocked = getUnlockedCapsuleTypes(effSec, waveNum, game.hardMode, false);
  if (unlocked.length > 0 && Math.random() < FLOATING_CAPSULE_CHANCE) {
    game.floatingCapsulePlan = {
      timer: 3.5 + Math.random() * 4.5,
      spawned: false
    };
  } else {
    game.floatingCapsulePlan = null;
  }
}

function scheduleMidWaveSpawns(game, effSec, style, fullFormation = false) {
  game.midWaveSpawns = [];
  if (game.sandboxMode && !game.sandboxTrainingRound) return;

  const secForUnlocks = game.hardMode ? Math.max(effSec, HARD_MODE_MAX_UNLOCK_SECTOR) : effSec;
  const isCentoidForm = CENTOID_FORMATIONS.includes(style) || style === 'CIPHER_MATRIX';
  const isPulsarForm =
    PULSAR_FORMATIONS.includes(style) ||
    style === 'SWARM_LOCKDOWN' ||
    style === 'BROOD_FEAST' ||
    style === 'DEAD_SIGNAL';
  const hasFormationLegion =
    MIRAI_FORMATIONS.includes(style) ||
    style === 'SYNDICATE_MIRAI_HIVE' ||
    style === 'SYNDICATE_APEX_CITADEL' ||
    style === 'SYNDICATE_AEGIS_BASTION' ||
    style === 'SYNDICATE_VANGUARD_TRAP' ||
    style === 'GHOST_PROTOCOL' ||
    style === 'SPECTRAL_VAULT';
  const hasFormationMetamorph =
    METAMORPH_FORMATIONS.includes(style) ||
    style === 'SYNDICATE_APEX_CITADEL' ||
    style === 'SYNDICATE_AEGIS_BASTION' ||
    style === 'SYNDICATE_VANGUARD_TRAP' ||
    style === 'DEAD_SIGNAL';

  // Master-Tier Mirai Legion (Sec 05+ / Hard Mode H01+): spawns mid-wave when not already a Legion formation!
  if (!hasFormationLegion && secForUnlocks >= MIRAI_LEGION_START_SECTOR && Math.random() < (fullFormation ? 0.24 : 0.16)) {
    game.midWaveSpawns.push({
      timer: 3.4 + Math.random() * 1.8,
      type: Math.random() < 0.5 ? 'MIRAI_LEGION_OFFENSE' : 'MIRAI_LEGION_DEFENSE'
    });
  }

  // Master-Tier Metamorph (Sec 09+ / Hard Mode H01+): adaptive 36 HP core (skips duplicate if formation already has one)!
  if (!hasFormationMetamorph && secForUnlocks >= METAMORPH_START_SECTOR && Math.random() < (fullFormation ? 0.28 : 0.18)) {
    game.midWaveSpawns.push({
      timer: 3.8 + Math.random() * 2.0,
      type: 'METAMORPH'
    });
  }

  // 1) Normal Centoid (Sec 04+): mostly mid-wave in waves WITHOUT Centoid formations (roll 3x at 20% -> 0-3)
  if (!isCentoidForm && secForUnlocks >= CENTOID_START_SECTOR) {
    let spawned = 0;
    for (let r = 0; r < 3; r++) {
      if (Math.random() < 0.20) {
        game.midWaveSpawns.push({
          timer: 2.2 + spawned * 2.1 + Math.random() * 1.4,
          type: 'CENTOID'
        });
        spawned++;
      }
    }
  }

  // 2) Super Centoid (Sec 07+):
  //    - 10% chance (roll 3x -> 0-3) mid-wave in Centoid waves
  //    - 10% chance (roll 4x -> 0-4) mid-fight in formations NOT featuring any Centoids
  if (secForUnlocks >= ALPHA_CENTOID_START_SECTOR) {
    const rolls = isCentoidForm ? 3 : 4;
    let spawned = 0;
    for (let r = 0; r < rolls; r++) {
      if (Math.random() < 0.10) {
        game.midWaveSpawns.push({
          timer: 3.0 + spawned * 2.2 + Math.random() * 1.6,
          type: 'ALPHA_CENTOID'
        });
        spawned++;
      }
    }
  }

  // 2b) Master Centophage (Sec 08+ in Normal; unlocked immediately in Hard Mode via HARD_MODE_MAX_UNLOCK_SECTOR!)
  const isCentophageForm = CENTOPHAGE_FORMATIONS.includes(style) || style === 'BROOD_FEAST';
  if (!isCentophageForm && secForUnlocks >= CENTOPHAGE_START_SECTOR && Math.random() < (isCentoidForm ? 0.20 : 0.12)) {
    game.midWaveSpawns.push({
      timer: 4.0 + Math.random() * 2.0,
      type: 'CENTOPHAGE'
    });
  }

  // 3) Pulsar (Sec 07+): 20% chance (roll 5x -> 0-5) mid-fight in formations NOT featuring Pulsars
  if (!isPulsarForm && secForUnlocks >= PULSAR_START_SECTOR) {
    let spawned = 0;
    for (let r = 0; r < 5; r++) {
      if (Math.random() < 0.20) {
        game.midWaveSpawns.push({
          timer: 2.5 + spawned * 1.55 + Math.random() * 1.2,
          type: 'PULSAR'
        });
        spawned++;
      }
    }
  }

  // 4) Ghost Process (Sec 10+ / Hard Mode H01+): 0-2 floating glitch skulls per wave (skips duplicates on formations with Ghosts)
  if (!GHOST_FORMATIONS.includes(style) && style !== 'SWARM_LOCKDOWN' && secForUnlocks >= GHOST_PROCESS_START_SECTOR) {
    let spawned = 0;
    const chance = effSec === GHOST_PROCESS_START_SECTOR ? 0.50 : 0.28;
    for (let r = 0; r < 2; r++) {
      if (Math.random() < chance) {
        game.midWaveSpawns.push({
          timer: 2.8 + spawned * 3.8 + Math.random() * 1.8,
          type: 'GHOST_PROCESS'
        });
        spawned++;
      }
    }
  }

  game.midWaveSpawns.sort((a, b) => a.timer - b.timer);
}

function getSectorDebutFormations(effSec, isFullWave = false) {
  if (effSec === POLYMORPH_START_SECTOR) return BREACH_FORMATIONS;        // Sec 03: Botnets & Solo Polymorph
  if (effSec === CENTOID_START_SECTOR) return [...CENTOID_FORMATIONS, ...BIT_BUG_EARLY_FORMATIONS]; // Sec 04: Centoids & Cipher Matrix (Bit Bug)
  if (effSec === MIRAI_LEGION_START_SECTOR) return [...MIRAI_FORMATIONS, ...WRAITH_FORMATIONS]; // Sec 05: Mirai Legion & Wraith
  if (effSec === SENTRY_START_SECTOR) return SENTRY_FORMATIONS;           // Sec 06: Sentries + Master Enforcers
  if (effSec === PULSAR_START_SECTOR) return PULSAR_FORMATIONS;           // Sec 07: Pulsars (+ Super Centoid on W4)
  if (effSec === CENTOPHAGE_START_SECTOR) {
    return isFullWave ? CENTOPHAGE_FORMATIONS : CENTOPHAGE_BUILDUP_FORMATIONS; // Sec 08: Phage Overflow on Wave 4 only!
  }
  if (effSec === METAMORPH_START_SECTOR) {
    return isFullWave
      ? [...METAMORPH_FORMATIONS, 'SYNDICATE_APEX_CITADEL', 'SYNDICATE_AEGIS_BASTION', 'SYNDICATE_VANGUARD_TRAP']
      : METAMORPH_FORMATIONS;                                             // Sec 09: Metamorph
  }
  if (effSec === GHOST_PROCESS_START_SECTOR) return [...GHOST_FORMATIONS, 'SWARM_LOCKDOWN']; // Sec 10: Ghost Formations + Swarm Lockdown (Bit Bug w/ Ghost secondary)
  return null;
}

export function prepareStandardWave(game, waveNum) {
  const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;
  const secForUnlocks = game.hardMode ? Math.max(effSec, HARD_MODE_MAX_UNLOCK_SECTOR) : effSec;
  game.sectorWave = waveNum;
  game.waveQueue = [];
  game.waveSpawnTimer = 0;
  game.formationClock = 0;

  // Build eligible formation pool by sector unlocks (Hard Mode unlocks all up to HARD_MODE_MAX_UNLOCK_SECTOR!)
  const fullFormation = !!game.hardMode || waveNum >= STANDARD_WAVES_PER_SECTOR;
  const pool = [...BASE_FORMATION_STYLES];
  if (game.hardMode || secForUnlocks >= 2 || waveNum >= SPOOF_START_WAVE) pool.push('MIRAGE_SWEEP');
  if (game.hardMode || secForUnlocks >= 2 || waveNum >= LANCER_START_WAVE) pool.push('LANCER_SPEARHEAD');
  if (secForUnlocks >= POLYMORPH_START_SECTOR) pool.push(...BREACH_FORMATIONS);
  if (secForUnlocks >= CENTOID_START_SECTOR) pool.push(...CENTOID_FORMATIONS);
  if (secForUnlocks >= BIT_BUG_START_SECTOR) pool.push(...BIT_BUG_EARLY_FORMATIONS);
  if (secForUnlocks >= MIRAI_LEGION_START_SECTOR) pool.push(...MIRAI_FORMATIONS);
  if (secForUnlocks >= WRAITH_START_SECTOR) pool.push(...WRAITH_FORMATIONS);
  if (secForUnlocks >= SENTRY_START_SECTOR) pool.push(...SENTRY_FORMATIONS);
  if (secForUnlocks >= PULSAR_START_SECTOR) pool.push(...PULSAR_FORMATIONS);
  if (secForUnlocks >= CENTOPHAGE_START_SECTOR) {
    pool.push(...((game.hardMode || fullFormation) ? CENTOPHAGE_FORMATIONS : CENTOPHAGE_BUILDUP_FORMATIONS));
  }
  if (secForUnlocks >= METAMORPH_START_SECTOR) pool.push(...METAMORPH_FORMATIONS);
  if (game.hardMode || (fullFormation && secForUnlocks >= METAMORPH_START_SECTOR)) {
    pool.push(...MALWARE_SYNDICATE_FORMATIONS);
  }
  if (game.hardMode || secForUnlocks >= GHOST_PROCESS_START_SECTOR) {
    pool.push(...GHOST_FORMATIONS, 'SWARM_LOCKDOWN');
  }

  // Normal Mode Unlock-Sector Pacing:
  // - Waves 1-3: feature the sector's newly unlocked mob formation on 1-2 buildup waves (never all 3!)
  // - Wave 4 (Full Formation): ALWAYS showcases the sector's newly unlocked mob formation at full strength!
  let activePool = pool;
  if (!game.hardMode) {
    const debutPool = getSectorDebutFormations(effSec, fullFormation);
    if (debutPool && debutPool.length > 0) {
      if (waveNum >= STANDARD_WAVES_PER_SECTOR) {
        activePool = debutPool;
      } else if (game.sectorFeatureWaves && game.sectorFeatureWaves.has(waveNum)) {
        activePool = debutPool;
      } else {
        const nonDebut = pool.filter(f => !debutPool.includes(f));
        if (nonDebut.length > 0) activePool = nonDebut;
      }
    }
  }

  // Normal Mode Sector 01 milestone waves showcase Spoof (Wave 2) and Lancer (Wave 3) clearly
  if (!game.hardMode && effSec === 1) {
    if (waveNum === SPOOF_START_WAVE) activePool = ['MIRAGE_SWEEP'];
    else if (waveNum === LANCER_START_WAVE) activePool = ['LANCER_SPEARHEAD'];
  }

  // Fresh formation geometry and sway mode every wave!
  game.formationStyle = pickDifferent(activePool, game.lastFormationStyle);
  game.lastFormationStyle = game.formationStyle;
  game.swayMode = pickDifferent(SWAY_MODES, game.swayMode);

  // 20% floating capsule roll every standard wave once unlocked
  rollFloatingCapsuleForWave(game, effSec, waveNum);

  // Elite Enforcers (non-Masters) have a 10% chance per wave to abduct (max 1 per wave)
  game.waveEliteAbductionQueued = Math.random() < ELITE_ABDUCTION_CHANCE;
  game.waveEliteAbductionUsed = false;

  // Present Master Enforcers roll a 10% chance per wave for 1 Master to abduct
  // (defers until after user respawns & invincibility blinking stops if another Enforcer abducts!)
  game.waveMasterAbductionQueued = Math.random() < MASTER_ABDUCTION_CHANCE;
  game.waveMasterAbductionUsed = false;
  game.masterAbductionWaitRespawn = false;
  game.masterAbductionSawDeath = false;

  // Schedule mid-wave Centoid / Alpha Centoid / Pulsar / Botnet / Polymorph / Mirai Legion spawns
  scheduleMidWaveSpawns(game, effSec, game.formationStyle, fullFormation);

  buildStandardWaveQueue(game, effSec, waveNum);
}

export function beginSector(game, num) {
  game.sector = num;
  game.isChallengeStage = false;
  game.challengeNum = 0;
  game.challengeSubRound = 0;
  game.challengeExtraRounds = 0;
  game.challengeSerpentTimer = 0;
  game.challengeSerpentMax = 0;
  game.challengeSerpentEscaping = false;
  game.sectorWave = 1;
  game.sectorTotalWaves = STANDARD_WAVES_PER_SECTOR;

  const effSec = game.getEffectiveSector ? game.getEffectiveSector() : num;
  game.enemies = [];
  game.enemyBullets = [];
  game.wraithBlades = [];
  game.deflectedProjectiles = [];
  game.enforcerWings = [];
  game.threadTrails = [];
  if (game.centoidChains) game.centoidChains.clear();
  if (game.miraiLegions) game.miraiLegions.clear();
  game.zeroDayBolts = [];
  game.virusBullets = [];
  game.electroBalls = [];
  game.pulsarSparks = [];
  game.midWaveSpawns = [];
  // NOTE: game.capsules & game.pendingCapsuleDrops intentionally PERSIST across sector transitions!
  game.activeBeamBoss = null;
  game.sectorTractorCount = 0;
  game.masterDiveVolleyBudget = MASTER_DIVE_VOLLEY_CAP;
  game.currentSectorTime = 0;
  game.tractorTimer = TRACTOR_INITIAL_DELAY + Math.random() * 4.0;
  game.redLaserActive = false;
  game.redLaserPulseTimer = 0;
  game.activeLaserBeams = [];
  game.synth.stopTractorBeam();

  game.postChallengeAbductionPending = false;
  if (game.justFinishedChallenge) {
    game.justFinishedChallenge = false;
    // After each Challenge stage, an existing V1 Enforcer has an 80% chance to abduct
    if (Math.random() < TRACTOR_POST_CHALLENGE_CHANCE) {
      game.postChallengeAbductionPending = true;
    }
  }

  // Normal Mode Unlock-Sector Pacing: choose 1 or 2 buildup waves out of Waves 1-3 (never 0, never all 3)
  // to tease the sector's newly unlocked enemy formation before Wave 4's guaranteed Full Formation!
  game.sectorFeatureWaves = new Set();
  if (!game.hardMode && getSectorDebutFormations(effSec, false)) {
    const buildupChoices = shuffleArray([1, 2, 3]);
    const featureCount = Math.random() < 0.5 ? 1 : 2;
    for (let i = 0; i < featureCount; i++) {
      game.sectorFeatureWaves.add(buildupChoices[i]);
    }
  }

  prepareStandardWave(game, 1);

  const fmtLabel = game.formationStyle.replaceAll('_', ' ');
  game.sectorPhase = 'BANNER';
  game.phaseTimer = 1.9;
  game.bannerTitle = game.sandboxTrainingRound
    ? `TRAINING // ${game.hardMode ? 'HARD ' : ''}SEC ${String(num).padStart(2, '0')}`
    : (game.hardMode
      ? `HARD // SECTOR ${String(num).padStart(2, '0')}`
      : `SECTOR ${String(num).padStart(2, '0')}`);
  game.bannerSub = game.hardMode
    ? (num === 1
      ? 'ALL MOBS & CAPSULES LIVE // FULL MASTERS'
      : `MASTER FLEET // ${fmtLabel}`)
    : (effSec === 1
      ? 'V1 ENFORCER PATROL INBOUND'
      : (effSec === ELITE_FLUX_START_SECTOR
        ? 'ELITE ENFORCER [FLUX] & CYAN CAPSULES INBOUND'
        : (effSec === ELITE_NULL_START_SECTOR
          ? 'ELITE ENFORCER [NULL] & RED CAPSULES ONLINE'
          : (effSec === 4
            ? 'CENTOIDS & PURPLE ARC WAVE ONLINE'
            : (effSec === MASTER_START_SECTOR
              ? 'MASTERS, SENTRIES & FORCEFIELD ONLINE'
              : (effSec === PULSAR_START_SECTOR
                ? 'PULSARS, SUPER CENTOIDS & NEW CAPSULES ONLINE'
                : (effSec === CENTOPHAGE_START_SECTOR
                  ? 'WARNING: CENTOPHAGES & PLASMA RINGS ONLINE'
                  : (effSec === METAMORPH_START_SECTOR
                    ? 'WARNING: METAMORPHS & PULSE BEACONS ONLINE'
                    : (effSec > MASTER_START_SECTOR
                      ? `MASTER FLEET // ${fmtLabel}`
                      : `FLEET FORMATION: ${fmtLabel}`)))))))));
  game.bannerColor = (game.hardMode || effSec >= MASTER_START_SECTOR)
    ? COLORS.nullRed
    : (effSec === ELITE_NULL_START_SECTOR ? COLORS.nullRed : (effSec === 4 ? COLORS.purple : COLORS.cyan));
  game.bannerNote = '';
  game.bannerNoteColor = null;

  game.synth.playSectorStart(false);
  game.updateHUD();
}

export function beginChallengeStage(game, challengeNum) {
  game.isChallengeStage = true;
  game.challengeNum = challengeNum;
  const effChallenge = game.getEffectiveChallengeNum ? game.getEffectiveChallengeNum() : challengeNum;

  game.enemies = [];
  game.enemyBullets = [];
  game.wraithBlades = [];
  game.deflectedProjectiles = [];
  game.enforcerWings = [];
  game.threadTrails = [];
  if (game.centoidChains) game.centoidChains.clear();
  if (game.miraiLegions) game.miraiLegions.clear();
  game.zeroDayBolts = [];
  game.virusBullets = [];
  game.electroBalls = [];
  game.pulsarSparks = [];
  game.midWaveSpawns = [];
  // Active capsules persist across sector <-> challenge transitions!
  game.floatingCapsulePlan = null;
  game.activeBeamBoss = null;
  game.postChallengeAbductionPending = false;
  game.redLaserActive = false;
  game.redLaserPulseTimer = 0;
  game.activeLaserBeams = [];
  game.synth.stopTractorBeam();
  game.waveQueue = [];
  game.waveSpawnTimer = 0;
  game.formationClock = 0;

  game.challengeHits = 0;
  game.challengeTotal = 0;
  game.challengeRegHits = 0;
  game.challengeRegTotal = 0;
  game.challengeRegMastersSpawned = 0;
  game.challengeRegMastersKilled = 0;
  game.challengeExtraHits = 0;
  game.challengeExtraTotal = 0;
  game.challengeExtraMastersSpawned = 0;
  game.challengeExtraMastersKilled = 0;
  game.challengeRewardedRoots = new Set();
  game.challengeInExtra = false;
  game.challengeSubRound = 0;
  game.masterDiveVolleyBudget = MASTER_DIVE_VOLLEY_CAP;
  game.currentChallengeTime = 0;
  game.challengeExtraRounds = effChallenge >= 4
    ? 3
    : (effChallenge >= CHALLENGE_EXTRA_ROUND_START ? 2 : 0);

  game.sectorPhase = 'BANNER';
  game.phaseTimer = 1.9;
  game.bannerTitle = game.hardMode
    ? `HARD STREAM // H-CH.${String(challengeNum).padStart(2, '0')}`
    : `DATA STREAM // CH.${String(challengeNum).padStart(2, '0')}`;
  game.bannerSub = effChallenge >= 4
    ? 'OVERDRIVE: 3 GUARDED MASTERS + 3 EXTRA ROUNDS'
    : (effChallenge >= CHALLENGE_MASTER_START
      ? 'CRITICAL: GUARDED MASTER ENFORCERS + 2 EXTRA ROUNDS'
      : (effChallenge >= CHALLENGE_EXTRA_ROUND_START
        ? 'GAUNTLET ALERT: ELITE RAIDERS + 2 EXTRA ROUNDS'
        : `BONUS STAGE // DATA STREAM 0${challengeNum}`));
  game.bannerColor = effChallenge >= CHALLENGE_MASTER_START
    ? COLORS.nullRed
    : (effChallenge >= CHALLENGE_EXTRA_ROUND_START ? COLORS.purpleBright : COLORS.gold);
  game.bannerNote = '';
  game.bannerNoteColor = null;

  buildChallengeWaveQueue(game, effChallenge);
  game.synth.playSectorStart(true);
  game.updateHUD();
}

const TOP_ROW_XS = {
  4: [96, 192, 288, 384],
  5: [74, 157, 240, 323, 406],
  6: [54, 130, 204, 276, 350, 426]
};

export function buildTopRowConfig(sec, waveNum = 4, hardMode = false) {
  const randElite = () => (Math.random() < 0.5 ? 'FLUX_ENFORCER' : 'NULL_ENFORCER');
  const randMaster = () => (Math.random() < 0.5 ? 'MASTER_FLUX_ENFORCER' : 'MASTER_NULL_ENFORCER');
  let types;

  if (hardMode) {
    // Hard Mode (Option A): Masters front-and-center first, then Elites gradually join across Hard Sectors (capped at 5 slots max!)
    if (sec <= MASTER_START_SECTOR) {
      // H01 (eff. Sec 06): 2 Masters + 2 Classics (4 spacious slots)
      types = ['MASTER_FLUX_ENFORCER', 'MASTER_NULL_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER'];
    } else if (sec === MASTER_START_SECTOR + 1) {
      // H02 (eff. Sec 07): 2 Masters + 1 random Elite + 2 Classics (5 slots)
      types = ['MASTER_FLUX_ENFORCER', 'MASTER_NULL_ENFORCER', randElite(), 'V1_ENFORCER', 'V1_ENFORCER'];
    } else {
      // H03+ (eff. Sec 08+): 2 Masters + 2 Elites + 1 Classic (5 slots max — clean spacing!)
      types = ['MASTER_FLUX_ENFORCER', 'MASTER_NULL_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER', 'V1_ENFORCER'];
    }
  } else if (sec < ELITE_FLUX_START_SECTOR) {
    // Sector 01: V1 Enforcers only
    types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER'];
  } else if (sec === ELITE_FLUX_START_SECTOR) {
    // Sector 02: Waves 1-2 Classic only; Wave 3 debuts 1 Elite Enforcer [Flux]; Wave 4 escalates to 2 Elite Enforcer [Flux]
    if (waveNum < ELITE_FLUX_START_WAVE) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER'];
    } else if (waveNum === ELITE_FLUX_START_WAVE) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER'];
    } else {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER', 'FLUX_ENFORCER'];
    }
  } else if (sec === ELITE_NULL_START_SECTOR) {
    // Sector 03: Elite Enforcer [Null] debuts; escalates across Waves 1 -> 4
    if (waveNum === 1) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', 'NULL_ENFORCER'];
    } else if (waveNum === 2 || waveNum === 3) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER'];
    } else {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER', 'NULL_ENFORCER'];
    }
  } else if (sec === 4) {
    // Sector 04: Purple Capsules online; balanced Flux & Null escalation across Waves 1 -> 4
    if (waveNum === 1) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', randElite()];
    } else if (waveNum === 2) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER'];
    } else if (waveNum === 3) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER', randElite()];
    } else {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER', randElite()];
    }
  } else if (sec < MASTER_START_SECTOR) {
    // Sector 05: Heavy Elite escalation (1 -> 2 -> 3 -> 4 Elites)
    if (waveNum === 1) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', randElite()];
    } else if (waveNum === 2) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER'];
    } else if (waveNum === 3) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER', randElite()];
    } else {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER', 'NULL_ENFORCER'];
    }
  } else {
    // Sector 06+: Master Enforcers escalate across Waves 1 -> 4 (capped at 5 clean slots!)
    if (waveNum === 1) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER'];
    } else if (waveNum === 2) {
      types = ['V1_ENFORCER', 'V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER', randMaster()];
    } else if (waveNum === 3) {
      types = sec >= 8
        ? ['V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER', 'MASTER_FLUX_ENFORCER', 'MASTER_NULL_ENFORCER']
        : ['V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER', randElite(), randMaster()];
    } else {
      types = ['V1_ENFORCER', 'FLUX_ENFORCER', 'NULL_ENFORCER', 'MASTER_FLUX_ENFORCER', 'MASTER_NULL_ENFORCER'];
    }
  }

  // Randomize left-to-right Enforcer placement every wave so Flux/Null never lock into a fixed order!
  return {
    types: shuffleArray(types),
    xs: TOP_ROW_XS[types.length] || TOP_ROW_XS[6]
  };
}

function shapeSlotPosition(style, x, y, rowIdx, colIdx, rowLen) {
  const norm = rowLen > 1 ? (colIdx / (rowLen - 1)) * 2 - 1 : 0; // -1..1
  const absN = Math.abs(norm);

  if (style === 'CHEVRON') {
    return { x, y: y + (1 - absN) * 32 - 12 };
  }
  if (style === 'TWIN_FLANKS') {
    const push = norm === 0 ? 0 : Math.sign(norm) * 26;
    return { x: clamp(x + push, 44, LOGICAL_W - 44), y: y + (absN < 0.35 ? -16 : 8) };
  }
  if (style === 'DIAMOND') {
    const squeeze = rowIdx === 0 || rowIdx === 4 ? 0.78 : (rowIdx === 2 ? 1.06 : 0.92);
    const cx = LOGICAL_W * 0.5;
    return { x: clamp(cx + (x - cx) * squeeze, 44, LOGICAL_W - 44), y: y + absN * 18 - 8 };
  }
  if (style === 'ARCH') {
    return { x, y: y + absN * absN * 34 - 10 };
  }
  return { x, y };
}

function appendEntryCubic(out, p0, p1, p2, p3, steps = 16) {
  const curve = [p0, p1, p2, p3];
  for (let i = out.length ? 1 : 0; i <= steps; i++) {
    out.push(evalCubic(curve, i / steps));
  }
}

function appendEntryArc(out, cx, cy, rx, ry, a0, a1, steps = 28) {
  for (let i = out.length ? 1 : 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * (i / steps);
    out.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
}

// Constant arc-length resampling -> smooth, uniform classic Galaga arcade speed along loops & spirals
function resampleEntryUniform(raw, n = 72) {
  if (!raw || raw.length < 2) return raw;
  const dists = [0];
  let total = 0;
  for (let i = 1; i < raw.length; i++) {
    total += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
    dists.push(total);
  }
  if (total < 1) return raw;
  const res = [];
  let j = 0;
  for (let k = 0; k <= n; k++) {
    const target = (k / n) * total;
    while (j < dists.length - 2 && dists[j + 1] < target) j++;
    const segLen = Math.max(0.0001, dists[j + 1] - dists[j]);
    const frac = (target - dists[j]) / segLen;
    res.push({
      x: raw[j].x + (raw[j + 1].x - raw[j].x) * frac,
      y: raw[j].y + (raw[j + 1].y - raw[j].y) * frac
    });
  }
  return res;
}

function sampleEntryPath(pts, t) {
  const u = clamp(t, 0, 1);
  const f = u * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(f));
  const frac = f - i;
  const a = pts[i];
  const b = pts[i + 1];
  const x = a.x + (b.x - a.x) * frac;
  const y = a.y + (b.y - a.y) * frac;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const angle = Math.atan2(dy, dx) - Math.PI * 0.5;
  return { x, y, angle };
}

function smoothPeelToHome(raw, hx, hy) {
  const last = raw[raw.length - 1];
  const prev = raw[Math.max(0, raw.length - 2)];
  const dx = last.x - prev.x;
  const dy = last.y - prev.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const tx = dx / len;
  const ty = dy / len;
  const dist = Math.hypot(hx - last.x, hy - last.y);
  const handle = Math.min(95, dist * 0.42);
  appendEntryCubic(
    raw,
    last,
    { x: last.x + tx * handle, y: last.y + ty * handle },
    { x: hx, y: hy + 48 },
    { x: hx, y: hy },
    16
  );
  return resampleEntryUniform(raw, 72);
}

function buildChoreoEntryQueue(entryPattern, regularSlots, entryDur) {
  const cx = LOGICAL_W * 0.5;
  const speedScale = clamp(entryDur / 1.4, 0.80, 1.05);
  const queue = [];

  const pushEntry = (slot, delay, dur, pts) => {
    queue.push({
      delay,
      type: slot.type,
      homeX: slot.homeX,
      homeY: slot.homeY,
      rowIdx: slot.rowIdx,
      path: null,
      entryPoints: pts,
      pathDur: Math.max(1.05, dur * speedScale),
      challenge: false,
      challengeElite: false
    });
  };

  if (entryPattern === 'GALAGA_TWIN_LOOP') {
    // 1. Classic Galaga Twin-Loop: Twin top-center split + Bottom-Left 360° loop + Bottom-Right 360° loop + Top twin cross-arcs
    const makeTopSplit = (side) => {
      const raw = [];
      appendEntryCubic(
        raw,
        { x: cx + side * 20, y: -28 },
        { x: cx + side * 24, y: 210 },
        { x: cx + side * 180, y: 390 },
        { x: cx + side * 195, y: 255 },
        24
      );
      return raw;
    };
    const makeCornerLoop = (side) => {
      const raw = [];
      const lcx = side < 0 ? 185 : 295;
      const lcy = 345;
      const r = 74;
      const startX = side < 0 ? -28 : LOGICAL_W + 28;
      appendEntryCubic(
        raw,
        { x: startX, y: 455 },
        { x: side < 0 ? 75 : LOGICAL_W - 75, y: 445 },
        { x: lcx - side * 10, y: lcy + r + 10 },
        { x: lcx, y: lcy + r },
        14
      );
      if (side < 0) {
        appendEntryArc(raw, lcx, lcy, r, r, Math.PI * 0.5, Math.PI * 0.5 - Math.PI * 2.15, 34);
      } else {
        appendEntryArc(raw, lcx, lcy, r, r, Math.PI * 0.5, Math.PI * 0.5 + Math.PI * 2.15, 34);
      }
      return raw;
    };
    const makeTopArc = (side) => {
      const raw = [];
      appendEntryCubic(
        raw,
        { x: side < 0 ? -24 : LOGICAL_W + 24, y: 65 },
        { x: cx - side * 90, y: 240 },
        { x: cx - side * 145, y: 375 },
        { x: cx + side * 40, y: 310 },
        22
      );
      return raw;
    };

    const sq1L = [];
    const sq1R = [];
    const rest = [];
    for (const s of regularSlots) {
      if (s.rowIdx === 0 || s.type.endsWith('_ENFORCER') || s.type === 'PULSAR' || s.type === 'POLYMORPH' || s.type === 'METAMORPH') {
        if (s.homeX < cx) sq1L.push(s);
        else sq1R.push(s);
      } else {
        rest.push(s);
      }
    }
    // Pull 1 inner interceptor per side into the opening twin-split if top row is sparse
    rest.sort((a, b) => Math.abs(a.homeX - cx) - Math.abs(b.homeX - cx) || a.homeY - b.homeY);
    while (sq1L.length < 3 && rest.some(s => s.homeX < cx)) {
      const idx = rest.findIndex(s => s.homeX < cx);
      if (idx < 0) break;
      sq1L.push(rest.splice(idx, 1)[0]);
    }
    while (sq1R.length < 3 && rest.some(s => s.homeX >= cx)) {
      const idx = rest.findIndex(s => s.homeX >= cx);
      if (idx < 0) break;
      sq1R.push(rest.splice(idx, 1)[0]);
    }

    // Reserve up to 4 center-front ships for the finale twin upper cross-arcs
    rest.sort((a, b) => b.homeY - a.homeY || Math.abs(a.homeX - cx) - Math.abs(b.homeX - cx));
    const sq4L = [];
    const sq4R = [];
    const loopPool = [];
    for (const s of rest) {
      if (Math.abs(s.homeX - cx) <= 105 && s.homeX < cx && sq4L.length < 2) {
        sq4L.push(s);
      } else if (Math.abs(s.homeX - cx) <= 105 && s.homeX >= cx && sq4R.length < 2) {
        sq4R.push(s);
      } else {
        loopPool.push(s);
      }
    }
    const sq2 = loopPool.filter(s => s.homeX < cx).sort((a, b) => a.homeY - b.homeY || a.homeX - b.homeX);
    const sq3 = loopPool.filter(s => s.homeX >= cx).sort((a, b) => a.homeY - b.homeY || b.homeX - a.homeX);

    const step1 = Math.min(0.14, 0.72 / Math.max(1, Math.max(sq1L.length, sq1R.length)));
    const step2 = Math.min(0.13, 1.05 / Math.max(1, sq2.length));
    const step3 = Math.min(0.13, 1.05 / Math.max(1, sq3.length));
    sq1L.forEach((s, i) => pushEntry(s, 0.08 + i * step1, 1.85, smoothPeelToHome(makeTopSplit(-1), s.homeX, s.homeY)));
    sq1R.forEach((s, i) => pushEntry(s, 0.08 + i * step1, 1.85, smoothPeelToHome(makeTopSplit(1), s.homeX, s.homeY)));
    sq2.forEach((s, i) => pushEntry(s, 0.92 + i * step2, 2.15, smoothPeelToHome(makeCornerLoop(-1), s.homeX, s.homeY)));
    sq3.forEach((s, i) => pushEntry(s, 1.65 + i * step3, 2.15, smoothPeelToHome(makeCornerLoop(1), s.homeX, s.homeY)));
    sq4L.forEach((s, i) => pushEntry(s, 2.38 + i * 0.14, 1.70, smoothPeelToHome(makeTopArc(-1), s.homeX, s.homeY)));
    sq4R.forEach((s, i) => pushEntry(s, 2.38 + i * 0.14, 1.70, smoothPeelToHome(makeTopArc(1), s.homeX, s.homeY)));
    return queue;
  }

  if (entryPattern === 'DOUBLE_HELIX_FIG8') {
    // 2. Double-Helix Figure-8: Twin mirrored ∞ Lissajous infinity ribbons + Center Enforcer corkscrew
    const makeFig8 = (side) => {
      const raw = [];
      const cy = 325;
      const rx = 188;
      const ry = 92;
      const entryX = side < 0 ? -28 : LOGICAL_W + 28;
      appendEntryCubic(
        raw,
        { x: entryX, y: 95 },
        { x: side < 0 ? 75 : LOGICAL_W - 75, y: 175 },
        { x: cx + side * rx * 0.72, y: cy - ry * 1.05 },
        { x: cx + side * rx * 0.5, y: cy - ry * 0.85 },
        14
      );
      const steps = 54;
      const u0 = Math.PI * 0.17;
      const u1 = u0 + Math.PI * 1.92;
      for (let k = 1; k <= steps; k++) {
        const u = u0 + (u1 - u0) * (k / steps);
        raw.push({
          x: cx + side * rx * Math.sin(u),
          y: cy - ry * Math.sin(2 * u)
        });
      }
      return raw;
    };
    const makeSpineHelix = (side) => {
      const raw = [];
      for (let k = 0; k <= 34; k++) {
        const p = k / 34;
        raw.push({
          x: cx + side * Math.sin(p * Math.PI * 3.0) * (35 + p * 85),
          y: -24 + p * 340
        });
      }
      return raw;
    };

    const topL = [];
    const topR = [];
    const bodyL = [];
    const bodyR = [];
    for (const s of regularSlots) {
      if (s.rowIdx === 0 || s.type.endsWith('_ENFORCER')) {
        if (s.homeX < cx) topL.push(s);
        else topR.push(s);
      } else {
        if (s.homeX < cx) bodyL.push(s);
        else bodyR.push(s);
      }
    }
    bodyL.sort((a, b) => a.homeY - b.homeY || a.homeX - b.homeX);
    bodyR.sort((a, b) => a.homeY - b.homeY || b.homeX - a.homeX);
    const bodyStep = Math.min(0.15, 1.55 / Math.max(1, Math.max(bodyL.length, bodyR.length)));
    bodyL.forEach((s, i) => pushEntry(s, 0.08 + i * bodyStep, 2.50, smoothPeelToHome(makeFig8(-1), s.homeX, s.homeY)));
    bodyR.forEach((s, i) => pushEntry(s, 0.08 + i * bodyStep, 2.50, smoothPeelToHome(makeFig8(1), s.homeX, s.homeY)));
    topL.forEach((s, i) => pushEntry(s, 1.35 + i * 0.16, 1.90, smoothPeelToHome(makeSpineHelix(-1), s.homeX, s.homeY)));
    topR.forEach((s, i) => pushEntry(s, 1.35 + i * 0.16, 1.90, smoothPeelToHome(makeSpineHelix(1), s.homeX, s.homeY)));
    return queue;
  }

  if (entryPattern === 'FOUR_CORNER_PINWHEEL') {
    // 3. Four-Corner Pinwheel Vortex: 4 symmetric offscreen corner arms (rotated +31.5° CW & lifted
    //    well clear of the fighter spawn / dodge zone) -> shared orbital ring -> centrifugal peel-off
    const cy = 252;
    const rx = 118;
    const ry = 88;
    const cwTurn = 0.55; // Rotates intake arms clockwise so all 4 enter cleanly from the 4 corners, far above player spawn!
    const armAngles = [
      -Math.PI * 0.75 + cwTurn,
      -Math.PI * 0.25 + cwTurn,
      Math.PI * 0.25 + cwTurn,
      Math.PI * 0.75 + cwTurn
    ];
    const makeArmPath = (armIdx, hx, hy) => {
      const a0 = armAngles[armIdx];
      const raw = [];
      const startRX = 390;
      const startRY = 285;
      const enterSteps = 18;
      for (let k = 0; k <= enterSteps; k++) {
        const u = k / enterSteps;
        const rX = startRX + (rx - startRX) * (1 - Math.pow(1 - u, 2));
        const rY = startRY + (ry - startRY) * (1 - Math.pow(1 - u, 2));
        const ang = a0 - cwTurn + u * cwTurn;
        raw.push({ x: cx + Math.cos(ang) * rX, y: cy + Math.sin(ang) * rY });
      }
      const targetAng = Math.atan2(hy - cy, hx - cx);
      let sweep = targetAng - a0;
      while (sweep < Math.PI * 1.15) sweep += Math.PI * 2;
      if (sweep > Math.PI * 2.15) sweep -= Math.PI * 0.5;
      appendEntryArc(raw, cx, cy, rx, ry, a0, a0 + sweep, 44);
      return raw;
    };

    const arms = [[], [], [], []];
    regularSlots.forEach((s, idx) => arms[idx % 4].push(s));
    const maxArm = Math.max(1, ...arms.map(a => a.length));
    const armStep = Math.min(0.20, 1.45 / maxArm);
    arms.forEach((group, armIdx) => {
      group.forEach((s, i) => {
        pushEntry(s, 0.10 + i * armStep, 2.30, smoothPeelToHome(makeArmPath(armIdx, s.homeX, s.homeY), s.homeX, s.homeY));
      });
    });
    return queue;
  }

  // 4. SCISSOR_WATERFALL: 4-column straight vertical waterfall drop -> 90° outward wall snap + low-altitude twin X-scissor sweep
  const makeWaterfall = (colX, side) => {
    const raw = [];
    for (let k = 0; k <= 14; k++) {
      raw.push({ x: colX, y: -26 + (346 * k) / 14 });
    }
    const wallX = side < 0 ? 44 : LOGICAL_W - 44;
    appendEntryCubic(
      raw,
      { x: colX, y: 320 },
      { x: colX, y: 365 },
      { x: wallX, y: 365 },
      { x: wallX, y: 300 },
      14
    );
    appendEntryCubic(
      raw,
      { x: wallX, y: 300 },
      { x: wallX, y: 185 },
      { x: wallX, y: 125 },
      { x: wallX + (side < 0 ? 35 : -35), y: 95 },
      12
    );
    return raw;
  };
  const makeScissor = (side) => {
    const raw = [];
    const sx = side < 0 ? -28 : LOGICAL_W + 28;
    const farX = side < 0 ? LOGICAL_W - 46 : 46;
    appendEntryCubic(
      raw,
      { x: sx, y: 458 },
      { x: cx, y: 410 },
      { x: farX, y: 365 },
      { x: farX, y: 265 },
      24
    );
    appendEntryCubic(
      raw,
      { x: farX, y: 265 },
      { x: farX, y: 185 },
      { x: farX - side * 55, y: 155 },
      { x: cx + side * 65, y: 195 },
      14
    );
    return raw;
  };

  const wfCols = [132, 204, 276, 348];
  const wfBuckets = [[], [], [], []];
  const scL = [];
  const scR = [];
  for (const s of regularSlots) {
    if (s.type === 'DRONE' || s.rowIdx >= 3) {
      if (s.homeX < cx) scL.push(s);
      else scR.push(s);
    } else {
      let bestCol = 0;
      let bestDist = Infinity;
      for (let c = 0; c < wfCols.length; c++) {
        const d = Math.abs(s.homeX - wfCols[c]);
        if (d < bestDist) { bestDist = d; bestCol = c; }
      }
      wfBuckets[bestCol].push(s);
    }
  }
  const maxWf = Math.max(1, ...wfBuckets.map(b => b.length));
  const wfStep = Math.min(0.16, 0.96 / maxWf);
  wfBuckets.forEach((list, cIdx) => {
    const side = cIdx < 2 ? -1 : 1;
    list.sort((a, b) => a.homeY - b.homeY);
    list.forEach((s, i) => {
      pushEntry(s, 0.08 + i * wfStep, 1.85, smoothPeelToHome(makeWaterfall(wfCols[cIdx], side), s.homeX, s.homeY));
    });
  });

  scL.sort((a, b) => a.homeY - b.homeY || a.homeX - b.homeX);
  scR.sort((a, b) => a.homeY - b.homeY || b.homeX - a.homeX);
  const scStep = Math.min(0.13, 1.15 / Math.max(1, Math.max(scL.length, scR.length)));
  scL.forEach((s, i) => pushEntry(s, 1.25 + i * scStep, 1.85, smoothPeelToHome(makeScissor(-1), s.homeX, s.homeY)));
  scR.forEach((s, i) => pushEntry(s, 1.25 + i * scStep, 1.85, smoothPeelToHome(makeScissor(1), s.homeX, s.homeY)));
  return queue;
}

function buildEntryPath(entryPattern, squad, homeX, homeY) {
  const fromLeft = squad % 2 === 0;
  const sx = fromLeft ? -32 : LOGICAL_W + 32;

  if (entryPattern === 'SPIRAL') {
    return [
      { x: fromLeft ? 70 : LOGICAL_W - 70, y: -36 },
      { x: fromLeft ? LOGICAL_W - 45 : 45, y: 270 },
      { x: fromLeft ? 95 : LOGICAL_W - 95, y: 360 },
      { x: homeX, y: homeY }
    ];
  }
  if (entryPattern === 'TOP_DROP') {
    return [
      { x: clamp(homeX + (fromLeft ? -90 : 90), 36, LOGICAL_W - 36), y: -34 },
      { x: fromLeft ? 390 : 90, y: 245 },
      { x: fromLeft ? 110 : 370, y: 185 },
      { x: homeX, y: homeY }
    ];
  }
  if (entryPattern === 'PINCER') {
    return [
      { x: sx, y: 320 - squad * 34 },
      { x: fromLeft ? 190 : 290, y: 390 },
      { x: fromLeft ? 375 : 105, y: 175 },
      { x: homeX, y: homeY }
    ];
  }
  // CROSS (classic swoop)
  return [
    { x: sx, y: 120 + squad * 26 },
    { x: fromLeft ? 340 : 140, y: 315 },
    { x: fromLeft ? 120 : 360, y: 205 },
    { x: homeX, y: homeY }
  ];
}

function splitMirroredSquadGroups(regularSlots) {
  const byRow = new Map();
  for (const s of regularSlots) {
    const key = clamp(Math.round(s.rowIdx || 0), 0, 3);
    if (!byRow.has(key)) byRow.set(key, []);
    byRow.get(key).push(s);
  }
  const orderedKeys = [...byRow.keys()].sort((a, b) => a - b);
  let groups = orderedKeys.map(k => byRow.get(k));

  // If a formation packs everyone onto a single rowIdx, split by distinct Y bands instead
  if (groups.length < 2 && regularSlots.length >= 4) {
    const ys = [...new Set(regularSlots.map(s => Math.round(s.homeY / 28) * 28))].sort((a, b) => a - b);
    const bandCount = Math.min(3, Math.max(2, ys.length));
    const minY = Math.min(...regularSlots.map(s => s.homeY));
    const maxY = Math.max(...regularSlots.map(s => s.homeY));
    const span = Math.max(1, maxY - minY);
    const bands = Array.from({ length: bandCount }, () => []);
    for (const s of regularSlots) {
      const bi = Math.min(bandCount - 1, Math.floor(((s.homeY - minY) / span) * bandCount));
      bands[bi].push(s);
    }
    groups = bands.filter(b => b.length > 0);
  }
  return groups;
}

function buildMixedSquadEntryQueue(regularSlots, entryDur) {
  const cx = LOGICAL_W * 0.5;
  const groups = splitMirroredSquadGroups(regularSlots);
  const pool = [...SINGLE_ENTRY_PATTERNS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  const queue = [];
  groups.forEach((group, gIdx) => {
    const pat = pool[gIdx % pool.length];
    const beatOffset = 0.08 + gIdx * 0.62;
    const left = group.filter(s => s.homeX < cx - 3).sort((a, b) => a.homeX - b.homeX || a.homeY - b.homeY);
    const right = group.filter(s => s.homeX > cx + 3).sort((a, b) => b.homeX - a.homeX || a.homeY - b.homeY);
    const center = group.filter(s => Math.abs(s.homeX - cx) <= 3).sort((a, b) => a.homeY - b.homeY);
    const pairCount = Math.max(left.length, right.length);

    if (CHOREO_ENTRY_PATTERNS.has(pat)) {
      const mirrored = [];
      for (let p = 0; p < pairCount; p++) {
        if (left[p]) mirrored.push(left[p]);
        if (right[p]) mirrored.push(right[p]);
      }
      mirrored.push(...center);
      const sub = buildChoreoEntryQueue(pat, mirrored, entryDur);
      if (sub.length > 0) {
        let minD = Infinity;
        let maxD = -Infinity;
        for (const item of sub) {
          if (item.delay < minD) minD = item.delay;
          if (item.delay > maxD) maxD = item.delay;
        }
        const span = maxD - minD;
        const scale = span > 0.95 ? (0.95 / span) : 1;
        for (const item of sub) {
          item.delay = beatOffset + (item.delay - minD) * scale;
          queue.push(item);
        }
      }
    } else {
      const pushBasic = (slot, delay, isRight) => {
        const sideSquad = gIdx * 2 + (isRight ? 1 : 0);
        queue.push({
          delay,
          type: slot.type,
          homeX: slot.homeX,
          homeY: slot.homeY,
          rowIdx: slot.rowIdx,
          path: buildEntryPath(pat, sideSquad, slot.homeX, slot.homeY),
          pathDur: entryDur,
          challenge: false,
          challengeElite: false
        });
      };
      for (let p = 0; p < pairCount; p++) {
        const d = beatOffset + p * 0.11;
        if (left[p]) pushBasic(left[p], d, false);
        if (right[p]) pushBasic(right[p], d, true);
      }
      center.forEach((s, ci) => {
        pushBasic(s, beatOffset + (pairCount + ci) * 0.11, (gIdx + ci) % 2 === 1);
      });
    }
  });

  queue.sort((a, b) => a.delay - b.delay);
  return queue;
}

export function buildWaveEntryQueue(entryPattern, regularSlots, entryDur) {
  if (entryPattern === 'MIXED_SQUADS') {
    return buildMixedSquadEntryQueue(regularSlots, entryDur);
  }
  if (CHOREO_ENTRY_PATTERNS.has(entryPattern)) {
    return buildChoreoEntryQueue(entryPattern, regularSlots, entryDur);
  }
  return regularSlots.map((s, i) => ({
    delay: 0.20 + i * 0.09,
    type: s.type,
    homeX: s.homeX,
    homeY: s.homeY,
    rowIdx: s.rowIdx,
    path: buildEntryPath(entryPattern, s.squad, s.homeX, s.homeY),
    pathDur: entryDur,
    challenge: false,
    challengeElite: false
  }));
}

export function buildStandardWaveQueue(game, sec, waveNum = 4, opts = {}) {
  let slots = [];
  const centoidSpawns = [];
  const miraiSpawns = [];
  const style = opts.forcedStyle || game.formationStyle || 'PHALANX';
  const isSyndicateForm = MALWARE_SYNDICATE_FORMATIONS.includes(style);
  const isExactCustomForm = isSyndicateForm || style === 'PHAGE_OVERFLOW';
  const entryPattern = opts.forcedEntry
    ? opts.forcedEntry
    : (Math.random() < MIXED_ENTRY_CHANCE
      ? 'MIXED_SQUADS'
      : pickDifferent(SINGLE_ENTRY_PATTERNS, game.lastEntryPattern));
  if (entryPattern !== 'MIXED_SQUADS') {
    game.lastEntryPattern = entryPattern;
  }
  const fullFormation = !!game.hardMode || waveNum >= STANDARD_WAVES_PER_SECTOR || !!opts.fullFormation;
  const top = buildTopRowConfig(sec, waveNum, !!game.hardMode);
  const secForUnlocks = game.hardMode ? Math.max(sec, HARD_MODE_MAX_UNLOCK_SECTOR) : sec;
  const canAlpha = secForUnlocks >= ALPHA_CENTOID_START_SECTOR;

  if (isSyndicateForm) {
    // 5 Choreographed Malware Syndicate Full Formations (Hard Mode H01+ & Normal SEC 09+ Wave 4; random Mirai Legion patterns!)
    if (style === 'SYNDICATE_MIRAI_HIVE') {
      // Zero Enforcers: Top-center Offense Legion + twin Solo Polymorphs ringed by 5 Drones each + dual bottom Defense Legions
      miraiSpawns.push(
        { type: 'MIRAI_LEGION_OFFENSE', arch: 'OFFENSE', homeX: 240, homeY: 136, delay: 0.35, tightSway: true },
        { type: 'MIRAI_LEGION_DEFENSE', arch: 'DEFENSE', homeX: 126, homeY: 266, delay: 0.70, tightSway: true },
        { type: 'MIRAI_LEGION_DEFENSE', arch: 'DEFENSE', homeX: 354, homeY: 266, delay: 0.85, tightSway: true }
      );
      slots.push(
        { type: 'POLYMORPH', homeX: 96, homeY: 134, rowIdx: 0, squad: 0 },
        { type: 'POLYMORPH', homeX: 384, homeY: 134, rowIdx: 0, squad: 1 }
      );
      // 5 Drones symmetrically orbiting each Solo Polymorph (10 total)
      const leftDroneRing = [[64, 90], [134, 90], [44, 140], [146, 162], [78, 186]];
      leftDroneRing.forEach(([x, y], idx) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 1 + (idx % 2), squad: 2 });
        slots.push({ type: 'DRONE', homeX: LOGICAL_W - x, homeY: y, rowIdx: 1 + (idx % 2), squad: 3 });
      });
    } else if (style === 'SYNDICATE_APEX_CITADEL') {
      // Elite Flux/Null + 4 Botnet crown, Metamorph center flanked by twin Offense Legions, 2 Pulsars, 3-Sentry chevron + 2 corner Botnets
      slots.push(
        { type: 'NULL_ENFORCER', homeX: 206, homeY: 86, rowIdx: 0, squad: 0 },
        { type: 'FLUX_ENFORCER', homeX: 274, homeY: 86, rowIdx: 0, squad: 1 }
      );
      [[64, 92], [136, 92], [344, 92], [416, 92]].forEach(([x, y], idx) => {
        slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 0, squad: idx < 2 ? 0 : 1 });
      });
      slots.push({ type: 'METAMORPH', homeX: 240, homeY: 174, rowIdx: 1, squad: 0 });
      miraiSpawns.push(
        { type: 'MIRAI_LEGION_OFFENSE', arch: 'OFFENSE', homeX: 106, homeY: 176, delay: 0.45, tightSway: true },
        { type: 'MIRAI_LEGION_OFFENSE', arch: 'OFFENSE', homeX: 374, homeY: 176, delay: 0.60, tightSway: true }
      );
      slots.push(
        { type: 'PULSAR', homeX: 158, homeY: 250, rowIdx: 2, squad: 2 },
        { type: 'PULSAR', homeX: 322, homeY: 250, rowIdx: 2, squad: 3 }
      );
      slots.push(
        { type: 'SENTRY', homeX: 240, homeY: 272, rowIdx: 3, squad: 4 },
        { type: 'SENTRY', homeX: 132, homeY: 314, rowIdx: 3, squad: 4 },
        { type: 'SENTRY', homeX: 348, homeY: 314, rowIdx: 3, squad: 5 },
        { type: 'BOTNET', homeX: 58, homeY: 304, rowIdx: 3, squad: 4 },
        { type: 'BOTNET', homeX: 422, homeY: 304, rowIdx: 3, squad: 5 }
      );
    } else if (style === 'SYNDICATE_AEGIS_BASTION') {
      // Zero Enforcers: Crown Metamorph + twin 5-Interceptor wings + center Defense Legion + 5-Sentry sweeping V-wall
      slots.push({ type: 'METAMORPH', homeX: 240, homeY: 88, rowIdx: 0, squad: 0 });
      const leftWing = [[124, 102], [82, 142], [142, 156], [56, 188], [108, 206]];
      leftWing.forEach(([x, y], idx) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 1 + (idx >= 3 ? 1 : 0), squad: 2 });
        slots.push({ type: 'INTERCEPTOR', homeX: LOGICAL_W - x, homeY: y, rowIdx: 1 + (idx >= 3 ? 1 : 0), squad: 3 });
      });
      miraiSpawns.push(
        { type: 'MIRAI_LEGION_DEFENSE', arch: 'DEFENSE', homeX: 240, homeY: 202, delay: 0.50, tightSway: true }
      );
      [[68, 260], [148, 298], [240, 326], [332, 298], [412, 260]].forEach(([x, y], idx) => {
        slots.push({ type: 'SENTRY', homeX: x, homeY: y, rowIdx: 3, squad: idx < 2 ? 4 : (idx === 2 ? 0 : 5) });
      });
    } else if (style === 'SYNDICATE_VANGUARD_TRAP') {
      // Top Offense Legion + 4 staggered corner Pulsars + twin inward Super Centoids + V1 & 4 Botnets + forward-point Metamorph
      miraiSpawns.push(
        { type: 'MIRAI_LEGION_OFFENSE', arch: 'OFFENSE', homeX: 240, homeY: 134, delay: 0.40, tightSway: true }
      );
      [[104, 114], [58, 170], [376, 114], [422, 170]].forEach(([x, y], idx) => {
        slots.push({ type: 'PULSAR', homeX: x, homeY: y, rowIdx: idx % 2, squad: idx < 2 ? 0 : 1 });
      });
      centoidSpawns.push(
        { type: 'ALPHA_CENTOID', startX: opts.instant ? 186 : 34, startY: 222, dirX: 1, delay: 0.55 },
        { type: 'ALPHA_CENTOID', startX: opts.instant ? 294 : LOGICAL_W - 34, startY: 222, dirX: -1, delay: 0.75 }
      );
      slots.push({ type: 'V1_ENFORCER', homeX: 240, homeY: 276, rowIdx: 2, squad: 2 });
      [[62, 286], [108, 286], [372, 286], [418, 286]].forEach(([x, y], idx) => {
        slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 2, squad: idx < 2 ? 2 : 3 });
      });
      slots.push({ type: 'METAMORPH', homeX: 240, homeY: 336, rowIdx: 3, squad: 4 });
    } else {
      // SYNDICATE_FIREWALL_BLITZ — Zero Enforcers: 9 backline Botnets (6 arch + 3 mid) behind a 10-Sentry (5x2) ByteShield wall
      [[70, 108], [138, 102], [206, 98], [274, 98], [342, 102], [410, 108]].forEach(([x, y], idx) => {
        slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 0, squad: idx < 3 ? 0 : 1 });
      });
      [[114, 148], [240, 148], [366, 148]].forEach(([x, y], idx) => {
        slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 1, squad: idx === 0 ? 0 : 1 });
      });
      [68, 154, 240, 326, 412].forEach((x, idx) => {
        slots.push({ type: 'SENTRY', homeX: x, homeY: 224, rowIdx: 2, squad: idx < 2 ? 2 : 3 });
        slots.push({ type: 'SENTRY', homeX: x, homeY: 304, rowIdx: 3, squad: idx < 2 ? 4 : 5 });
      });
    }
  } else if (BREACH_FORMATIONS.includes(style)) {
    // 3 Sector 03+ Breach Unlock Formations (Botnets + Solo Polymorphs + Sector Enforcers)
    if (style === 'BREACH_POLYMORPH_NEST') {
      top.types.forEach((type, idx) => {
        slots.push({ type, homeX: top.xs[idx], homeY: 86, rowIdx: 0, squad: idx % 2 });
      });
      if (fullFormation) {
        slots.push(
          { type: 'POLYMORPH', homeX: 152, homeY: 154, rowIdx: 1, squad: 0, noSwap: true },
          { type: 'POLYMORPH', homeX: 328, homeY: 154, rowIdx: 1, squad: 1, noSwap: true }
        );
        // 6 Drones clustered near the Polymorphs as live infection targets + 4 outer Botnet flankers + 4 center Interceptors
        [[92, 146], [152, 206], [206, 154], [274, 154], [328, 206], [388, 146]].forEach(([x, y], idx) => {
          slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 2, squad: idx < 3 ? 2 : 3 });
        });
        [[64, 232], [116, 268], [364, 268], [416, 232]].forEach(([x, y], idx) => {
          slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 3, squad: idx < 2 ? 4 : 5, noSwap: true });
        });
        [[184, 252], [240, 234], [240, 276], [296, 252]].forEach(([x, y], idx) => {
          slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: 2 + (idx % 2) });
        });
      } else {
        slots.push({ type: 'POLYMORPH', homeX: 240, homeY: 154, rowIdx: 1, squad: 0, noSwap: true });
        [[176, 152], [304, 152], [204, 202], [276, 202]].forEach(([x, y], idx) => {
          slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 2, squad: idx % 2 ? 3 : 2 });
        });
        [[96, 224], [384, 224]].forEach(([x, y], idx) => {
          slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 3, squad: 4 + idx, noSwap: true });
        });
        [[146, 246], [240, 256], [334, 246]].forEach(([x, y], idx) => {
          slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: 2 + (idx % 2) });
        });
      }
    } else if (style === 'BREACH_BOTNET_PINCER') {
      top.types.forEach((type, idx) => {
        slots.push({ type, homeX: top.xs[idx], homeY: 84, rowIdx: 0, squad: idx % 2 });
      });
      slots.push({ type: 'POLYMORPH', homeX: 240, homeY: 146, rowIdx: 1, squad: 0, noSwap: true });
      const pincerBots = fullFormation
        ? [[68, 154], [96, 204], [134, 252], [412, 154], [384, 204], [346, 252]]
        : [[76, 170], [116, 232], [404, 170], [364, 232]];
      pincerBots.forEach(([x, y], idx) => {
        slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 2, squad: x < 240 ? 2 : 3, noSwap: true });
      });
      const midInterceptors = fullFormation
        ? [[176, 198], [240, 204], [304, 198], [196, 256], [284, 256]]
        : [[184, 206], [240, 222], [296, 206]];
      midInterceptors.forEach(([x, y], idx) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: 2 + (idx % 2) });
      });
      const drones = fullFormation
        ? [[164, 146], [316, 146], [190, 292], [240, 286], [290, 292]]
        : [[172, 148], [308, 148], [240, 274]];
      drones.forEach(([x, y], idx) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: 4 + (idx % 2) });
      });
    } else {
      // BREACH_SWARM_CELL
      top.types.forEach((type, idx) => {
        slots.push({ type, homeX: top.xs[idx], homeY: 86, rowIdx: 0, squad: idx % 2 });
      });
      if (fullFormation) {
        slots.push(
          { type: 'POLYMORPH', homeX: 132, homeY: 162, rowIdx: 1, squad: 0, noSwap: true },
          { type: 'POLYMORPH', homeX: 348, homeY: 162, rowIdx: 1, squad: 1, noSwap: true }
        );
        [[240, 144], [202, 214], [278, 214], [240, 276]].forEach(([x, y], idx) => {
          slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 2, squad: idx % 2 ? 3 : 2, noSwap: true });
        });
        [[72, 176], [126, 232], [164, 266], [408, 176], [354, 232], [316, 266]].forEach(([x, y], idx) => {
          slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: idx < 3 ? 4 : 5 });
        });
        [[194, 166], [286, 166], [84, 244], [396, 244]].forEach(([x, y], idx) => {
          slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: 2 + (idx % 2) });
        });
      } else {
        slots.push({ type: 'POLYMORPH', homeX: 240, homeY: 158, rowIdx: 1, squad: 0, noSwap: true });
        [[148, 216], [240, 244], [332, 216]].forEach(([x, y], idx) => {
          slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 2, squad: 2 + (idx % 2), noSwap: true });
        });
        [[104, 164], [182, 164], [298, 164], [376, 164]].forEach(([x, y], idx) => {
          slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: 4 + (idx % 2) });
        });
        [[92, 236], [388, 236]].forEach(([x, y], idx) => {
          slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: 2 + idx });
        });
      }
    }
  } else if (MIRAI_FORMATIONS.includes(style)) {
    // 3 Sector 05+ Mirai Legion Unlock Formations (1 Offense/Defense Legion + Sector Enforcers & recruitment escorts)
    if (style === 'MIRAI_LEGION_SPEAR') {
      const top4 = top.types.slice(0, 4);
      [[68, 86], [134, 96], [346, 96], [412, 86]].forEach(([x, y], idx) => {
        if (top4[idx]) slots.push({ type: top4[idx], homeX: x, homeY: y, rowIdx: 0, squad: idx < 2 ? 0 : 1 });
      });
      miraiSpawns.push({ type: 'MIRAI_LEGION_OFFENSE', arch: 'OFFENSE', homeX: 240, homeY: 168, delay: 0.40, tightSway: true });
      const flanks = fullFormation
        ? [[64, 164], [104, 224], [376, 224], [416, 164]]
        : [[68, 178], [412, 178]];
      flanks.forEach(([x, y]) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: x < 240 ? 2 : 3 });
      });
      const drones = fullFormation
        ? [[64, 272], [136, 278], [344, 278], [416, 272]]
        : [[96, 260], [384, 260]];
      drones.forEach(([x, y]) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: x < 240 ? 4 : 5 });
      });
    } else if (style === 'MIRAI_LEGION_BASTION') {
      const top4 = top.types.slice(0, 4);
      [[84, 84], [182, 84], [298, 84], [396, 84]].forEach(([x, y], idx) => {
        if (top4[idx]) slots.push({ type: top4[idx], homeX: x, homeY: y, rowIdx: 0, squad: idx < 2 ? 0 : 1 });
      });
      miraiSpawns.push({ type: 'MIRAI_LEGION_DEFENSE', arch: 'DEFENSE', homeX: 240, homeY: 198, delay: 0.45, tightSway: true });
      const escorts = fullFormation
        ? [[66, 152], [66, 224], [414, 152], [414, 224]]
        : [[68, 184], [412, 184]];
      escorts.forEach(([x, y]) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: x < 240 ? 2 : 3 });
      });
      const drones = fullFormation
        ? [[94, 280], [142, 296], [338, 296], [386, 280]]
        : [[102, 278], [378, 278]];
      drones.forEach(([x, y]) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: x < 240 ? 4 : 5 });
      });
    } else {
      // MIRAI_TWIN_VECTOR (50/50 random Offense or Defense Mirai Legion + Botnet & Interceptor diagonal wings)
      const arch = Math.random() < 0.5 ? 'OFFENSE' : 'DEFENSE';
      const top4 = top.types.slice(0, 4);
      [[78, 84], [156, 92], [324, 92], [402, 84]].forEach(([x, y], idx) => {
        if (top4[idx]) slots.push({ type: top4[idx], homeX: x, homeY: y, rowIdx: 0, squad: idx < 2 ? 0 : 1 });
      });
      miraiSpawns.push({
        type: arch === 'DEFENSE' ? 'MIRAI_LEGION_DEFENSE' : 'MIRAI_LEGION_OFFENSE',
        arch,
        homeX: 240,
        homeY: arch === 'DEFENSE' ? 192 : 168,
        delay: 0.45,
        tightSway: true
      });
      const bots = fullFormation
        ? [[64, 156], [96, 266], [384, 266], [416, 156]]
        : [[70, 182], [410, 182]];
      bots.forEach(([x, y]) => {
        slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 2, squad: x < 240 ? 2 : 3, noSwap: true });
      });
      const wings = fullFormation
        ? [[76, 212], [148, 292], [332, 292], [404, 212]]
        : [[116, 268], [364, 268]];
      wings.forEach(([x, y]) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: x < 240 ? 2 : 3 });
      });
      if (fullFormation) {
        [[64, 296], [416, 296]].forEach(([x, y], idx) => {
          slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: 4 + idx });
        });
      }
    }
  } else if (SENTRY_FORMATIONS.includes(style)) {
    // 3 Sector 06+ Sentry Vanguard Unlock Formations (Sentries + Master Enforcers!)
    if (style === 'SENTRY_BYTESHIELD_LINE') {
      top.types.forEach((type, idx) => {
        slots.push({ type, homeX: top.xs[idx], homeY: 86, rowIdx: 0, squad: idx % 2 });
      });
      const midXs = fullFormation ? [76, 142, 208, 272, 338, 404] : [108, 196, 284, 372];
      midXs.forEach((x, idx) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: 158, rowIdx: 1, squad: idx < midXs.length / 2 ? 2 : 3 });
      });
      if (fullFormation) {
        [96, 192, 288, 384].forEach((x, idx) => {
          slots.push({ type: 'DRONE', homeX: x, homeY: 204, rowIdx: 2, squad: 4 + (idx % 2) });
        });
      }
      const sentryXs = fullFormation ? [114, 240, 366] : [162, 318];
      sentryXs.forEach((x, idx) => {
        slots.push({ type: 'SENTRY', homeX: x, homeY: 274, rowIdx: 3, squad: idx < 2 ? 4 : 5, noSwap: true });
      });
    } else if (style === 'SENTRY_AEGIS_CHEVRON') {
      top.types.forEach((type, idx) => {
        slots.push({ type, homeX: top.xs[idx], homeY: 86, rowIdx: 0, squad: idx % 2 });
      });
      const intCoords = fullFormation
        ? [[86, 152], [154, 174], [240, 150], [326, 174], [394, 152]]
        : [[112, 162], [240, 150], [368, 162]];
      intCoords.forEach(([x, y], idx) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 1, squad: idx < 2 ? 2 : 3 });
      });
      const droneCoords = fullFormation
        ? [[118, 202], [202, 214], [278, 214], [362, 202]]
        : [[176, 206], [304, 206]];
      droneCoords.forEach(([x, y], idx) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 2, squad: 4 + (idx % 2) });
      });
      const sentryCoords = fullFormation
        ? [[88, 246], [186, 294], [294, 294], [392, 246]]
        : [[148, 266], [332, 266]];
      sentryCoords.forEach(([x, y], idx) => {
        slots.push({ type: 'SENTRY', homeX: x, homeY: y, rowIdx: 3, squad: idx < 2 ? 4 : 5, noSwap: true });
      });
    } else {
      // SENTRY_TWIN_GATE
      top.types.forEach((type, idx) => {
        slots.push({ type, homeX: top.xs[idx], homeY: 88, rowIdx: 0, squad: idx % 2 });
      });
      const intCoords = fullFormation
        ? [[76, 154], [148, 154], [240, 164], [332, 154], [404, 154]]
        : [[94, 162], [168, 162], [312, 162], [386, 162]];
      intCoords.forEach(([x, y], idx) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 1, squad: x < 240 ? 2 : 3 });
      });
      const droneCoords = fullFormation
        ? [[70, 204], [184, 214], [296, 214], [410, 204]]
        : [[112, 208], [368, 208]];
      droneCoords.forEach(([x, y], idx) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 2, squad: 4 + (idx % 2) });
      });
      const sentryCoords = fullFormation
        ? [[114, 244], [240, 292], [366, 244]]
        : [[138, 262], [342, 262]];
      sentryCoords.forEach(([x, y], idx) => {
        slots.push({ type: 'SENTRY', homeX: x, homeY: y, rowIdx: 3, squad: idx === 0 ? 4 : 5, noSwap: true });
      });
    }
  } else if (METAMORPH_FORMATIONS.includes(style)) {
    // 2 Sector 09+ Metamorph Unlock Formations (Metamorph + Master/Elite absorption targets + Sentry vanguard)
    if (style === 'METAMORPH_PRISM_CROWN') {
      slots.push({ type: 'METAMORPH', homeX: 240, homeY: 94, rowIdx: 0, squad: 0, noSwap: true });
      const flankEnf = top.types.slice(0, 4);
      [[74, 108], [148, 134], [332, 134], [406, 108]].forEach(([x, y], idx) => {
        if (flankEnf[idx]) slots.push({ type: flankEnf[idx], homeX: x, homeY: y, rowIdx: 0, squad: idx < 2 ? 0 : 1 });
      });
      const intCoords = fullFormation
        ? [[76, 184], [156, 198], [240, 182], [324, 198], [404, 184]]
        : [[102, 188], [240, 182], [378, 188]];
      intCoords.forEach(([x, y]) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 1, squad: x < 240 ? 2 : 3 });
      });
      if (fullFormation) {
        [[72, 244], [240, 236], [408, 244]].forEach(([x, y], idx) => {
          slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 2, squad: 4 + (idx % 2) });
        });
        slots.push(
          { type: 'SENTRY', homeX: 154, homeY: 274, rowIdx: 3, squad: 4, noSwap: true },
          { type: 'SENTRY', homeX: 326, homeY: 274, rowIdx: 3, squad: 5, noSwap: true }
        );
      } else {
        [[116, 242], [364, 242]].forEach(([x, y], idx) => {
          slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 2, squad: 4 + idx });
        });
        slots.push({ type: 'SENTRY', homeX: 240, homeY: 272, rowIdx: 3, squad: 4, noSwap: true });
      }
    } else {
      // METAMORPH_SNIPER_CITADEL
      slots.push({ type: 'METAMORPH', homeX: 240, homeY: 88, rowIdx: 0, squad: 0, noSwap: true });
      const cornerEnf = top.types.slice(0, 2);
      if (cornerEnf[0]) slots.push({ type: cornerEnf[0], homeX: 88, homeY: 98, rowIdx: 0, squad: 0 });
      if (cornerEnf[1]) slots.push({ type: cornerEnf[1], homeX: 392, homeY: 98, rowIdx: 0, squad: 1 });
      if (fullFormation) {
        slots.push(
          { type: 'PULSAR', homeX: 146, homeY: 168, rowIdx: 1, squad: 2, noSwap: true },
          { type: 'PULSAR', homeX: 334, homeY: 168, rowIdx: 1, squad: 3, noSwap: true }
        );
        [[70, 184], [210, 198], [270, 198], [410, 184]].forEach(([x, y]) => {
          slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: x < 240 ? 2 : 3 });
        });
        [[72, 260], [408, 260]].forEach(([x, y], idx) => {
          slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 3, squad: 4 + idx, noSwap: true });
        });
        slots.push(
          { type: 'SENTRY', homeX: 168, homeY: 274, rowIdx: 3, squad: 4, noSwap: true },
          { type: 'SENTRY', homeX: 312, homeY: 274, rowIdx: 3, squad: 5, noSwap: true }
        );
      } else {
        slots.push({ type: 'PULSAR', homeX: 240, homeY: 168, rowIdx: 1, squad: 2, noSwap: true });
        [[112, 182], [368, 182], [154, 224], [326, 224]].forEach(([x, y]) => {
          slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: x < 240 ? 2 : 3 });
        });
        slots.push({ type: 'SENTRY', homeX: 240, homeY: 274, rowIdx: 3, squad: 4, noSwap: true });
      }
    }
  } else if (CENTOID_FORMATIONS.includes(style)) {
    // 4 Radically Distinct Centoid Formations (Sec 04+)
    if (style === 'CENTOID_SERPENT_NEST') {
      // TWIN CASTLE TOWERS: Two fortified vertical left/right bastions framing a wide hollow serpent pit!
      const top4 = top.types.slice(0, 4);
      [[76, 84], [142, 114], [338, 114], [404, 84]].forEach(([x, y], idx) => {
        if (top4[idx]) slots.push({ type: top4[idx], homeX: x, homeY: y, rowIdx: idx % 2, squad: idx < 2 ? 0 : 1 });
      });
      centoidSpawns.push(
        { type: 'CENTOID', startX: opts.instant ? 196 : 34, startY: 146, dirX: 1, delay: 0.50 },
        { type: canAlpha && fullFormation ? 'ALPHA_CENTOID' : 'CENTOID', startX: opts.instant ? 284 : LOGICAL_W - 34, startY: 222, dirX: -1, delay: 1.10 }
      );
      // Inner tower Interceptor columns
      [164, 212, 260].forEach((y, r) => {
        slots.push({ type: 'INTERCEPTOR', homeX: 136, homeY: y, rowIdx: 1 + r, squad: 2 });
        slots.push({ type: 'INTERCEPTOR', homeX: 344, homeY: y, rowIdx: 1 + r, squad: 3 });
      });
      // Outer bastion Drone walls
      [142, 188, 234, 280].forEach((y, r) => {
        slots.push({ type: 'DRONE', homeX: 72, homeY: y, rowIdx: 2 + (r % 2), squad: 4 });
        slots.push({ type: 'DRONE', homeX: 408, homeY: y, rowIdx: 2 + (r % 2), squad: 5 });
      });
    } else if (style === 'CENTOID_COIL_WALL') {
      // GIANT INVERTED-V SPEARHEAD: Dramatic downward-pointing arrowhead plunging to (240, 290)!
      const top4 = top.types.slice(0, 4);
      [[74, 86], [142, 128], [338, 128], [406, 86]].forEach(([x, y], idx) => {
        if (top4[idx]) slots.push({ type: top4[idx], homeX: x, homeY: y, rowIdx: 0, squad: idx < 2 ? 0 : 1 });
      });
      centoidSpawns.push(
        { type: canAlpha ? 'ALPHA_CENTOID' : 'CENTOID', startX: opts.instant ? 200 : 34, startY: 162, dirX: 1, delay: 0.45 },
        { type: 'CENTOID', startX: opts.instant ? 280 : LOGICAL_W - 34, startY: 228, dirX: -1, delay: 1.05 }
      );
      // Mid V-chevron Interceptor blade arms meeting at (240, 224)
      [[182, 174], [298, 174], [212, 206], [268, 206], [240, 236]].forEach(([x, y], idx) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 1 + Math.floor(idx / 2), squad: 2 + (idx % 2) });
      });
      // Outer & lower Drone spearhead outline plunging down to the tip at (240, 290)
      [[72, 152], [116, 194], [158, 234], [200, 266], [240, 292], [280, 266], [322, 234], [364, 194], [408, 152]].forEach(([x, y], idx) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 2 + (idx % 2), squad: 4 + (idx >= 5 ? 1 : 0) });
      });
    } else if (style === 'CENTOID_GAUNTLET') {
      // PARALLEL DIAGONAL SLASH CANYON: Asymmetric twin diagonal ridges cutting across the arena!
      const top4 = top.types.slice(0, 4);
      [[86, 84], [184, 122], [286, 160], [388, 198]].forEach(([x, y], idx) => {
        if (top4[idx]) slots.push({ type: top4[idx], homeX: x, homeY: y, rowIdx: idx % 2, squad: idx % 2 });
      });
      centoidSpawns.push(
        { type: 'CENTOID', startX: opts.instant ? 180 : 34, startY: 122, dirX: 1, delay: 0.35 },
        { type: canAlpha ? 'ALPHA_CENTOID' : 'CENTOID', startX: opts.instant ? 300 : LOGICAL_W - 34, startY: 186, dirX: -1, delay: 0.90 },
        { type: 'CENTOID', startX: opts.instant ? 180 : 34, startY: 252, dirX: 1, delay: 1.45 }
      );
      // Lower parallel Interceptor diagonal + upper-right wing pod
      [[74, 158], [148, 194], [222, 230], [296, 266], [332, 88], [394, 118]].forEach(([x, y], idx) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 1 + (idx % 2), squad: 2 + (idx >= 4 ? 1 : 0) });
      });
      // Bottom-left & bottom-right staggered Drone flank echoes
      [[66, 214], [122, 246], [178, 276], [234, 296], [372, 264], [418, 290]].forEach(([x, y], idx) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: 4 + (idx % 2) });
      });
    } else {
      // CENTOID_SWARM_NEXUS — TRUE CIRCULAR HALO RING + CENTRAL EYE!
      const cx = LOGICAL_W * 0.5;
      const cy = 186;
      // Lead Enforcer anchored right in the dead center eye; 3 more occupy exact ring nodes i=0, i=2, i=10 (zero overlap!)
      const top4 = top.types.slice(0, 4);
      if (top4[0]) slots.push({ type: top4[0], homeX: cx, homeY: cy, rowIdx: 0, squad: 0 });
      [[cx, 82], [374, 132], [106, 132]].forEach(([x, y], idx) => {
        if (top4[idx + 1]) slots.push({ type: top4[idx + 1], homeX: x, homeY: y, rowIdx: 0, squad: 1 });
      });
      centoidSpawns.push(
        { type: canAlpha ? 'ALPHA_CENTOID' : 'CENTOID', startX: opts.instant ? 190 : 34, startY: 146, dirX: 1, delay: 0.50 },
        { type: 'CENTOID', startX: opts.instant ? 290 : LOGICAL_W - 34, startY: 226, dirX: -1, delay: 1.10 }
      );
      // 12-point circular orbital halo around (240, 186) alternating Interceptors & Drones!
      const ringN = 12;
      for (let i = 0; i < ringN; i++) {
        // Skip the 3 exact ring nodes occupied by outer Enforcers (i = 0 top, i = 2 upper-right, i = 10 upper-left)
        if (i === 0 || i === 2 || i === 10) continue;
        const a = (i / ringN) * Math.PI * 2 - Math.PI * 0.5;
        const rx = Math.round(cx + Math.cos(a) * 150);
        const ry = Math.round(cy + Math.sin(a) * 102);
        slots.push({
          type: i % 2 === 1 ? 'INTERCEPTOR' : 'DRONE',
          homeX: clamp(rx, 54, LOGICAL_W - 54),
          homeY: clamp(ry, 80, 294),
          rowIdx: 1 + (i % 3),
          squad: 2 + (i % 4)
        });
      }
    }
  } else if (PULSAR_FORMATIONS.includes(style)) {
    // 4 Dedicated Pulsar Formations (Sec 07+ / Hard Mode)
    if (style === 'PULSAR_TESLA_ARC') {
      top.types.forEach((type, idx) => {
        slots.push({ type, homeX: top.xs[idx], homeY: 86, rowIdx: 0, squad: idx % 2 });
      });
      const arcCoords = [[82, 172], [184, 144], [296, 144], [398, 172]];
      arcCoords.forEach(([x, y], idx) => {
        slots.push({ type: 'PULSAR', homeX: x, homeY: y, rowIdx: 1, squad: 2 + (idx >= 2 ? 1 : 0) });
      });
      for (let c = 0; c < 6; c++) {
        const norm = (c / 5) * 2 - 1;
        slots.push({ type: 'INTERCEPTOR', homeX: 80 + c * 64, homeY: 214 + norm * norm * 22, rowIdx: 2, squad: 2 + (c >= 3 ? 1 : 0) });
      }
      for (let c = 0; c < 8; c++) {
        const norm = (c / 7) * 2 - 1;
        slots.push({ type: 'DRONE', homeX: 54 + c * 53, homeY: 266 + norm * norm * 16, rowIdx: 3, squad: 4 + (c % 2) });
      }
    } else if (style === 'PULSAR_STORM_BATTERY') {
      // Compact central Enforcer core flanked by twin 2x2 Pulsar batteries!
      const coreTypes = top.types.slice(0, 4);
      [162, 214, 266, 318].forEach((x, idx) => {
        if (coreTypes[idx]) slots.push({ type: coreTypes[idx], homeX: x, homeY: 90, rowIdx: 0, squad: idx % 2 });
      });
      const batteries = [[70, 142], [126, 194], [354, 194], [410, 142]];
      batteries.forEach(([x, y], idx) => {
        slots.push({ type: 'PULSAR', homeX: x, homeY: y, rowIdx: 1, squad: 2 + (idx >= 2 ? 1 : 0) });
      });
      for (let r = 0; r < 2; r++) {
        [182, 240, 298].forEach((x, c) => {
          slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: 158 + r * 44, rowIdx: 1 + r, squad: 2 + (c % 2) });
        });
      }
      for (let c = 0; c < 6; c++) {
        slots.push({ type: 'DRONE', homeX: 80 + c * 64, homeY: 256, rowIdx: 3, squad: 4 + (c % 2) });
      }
    } else if (style === 'PULSAR_DIAMOND_COIL') {
      const top4 = top.types.slice(0, 4);
      [74, 154, 326, 406].forEach((x, idx) => {
        if (top4[idx]) slots.push({ type: top4[idx], homeX: x, homeY: 92, rowIdx: 0, squad: idx % 2 });
      });
      // Iconic electric diamond of 4 Pulsars!
      const diamond = [[240, 126], [124, 186], [356, 186], [240, 244]];
      diamond.forEach(([x, y], idx) => {
        slots.push({ type: 'PULSAR', homeX: x, homeY: y, rowIdx: 1 + (idx > 0 ? 1 : 0), squad: 2 + (idx % 2) });
      });
      [[182, 156], [298, 156], [182, 218], [298, 218], [64, 218], [416, 218]].forEach(([x, y], idx) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: 2 + (idx % 2) });
      });
      for (let c = 0; c < 6; c++) {
        slots.push({ type: 'DRONE', homeX: 80 + c * 64, homeY: 282, rowIdx: 3, squad: 4 + (c % 2) });
      }
    } else {
      // PULSAR_TWIN_CONDUIT
      const midTop = top.types.slice(0, 4);
      [158, 212, 268, 322].forEach((x, idx) => {
        if (midTop[idx]) slots.push({ type: midTop[idx], homeX: x, homeY: 88, rowIdx: 0, squad: idx % 2 });
      });
      const conduitRows = fullFormation ? [132, 192, 252] : [144, 214];
      conduitRows.forEach((y, r) => {
        slots.push({ type: 'PULSAR', homeX: 82, homeY: y, rowIdx: 1 + r, squad: 2 });
        slots.push({ type: 'PULSAR', homeX: 398, homeY: y, rowIdx: 1 + r, squad: 3 });
      });
      for (let r = 0; r < 2; r++) {
        [164, 214, 266, 316].forEach((x, c) => {
          slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: 146 + r * 44, rowIdx: 1 + r, squad: 2 + (c >= 2 ? 1 : 0) });
        });
      }
      for (let c = 0; c < 6; c++) {
        slots.push({ type: 'DRONE', homeX: 140 + c * 40, homeY: 244 + (c % 2) * 26, rowIdx: 3, squad: 4 + (c % 2) });
      }
    }
    // Sector 07 Wave 4 (Full Formation) debuts BOTH Pulsars & Super Centoids together!
    if (!game.hardMode && !opts.forcedStyle && sec === PULSAR_START_SECTOR && fullFormation) {
      centoidSpawns.push({
        type: 'ALPHA_CENTOID',
        startX: opts.instant ? 186 : 34,
        startY: 178,
        dirX: 1,
        delay: 0.70
      });
    }
  } else if (CENTOPHAGE_FORMATIONS.includes(style)) {
    // 4 Radically Distinct Master Centophage Formations (Sec 08+ Normal / H01+ Hard)
    if (style === 'CENTOPHAGE_FEEDING_GROUNDS') {
      // HORSESHOE PREY BASIN: Wide open U-bowl of prey curving down to y=292 with a tight 3-boss crown up top!
      const top3 = top.types.slice(0, 3);
      [[154, 88], [240, 78], [326, 88]].forEach(([x, y], idx) => {
        if (top3[idx]) slots.push({ type: top3[idx], homeX: x, homeY: y, rowIdx: 0, squad: idx % 2 });
      });
      centoidSpawns.push(
        { type: 'CENTOPHAGE', startX: opts.instant ? 210 : 34, startY: 184, dirX: 1, delay: 0.50 }
      );
      // U-shaped Horseshoe Basin curving smoothly around the open center feeding pit!
      const basinPts = [
        { x: 70,  y: 112, t: 'V1_ENFORCER' },
        { x: 64,  y: 168, t: 'INTERCEPTOR' },
        { x: 78,  y: 222, t: 'DRONE' },
        { x: 118, y: 266, t: 'INTERCEPTOR' },
        { x: 176, y: 290, t: 'DRONE' },
        { x: 240, y: 296, t: 'V1_ENFORCER' },
        { x: 304, y: 290, t: 'DRONE' },
        { x: 362, y: 266, t: 'INTERCEPTOR' },
        { x: 402, y: 222, t: 'DRONE' },
        { x: 416, y: 168, t: 'INTERCEPTOR' },
        { x: 410, y: 112, t: 'V1_ENFORCER' }
      ];
      basinPts.forEach((pt, idx) => {
        slots.push({ type: pt.t, homeX: pt.x, homeY: pt.y, rowIdx: 1 + (idx % 3), squad: 2 + (idx % 4) });
      });
      // Inner lip pair of Drones right above the basin floor
      [[154, 232], [326, 232]].forEach(([x, y], idx) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: 4 + idx });
      });
    } else if (style === 'CENTOPHAGE_HIVE_AMBUSH') {
      // CENTRAL HEX CITADEL + 4 CORNER OUTPOSTS: Dense core fortress + 4 distant corner pods + wide open moat!
      const top2 = top.types.slice(0, 2);
      if (top2[0]) slots.push({ type: top2[0], homeX: 196, homeY: 182, rowIdx: 0, squad: 0 });
      if (top2[1]) slots.push({ type: top2[1], homeX: 284, homeY: 182, rowIdx: 0, squad: 1 });
      centoidSpawns.push(
        { type: 'CENTOPHAGE', startX: opts.instant ? 164 : 34, startY: 126, dirX: 1, delay: 0.45 },
        { type: 'CENTOPHAGE', startX: opts.instant ? 316 : LOGICAL_W - 34, startY: 246, dirX: -1, delay: 1.05 }
      );
      // Hexagonal inner citadel ring around the twin central bosses
      [[240, 128], [240, 236], [156, 146], [324, 146], [156, 218], [324, 218]].forEach(([x, y], idx) => {
        slots.push({
          type: idx < 2 ? 'V1_ENFORCER' : 'INTERCEPTOR',
          homeX: x,
          homeY: y,
          rowIdx: 1 + (idx % 2),
          squad: 2 + (idx % 2)
        });
      });
      // 4 isolated Corner Outpost pods (NW, NE, SW, SE) separated by wide open Centophage hunting lanes!
      const cornerPods = [
        [68, 86, 'FLUX_ENFORCER'], [114, 86, 'DRONE'], [68, 126, 'DRONE'],
        [412, 86, 'NULL_ENFORCER'], [366, 86, 'DRONE'], [412, 126, 'DRONE'],
        [68, 282, 'INTERCEPTOR'], [114, 282, 'DRONE'],
        [412, 282, 'INTERCEPTOR'], [366, 282, 'DRONE']
      ];
      cornerPods.forEach(([x, y, type], idx) => {
        slots.push({ type, homeX: x, homeY: y, rowIdx: 2 + (idx % 2), squad: 4 + (idx % 2) });
      });
    } else if (style === 'CENTOPHAGE_APEX_GAUNTLET') {
      // GIANT X-CROSS / HOURGLASS: Four crisp diagonal corner-to-corner arms radiating from twin center Pulsars!
      const top4 = top.types.slice(0, 4);
      // Outer upper diagonal corners + mid-upper diagonal arms
      [[78, 84], [402, 84], [148, 134], [332, 134]].forEach(([x, y], idx) => {
        if (top4[idx]) slots.push({ type: top4[idx], homeX: x, homeY: y, rowIdx: idx < 2 ? 0 : 1, squad: idx % 2 });
      });
      centoidSpawns.push(
        { type: 'CENTOPHAGE', startX: opts.instant ? 200 : 34, startY: 112, dirX: 1, delay: 0.45 },
        { type: 'ALPHA_CENTOID', startX: opts.instant ? 280 : LOGICAL_W - 34, startY: 254, dirX: -1, delay: 1.15 }
      );
      // Center Pulsar X-junction!
      [[202, 184], [278, 184]].forEach(([x, y], idx) => {
        slots.push({ type: 'PULSAR', homeX: x, homeY: y, rowIdx: 1, squad: 2 + idx });
      });
      // Lower diagonal X-arms stretching to bottom-left & bottom-right corners
      [[148, 232], [332, 232], [108, 266], [372, 266]].forEach(([x, y], idx) => {
        slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: 2 + (idx % 2) });
      });
      // Outer X-tip Drones + top/bottom hourglass anchor pairs
      [[66, 294], [414, 294], [198, 84], [282, 84], [198, 290], [282, 290]].forEach(([x, y], idx) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: 4 + (idx % 2) });
      });
    } else if (style === 'PHAGE_OVERFLOW') {
      // PHAGE OVERFLOW [W4 SEC 08+ / HARD] — 2x2 inward-facing cage of 4 Centophages feasting on 17 fodder units (exact 50/50 cost!)
      centoidSpawns.push(
        { type: 'CENTOPHAGE', startX: opts.instant ? 160 : 34, startY: 80, dirX: 1, delay: 0.40 },
        { type: 'CENTOPHAGE', startX: opts.instant ? 320 : LOGICAL_W - 34, startY: 80, dirX: -1, delay: 0.55 },
        { type: 'CENTOPHAGE', startX: opts.instant ? 160 : 34, startY: 240, dirX: 1, delay: 0.90 },
        { type: 'CENTOPHAGE', startX: opts.instant ? 320 : LOGICAL_W - 34, startY: 240, dirX: -1, delay: 1.05 }
      );
      slots.push({ type: 'V1_ENFORCER', homeX: 240, homeY: 80, rowIdx: 0, squad: 0 });
      [[200, 120], [280, 120], [129, 132], [351, 132], [166, 138], [314, 138]].forEach(([x, y]) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 1, squad: x < 240 ? 0 : 1 });
      });
      slots.push(
        { type: 'PULSAR', homeX: 80, homeY: 140, rowIdx: 1, squad: 2 },
        { type: 'PULSAR', homeX: 400, homeY: 140, rowIdx: 1, squad: 3 },
        { type: 'SENTRY', homeX: 144, homeY: 176, rowIdx: 2, squad: 2 },
        { type: 'SENTRY', homeX: 336, homeY: 176, rowIdx: 2, squad: 3 }
      );
      [[64, 336], [96, 336], [128, 336], [352, 336], [384, 336], [416, 336]].forEach(([x, y]) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: x < 240 ? 4 : 5 });
      });
    } else {
      // CENTOPHAGE_PARASITE_NEXUS — TRIPLE VERTICAL RIBCAGE COLUMNS + TWIN OPEN ALLEYS!
      const top3 = top.types.slice(0, 3);
      [[84, 86], [240, 86], [396, 86]].forEach(([x, y], idx) => {
        if (top3[idx]) slots.push({ type: top3[idx], homeX: x, homeY: y, rowIdx: 0, squad: idx % 2 });
      });
      centoidSpawns.push(
        { type: 'CENTOPHAGE', startX: opts.instant ? 240 : 34, startY: 192, dirX: 1, delay: 0.55 }
      );
      // Left, Center & Right vertical spinal ribs (x = 84, 240, 396) leaving twin clean open alleys!
      const leftCol = [
        [84, 146, 'PULSAR'], [84, 198, 'V1_ENFORCER'], [84, 244, 'INTERCEPTOR'], [84, 286, 'DRONE']
      ];
      const midCol = [
        [240, 146, 'V1_ENFORCER'], [240, 194, 'INTERCEPTOR'], [240, 240, 'INTERCEPTOR'], [240, 286, 'DRONE']
      ];
      const rightCol = [
        [396, 146, 'PULSAR'], [396, 198, 'V1_ENFORCER'], [396, 244, 'INTERCEPTOR'], [396, 286, 'DRONE']
      ];
      [...leftCol, ...midCol, ...rightCol].forEach(([x, y, type], idx) => {
        slots.push({ type, homeX: x, homeY: y, rowIdx: 1 + (idx % 3), squad: 2 + (idx % 4) });
      });
      // Ribcage side-hooks protruding slightly off the center spine
      [[192, 168], [288, 168], [192, 262], [288, 262]].forEach(([x, y], idx) => {
        slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: 4 + (idx % 2) });
      });
    }
  } else if (BIT_BUG_FORMATIONS.includes(style)) {
    if (style === 'SWARM_LOCKDOWN') {
      // SWARM LOCKDOWN [BIT BUG FORM • SEC 10+ / HARD • Ghost secondary] — 22 units, Cost 40/50, cost-based swaps ENABLED!
      // Symmetrical Botnet containment cage incubating 3 Bit Bugs guarded by twin Ghost Processes, Sentries & Pulsars.
      [60, 120, 180, 300, 360, 420].forEach((x) => {
        slots.push({ type: 'BOTNET', homeX: x, homeY: 80, rowIdx: 0, squad: x < 240 ? 0 : 1 });
      });
      slots.push(
        { type: 'BIT_BUG', homeX: 240, homeY: 80, rowIdx: 0, squad: 0 },
        { type: 'GHOST_PROCESS', homeX: 60, homeY: 140, rowIdx: 1, squad: 2 },
        { type: 'BIT_BUG', homeX: 160, homeY: 140, rowIdx: 1, squad: 2 },
        { type: 'BIT_BUG', homeX: 320, homeY: 140, rowIdx: 1, squad: 3 },
        { type: 'GHOST_PROCESS', homeX: 420, homeY: 140, rowIdx: 1, squad: 3 },
        { type: 'SENTRY', homeX: 180, homeY: 200, rowIdx: 2, squad: 2 },
        { type: 'SENTRY', homeX: 300, homeY: 200, rowIdx: 2, squad: 3 },
        { type: 'PULSAR', homeX: 60, homeY: 220, rowIdx: 2, squad: 2 },
        { type: 'PULSAR', homeX: 420, homeY: 220, rowIdx: 2, squad: 3 }
      );
      [60, 120, 180, 240, 300, 360, 420].forEach((x) => {
        slots.push({ type: 'BOTNET', homeX: x, homeY: 280, rowIdx: 3, squad: x <= 240 ? 4 : 5 });
      });
    } else {
      // CIPHER MATRIX [BIT BUG FORM • SEC 04+ / HARD] — 24 units, Cost 37/50, cost-based swaps ENABLED!
      // Dedicated Bit Bug showcase: 3-point Bit Bug incubation triangle above an open Centoid corridor,
      // framed by twin Polymorph corners, V1 Enforcers, Botnet posts & lower Interceptor chevron.
      centoidSpawns.push({
        type: 'CENTOID',
        startX: opts.instant ? 306 : 34,
        startY: 204,
        dirX: 1,
        delay: 0.55
      });
      slots.push(
        { type: 'BIT_BUG', homeX: 240, homeY: 84, rowIdx: 0, squad: 0 },
        { type: 'BIT_BUG', homeX: 136, homeY: 148, rowIdx: 1, squad: 2 },
        { type: 'BIT_BUG', homeX: 344, homeY: 148, rowIdx: 1, squad: 3 },
        { type: 'POLYMORPH', homeX: 72, homeY: 112, rowIdx: 0, squad: 0 },
        { type: 'POLYMORPH', homeX: 408, homeY: 112, rowIdx: 0, squad: 1 },
        { type: 'V1_ENFORCER', homeX: 164, homeY: 84, rowIdx: 0, squad: 0 },
        { type: 'V1_ENFORCER', homeX: 316, homeY: 84, rowIdx: 0, squad: 1 },
        { type: 'DRONE', homeX: 196, homeY: 144, rowIdx: 1, squad: 2 },
        { type: 'DRONE', homeX: 284, homeY: 144, rowIdx: 1, squad: 3 },
        { type: 'BOTNET', homeX: 64, homeY: 176, rowIdx: 2, squad: 2 },
        { type: 'BOTNET', homeX: 416, homeY: 176, rowIdx: 2, squad: 3 },
        { type: 'BOTNET', homeX: 64, homeY: 240, rowIdx: 2, squad: 2 },
        { type: 'BOTNET', homeX: 416, homeY: 240, rowIdx: 2, squad: 3 },
        { type: 'BOTNET', homeX: 190, homeY: 268, rowIdx: 3, squad: 4 },
        { type: 'BOTNET', homeX: 290, homeY: 268, rowIdx: 3, squad: 5 },
        { type: 'INTERCEPTOR', homeX: 122, homeY: 268, rowIdx: 3, squad: 4 },
        { type: 'INTERCEPTOR', homeX: 358, homeY: 268, rowIdx: 3, squad: 5 },
        { type: 'INTERCEPTOR', homeX: 156, homeY: 312, rowIdx: 3, squad: 4 },
        { type: 'INTERCEPTOR', homeX: 212, homeY: 312, rowIdx: 3, squad: 4 },
        { type: 'INTERCEPTOR', homeX: 268, homeY: 312, rowIdx: 3, squad: 5 },
        { type: 'INTERCEPTOR', homeX: 324, homeY: 312, rowIdx: 3, squad: 5 },
        { type: 'DRONE', homeX: 86, homeY: 312, rowIdx: 3, squad: 4 },
        { type: 'DRONE', homeX: 394, homeY: 312, rowIdx: 3, squad: 5 }
      );
    }
  } else if (GHOST_FORMATIONS.includes(style)) {
    if (style === 'GHOST_PROTOCOL') {
      // GHOST PROTOCOL [SEC 10+ / HARD] — 17 units, exact 50/50 cost, cost-based swaps ENABLED on outer ring & corners!
      // 12-point Ghost Process ring encircling a central Offense Mirai Legion, flanked by twin upper Flux Enforcers & Drones.
      miraiSpawns.push({
        type: 'MIRAI_LEGION_OFFENSE',
        arch: 'OFFENSE',
        homeX: 240,
        homeY: 220,
        delay: 0.45,
        tightSway: true
      });
      slots.push(
        { type: 'FLUX_ENFORCER', homeX: 60, homeY: 80, rowIdx: 0, squad: 0 },
        { type: 'FLUX_ENFORCER', homeX: 420, homeY: 80, rowIdx: 0, squad: 1 },
        { type: 'DRONE', homeX: 60, homeY: 120, rowIdx: 0, squad: 0 },
        { type: 'DRONE', homeX: 420, homeY: 120, rowIdx: 0, squad: 1 }
      );
      const ghostRing = [
        [240, 100, 0, 0],
        [160, 120, 1, 2],
        [320, 120, 1, 3],
        [100, 160, 1, 2],
        [380, 160, 1, 3],
        [60, 220, 2, 2],
        [420, 220, 2, 3],
        [100, 280, 3, 4],
        [380, 280, 3, 5],
        [160, 320, 3, 4],
        [320, 320, 3, 5],
        [240, 340, 3, 4]
      ];
      ghostRing.forEach(([x, y, rowIdx, squad]) => {
        slots.push({ type: 'GHOST_PROCESS', homeX: x, homeY: y, rowIdx, squad });
      });
    } else if (style === 'BROOD_FEAST') {
      // BROOD FEAST [SEC 10+ / HARD] — 21 units, Cost 46/50, cost-based swaps ENABLED!
      // 1 Centophage prowling a central predator trench beneath 3 incubating Bit Bugs & 3 Ghost Processes,
      // backed by twin Sentries, Pulsars & a lower Botnet cauldron!
      centoidSpawns.push({
        type: 'CENTOPHAGE',
        startX: opts.instant ? 290 : 34,
        startY: 176,
        dirX: 1,
        delay: 0.45
      });
      slots.push(
        { type: 'GHOST_PROCESS', homeX: 62, homeY: 84, rowIdx: 0, squad: 0 },
        { type: 'GHOST_PROCESS', homeX: 418, homeY: 84, rowIdx: 0, squad: 1 },
        { type: 'BIT_BUG', homeX: 240, homeY: 88, rowIdx: 0, squad: 0 },
        { type: 'BOTNET', homeX: 182, homeY: 88, rowIdx: 0, squad: 0 },
        { type: 'BOTNET', homeX: 298, homeY: 88, rowIdx: 0, squad: 1 },
        { type: 'BIT_BUG', homeX: 122, homeY: 122, rowIdx: 1, squad: 2 },
        { type: 'BIT_BUG', homeX: 358, homeY: 122, rowIdx: 1, squad: 3 },
        { type: 'DRONE', homeX: 62, homeY: 146, rowIdx: 1, squad: 2 },
        { type: 'DRONE', homeX: 418, homeY: 146, rowIdx: 1, squad: 3 },
        { type: 'PULSAR', homeX: 68, homeY: 238, rowIdx: 2, squad: 2 },
        { type: 'SENTRY', homeX: 166, homeY: 238, rowIdx: 2, squad: 2 },
        { type: 'SENTRY', homeX: 314, homeY: 238, rowIdx: 2, squad: 3 },
        { type: 'PULSAR', homeX: 412, homeY: 238, rowIdx: 2, squad: 3 },
        { type: 'BOTNET', homeX: 102, homeY: 294, rowIdx: 3, squad: 4 },
        { type: 'BOTNET', homeX: 166, homeY: 306, rowIdx: 3, squad: 4 },
        { type: 'BOTNET', homeX: 314, homeY: 306, rowIdx: 3, squad: 5 },
        { type: 'BOTNET', homeX: 378, homeY: 294, rowIdx: 3, squad: 5 },
        { type: 'DRONE', homeX: 56, homeY: 314, rowIdx: 3, squad: 4 },
        { type: 'DRONE', homeX: 424, homeY: 314, rowIdx: 3, squad: 5 },
        { type: 'GHOST_PROCESS', homeX: 240, homeY: 326, rowIdx: 3, squad: 4 }
      );
    } else if (style === 'SPECTRAL_VAULT') {
      // SPECTRAL VAULT [SEC 10+ / HARD] — 20 units, Cost 43/50, cost-based swaps ENABLED!
      // Fortified Defense Mirai Legion sanctuary locked behind a 3-Sentry ByteShield wall,
      // flanked by 4 perimeter Ghost Process towers & twin rear Bit Bug incubators.
      miraiSpawns.push({
        type: 'MIRAI_LEGION_DEFENSE',
        arch: 'DEFENSE',
        homeX: 240,
        homeY: 168,
        delay: 0.45,
        tightSway: true
      });
      slots.push(
        { type: 'GHOST_PROCESS', homeX: 64, homeY: 92, rowIdx: 0, squad: 0 },
        { type: 'BIT_BUG', homeX: 148, homeY: 86, rowIdx: 0, squad: 0 },
        { type: 'BOTNET', homeX: 210, homeY: 82, rowIdx: 0, squad: 0 },
        { type: 'BOTNET', homeX: 270, homeY: 82, rowIdx: 0, squad: 1 },
        { type: 'BIT_BUG', homeX: 332, homeY: 86, rowIdx: 0, squad: 1 },
        { type: 'GHOST_PROCESS', homeX: 416, homeY: 92, rowIdx: 0, squad: 1 },
        { type: 'INTERCEPTOR', homeX: 108, homeY: 142, rowIdx: 1, squad: 2 },
        { type: 'INTERCEPTOR', homeX: 372, homeY: 142, rowIdx: 1, squad: 3 },
        { type: 'GHOST_PROCESS', homeX: 64, homeY: 194, rowIdx: 1, squad: 2 },
        { type: 'GHOST_PROCESS', homeX: 416, homeY: 194, rowIdx: 1, squad: 3 },
        { type: 'BOTNET', homeX: 106, homeY: 214, rowIdx: 2, squad: 2 },
        { type: 'BOTNET', homeX: 374, homeY: 214, rowIdx: 2, squad: 3 },
        { type: 'SENTRY', homeX: 106, homeY: 268, rowIdx: 2, squad: 2 },
        { type: 'SENTRY', homeX: 240, homeY: 284, rowIdx: 2, squad: 2 },
        { type: 'SENTRY', homeX: 374, homeY: 268, rowIdx: 2, squad: 3 },
        { type: 'INTERCEPTOR', homeX: 64, homeY: 322, rowIdx: 3, squad: 4 },
        { type: 'BOTNET', homeX: 174, homeY: 326, rowIdx: 3, squad: 4 },
        { type: 'BOTNET', homeX: 306, homeY: 326, rowIdx: 3, squad: 5 },
        { type: 'INTERCEPTOR', homeX: 416, homeY: 322, rowIdx: 3, squad: 5 }
      );
    } else if (style === 'DEAD_SIGNAL') {
      // DEAD SIGNAL [SEC 10+ / HARD] — 21 units, Cost 42/50, cost-based swaps ENABLED!
      // Glitch-horror radar crosshair: Metamorph sniper core encircled by a 6-Ghost hex cross,
      // twin Pulsar wingtips, and diagonal Interceptor & Drone spearheads.
      slots.push(
        { type: 'DRONE', homeX: 162, homeY: 74, rowIdx: 0, squad: 0 },
        { type: 'DRONE', homeX: 318, homeY: 74, rowIdx: 0, squad: 1 },
        { type: 'GHOST_PROCESS', homeX: 240, homeY: 86, rowIdx: 0, squad: 0 },
        { type: 'INTERCEPTOR', homeX: 78, homeY: 92, rowIdx: 0, squad: 0 },
        { type: 'INTERCEPTOR', homeX: 402, homeY: 92, rowIdx: 0, squad: 1 },
        { type: 'GHOST_PROCESS', homeX: 150, homeY: 126, rowIdx: 1, squad: 2 },
        { type: 'GHOST_PROCESS', homeX: 330, homeY: 126, rowIdx: 1, squad: 3 },
        { type: 'PULSAR', homeX: 68, homeY: 174, rowIdx: 2, squad: 2 },
        { type: 'METAMORPH', homeX: 240, homeY: 174, rowIdx: 1, squad: 0 },
        { type: 'PULSAR', homeX: 412, homeY: 174, rowIdx: 2, squad: 3 },
        { type: 'GHOST_PROCESS', homeX: 150, homeY: 224, rowIdx: 2, squad: 2 },
        { type: 'GHOST_PROCESS', homeX: 330, homeY: 224, rowIdx: 2, squad: 3 },
        { type: 'INTERCEPTOR', homeX: 78, homeY: 258, rowIdx: 3, squad: 4 },
        { type: 'INTERCEPTOR', homeX: 402, homeY: 258, rowIdx: 3, squad: 5 },
        { type: 'GHOST_PROCESS', homeX: 240, homeY: 274, rowIdx: 3, squad: 4 },
        { type: 'DRONE', homeX: 110, homeY: 308, rowIdx: 3, squad: 4 },
        { type: 'INTERCEPTOR', homeX: 168, homeY: 308, rowIdx: 3, squad: 4 },
        { type: 'INTERCEPTOR', homeX: 312, homeY: 308, rowIdx: 3, squad: 5 },
        { type: 'DRONE', homeX: 370, homeY: 308, rowIdx: 3, squad: 5 },
        { type: 'DRONE', homeX: 208, homeY: 338, rowIdx: 3, squad: 4 },
        { type: 'DRONE', homeX: 272, homeY: 338, rowIdx: 3, squad: 5 }
      );
    }
  } else if (style === 'MIRAGE_SWEEP') {
    // Sector 01 Wave 2+ Vanguard: Spoof decoy screen flanking twin V1 Enforcers (Cost 20)
    [[176, 94], [304, 94]].forEach(([x, y], i) => {
      slots.push({ type: 'V1_ENFORCER', homeX: x, homeY: y, rowIdx: 0, squad: i });
    });
    [[72, 118], [408, 118], [118, 174], [362, 174], [64, 234], [416, 234]].forEach(([x, y], i) => {
      slots.push({ type: 'SPOOF', homeX: x, homeY: y, rowIdx: 1 + Math.floor(i / 2), squad: i % 2 });
    });
    [[188, 162], [240, 148], [292, 162], [178, 214], [240, 200], [302, 214]].forEach(([x, y], i) => {
      slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: i < 3 ? 1 : 2, squad: i < 3 ? 2 : 3 });
    });
    [[146, 268], [208, 260], [272, 260], [334, 268]].forEach(([x, y], i) => {
      slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: 4 + (i % 2) });
    });
  } else if (style === 'LANCER_SPEARHEAD') {
    // Sector 01 Wave 3+ Vanguard: 4 Lancers forming twin stepped-march siege lanes with Spoof flanks (Cost 26)
    [[188, 88], [292, 88]].forEach(([x, y], i) => {
      slots.push({ type: 'V1_ENFORCER', homeX: x, homeY: y, rowIdx: 0, squad: i });
    });
    [[108, 134], [372, 134], [176, 176], [304, 176]].forEach(([x, y], i) => {
      slots.push({ type: 'LANCER', homeX: x, homeY: y, rowIdx: i < 2 ? 1 : 2, squad: i % 2 });
    });
    [[58, 186], [422, 186], [96, 244], [384, 244]].forEach(([x, y], i) => {
      slots.push({ type: 'SPOOF', homeX: x, homeY: y, rowIdx: 2 + Math.floor(i / 2), squad: 2 + (i % 2) });
    });
    [[240, 142], [240, 198], [164, 236], [316, 236]].forEach(([x, y], i) => {
      slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 2, squad: 3 });
    });
    [[118, 294], [166, 290], [216, 286], [264, 286], [314, 290], [362, 294]].forEach(([x, y], i) => {
      slots.push({ type: 'DRONE', homeX: x, homeY: y, rowIdx: 3, squad: 4 + (i % 2) });
    });
  } else if (style === 'BLADE_SWARM') {
    // Sector 05+ / HARD Wraith formation: 3-Wraith razor crown over Lancer lanes & Spoof decoys (Cost 31)
    [[116, 98], [240, 82], [364, 98]].forEach(([x, y], i) => {
      slots.push({ type: 'WRAITH', homeX: x, homeY: y, rowIdx: 0, squad: i % 2 });
    });
    [[90, 164], [186, 152], [294, 152], [390, 164]].forEach(([x, y], i) => {
      slots.push({ type: 'LANCER', homeX: x, homeY: y, rowIdx: 1, squad: i < 2 ? 0 : 1 });
    });
    [[56, 226], [140, 214], [240, 206], [340, 214], [424, 226], [240, 260]].forEach(([x, y], i) => {
      slots.push({ type: 'SPOOF', homeX: x, homeY: y, rowIdx: 2, squad: 2 + (i % 2) });
    });
    [[102, 276], [182, 274], [298, 274], [378, 276]].forEach(([x, y], i) => {
      slots.push({ type: 'INTERCEPTOR', homeX: x, homeY: y, rowIdx: 3, squad: 4 });
    });
    [[64, 118], [416, 118], [148, 318], [332, 318]].forEach(([x, y], i) => {
      slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 3, squad: 5 });
    });
  } else if (style === 'RAZOR_CITADEL') {
    // Sector 05+ / HARD Wraith formation: 4 Wraith diamond surrounding Solo Polymorph + Lancer bastion (Cost 35)
    [[240, 78], [98, 128], [382, 128], [240, 186]].forEach(([x, y], i) => {
      slots.push({ type: 'WRAITH', homeX: x, homeY: y, rowIdx: i === 3 ? 2 : 0, squad: i % 2 });
    });
    slots.push({ type: 'POLYMORPH', homeX: 240, homeY: 132, rowIdx: 1, squad: 0 });
    [[168, 108], [312, 108]].forEach(([x, y], i) => {
      slots.push({ type: 'V1_ENFORCER', homeX: x, homeY: y, rowIdx: 0, squad: i });
    });
    [[74, 212], [164, 226], [316, 226], [406, 212]].forEach(([x, y], i) => {
      slots.push({ type: 'LANCER', homeX: x, homeY: y, rowIdx: 2, squad: i < 2 ? 2 : 3 });
    });
    [[114, 278], [198, 274], [282, 274], [366, 278]].forEach(([x, y], i) => {
      slots.push({ type: 'SPOOF', homeX: x, homeY: y, rowIdx: 3, squad: 4 });
    });
    [[60, 290], [156, 318], [324, 318], [420, 290]].forEach(([x, y], i) => {
      slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 3, squad: 5 });
    });
  } else if (style === 'DRAGONFLY_NEST') {
    // Sector 05+ / HARD Zero-Enforcer formation: Center Offense Mirai Legion flanked by 3 Wraiths & Spoofs (Cost 29)
    miraiSpawns.push(
      { type: 'MIRAI_LEGION_OFFENSE', arch: 'OFFENSE', homeX: 240, homeY: 158, delay: 0.4, tightSway: true }
    );
    [[240, 78], [86, 144], [394, 144]].forEach(([x, y], i) => {
      slots.push({ type: 'WRAITH', homeX: x, homeY: y, rowIdx: 0, squad: i % 2 });
    });
    [[122, 232], [358, 232]].forEach(([x, y], i) => {
      slots.push({ type: 'LANCER', homeX: x, homeY: y, rowIdx: 2, squad: i });
    });
    [[64, 212], [416, 212], [86, 286], [186, 282], [294, 282], [394, 286]].forEach(([x, y], i) => {
      slots.push({ type: 'SPOOF', homeX: x, homeY: y, rowIdx: 3, squad: 2 + (i % 2) });
    });
    [[138, 92], [342, 92], [194, 326], [286, 326]].forEach(([x, y], i) => {
      slots.push({ type: 'BOTNET', homeX: x, homeY: y, rowIdx: 3, squad: 4 + (i % 2) });
    });
  } else {
    // 5 Base Formations: PHALANX, CHEVRON, TWIN_FLANKS, DIAMOND, ARCH
    // Keep Sector 01 Wave 1 classic; weave Spoof flanks starting Wave 2 and Lancer wing slots starting Wave 3!
    const allowSpoofInBase = !!game.hardMode || secForUnlocks >= 2 || waveNum >= SPOOF_START_WAVE;
    const allowLancerInBase = !!game.hardMode || secForUnlocks >= 2 || waveNum >= LANCER_START_WAVE;
    top.types.forEach((type, idx) => {
      const pos = shapeSlotPosition(style, top.xs[idx], 92, 0, idx, top.types.length);
      slots.push({ type, homeX: pos.x, homeY: pos.y, rowIdx: 0, squad: idx % 2 });
    });

    // Interceptors: Wave 1 = 1 row (6); Waves 2-4 & Hard Mode = 2 full rows (12)
    const interceptorRows = (fullFormation || waveNum >= 2) ? 2 : 1;
    for (let r = 0; r < interceptorRows; r++) {
      for (let c = 0; c < 6; c++) {
        const pos = shapeSlotPosition(style, 80 + c * 64, 152 + r * 42, 1 + r, c, 6);
        const unitType = (allowLancerInBase && r === 0 && (c === 0 || c === 5)) ? 'LANCER' : 'INTERCEPTOR';
        slots.push({
          type: unitType,
          homeX: pos.x,
          homeY: pos.y,
          rowIdx: 1 + r,
          squad: 2 + (c >= 3 ? 1 : 0)
        });
      }
    }

    // Drones: Wave 1-2 = 1 row (8); Wave 3 = 1 full + 4 inner (12); Wave 4 & Hard Mode = 2 full rows (16)
    const droneRowStartY = interceptorRows === 1 ? 210 : 238;
    const droneRows = (fullFormation || waveNum >= 3) ? 2 : 1;
    for (let r = 0; r < droneRows; r++) {
      const partialSecondRow = !fullFormation && waveNum === 3 && r === 1;
      const cols = partialSecondRow ? [2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6, 7];
      for (const c of cols) {
        const pos = shapeSlotPosition(style, 54 + c * 53, droneRowStartY + r * 38, 3 + r, c, 8);
        const unitType = (allowSpoofInBase && r === 0 && (c === 0 || c === 7)) ? 'SPOOF' : 'DRONE';
        slots.push({
          type: unitType,
          homeX: pos.x,
          homeY: pos.y,
          rowIdx: 3 + r,
          squad: 4 + (c % 2)
        });
      }
    }
  }

  // Cost-Based Enemy Swap System (5% per mob per wave, strictly +-1 tier!)
  // Choreographed custom full formations (Malware Syndicate & Phage Overflow) preserve exact unit composition & coordinates.
  if (!opts.skipSwaps && !isExactCustomForm) {
    slots = applyCostBasedSwaps(slots, sec, !!game.hardMode, waveNum);
  }

  // Sector 04+ Start-of-Round Bit Bugs: at most 3 initial Bit Bugs can appear per round start!
  const secUnlocksBug = game.hardMode ? Math.max(sec, HARD_MODE_MAX_UNLOCK_SECTOR) : sec;
  if (!opts.skipSwaps && !opts.forcedStyle && !opts.instant && !isExactCustomForm && secUnlocksBug >= BIT_BUG_START_SECTOR) {
    const existingBugs = slots.filter(s => s.type === 'BIT_BUG').length;
    if (existingBugs === 0) {
      const bugChance = sec === BIT_BUG_START_SECTOR ? 0.45 : 0.22;
      if (Math.random() < bugChance) {
        const count = 1 + Math.floor(Math.random() * BIT_BUG_MAX_INITIAL); // 1..3 max!
        const xs = count === 1 ? [240] : (count === 2 ? [150, 330] : [116, 240, 364]);
        for (let b = 0; b < count; b++) {
          slots.push({
            type: 'BIT_BUG',
            homeX: xs[b],
            homeY: 164 + (b === 1 && count === 3 ? -16 : 0),
            rowIdx: 1,
            squad: 2 + (b % 2),
            noSwap: true
          });
        }
      }
    }
  }

  // Extract any Centoid / Super Centoid / Centophage or Mirai Legion created by cost swaps
  const regularSlots = [];
  for (const s of slots) {
    if (s.type === 'CENTOID' || s.type === 'ALPHA_CENTOID' || s.type === 'CENTOPHAGE') {
      centoidSpawns.push({
        type: s.type,
        startX: opts.instant ? clamp(s.homeX, 110, LOGICAL_W - 110) : (s.homeX < LOGICAL_W * 0.5 ? 34 : LOGICAL_W - 34),
        startY: clamp(s.homeY, 86, 240),
        dirX: s.homeX < LOGICAL_W * 0.5 ? 1 : -1,
        delay: 0.65 + centoidSpawns.length * 0.55
      });
    } else if (s.type === 'MIRAI_LEGION' || s.type === 'MIRAI_LEGION_OFFENSE' || s.type === 'MIRAI_LEGION_DEFENSE') {
      const arch = s.type === 'MIRAI_LEGION_DEFENSE'
        ? 'DEFENSE'
        : (s.type === 'MIRAI_LEGION_OFFENSE' ? 'OFFENSE' : (Math.random() < 0.5 ? 'OFFENSE' : 'DEFENSE'));
      const baseHomeX = clamp(s.homeX, 108, LOGICAL_W - 108);
      const baseHomeY = clamp(s.homeY + 64, 148, 212);
      // Avoid stacking a swapped-in Mirai Legion directly on top of an existing Legion
      let legX = baseHomeX;
      let legY = baseHomeY;
      if (miraiSpawns.some(ms => Math.hypot(ms.homeX - legX, ms.homeY - legY) < 96)) {
        const candidates = [
          [118, 168], [362, 168], [240, 152], [126, 232], [354, 232], [240, 216]
        ];
        let bestSpot = [legX, legY];
        let bestClear = -1;
        for (const [cx, cy] of candidates) {
          const clear = Math.min(...miraiSpawns.map(ms => Math.hypot(ms.homeX - cx, ms.homeY - cy)));
          if (clear > bestClear) {
            bestClear = clear;
            bestSpot = [cx, cy];
          }
        }
        [legX, legY] = bestSpot;
      }
      miraiSpawns.push({
        type: arch === 'DEFENSE' ? 'MIRAI_LEGION_DEFENSE' : 'MIRAI_LEGION_OFFENSE',
        arch,
        homeX: legX,
        homeY: legY,
        delay: 0.55 + miraiSpawns.length * 0.45,
        tightSway: true
      });
    } else {
      regularSlots.push(s);
    }
  }

  // Vanguard Positioning for swapped-in SENTRY units:
  // When a Sentry swaps onto the back row, move it down into an open front/middle guard spot
  // without overlapping existing ships, other Sentry ByteShields (74px wide), or Mirai Legion cores.
  if (!isExactCustomForm) {
    const isSentrySpotClear = (self, cx, cy) => {
      for (const o of regularSlots) {
        if (o === self) continue;
        const needX = o.type === 'SENTRY' ? 74 : 46;
        const needY = o.type === 'SENTRY' ? 42 : 34;
        if (Math.abs(o.homeX - cx) < needX && Math.abs(o.homeY - cy) < needY) return false;
      }
      for (const ms of miraiSpawns) {
        if (Math.hypot(ms.homeX - cx, ms.homeY - cy) < 62) return false;
      }
      return true;
    };
    const minSentryClearance = (self, cx, cy) => {
      let best = Infinity;
      for (const o of regularSlots) {
        if (o === self) continue;
        const d = Math.hypot((o.homeX - cx) * (o.type === 'SENTRY' ? 0.65 : 1), o.homeY - cy);
        if (d < best) best = d;
      }
      for (const ms of miraiSpawns) {
        const d = Math.hypot(ms.homeX - cx, ms.homeY - cy) - 18;
        if (d < best) best = d;
      }
      return best;
    };
    const xOffsets = [0, -28, 28, -56, 56, -84, 84, -112, 112, -140, 140];
    for (const s of regularSlots) {
      if (s.type === 'SENTRY' && (s.rowIdx === 0 || s.homeY < 168)) {
        const origX = clamp(s.homeX, 54, LOGICAL_W - 54);
        const prefY = clamp(s.homeY + 116, 198, 268);
        const yBands = [prefY, 224, 256, 290, 314, 332];
        let bestClear = null;
        let bestClearScore = Infinity;
        let bestFallback = { x: origX, y: 314 };
        let bestFallbackDist = -Infinity;
        for (const cy of yBands) {
          for (const ox of xOffsets) {
            const cx = clamp(origX + ox, 54, LOGICAL_W - 54);
            if (isSentrySpotClear(s, cx, cy)) {
              const score = Math.abs(cx - origX) + Math.abs(cy - prefY) * 0.85;
              if (score < bestClearScore) {
                bestClearScore = score;
                bestClear = { x: cx, y: cy };
              }
            } else if (!bestClear) {
              const clr = minSentryClearance(s, cx, cy);
              if (clr > bestFallbackDist) {
                bestFallbackDist = clr;
                bestFallback = { x: cx, y: cy };
              }
            }
          }
        }
        const chosen = bestClear || bestFallback;
        s.homeX = chosen.x;
        s.homeY = chosen.y;
        s.rowIdx = chosen.y >= 280 ? 3 : 2;
      }
    }
  }

  regularSlots.sort((a, b) => a.squad - b.squad);
  const entryDur = Math.max(1.12, 1.46 - sec * 0.025);

  if (opts.instant) {
    // Instant Sandbox deployment — place directly in FORMATION without entry swoop!
    for (const s of regularSlots) {
      spawnEnemyFromItem(game, {
        type: s.type,
        homeX: s.homeX,
        homeY: s.homeY,
        rowIdx: s.rowIdx,
        path: null,
        instant: true,
        challenge: false,
        challengeElite: false
      });
    }
    for (const cs of centoidSpawns) {
      spawnCentoidChain(game, cs.type, cs.startX, cs.startY, cs.dirX);
    }
    for (const ms of miraiSpawns) {
      spawnMiraiLegion(game, ms.arch, ms.homeX, ms.homeY, {
        instant: true,
        challenge: false,
        tightSway: !!ms.tightSway,
        silent: true
      });
    }
    game.waveQueue = [];
    game.waveSpawnTimer = 0;
    return;
  }

  game.waveQueue.push(...buildWaveEntryQueue(entryPattern, regularSlots, entryDur));

  centoidSpawns.forEach((cs) => {
    game.waveQueue.push({
      delay: cs.delay,
      type: cs.type,
      isCentoidSpawn: true,
      startX: cs.startX,
      startY: cs.startY,
      dirX: cs.dirX,
      homeX: cs.startX,
      homeY: cs.startY,
      challenge: false,
      challengeElite: false
    });
  });

  miraiSpawns.forEach((ms) => {
    game.waveQueue.push({
      delay: ms.delay,
      type: ms.type,
      homeX: ms.homeX,
      homeY: ms.homeY,
      tightSway: !!ms.tightSway,
      silent: true,
      challenge: false,
      challengeElite: false
    });
  });

  game.waveQueue.sort((a, b) => a.delay - b.delay);
  game.waveSpawnTimer = 0;
}

function applyChallengeMiraiSwaps(items, effSec, hardMode = false) {
  const secForUnlocks = hardMode ? Math.max(effSec, HARD_MODE_MAX_UNLOCK_SECTOR) : effSec;
  const canBotnet = secForUnlocks >= BOTNET_START_SECTOR;
  const canPolymorph = secForUnlocks >= POLYMORPH_START_SECTOR;
  if (!canBotnet && !canPolymorph) return;

  for (const it of items) {
    if (!it || it.isCentoidSpawn || it.challengeGuard || isMasterEnemyType(it.type)) continue;
    if (it.type === 'BOTNET' || it.type === 'POLYMORPH') continue;

    if (canBotnet && (it.type === 'DRONE' || it.type === 'INTERCEPTOR')) {
      if (Math.random() < CHALLENGE_MIRAI_SWAP_CHANCE) {
        it.type = 'BOTNET';
      }
    } else if (
      canPolymorph &&
      (it.type === 'V1_ENFORCER' || it.type === 'FLUX_ENFORCER' || it.type === 'NULL_ENFORCER' || it.type === 'PULSAR')
    ) {
      if (Math.random() < CHALLENGE_MIRAI_SWAP_CHANCE) {
        it.type = 'POLYMORPH';
      }
    }
  }
}

export function buildChallengeWaveQueue(game, challengeNum) {
  // Classic 5-stream Challenge roster (solo Botnets & solo Polymorphs swap in at 2% chance!)
  const types = ['DRONE', 'INTERCEPTOR', 'V1_ENFORCER', 'INTERCEPTOR', 'DRONE'];
  game.challengeTotal = 40;

  for (let s = 0; s < 5; s++) {
    const fromLeft = s % 2 === 0;
    for (let i = 0; i < 8; i++) {
      const p0 = { x: fromLeft ? -26 : LOGICAL_W + 26, y: 90 + (s * 42) };
      const p1 = { x: fromLeft ? 380 : 100, y: 260 + (i % 2) * 45 };
      const p2 = { x: fromLeft ? 90 : 390, y: 420 };
      const p3 = { x: fromLeft ? LOGICAL_W + 36 : -36, y: 160 + (s * 30) };
      game.waveQueue.push({
        delay: s * 2.3 + i * 0.15,
        type: types[s],
        homeX: p3.x,
        homeY: p3.y,
        path: [p0, p1, p2, p3],
        challenge: true,
        challengeElite: false
      });
    }
  }

  // Starting at Challenge 2 (after Sec 04): 2x HP Elite Raiders;
  // Starting at Challenge 3 (after Sec 06) / Hard Mode H-CH.01+: Guarded Master Enforcer Battle Groups!
  if (challengeNum >= CHALLENGE_ELITE_START) {
    const eliteRaids = challengeNum === CHALLENGE_ELITE_START
      ? [
          { delay: 2.2, type: 'FLUX_ENFORCER', dir: 1, laneY: 98, speed: 64 },
          { delay: 6.2, type: 'NULL_ENFORCER', dir: -1, laneY: 148, speed: 64 }
        ]
      : (challengeNum >= 4
        ? [
            // Normal Ch.4+ / Hard Mode H-CH.02+: 3 Guarded Master Enforcer Battle Groups!
            { delay: 1.8, type: 'MASTER_FLUX_ENFORCER', dir: 1, laneY: 96, speed: 54, guardGroup: 'MASTER_G1' },
            { delay: 5.4, type: 'MASTER_NULL_ENFORCER', dir: -1, laneY: 146, speed: 54, guardGroup: 'MASTER_G2' },
            { delay: 9.0, type: challengeNum % 2 === 0 ? 'MASTER_NULL_ENFORCER' : 'MASTER_FLUX_ENFORCER', dir: 1, laneY: 186, speed: 56, guardGroup: 'MASTER_G3' }
          ]
        : [
            // Normal Ch.3 (after Sec 06) & Hard Mode H-CH.01: Elite Raider + 2 Guarded Master Enforcers!
            { delay: 1.6, type: challengeNum % 2 === 0 ? 'NULL_ENFORCER' : 'FLUX_ENFORCER', dir: 1, laneY: 86, speed: 64 },
            { delay: 4.2, type: 'MASTER_FLUX_ENFORCER', dir: 1, laneY: 132, speed: 52, guardGroup: 'MASTER_G1' },
            { delay: 8.4, type: 'MASTER_NULL_ENFORCER', dir: -1, laneY: 158, speed: 52, guardGroup: 'MASTER_G2' }
          ]);

    const guardOffsets = [
      { ox: 0, oy: 50, type: 'INTERCEPTOR' },
      { ox: -44, oy: 36, type: 'INTERCEPTOR' },
      { ox: 44, oy: 36, type: 'INTERCEPTOR' },
      { ox: -62, oy: -4, type: 'DRONE' },
      { ox: 62, oy: -4, type: 'DRONE' }
    ];

    for (const raid of eliteRaids) {
      game.challengeTotal++;
      const startX = raid.dir > 0 ? -48 : LOGICAL_W + 48;
      game.waveQueue.push({
        delay: raid.delay,
        type: raid.type,
        homeX: LOGICAL_W * 0.5,
        homeY: raid.laneY,
        path: null,
        challenge: true,
        challengeElite: true,
        startX,
        raidDir: raid.dir,
        raidLaneY: raid.laneY,
        raidSpeed: raid.speed,
        guardGroup: raid.guardGroup || null
      });

      // Spawn a tight protective escort formation shielding each Challenge 5+ Master Enforcer
      if (raid.guardGroup) {
        guardOffsets.forEach((gOff, gIdx) => {
          game.challengeTotal++;
          game.waveQueue.push({
            delay: raid.delay + 0.04,
            type: gOff.type,
            homeX: LOGICAL_W * 0.5,
            homeY: raid.laneY + gOff.oy,
            path: null,
            challenge: true,
            challengeGuard: true,
            startX: startX + gOff.ox,
            startY: raid.laneY + gOff.oy,
            guardTargetGroup: raid.guardGroup,
            guardOx: gOff.ox,
            guardOy: gOff.oy,
            guardIdx: gIdx,
            raidDir: raid.dir
          });
        });
      }
    }
    game.waveQueue.sort((a, b) => a.delay - b.delay);
  }

  // 2% swap-in chance for solo Botnets & solo Polymorphs across both Normal & Hard Challenges!
  const effSec = game.getEffectiveSector ? game.getEffectiveSector() : Math.max(game.sector, challengeNum * CHALLENGE_INTERVAL);
  applyChallengeMiraiSwaps(game.waveQueue, effSec, !!game.hardMode);
  game.challengeBotnetBlitzTimer = CHALLENGE_BOTNET_BLITZ_MIN +
    Math.random() * (CHALLENGE_BOTNET_BLITZ_MAX - CHALLENGE_BOTNET_BLITZ_MIN);

  game.challengeRegTotal = game.waveQueue.length;
  game.challengeTotal = game.waveQueue.length;
  game.challengeRegMastersSpawned = game.waveQueue.filter(it => isMasterEnemyType(it.type)).length;
  game.challengeInExtra = false;
  game.challengeSerpentTimer = 0;
  game.challengeSerpentMax = 0;
  game.challengeSerpentEscaping = false;
  game.waveSpawnTimer = 0;
}

/**
 * Challenges 2+: Builds an extra tactical challenge round — supports all 8 modes
 * (4 classic + 4 new featuring Pulsars, Centoids, Super Centoids & Centophages!),
 * plus direct forcedModeId launching from the Sandbox Challenge Tester!
 */
export function startChallengeExtraRound(game, effChallengeNum, subRound, forcedModeId = null) {
  let mode;
  if (forcedModeId) {
    mode = EXTRA_ROUND_MODES.find(m => m.id === forcedModeId) || EXTRA_ROUND_MODES[0];
  } else {
    const eligible = EXTRA_ROUND_MODES.filter(m => effChallengeNum >= (m.minEffChallenge || 2));
    const pool = eligible.length > 0 ? eligible : EXTRA_ROUND_MODES.slice(0, 4);
    const modeIdx = ((Math.max(0, effChallengeNum - CHALLENGE_EXTRA_ROUND_START) * 2) + Math.max(0, subRound - 1)) % pool.length;
    mode = pool[modeIdx];
  }
  const hardEscalated = !forcedModeId && effChallengeNum >= 4;

  game.challengeInExtra = true;
  game.waveQueue = [];
  game.waveSpawnTimer = 0;
  game.sectorPhase = 'CHALLENGE_BANNER';
  game.phaseTimer = 1.65;
  const chPrefix = game.sandboxChallengeTest
    ? 'CHALLENGE TEST'
    : (game.hardMode ? `H-CH.${String(game.challengeNum).padStart(2, '0')}` : `CH.${String(game.challengeNum).padStart(2, '0')}`);
  game.bannerTitle = game.sandboxChallengeTest
    ? `${chPrefix} // ${mode.id.replaceAll('_', ' ')}`
    : `${chPrefix} // EXTRA ROUND ${subRound}/${game.challengeExtraRounds}`;
  game.bannerSub = hardEscalated ? `${mode.title} [MASTER ESCORT]` : mode.title;
  game.bannerColor = mode.color;
  game.bannerNote = '';
  game.bannerNoteColor = null;
  game.synth.playSectorStart(true);

  const items = [];

  if (mode.id === 'DIAMOND_VORTEX') {
    // 10 ships lock into a rotating orbital diamond around center screen firing radial salvos before peeling off
    const roster = [
      'V1_ENFORCER', 'INTERCEPTOR', 'DRONE', 'INTERCEPTOR', 'DRONE',
      'V1_ENFORCER', 'INTERCEPTOR', 'DRONE', 'INTERCEPTOR', 'DRONE'
    ];
    roster.forEach((type, i) => {
      const baseAngle = (i / roster.length) * Math.PI * 2;
      items.push({
        delay: 0.15 + i * 0.14,
        type,
        homeX: LOGICAL_W * 0.5,
        homeY: 210,
        startX: i % 2 === 0 ? -34 : LOGICAL_W + 34,
        startY: 70 + (i % 5) * 32,
        challenge: true,
        challengeExtra: true,
        extraPattern: 'DIAMOND_VORTEX',
        extraData: {
          clock: 0,
          baseAngle,
          orbitRx: 145,
          orbitRy: 88,
          orbitDir: subRound % 2 === 0 ? -1 : 1,
          peelDelay: 4.5 + i * 0.24,
          shotTimer: 1.55 + (i % 4) * 0.35,
          exitVx: (i % 2 === 0 ? 1 : -1) * (55 + (i % 3) * 35),
          exitVy: 270
        }
      });
    });
  } else if (mode.id === 'TWIN_PINCER') {
    // Two mirrored V-spearhead wings hold flanking crossfire then scissor across the playfield
    const wingTypes = ['V1_ENFORCER', 'INTERCEPTOR', 'INTERCEPTOR', 'DRONE', 'DRONE', 'DRONE'];
    for (const side of [-1, 1]) {
      wingTypes.forEach((type, idx) => {
        const holdX = side < 0 ? 78 + (idx % 3) * 34 : LOGICAL_W - 78 - (idx % 3) * 34;
        const holdY = 110 + Math.floor(idx / 3) * 52 + (idx % 3) * 22;
        items.push({
          delay: 0.18 + idx * 0.16,
          type,
          homeX: holdX,
          homeY: holdY,
          startX: side < 0 ? -36 : LOGICAL_W + 36,
          startY: 64 + idx * 24,
          challenge: true,
          challengeExtra: true,
          extraPattern: 'TWIN_PINCER',
          extraData: {
            clock: 0,
            side,
            holdX,
            holdY,
            holdDur: 2.3 + idx * 0.16,
            shotTimer: 1.05 + idx * 0.24,
            scissorAngle: side < 0 ? Math.PI * 0.32 : Math.PI * 0.68
          }
        });
      });
    }
  } else if (mode.id === 'HELIX_BARRAGE') {
    // 12 interwoven ships descend in a double-helix DNA wave + 1 Elite Enforcer escort
    for (let i = 0; i < 12; i++) {
      const strand = i % 2;
      const type = i % 3 === 0 ? 'INTERCEPTOR' : 'DRONE';
      items.push({
        delay: 0.2 + Math.floor(i / 2) * 0.42 + strand * 0.1,
        type,
        homeX: LOGICAL_W * 0.5,
        homeY: 160,
        startX: LOGICAL_W * 0.5 + (strand === 0 ? -130 : 130),
        startY: -30,
        challenge: true,
        challengeExtra: true,
        extraPattern: 'HELIX_BARRAGE',
        extraData: {
          clock: 0,
          phase: strand * Math.PI,
          amp: 148,
          vy: 112,
          shotTimer: 0.95 + (i % 3) * 0.35
        }
      });
    }
    // Escort Elite Enforcer raider sweeping across the top
    const eliteType = effChallengeNum % 2 === 0 ? 'FLUX_ENFORCER' : 'NULL_ENFORCER';
    items.push({
      delay: 1.4,
      type: eliteType,
      homeX: LOGICAL_W * 0.5,
      homeY: 102,
      path: null,
      challenge: true,
      challengeElite: true,
      startX: -44,
      raidDir: 1,
      raidLaneY: 102,
      raidSpeed: 64
    });
  } else if (mode.id === 'PHALANX_ASSAULT') {
    // PHALANX_ASSAULT: Fortified advancing battle wall + outer S-loop flankers (randomized Flux/Null order!)
    const wallTypes = shuffleArray(['V1_ENFORCER', 'FLUX_ENFORCER', 'V1_ENFORCER', 'NULL_ENFORCER', 'V1_ENFORCER']);
    const wallXs = [86, 163, 240, 317, 394];
    wallTypes.forEach((type, idx) => {
      items.push({
        delay: 0.25 + idx * 0.12,
        type,
        homeX: wallXs[idx],
        homeY: 90,
        startX: wallXs[idx],
        startY: -36,
        challenge: true,
        challengeExtra: true,
        extraPattern: 'PHALANX_ASSAULT',
        extraData: {
          clock: 0,
          role: 'WALL',
          laneX: wallXs[idx],
          shotTimer: 1.15 + (idx % 2) * 0.45,
          wingFired: false
        }
      });
    });

    for (let f = 0; f < 6; f++) {
      const side = f % 2 === 0 ? -1 : 1;
      items.push({
        delay: 0.9 + f * 0.55,
        type: 'INTERCEPTOR',
        homeX: side < 0 ? 52 : LOGICAL_W - 52,
        homeY: 120,
        startX: side < 0 ? 42 : LOGICAL_W - 42,
        startY: -32,
        challenge: true,
        challengeExtra: true,
        extraPattern: 'PHALANX_ASSAULT',
        extraData: {
          clock: 0,
          role: 'FLANKER',
          side,
          shotTimer: 0.72
        }
      });
    }
  } else if (mode.id === 'TESLA_SURGE_TRIAL') {
    // Challenge 5: Twin sweeping Pulsar batteries + Interceptor crossfire + Flux/Null Raider!
    const pulsarCoords = [
      { holdX: 94, holdY: 124, side: -1, delay: 0.25 },
      { holdX: 386, holdY: 124, side: 1, delay: 0.45 },
      { holdX: 164, holdY: 194, side: -1, delay: 0.85 },
      { holdX: 316, holdY: 194, side: 1, delay: 1.05 }
    ];
    pulsarCoords.forEach((pc, idx) => {
      items.push({
        delay: pc.delay,
        type: 'PULSAR',
        homeX: pc.holdX,
        homeY: pc.holdY,
        startX: pc.side < 0 ? -36 : LOGICAL_W + 36,
        startY: 88 + idx * 24,
        challenge: true,
        challengeExtra: true,
        extraPattern: 'TESLA_SWEEP',
        extraData: {
          clock: 0,
          side: pc.side,
          holdX: pc.holdX,
          holdY: pc.holdY,
          holdDur: 6.2 + idx * 0.4,
          shotTimer: 1.2 + idx * 0.25
        }
      });
    });
    for (let i = 0; i < 8; i++) {
      const strand = i % 2;
      items.push({
        delay: 0.55 + Math.floor(i / 2) * 0.55 + strand * 0.12,
        type: i % 2 === 0 ? 'INTERCEPTOR' : 'DRONE',
        homeX: LOGICAL_W * 0.5,
        homeY: 150,
        startX: LOGICAL_W * 0.5 + (strand === 0 ? -125 : 125),
        startY: -30,
        challenge: true,
        challengeExtra: true,
        extraPattern: 'HELIX_BARRAGE',
        extraData: {
          clock: 0,
          phase: strand * Math.PI,
          amp: 145,
          vy: 118,
          shotTimer: 1.05 + (i % 3) * 0.3
        }
      });
    }
    items.push({
      delay: 1.6,
      type: 'FLUX_ENFORCER',
      homeX: LOGICAL_W * 0.5,
      homeY: 96,
      path: null,
      challenge: true,
      challengeElite: true,
      startX: -46,
      raidDir: 1,
      raidLaneY: 96,
      raidSpeed: 62
    });
  } else if (mode.id === 'SERPENT_STAMPEDE') {
    // Challenge 6: Staggered Centoids & Super Centoid carving through V1 Enforcers & Drones!
    items.push(
      { delay: 0.25, type: 'CENTOID', isCentoidSpawn: true, startX: 34, startY: 120, dirX: 1, homeX: 120, homeY: 120, challenge: true },
      { delay: 0.90, type: 'ALPHA_CENTOID', isCentoidSpawn: true, startX: LOGICAL_W - 34, startY: 190, dirX: -1, homeX: 360, homeY: 190, challenge: true },
      { delay: 1.65, type: 'CENTOID', isCentoidSpawn: true, startX: 34, startY: 256, dirX: 1, homeX: 120, homeY: 256, challenge: true }
    );
    const escortTypes = ['V1_ENFORCER', 'INTERCEPTOR', 'DRONE', 'DRONE'];
    for (const side of [-1, 1]) {
      escortTypes.forEach((type, idx) => {
        const holdX = side < 0 ? 74 + idx * 28 : LOGICAL_W - 74 - idx * 28;
        const holdY = 104 + idx * 34;
        items.push({
          delay: 0.4 + idx * 0.25,
          type,
          homeX: holdX,
          homeY: holdY,
          startX: side < 0 ? -36 : LOGICAL_W + 36,
          startY: 70 + idx * 20,
          challenge: true,
          challengeExtra: true,
          extraPattern: 'TWIN_PINCER',
          extraData: {
            clock: 0,
            side,
            holdX,
            holdY,
            holdDur: 3.4 + idx * 0.25,
            shotTimer: 1.15 + idx * 0.28,
            scissorAngle: side < 0 ? Math.PI * 0.34 : Math.PI * 0.66
          }
        });
      });
    }
  } else if (mode.id === 'MIRAI_LEGION_SIEGE') {
    // Specialist Challenge: Mirai Legion (Offense or Defense) + orbiting Drones & Botnets!
    const arch = subRound % 2 === 0 ? 'DEFENSE' : 'OFFENSE';
    items.push({
      delay: 0.45,
      type: arch === 'DEFENSE' ? 'MIRAI_LEGION_DEFENSE' : 'MIRAI_LEGION_OFFENSE',
      homeX: LOGICAL_W * 0.5,
      homeY: 148,
      challenge: true
    });
    const escorts = ['BOTNET', 'DRONE', 'BOTNET', 'DRONE', 'DRONE', 'DRONE'];
    escorts.forEach((type, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      items.push({
        delay: 0.2 + i * 0.22,
        type,
        homeX: side < 0 ? 78 : LOGICAL_W - 78,
        homeY: 112 + (i % 3) * 44,
        startX: side < 0 ? -32 : LOGICAL_W + 32,
        startY: 76 + i * 26,
        challenge: true,
        challengeExtra: true,
        extraPattern: 'TWIN_PINCER',
        extraData: {
          clock: 0,
          side,
          holdX: side < 0 ? 76 + (i % 2) * 28 : LOGICAL_W - 76 - (i % 2) * 28,
          holdY: 114 + (i % 3) * 44,
          holdDur: 3.6 + i * 0.2,
          shotTimer: 1.5,
          scissorAngle: side < 0 ? Math.PI * 0.34 : Math.PI * 0.66
        }
      });
    });
  } else if (mode.id === 'PREDATOR_FEEDING_FRENZY') {
    // Challenge 7: Master Centophage prowling an arena packed with orbiting prey + Pulsar!
    items.push(
      { delay: 0.55, type: 'CENTOPHAGE', isCentoidSpawn: true, startX: 34, startY: 184, dirX: 1, homeX: 160, homeY: 184, challenge: true }
    );
    const orbitPrey = ['V1_ENFORCER', 'INTERCEPTOR', 'DRONE', 'DRONE', 'PULSAR', 'V1_ENFORCER', 'INTERCEPTOR', 'DRONE', 'DRONE', 'INTERCEPTOR'];
    orbitPrey.forEach((type, i) => {
      const baseAngle = (i / orbitPrey.length) * Math.PI * 2;
      items.push({
        delay: 0.12 + i * 0.10,
        type,
        homeX: LOGICAL_W * 0.5,
        homeY: 205,
        startX: i % 2 === 0 ? -34 : LOGICAL_W + 34,
        startY: 74 + (i % 5) * 32,
        challenge: true,
        challengeExtra: true,
        extraPattern: 'DIAMOND_VORTEX',
        extraData: {
          clock: 0,
          baseAngle,
          orbitRx: 152,
          orbitRy: 92,
          orbitDir: 1,
          peelDelay: 7.5 + i * 0.3,
          shotTimer: 1.65 + (i % 4) * 0.35,
          exitVx: (i % 2 === 0 ? 1 : -1) * 75,
          exitVy: 245
        }
      });
    });
  } else {
    // Challenge 8 — APEX_NEXUS_GAUNTLET: Pulsars + Super Centoid + Master Centophage + Master Escort!
    items.push(
      { delay: 0.35, type: 'CENTOPHAGE', isCentoidSpawn: true, startX: 34, startY: 164, dirX: 1, homeX: 140, homeY: 164, challenge: true },
      { delay: 1.05, type: 'ALPHA_CENTOID', isCentoidSpawn: true, startX: LOGICAL_W - 34, startY: 232, dirX: -1, homeX: 340, homeY: 232, challenge: true }
    );
    [[82, 134, -1], [398, 134, 1]].forEach(([hx, hy, side], idx) => {
      items.push({
        delay: 0.25 + idx * 0.2,
        type: 'PULSAR',
        homeX: hx,
        homeY: hy,
        startX: side < 0 ? -36 : LOGICAL_W + 36,
        startY: 96,
        challenge: true,
        challengeExtra: true,
        extraPattern: 'TESLA_SWEEP',
        extraData: {
          clock: 0,
          side,
          holdX: hx,
          holdY: hy,
          holdDur: 7.5,
          shotTimer: 1.3
        }
      });
    });
    const wallTypes = ['FLUX_ENFORCER', 'V1_ENFORCER', 'NULL_ENFORCER', 'V1_ENFORCER'];
    const wallXs = [106, 196, 284, 374];
    wallTypes.forEach((type, idx) => {
      items.push({
        delay: 0.4 + idx * 0.16,
        type,
        homeX: wallXs[idx],
        homeY: 94,
        startX: wallXs[idx],
        startY: -36,
        challenge: true,
        challengeExtra: true,
        extraPattern: 'PHALANX_ASSAULT',
        extraData: {
          clock: 0,
          role: 'WALL',
          laneX: wallXs[idx],
          shotTimer: 1.25 + (idx % 2) * 0.4,
          wingFired: false
        }
      });
    });
  }

  // H-CH.02+ / Ch.6+ Extra Rounds also include an escalated Master Enforcer escort!
  if (hardEscalated && mode.id !== 'HELIX_BARRAGE' && mode.id !== 'APEX_NEXUS_GAUNTLET') {
    const escortType = (effChallengeNum + subRound) % 2 === 0 ? 'MASTER_NULL_ENFORCER' : 'MASTER_FLUX_ENFORCER';
    const dir = subRound % 2 === 0 ? -1 : 1;
    items.push({
      delay: 1.5,
      type: escortType,
      homeX: LOGICAL_W * 0.5,
      homeY: 96,
      path: null,
      challenge: true,
      challengeElite: true,
      startX: dir > 0 ? -48 : LOGICAL_W + 48,
      raidDir: dir,
      raidLaneY: 96,
      raidSpeed: 58
    });
  }

  // 2% swap-in chance for solo Botnets & solo Polymorphs in Challenge Extra Rounds (both Normal & Hard)!
  const effSecExtra = game.getEffectiveSector ? game.getEffectiveSector() : Math.max(game.sector, effChallengeNum * CHALLENGE_INTERVAL);
  applyChallengeMiraiSwaps(items, effSecExtra, !!game.hardMode);
  game.challengeBotnetBlitzTimer = CHALLENGE_BOTNET_BLITZ_MIN +
    Math.random() * (CHALLENGE_BOTNET_BLITZ_MAX - CHALLENGE_BOTNET_BLITZ_MIN);

  items.sort((a, b) => a.delay - b.delay);
  game.challengeTotal += items.length;
  game.challengeExtraTotal = (game.challengeExtraTotal || 0) + items.length;
  game.challengeExtraMastersSpawned =
    (game.challengeExtraMastersSpawned || 0) + items.filter(it => isMasterEnemyType(it.type)).length;
  const hasSerpents = items.some(it =>
    it.isCentoidSpawn || it.type === 'CENTOID' || it.type === 'ALPHA_CENTOID' || it.type === 'CENTOPHAGE'
  );
  game.challengeSerpentTimer = hasSerpents ? CHALLENGE_CENTOID_TIME_LIMIT : 0;
  game.challengeSerpentMax = hasSerpents ? CHALLENGE_CENTOID_TIME_LIMIT : 0;
  game.challengeSerpentEscaping = false;
  game.waveQueue = items;
}

function getInitialDiveHold(type) {
  if (type === 'MASTER_FLUX_ENFORCER' || type === 'MASTER_NULL_ENFORCER') {
    return 8.5 + Math.random() * 3.5;
  }
  if (type === 'FLUX_ENFORCER' || type === 'NULL_ENFORCER' || type === 'PULSAR') {
    return 5.5 + Math.random() * 2.5;
  }
  if (type === 'INTERCEPTOR') {
    return 0.55 + Math.random() * 2.4;
  }
  if (type === 'DRONE') {
    return 0.35 + Math.random() * 2.0;
  }
  return 0;
}

function getRediveHold(type) {
  if (type === 'MASTER_FLUX_ENFORCER' || type === 'MASTER_NULL_ENFORCER') {
    return 6.5 + Math.random() * 3.0;
  }
  if (type === 'FLUX_ENFORCER' || type === 'NULL_ENFORCER' || type === 'PULSAR') {
    return 4.5 + Math.random() * 2.5;
  }
  return 0;
}

export function spawnEnemyFromItem(game, item) {
  if (item.type === 'MIRAI_LEGION_OFFENSE' || item.type === 'MIRAI_LEGION_DEFENSE') {
    const arch = item.type === 'MIRAI_LEGION_DEFENSE' ? 'DEFENSE' : 'OFFENSE';
    const leg = spawnMiraiLegion(
      game,
      arch,
      item.homeX !== undefined ? item.homeX : LOGICAL_W * 0.5,
      item.homeY !== undefined ? item.homeY : 152,
      {
        instant: !!item.instant,
        challenge: !!item.challenge,
        tightSway: !!item.tightSway,
        silent: !!item.silent
      }
    );
    if (item.challenge && leg && leg.botnetIds) {
      // Include the Legion's Botnets in challengeTotal so percentages stay accurate!
      game.challengeTotal += leg.botnetIds.length;
      if (game.challengeInExtra) {
        game.challengeExtraTotal = (game.challengeExtraTotal || 0) + leg.botnetIds.length;
      } else {
        game.challengeRegTotal = (game.challengeRegTotal || 0) + leg.botnetIds.length;
      }
    }
    return;
  }

  if (item.isCentoidSpawn || item.type === 'CENTOID' || item.type === 'ALPHA_CENTOID' || item.type === 'CENTOPHAGE') {
    spawnCentoidChain(
      game,
      item.type,
      item.startX !== undefined ? item.startX : null,
      item.startY !== undefined ? item.startY : (item.homeY !== undefined ? item.homeY : null),
      item.dirX !== undefined ? item.dirX : null
    );
    return;
  }

  const isEnforcer = item.type.endsWith('_ENFORCER');
  const isSpoof = item.type === 'SPOOF';
  const isLancer = item.type === 'LANCER';
  const isWraith = item.type === 'WRAITH';
  const isPulsar = item.type === 'PULSAR';
  const isSentry = item.type === 'SENTRY';
  const isBitBug = item.type === 'BIT_BUG';
  const isGhost = item.type === 'GHOST_PROCESS';
  const isBotnet = item.type === 'BOTNET';
  const isPolymorph = item.type === 'POLYMORPH';
  const isMetamorph = item.type === 'METAMORPH';
  const isMaster = item.type === 'MASTER_FLUX_ENFORCER' || item.type === 'MASTER_NULL_ENFORCER' || isMetamorph;
  const isElite = isMaster || item.type === 'FLUX_ENFORCER' || item.type === 'NULL_ENFORCER' || isPulsar || isPolymorph || isSentry || isBitBug || isGhost || isWraith;
  const isChallengeElite = !!item.challengeElite;
  const isChallengeExtra = !!item.challengeExtra;
  const isChallengeGuard = !!item.challengeGuard;

  // Metamorph = 36 HP; Master Enforcer = 18 HP; Elite / Pulsar / Solo Polymorph = 6 HP; Lancer = 5 HP; Wraith / Sentry / Ghost = 4 HP; Botnet / V1 = 3 HP; Spoof = 2 HP
  const maxHp = isMetamorph
    ? METAMORPH_HP
    : (isMaster
      ? MASTER_ENFORCER_HP
      : (isGhost
        ? GHOST_PROCESS_HP
        : (isWraith
          ? WRAITH_HP
          : (isBitBug
            ? BIT_BUG_INIT_HP
            : (isSentry
              ? SENTRY_HP
              : (isLancer
                ? LANCER_HP
                : (isSpoof
                  ? SPOOF_HP
                  : (isBotnet
                    ? BOTNET_HP
                    : (isPolymorph
                      ? POLYMORPH_HP
                      : (isPulsar
                        ? PULSAR_HP
                        : (isChallengeElite
                          ? ELITE_ENFORCER_HP * 2
                          : (isChallengeGuard
                            ? (item.type === 'INTERCEPTOR' ? 2 : 1)
                            : (isChallengeExtra
                              ? (isElite ? ELITE_ENFORCER_HP : (item.type === 'V1_ENFORCER' ? V1_ENFORCER_HP : 1))
                              : (item.challenge
                                ? 1
                                : (isElite ? ELITE_ENFORCER_HP : (item.type === 'V1_ENFORCER' ? V1_ENFORCER_HP : 1))))))))))))))));

  const ptsForm = isMetamorph
    ? 1600
    : (isMaster
      ? (isChallengeElite ? 2500 : (item.type === 'MASTER_NULL_ENFORCER' ? 850 : 750))
      : (isGhost
        ? 480
        : (isWraith
          ? 440
          : (isBitBug
            ? 400
            : (isSentry
              ? 420
              : (isPolymorph
                ? 420
                : (isLancer
                  ? 210
                  : (isSpoof
                    ? 95
                    : (isBotnet
                      ? 90
                      : (isPulsar
                        ? 380
                        : (isChallengeElite ? 1500 : (isChallengeGuard ? 250 : (isChallengeExtra
                          ? (isElite ? 900 : (isEnforcer ? 350 : 200))
                          : (item.challenge ? 100 : (
                            item.type === 'NULL_ENFORCER' ? 400 :
                            item.type === 'FLUX_ENFORCER' ? 350 :
                            item.type === 'V1_ENFORCER' ? 150 :
                            item.type === 'INTERCEPTOR' ? 80 : 50
                          )))))))))))))));
  const ptsDive = isMetamorph
    ? 2600
    : (isMaster
      ? (isChallengeElite ? 2500 : (item.type === 'MASTER_NULL_ENFORCER' ? 2000 : 1800))
      : (isGhost
        ? 640
        : (isWraith
          ? 920
          : (isBitBug
            ? 450
            : (isSentry
              ? 900
              : (isPolymorph
                ? 900
                : (isLancer
                  ? 460
                  : (isSpoof
                    ? 190
                    : (isBotnet
                      ? 180
                      : (isPulsar
                        ? 950
                        : (isChallengeElite ? 1500 : (isChallengeGuard ? 250 : (isChallengeExtra
                          ? ptsForm
                          : (item.challenge ? 100 : (
                            item.type === 'NULL_ENFORCER' ? 1000 :
                            item.type === 'FLUX_ENFORCER' ? 900 :
                            item.type === 'V1_ENFORCER' ? 400 :
                            item.type === 'INTERCEPTOR' ? 160 : 100
                          )))))))))))))));

  // Bit Bugs NEVER fly into formation — they materialize directly from thin air at their
  // formation slot using the exact same delay & pathDur timing as a flying entry!
  const bitBugMatEntry = isBitBug && !item.instant && !item.challenge;
  const startX = (item.instant || bitBugMatEntry)
    ? item.homeX
    : ((isChallengeElite || isChallengeExtra || isChallengeGuard)
      ? item.startX
      : (item.entryPoints && item.entryPoints.length > 0 ? item.entryPoints[0].x : item.path[0].x));
  const startY = (item.instant || bitBugMatEntry)
    ? item.homeY
    : (isChallengeElite
      ? item.raidLaneY
      : ((isChallengeExtra || isChallengeGuard)
        ? item.startY
        : (item.entryPoints && item.entryPoints.length > 0 ? item.entryPoints[0].y : item.path[0].y)));

  const initState = item.instant
    ? 'FORMATION'
    : (isChallengeElite
      ? 'CHALLENGE_ELITE'
      : (isChallengeGuard
        ? 'CHALLENGE_GUARD'
        : (isChallengeExtra ? 'CHALLENGE_EXTRA' : (item.challenge ? 'CHALLENGE' : 'ENTERING'))));

  const spawned = {
    id: game.enemyIdSeq++,
    type: item.type,
    isEnforcer,
    isElite,
    isMaster,
    isCentoid: false,
    isChallengeElite,
    isChallengeExtra,
    isChallengeGuard,
    hitRadius: isMetamorph ? 27 : (isMaster ? 30 : (isGhost ? 23 : (isWraith ? 23 : (isBitBug ? 21 : (isPulsar ? 25 : (isPolymorph ? 27 : (isElite ? 26 : ((isEnforcer || isLancer) ? 20 : 16)))))))),
    maxHp,
    hp: maxHp,
    ptsForm,
    ptsDive,
    x: startX,
    y: startY,
    homeX: item.homeX,
    homeY: item.homeY,
    rowIdx: item.rowIdx || 0,
    angle: 0,
    state: initState,
    path: item.path || null,
    entryPoints: item.entryPoints || null,
    pathT: 0,
    pathDur: item.pathDur || (item.challenge ? 3.0 : 1.4),
    hitFlash: 0,
    animPhase: Math.random() * Math.PI * 2,
    diveT: 0,
    diveDur: 2.1,
    divePattern: 'SWOOP',
    divePath: null,
    weaveAmp: 0,
    weaveFreq: 0,
    feintSnapped: false,
    feintSnapT: 0.44,
    feintSubCurve: null,
    loopCx: 0,
    loopCy: 0,
    loopR: 48,
    loopDir: 1,
    beamTimer: 0,
    beamShield: 0,
    beamApproachT: 0,
    beamStartX: startX,
    beamStartY: startY,
    beamTargetX: startX,
    beamFlankX: startX,
    hasCapturedShip: false,
    diveReadyTimer: getInitialDiveHold(item.type),
    shotCooldown: isElite ? (1.2 + Math.random() * 0.9) : (0.35 + Math.random() * 0.55),
    pulsarTimer: isPulsar ? PULSAR_FIRE_INTERVAL * (0.45 + Math.random() * 0.55) : 0,
    wingSurgeQueue: 0,
    wingSurgeTimer: 0,
    surgePulse: 0,
    raidDir: item.raidDir || 1,
    raidLaneY: item.raidLaneY || 110,
    raidSpeed: item.raidSpeed || 64,
    raidClock: 0,
    challengeTwinFired: false,
    guardGroup: item.guardGroup || null,
    guardTargetGroup: item.guardTargetGroup || null,
    guardOx: item.guardOx || 0,
    guardOy: item.guardOy || 0,
    guardIdx: item.guardIdx || 0,
    guardClock: 0,
    guardBroken: false,
    masterDiveShotsFired: 0,
    v1DiveShotFired: false,
    attackCycles: 0,
    lastLightAttackMode: null,
    diveNoShoot: false,
    v1Synergy: null,
    speedBuffed: false,
    hpBuffed: false,
    miraiLegionId: null,
    miraiArchetype: (isBotnet || isPolymorph) ? 'SOLO' : null,
    selfOwnerId: null,
    isChallengeBotnet: isBotnet && !!item.challenge,
    challengeBlitzUsed: false,
    challengeRejoinActive: false,
    challengeRejoinTimer: 0,
    blitzCooldown: isBotnet
      ? (BOTNET_POST_ENTRY_MIN_DELAY + Math.random() * (BOTNET_POST_ENTRY_MAX_DELAY - BOTNET_POST_ENTRY_MIN_DELAY))
      : 0,
    blitzTrail: [],
    magnetPulseTimer: 0,
    infectDelayTimer: isPolymorph
      ? ((item.challenge || item.challengeElite || item.challengeExtra) ? 0.45 : POLYMORPH_FORMATION_INFECT_DELAY)
      : 0,
    infectedTimer: 0,
    infectedFireCooldown: 0,
    metamorphShotTimer: isMetamorph
      ? Math.max(
        0.05,
        METAMORPH_FIRE_MIN_INTERVAL +
          Math.random() * (METAMORPH_FIRE_MAX_INTERVAL - METAMORPH_FIRE_MIN_INTERVAL) -
          METAMORPH_SNIPER_TELEGRAPH
      )
      : 0,
    metamorphLockTelegraph: 0,
    metamorphLockMax: METAMORPH_SNIPER_TELEGRAPH,
    metamorphLockX: startX,
    metamorphLockY: LOGICAL_H - 64,
    dmgBySource: isMetamorph ? {} : null,
    resistedPowerup: null,
    adaptTriggered24: false,
    absorbTriggered12: false,
    absorbedType: null,
    absorbedState: null,
    regenRemaining: 0,
    regenTickTimer: 0,
    resistPopupCooldown: 0,
    shieldHp: isSentry ? SENTRY_SHIELD_HP : 0,
    shieldMaxHp: isSentry ? SENTRY_SHIELD_HP : 0,
    shieldState: isSentry ? (item.instant ? 'ACTIVE' : 'NONE') : 'NONE',
    shieldProg: isSentry ? (item.instant ? 1 : 0) : 0,
    shieldFlash: 0,
    sentryFireCheckTimer: isSentry ? SENTRY_FIRE_CHECK_INTERVAL : 0,
    sentryBurstLeft: 0,
    sentryBurstTimer: 0,
    sentryMuzzleFlash: 0,
    sentrySwayClock: isSentry ? (game.formationClock || 0) : 0,
    // Sector 04 Elite: Bit Bug cell-division lineage & thin-air materialization state
    isBitBugClone: false,
    bitBugRootId: isBitBug ? (game.bitBugRootSeq = (game.bitBugRootSeq || 1) + 1) : null,
    bitBugDivCount: 0,
    bitBugCanSplit: isBitBug,
    bitBugSplitTimer: isBitBug ? rollBitBugFirstSplitDelay() : 0,
    bitBugSplitAnim: 0,
    bitBugSplitDur: 0.52,
    bitBugMaterializing: bitBugMatEntry,
    bitBugMatProg: bitBugMatEntry ? 0 : 1,
    bitBugMatSoundPlayed: false,
    bitBugHidden: bitBugMatEntry,
    bitBugSpawnGrace: 0,
    legClock: Math.random() * 10,
    // Sector 10 Elite: Ghost Process / 2nd Form Fatal.ERR state
    ghostPhase: isGhost ? 1 : 0,
    ghostAliveTimer: 0,
    ghostTransforming: 0,
    ghostFatalAge: 0,
    ghostChasing: false,
    ghostLockState: null,
    ghostLockTimer: 0,
    ghostRegenTimer: 0,
    ghostRegenTick: 0,
    ghostRegenTicksLeft: 0,
    ghostFireTimer: isGhost ? (1.4 + Math.random() * 1.0) : 0,
    ghostOffscreen: false,
    ghostWrapTimer: 0,
    ghostMoveAngle: NaN,
    ghostTurnTimer: 0,
    ghostSmokeTrail: isGhost ? [] : null,
    ghostSmokeTimer: 0,
    spoofEarlyBreak: isSpoof && !item.instant && !item.challenge && Math.random() < SPOOF_EARLY_BREAK_CHANCE,
    spoofBreakT: 0.38 + Math.random() * 0.24,
    spoofBrokeEarly: false,
    spoofFakeout: false,
    spoofFakeoutT: 0.40,
    spoofFakeoutDone: false,
    spoofGlitchFlash: 0,
    lancerClock: 0,
    lancerLaneX: item.homeX,
    extraPattern: item.extraPattern || null,
    extraData: item.extraData ? { ...item.extraData } : null
  };
  if (isWraith) initWraithFields(spawned);
  game.enemies.push(spawned);

  if (isChallengeElite) {
    if (isPolymorph) {
      game.spawnPopup(LOGICAL_W * 0.5, startY - 14, 'POLYMORPH INBOUND [6 HP]', MIRAI_PALETTES.SOLO.hexPoly, 1.35);
      return;
    }
    const isNullKind = item.type === 'NULL_ENFORCER' || item.type === 'MASTER_NULL_ENFORCER';
    const label = isMaster
      ? (isNullKind
        ? (item.guardGroup ? 'MASTER NULL + GUARD FORMATION' : 'MASTER NULL RAIDER [18 HP]')
        : (item.guardGroup ? 'MASTER FLUX + GUARD FORMATION' : 'MASTER FLUX RAIDER [18 HP]'))
      : (isNullKind ? 'NULL RAIDER [2X HP]' : 'FLUX RAIDER [2X HP]');
    game.spawnPopup(
      LOGICAL_W * 0.5,
      startY - 14,
      label,
      isNullKind ? COLORS.nullRed : COLORS.cyan,
      1.4
    );
  }
}

/**
 * Direct touch/click enemy spawner used by the Training/Sandbox Arena.
 */
export function spawnDirectEnemy(game, type, x, y) {
  const cx = clamp(x, 34, LOGICAL_W - 34);
  const cy = clamp(y, 58, LOGICAL_H - 120);
  if (type === 'MIRAI_LEGION_OFFENSE' || type === 'MIRAI_LEGION_DEFENSE') {
    const arch = type === 'MIRAI_LEGION_DEFENSE' ? 'DEFENSE' : 'OFFENSE';
    spawnMiraiLegion(game, arch, cx, cy, { instant: true, challenge: false });
    const pal = arch === 'DEFENSE' ? MIRAI_PALETTES.DEFENSE : MIRAI_PALETTES.OFFENSE;
    game.spawnDeleteBurst(cx, cy, pal.hexPoly, 14, 130);
    return;
  }
  if (type === 'CENTOID' || type === 'ALPHA_CENTOID' || type === 'CENTOPHAGE') {
    const dirX = cx < LOGICAL_W * 0.5 ? -1 : 1; // Trail extends inward toward arena center
    spawnCentoidChain(game, type, cx, cy, dirX);
    const burstCol = type === 'CENTOPHAGE'
      ? COLORS.centophageAcid
      : (type === 'ALPHA_CENTOID' ? COLORS.alphaPink : COLORS.centoidGreen);
    game.spawnDeleteBurst(cx, cy, burstCol, 12, 110);
    return;
  }
  spawnEnemyFromItem(game, {
    type,
    homeX: cx,
    homeY: cy,
    rowIdx: 1,
    path: null,
    instant: true,
    challenge: false,
    challengeElite: false
  });
  const col = type === 'METAMORPH'
    ? COLORS.metamorphGold
    : (type === 'GHOST_PROCESS'
      ? COLORS.ghostCyan
      : (type === 'WRAITH'
        ? COLORS.wraithBright
        : (type === 'SPOOF'
          ? COLORS.spoofSky
          : (type === 'LANCER'
            ? COLORS.lancerBronze
            : (type === 'BIT_BUG'
              ? COLORS.cipherBrightRed
              : (type === 'SENTRY'
                ? COLORS.forcefieldIce
                : (type === 'POLYMORPH'
                  ? MIRAI_PALETTES.SOLO.hexPoly
                  : (type === 'BOTNET' ? MIRAI_PALETTES.SOLO.hexBot : COLORS.cyan))))))));
  game.spawnDeleteBurst(cx, cy, col, 10, 95);
}

function isMasterEnemyType(type) {
  return (
    type === 'MASTER_FLUX_ENFORCER' ||
    type === 'MASTER_NULL_ENFORCER' ||
    type === 'CENTOPHAGE' ||
    type === 'MIRAI_LEGION_OFFENSE' ||
    type === 'MIRAI_LEGION_DEFENSE' ||
    type === 'METAMORPH'
  );
}

/**
 * Evaluates & spawns Challenge performance capsule rewards in CAPSULE_BOUNDS:
 * - MASTER RULE: If >=1 Master spawned in the evaluated phase and 0 Masters were killed,
 *   the kill-% reward is voided (returns masterVoided: true when player met kill-% threshold).
 * - Regular challenge round (isExtra = false):
 *     >50% killed -> 75% chance for 1 random unlocked capsule
 *     100% killed (Perfect) -> guaranteed 1 random unlocked capsule
 * - Extra challenge rounds combined (isExtra = true):
 *     >75% killed -> guaranteed 1 random unlocked capsule
 *     100% killed (Perfect) -> guaranteed 2 random unlocked capsules
 */
export function evaluateChallengeCapsuleReward(game, isExtra = false) {
  const hits = isExtra ? (game.challengeExtraHits || 0) : (game.challengeRegHits || 0);
  const total = isExtra ? (game.challengeExtraTotal || 0) : (game.challengeRegTotal || 0);
  const mastersSpawned = isExtra
    ? (game.challengeExtraMastersSpawned || 0)
    : (game.challengeRegMastersSpawned || 0);
  const mastersKilled = isExtra
    ? (game.challengeExtraMastersKilled || 0)
    : (game.challengeRegMastersKilled || 0);

  if (total <= 0) {
    return { capsuleCount: 0, perfect: false, masterVoided: false, qualified: false, hits: 0, total: 0, pct: 0, types: [] };
  }

  const perfect = hits >= total;
  const pct = Math.min(100, Math.round((hits / total) * 100));
  const qualified = isExtra ? (hits > total * 0.75) : (hits > total * 0.5);

  if (mastersSpawned > 0 && mastersKilled < 1) {
    return {
      capsuleCount: 0,
      perfect: false,
      masterVoided: qualified,
      qualified,
      hits,
      total,
      pct,
      types: []
    };
  }

  let capsuleCount = 0;
  if (isExtra) {
    if (perfect) capsuleCount = 2;
    else if (hits > total * 0.75) capsuleCount = 1;
  } else {
    if (perfect) capsuleCount = 1;
    else if (hits > total * 0.5 && Math.random() < 0.75) capsuleCount = 1;
  }

  const types = [];
  if (capsuleCount > 0) {
    const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;
    const { minX, maxX, minY, maxY } = CAPSULE_BOUNDS;
    for (let i = 0; i < capsuleCount; i++) {
      const capType = pickRandomCapsuleType(effSec, 4, game.hardMode, true);
      if (!capType) continue;
      types.push(capType);
      const rx = capsuleCount >= 2
        ? (i === 0 ? minX + 36 + Math.random() * 96 : maxX - 36 - Math.random() * 96)
        : (minX + 44 + Math.random() * (maxX - minX - 88));
      const ry = minY + 26 + Math.random() * (maxY - minY - 52);
      spawnCapsule(game, rx, ry, capType, 'DROP');
    }
  }

  return {
    capsuleCount: types.length,
    perfect,
    masterVoided: false,
    qualified,
    hits,
    total,
    pct,
    types
  };
}

export function finishChallengeStage(game) {
  const hits = game.challengeHits;
  const total = Math.max(1, game.challengeTotal);
  const allPerfect = game.challengeTotal > 0 && hits >= game.challengeTotal;
  const regPerfect = (game.challengeRegTotal || 0) > 0 && (game.challengeRegHits || 0) >= game.challengeRegTotal;
  const extraPerfect = (game.challengeExtraRounds || 0) <= 0 || (
    (game.challengeExtraTotal || 0) > 0 &&
    (game.challengeExtraHits || 0) >= game.challengeExtraTotal &&
    (game.challengeSubRound || 0) >= game.challengeExtraRounds
  );
  const mastersPerfect =
    (game.challengeRegMastersKilled || 0) >= (game.challengeRegMastersSpawned || 0) &&
    (game.challengeExtraMastersKilled || 0) >= (game.challengeExtraMastersSpawned || 0);
  const hardPerfectAllRounds = Boolean(
    game.hardMode &&
    !game.sandboxChallengeTest &&
    allPerfect &&
    regPerfect &&
    extraPerfect &&
    mastersPerfect
  );
  const bonus = allPerfect ? 10000 : hits * 100;
  if (bonus > 0) game.addScore(bonus);

  let hardDualAwarded = false;
  if (
    hardPerfectAllRounds &&
    game.player &&
    !game.player.dual &&
    (game.lives > 0 || game.sandboxMode)
  ) {
    game.player.dual = true;
    syncBitRenderDualTransition(game);
    syncWingBladesDualTransition(game);
    game.clampPlayerPosition();
    hardDualAwarded = true;
    if (game.player.alive) {
      game.spawnDeleteBurst(game.player.x, game.player.y, COLORS.emerald, 20, 180, 'PLAYER');
      if (game.spawnPowerupFx) {
        game.spawnPowerupFx(game.player.x, game.player.y, COLORS.emerald, 'SHIP_SYNC');
      }
    }
    game.spawnPopup(game.player.x, game.player.y - 38, 'PERFECT CLEAR // DUAL FIGHTER!', COLORS.emerald, 2.0);
    if (game.updateHUD) game.updateHUD();
    if (game.updateStatusPills) game.updateStatusPills();
    if (game.sandboxMode && game.syncSandboxUI) {
      game.syncSandboxUI();
    }
  }

  const isExtraEval = game.challengeExtraRounds > 0;
  const reward = evaluateChallengeCapsuleReward(game, isExtraEval);

  if (reward.capsuleCount > 0 && reward.perfect) {
    game.bannerTitle = 'PERFECT!';
    game.bannerSub = reward.capsuleCount >= 2
      ? 'EXTRA ROUNDS 100% // 2x BONUS CAPSULES!'
      : '100% ACCURACY // BONUS CAPSULE!';
    game.bannerNote = allPerfect
      ? 'PERFECT DATA STREAM // BONUS +10000'
      : `TOTAL HITS ${hits}/${total} // BONUS +${bonus}`;
    game.bannerColor = COLORS.gold;
    game.bannerNoteColor = COLORS.emerald;
    game.synth.playRescue();
  } else if (reward.capsuleCount > 0) {
    game.bannerTitle = 'BONUS CAPSULE!';
    game.bannerSub = isExtraEval
      ? `EXTRA ROUNDS ${reward.hits}/${reward.total} (${reward.pct}%)`
      : `HITS ${hits}/${total} (${reward.pct}%)`;
    game.bannerNote = `REWARD CAPSULE DEPLOYED // BONUS +${bonus}`;
    game.bannerColor = COLORS.emerald;
    game.bannerNoteColor = COLORS.gold;
    game.synth.playRescue();
  } else if (reward.masterVoided) {
    game.bannerTitle = 'MASTER ESCAPED – NO BONUS';
    game.bannerSub = isExtraEval
      ? `EXTRA ROUNDS ${reward.hits}/${reward.total} (${reward.pct}%)`
      : `HITS ${hits}/${total} (${reward.pct}%)`;
    game.bannerNote = `CHALLENGE COMPLETE // BONUS +${bonus}`;
    game.bannerColor = COLORS.nullRed;
    game.bannerNoteColor = COLORS.amber;
    game.synth.playSectorStart(false);
  } else if (allPerfect) {
    game.bannerTitle = 'PERFECT DATA STREAM!';
    game.bannerSub = '100% ACCURACY // BONUS +10000';
    game.bannerNote = '';
    game.bannerColor = COLORS.gold;
    game.bannerNoteColor = null;
    game.synth.playRescue();
  } else {
    game.bannerTitle = 'CHALLENGE COMPLETE';
    game.bannerSub = `HITS ${hits}/${total} // BONUS +${bonus}`;
    game.bannerNote = '';
    game.bannerColor = COLORS.emerald;
    game.bannerNoteColor = null;
    game.synth.playSectorStart(false);
  }

  if (hardDualAwarded) {
    game.bannerNote = 'ALL ROUNDS 100% // DUAL FIGHTER AWARDED! (+10000)';
    game.bannerNoteColor = COLORS.emerald;
  }

  if (!game.sandboxMode && !game.sandboxChallengeTest) {
    if (!Array.isArray(game.challengeClearTimes)) game.challengeClearTimes = [];
    game.challengeClearTimes.push(Math.max(0.1, Number((game.currentChallengeTime || 0).toFixed(2))));
    game.currentChallengeTime = 0;
  }

  game.justFinishedChallenge = true;
  game.challengeSerpentTimer = 0;
  game.challengeSerpentMax = 0;
  game.challengeSerpentEscaping = false;
  game.sectorPhase = 'CLEARED';
  game.phaseTimer = hardDualAwarded ? 2.8 : 2.4;
}

function isMasterEnforcerDiver(en) {
  if (!en) return false;
  return (
    en.type === 'MASTER_FLUX_ENFORCER' ||
    en.type === 'MASTER_NULL_ENFORCER' ||
    (en.type === 'METAMORPH' &&
      (en.absorbedType === 'MASTER_FLUX_ENFORCER' || en.absorbedType === 'MASTER_NULL_ENFORCER'))
  );
}

function assignDivePattern(game, diver, forcedPattern = null, flankOffset = 0) {
  const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;
  const effType = (diver.type === 'METAMORPH' && diver.absorbedType) ? diver.absorbedType : diver.type;
  const isMasterEnf = isMasterEnforcerDiver(diver);
  if (isMasterEnf) {
    const anyOtherActiveDivingMaster = game.enemies.some(
      o => o !== diver && isMasterEnforcerDiver(o) && o.state === 'DIVING' && o.y < LOGICAL_H - 145
    );
    if (!anyOtherActiveDivingMaster) {
      game.masterDiveVolleyBudget = MASTER_DIVE_VOLLEY_CAP;
    }
    diver.masterDiveShotsFired = 0;
    // Match real Master Enforcer initial volley spacing so a downloaded Metamorph never fires frame-0
    diver.shotCooldown = Math.max(diver.shotCooldown || 0, 0.42);
  }
  // Lancer special attack run: stepped stop-and-surge vertical lane march with twin downward plasma salvos
  if (diver.type === 'LANCER') {
    diver.state = 'LANCER_MARCH';
    diver.lancerClock = 0;
    diver.lancerLaneX = clamp(diver.x, 48, LOGICAL_W - 48);
    diver.angle = 0;
    diver.diveNoShoot = false;
    diver.shotCooldown = 0.84 + Math.random() * 0.68;
    return;
  }

  diver.state = 'DIVING';
  diver.diveT = 0;
  diver.v1DiveShotFired = false;
  diver.diveNoShoot = diver.type === 'SPOOF';
  diver.spoofFakeout = diver.type === 'SPOOF' && Math.random() < SPOOF_FAKEOUT_CHANCE;
  diver.spoofFakeoutKind = diver.spoofFakeout ? (Math.random() < 0.5 ? 'SNAP' : 'SCOOP') : null;
  diver.spoofFakeoutT = 0.34 + Math.random() * 0.16;
  diver.spoofFakeoutDone = false;
  diver.spoofScoopPts = null;
  diver.spoofScoopT = 0;
  diver.spoofScoopDur = 1.4;
  diver.feintSnapped = false;
  diver.feintSnapT = 0.44;
  diver.feintSubCurve = null;

  const patterns = effSec === 1
    ? ['SWOOP', 'WEAVE', 'FEINT']
    : ['SWOOP', 'WEAVE', 'FEINT', 'LOOP'];
  const pattern = forcedPattern || patterns[Math.floor(Math.random() * patterns.length)];
  diver.divePattern = pattern;

  const baseDur = Math.max(1.45, 2.35 - effSec * 0.085);
  // Dive speed ladder (higher duration mult = slower dive):
  // Normal (1.0x) > Advanced V1 (1.25x) > Elite Enforcers (1.45x) > Pulsars (1.75x) > Master Enforcers (2.10x)
  const isEffMaster = effType === 'MASTER_FLUX_ENFORCER' || effType === 'MASTER_NULL_ENFORCER' || (diver.type !== 'METAMORPH' && diver.isMaster);
  const isEffElite = isEffMaster || effType === 'FLUX_ENFORCER' || effType === 'NULL_ENFORCER' || (diver.type !== 'METAMORPH' && diver.isElite);
  const tierDiveMult = isEffMaster
    ? 2.10
    : (effType === 'PULSAR'
      ? 1.75
      : (isEffElite
        ? 1.45
        : (effType === 'V1_ENFORCER'
          ? 1.25
          : (effType === 'SPOOF' ? (1 / SPOOF_DIVE_SPEED_MULT) : 1.0))));
  diver.diveDur = baseDur * tierDiveMult * (pattern === 'LOOP' ? 1.18 : (pattern === 'WEAVE' ? 1.08 : 0.94));

  const tx = clamp(game.player.x + flankOffset + (Math.random() - 0.5) * 78, 36, LOGICAL_W - 36);
  const swingDir = diver.x < LOGICAL_W * 0.5 ? 1 : -1;
  const resetShotCd = !diver.isElite; // Leave Elite/Pulsar/Master bullet timers untouched on dive!

  if (pattern === 'WEAVE') {
    diver.weaveAmp = 44 + Math.random() * 34;
    diver.weaveFreq = 3.5 + Math.random() * 2.0;
    diver.divePath = [
      { x: diver.x, y: diver.y },
      { x: clamp(lerp(diver.x, tx, 0.35), 48, LOGICAL_W - 48), y: diver.y + 160 },
      { x: tx, y: LOGICAL_H - 115 },
      { x: clamp(tx + swingDir * 60, 28, LOGICAL_W - 28), y: LOGICAL_H + 58 }
    ];
    if (resetShotCd) diver.shotCooldown = 0.28 + Math.random() * 0.25;
  } else if (pattern === 'FEINT') {
    const fakeSide = game.player.x < LOGICAL_W * 0.5 ? 1 : -1;
    const fakeX = clamp(game.player.x + fakeSide * (120 + Math.random() * 45), 42, LOGICAL_W - 42);
    diver.divePath = [
      { x: diver.x, y: diver.y },
      { x: fakeX, y: lerp(diver.y, LOGICAL_H - 190, 0.72) },
      { x: tx, y: LOGICAL_H - 96 },
      { x: clamp(tx - fakeSide * 75, 24, LOGICAL_W - 24), y: LOGICAL_H + 58 }
    ];
    if (resetShotCd) diver.shotCooldown = 0.36 + Math.random() * 0.22;
  } else if (pattern === 'LOOP') {
    diver.loopCx = clamp(lerp(diver.x, tx, 0.55), 86, LOGICAL_W - 86);
    diver.loopCy = clamp(diver.y + 185, 240, 380);
    diver.loopR = 46 + Math.random() * 22;
    diver.loopDir = Math.random() < 0.5 ? 1 : -1;
    diver.divePath = [
      { x: diver.x, y: diver.y },
      { x: diver.loopCx + diver.loopDir * 90, y: diver.loopCy - 60 },
      { x: tx, y: LOGICAL_H - 84 },
      { x: clamp(tx + diver.loopDir * 85, 28, LOGICAL_W - 28), y: LOGICAL_H + 58 }
    ];
    if (resetShotCd) diver.shotCooldown = 0.32 + Math.random() * 0.25;
  } else {
    // Sharp lead-aimed SWOOP
    diver.divePath = [
      { x: diver.x, y: diver.y },
      { x: clamp(diver.x + swingDir * (95 + Math.random() * 65), 36, LOGICAL_W - 36), y: diver.y + 145 },
      { x: tx, y: LOGICAL_H - 88 },
      { x: clamp(tx + (Math.random() < 0.5 ? -95 : 95), 20, LOGICAL_W - 20), y: LOGICAL_H + 58 }
    ];
    if (resetShotCd) diver.shotCooldown = 0.26 + Math.random() * 0.28;
  }
  // Advanced V1 Enforcers fire noticeably less often than normal tiers
  if (diver.type === 'V1_ENFORCER') {
    diver.shotCooldown *= 1.55;
  }
}

function pickVariedLightAttackMode(lastMode) {
  // Varied unpredictable mix: Shoot-Only (no dive), Dive-Only (no shoot), Dive+Shoot.
  // Down-weights repeating the exact previous mode so re-entries never feel repetitive!
  const modes = ['SHOOT_ONLY', 'DIVE_ONLY', 'DIVE_SHOOT'];
  const weights = modes.map(m => (m === lastMode ? 0.5 : 1.25));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < modes.length; i++) {
    r -= weights[i];
    if (r <= 0) return modes[i];
  }
  return modes[2];
}

export function launchFormationDiver(game) {
  const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;
  const ready = game.enemies.filter(
    e => e.state === 'FORMATION' &&
      (e.diveReadyTimer || 0) <= 0 &&
      e.type !== 'BOTNET' &&
      e.type !== 'POLYMORPH' &&
      e.type !== 'BIT_BUG' &&
      e.type !== 'GHOST_PROCESS' &&
      e.type !== 'WRAITH' &&
      !(e.type === 'SENTRY' && (e.shieldHp || 0) > 0) &&
      !(e.type === 'METAMORPH' && (
        !e.absorbedType ||
        e.absorbedType === 'POLYMORPH' ||
        e.absorbedType === 'MIRAI_LEGION' ||
        e.absorbedType === 'ALPHA_CENTOID' ||
        e.absorbedType === 'CENTOPHAGE'
      )) &&
      !isEnemyInfected(game, e)
  );
  if (ready.length === 0) return { launched: 0, reenteredLightActed: false, skippedReentry: false };

  const activeDivers = game.enemies.filter(e => e.state === 'DIVING' || e.state === 'LANCER_MARCH' || e.state === 'SPOOF_SCOOP').length;
  // Tighter fair cap so large waves never dump 6-7 divers into the dodge zone at once!
  const maxDivers = Math.min(4, 2 + Math.floor(effSec / 3));
  if (activeDivers >= maxDivers) return { launched: 0, reenteredLightActed: false, skippedReentry: false };

  // Slightly higher occasional abduction chance when a V1 Enforcer is ready in formation
  if (
    !game.player.dual &&
    !game.capturedFighter &&
    !game.activeBeamBoss &&
    game.player.alive &&
    game.player.invulnTimer <= 0 &&
    game.sectorTractorCount < TRACTOR_MAX_PER_SECTOR &&
    game.tractorTimer <= 6.0 &&
    Math.random() < 0.08
  ) {
    const v1Enforcers = ready.filter(e => e.type === 'V1_ENFORCER' && !e.hasCapturedShip);
    if (v1Enforcers.length > 0) {
      const enforcer = v1Enforcers[Math.floor(Math.random() * v1Enforcers.length)];
      startEnforcerBeam(game, enforcer);
      game.sectorTractorCount++;
      game.postChallengeAbductionPending = false;
      game.tractorTimer = TRACTOR_INTERVAL + Math.random() * 6.0;
      return { launched: 1, reenteredLightActed: false, skippedReentry: false };
    }
  }

  const isLightUnit = (e) => e.type === 'DRONE' || e.type === 'INTERCEPTOR' || e.type === 'SPOOF';
  const activeLightDivers = game.enemies.filter(e => (e.state === 'DIVING' || e.state === 'SPOOF_SCOOP') && isLightUnit(e)).length;
  const hasFreshLight = ready.some(e => isLightUnit(e) && (e.attackCycles || 0) === 0);
  // Strict concurrent light diver cap: max 2 (or 3 during fresh wave Sec 4+; max 2 once re-entered!)
  const maxLightDivers = hasFreshLight ? (effSec >= 4 ? 3 : 2) : 2;

  const eligible = ready.filter((e) => {
    if (isLightUnit(e) && activeLightDivers >= maxLightDivers) return false;
    return true;
  });
  if (eligible.length === 0) return { launched: 0, reenteredLightActed: false, skippedReentry: false };

  // Weighted pick: Spoofs dive 1.5x more frequently than standard units
  let totalW = 0;
  for (const cand of eligible) totalW += (cand.type === 'SPOOF' ? SPOOF_DIVE_RATE_MULT : 1.0);
  let rPick = Math.random() * totalW;
  let lead = eligible[eligible.length - 1];
  for (const cand of eligible) {
    rPick -= (cand.type === 'SPOOF' ? SPOOF_DIVE_RATE_MULT : 1.0);
    if (rPick <= 0) { lead = cand; break; }
  }
  const leadIsReenteredLight = isLightUnit(lead) && (lead.attackCycles || 0) >= 1;

  if (leadIsReenteredLight) {
    const skipChance = lead.type === 'SPOOF' ? (0.50 / (SPOOF_DIVE_RATE_MULT * 1.33)) : 0.50;
    if (Math.random() < skipChance) {
      return { launched: 0, reenteredLightActed: true, skippedReentry: true };
    }

    if (lead.type === 'SPOOF') {
      assignDivePattern(game, lead, null, 0);
      lead.diveNoShoot = true;
      return { launched: 1, reenteredLightActed: true, skippedReentry: false };
    }

    const mode = pickVariedLightAttackMode(lead.lastLightAttackMode);
    lead.lastLightAttackMode = mode;

    if (mode === 'SHOOT_ONLY') {
      // Mode 1: Shoot from formation WITHOUT diving!
      if (!(lead.fireDisabledTimer > 0) && game.player.alive) {
        const spd = Math.min(420, 260 + effSec * 10);
        fireAimedBullet(game, lead.x, lead.y + 12, spd, COLORS.amber, (Math.random() - 0.5) * 0.14, 0.25);
      }
      lead.attackCycles = (lead.attackCycles || 0) + 1;
      lead.diveReadyTimer = 3.2 + Math.random() * 6.8;
      return { launched: 1, reenteredLightActed: true, skippedReentry: false };
    }

    // Re-entered Drones/Interceptors always launch 1 at a time (never synchronized swarms!)
    assignDivePattern(game, lead, null, 0);
    if (mode === 'DIVE_ONLY') {
      // Mode 2: Dive WITHOUT shooting!
      lead.diveNoShoot = true;
    } else {
      // Mode 3: Dive + Shoot (1 unpredictable shot timing along the dive!)
      lead.diveNoShoot = false;
      lead.shotCooldown = 0.44 + Math.random() * 0.56;
    }
    return { launched: 1, reenteredLightActed: true, skippedReentry: false };
  }

  // Fresh wave units / Enforcers: launch 1 by default; allow a clean 2-ship pincer ONLY when no light divers are mid-dive!
  const chosen = [lead];
  const allowPair =
    activeDivers + 2 <= maxDivers &&
    (!isLightUnit(lead) || (activeLightDivers === 0 && maxLightDivers >= 2));
  const pairChance = effSec >= 4 ? 0.34 : 0.22;

  if (allowPair && Math.random() < pairChance) {
    const partnerPool = eligible.filter(
      e => e !== lead && !(isLightUnit(e) && (e.attackCycles || 0) >= 1)
    );
    if (partnerPool.length > 0) {
      chosen.push(partnerPool[Math.floor(Math.random() * partnerPool.length)]);
    }
  }

  const syncPincer = chosen.length >= 2 && Math.random() < 0.55;
  let leadPattern = null;
  chosen.forEach((diver, idx) => {
    const flankOffset = syncPincer ? (idx === 0 ? -56 : 56) : 0;
    const forced = syncPincer && leadPattern ? leadPattern : null;
    assignDivePattern(game, diver, forced, flankOffset);
    if (!leadPattern) leadPattern = diver.divePattern;
    if (isLightUnit(diver)) {
      diver.lastLightAttackMode = diver.type === 'SPOOF' ? 'DIVE_ONLY' : 'DIVE_SHOOT';
      diver.diveNoShoot = diver.type === 'SPOOF';
      diver.shotCooldown = 0.38 + Math.random() * 0.34;
    }
  });
  return { launched: chosen.length, reenteredLightActed: false, skippedReentry: false };
}

export function updateSectorPhase(game, dt) {
  if (game.sectorPhase === 'BANNER') {
    game.phaseTimer -= dt;
    if (game.phaseTimer <= 0) {
      game.sectorPhase = game.isChallengeStage ? 'CHALLENGE' : 'ENTRY';
    }
    return;
  }

  if (game.sectorPhase === 'CHALLENGE_BANNER') {
    game.phaseTimer -= dt;
    if (game.phaseTimer <= 0) {
      game.sectorPhase = 'CHALLENGE';
    }
    return;
  }

  if (game.sectorPhase === 'CHALLENGE_REWARD') {
    game.phaseTimer -= dt;
    if (game.phaseTimer <= 0) {
      game.challengeSubRound++;
      const effCh = game.getEffectiveChallengeNum ? game.getEffectiveChallengeNum() : game.challengeNum;
      startChallengeExtraRound(game, effCh, game.challengeSubRound);
    }
    return;
  }

  // Seamless unannounced breather between Waves 1 -> 2 -> 3 -> 4 inside a Standard Sector
  if (game.sectorPhase === 'WAVE_GAP') {
    game.phaseTimer -= dt;
    if (game.phaseTimer <= 0) {
      prepareStandardWave(game, game.sectorWave);
      game.sectorPhase = 'ENTRY';
    }
    return;
  }

  if (game.sectorPhase === 'ENTRY' || game.sectorPhase === 'CHALLENGE') {
    game.waveSpawnTimer += dt;
    while (game.waveQueue.length > 0 && game.waveQueue[0].delay <= game.waveSpawnTimer) {
      spawnEnemyFromItem(game, game.waveQueue.shift());
    }

    // Challenge Extra Round 20s serpent escape timer (Centoids / Super Centoids / Centophages)
    if (game.sectorPhase === 'CHALLENGE' && (game.challengeSerpentTimer > 0 || game.challengeSerpentEscaping)) {
      const hasLivingSerpent = game.enemies.some(e => e.isCentoid);
      const hasQueuedSerpent = game.waveQueue.some(q => q.isCentoidSpawn);
      if (!hasLivingSerpent && !hasQueuedSerpent) {
        game.challengeSerpentTimer = 0;
        game.challengeSerpentEscaping = false;
      } else if (!game.challengeSerpentEscaping && game.challengeSerpentTimer > 0) {
        game.challengeSerpentTimer = Math.max(0, game.challengeSerpentTimer - dt);
        if (game.challengeSerpentTimer <= 0) {
          game.challengeSerpentEscaping = true;
          game.spawnPopup(LOGICAL_W * 0.5, 132, 'SERPENTS ESCAPING!', COLORS.nullRed, 1.5);
          if (game.synth) {
            game.synth.tone(720, 260, 0.24, 'sawtooth', 0.16, 0);
          }
        }
      }
    }
    if (game.waveQueue.length === 0) {
      if (game.sectorPhase === 'ENTRY') {
        const stillEntering =
          game.enemies.some(e => e.state === 'ENTERING') ||
          (game.miraiLegions && [...game.miraiLegions.values()].some(l => l.entering));
        if (!stillEntering) {
          game.sectorPhase = 'COMBAT';
          game.diveTimer = 0.75;
          game.formationShotTimer = 1.6;
          // If the 80% post-challenge abduction roll triggered, queue an early sweep once settled
          game.tractorTimer = game.postChallengeAbductionPending
            ? 1.8
            : (TRACTOR_INITIAL_DELAY + Math.random() * 3.0);
          game.wingLaunchTimer = 1.8;
        }
      } else if (game.sectorPhase === 'CHALLENGE' && game.enemies.length === 0 && game.enforcerWings.length === 0) {
        if (game.challengeSubRound < game.challengeExtraRounds) {
          // Regular challenge round finished before Extra Round 1 -> evaluate Regular round capsule reward!
          if (game.challengeSubRound === 0) {
            const reward = evaluateChallengeCapsuleReward(game, false);
            if (reward.capsuleCount > 0 || reward.masterVoided) {
              game.sectorPhase = 'CHALLENGE_REWARD';
              game.phaseTimer = 2.0;
              if (reward.capsuleCount > 0 && reward.perfect) {
                game.bannerTitle = 'PERFECT!';
                game.bannerSub = 'ROUND 1 CLEAR // 100% ACCURACY';
                game.bannerNote = 'BONUS CAPSULE DEPLOYED!';
                game.bannerColor = COLORS.gold;
                game.bannerNoteColor = COLORS.emerald;
                game.synth.playRescue();
              } else if (reward.capsuleCount > 0) {
                game.bannerTitle = 'BONUS CAPSULE!';
                game.bannerSub = `ROUND 1: ${reward.hits}/${reward.total} (${reward.pct}%)`;
                game.bannerNote = 'REWARD CAPSULE DEPLOYED!';
                game.bannerColor = COLORS.emerald;
                game.bannerNoteColor = COLORS.gold;
                game.synth.playRescue();
              } else {
                game.bannerTitle = 'MASTER ESCAPED – NO BONUS';
                game.bannerSub = `ROUND 1: ${reward.hits}/${reward.total} (${reward.pct}%)`;
                game.bannerNote = 'ELIMINATE A MASTER TO EARN BONUS';
                game.bannerColor = COLORS.nullRed;
                game.bannerNoteColor = COLORS.amber;
              }
              return;
            }
          }
          game.challengeSubRound++;
          const effCh = game.getEffectiveChallengeNum ? game.getEffectiveChallengeNum() : game.challengeNum;
          startChallengeExtraRound(game, effCh, game.challengeSubRound);
        } else {
          finishChallengeStage(game);
        }
      }
    }
    return;
  }

  if (game.sectorPhase === 'COMBAT') {
    const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;

    // Process mid-wave spontaneous Centoid / Alpha Centoid / Pulsar spawns (paused in Sandbox Idle!)
    if (!game.sandboxIdle && game.midWaveSpawns && game.midWaveSpawns.length > 0) {
      if (game.enemies.length === 0 && game.enforcerWings.length === 0 && game.midWaveSpawns[0].timer > 0.35) {
        // Fast-forward next reinforcement if arena emptied so player never waits on dead air
        const shift = game.midWaveSpawns[0].timer - 0.3;
        for (const ms of game.midWaveSpawns) ms.timer = Math.max(0.05, ms.timer - shift);
      }
      for (let mi = game.midWaveSpawns.length - 1; mi >= 0; mi--) {
        game.midWaveSpawns[mi].timer -= dt;
        if (game.midWaveSpawns[mi].timer <= 0) {
          const ms = game.midWaveSpawns.splice(mi, 1)[0];
          if (ms.type === 'CENTOID' || ms.type === 'ALPHA_CENTOID' || ms.type === 'CENTOPHAGE') {
            spawnCentoidChain(game, ms.type);
            game.spawnPopup(
              LOGICAL_W * 0.5,
              116,
              ms.type === 'CENTOPHAGE'
                ? 'CENTOPHAGE INBOUND!'
                : (ms.type === 'ALPHA_CENTOID' ? 'SUPER CENTOID INBOUND!' : 'CENTOID INBOUND!'),
              ms.type === 'CENTOPHAGE'
                ? COLORS.centophageAcid
                : (ms.type === 'ALPHA_CENTOID' ? COLORS.alphaPink : COLORS.centoidGreen),
              1.3
            );
          } else if (ms.type === 'PULSAR') {
            const fromLeft = Math.random() < 0.5;
            const hx = clamp(76 + Math.random() * (LOGICAL_W - 152), 70, LOGICAL_W - 70);
            const hy = 112 + Math.random() * 102;
            const path = buildEntryPath(fromLeft ? 'CROSS' : 'TOP_DROP', fromLeft ? 0 : 1, hx, hy);
            spawnEnemyFromItem(game, {
              type: 'PULSAR',
              homeX: hx,
              homeY: hy,
              rowIdx: 1,
              path,
              pathDur: 1.2,
              challenge: false,
              challengeElite: false
            });
            game.spawnPopup(hx, hy - 22, 'PULSAR INBOUND!', COLORS.yellow, 1.15);
          } else if (ms.type === 'BOTNET') {
            const fromLeft = Math.random() < 0.5;
            const hx = clamp(62 + Math.random() * (LOGICAL_W - 124), 56, LOGICAL_W - 56);
            const hy = 104 + Math.random() * 116;
            const path = buildEntryPath(fromLeft ? 'CROSS' : 'TOP_DROP', fromLeft ? 0 : 1, hx, hy);
            spawnEnemyFromItem(game, {
              type: 'BOTNET',
              homeX: hx,
              homeY: hy,
              rowIdx: 2,
              path,
              pathDur: 1.05,
              challenge: false,
              challengeElite: false
            });
          } else if (ms.type === 'POLYMORPH') {
            const fromLeft = Math.random() < 0.5;
            const hx = clamp(96 + Math.random() * (LOGICAL_W - 192), 86, LOGICAL_W - 86);
            const hy = 110 + Math.random() * 76;
            const path = buildEntryPath(fromLeft ? 'CROSS' : 'TOP_DROP', fromLeft ? 0 : 1, hx, hy);
            spawnEnemyFromItem(game, {
              type: 'POLYMORPH',
              homeX: hx,
              homeY: hy,
              rowIdx: 0,
              path,
              pathDur: 1.25,
              challenge: false,
              challengeElite: false
            });
            game.spawnPopup(hx, hy - 24, 'POLYMORPH INBOUND!', MIRAI_PALETTES.SOLO.hexPoly, 1.2);
          } else if (ms.type === 'MIRAI_LEGION_OFFENSE' || ms.type === 'MIRAI_LEGION_DEFENSE') {
            const arch = ms.type === 'MIRAI_LEGION_DEFENSE' ? 'DEFENSE' : 'OFFENSE';
            spawnMiraiLegion(game, arch, LOGICAL_W * 0.5, 148, { instant: false, challenge: false });
          } else if (ms.type === 'METAMORPH') {
            const fromLeft = Math.random() < 0.5;
            const hx = clamp(104 + Math.random() * (LOGICAL_W - 208), 96, LOGICAL_W - 96);
            const hy = 104 + Math.random() * 68;
            const path = buildEntryPath(fromLeft ? 'CROSS' : 'TOP_DROP', fromLeft ? 0 : 1, hx, hy);
            spawnEnemyFromItem(game, {
              type: 'METAMORPH',
              homeX: hx,
              homeY: hy,
              rowIdx: 0,
              path,
              pathDur: 1.3,
              challenge: false,
              challengeElite: false
            });
            game.spawnPopup(hx, hy - 26, 'METAMORPH INBOUND!', COLORS.metamorphGold, 1.4);
          } else if (ms.type === 'GHOST_PROCESS') {
            const fromLeft = Math.random() < 0.5;
            const hx = clamp(92 + Math.random() * (LOGICAL_W - 184), 84, LOGICAL_W - 84);
            const hy = 96 + Math.random() * 112;
            const path = buildEntryPath(fromLeft ? 'CROSS' : 'TOP_DROP', fromLeft ? 0 : 1, hx, hy);
            spawnEnemyFromItem(game, {
              type: 'GHOST_PROCESS',
              homeX: hx,
              homeY: hy,
              rowIdx: 1,
              path,
              pathDur: 1.25,
              challenge: false,
              challengeElite: false
            });
            game.spawnPopup(hx, hy - 26, 'GHOST PROCESS DETECTED!', COLORS.ghostCyan, 1.35);
          }
        }
      }
    }

    const pendingMidSpawns = game.midWaveSpawns ? game.midWaveSpawns.length : 0;
    if (game.enemies.length === 0 && game.enforcerWings.length === 0 && pendingMidSpawns === 0) {
      // Free Sandbox mode: never auto-clear or advance sectors when arena empties
      if (game.sandboxMode && !game.sandboxTrainingRound) {
        return;
      }

      if (game.sectorWave < game.sectorTotalWaves) {
        // Silent wave progression — NO wave banner or announcement!
        game.sectorWave++;
        game.sectorPhase = 'WAVE_GAP';
        game.phaseTimer = 0.75;
        return;
      }
      if (!game.sandboxMode && !game.sandboxTrainingRound) {
        if (!Array.isArray(game.sectorClearTimes)) game.sectorClearTimes = [];
        game.sectorClearTimes.push(Math.max(0.1, Number((game.currentSectorTime || 0).toFixed(2))));
        game.currentSectorTime = 0;
      }
      game.sectorPhase = 'CLEARED';
      game.phaseTimer = 1.85;
      if (game.sandboxTrainingRound) {
        game.bannerTitle = `TRAINING // SEC ${String(game.sector).padStart(2, '0')} CLEARED`;
        game.bannerSub = 'RETURNING TO SANDBOX ARENA...';
      } else {
        game.bannerTitle = game.hardMode
          ? `HARD // SECTOR ${String(game.sector).padStart(2, '0')} CLEARED`
          : `SECTOR ${String(game.sector).padStart(2, '0')} CLEARED`;
        game.bannerSub = game.sector % CHALLENGE_INTERVAL === 0
          ? 'INCOMING DATA STREAM...'
          : 'ADVANCING SECTOR...';
      }
      game.bannerColor = COLORS.emerald;
      game.bannerNote = '';
      game.bannerNoteColor = null;
      return;
    }

    // In Sandbox IDLE mode, enemies hold formation & sway rhythm without diving, firing, beaming, or launching wings!
    if (game.sandboxIdle) return;

    // Fair, staggered diving scheduler (prevents big swarms diving nonstop & visibly halves post-reentry cadence!)
    game.diveTimer -= dt;
    if (game.diveTimer <= 0) {
      const diveRes = launchFormationDiver(game) || { launched: 0, reenteredLightActed: false, skippedReentry: false };
      const baseGap = Math.max(0.95, 1.65 - effSec * 0.075);
      const lightPool = game.enemies.filter(e => e.type === 'DRONE' || e.type === 'INTERCEPTOR');
      const allLightsReentered = lightPool.length > 0 && lightPool.every(e => (e.attackCycles || 0) >= 1);
      const activeLightNow = lightPool.filter(e => e.state === 'DIVING').length;

      if (allLightsReentered || diveRes.reenteredLightActed) {
        // ~50% slower, wide unpredictable gaps once Drones & Interceptors are re-entering!
        game.diveTimer = baseGap * (1.55 + Math.random() * 1.40);
      } else {
        game.diveTimer = baseGap * (0.85 + Math.random() * 0.50);
      }
      if (activeLightNow >= 2) {
        game.diveTimer += 0.70;
      }
    }

    // Formation skirmish fire (throttled when multiple divers are already mid-dive so dodging stays fair!)
    game.formationShotTimer -= dt;
    if (game.formationShotTimer <= 0 && game.player.alive) {
      const activeDiversNow = game.enemies.filter(e => e.state === 'DIVING' || e.state === 'LANCER_MARCH').length;
      if (activeDiversNow < 2) {
        const shooters = game.enemies.filter(
          e => e.state === 'FORMATION' &&
            !(e.fireDisabledTimer > 0) &&
            !isEnemyInfected(game, e) &&
            (e.type === 'INTERCEPTOR' || e.type === 'LANCER' || e.isEnforcer || (e.type === 'METAMORPH' && e.absorbedState && e.absorbedState.isEnforcerCopy))
        );
        if (shooters.length > 0) {
          let s = shooters[Math.floor(Math.random() * shooters.length)];
          // Advanced V1 Enforcers fire bullets less often than normal tiers
          if (s.type === 'V1_ENFORCER' && Math.random() < 0.55) {
            const nonV1 = shooters.filter(cand => cand.type !== 'V1_ENFORCER');
            s = nonV1.length > 0 ? nonV1[Math.floor(Math.random() * nonV1.length)] : null;
          }
          // Re-entered Interceptors & Lancers reduce formation attack rate by 50% (2x slower fire rate)
          if (s && s.type === 'INTERCEPTOR' && (s.attackCycles || 0) >= 1 && Math.random() < 0.50) {
            s = null;
          }
          if (s && s.type === 'LANCER' && Math.random() < 0.50) {
            s = null;
          }
          if (s) {
            const spd = Math.min(430, 265 + effSec * 11);
            const effShooterType = (s.type === 'METAMORPH' && s.absorbedType) ? s.absorbedType : s.type;
            const col = (effShooterType === 'NULL_ENFORCER' || effShooterType === 'MASTER_NULL_ENFORCER')
              ? COLORS.nullRed
              : ((effShooterType === 'FLUX_ENFORCER' || effShooterType === 'MASTER_FLUX_ENFORCER') ? COLORS.cyan : COLORS.amber);
            if (s.type === 'LANCER') {
              fireDirectedBullet(game, s.x - 9, s.y + 14, Math.PI * 0.5, spd, COLORS.lancerEmber);
              fireDirectedBullet(game, s.x + 9, s.y + 14, Math.PI * 0.5, spd, COLORS.lancerEmber);
            } else {
              fireAimedBullet(game, s.x, s.y + 12, spd, col, (Math.random() - 0.5) * 0.14, 0.35);
            }
            if (s.isElite) {
              s.shotCooldown = Math.max(0.95, 1.55 - effSec * 0.045);
            }
          }
        }
      }
      game.formationShotTimer = Math.max(1.35, 2.5 - effSec * 0.09) * (0.80 + Math.random() * 0.55);
    }

    // Deferred Master Enforcer 10% Abduction: if another Enforcer decided to abduct AND the Master's
    // 10% roll landed, wait until the player spawns in again and invincibility blinking stops!
    if (
      game.waveMasterAbductionQueued &&
      !game.waveMasterAbductionUsed &&
      game.masterAbductionWaitRespawn &&
      !game.activeBeamBoss &&
      game.player.alive &&
      !game.player.capturedById &&
      game.player.invulnTimer <= 0 &&
      !game.player.dual
    ) {
      const masterBeamCandidates = game.enemies.filter(
        e => e.isMaster && e.isEnforcer && e.state === 'FORMATION' && !e.hasCapturedShip && !isEnemyInfected(game, e) && !(e.fireDisabledTimer > 0)
      );
      if (masterBeamCandidates.length > 0) {
        const chosenMaster = masterBeamCandidates[Math.floor(Math.random() * masterBeamCandidates.length)];
        startEnforcerBeam(game, chosenMaster);
        game.waveMasterAbductionUsed = true;
        game.waveMasterAbductionQueued = false;
        game.masterAbductionWaitRespawn = false;
        game.masterAbductionSawDeath = false;
        game.tractorTimer = TRACTOR_INTERVAL + Math.random() * 6.0;
      }
    }

    // Tractor Beam scheduler: V1 Enforcers + 10%/wave Elite Enforcer + 10%/wave Master Enforcer abduction!
    if (
      !game.player.dual &&
      !game.capturedFighter &&
      !game.activeBeamBoss &&
      game.player.alive &&
      game.player.invulnTimer <= 0
    ) {
      game.tractorTimer -= dt;
      if (game.tractorTimer <= 0) {
        // 1) Check queued 10% per-wave Elite Enforcer abduction (non-Masters, max 1 per wave)
        const eliteBeamCandidates = (game.waveEliteAbductionQueued && !game.waveEliteAbductionUsed)
          ? game.enemies.filter(
              e => (e.type === 'FLUX_ENFORCER' || e.type === 'NULL_ENFORCER') && e.state === 'FORMATION' && !e.hasCapturedShip && !isEnemyInfected(game, e) && !(e.fireDisabledTimer > 0)
            )
          : [];
        // 2) Check queued 10% per-wave Master Enforcer abduction (when not deferred behind another abducting Enforcer)
        const masterBeamCandidates = (game.waveMasterAbductionQueued && !game.waveMasterAbductionUsed && !game.masterAbductionWaitRespawn)
          ? game.enemies.filter(
              e => e.isMaster && e.isEnforcer && e.state === 'FORMATION' && !e.hasCapturedShip && !isEnemyInfected(game, e) && !(e.fireDisabledTimer > 0)
            )
          : [];

        if (eliteBeamCandidates.length > 0) {
          const chosenElite = eliteBeamCandidates[Math.floor(Math.random() * eliteBeamCandidates.length)];
          startEnforcerBeam(game, chosenElite);
          game.waveEliteAbductionUsed = true;
          game.waveEliteAbductionQueued = false;
          game.tractorTimer = TRACTOR_INTERVAL + Math.random() * 6.0;
        } else if (masterBeamCandidates.length > 0) {
          const chosenMaster = masterBeamCandidates[Math.floor(Math.random() * masterBeamCandidates.length)];
          startEnforcerBeam(game, chosenMaster);
          game.waveMasterAbductionUsed = true;
          game.waveMasterAbductionQueued = false;
          game.tractorTimer = TRACTOR_INTERVAL + Math.random() * 6.0;
        } else if (game.sectorTractorCount < TRACTOR_MAX_PER_SECTOR) {
          const beamCandidates = game.enemies.filter(
            e => e.type === 'V1_ENFORCER' && e.state === 'FORMATION' && !e.hasCapturedShip && !isEnemyInfected(game, e) && !(e.fireDisabledTimer > 0)
          );
          if (beamCandidates.length > 0) {
            const chosen = beamCandidates[Math.floor(Math.random() * beamCandidates.length)];
            startEnforcerBeam(game, chosen);
            game.sectorTractorCount++;
            game.postChallengeAbductionPending = false;
            game.tractorTimer = TRACTOR_INTERVAL + Math.random() * 6.0;
          } else {
            game.tractorTimer = 2.4;
          }
        }
      }
    }

    // Elite & Master Enforcer Wing scheduler (includes Metamorph when it absorbs an Elite/Master Enforcer!)
    const elitesInForm = game.enemies.filter((e) => {
      if (e.state !== 'FORMATION' || (e.fireDisabledTimer > 0) || isEnemyInfected(game, e)) return false;
      if (e.isElite && e.isEnforcer) return true;
      if (e.type === 'METAMORPH' && e.absorbedType && e.absorbedType.endsWith('_ENFORCER')) return true;
      return false;
    });
    if (elitesInForm.length > 0) {
      game.wingLaunchTimer -= dt;
      if (game.wingLaunchTimer <= 0) {
        const boss = elitesInForm[Math.floor(Math.random() * elitesInForm.length)];
        spawnEnforcerWing(game, boss, true, 0);
        game.wingLaunchTimer = Math.max(2.5, 4.5 - effSec * 0.16);
      }
    }
  } else if (game.sectorPhase === 'CLEARED') {
    game.phaseTimer -= dt;
    if (game.phaseTimer <= 0) {
      if (game.sandboxTrainingRound || game.sandboxChallengeTest) {
        game.sandboxTrainingRound = false;
        game.sandboxChallengeTest = false;
        game.isChallengeStage = false;
        game.sectorPhase = 'COMBAT';
        game.enemies = [];
        game.enemyBullets = [];
        game.enforcerWings = [];
        game.threadTrails = [];
        game.electroBalls = [];
        game.pulsarSparks = [];
        game.ghostFlames = [];
        game.bitRenderShots = [];
        game.bitRenderSlashes = [];
        if (game.centoidChains) game.centoidChains.clear();
        game.spawnPopup(LOGICAL_W * 0.5, 220, 'SANDBOX READY', COLORS.cyan, 1.2);
        if (game.syncSandboxUI) game.syncSandboxUI();
      } else if (!game.isChallengeStage && game.sector % CHALLENGE_INTERVAL === 0) {
        beginChallengeStage(game, Math.floor(game.sector / CHALLENGE_INTERVAL));
      } else {
        beginSector(game, game.sector + 1);
      }
    }
  }
}

function checkV1SynergyShift(game, e) {
  if (e.type !== 'V1_ENFORCER' || e.v1Synergy || e.hp > 1.001 || e.hp <= 0.001) return;
  let closestKind = null;
  let closestDist = V1_SYNERGY_RADIUS;
  for (const other of game.enemies) {
    if (other === e) continue;
    const isFlux = other.type === 'FLUX_ENFORCER' || other.type === 'MASTER_FLUX_ENFORCER';
    const isNull = other.type === 'NULL_ENFORCER' || other.type === 'MASTER_NULL_ENFORCER';
    if (!isFlux && !isNull) continue;
    const d = Math.hypot(other.x - e.x, other.y - e.y);
    if (d <= closestDist) {
      closestDist = d;
      closestKind = isFlux ? 'FLUX' : 'NULL';
    }
  }
  if (closestKind) {
    e.v1Synergy = closestKind;
    game.spawnPopup(
      e.x,
      e.y - 24,
      closestKind === 'FLUX' ? 'FLUX LINK!' : 'NULL LINK!',
      closestKind === 'FLUX' ? COLORS.cyan : COLORS.nullRed,
      1.0
    );
  }
}

const METAMORPH_ABSORB_POOL = [
  { type: 'FLUX_ENFORCER', label: 'FLUX ENFORCER', color: COLORS.cyan },
  { type: 'NULL_ENFORCER', label: 'NULL ENFORCER', color: COLORS.nullRed },
  { type: 'PULSAR', label: 'PULSAR', color: COLORS.yellow },
  { type: 'ALPHA_CENTOID', label: 'SUPER CENTOID', color: COLORS.alphaPink },
  { type: 'POLYMORPH', label: 'POLYMORPH', color: MIRAI_PALETTES.SOLO.hexPoly },
  { type: 'MASTER_FLUX_ENFORCER', label: 'MASTER FLUX', color: COLORS.cyan },
  { type: 'MASTER_NULL_ENFORCER', label: 'MASTER NULL', color: COLORS.nullRed },
  { type: 'CENTOPHAGE', label: 'CENTOPHAGE', color: COLORS.centophageAcid },
  { type: 'MIRAI_LEGION', label: 'MIRAI LEGION', color: MIRAI_PALETTES.OFFENSE.hexPoly }
];

function triggerMetamorphDownloadAndRegen(game, e) {
  const chosen = METAMORPH_ABSORB_POOL[Math.floor(Math.random() * METAMORPH_ABSORB_POOL.length)];
  e.absorbedType = chosen.type;
  e.absorbedColor = chosen.color;
  e.absorbedLabel = chosen.label;
  e.regenRemaining = METAMORPH_REGEN_TOTAL;
  e.regenTickTimer = METAMORPH_REGEN_INTERVAL;
  // Match real Enforcer / Pulsar initial dive hold instead of 1.2s spam diving!
  e.diveReadyTimer = getInitialDiveHold(chosen.type);
  e.masterDiveShotsFired = 0;

  if (chosen.type === 'ALPHA_CENTOID' || chosen.type === 'CENTOPHAGE') {
    const isPhage = chosen.type === 'CENTOPHAGE';
    e.state = 'METAMORPH_CENTOID';
    e.absorbedState = {
      isCentophageCopy: isPhage,
      speed: isPhage ? Math.round(158 * CENTOPHAGE_SPEED_MULT) : 158,
      axis: 'H',
      dirX: e.x < LOGICAL_W * 0.5 ? 1 : -1,
      dirY: 1,
      corridorDistLeft: isPhage ? 95 : 120,
      chaseTargetId: null,
      chaseTimer: CENTOPHAGE_CHECK_INTERVAL
    };
  } else if (chosen.type === 'MIRAI_LEGION') {
    const legInfo = attachMiraiLegionToMetamorph(game, e);
    e.metamorphLockTelegraph = 0;
    if (legInfo) {
      e.absorbedColor = legInfo.pal.hexPoly;
      e.absorbedLabel = `MIRAI ${legInfo.arch}`;
      e.absorbedState = {
        isLegionCopy: true,
        arch: legInfo.arch,
        pattern: legInfo.pattern
      };
    } else {
      e.state = 'METAMORPH_LEGION';
      e.absorbedState = {
        baseX: clamp(e.x, 108, LOGICAL_W - 108),
        baseY: clamp(e.y, 102, 230),
        swayClock: 0,
        swayDir: Math.random() < 0.5 ? 1 : -1
      };
    }
  } else if (chosen.type === 'POLYMORPH') {
    e.infectDelayTimer = 0.85;
    e.botnetFireTimer = POLYMORPH_BOTNET_FIRE_INTERVAL;
    e.botnetLaunchCursor = 0;
    e.absorbedState = { isPolyCopy: true };
  } else if (chosen.type === 'PULSAR') {
    e.pulsarTimer = 1.2;
    e.absorbedState = { isPulsarCopy: true };
  } else {
    // Elite or Master Flux / Null Enforcer (sniper disabled; shares standard Enforcer wing, dive & volley schedulers!)
    e.metamorphLockTelegraph = 0;
    e.shotCooldown = 1.2 + Math.random() * 0.9;
    e.absorbedState = {
      isEnforcerCopy: true,
      isNull: chosen.type.includes('NULL'),
      isMasterCopy: chosen.type.startsWith('MASTER_')
    };
  }

  const popupColor = e.absorbedColor || chosen.color;
  const popupLabel = e.absorbedLabel || chosen.label;
  game.synth.playMetamorphAbsorb();
  game.shake = Math.max(game.shake, 0.24);
  game.spawnDeleteBurst(e.x, e.y, popupColor, 22, 195);
  game.spawnDeleteBurst(e.x, e.y, COLORS.metamorphGold, 12, 145);
  game.spawnPopup(e.x, Math.max(48, e.y - 42), `DOWNLOADED ${popupLabel}!`, popupColor, 1.65);
  game.spawnPopup(e.x, Math.max(64, e.y - 24), `+${METAMORPH_REGEN_TOTAL} HP REGEN!`, COLORS.emerald, 1.45);
}

export function isSentryByteShieldActive(e) {
  return !!(e && e.type === 'SENTRY' && (e.shieldHp || 0) > 0 && (e.shieldProg || 0) >= 0.35);
}

export function getSentryByteShieldY(e, x) {
  const u = clamp((x - e.x) / SENTRY_SHIELD_HALF_W, -1, 1);
  return e.y + 23 + (1 - u * u) * 9;
}

export function getSentryByteShieldNormal(e, x) {
  const dx = clamp(x - e.x, -SENTRY_SHIELD_HALF_W, SENTRY_SHIELD_HALF_W);
  const nxRaw = (18 * dx) / (SENTRY_SHIELD_HALF_W * SENTRY_SHIELD_HALF_W);
  const nyRaw = 1;
  const len = Math.hypot(nxRaw, nyRaw) || 1;
  return { nx: nxRaw / len, ny: nyRaw / len };
}

export function hitTestSentryByteShield(game, x, y, radius = 0) {
  let closest = null;
  let closestY = -Infinity;
  for (const e of game.enemies) {
    if (!isSentryByteShieldActive(e)) continue;
    const halfW = SENTRY_SHIELD_HALF_W * clamp(e.shieldProg || 0, 0, 1);
    if (Math.abs(x - e.x) > halfW + radius) continue;
    const arcY = getSentryByteShieldY(e, x);
    if (y + radius >= arcY - 12 && y - radius <= arcY + 5) {
      if (arcY > closestY) {
        closestY = arcY;
        closest = e;
      }
    }
  }
  return closest;
}

export function damageSentryByteShield(game, e, dmg, hitX, hitY, quiet = false) {
  if (!e || e.type !== 'SENTRY' || (e.shieldHp || 0) <= 0) return false;
  e.shieldHp = Math.max(0, e.shieldHp - dmg);
  e.shieldFlash = 0.14;
  if (e.shieldHp <= 0.001) {
    e.shieldHp = 0;
    e.shieldProg = 0;
    e.shieldState = 'BROKEN';
    game.shake = Math.max(game.shake, 0.16);
    game.spawnDeleteBurst(e.x, e.y + 26, COLORS.forcefieldIce, 18, 175);
    game.spawnDeleteBurst(e.x, e.y + 26, COLORS.forcefieldBright, 10, 140);
    if (game.synth && game.synth.playByteShieldBreak) game.synth.playByteShieldBreak();
    else game.synth.playThreadShatter();
    game.spawnPopup(e.x, e.y + 10, 'BYTESHIELD SHATTERED!', COLORS.forcefieldIce, 1.2);
  } else if (!quiet) {
    if (game.synth && game.synth.playByteShieldHit) game.synth.playByteShieldHit();
    else game.synth.playArmorPing();
    game.spawnDeleteBurst(hitX, hitY, COLORS.forcefieldIce, 5, 95);
  }
  return true;
}

export function damageEnemy(game, idx, dmg, hitX, hitY, sparkCol = COLORS.white, quiet = false, opts = null) {
  const e = game.enemies[idx];
  if (!e || e.ghostOffscreen || e.bitBugHidden || (e.bitBugSpawnGrace || 0) > 0) return;

  // Enforcer Tractor Capacitor Shield absorbs 1.0 hit during approach
  if (e.state === 'BEAM_APPROACH' && e.beamShield > 0.001) {
    e.beamShield -= Math.min(1, dmg);
    e.hitFlash = 0.14;
    if (!quiet || e.beamShield <= 0.001) {
      game.synth.playThreadDeflect();
      game.spawnDeleteBurst(hitX, hitY, COLORS.cyan, 8, 120);
    }
    return;
  }

  const isFriendlyFire = !!(opts && opts.friendlyFire);

  // Zero-Day 16.0s Damage Bonus: 1.5x damage to infected enemies across ALL active power-ups & player shots!
  if (
    !isFriendlyFire &&
    game.zeroDayState &&
    game.zeroDayState.phase === 'BONUS' &&
    game.zeroDayState.bonusTimer > 0 &&
    isEnemyInfected(game, e) &&
    !(opts && opts.fromVirusBullet)
  ) {
    dmg *= ZERO_DAY_BONUS_DMG_MULT;
  }

  // Innate Enemy Type Resistances + Ghost Process 1st-Form -50% Power-Up Damage Debuff:
  // - Ghost Process blast debuff: -50% damage for ALL power-ups (normal standard white Aurex shots stay 100%!)
  // - Bit Bugs (initial 6-HP & divided 1-HP): 75% resistance to Continuous Laser ('RED') & Arc Wave / Arc Cannon ('PURPLE')
  // - All Centoids (Centoid, Super Centoid, Centophage): 50% resistance to Arc Wave + Arc Cannon ('PURPLE')
  // - Pulsars: 50% resistance to Chain Lightning + Lightning Cannon ('YELLOW')
  // - Mirai Legion Polymorphs, Mirai Legion Botnets & Solo Polymorphs: 33% resistance to Continuous Laser ('RED')
  const dmgSource = (opts && opts.source) || (opts && opts.fromVirusBullet ? 'PAYLOAD' : 'STANDARD');
  if (
    !isFriendlyFire &&
    dmgSource !== 'STANDARD' &&
    dmgSource !== 'FRIENDLY_FIRE' &&
    dmgSource !== 'PURGE' &&
    isPowerupDmgDebuffActive(game)
  ) {
    dmg *= GHOST_BLAST_PWR_DMG_MULT;
  }
  if (e.type === 'BIT_BUG' && (dmgSource === 'RED' || dmgSource === 'PURPLE')) {
    dmg *= BIT_BUG_RESIST_MULT;
  } else if (e.isCentoid && dmgSource === 'PURPLE') {
    dmg *= CENTOID_ARC_DMG_MULT;
  } else if (e.type === 'PULSAR' && dmgSource === 'YELLOW') {
    dmg *= PULSAR_LIGHTNING_DMG_MULT;
  } else if ((e.type === 'POLYMORPH' || (e.type === 'BOTNET' && !!e.miraiLegionId)) && dmgSource === 'RED') {
    dmg *= MIRAI_LASER_DMG_MULT;
  }

  // Metamorph 24 HP Resistance (-75% damage from the power-up that dealt the most damage to it; NEVER normal Aurex shots!)
  let resistedHit = false;
  if (e.type === 'METAMORPH' && !isFriendlyFire) {
    if (e.resistedPowerup && e.resistedPowerup !== 'STANDARD' && dmgSource === e.resistedPowerup) {
      dmg *= METAMORPH_RESIST_MULT;
      resistedHit = true;
    }
    if (dmgSource !== 'STANDARD' && dmgSource !== 'FRIENDLY_FIRE') {
      if (!e.dmgBySource) e.dmgBySource = {};
      e.dmgBySource[dmgSource] = (e.dmgBySource[dmgSource] || 0) + dmg;
    }
  }

  // Botnets being shot out from Offense Mirai Legions can be one-shot by any player attack!
  if (
    !isFriendlyFire &&
    e.type === 'BOTNET' &&
    e.miraiLegionId &&
    e.miraiArchetype === 'OFFENSE' &&
    (e.state === 'BOTNET_LOCK' || e.state === 'BOTNET_BLITZ') &&
    !(opts && opts.fromVirusBullet)
  ) {
    dmg = Math.max(dmg, e.hp);
  }

  e.hp -= dmg;
  e.hitFlash = 0.12;
  if (e.hp <= 0.001) {
    destroyEnemy(game, idx, !isFriendlyFire, opts);
  } else {
    checkV1SynergyShift(game, e);

    // Metamorph Phase Thresholds: 24 HP -> 75% Resistance (power-ups ONLY, never normal Aurex shots!); 12 HP -> Absorb + 12 HP Regen!
    if (e.type === 'METAMORPH') {
      if (!e.adaptTriggered24 && e.hp <= METAMORPH_ADAPT_HP + 0.001) {
        const pwrKeys = ['CYAN', 'RED', 'PURPLE', 'YELLOW', 'CLONE', 'PLASMA', 'PAYLOAD', 'BEACON', 'CIPHER'];
        let bestSrc = null;
        let bestDmg = 0;
        for (const k of pwrKeys) {
          const val = (e.dmgBySource && e.dmgBySource[k]) || 0;
          if (val > bestDmg) {
            bestDmg = val;
            bestSrc = k;
          }
        }
        if (bestSrc) {
          e.adaptTriggered24 = true;
          e.resistedPowerup = bestSrc;
          const resistLabel = getPowerupDisplayName(bestSrc, true);
          game.synth.playMetamorphAdapt();
          game.spawnDeleteBurst(e.x, e.y, COLORS.metamorphGold, 16, 165);
          game.spawnPopup(e.x, Math.max(46, e.y - 38), `ADAPTED: -75% ${resistLabel}!`, COLORS.metamorphGold, 1.55);
        }
      }
      if (!e.absorbTriggered12 && e.hp <= METAMORPH_ABSORB_HP + 0.001) {
        e.absorbTriggered12 = true;
        triggerMetamorphDownloadAndRegen(game, e);
      }
    }

    if (resistedHit && !quiet && (e.resistPopupCooldown || 0) <= 0) {
      e.resistPopupCooldown = 0.9;
      game.spawnPopup(hitX, hitY - 18, 'RESIST -75%', COLORS.metamorphGold, 0.78);
    }
    if (!quiet) {
      game.synth.playArmorPing();
      game.spawnDeleteBurst(hitX, hitY, resistedHit ? COLORS.metamorphGold : sparkCol, 4, 85);
    }
  }
}

export function destroyEnemy(game, idx, scored = true, opts = null) {
  const e = game.enemies[idx];
  if (!e) return;
  if (e.type === 'GHOST_PROCESS' && e.ghostPhase === 2 && opts && opts.fromForceQuit) return;

  // Centoid / Alpha Centoid segments handle headshot insta-delete & max-2 body splits!
  if (e.isCentoid) {
    handleCentoidSegmentDestroyed(game, e, idx, scored, opts);
    return;
  }

  const wasInfected = isEnemyInfected(game, e);
  const killedByUser = scored && !(opts && opts.fromVirusBullet) && !(opts && opts.chainKilled);

  handleEnforcerDestroyed(game, e, scored);

  // Pulsar (or Metamorph mimicking Pulsar!) explodes on death into 3-4 omnidirectional downward-trailing spark lines!
  if (e.type === 'PULSAR' || (e.type === 'METAMORPH' && e.absorbedType === 'PULSAR')) {
    spawnPulsarDeathSparks(game, e.x, e.y);
  }

  // Ghost Process / Fatal.ERR unleashes its Obsidian Aurora glitch flame AoE on defeat (suppressed when cleanly Force-Quit!)
  if (e.type === 'GHOST_PROCESS') {
    spawnGhostDeathFlame(game, e, opts);
  }

  // Color-shifted V1 Enforcer death AOE enemy power-up (non-stacking!)
  if (e.type === 'V1_ENFORCER' && e.v1Synergy) {
    const isFlux = e.v1Synergy === 'FLUX';
    const buffCol = isFlux ? COLORS.cyan : COLORS.nullRed;
    game.enemyBuffWaves.push({
      x: e.x,
      y: e.y,
      radius: 14,
      maxRadius: V1_BUFF_AOE_RADIUS,
      color: buffCol,
      life: 0.55,
      maxLife: 0.55
    });
    let buffedCount = 0;
    for (const other of game.enemies) {
      if (other === e) continue;
      if (Math.hypot(other.x - e.x, other.y - e.y) <= V1_BUFF_AOE_RADIUS) {
        if (isFlux && !other.speedBuffed) {
          other.speedBuffed = true;
          buffedCount++;
        } else if (!isFlux && !other.hpBuffed) {
          other.hpBuffed = true;
          const addHp = Math.ceil(other.maxHp * 0.33);
          other.maxHp += addHp;
          other.hp += addHp;
          buffedCount++;
        }
      }
    }
    if (buffedCount > 0) {
      game.spawnPopup(
        e.x,
        e.y - 26,
        isFlux ? 'ENEMY +30% SPD!' : 'ENEMY +33% HP!',
        buffCol,
        1.35
      );
    }
  }

  const miraiPal = e.miraiArchetype === 'OFFENSE'
    ? MIRAI_PALETTES.OFFENSE
    : (e.miraiArchetype === 'DEFENSE' ? MIRAI_PALETTES.DEFENSE : MIRAI_PALETTES.SOLO);
  const col = (e.type === 'NULL_ENFORCER' || e.type === 'MASTER_NULL_ENFORCER') ? COLORS.nullRed
    : ((e.type === 'FLUX_ENFORCER' || e.type === 'MASTER_FLUX_ENFORCER') ? COLORS.cyan
      : (e.type === 'SENTRY'
        ? COLORS.forcefieldIce
        : (e.type === 'GHOST_PROCESS'
          ? (e.ghostPhase === 2 ? COLORS.ghostViolet : COLORS.ghostCyan)
          : (e.type === 'BIT_BUG'
            ? (e.isBitBugClone ? COLORS.bitBugInvCyan : COLORS.cipherBrightRed)
            : (e.type === 'METAMORPH'
              ? (e.absorbedColor || COLORS.metamorphGold)
              : (e.type === 'PULSAR'
                ? COLORS.yellow
                : (e.type === 'POLYMORPH'
                  ? miraiPal.hexPoly
                  : (e.type === 'BOTNET'
                    ? miraiPal.hexBot
                    : (e.type === 'V1_ENFORCER'
                      ? (e.v1Synergy === 'FLUX' ? COLORS.cyan : (e.v1Synergy === 'NULL' ? COLORS.nullRed : COLORS.v1Orange))
                      : (e.type === 'INTERCEPTOR' ? COLORS.gold : COLORS.cyan))))))))));

  game.spawnDeleteBurst(e.x, e.y, col, e.isMaster ? 38 : (e.isElite ? 28 : 16), e.isMaster ? 250 : (e.isElite ? 220 : 165));
  game.synth.playDeleteBurst(e.isElite || e.isEnforcer);

  if (e.isMaster) {
    game.shake = 0.28;
    game.hitStop = 0.045;
  } else if (e.isElite) {
    game.shake = 0.18;
    game.hitStop = 0.03;
  }

  // Fertile Bit Bugs (initial 12-HP parent + the 1 fertile 2-HP clone per split, max 3 divisions)
  // have a 50% chance to split 1 -> 4 when defeated! Spawn daughters BEFORE lineage drop roll so
  // the drop waits until the full lineage (including death-split spawns) is cleared.
  if (e.type === 'BIT_BUG' && scored) {
    tryBitBugDeathSplit(game, e, opts);
  }

  if (scored) {
    if (!(opts && opts.skipDrop)) {
      rollEnemyCapsuleDrop(game, e, opts);
    }

    if (game.sectorPhase === 'CHALLENGE' || game.sectorPhase === 'CHALLENGE_BANNER') {
      game.challengeHits++;
      if (game.challengeInExtra) {
        game.challengeExtraHits = (game.challengeExtraHits || 0) + 1;
        if (e.isMaster) {
          game.challengeExtraMastersKilled = (game.challengeExtraMastersKilled || 0) + 1;
        }
      } else {
        game.challengeRegHits = (game.challengeRegHits || 0) + 1;
        if (e.isMaster) {
          game.challengeRegMastersKilled = (game.challengeRegMastersKilled || 0) + 1;
        }
      }
      const chPts = e.isMaster ? 2500 : (e.isChallengeElite ? 1500 : ((e.isChallengeExtra || e.isChallengeGuard) ? e.ptsForm : 100));
      game.addScore(chPts, e.x, e.y, (e.isChallengeElite || e.isChallengeExtra || e.isChallengeGuard) ? col : COLORS.gold);
    } else {
      const isDiving = e.state === 'DIVING' || e.state === 'BEAMING' || e.state === 'BEAM_APPROACH' || e.state === 'BOTNET_BLITZ';
      game.addScore(isDiving ? e.ptsDive : e.ptsForm, e.x, e.y, col);
    }
  }

  // Remove target BEFORE chain-deleting Mirai Legion Botnets or triggering infected death AoE!
  const rmIdx = game.enemies.indexOf(e);
  if (rmIdx >= 0) game.enemies.splice(rmIdx, 1);

  if (wasInfected && killedByUser) {
    triggerInfectedDeathGlitchExplosion(game, e.x, e.y);
  }

  handleMiraiEnemyDestroyed(game, e, !(opts && opts.chainKilled), destroyEnemy, scored);
}

function getFormationTarget(game, e, clockOverride = null) {
  const cx = LOGICAL_W * 0.5;
  const clk = clockOverride !== null ? clockOverride : game.formationClock;
  const mode = game.swayMode || 'SWAY';

  if (mode === 'FIGURE8') {
    const sx = Math.sin(clk * 1.25) * 28;
    const sy = Math.sin(clk * 2.5 + e.rowIdx * 0.4) * 7;
    return { x: cx + (e.homeX - cx) * (1 + Math.sin(clk * 1.6) * 0.04) + sx, y: e.homeY + sy };
  }
  if (mode === 'COUNTER_ROW') {
    const dir = e.rowIdx % 2 === 0 ? 1 : -1;
    const sx = Math.sin(clk * 1.35) * 24 * dir;
    return { x: e.homeX + sx, y: e.homeY + Math.cos(clk * 2.0 + e.homeX * 0.02) * 5 };
  }
  if (mode === 'ACCORDION') {
    const breath = 1 + Math.sin(clk * 2.15) * 0.095;
    const sx = Math.sin(clk * 0.95) * 16;
    return { x: cx + (e.homeX - cx) * breath + sx, y: e.homeY + Math.sin(clk * 2.15 + e.rowIdx * 0.6) * 6 };
  }
  const swayX = Math.sin(clk * 1.15) * 24;
  const breath = 1 + Math.sin(clk * 1.8) * 0.045;
  return {
    x: cx + (e.homeX - cx) * breath + swayX,
    y: e.homeY + Math.sin(clk * 1.8 + e.homeX * 0.02) * 4
  };
}

function updateChallengeExtraEnemy(game, e, dt) {
  const d = e.extraData;
  d.clock += dt;
  const p = game.player;
  const infected = isEnemyInfected(game, e);
  const canFireExtra = !infected && !(e.fireDisabledTimer > 0) && e.type !== 'BOTNET' && e.type !== 'POLYMORPH';
  const bulletSpd = Math.min(430, 275 + game.sector * 8);
  const bCol = e.type === 'NULL_ENFORCER' ? COLORS.nullRed : (e.type === 'FLUX_ENFORCER' ? COLORS.cyan : COLORS.amber);

  // Botnets in Challenge Extra Rounds follow their movement path and take staggered 1-3s turns via updateMiraiSystem!

  if (e.extraPattern === 'DIAMOND_VORTEX') {
    const cx = LOGICAL_W * 0.5;
    const cy = 215;
    if (d.clock < 1.15) {
      const t = d.clock / 1.15;
      const ease = 1 - Math.pow(1 - t, 3);
      const ca = Math.cos(d.baseAngle);
      const sa = Math.sin(d.baseAngle);
      const diam = 1 / (Math.abs(ca) + Math.abs(sa));
      const tx = cx + ca * diam * d.orbitRx;
      const ty = cy + sa * diam * d.orbitRy;
      e.x = lerp(e.x, tx, Math.min(1, dt * 6 + ease * 0.14));
      e.y = lerp(e.y, ty, Math.min(1, dt * 6 + ease * 0.14));
    } else if (d.clock < d.peelDelay) {
      const orbT = d.clock - 1.15;
      const ang = d.baseAngle + orbT * 1.65 * d.orbitDir;
      const pulse = 1 + Math.sin(orbT * 3.6) * 0.14;
      // Diamond-shaped superellipse orbit
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const diam = 1 / (Math.abs(ca) + Math.abs(sa));
      e.x = cx + ca * diam * d.orbitRx * pulse;
      e.y = cy + sa * diam * d.orbitRy * pulse;
      d.shotTimer -= dt;
      if (canFireExtra && d.shotTimer <= 0 && p.alive) {
        fireAimedBullet(game, e.x, e.y + 10, bulletSpd, bCol, 0, 0.25);
        d.shotTimer = 1.45;
      }
    } else {
      e.x += d.exitVx * dt;
      e.y += d.exitVy * dt;
      d.shotTimer -= dt;
      if (canFireExtra && d.shotTimer <= 0 && e.y < LOGICAL_H - 170 && p.alive) {
        fireAimedBullet(game, e.x, e.y + 10, bulletSpd * 1.05, bCol);
        d.shotTimer = 1.2;
      }
    }
    return e.y > LOGICAL_H + 56 || e.x < -64 || e.x > LOGICAL_W + 64;
  }

  if (e.extraPattern === 'TWIN_PINCER') {
    if (d.clock < 1.05) {
      const k = Math.min(1, dt * 5.2);
      e.x += (d.holdX - e.x) * k;
      e.y += (d.holdY - e.y) * k;
    } else if (d.clock < 1.05 + d.holdDur) {
      const t = d.clock - 1.05;
      e.x = d.holdX + Math.sin(t * 4.2) * 14 * d.side;
      e.y = d.holdY + Math.cos(t * 3.0) * 8;
      d.shotTimer -= dt;
      if (canFireExtra && d.shotTimer <= 0 && p.alive) {
        // Converging crossfire volley
        fireAimedBullet(game, e.x, e.y + 10, bulletSpd, bCol, -0.14 * d.side, 0.3);
        if (e.isEnforcer) {
          fireAimedBullet(game, e.x, e.y + 10, bulletSpd, bCol, 0.12 * d.side, 0);
        }
        d.shotTimer = 1.25;
      }
    } else {
      const spd = 285;
      e.x += Math.cos(d.scissorAngle) * spd * dt;
      e.y += Math.sin(d.scissorAngle) * spd * dt;
    }
    return e.y > LOGICAL_H + 56 || e.x < -64 || e.x > LOGICAL_W + 64;
  }

  if (e.extraPattern === 'HELIX_BARRAGE') {
    e.y += d.vy * dt;
    e.x = LOGICAL_W * 0.5 + Math.sin(d.clock * 3.3 + d.phase) * d.amp;
    d.shotTimer -= dt;
    if (canFireExtra && d.shotTimer <= 0 && e.y > 40 && e.y < LOGICAL_H - 165 && p.alive) {
      if (e.type === 'INTERCEPTOR') {
        fireAimedBullet(game, e.x, e.y + 10, bulletSpd, COLORS.gold, -0.18);
        fireAimedBullet(game, e.x, e.y + 10, bulletSpd, COLORS.gold, 0.18);
      } else {
        fireAimedBullet(game, e.x, e.y + 10, bulletSpd, COLORS.cyan, 0, 0.25);
      }
      d.shotTimer = 1.15;
    }
    return e.y > LOGICAL_H + 56;
  }

  if (e.extraPattern === 'TESLA_SWEEP') {
    if (d.clock < 1.1) {
      const k = Math.min(1, dt * 5.0);
      e.x += (d.holdX - e.x) * k;
      e.y += (d.holdY - e.y) * k;
    } else if (d.clock < 1.1 + d.holdDur) {
      const t = d.clock - 1.1;
      e.x = clamp(d.holdX + Math.sin(t * 2.4) * 26 * d.side, 38, LOGICAL_W - 38);
      e.y = d.holdY + Math.cos(t * 1.9) * 14;
      // Let Pulsar fire leaf-falling electro balls cleanly during Tesla Sweep!
      if (e.type === 'PULSAR' && !(e.fireDisabledTimer > 0)) {
        d.shotTimer -= dt;
        if (d.shotTimer <= 0 && p.alive) {
          d.shotTimer = 2.6;
          game.electroBalls.push({
            baseX: e.x,
            x: e.x,
            y: e.y + 18,
            vy: 92 + Math.random() * 16,
            swayAmp: 34 + Math.random() * 20,
            swayFreq: 2.8 + Math.random() * 1.1,
            phase: Math.random() * Math.PI * 2,
            age: 0,
            radius: 13
          });
          game.synth.playElectroBall();
        }
      }
    } else {
      e.x += d.side * 95 * dt;
      e.y += 195 * dt;
    }
    return e.y > LOGICAL_H + 56 || e.x < -64 || e.x > LOGICAL_W + 64;
  }

  // PHALANX_ASSAULT
  if (d.role === 'WALL') {
    const marchWave = Math.sin(d.clock * 2.2);
    e.x = clamp(d.laneX + marchWave * 28, 38, LOGICAL_W - 38);
    // Stepped advance: surge down then briefly brace
    const stepSpeed = Math.sin(d.clock * 2.4) > -0.25 ? 82 : 24;
    e.y += stepSpeed * dt;

    if (e.isElite && !d.wingFired && e.y > 105) {
      d.wingFired = true;
      spawnEnforcerWing(game, e, false, 0, e.x < LOGICAL_W * 0.5 ? 1 : -1, 0);
    }

    d.shotTimer -= dt;
    if (d.shotTimer <= 0 && !(e.fireDisabledTimer > 0) && e.y > 35 && e.y < LOGICAL_H - 150 && p.alive) {
      fireDirectedBullet(game, e.x - 10, e.y + 14, Math.PI * 0.5, bulletSpd * 0.95, bCol);
      fireDirectedBullet(game, e.x + 10, e.y + 14, Math.PI * 0.5, bulletSpd * 0.95, bCol);
      d.shotTimer = 2.6; // Nerfed double-shot fire rate by 50% (1.3s -> 2.6s)
    }
    return e.y > LOGICAL_H + 56;
  }

  // PHALANX FLANKER
  e.y += 162 * dt;
  const edgeBase = d.side < 0 ? 58 : LOGICAL_W - 58;
  e.x = edgeBase - d.side * Math.sin(d.clock * 3.8) * 44;
  d.shotTimer -= dt;
  if (d.shotTimer <= 0 && !(e.fireDisabledTimer > 0) && e.y > 50 && e.y < LOGICAL_H - 140 && p.alive) {
    fireAimedBullet(game, e.x, e.y + 10, bulletSpd * 1.04, COLORS.gold, 0, 0.35);
    d.shotTimer = 0.95;
  }
  return e.y > LOGICAL_H + 56;
}

/**
 * Chain Lightning contact repel: bounces a colliding enemy plane ~3 planes (114px) away
 * and disables its firing for 4.0 seconds!
 */
function repelEnemyWithLightning(game, e) {
  const p = game.player;
  if ((e.repelGrace || 0) > 0) return;

  let dx = e.x - p.x;
  let dy = e.y - p.y;
  let len = Math.hypot(dx, dy);
  if (len < 0.1) {
    dx = (Math.random() < 0.5 ? -0.35 : 0.35);
    dy = -1;
    len = Math.hypot(dx, dy);
  }
  dx /= len;
  dy /= len;
  // Bias upward so bounced enemies launch crisply away from the player zone
  if (dy > -0.55) {
    dy = -0.78;
    const nLen = Math.hypot(dx, dy);
    dx /= nLen;
    dy /= nLen;
  }

  if (e.isCentoid) {
    const chain = game.centoidChains && game.centoidChains.get(e.centoidChainId);
    const shiftX = dx * CHAIN_LIGHTNING_REPEL_DIST;
    const shiftY = dy * CHAIN_LIGHTNING_REPEL_DIST;
    for (const seg of game.enemies) {
      if (seg.isCentoid && seg.centoidChainId === e.centoidChainId) {
        seg.x = clamp(seg.x + shiftX, 24, LOGICAL_W - 24);
        seg.y = clamp(seg.y + shiftY, 54, LOGICAL_H - 96);
        seg.fireDisabledTimer = CHAIN_LIGHTNING_DISABLE_DUR;
        seg.repelGrace = 0.48;
        seg.hitFlash = 0.16;
      }
    }
    if (chain && chain.history) {
      for (const pt of chain.history) {
        pt.x = clamp(pt.x + shiftX, 24, LOGICAL_W - 24);
        pt.y = clamp(pt.y + shiftY, 54, LOGICAL_H - 96);
      }
      chain.dirY = -1;
    }
  } else {
    if (game.activeBeamBoss && game.activeBeamBoss.id === e.id) {
      game.activeBeamBoss = null;
      game.synth.stopTractorBeam();
    }
    e.bounceStartX = e.x;
    e.bounceStartY = e.y;
    e.bounceEndX = clamp(e.x + dx * CHAIN_LIGHTNING_REPEL_DIST, 28, LOGICAL_W - 28);
    e.bounceEndY = clamp(e.y + dy * CHAIN_LIGHTNING_REPEL_DIST, 56, LOGICAL_H - 96);
    e.bounceT = 0;
    e.bounceDur = 0.28;
    e.state = 'BOUNCING';
    e.fireDisabledTimer = CHAIN_LIGHTNING_DISABLE_DUR;
    e.repelGrace = 0.48;
    e.hitFlash = 0.18;
  }

  game.spawnDeleteBurst(e.x, e.y, COLORS.yellow, 12, 145, 'PLAYER');
  game.synth.playChainLightning();
  game.spawnPopup(e.x, e.y - 24, `REPELLED! FIRE OFF ${CHAIN_LIGHTNING_DISABLE_DUR}s`, COLORS.yellow, 1.15);
}

export function updateEnemies(game, dt) {
  const holdFormationClock = !!(
    game.sandboxPauseAnim ||
    (game.sandboxMode &&
      game.sandbox &&
      game.sandbox.deployMode !== 'OFF' &&
      (game.sandbox.designerActive || (game.sandbox.snapStep || 0) > 0 || game.sandbox.mirrorX))
  );
  if (!holdFormationClock) {
    game.formationClock += dt;
  }
  const p = game.player;
  let beamActive = false;

  // Reset shared Master Enforcer diving triple-bullet budget once no Master Enforcer (or Master-Enforcer Metamorph) is actively diving above firing cutoff
  const hasActiveDivingMaster = game.enemies.some(
    en => isMasterEnforcerDiver(en) && en.state === 'DIVING' && en.y < LOGICAL_H - 145
  );
  if (!hasActiveDivingMaster) {
    game.masterDiveVolleyBudget = MASTER_DIVE_VOLLEY_CAP;
  }

  // Update V1 Enforcer AOE buff shockwave rings
  for (let wi = game.enemyBuffWaves.length - 1; wi >= 0; wi--) {
    const bw = game.enemyBuffWaves[wi];
    bw.life -= dt;
    const prog = clamp(1 - bw.life / bw.maxLife, 0, 1);
    bw.radius = lerp(14, bw.maxRadius, 1 - Math.pow(1 - prog, 2.4));
    if (bw.life <= 0) game.enemyBuffWaves.splice(wi, 1);
  }

  // Update all living Centoid & Alpha Centoid segment chains
  updateCentoids(game, dt);

  // Update Mirai Legions, Solo Polymorph drone corruption, 6s empty-grab dives, Botnet blitzes & Zero-Day virus infection!
  updateMiraiSystem(game, dt, damageEnemy, assignDivePattern);

  // Snapshot-safe iteration: Death Cross Lightning inside damagePlayer() can one-shot
  // and splice multiple enemies out of game.enemies during the same frame!
  const removeEnemyRef = (target) => {
    if (target && target.type === 'METAMORPH' && target.miraiLegionId && game.miraiLegions) {
      const legId = target.miraiLegionId;
      for (let i = game.enemies.length - 1; i >= 0; i--) {
        if (game.enemies[i] !== target && game.enemies[i].miraiLegionId === legId) {
          game.enemies.splice(i, 1);
        }
      }
      game.miraiLegions.delete(legId);
    }
    if (target && ((target.type === 'POLYMORPH' && !target.miraiLegionId) || target.type === 'METAMORPH')) {
      releaseSoloPolymorphBotnets(game, target, true);
    }
    const rmIdx = game.enemies.indexOf(target);
    if (rmIdx >= 0) game.enemies.splice(rmIdx, 1);
  };

  for (const e of [...game.enemies]) {
    if (!e || game.enemies.indexOf(e) < 0) continue;
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.surgePulse > 0) e.surgePulse = Math.max(0, e.surgePulse - dt);
    if (e.fireDisabledTimer > 0) e.fireDisabledTimer = Math.max(0, e.fireDisabledTimer - dt);
    if (e.repelGrace > 0) e.repelGrace = Math.max(0, e.repelGrace - dt);
    if (e.resistPopupCooldown > 0) e.resistPopupCooldown = Math.max(0, e.resistPopupCooldown - dt);
    if (e.shieldFlash > 0) e.shieldFlash = Math.max(0, e.shieldFlash - dt);
    if (e.sentryMuzzleFlash > 0) e.sentryMuzzleFlash = Math.max(0, e.sentryMuzzleFlash - dt);
    if (e.bitBugSpawnGrace > 0) e.bitBugSpawnGrace = Math.max(0, e.bitBugSpawnGrace - dt);
    if (e.spoofGlitchFlash > 0) e.spoofGlitchFlash = Math.max(0, e.spoofGlitchFlash - dt);
    const sentryShieldSlow = (e.type === 'SENTRY' && isSentryByteShieldActive(e)) ? 0.5 : 1.0;
    const spdMult = (e.speedBuffed ? 1.3 : 1.0) * sentryShieldSlow;

    if (e.isCentoid) {
      // Centoids already moved via updateCentoids — check clone & player collisions (infected serpents don't hurt player!)
      const centoidInfected = isEnemyInfected(game, e);
      if (!centoidInfected && game.fighterClones && game.fighterClones.length > 0) {
        for (let ci = game.fighterClones.length - 1; ci >= 0; ci--) {
          const cl = game.fighterClones[ci];
          if (cl.detached && cl.invulnTimer <= 0 && Math.hypot(e.x - cl.x, e.y - cl.y) < e.hitRadius + 10) {
            damageFighterClone(game, ci);
          }
        }
      }
      if (
        !centoidInfected &&
        p.alive &&
        !p.capturedById &&
        !(e.repelGrace > 0) &&
        Math.hypot(e.x - p.x, e.y - p.y) < e.hitRadius + (p.dual ? 14 : 8)
      ) {
        if (isLightningShieldActive(game)) {
          repelEnemyWithLightning(game, e);
        } else if (p.invulnTimer <= 0 && !isPlasmaShieldActive(game)) {
          game.damagePlayer(e.x, e.y);
        }
      }
      continue;
    }

    const infected = isEnemyInfected(game, e);

    // Consecutive Enforcer Wing Surge queue — PAUSED while fire-disabled, infected, preparing to abduct, abducting, or Sandbox Idle!
    if (!game.sandboxIdle && !infected && !(e.fireDisabledTimer > 0) && e.wingSurgeQueue > 0 && e.state !== 'BEAM_APPROACH' && e.state !== 'BEAMING') {
      e.wingSurgeTimer -= dt;
      if (e.wingSurgeTimer <= 0) {
        const idx = e.wingSurgeQueue;
        e.wingSurgeQueue--;
        e.wingSurgeTimer = ELITE_SURGE_INTERVAL;
        spawnEnforcerWing(game, e, false, idx);
      }
    }

    // Pulsar (or Metamorph mimicking Pulsar!) 3.0s leaf-falling electro ball attacks
    if (e.type === 'PULSAR' || (e.type === 'METAMORPH' && e.absorbedType === 'PULSAR')) {
      updatePulsarAttacks(game, e, dt);
    }

    // Sector 06 Sentry: Materialized 20-HP ByteShield cycle & random 5s / 50% 3-shot burst (0.3s interval)
    if (e.type === 'SENTRY' && e.state === 'FORMATION') {
      if (e.shieldState === 'MATERIALIZING') {
        if ((e.shieldHp || 0) <= 0) {
          e.shieldState = 'BROKEN';
          e.shieldProg = 0;
        } else if (!game.sandboxPauseAnim) {
          e.shieldProg = Math.min(1, (e.shieldProg || 0) + dt / SENTRY_SHIELD_MAT_DUR);
          if (e.shieldProg >= 0.999) {
            e.shieldProg = 1;
            e.shieldState = 'ACTIVE';
          }
        }
      } else if (e.shieldState === 'DEMATERIALIZING') {
        if (!game.sandboxPauseAnim) {
          e.shieldProg = Math.max(0, (e.shieldProg || 0) - dt / SENTRY_SHIELD_DEMAT_DUR);
          if (e.shieldProg <= 0.001) {
            e.shieldProg = 0;
            e.shieldState = 'FIRING';
            e.sentryBurstTimer = 0.04;
          }
        }
      } else if (e.shieldState === 'FIRING') {
        if (game.sandboxIdle || infected || (e.fireDisabledTimer > 0) || !p.alive || p.capturedById) {
          e.sentryBurstLeft = 0;
          e.shieldState = (e.shieldHp || 0) > 0 ? 'MATERIALIZING' : 'BROKEN';
        } else {
          e.sentryBurstTimer = (e.sentryBurstTimer || 0) - dt;
          if (e.sentryBurstTimer <= 0 && (e.sentryBurstLeft || 0) > 0) {
            fireAimedBullet(game, e.x, e.y + 16, 345, COLORS.forcefieldRose, 0, 0.22);
            e.sentryMuzzleFlash = 0.11;
            if (game.synth && game.synth.playSentryShot) game.synth.playSentryShot();
            e.sentryBurstLeft--;
            if (e.sentryBurstLeft > 0) {
              e.sentryBurstTimer = SENTRY_BURST_INTERVAL;
            } else {
              e.sentryFireCheckTimer = SENTRY_FIRE_CHECK_INTERVAL;
              if ((e.shieldHp || 0) > 0) {
                e.shieldState = 'MATERIALIZING';
                if (game.synth && game.synth.playForcefieldMat) game.synth.playForcefieldMat();
              } else {
                e.shieldState = 'BROKEN';
              }
            }
          }
        }
      } else if (
        (e.shieldState === 'ACTIVE' || e.shieldState === 'BROKEN') &&
        !game.sandboxIdle &&
        !infected &&
        !(e.fireDisabledTimer > 0) &&
        p.alive &&
        !p.capturedById
      ) {
        if (e.sentryFireCheckTimer === undefined) {
          e.sentryFireCheckTimer = SENTRY_FIRE_CHECK_INTERVAL;
        }
        e.sentryFireCheckTimer -= dt;
        if (e.sentryFireCheckTimer <= 0) {
          e.sentryFireCheckTimer = SENTRY_FIRE_CHECK_INTERVAL;
          if (Math.random() < SENTRY_FIRE_CHANCE) {
            e.sentryBurstLeft = SENTRY_BURST_COUNT;
            if ((e.shieldHp || 0) > 0 && (e.shieldProg || 0) > 0.01) {
              e.shieldState = 'DEMATERIALIZING';
              if (game.synth && game.synth.playForcefieldDemat) game.synth.playForcefieldDemat();
            } else {
              e.shieldState = 'FIRING';
              e.sentryBurstTimer = 0.04;
            }
          }
        }
      }
    }

    // Metamorph 12 HP Regeneration (+1 HP every 0.5s) + 3.0s High-Speed Lock-On Bullet + Absorbed Enforcer Wings!
    if (e.type === 'METAMORPH') {
      if ((e.regenRemaining || 0) > 0 && !game.sandboxIdle) {
        e.regenTickTimer = (e.regenTickTimer !== undefined ? e.regenTickTimer : METAMORPH_REGEN_INTERVAL) - dt;
        if (e.regenTickTimer <= 0) {
          e.regenTickTimer += METAMORPH_REGEN_INTERVAL;
          e.regenRemaining = Math.max(0, e.regenRemaining - 1);
          if (e.hp < e.maxHp) {
            e.hp = Math.min(e.maxHp, e.hp + 1);
            game.spawnDeleteBurst(e.x, e.y, COLORS.emerald, 4, 72);
            if (game.synth && game.synth.playMetamorphRegen) game.synth.playMetamorphRegen();
          }
        }
      }

      if (
        !game.sandboxIdle &&
        !infected &&
        !(e.fireDisabledTimer > 0) &&
        e.state !== 'ENTERING' &&
        e.state !== 'BOUNCING' &&
        p.alive &&
        !p.capturedById
      ) {
        // Metamorph signature surprise sniper shot (828 px/s, gentle 0.66 rad/s homing, random 1.0s–6.0s cadence!)
        // Disabled while in Mirai Legion form OR after absorbing any Flux/Null Enforcer of any kind!
        const metaSniperDisabled =
          e.absorbedType === 'MIRAI_LEGION' ||
          e.absorbedType === 'FLUX_ENFORCER' ||
          e.absorbedType === 'NULL_ENFORCER' ||
          e.absorbedType === 'MASTER_FLUX_ENFORCER' ||
          e.absorbedType === 'MASTER_NULL_ENFORCER';
        if (!metaSniperDisabled) {
          if ((e.metamorphLockTelegraph || 0) > 0) {
            e.metamorphLockTelegraph -= dt;
            e.metamorphLockX = p.x;
            e.metamorphLockY = p.y;
            if (e.metamorphLockTelegraph <= 0) {
              e.metamorphLockTelegraph = 0;
              const ang = Math.atan2(p.y - (e.y + 14), p.x - e.x);
              game.enemyBullets.push({
                x: e.x,
                y: e.y + 14,
                vx: Math.cos(ang) * METAMORPH_BULLET_SPEED,
                vy: Math.sin(ang) * METAMORPH_BULLET_SPEED,
                color: e.absorbedColor || COLORS.metamorphGold,
                metamorphLock: true,
                sourceEnemyId: e.id,
                hitAllyIds: new Set(),
                hitShieldIds: new Set(),
                hitWingIds: new Set(),
                hitThreadIds: new Set(),
                speed: METAMORPH_BULLET_SPEED,
                homingTimer: METAMORPH_SNIPER_HOMING_DUR,
                turnRate: METAMORPH_SNIPER_TURN_RATE,
                life: 2.2,
                trail: []
              });
              if (game.synth && game.synth.playMetamorphShot) game.synth.playMetamorphShot();
              const nextInterval = METAMORPH_FIRE_MIN_INTERVAL +
                Math.random() * (METAMORPH_FIRE_MAX_INTERVAL - METAMORPH_FIRE_MIN_INTERVAL);
              e.metamorphShotTimer = Math.max(0.05, nextInterval - METAMORPH_SNIPER_TELEGRAPH);
            }
          } else {
            if (e.metamorphShotTimer === undefined) {
              const initInterval = METAMORPH_FIRE_MIN_INTERVAL +
                Math.random() * (METAMORPH_FIRE_MAX_INTERVAL - METAMORPH_FIRE_MIN_INTERVAL);
              e.metamorphShotTimer = Math.max(0.05, initInterval - METAMORPH_SNIPER_TELEGRAPH);
            }
            e.metamorphShotTimer -= dt;
            if (e.metamorphShotTimer <= 0) {
              e.metamorphLockTelegraph = METAMORPH_SNIPER_TELEGRAPH;
              e.metamorphLockMax = METAMORPH_SNIPER_TELEGRAPH;
              e.metamorphLockX = p.x;
              e.metamorphLockY = p.y;
            }
          }
        } else {
          e.metamorphLockTelegraph = 0;
        }
        // Downloaded Elite/Master Enforcer wings launch through the shared elitesInForm scheduler (no duplicate spam timer!)
      } else {
        e.metamorphLockTelegraph = 0;
      }
    }

    if (e.state === 'ENTERING' || e.state === 'CHALLENGE') {
      e.pathT += (dt * spdMult) / e.pathDur;
      const u = clamp(e.pathT, 0, 1);
      if (e.type === 'BIT_BUG' && e.bitBugMaterializing) {
        // Hold directly on live swaying formation slot & materialize from thin air on flight timing!
        const tgt = getFormationTarget(game, e);
        e.x = tgt.x;
        e.y = tgt.y;
        e.angle = 0;
        if (u < BIT_BUG_MAT_START_U) {
          e.bitBugMatProg = 0;
          e.bitBugHidden = true;
        } else {
          e.bitBugMatProg = clamp((u - BIT_BUG_MAT_START_U) / Math.max(0.05, 1 - BIT_BUG_MAT_START_U), 0, 1);
          e.bitBugHidden = true;
          if (!e.bitBugMatSoundPlayed) {
            e.bitBugMatSoundPlayed = true;
            if (game.synth && game.synth.playBitBugMaterialize) game.synth.playBitBugMaterialize();
          }
        }
      } else if (e.entryPoints && e.entryPoints.length >= 2) {
        const sample = sampleEntryPath(e.entryPoints, u);
        e.x = sample.x;
        e.y = sample.y;
        if (e.type === 'POLYMORPH' || e.type === 'METAMORPH' || e.type === 'GHOST_PROCESS' || e.type === 'BIT_BUG') {
          e.angle = 0;
        } else {
          // Smoothly rotate upright (angle -> 0) during final 14% docking glide
          let ang = sample.angle;
          if (u > 0.86) {
            const k = (u - 0.86) / 0.14;
            const diff = Math.atan2(Math.sin(-ang), Math.cos(-ang));
            ang += diff * k;
          }
          e.angle = ang;
        }
      } else if (e.path) {
        const pos = evalCubic(e.path, u);
        e.x = pos.x;
        e.y = pos.y;
      }
      // Spoof 25% early entry break-off: peels right off its entry curve and dives immediately!
      if (
        e.state === 'ENTERING' &&
        e.type === 'SPOOF' &&
        e.spoofEarlyBreak &&
        !e.spoofBrokeEarly &&
        !game.sandboxIdle &&
        p.alive &&
        !p.capturedById &&
        u >= (e.spoofBreakT || 0.44) &&
        u < 0.88 &&
        e.x > 34 && e.x < LOGICAL_W - 34 &&
        e.y > 42 && e.y < LOGICAL_H * 0.54
      ) {
        e.spoofBrokeEarly = true;
        e.entryPoints = null;
        e.spoofGlitchFlash = 0.34;
        game.spawnDeleteBurst(e.x, e.y, COLORS.spoofHolo, 7, 115);
        assignDivePattern(game, e, null, 0);
        continue;
      }
      // Challenge Botnets take staggered 1-3s turns via updateMiraiSystem rather than blitzing all at once!
      if (e.pathT >= 1) {
        if (e.state === 'CHALLENGE') {
          removeEnemyRef(e);
          continue;
        }
        e.angle = 0;
        e.entryPoints = null;
        e.state = 'FORMATION';
        e.diveReadyTimer = getInitialDiveHold(e.type);
        // Solo Polymorph strictly waits 2.0s AFTER flying into formation before magnetizing & infecting 5 entities!
        if (e.type === 'POLYMORPH' && !e.miraiLegionId) {
          e.infectDelayTimer = POLYMORPH_FORMATION_INFECT_DELAY;
        }
        if (e.type === 'BOTNET' && !e.miraiLegionId && !e.selfOwnerId) {
          e.blitzCooldown = BOTNET_POST_ENTRY_MIN_DELAY +
            Math.random() * (BOTNET_POST_ENTRY_MAX_DELAY - BOTNET_POST_ENTRY_MIN_DELAY);
        }
        if (e.type === 'BIT_BUG') {
          if (e.bitBugMaterializing) {
            e.bitBugMaterializing = false;
            e.bitBugMatProg = 1;
            e.bitBugHidden = false;
            e.hitFlash = 0.08;
            game.spawnDeleteBurst(e.x, e.y, COLORS.cipherBrightRed, 6, 68);
            game.spawnDeleteBurst(e.x, e.y, COLORS.cipherDarkPurple, 4, 52);
          }
          e.state = 'BIT_BUG_CRAWL';
          e.bitBugBudT = 1;
          if (!e.isBitBugClone) {
            e.bitBugSplitTimer = rollBitBugFirstSplitDelay();
          }
        }
        if (e.type === 'GHOST_PROCESS') {
          e.state = 'GHOST_ROAM';
        }
        if (e.type === 'SENTRY') {
          e.sentrySwayClock = game.formationClock;
          if ((e.shieldHp || 0) > 0) {
            e.shieldState = 'MATERIALIZING';
            e.shieldProg = 0;
            if (game.synth && game.synth.playForcefieldMat) game.synth.playForcefieldMat();
          } else {
            e.shieldState = 'BROKEN';
            e.shieldProg = 0;
          }
        }
      }
    } else if (e.state === 'METAMORPH_CENTOID' && e.absorbedState) {
      // Metamorph with downloaded Super Centoid or Centophage powers (90° corridors; Centophage hunts non-Centoid mobs, NEVER the player!)
      if (!game.sandboxIdle && !game.sandboxPauseAnim) {
        const st = e.absorbedState;
        const infSlow = infected ? 0.5 : 1.0;
        const step = (st.speed || 158) * spdMult * infSlow * dt;
        let hx = e.x;
        let hy = e.y;
        let chasingPrey = null;

        const isCentoidFamily = (o) => !!(
          o.isCentoid || o.type === 'CENTOID' || o.type === 'ALPHA_CENTOID' || o.type === 'CENTOPHAGE'
        );
        const isEligiblePrey = (o) => {
          if (!o || o === e || o.ghostOffscreen || o.bitBugHidden || isCentoidFamily(o)) return false;
          if (o.type === 'POLYMORPH' && o.miraiLegionId) return false;
          if (o.type === 'METAMORPH' || o.type === 'GHOST_PROCESS') return false;
          return o.y >= 16 && o.y <= LOGICAL_H - 36;
        };

        if (st.isCentophageCopy && !infected) {
          if (st.chaseTargetId !== null && st.chaseTargetId !== undefined) {
            chasingPrey = game.enemies.find(o => o.id === st.chaseTargetId && isEligiblePrey(o)) || null;
            if (!chasingPrey) {
              st.chaseTargetId = null;
              st.chaseTimer = CENTOPHAGE_CHECK_INTERVAL;
            }
          }
          if (!chasingPrey) {
            st.chaseTimer = (st.chaseTimer !== undefined ? st.chaseTimer : CENTOPHAGE_CHECK_INTERVAL) - dt;
            if (st.chaseTimer <= 0) {
              const candidates = game.enemies.filter(isEligiblePrey);
              if (candidates.length > 0) {
                if (Math.random() < CENTOPHAGE_CHASE_CHANCE) {
                  chasingPrey = candidates[Math.floor(Math.random() * candidates.length)];
                  st.chaseTargetId = chasingPrey.id;
                  game.spawnPopup(hx, Math.max(44, hy - 22), 'LOCK ON!', COLORS.centophageAcid, 0.85);
                } else {
                  st.chaseTimer = CENTOPHAGE_FAIL_COOLDOWN;
                }
              } else {
                st.chaseTimer = CENTOPHAGE_CHECK_INTERVAL;
              }
            }
          }
        } else {
          st.chaseTargetId = null;
        }

        if (st.isCentophageCopy && chasingPrey) {
          const dx = chasingPrey.x - hx;
          const dy = chasingPrey.y - hy;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.1) {
            const move = Math.min(step, dist);
            hx = clamp(hx + (dx / dist) * move, 24, LOGICAL_W - 24);
            hy = clamp(hy + (dy / dist) * move, 48, PLAYER_MAX_Y - 12);
          }
          if (Math.hypot(chasingPrey.x - hx, chasingPrey.y - hy) <= e.hitRadius + (chasingPrey.hitRadius || 16) + 4) {
            const preyIdx = game.enemies.indexOf(chasingPrey);
            if (preyIdx >= 0) {
              // Queue Mirai Legion replacement slot if a Legion Botnet was consumed
              if (chasingPrey.type === 'BOTNET' && chasingPrey.miraiLegionId && chasingPrey.miraiSlot && game.miraiLegions) {
                const leg = game.miraiLegions.get(chasingPrey.miraiLegionId);
                if (leg && (leg.replacementsUsed || 0) < MIRAI_LEGION_MAX_REPLACEMENTS) {
                  if (!leg.deadSlots) leg.deadSlots = [];
                  if (!leg.deadSlots.some(ds => ds.slotIdx === chasingPrey.miraiSlotIdx)) {
                    leg.deadSlots.push({
                      slotIdx: chasingPrey.miraiSlotIdx,
                      slot: chasingPrey.miraiSlot,
                      readyTimer: MIRAI_LEGION_REPLACE_DELAY
                    });
                  }
                }
              }
              if (chasingPrey.type === 'POLYMORPH' && !chasingPrey.miraiLegionId) {
                releaseSoloPolymorphBotnets(game, chasingPrey, true);
              }
              if (game.activeBeamBoss && game.activeBeamBoss.id === chasingPrey.id) {
                game.activeBeamBoss = null;
                game.synth.stopTractorBeam();
              }
              if (chasingPrey.hasCapturedShip || (game.capturedFighter && game.capturedFighter.ownerId === chasingPrey.id)) {
                handleEnforcerDestroyed(game, chasingPrey, false);
              }
              const meta = UNIT_META[chasingPrey.type] || { tier: 1 };
              const healAmt = meta.tier >= 4 ? 4 : (meta.tier === 3 ? 3 : (meta.tier === 2 ? 2 : 1));
              const beforeHp = e.hp;
              e.hp = Math.min(e.maxHp, e.hp + healAmt);
              const gained = Math.round(e.hp - beforeHp);
              game.enemies.splice(preyIdx, 1);
              game.spawnDeleteBurst(chasingPrey.x, chasingPrey.y, COLORS.centophageAcid, 16, 165);
              game.spawnDeleteBurst(chasingPrey.x, chasingPrey.y, COLORS.centophageViolet, 8, 120);
              game.synth.playCentoidSplit();
              game.spawnPopup(
                chasingPrey.x,
                Math.max(46, chasingPrey.y - 22),
                gained > 0 ? `CONSUMED! +${gained} HP` : 'CONSUMED!',
                COLORS.centophageAcid,
                1.2
              );
            }
            st.chaseTargetId = null;
            st.chaseTimer = CENTOPHAGE_CHECK_INTERVAL;
            st.dirX = hx < LOGICAL_W * 0.5 ? 1 : -1;
            st.dirY = hy > LOGICAL_H * 0.55 ? -1 : 1;
            st.corridorDistLeft = 80 + Math.random() * 90;
          }
        } else {
          if (st.axis === 'H') {
            hx += st.dirX * step;
            st.corridorDistLeft -= step;
            const hitEdge = (st.dirX > 0 && hx >= LOGICAL_W - 34) || (st.dirX < 0 && hx <= 34);
            if (hitEdge) {
              hx = clamp(hx, 34, LOGICAL_W - 34);
              st.dirX = -st.dirX;
            }
            if (hitEdge || st.corridorDistLeft <= 0) {
              st.axis = 'V';
              if (hy >= PLAYER_MAX_Y - 22) st.dirY = -1;
              else if (hy <= 92) st.dirY = 1;
              else if (Math.random() < 0.30) st.dirY = -st.dirY;
              st.corridorDistLeft = 64 + Math.random() * 82;
            }
          } else {
            hy += st.dirY * step;
            st.corridorDistLeft -= step;
            const hitEdge = (st.dirY > 0 && hy >= PLAYER_MAX_Y - 12) || (st.dirY < 0 && hy <= 76);
            if (hitEdge) {
              hy = clamp(hy, 76, PLAYER_MAX_Y - 12);
              st.dirY = -st.dirY;
            }
            if (hitEdge || st.corridorDistLeft <= 0) {
              st.axis = 'H';
              if (hx >= LOGICAL_W - 72) st.dirX = -1;
              else if (hx <= 72) st.dirX = 1;
              else st.dirX = Math.random() < 0.5 ? 1 : -1;
              st.corridorDistLeft = 105 + Math.random() * 145;
            }
          }
        }
        e.x = hx;
        e.y = hy;
        e.homeX = hx;
        e.homeY = hy;
        e.angle = 0;
      }
    } else if (e.state === 'METAMORPH_LEGION' && e.absorbedState) {
      // Metamorph mimicking Mirai Legion autonomous upper-arena sway while launching orbiting Botnets!
      if (!game.sandboxPauseAnim) {
        const st = e.absorbedState;
        st.swayClock = (st.swayClock || 0) + dt;
        e.x = clamp(st.baseX + Math.sin(st.swayClock * 0.92 * st.swayDir) * 92, 74, LOGICAL_W - 74);
        e.y = clamp(st.baseY + Math.sin(st.swayClock * 1.35) * 16, 86, 240);
        e.homeX = e.x;
        e.homeY = e.y;
        e.angle = 0;
      }
    } else if (e.type === 'GHOST_PROCESS' && (e.state === 'GHOST_ROAM' || e.state === 'FORMATION')) {
      updateGhostProcess(game, e, dt, spdMult, infected);
    } else if (
      e.type === 'WRAITH' &&
      (e.state === 'FORMATION' || e.state === 'WRAITH_DART' || e.state === 'WRAITH_RANGED' || e.state === 'WRAITH_MELEE')
    ) {
      const lockToHomeW = !!(
        game.sandboxMode &&
        game.sandbox &&
        game.sandbox.deployMode !== 'OFF' &&
        (game.sandbox.designerActive ||
          game.sandboxPauseAnim ||
          (game.sandbox.snapStep || 0) > 0 ||
          game.sandbox.mirrorX)
      );
      if (lockToHomeW) {
        e.x = e.homeX;
        e.y = e.homeY;
        e.angle = 0;
        e.wraithSpinning = false;
      } else if (!(game.sandboxMode && game.sandboxPauseAnim)) {
        const target = getFormationTarget(game, e);
        updateWraith(game, e, dt, spdMult, infected, target, {
          spawnBurst: (g, x, y, col, n, spd) => g.spawnDeleteBurst(x, y, col, n, spd)
        });
      }
    } else if (e.state === 'LANCER_MARCH') {
      // Stepped stop-and-surge downward lane advance with side-to-side sway and dual straight-down shots
      if (!game.sandboxPauseAnim) {
        const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;
        e.lancerClock = (e.lancerClock || 0) + dt * spdMult;
        e.x = clamp((e.lancerLaneX ?? e.homeX) + Math.sin(e.lancerClock * 2.2) * LANCER_LANE_SWAY_AMP, 38, LOGICAL_W - 38);
        const stepSpeed = Math.sin(e.lancerClock * 2.4) > -0.25 ? LANCER_MARCH_FAST_SPEED : LANCER_MARCH_BRACE_SPEED;
        e.y += stepSpeed * spdMult * dt;
        e.angle = 0;
        e.shotCooldown -= dt;
        if (
          e.shotCooldown <= 0 &&
          !infected &&
          !game.sandboxIdle &&
          !(e.fireDisabledTimer > 0) &&
          e.y > 36 &&
          e.y < LOGICAL_H - 140 &&
          p.alive
        ) {
          const spd = Math.min(430, 265 + effSec * 11) * 0.95;
          fireDirectedBullet(game, e.x - 10, e.y + 14, Math.PI * 0.5, spd, COLORS.lancerEmber);
          fireDirectedBullet(game, e.x + 10, e.y + 14, Math.PI * 0.5, spd, COLORS.lancerEmber);
          e.shotCooldown = Math.max(1.90, LANCER_DIVE_FIRE_INTERVAL - effSec * 0.05);
        }
        if (e.y > LOGICAL_H + 56) {
          e.y = -32;
          e.angle = 0;
          e.state = 'RETURNING';
        }
      }
    } else if (e.type === 'BIT_BUG' && (e.state === 'BIT_BUG_SPLITTING' || e.state === 'BIT_BUG_CRAWL')) {
      updateBitBug(game, e, dt, spdMult, infected);
      if (game.enemies.indexOf(e) < 0) continue; // Divided into 4 daughter cells!
    } else if (e.state === 'FORMATION') {
      if (!game.sandboxIdle && e.diveReadyTimer > 0) {
        e.diveReadyTimer = Math.max(0, e.diveReadyTimer - dt);
      }
      const lockToHome = !!(
        game.sandboxMode &&
        game.sandbox &&
        game.sandbox.deployMode !== 'OFF' &&
        (game.sandbox.designerActive ||
          game.sandboxPauseAnim ||
          (game.sandbox.snapStep || 0) > 0 ||
          game.sandbox.mirrorX)
      );
      if (lockToHome) {
        // Keep placed/dragged enemies pixel-locked onto their exact homeX/homeY snap dot & Mirror X axis
        // (bypasses frozen non-zero formationClock swayX, breath, and asymmetric e.homeX * 0.02 Y-bobbing!)
        e.x = e.homeX;
        e.y = e.homeY;
        if (e.type === 'SENTRY') e.sentrySwayClock = 0;
      } else if (game.sandboxMode && game.sandboxPauseAnim) {
        // Animation paused outside active editing: preserve exact frozen coordinates without pulling into sway!
      } else if (e.type === 'SENTRY') {
        // Shielded Sentries move 2x slower (0.5x sway speed); unshielded/broken Sentries move at 1.0x speed!
        e.sentrySwayClock = (e.sentrySwayClock !== undefined ? e.sentrySwayClock : game.formationClock) +
          dt * (isSentryByteShieldActive(e) ? 0.5 : 1.0);
        const target = getFormationTarget(game, e, e.sentrySwayClock);
        e.x += (target.x - e.x) * Math.min(1, dt * 10);
        e.y += (target.y - e.y) * Math.min(1, dt * 10);
      } else {
        const target = getFormationTarget(game, e);
        e.x = target.x;
        e.y = target.y;
      }
      e.angle = 0;
      if (e.type === 'BIT_BUG') {
        updateBitBug(game, e, dt, spdMult, infected);
        if (game.enemies.indexOf(e) < 0) continue;
      }
    } else if (e.state === 'DIVING') {
      const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;
      const prevX = e.x;
      const prevY = e.y;
      e.diveT += (dt * spdMult) / e.diveDur;
      const t = clamp(e.diveT, 0, 1);

      // Spoof fake-outs:
      //  1) 'SNAP'  — existing mid-dive holographic flicker snap straight back toward formation
      //  2) 'SCOOP' — classic Galaga Zako low-altitude bottom U-turn sweeping sideways and climbing back up the flank
      if (e.type === 'SPOOF' && e.spoofFakeout && !e.spoofFakeoutDone) {
        if (e.spoofFakeoutKind === 'SCOOP') {
          const scoopY = clamp(
            p.alive ? Math.min(LOGICAL_H - 94, Math.max(LOGICAL_H - 165, p.y - 44)) : (LOGICAL_H - 132),
            455,
            LOGICAL_H - 92
          );
          if (e.y >= scoopY && t < 0.96) {
            const sx = clamp(e.x, 36, LOGICAL_W - 36);
            const sy = e.y;
            let dir;
            if (sx < 145) dir = 1;
            else if (sx > LOGICAL_W - 145) dir = -1;
            else if (p.alive && Math.abs(p.x - sx) > 18) dir = p.x > sx ? 1 : -1;
            else dir = sx < LOGICAL_W * 0.5 ? 1 : -1;
            const maxHalf = (dir > 0 ? (LOGICAL_W - 34 - sx) : (sx - 34)) * 0.5;
            const rx = clamp(maxHalf, 38, 78);
            const ry = clamp(LOGICAL_H - 28 - sy, 42, 68);
            const acx = sx + dir * rx;
            const acy = sy;
            const raw = [];
            const a0 = dir > 0 ? Math.PI : 0;
            const a1 = dir > 0 ? 0 : Math.PI;
            const arcSteps = 20;
            for (let k = 0; k <= arcSteps; k++) {
              const ang = lerp(a0, a1, k / arcSteps);
              raw.push({ x: acx + Math.cos(ang) * rx, y: acy + Math.sin(ang) * ry });
            }
            const ux = acx + Math.cos(a1) * rx;
            const uy = acy;
            const climbCubic = [
              { x: ux, y: uy },
              { x: ux, y: Math.max(48, e.homeY + 46) },
              { x: lerp(ux, e.homeX, 0.55), y: Math.max(32, e.homeY - 34) },
              { x: e.homeX, y: e.homeY }
            ];
            const climbSteps = 26;
            for (let k = 1; k <= climbSteps; k++) {
              raw.push(evalCubic(climbCubic, k / climbSteps));
            }
            let totalLen = 0;
            for (let k = 1; k < raw.length; k++) {
              totalLen += Math.hypot(raw[k].x - raw[k - 1].x, raw[k].y - raw[k - 1].y);
            }
            e.spoofFakeoutDone = true;
            e.spoofGlitchFlash = 0.24;
            e.spoofScoopPts = resampleEntryUniform(raw, 64);
            e.spoofScoopT = 0;
            e.spoofScoopDur = Math.max(0.85, totalLen / (265 * SPOOF_DIVE_SPEED_MULT));
            game.spawnDeleteBurst(sx, sy, COLORS.spoofHolo, 5, 95);
            if (game.synth && game.synth.playSpoofFakeout) game.synth.playSpoofFakeout();
            e.state = 'SPOOF_SCOOP';
            continue;
          }
        } else if (t >= (e.spoofFakeoutT || 0.40) && e.y > 72 && e.y < LOGICAL_H - 110) {
          e.spoofFakeoutDone = true;
          e.spoofGlitchFlash = 0.44;
          game.spawnDeleteBurst(e.x, e.y, COLORS.spoofSky, 7, 115);
          game.spawnDeleteBurst(e.x, e.y, COLORS.spoofHolo, 6, 130);
          if (game.synth && game.synth.playSpoofFakeout) game.synth.playSpoofFakeout();
          e.state = 'RETURNING';
          continue;
        }
      }

      // Seamless C1-continuous FEINT juke (builds a new curve from exact current pos — zero teleporting!)
      if (e.divePattern === 'FEINT' && !e.feintSnapped && t >= 0.44 && p.alive) {
        e.feintSnapped = true;
        e.feintSnapT = t;
        const pCur = evalCubic(e.divePath, t);
        const pAhead = evalCubic(e.divePath, Math.min(1, t + 0.02));
        const tanX = (pAhead.x - pCur.x) / 0.02;
        const tanY = (pAhead.y - pCur.y) / 0.02;
        const snapX = clamp(p.x + (Math.random() - 0.5) * 44, 34, LOGICAL_W - 34);
        const exitX = clamp(snapX + (snapX < LOGICAL_W * 0.5 ? 85 : -85), 24, LOGICAL_W - 24);
        e.feintSubCurve = [
          { x: pCur.x, y: pCur.y },
          { x: clamp(pCur.x + tanX * 0.16, 28, LOGICAL_W - 28), y: pCur.y + Math.max(24, tanY * 0.16) },
          { x: snapX, y: LOGICAL_H - 96 },
          { x: exitX, y: LOGICAL_H + 58 }
        ];
      }

      if (e.feintSubCurve) {
        const subT = clamp((t - e.feintSnapT) / Math.max(0.01, 1 - e.feintSnapT), 0, 1);
        const pos = evalCubic(e.feintSubCurve, subT);
        e.x = pos.x;
        e.y = pos.y;
      } else if (e.divePattern === 'LOOP' && t > 0.28 && t < 0.68) {
        const lt = (t - 0.28) / 0.40; // 0..1 full 360-degree loop
        const basePos = evalCubic(e.divePath, t);
        const loopAng = lt * Math.PI * 2 * e.loopDir;
        const env = Math.sin(lt * Math.PI);
        e.x = clamp(basePos.x + Math.sin(loopAng) * e.loopR * env, 24, LOGICAL_W - 24);
        e.y = basePos.y - (1 - Math.cos(loopAng)) * e.loopR * 0.72 * env;
      } else {
        const pos = evalCubic(e.divePath, t);
        if (e.divePattern === 'WEAVE') {
          const weave = Math.sin(t * Math.PI * e.weaveFreq) * e.weaveAmp * Math.sin(t * Math.PI);
          e.x = clamp(pos.x + weave, 24, LOGICAL_W - 24);
          e.y = pos.y;
        } else {
          e.x = pos.x;
          e.y = pos.y;
        }
      }

      const vx = e.x - prevX;
      const vy = e.y - prevY;
      if (e.type === 'POLYMORPH' || e.type === 'METAMORPH') {
        e.angle = 0;
      } else if (Math.hypot(vx, vy) > 0.25 && !e.isEnforcer && e.type !== 'PULSAR') {
        e.angle = Math.atan2(vy, vx) - Math.PI * 0.5;
      }

      const isEliteEnforcerDive = e.type === 'FLUX_ENFORCER' || e.type === 'NULL_ENFORCER';
      const metaIsEliteEnforcerDive = e.type === 'METAMORPH' && (e.absorbedType === 'FLUX_ENFORCER' || e.absorbedType === 'NULL_ENFORCER');
      const metaIsPulsarDive = e.type === 'METAMORPH' && e.absorbedType === 'PULSAR';
      const metaIsMiraiDive = e.type === 'METAMORPH' && (e.absorbedType === 'POLYMORPH' || e.absorbedType === 'MIRAI_LEGION');
      if (
        !isEliteEnforcerDive &&
        !metaIsEliteEnforcerDive &&
        e.type !== 'PULSAR' &&
        !metaIsPulsarDive &&
        !metaIsMiraiDive &&
        e.type !== 'BOTNET' &&
        e.type !== 'POLYMORPH' &&
        e.type !== 'SPOOF' &&
        !e.diveNoShoot &&
        !(e.type === 'V1_ENFORCER' && e.v1DiveShotFired) &&
        !infected &&
        !game.sandboxIdle &&
        !(e.fireDisabledTimer > 0)
      ) {
        e.shotCooldown -= dt;
        if (e.shotCooldown <= 0 && e.y < LOGICAL_H - 145 && p.alive) {
          const effType = (e.type === 'METAMORPH' && e.absorbedType) ? e.absorbedType : e.type;
          const spd = Math.min(460, 275 + effSec * 12);
          const col = (effType === 'NULL_ENFORCER' || effType === 'MASTER_NULL_ENFORCER')
            ? COLORS.nullRed
            : ((effType === 'FLUX_ENFORCER' || effType === 'MASTER_FLUX_ENFORCER') ? COLORS.cyan : COLORS.amber);

          const isMasterVolley = isMasterEnforcerDiver(e);
          if (isMasterVolley) {
            // Shared 3-volley cap across all concurrently diving Master Enforcers (& Master-Enforcer Metamorphs):
            // 1 diving -> up to 3 volleys; 2 diving -> 2 + 1; 3 diving -> 1 each.
            // Each Master keeps its own independent consecutive shotCooldown.
            const budget = typeof game.masterDiveVolleyBudget === 'number'
              ? game.masterDiveVolleyBudget
              : MASTER_DIVE_VOLLEY_CAP;
            const shotsTaken = e.masterDiveShotsFired || 0;
            const unfiredOtherMasters = game.enemies.reduce((cnt, o) => (
              o !== e &&
              isMasterEnforcerDiver(o) &&
              o.state === 'DIVING' &&
              o.y < LOGICAL_H - 145 &&
              !(o.fireDisabledTimer > 0) &&
              (o.masterDiveShotsFired || 0) === 0
                ? cnt + 1
                : cnt
            ), 0);

            if (budget <= 0 || shotsTaken >= MASTER_DIVE_VOLLEY_CAP) {
              // Shared volley budget (or per-dive 3-volley cap) spent for this diving wave
              e.shotCooldown = 0.25;
            } else if (shotsTaken >= 1 && budget <= unfiredOtherMasters) {
              // Reserve 1 volley for each other diving Master that hasn't fired yet
              e.shotCooldown = 0.08;
            } else {
              fireAimedBullet(game, e.x, e.y + 14, spd, col, -0.24, 0.25);
              fireAimedBullet(game, e.x, e.y + 14, spd, col, 0, 0.25);
              fireAimedBullet(game, e.x, e.y + 14, spd, col, 0.24, 0.25);
              game.masterDiveVolleyBudget = Math.max(0, budget - 1);
              e.masterDiveShotsFired = shotsTaken + 1;
              e.shotCooldown = Math.max(0.52, 0.92 - effSec * 0.035);
            }
          } else {
            const isLightShip = e.type === 'DRONE' || e.type === 'INTERCEPTOR';
            const isReenteredLightShip = isLightShip && (e.attackCycles || 0) >= 1;
            if (
              ((e.type === 'INTERCEPTOR' && !isReenteredLightShip) || e.isEnforcer) &&
              (effSec >= 2 || e.divePattern === 'LOOP')
            ) {
              // Twin aimed spread volley for higher unpredictability
              const spread = e.isEnforcer ? 0.20 : 0.15;
              fireAimedBullet(game, e.x, e.y + 12, spd, col, -spread, 0.25);
              fireAimedBullet(game, e.x, e.y + 12, spd, col, spread, 0.25);
            } else {
              fireAimedBullet(game, e.x, e.y + 12, spd, col, 0, e.divePattern === 'FEINT' ? 0.55 : 0.35);
            }
            if (e.type === 'V1_ENFORCER') {
              // V1 Enforcers never attack twice in a row during a single dive
              e.v1DiveShotFired = true;
              e.shotCooldown = 99;
            } else if (isReenteredLightShip) {
              // Re-entered Drones & Interceptors fire at most 1 unpredictable shot per dive!
              e.shotCooldown = 99;
            } else if (isLightShip) {
              // Fresh Drones & Interceptors space shots cleanly (~1-2 shots max per dive)
              e.shotCooldown = Math.max(0.88, 1.28 - effSec * 0.03) * (0.9 + Math.random() * 0.35);
            } else {
              e.shotCooldown = Math.max(0.52, 0.92 - effSec * 0.035);
            }
          }
        }
      }

      if (e.diveT >= 1) {
        e.y = -32;
        e.angle = 0;
        e.state = 'RETURNING';
        if (e.hasCapturedShip && Array.isArray(game.capturedFighters)) {
          const cf = game.capturedFighters.find(c => c.ownerId === e.id);
          if (cf) {
            cf.x = e.x;
            cf.y = e.y - 30;
          }
        }

        // Hard Mode CRT Field Debuff: a Flux (cyan) / Null (red) Enforcer (or Metamorph mimicking one!) survived its dive and re-enters
        const effType = (e.type === 'METAMORPH' && e.absorbedType) ? e.absorbedType : e.type;
        const isFluxKind = effType === 'MASTER_FLUX_ENFORCER' || effType === 'FLUX_ENFORCER';
        const isNullKind = effType === 'MASTER_NULL_ENFORCER' || effType === 'NULL_ENFORCER';
        const canTriggerField = (isFluxKind || isNullKind) && (e.isMaster || HARD_FIELD_ELITES_TRIGGER);
        if (
          canTriggerField &&
          game.hardMode &&
          !game.fieldDebuff &&
          getActivePowerups(game).length >= HARD_FIELD_MIN_POWERUPS &&
          Math.random() < HARD_FIELD_DEBUFF_CHANCE
        ) {
          const isFluxMaster = isFluxKind;
          game.fieldDebuff = {
            type: isFluxMaster ? 'CYAN' : 'RED',
            timer: HARD_FIELD_DEBUFF_DUR,
            maxTimer: HARD_FIELD_DEBUFF_DUR
          };
          game.synth.playDebuff(!isFluxMaster);
          game.shake = 0.22;
          game.spawnPopup(
            LOGICAL_W * 0.5,
            135,
            isFluxMaster ? 'FLUX FIELD // 1.5x SLOW!' : 'NULL FIELD // 0.33x DMG!',
            isFluxMaster ? COLORS.cyan : COLORS.nullRed,
            1.7
          );
        }
      }
    } else if (e.state === 'SPOOF_SCOOP') {
      // Sweeping low-altitude bottom U-turn + flank climb smoothly back up to formation slot
      if (!e.spoofScoopPts || e.spoofScoopPts.length < 2) {
        e.state = 'RETURNING';
        continue;
      }
      if (!game.sandboxPauseAnim) {
        e.spoofScoopT = (e.spoofScoopT || 0) + (dt * spdMult) / Math.max(0.4, e.spoofScoopDur || 1.3);
        const u = clamp(e.spoofScoopT, 0, 1);
        const sample = sampleEntryPath(e.spoofScoopPts, u);
        e.x = sample.x;
        e.y = sample.y;
        let ang = sample.angle;
        if (u > 0.86) {
          const k = (u - 0.86) / 0.14;
          const diff = Math.atan2(Math.sin(-ang), Math.cos(-ang));
          ang += diff * k;
        }
        e.angle = ang;
        if (u >= 1) {
          e.spoofScoopPts = null;
          e.angle = 0;
          e.state = 'RETURNING';
        }
      }
    } else if (e.state === 'BOUNCING') {
      // Smooth ~3-plane knockback arc after colliding with a Chain-Lightning-shooting player!
      e.bounceT = (e.bounceT || 0) + dt / Math.max(0.05, e.bounceDur || 0.28);
      const u = clamp(e.bounceT, 0, 1);
      const ease = 1 - Math.pow(1 - u, 3);
      e.x = lerp(e.bounceStartX, e.bounceEndX, ease);
      e.y = lerp(e.bounceStartY, e.bounceEndY, ease);
      e.angle = (e.type === 'POLYMORPH' || e.type === 'METAMORPH')
        ? 0
        : (1 - u) * 0.45 * (e.bounceEndX >= e.bounceStartX ? 1 : -1);
      if (u >= 1) {
        e.angle = 0;
        if (e.bounceToFormation) {
          // Released Polymorph unit: stay displaced right where the orbit push landed (seamless sway anchor, zero pop!)
          // and only fly back to e.origHomeX / e.origHomeY upon re-entering from a later attack!
          e.bounceToFormation = false;
          const swayClk = e.type === 'SENTRY' ? (e.sentrySwayClock = game.formationClock) : null;
          const probe = getFormationTarget(game, { homeX: e.x, homeY: e.y, rowIdx: e.rowIdx || 0 }, swayClk);
          e.homeX = clamp(e.x - (probe.x - e.x), 36, LOGICAL_W - 36);
          e.homeY = clamp(e.y - (probe.y - e.y), 56, Math.round(LOGICAL_H * 0.60) - 28);
          e.state = e.type === 'BIT_BUG' ? 'BIT_BUG_CRAWL' : 'FORMATION';
          if (e.type === 'BIT_BUG') e.bitBugBudT = 1;
          const keepShield = !!e.bouncePreserveShield;
          e.bouncePreserveShield = false;
          if (e.type === 'SENTRY' && !keepShield) {
            if ((e.shieldHp || 0) > 0) {
              e.shieldState = 'MATERIALIZING';
              e.shieldProg = 0;
              if (game.synth && game.synth.playForcefieldMat) game.synth.playForcefieldMat();
            } else {
              e.shieldState = 'BROKEN';
              e.shieldProg = 0;
            }
          }
        } else if (e.type === 'GHOST_PROCESS') {
          e.state = 'GHOST_ROAM';
        } else if (e.type === 'BIT_BUG') {
          e.state = 'BIT_BUG_CRAWL';
          e.bitBugBudT = 1;
        } else if (e.type === 'METAMORPH' && (e.absorbedType === 'ALPHA_CENTOID' || e.absorbedType === 'CENTOPHAGE')) {
          e.state = 'METAMORPH_CENTOID';
        } else if (e.type === 'METAMORPH' && e.miraiLegionId && game.miraiLegions && game.miraiLegions.has(e.miraiLegionId)) {
          e.state = 'RETURNING';
        } else if (e.type === 'METAMORPH' && e.absorbedType === 'MIRAI_LEGION') {
          e.state = 'METAMORPH_LEGION';
        } else {
          e.state = e.type === 'BOTNET' ? 'BOTNET_RETURN' : 'RETURNING';
        }
      }
    } else if (e.state === 'BEAM_APPROACH') {
      updateEnforcerBeamApproach(game, e, dt);
    } else if (e.state === 'BEAMING') {
      beamActive = true;
      updateEnforcerBeaming(game, e, dt);
    } else if (e.state === 'RETURNING') {
      // Restore original formation position once a displaced Polymorph-released unit re-enters from an attack!
      if (!e.miraiLegionId && Number.isFinite(e.origHomeX) && Number.isFinite(e.origHomeY)) {
        e.homeX = e.origHomeX;
        e.homeY = e.origHomeY;
        e.origHomeX = null;
        e.origHomeY = null;
      }
      const legion = e.miraiLegionId && game.miraiLegions ? game.miraiLegions.get(e.miraiLegionId) : null;
      const target = legion ? { x: legion.x, y: legion.y } : getFormationTarget(game, e);
      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const dist = Math.hypot(dx, dy);
      const effRetType = (e.type === 'METAMORPH' && e.absorbedType) ? e.absorbedType : e.type;
      const isRetMaster = effRetType === 'MASTER_FLUX_ENFORCER' || effRetType === 'MASTER_NULL_ENFORCER' || (e.type !== 'METAMORPH' && e.isMaster);
      const isRetElite = isRetMaster || effRetType === 'FLUX_ENFORCER' || effRetType === 'NULL_ENFORCER' || (e.type !== 'METAMORPH' && e.isElite);
      const baseReturnSpd = e.type === 'WRAITH'
        ? getWraithMoveSpeed(e)
        : (isRetMaster
          ? 135
          : (effRetType === 'PULSAR'
            ? 160
            : (isRetElite ? 185 : ((effRetType === 'V1_ENFORCER' || effRetType === 'LANCER') ? Math.floor(255 * 0.8) : 255))));
      const step = baseReturnSpd * spdMult * dt;
      if (dist <= step) {
        e.x = target.x;
        e.y = target.y;
        e.angle = 0;
        e.state = legion ? 'MIRAI_CORE' : 'FORMATION';
        e.diveNoShoot = false;
        if (e.type === 'WRAITH' && e.wraithPostMeleeCdPending) {
          e.wraithPostMeleeCdPending = false;
          e.wraithCooldown = WRAITH_MELEE_COOLDOWN;
        }
        if (e.type === 'SPOOF') {
          e.attackCycles = (e.attackCycles || 0) + 1;
          // 1.5x higher dive cadence than Drones/Interceptors (snappier turnaround after fake-out!)
          e.diveReadyTimer = e.spoofFakeoutDone
            ? (1.7 + Math.random() * 2.8)
            : ((3.2 + Math.random() * 7.2) / SPOOF_DIVE_RATE_MULT);
          e.spoofFakeoutDone = false;
        } else if (e.type === 'DRONE' || e.type === 'INTERCEPTOR') {
          e.attackCycles = (e.attackCycles || 0) + 1;
          // Wide unpredictable post-re-entry hold (3.2s-10.4s) so Drones & Interceptors never swarm nonstop!
          e.diveReadyTimer = 3.2 + Math.random() * 7.2;
        } else {
          e.diveReadyTimer = getRediveHold(effRetType);
        }
        if (e.type === 'POLYMORPH') {
          e.noGrabTimer = 0;
        }
        if (e.type === 'BOTNET' && !e.miraiLegionId && !e.selfOwnerId) {
          e.blitzCooldown = BOTNET_POST_ENTRY_MIN_DELAY +
            Math.random() * (BOTNET_POST_ENTRY_MAX_DELAY - BOTNET_POST_ENTRY_MIN_DELAY);
        }
        if (e.type === 'BIT_BUG') {
          e.state = 'BIT_BUG_CRAWL';
          e.bitBugBudT = 1;
        }
        if (e.type === 'GHOST_PROCESS') {
          e.state = 'GHOST_ROAM';
        }
        if (e.type === 'SENTRY') {
          e.sentrySwayClock = game.formationClock;
          if ((e.shieldHp || 0) > 0) {
            e.shieldState = 'MATERIALIZING';
            e.shieldProg = 0;
            if (game.synth && game.synth.playForcefieldMat) game.synth.playForcefieldMat();
          } else {
            e.shieldState = 'BROKEN';
            e.shieldProg = 0;
          }
        }
      } else {
        e.x += (dx / dist) * step;
        e.y += (dy / dist) * step;
      }
    } else if (e.state === 'CHALLENGE_ELITE') {
      e.raidClock += dt;
      e.x += e.raidDir * e.raidSpeed * dt;
      e.y = e.raidLaneY + Math.sin(e.raidClock * 2.5) * 22;

      if (e.isEnforcer && !infected && !(e.fireDisabledTimer > 0) && !e.challengeTwinFired && e.x > 64 && e.x < LOGICAL_W - 64) {
        e.challengeTwinFired = true;
        const isNullKind = e.type === 'NULL_ENFORCER' || e.type === 'MASTER_NULL_ENFORCER';
        spawnEnforcerWing(game, e, e.isMaster, 0, -1, -18);
        spawnEnforcerWing(game, e, false, 0, 1, 18);
        game.spawnPopup(
          e.x,
          e.y - 34,
          e.isMaster ? 'MASTER LAUNCH x2' : 'TWIN LAUNCH x2',
          isNullKind ? COLORS.nullRed : COLORS.cyan,
          1.25
        );
      }

      if ((e.raidDir > 0 && e.x > LOGICAL_W + 70) || (e.raidDir < 0 && e.x < -70)) {
        removeEnemyRef(e);
        continue;
      }
    } else if (e.state === 'CHALLENGE_GUARD') {
      e.guardClock += dt;
      const boss = e.guardBroken
        ? null
        : game.enemies.find(b => b.guardGroup === e.guardTargetGroup && b.state === 'CHALLENGE_ELITE');

      if (boss) {
        // Shielding formation orbits & holds tightly around its Master Enforcer
        const swayX = Math.sin(e.guardClock * 3.4 + e.guardIdx * 1.1) * 8;
        const swayY = Math.cos(e.guardClock * 3.0 + e.guardIdx * 0.9) * 6;
        const tx = boss.x + e.guardOx + swayX;
        const ty = boss.y + e.guardOy + swayY;
        e.x += (tx - e.x) * Math.min(1, dt * 8.5);
        e.y += (ty - e.y) * Math.min(1, dt * 8.5);

        e.shotCooldown -= dt;
        if (e.shotCooldown <= 0 && !infected && !(e.fireDisabledTimer > 0) && e.x > 24 && e.x < LOGICAL_W - 24 && p.alive) {
          const spd = Math.min(430, 275 + game.sector * 6);
          const col = boss.type === 'MASTER_NULL_ENFORCER' ? COLORS.nullRed : COLORS.cyan;
          fireAimedBullet(game, e.x, e.y + 10, spd, col, 0, 0.2);
          e.shotCooldown = 1.45 + Math.random() * 0.55;
        }
      } else {
        // Master Enforcer destroyed or exited — guards break off cleanly down-screen
        e.guardBroken = true;
        e.x += e.raidDir * 85 * dt;
        e.y += 235 * dt;
        if (e.y > LOGICAL_H + 54 || e.x < -64 || e.x > LOGICAL_W + 64) {
          removeEnemyRef(e);
          continue;
        }
      }
    } else if (e.state === 'CHALLENGE_EXTRA') {
      const exited = updateChallengeExtraEnemy(game, e, dt);
      if (exited) {
        removeEnemyRef(e);
        continue;
      }
    }

    updateCapturedFighterTether(game, e, dt);

    // Direct collision with detached Fighter Clones (3 HP each, respects i-frames; infected/offscreen/hidden/i-frame enemies don't harm clones!)
    if (!infected && !e.ghostOffscreen && !e.bitBugHidden && !(e.bitBugSpawnGrace > 0) && e.state !== 'BOTNET_RICOCHET' && game.fighterClones && game.fighterClones.length > 0) {
      for (let ci = game.fighterClones.length - 1; ci >= 0; ci--) {
        const cl = game.fighterClones[ci];
        if (cl.detached && cl.invulnTimer <= 0 && Math.hypot(e.x - cl.x, e.y - cl.y) < e.hitRadius + 10) {
          damageFighterClone(game, ci);
        }
      }
    }

    // Direct collision with player ship (infected/offscreen/hidden/i-frame enemies stop attacking the player;
    // Fatal.ERR 2nd form wipes ALL shields at once including Prism, or takes 2 lives if unshielded!)
    if (
      !infected &&
      !e.ghostOffscreen &&
      !e.bitBugHidden &&
      !(e.bitBugSpawnGrace > 0) &&
      e.state !== 'BOTNET_RICOCHET' &&
      p.alive &&
      !p.capturedById &&
      !(e.repelGrace > 0) &&
      Math.hypot(e.x - p.x, e.y - p.y) < e.hitRadius + (p.dual ? 14 : 8)
    ) {
      if (e.type === 'GHOST_PROCESS' && e.ghostPhase === 2) {
        handleFatalErrPlayerContact(game, e);
      } else if (isWraithSpinningMelee(e)) {
        handleWraithMeleeSpinContact(game, e);
      } else if (isLightningShieldActive(game)) {
        repelEnemyWithLightning(game, e);
      } else if (p.invulnTimer <= 0 && !isPlasmaShieldActive(game)) {
        game.damagePlayer(e.x, e.y);
      }
    }
  }

  // Defensive orphan cleanup if any captor enemy is no longer active
  if (Array.isArray(game.capturedFighters) && game.capturedFighters.length > 0) {
    game.capturedFighters = game.capturedFighters.filter(cf =>
      game.enemies.some(e => e.id === cf.ownerId && e.hasCapturedShip) ||
      game.player.capturedById === cf.ownerId
    );
    game.capturedFighter = game.capturedFighters[0] || null;
  } else if (game.capturedFighter) {
    game.capturedFighter = null;
  }

  if (beamActive) game.synth.startTractorBeam();
  else game.synth.stopTractorBeam();
}
