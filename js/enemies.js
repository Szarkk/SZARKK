/* =========================================================================
   ENEMY SPAWNING, SECTORS, CHALLENGE STAGES & UNPREDICTABLE FORMATION / DIVE AI
   ========================================================================= */

import {
  ALPHA_CENTOID_START_SECTOR,
  BOTNET_HP,
  BOTNET_POST_ENTRY_MAX_DELAY,
  BOTNET_POST_ENTRY_MIN_DELAY,
  BOTNET_START_SECTOR,
  CAPSULE_BOUNDS,
  CENTOID_START_SECTOR,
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
  HARD_FIELD_DEBUFF_CHANCE,
  HARD_FIELD_DEBUFF_DUR,
  HARD_FIELD_ELITES_TRIGGER,
  HARD_FIELD_MIN_POWERUPS,
  HARD_MODE_MAX_UNLOCK_SECTOR,
  LOGICAL_H,
  LOGICAL_W,
  MASTER_DIVE_VOLLEY_CAP,
  MASTER_ENFORCER_HP,
  MASTER_START_SECTOR,
  MIRAI_LEGION_START_SECTOR,
  MIRAI_PALETTES,
  POLYMORPH_HP,
  POLYMORPH_SPAWN_INFECT_MAX_DELAY,
  POLYMORPH_SPAWN_INFECT_MIN_DELAY,
  POLYMORPH_START_SECTOR,
  PULSAR_FIRE_INTERVAL,
  PULSAR_HP,
  PULSAR_START_SECTOR,
  STANDARD_WAVES_PER_SECTOR,
  TRACTOR_INITIAL_DELAY,
  TRACTOR_INTERVAL,
  TRACTOR_MAX_PER_SECTOR,
  TRACTOR_POST_CHALLENGE_CHANCE,
  V1_BUFF_AOE_RADIUS,
  V1_ENFORCER_HP,
  V1_SYNERGY_RADIUS,
  ZERO_DAY_BONUS_DMG_MULT
} from './config.js';
import { clamp, evalCubic, lerp } from './utils.js';
import {
  getActivePowerups,
  getUnlockedCapsuleTypes,
  pickRandomCapsuleType,
  rollEnemyCapsuleDrop,
  spawnCapsule
} from './powerups.js';
import { isLightningShieldActive, isPlasmaShieldActive } from './player.js';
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
  handleMiraiEnemyDestroyed,
  isEnemyInfected,
  releaseSoloPolymorphBotnets,
  spawnMiraiLegion,
  startBotnetBlitz,
  updateMiraiSystem
} from './mirai.js';

export const BASE_FORMATION_STYLES = ['PHALANX', 'CHEVRON', 'TWIN_FLANKS', 'DIAMOND', 'ARCH'];
export const CENTOID_FORMATIONS = [
  'CENTOID_SERPENT_NEST',
  'CENTOID_COIL_WALL',
  'CENTOID_GAUNTLET',
  'CENTOID_SWARM_NEXUS'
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
  'CENTOPHAGE_PARASITE_NEXUS'
];
export const FORMATION_STYLES = [
  ...BASE_FORMATION_STYLES,
  ...CENTOID_FORMATIONS,
  ...PULSAR_FORMATIONS,
  ...CENTOPHAGE_FORMATIONS
];
export const ENTRY_PATTERNS = ['CROSS', 'SPIRAL', 'TOP_DROP', 'PINCER'];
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
  const isCentoidForm = CENTOID_FORMATIONS.includes(style);
  const isPulsarForm = PULSAR_FORMATIONS.includes(style);

  // Master-Tier Mirai Legion (Sec 05+ / Hard Mode H01+): spawns as its own mini-formation entity!
  // (Solo Botnets & Solo Polymorphs now appear organically in normal waves & full formations as regular swap-ins!)
  if (secForUnlocks >= MIRAI_LEGION_START_SECTOR && Math.random() < (fullFormation ? 0.24 : 0.16)) {
    game.midWaveSpawns.push({
      timer: 3.4 + Math.random() * 1.8,
      type: Math.random() < 0.5 ? 'MIRAI_LEGION_OFFENSE' : 'MIRAI_LEGION_DEFENSE'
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
  const isCentophageForm = CENTOPHAGE_FORMATIONS.includes(style);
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

  game.midWaveSpawns.sort((a, b) => a.timer - b.timer);
}

export function prepareStandardWave(game, waveNum) {
  const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;
  const secForUnlocks = game.hardMode ? Math.max(effSec, HARD_MODE_MAX_UNLOCK_SECTOR) : effSec;
  game.sectorWave = waveNum;
  game.waveQueue = [];
  game.waveSpawnTimer = 0;
  game.formationClock = 0;

  // Build eligible formation pool by sector unlocks (Hard Mode unlocks all up to HARD_MODE_MAX_UNLOCK_SECTOR!)
  const pool = [...BASE_FORMATION_STYLES];
  if (secForUnlocks >= CENTOID_START_SECTOR) pool.push(...CENTOID_FORMATIONS);
  if (secForUnlocks >= PULSAR_START_SECTOR) pool.push(...PULSAR_FORMATIONS);
  if (secForUnlocks >= CENTOPHAGE_START_SECTOR) pool.push(...CENTOPHAGE_FORMATIONS);

  // Fresh formation geometry and sway mode every wave!
  game.formationStyle = pickDifferent(pool, game.lastFormationStyle);
  game.lastFormationStyle = game.formationStyle;
  game.swayMode = pickDifferent(SWAY_MODES, game.swayMode);

  // 20% floating capsule roll every standard wave once unlocked
  rollFloatingCapsuleForWave(game, effSec, waveNum);

  // Elite Enforcers (non-Masters) have a 10% chance per wave to abduct (max 1 per wave)
  game.waveEliteAbductionQueued = Math.random() < ELITE_ABDUCTION_CHANCE;
  game.waveEliteAbductionUsed = false;

  // Schedule mid-wave Centoid / Alpha Centoid / Pulsar / Botnet / Polymorph / Mirai Legion spawns
  const fullFormation = !!game.hardMode || waveNum >= STANDARD_WAVES_PER_SECTOR;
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
              ? 'WARNING: MASTER ENFORCERS ONLINE'
              : (effSec === PULSAR_START_SECTOR
                ? 'PULSARS, SUPER CENTOIDS & NEW CAPSULES ONLINE'
                : (effSec === CENTOPHAGE_START_SECTOR
                  ? 'WARNING: CENTOPHAGES & PLASMA RINGS ONLINE'
                  : (effSec > MASTER_START_SECTOR
                    ? `MASTER FLEET // ${fmtLabel}`
                    : `FLEET FORMATION: ${fmtLabel}`))))))));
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

export function buildStandardWaveQueue(game, sec, waveNum = 4, opts = {}) {
  let slots = [];
  const centoidSpawns = [];
  const style = opts.forcedStyle || game.formationStyle || 'PHALANX';
  const entryPattern = opts.forcedEntry || pickDifferent(ENTRY_PATTERNS, game.lastEntryPattern);
  game.lastEntryPattern = entryPattern;
  const fullFormation = !!game.hardMode || waveNum >= STANDARD_WAVES_PER_SECTOR || !!opts.fullFormation;
  const top = buildTopRowConfig(sec, waveNum, !!game.hardMode);
  const secForUnlocks = game.hardMode ? Math.max(sec, HARD_MODE_MAX_UNLOCK_SECTOR) : sec;
  const canAlpha = secForUnlocks >= ALPHA_CENTOID_START_SECTOR;

  if (CENTOID_FORMATIONS.includes(style)) {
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
  } else {
    // 5 Base Formations: PHALANX, CHEVRON, TWIN_FLANKS, DIAMOND, ARCH
    top.types.forEach((type, idx) => {
      const pos = shapeSlotPosition(style, top.xs[idx], 92, 0, idx, top.types.length);
      slots.push({ type, homeX: pos.x, homeY: pos.y, rowIdx: 0, squad: idx % 2 });
    });

    // Interceptors: Wave 1 = 1 row (6); Waves 2-4 & Hard Mode = 2 full rows (12)
    const interceptorRows = (fullFormation || waveNum >= 2) ? 2 : 1;
    for (let r = 0; r < interceptorRows; r++) {
      for (let c = 0; c < 6; c++) {
        const pos = shapeSlotPosition(style, 80 + c * 64, 152 + r * 42, 1 + r, c, 6);
        slots.push({
          type: 'INTERCEPTOR',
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
        slots.push({
          type: 'DRONE',
          homeX: pos.x,
          homeY: pos.y,
          rowIdx: 3 + r,
          squad: 4 + (c % 2)
        });
      }
    }
  }

  // Cost-Based Enemy Swap System (5% per mob per wave, strictly +-1 tier!)
  if (!opts.skipSwaps) {
    slots = applyCostBasedSwaps(slots, sec, !!game.hardMode);
  }

  // Extract any Centoid / Super Centoid / Centophage created by cost swaps into centoidSpawns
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
    } else {
      regularSlots.push(s);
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
    game.waveQueue = [];
    game.waveSpawnTimer = 0;
    return;
  }

  regularSlots.forEach((s, i) => {
    const path = buildEntryPath(entryPattern, s.squad, s.homeX, s.homeY);
    game.waveQueue.push({
      delay: 0.20 + i * 0.09,
      type: s.type,
      homeX: s.homeX,
      homeY: s.homeY,
      rowIdx: s.rowIdx,
      path,
      pathDur: entryDur,
      challenge: false,
      challengeElite: false
    });
  });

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
      { instant: !!item.instant, challenge: !!item.challenge }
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
  const isPulsar = item.type === 'PULSAR';
  const isBotnet = item.type === 'BOTNET';
  const isPolymorph = item.type === 'POLYMORPH';
  const isMaster = item.type === 'MASTER_FLUX_ENFORCER' || item.type === 'MASTER_NULL_ENFORCER';
  const isElite = isMaster || item.type === 'FLUX_ENFORCER' || item.type === 'NULL_ENFORCER' || isPulsar || isPolymorph;
  const isChallengeElite = !!item.challengeElite;
  const isChallengeExtra = !!item.challengeExtra;
  const isChallengeGuard = !!item.challengeGuard;

  // Master = 18 HP; Elite / Pulsar / Solo Polymorph = 6 HP; Botnet = 3 HP; V1 = 3 HP
  const maxHp = isMaster
    ? MASTER_ENFORCER_HP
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
                  : (isElite ? ELITE_ENFORCER_HP : (item.type === 'V1_ENFORCER' ? V1_ENFORCER_HP : 1)))))))));

  const ptsForm = isMaster
    ? (isChallengeElite ? 2500 : (item.type === 'MASTER_NULL_ENFORCER' ? 850 : 750))
    : (isPolymorph
      ? 420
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
            ))))))));
  const ptsDive = isMaster
    ? (isChallengeElite ? 2500 : (item.type === 'MASTER_NULL_ENFORCER' ? 2000 : 1800))
    : (isPolymorph
      ? 900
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
            ))))))));

  const startX = item.instant
    ? item.homeX
    : ((isChallengeElite || isChallengeExtra || isChallengeGuard) ? item.startX : item.path[0].x);
  const startY = item.instant
    ? item.homeY
    : (isChallengeElite
      ? item.raidLaneY
      : ((isChallengeExtra || isChallengeGuard) ? item.startY : item.path[0].y));

  const initState = item.instant
    ? 'FORMATION'
    : (isChallengeElite
      ? 'CHALLENGE_ELITE'
      : (isChallengeGuard
        ? 'CHALLENGE_GUARD'
        : (isChallengeExtra ? 'CHALLENGE_EXTRA' : (item.challenge ? 'CHALLENGE' : 'ENTERING'))));

  game.enemies.push({
    id: game.enemyIdSeq++,
    type: item.type,
    isEnforcer,
    isElite,
    isMaster,
    isCentoid: false,
    isChallengeElite,
    isChallengeExtra,
    isChallengeGuard,
    hitRadius: isMaster ? 30 : (isPulsar ? 25 : (isElite ? 26 : (isEnforcer ? 20 : 16))),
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
      ? (POLYMORPH_SPAWN_INFECT_MIN_DELAY + Math.random() * (POLYMORPH_SPAWN_INFECT_MAX_DELAY - POLYMORPH_SPAWN_INFECT_MIN_DELAY))
      : 0,
    infectedTimer: 0,
    infectedFireCooldown: 0,
    extraPattern: item.extraPattern || null,
    extraData: item.extraData ? { ...item.extraData } : null
  });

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
  const col = type === 'POLYMORPH'
    ? MIRAI_PALETTES.SOLO.hexPoly
    : (type === 'BOTNET' ? MIRAI_PALETTES.SOLO.hexBot : COLORS.cyan);
  game.spawnDeleteBurst(cx, cy, col, 10, 95);
}

function isMasterEnemyType(type) {
  return (
    type === 'MASTER_FLUX_ENFORCER' ||
    type === 'MASTER_NULL_ENFORCER' ||
    type === 'CENTOPHAGE' ||
    type === 'MIRAI_LEGION_OFFENSE' ||
    type === 'MIRAI_LEGION_DEFENSE'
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
  const allPerfect = hits >= total;
  const bonus = allPerfect ? 10000 : hits * 100;
  if (bonus > 0) game.addScore(bonus);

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
  game.phaseTimer = 2.4;
}

function assignDivePattern(game, diver, forcedPattern = null, flankOffset = 0) {
  const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;
  if (diver.isMaster) {
    const anyOtherActiveDivingMaster = game.enemies.some(
      o => o !== diver && o.isMaster && o.state === 'DIVING' && o.y < LOGICAL_H - 145
    );
    if (!anyOtherActiveDivingMaster) {
      game.masterDiveVolleyBudget = MASTER_DIVE_VOLLEY_CAP;
    }
    diver.masterDiveShotsFired = 0;
  }
  diver.state = 'DIVING';
  diver.diveT = 0;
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
  const tierDiveMult = diver.isMaster
    ? 2.10
    : (diver.type === 'PULSAR'
      ? 1.75
      : (diver.isElite ? 1.45 : (diver.type === 'V1_ENFORCER' ? 1.25 : 1.0)));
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

export function launchFormationDiver(game) {
  const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;
  const ready = game.enemies.filter(
    e => e.state === 'FORMATION' &&
      (e.diveReadyTimer || 0) <= 0 &&
      e.type !== 'BOTNET' &&
      e.type !== 'POLYMORPH' &&
      !isEnemyInfected(game, e)
  );
  if (ready.length === 0) return;

  const activeDivers = game.enemies.filter(e => e.state === 'DIVING').length;
  const maxDivers = Math.min(7, 2 + Math.floor((effSec + 1) / 2));
  if (activeDivers >= maxDivers) return;

  // Slightly higher occasional abduction chance when a V1 Enforcer is ready in formation
  if (
    !game.player.dual &&
    !game.capturedFighter &&
    !game.activeBeamBoss &&
    game.player.alive &&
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
      return;
    }
  }

  // Coordinated multi-fighter squadron / pincer dives grow more frequent as sectors advance
  const squadChance = clamp(0.32 + effSec * 0.06, 0.35, 0.78);
  const desiredCount = (Math.random() < squadChance && ready.length >= 2)
    ? (effSec >= 3 && Math.random() < 0.38 && ready.length >= 3 ? 3 : 2)
    : 1;
  const launchCount = Math.min(desiredCount, maxDivers - activeDivers, ready.length);

  const chosen = [];
  const pool = [...ready];
  for (let k = 0; k < launchCount; k++) {
    const idx = Math.floor(Math.random() * pool.length);
    chosen.push(pool.splice(idx, 1)[0]);
  }

  // Either synchronized pincer pair or mixed unpredictable patterns
  const syncPincer = chosen.length >= 2 && Math.random() < 0.55;
  chosen.forEach((diver, idx) => {
    const flankOffset = syncPincer ? (idx === 0 ? -56 : (idx === 1 ? 56 : 0)) : 0;
    const forced = syncPincer && idx > 0 ? chosen[0].divePattern : null;
    assignDivePattern(game, diver, forced, flankOffset);
  });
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
        const stillEntering = game.enemies.some(e => e.state === 'ENTERING');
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

    // Aggressive, variable diving scheduler
    game.diveTimer -= dt;
    if (game.diveTimer <= 0) {
      launchFormationDiver(game);
      const baseGap = Math.max(0.52, 1.48 - effSec * 0.08);
      game.diveTimer = baseGap * (0.78 + Math.random() * 0.44);
    }

    // Formation skirmish fire so stationary players stay under pressure
    game.formationShotTimer -= dt;
    if (game.formationShotTimer <= 0 && game.player.alive) {
      const shooters = game.enemies.filter(
        e => e.state === 'FORMATION' &&
          !(e.fireDisabledTimer > 0) &&
          !isEnemyInfected(game, e) &&
          (e.type === 'INTERCEPTOR' || e.isEnforcer)
      );
      if (shooters.length > 0) {
        let s = shooters[Math.floor(Math.random() * shooters.length)];
        // Advanced V1 Enforcers fire bullets less often than normal tiers
        if (s.type === 'V1_ENFORCER' && Math.random() < 0.55) {
          const nonV1 = shooters.filter(cand => cand.type !== 'V1_ENFORCER');
          s = nonV1.length > 0 ? nonV1[Math.floor(Math.random() * nonV1.length)] : null;
        }
        if (s) {
          const spd = Math.min(430, 265 + effSec * 11);
          const col = (s.type === 'NULL_ENFORCER' || s.type === 'MASTER_NULL_ENFORCER')
            ? COLORS.nullRed
            : ((s.type === 'FLUX_ENFORCER' || s.type === 'MASTER_FLUX_ENFORCER') ? COLORS.cyan : COLORS.amber);
          fireAimedBullet(game, s.x, s.y + 12, spd, col, (Math.random() - 0.5) * 0.14, 0.35);
          if (s.isElite) {
            s.shotCooldown = Math.max(0.95, 1.55 - effSec * 0.045);
          }
        }
      }
      game.formationShotTimer = Math.max(0.85, 2.2 - effSec * 0.1) * (0.75 + Math.random() * 0.5);
    }

    // Tractor Beam scheduler: V1 Enforcers + 10%/wave Elite Enforcer (non-Master, max 1/wave) abduction!
    if (
      !game.player.dual &&
      !game.capturedFighter &&
      !game.activeBeamBoss &&
      game.player.alive
    ) {
      game.tractorTimer -= dt;
      if (game.tractorTimer <= 0) {
        // Check queued 10% per-wave Elite Enforcer abduction first (strictly non-Masters, max 1 per wave)
        const eliteBeamCandidates = (game.waveEliteAbductionQueued && !game.waveEliteAbductionUsed)
          ? game.enemies.filter(
              e => (e.type === 'FLUX_ENFORCER' || e.type === 'NULL_ENFORCER') && e.state === 'FORMATION' && !e.hasCapturedShip && !isEnemyInfected(game, e) && !(e.fireDisabledTimer > 0)
            )
          : [];

        if (eliteBeamCandidates.length > 0) {
          const chosenElite = eliteBeamCandidates[Math.floor(Math.random() * eliteBeamCandidates.length)];
          startEnforcerBeam(game, chosenElite);
          game.waveEliteAbductionUsed = true;
          game.waveEliteAbductionQueued = false;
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

    // Elite & Master Enforcer Wing scheduler (strictly Enforcers — Pulsars never launch Enforcer Wings!)
    const elitesInForm = game.enemies.filter(
      e => e.isElite && e.isEnforcer && e.state === 'FORMATION' && !(e.fireDisabledTimer > 0) && !isEnemyInfected(game, e)
    );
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

export function damageEnemy(game, idx, dmg, hitX, hitY, sparkCol = COLORS.white, quiet = false, opts = null) {
  const e = game.enemies[idx];
  if (!e) return;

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

  // Zero-Day 11.0s Damage Bonus: 1.3x damage to infected enemies across ALL active power-ups & player shots!
  if (
    game.zeroDayState &&
    game.zeroDayState.phase === 'BONUS' &&
    game.zeroDayState.bonusTimer > 0 &&
    isEnemyInfected(game, e) &&
    !(opts && opts.fromVirusBullet)
  ) {
    dmg *= ZERO_DAY_BONUS_DMG_MULT;
  }

  // Botnets being shot out from Offense Mirai Legions can be one-shot by any player attack!
  if (
    e.type === 'BOTNET' &&
    e.miraiLegionId &&
    e.miraiArchetype === 'OFFENSE' &&
    (e.state === 'BOTNET_LOCK' || e.state === 'BOTNET_BLITZ') &&
    !(opts && opts.fromVirusBullet)
  ) {
    dmg = Math.max(dmg, e.hp);
  }

  // Shooting an individual Polymorph that holds corrupted Botnets releases & restores them back to normal!
  if (
    e.type === 'POLYMORPH' &&
    !e.miraiLegionId &&
    !(opts && opts.fromVirusBullet)
  ) {
    releaseSoloPolymorphBotnets(game, e, false);
  }

  e.hp -= dmg;
  e.hitFlash = 0.12;
  if (e.hp <= 0.001) {
    destroyEnemy(game, idx, true);
  } else {
    checkV1SynergyShift(game, e);
    if (!quiet) {
      game.synth.playArmorPing();
      game.spawnDeleteBurst(hitX, hitY, sparkCol, 4, 85);
    }
  }
}

export function destroyEnemy(game, idx, scored = true, opts = null) {
  const e = game.enemies[idx];
  if (!e) return;

  // Centoid / Alpha Centoid segments handle headshot insta-delete & max-2 body splits!
  if (e.isCentoid) {
    handleCentoidSegmentDestroyed(game, e, idx, scored);
    return;
  }

  handleEnforcerDestroyed(game, e);

  // Pulsar explodes on death into 3-4 omnidirectional downward-trailing spark lines!
  if (e.type === 'PULSAR') {
    spawnPulsarDeathSparks(game, e.x, e.y);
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
      : (e.type === 'PULSAR'
        ? COLORS.yellow
        : (e.type === 'POLYMORPH'
          ? miraiPal.hexPoly
          : (e.type === 'BOTNET'
            ? miraiPal.hexBot
            : (e.type === 'V1_ENFORCER'
              ? (e.v1Synergy === 'FLUX' ? COLORS.cyan : (e.v1Synergy === 'NULL' ? COLORS.nullRed : COLORS.v1Orange))
              : (e.type === 'INTERCEPTOR' ? COLORS.gold : COLORS.cyan))))));

  game.spawnDeleteBurst(e.x, e.y, col, e.isMaster ? 38 : (e.isElite ? 28 : 16), e.isMaster ? 250 : (e.isElite ? 220 : 165));
  game.synth.playDeleteBurst(e.isElite || e.isEnforcer);

  if (e.isMaster) {
    game.shake = 0.28;
    game.hitStop = 0.045;
  } else if (e.isElite) {
    game.shake = 0.18;
    game.hitStop = 0.03;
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

  // Remove target BEFORE chain-deleting Mirai Legion Botnets so array indices stay valid!
  const rmIdx = game.enemies.indexOf(e);
  if (rmIdx >= 0) game.enemies.splice(rmIdx, 1);

  handleMiraiEnemyDestroyed(game, e, !(opts && opts.chainKilled), destroyEnemy);
}

function getFormationTarget(game, e) {
  const cx = LOGICAL_W * 0.5;
  const clk = game.formationClock;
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
  game.spawnPopup(e.x, e.y - 24, 'REPELLED! FIRE OFF 4s', COLORS.yellow, 1.15);
}

export function updateEnemies(game, dt) {
  if (!game.sandboxPauseAnim) {
    game.formationClock += dt;
  }
  const p = game.player;
  let beamActive = false;

  // Reset shared Master Enforcer diving triple-bullet budget once no Master is actively diving above firing cutoff
  const hasActiveDivingMaster = game.enemies.some(
    en => en.isMaster && en.state === 'DIVING' && en.y < LOGICAL_H - 145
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
    if (target && target.type === 'POLYMORPH' && !target.miraiLegionId) {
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
    const spdMult = e.speedBuffed ? 1.3 : 1.0;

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
          game.damagePlayer();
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

    // Pulsar 3.0s leaf-falling electro ball attacks
    if (e.type === 'PULSAR') {
      updatePulsarAttacks(game, e, dt);
    }

    if (e.state === 'ENTERING' || e.state === 'CHALLENGE') {
      e.pathT += (dt * spdMult) / e.pathDur;
      const pos = evalCubic(e.path, clamp(e.pathT, 0, 1));
      e.x = pos.x;
      e.y = pos.y;
      // Challenge Botnets take staggered 1-3s turns via updateMiraiSystem rather than blitzing all at once!
      if (e.pathT >= 1) {
        if (e.state === 'CHALLENGE') {
          removeEnemyRef(e);
          continue;
        }
        e.state = 'FORMATION';
        e.diveReadyTimer = getInitialDiveHold(e.type);
        if (e.type === 'BOTNET' && !e.miraiLegionId && !e.selfOwnerId) {
          e.blitzCooldown = BOTNET_POST_ENTRY_MIN_DELAY +
            Math.random() * (BOTNET_POST_ENTRY_MAX_DELAY - BOTNET_POST_ENTRY_MIN_DELAY);
        }
      }
    } else if (e.state === 'FORMATION') {
      if (!game.sandboxIdle && e.diveReadyTimer > 0) {
        e.diveReadyTimer = Math.max(0, e.diveReadyTimer - dt);
      }
      const target = getFormationTarget(game, e);
      e.x = target.x;
      e.y = target.y;
      e.angle = 0;
    } else if (e.state === 'DIVING') {
      const effSec = game.getEffectiveSector ? game.getEffectiveSector() : game.sector;
      const prevX = e.x;
      const prevY = e.y;
      e.diveT += (dt * spdMult) / e.diveDur;
      const t = clamp(e.diveT, 0, 1);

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
      if (e.type === 'POLYMORPH') {
        e.angle = 0;
      } else if (Math.hypot(vx, vy) > 0.25 && !e.isEnforcer && e.type !== 'PULSAR') {
        e.angle = Math.atan2(vy, vx) - Math.PI * 0.5;
      }

      if (e.type !== 'PULSAR' && e.type !== 'BOTNET' && e.type !== 'POLYMORPH' && !infected && !game.sandboxIdle && !(e.fireDisabledTimer > 0)) {
        e.shotCooldown -= dt;
        if (e.shotCooldown <= 0 && e.y < LOGICAL_H - 145 && p.alive) {
          const spd = Math.min(460, 275 + effSec * 12);
          const col = (e.type === 'NULL_ENFORCER' || e.type === 'MASTER_NULL_ENFORCER')
            ? COLORS.nullRed
            : ((e.type === 'FLUX_ENFORCER' || e.type === 'MASTER_FLUX_ENFORCER') ? COLORS.cyan : COLORS.amber);

          if (e.isMaster) {
            // Shared 3-volley cap across all concurrently diving Master Enforcers:
            // 1 diving -> up to 3 volleys; 2 diving -> 2 + 1; 3 diving -> 1 each.
            // Each Master keeps its own independent consecutive shotCooldown.
            const budget = typeof game.masterDiveVolleyBudget === 'number'
              ? game.masterDiveVolleyBudget
              : MASTER_DIVE_VOLLEY_CAP;
            const shotsTaken = e.masterDiveShotsFired || 0;
            const unfiredOtherMasters = game.enemies.reduce((cnt, o) => (
              o !== e &&
              o.isMaster &&
              o.state === 'DIVING' &&
              o.y < LOGICAL_H - 145 &&
              !(o.fireDisabledTimer > 0) &&
              (o.masterDiveShotsFired || 0) === 0
                ? cnt + 1
                : cnt
            ), 0);

            if (budget <= 0) {
              // Shared volley budget spent for this diving wave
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
            if ((e.type === 'INTERCEPTOR' || e.isEnforcer) && (effSec >= 2 || e.divePattern === 'LOOP')) {
              // Twin aimed spread volley for higher unpredictability
              const spread = e.isEnforcer ? 0.20 : 0.15;
              fireAimedBullet(game, e.x, e.y + 12, spd, col, -spread, 0.25);
              fireAimedBullet(game, e.x, e.y + 12, spd, col, spread, 0.25);
            } else {
              fireAimedBullet(game, e.x, e.y + 12, spd, col, 0, e.divePattern === 'FEINT' ? 0.55 : 0.35);
            }
            const baseCd = Math.max(0.52, 0.92 - effSec * 0.035);
            e.shotCooldown = e.type === 'V1_ENFORCER' ? baseCd * 1.55 : baseCd;
          }
        }
      }

      if (e.diveT >= 1) {
        e.y = -32;
        e.angle = 0;
        e.state = 'RETURNING';
        if (e.hasCapturedShip && game.capturedFighter && game.capturedFighter.ownerId === e.id) {
          game.capturedFighter.x = e.x;
          game.capturedFighter.y = e.y - 30;
        }

        // Hard Mode CRT Field Debuff: a Flux (cyan) / Null (red) Enforcer survived its dive and re-enters
        const isFluxKind = e.type === 'MASTER_FLUX_ENFORCER' || e.type === 'FLUX_ENFORCER';
        const isNullKind = e.type === 'MASTER_NULL_ENFORCER' || e.type === 'NULL_ENFORCER';
        const canTriggerField = e.isMaster || (HARD_FIELD_ELITES_TRIGGER && (isFluxKind || isNullKind));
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
    } else if (e.state === 'BOUNCING') {
      // Smooth ~3-plane knockback arc after colliding with a Chain-Lightning-shooting player!
      e.bounceT = (e.bounceT || 0) + dt / Math.max(0.05, e.bounceDur || 0.28);
      const u = clamp(e.bounceT, 0, 1);
      const ease = 1 - Math.pow(1 - u, 3);
      e.x = lerp(e.bounceStartX, e.bounceEndX, ease);
      e.y = lerp(e.bounceStartY, e.bounceEndY, ease);
      e.angle = e.type === 'POLYMORPH'
        ? 0
        : (1 - u) * 0.45 * (e.bounceEndX >= e.bounceStartX ? 1 : -1);
      if (u >= 1) {
        e.angle = 0;
        e.state = e.type === 'BOTNET' ? 'BOTNET_RETURN' : 'RETURNING';
      }
    } else if (e.state === 'BEAM_APPROACH') {
      updateEnforcerBeamApproach(game, e, dt);
    } else if (e.state === 'BEAMING') {
      beamActive = true;
      updateEnforcerBeaming(game, e, dt);
    } else if (e.state === 'RETURNING') {
      const legion = e.miraiLegionId && game.miraiLegions ? game.miraiLegions.get(e.miraiLegionId) : null;
      const target = legion ? { x: legion.x, y: legion.y } : getFormationTarget(game, e);
      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const dist = Math.hypot(dx, dy);
      const baseReturnSpd = e.isMaster
        ? 135
        : (e.type === 'PULSAR'
          ? 160
          : (e.isElite ? 185 : (e.type === 'V1_ENFORCER' ? Math.floor(255 * 0.8) : 255)));
      const step = baseReturnSpd * spdMult * dt;
      if (dist <= step) {
        e.x = target.x;
        e.y = target.y;
        e.angle = 0;
        e.state = legion ? 'MIRAI_CORE' : 'FORMATION';
        e.diveReadyTimer = getRediveHold(e.type);
        if (e.type === 'POLYMORPH') {
          e.noGrabTimer = 0;
        }
        if (e.type === 'BOTNET' && !e.miraiLegionId && !e.selfOwnerId) {
          e.blitzCooldown = BOTNET_POST_ENTRY_MIN_DELAY +
            Math.random() * (BOTNET_POST_ENTRY_MAX_DELAY - BOTNET_POST_ENTRY_MIN_DELAY);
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

    // Direct collision with detached Fighter Clones (3 HP each, respects i-frames; infected enemies don't harm allies/clones!)
    if (!infected && game.fighterClones && game.fighterClones.length > 0) {
      for (let ci = game.fighterClones.length - 1; ci >= 0; ci--) {
        const cl = game.fighterClones[ci];
        if (cl.detached && cl.invulnTimer <= 0 && Math.hypot(e.x - cl.x, e.y - cl.y) < e.hitRadius + 10) {
          damageFighterClone(game, ci);
        }
      }
    }

    // Direct collision with player ship (infected enemies stop attacking the player;
    // 2s Chain Lightning electric shock aura repels enemies with 4s fire-disable!)
    if (
      !infected &&
      p.alive &&
      !p.capturedById &&
      !(e.repelGrace > 0) &&
      Math.hypot(e.x - p.x, e.y - p.y) < e.hitRadius + (p.dual ? 14 : 8)
    ) {
      if (isLightningShieldActive(game)) {
        repelEnemyWithLightning(game, e);
      } else if (p.invulnTimer <= 0 && !isPlasmaShieldActive(game)) {
        game.damagePlayer();
      }
    }
  }

  // Defensive orphan cleanup if captor enemy is no longer active
  if (
    game.capturedFighter &&
    !game.enemies.some(e => e.id === game.capturedFighter.ownerId && e.hasCapturedShip) &&
    game.player.capturedById !== game.capturedFighter.ownerId
  ) {
    game.capturedFighter = null;
  }

  if (beamActive) game.synth.startTractorBeam();
  else game.synth.stopTractorBeam();
}
