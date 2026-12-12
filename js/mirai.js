/* =========================================================================
   MIRAI MALWARE FAMILY & ZERO-DAY VIRUS ENGINE
   - Botnet (Sec 02+ Normal, 3 HP, straight 460 px/s Plasma-Ring blitz, no bullets)
   - Polymorph (Sec 03+ Elite, 6 HP, magnetizes & corrupts ALL Drones when > 3 & 0 Botnets)
   - Mirai Legion (Sec 05+ Master, Offense <=9 Palette C / Defense <=15 Palette B, 8 HP core)
   - Zero-Day Payload Bolt & Virus Infection Spread (4s virus, max 6, <= tier, 11s 1.3x bonus)
   ========================================================================= */

import {
  BOTNET_BLITZ_SPEED,
  BOTNET_CHALLENGE_REJOIN_DUR,
  BOTNET_HP,
  BOTNET_LOCK_DUR,
  BOTNET_POST_ENTRY_MAX_DELAY,
  BOTNET_POST_ENTRY_MIN_DELAY,
  CHALLENGE_BOTNET_BLITZ_MAX,
  CHALLENGE_BOTNET_BLITZ_MIN,
  COLORS,
  LOGICAL_H,
  LOGICAL_W,
  MIRAI_DEFENSE_ATTACK_MAX,
  MIRAI_DEFENSE_ATTACK_MIN,
  MIRAI_DEFENSE_BLITZ_SPEED_MULT,
  MIRAI_DEFENSE_ENTRY_FIRE_DELAY,
  MIRAI_DEFENSE_MAX_BOTNETS,
  MIRAI_LEGION_BLITZ_SPEED_MULT,
  MIRAI_LEGION_DEFENSE_BOTNET_HP,
  MIRAI_LEGION_DEFENSE_POLY_HP,
  MIRAI_LEGION_EMERGENCY_HP_RATIO,
  MIRAI_LEGION_MAX_REPLACEMENTS,
  MIRAI_LEGION_OFFENSE_BOTNET_HP,
  MIRAI_LEGION_POLY_HP,
  MIRAI_LEGION_REPLACE_DELAY,
  MIRAI_LEGION_TRIPLE_VOLLEY_CHANCE,
  MIRAI_OFFENSE_MAX_BOTNETS,
  MIRAI_OFFENSE_SWARM_AFTER_ATTACKS,
  MIRAI_OFFENSE_SWARM_CHANCE,
  MIRAI_OFFENSE_SWARM_INTERVAL,
  MIRAI_OFFENSE_SWARM_LOCK_DUR,
  MIRAI_PALETTES,
  PLAYER_MIN_Y,
  POLYMORPH_BOTNET_FIRE_INTERVAL,
  POLYMORPH_EMPTY_DIVE_DELAY,
  POLYMORPH_FORMATION_INFECT_DELAY,
  POLYMORPH_MAX_BOTNETS,
  POLYMORPH_SPAWN_INFECT_MAX_DELAY,
  POLYMORPH_SPAWN_INFECT_MIN_DELAY,
  POWERUP_MAX_ENERGY,
  UNIT_META,
  ZERO_DAY_AOE_RADIUS,
  ZERO_DAY_BONUS_DMG_MULT,
  ZERO_DAY_BONUS_DUR,
  ZERO_DAY_BULLET_DMG,
  ZERO_DAY_BULLET_INFECT_CHANCE,
  ZERO_DAY_BULLET_SPEED,
  ZERO_DAY_DEATH_AOE_RADIUS,
  ZERO_DAY_MAX_INFECTED,
  ZERO_DAY_SHOT_SPEED,
  ZERO_DAY_VIRUS_DUR
} from './config.js';
import { clamp, lerp } from './utils.js';
import { removePowerupSlot } from './powerups.js';
import { damageSentryByteShield, hitTestSentryByteShield } from './enemies.js';

export function getEnemyRankTier(e) {
  if (!e) return 1;
  if (e.type === 'POLYMORPH' && e.miraiLegionId) return 4;
  if (e.type === 'POLYMORPH') return 3;
  return (UNIT_META[e.type] && UNIT_META[e.type].tier) || 1;
}

export function getCentoidHead(game, e) {
  if (!e || !e.isCentoid) return e;
  if (e.isCentoidHead) return e;
  return game.enemies.find(o => o.isCentoid && o.centoidChainId === e.centoidChainId && o.isCentoidHead) || null;
}

export function isEnemyInfected(game, e) {
  if (!e) return false;
  if ((e.infectedTimer || 0) > 0) return true;
  if (e.isCentoid && !e.isCentoidHead) {
    const head = getCentoidHead(game, e);
    return !!(head && (head.infectedTimer || 0) > 0);
  }
  return false;
}

export function countInfectedEntities(game) {
  let count = 0;
  for (const e of game.enemies) {
    if ((e.infectedTimer || 0) > 0 && (!e.isCentoid || e.isCentoidHead)) {
      count++;
    }
  }
  return count;
}

export function tryInfectEnemy(game, target, attackerTier = 4, fromZeroDayShot = false, opts = null) {
  if (!target || game.enemies.indexOf(target) < 0) return false;
  const subject = target.isCentoid ? (getCentoidHead(game, target) || target) : target;
  if (!subject || game.enemies.indexOf(subject) < 0) return false;

  const allowRefresh = !!(opts && opts.allowRefresh);
  const silent = !!(opts && opts.silent);

  // If already actively infected: allow Zero-Day cannon hits or 5% Zero-Day bullet rolls to restart the 8s timer!
  if ((subject.infectedTimer || 0) > 0) {
    if (allowRefresh || fromZeroDayShot) {
      subject.infectedTimer = ZERO_DAY_VIRUS_DUR;
      subject._drawInfected = true;
      if (!silent) {
        game.spawnDeleteBurst(subject.x, subject.y, COLORS.payloadTeal, 5, 85, 'PLAYER');
        if (!fromZeroDayShot) {
          game.spawnPopup(subject.x, subject.y - 24, 'VIRUS RESET 8s!', COLORS.payloadTeal, 0.95);
        }
      }
      return true;
    }
    return false;
  }

  // No tier restrictions — ANY tier (including Normal -> Master) can infect ANY entity, up to max 10 infected!
  if (countInfectedEntities(game) >= ZERO_DAY_MAX_INFECTED) {
    return false;
  }

  subject.infectedTimer = ZERO_DAY_VIRUS_DUR;
  subject.infectedFireCooldown = 0.22 + Math.random() * 0.22;
  subject._drawInfected = true;

  // Immediately stop attacking the player!
  subject.wingSurgeQueue = 0;
  if (subject.state === 'BOTNET_LOCK' || subject.state === 'BOTNET_BLITZ') {
    subject.blitzTrail = [];
    subject.angle = 0;
    subject.state = subject.miraiLegionId
      ? 'MIRAI_FORMATION'
      : (subject.selfOwnerId ? 'POLY_ORBIT' : (subject.challengeRejoinActive ? 'BOTNET_CHALLENGE_PATROL' : 'FORMATION'));
  }
  if (subject.state === 'BEAM_APPROACH' || subject.state === 'BEAMING') {
    if (game.activeBeamBoss === subject) {
      game.activeBeamBoss = null;
      game.synth.stopTractorBeam();
    }
    subject.state = 'FORMATION';
  }
  if (subject.state === 'MAGNETIZED') {
    if (subject.magnetByLegionId && subject.magnetTargetSlot && game.miraiLegions) {
      const leg = game.miraiLegions.get(subject.magnetByLegionId);
      if (leg) {
        if (!leg.deadSlots) leg.deadSlots = [];
        if (!leg.deadSlots.some(ds => ds.slotIdx === subject.magnetTargetSlotIdx)) {
          leg.deadSlots.push({
            slotIdx: subject.magnetTargetSlotIdx,
            slot: subject.magnetTargetSlot,
            readyTimer: MIRAI_LEGION_REPLACE_DELAY
          });
        }
      }
    }
    const magOwner = game.enemies.find(o => o.id === subject.magnetByPolyId) ||
      (subject.magnetByLegionId && game.miraiLegions ? game.miraiLegions.get(subject.magnetByLegionId) : null);
    restoreCorruptedEntity(game, subject, magOwner ? { x: magOwner.x, y: magOwner.y } : null);
  }

  if (!silent) {
    game.synth.playZeroDayInfect();
  }
  game.spawnDeleteBurst(subject.x, subject.y, COLORS.payloadMagenta, 8, 120, 'PLAYER');
  game.spawnDeleteBurst(subject.x, subject.y, COLORS.payloadTeal, 5, 95, 'PLAYER');
  if (fromZeroDayShot && !silent) {
    game.spawnPopup(subject.x, subject.y - 24, 'ZERO-DAY INFECT!', COLORS.payloadMagenta, 1.15);
  }
  return true;
}

/**
 * Infected entity defeated by the user -> erupts in a fractured Glitch Explosion AoE
 * that spreads 8s Zero-Day infection to nearby enemies (no tier limit, max 10 infected)!
 */
export function triggerInfectedDeathGlitchExplosion(game, x, y, radius = ZERO_DAY_DEATH_AOE_RADIUS) {
  if (game.spawnGlitchBlast) {
    game.spawnGlitchBlast(x, y, radius, 'INFECTED_DEATH');
  }
  game.spawnDeleteBurst(x, y, COLORS.payloadMagenta, 12, 155, 'PLAYER');
  game.spawnDeleteBurst(x, y, COLORS.payloadTeal, 8, 125, 'PLAYER');
  game.synth.playZeroDayInfect();
  game.shake = Math.max(game.shake, 0.14);

  let spreadCount = 0;
  for (const cand of [...game.enemies]) {
    if (game.enemies.indexOf(cand) < 0) continue;
    if (cand.isCentoid && !cand.isCentoidHead) continue;
    const dist = Math.hypot(cand.x - x, cand.y - y);
    if (dist <= radius + (cand.hitRadius || 16)) {
      if (tryInfectEnemy(game, cand, 4, false, { silent: true })) {
        spreadCount++;
      }
    }
  }
  if (spreadCount > 0) {
    game.spawnPopup(x, Math.max(46, y - 24), `GLITCH SPREAD x${spreadCount}!`, COLORS.payloadTeal, 1.1);
  }
}

/* -------------------------------------------------------------------------
   POLYMORPH & MIRAI LEGION TARGET ELIGIBILITY + CORRUPTION SNAPSHOT/RESTORE
   - Solo Polymorph in sector waves: Normal–Elite tiers (tiers 1..3), up to 5 at once!
   - Challenge solo Polymorphs & Mirai Legion replacements: Normal–Advanced (tiers 1..2),
     strictly visible on-screen!
   - Centoids/Super Centoids are eligible only when reduced to a single head segment.
   ------------------------------------------------------------------------- */
function isSingleHeadCentoid(game, e, allowAlpha = false) {
  if (!e || !e.isCentoid || !e.isCentoidHead) return false;
  if (e.type !== 'CENTOID' && !(allowAlpha && e.type === 'ALPHA_CENTOID')) return false;
  let segCount = 0;
  for (const o of game.enemies) {
    if (o.isCentoid && o.centoidChainId === e.centoidChainId) {
      segCount++;
      if (segCount > 1) return false;
    }
  }
  return segCount === 1;
}

function findEligibleMiraiTargets(game, opts = null) {
  const maxTier = (opts && opts.maxTier) || 2;
  const excludeId = (opts && opts.excludeId) || null;
  const allowAlphaSingleHead = maxTier >= 3;
  return game.enemies.filter((o) => {
    if (!o) return false;
    if (excludeId !== null && o.id === excludeId) return false;
    if (o.type === 'POLYMORPH' || o.type === 'METAMORPH' || o.type === 'GHOST_PROCESS') return false;
    if (o.type === 'BIT_BUG' && (!o.isBitBugClone || o.state === 'BIT_BUG_SPLITTING')) return false;
    if (o.isChallengeElite) return false;
    if (o.miraiLegionId || o.selfOwnerId || o.magnetByPolyId || o.magnetByLegionId) return false;
    if (isEnemyInfected(game, o)) return false;
    if (o.state === 'ENTERING' || o.state === 'MAGNETIZED' || o.state === 'BEAMING' || o.state === 'BEAM_APPROACH') return false;
    if (o.hasCapturedShip || (game.activeBeamBoss && game.activeBeamBoss.id === o.id)) return false;
    // Strictly require targets to be visibly inside the playable field (never magnetize off-screen!)
    if (o.x < 16 || o.x > LOGICAL_W - 16 || o.y <= 14 || o.y >= LOGICAL_H - 90) return false;

    const meta = UNIT_META[o.type];
    const effectiveTier = (o.type === 'BIT_BUG' && o.isBitBugClone) ? 1 : (meta && meta.tier);
    if (!meta || effectiveTier < 1 || effectiveTier > maxTier) return false;
    if (o.isCentoid) {
      return isSingleHeadCentoid(game, o, allowAlphaSingleHead);
    }
    return true;
  });
}

function capturePreCorruptionSnapshot(game, e) {
  if (e.corruptedFrom) return;
  let centoidChainSnap = null;
  if (e.isCentoid && game.centoidChains && game.centoidChains.has(e.centoidChainId)) {
    const ch = game.centoidChains.get(e.centoidChainId);
    centoidChainSnap = { ...ch, history: [] };
    game.centoidChains.delete(e.centoidChainId);
  }
  e.corruptedFrom = {
    type: e.type,
    maxHp: e.maxHp,
    hp: e.hp,
    hitRadius: e.hitRadius,
    ptsForm: e.ptsForm,
    ptsDive: e.ptsDive,
    isEnforcer: !!e.isEnforcer,
    isElite: !!e.isElite,
    isMaster: !!e.isMaster,
    isCentoid: !!e.isCentoid,
    isCentoidHead: !!e.isCentoidHead,
    isCentoidTail: !!e.isCentoidTail,
    centoidChainId: e.centoidChainId || null,
    centoidRootId: e.centoidRootId || null,
    centoidOrder: e.centoidOrder || 0,
    centoidChainSnap,
    v1Synergy: e.v1Synergy || null,
    miraiArchetype: e.miraiArchetype || null,
    pulsarTimer: e.pulsarTimer || 0,
    isBitBugClone: !!e.isBitBugClone,
    bitBugRootId: e.bitBugRootId || null,
    bitBugDivCount: e.bitBugDivCount || 0,
    bitBugCanSplit: !!e.bitBugCanSplit,
    bitBugSplitTimer: e.bitBugSplitTimer || 0,
    homeX: Number.isFinite(e.origHomeX) ? e.origHomeX : e.homeX,
    homeY: Number.isFinite(e.origHomeY) ? e.origHomeY : e.homeY,
    rowIdx: e.rowIdx
  };
  e.wingSurgeQueue = 0;
  e.wingSurgeTimer = 0;
  // Temporarily clear isCentoid while magnetized/corrupted so updateCentoids won't fight Mirai movement
  e.isCentoid = false;
  e.isCentoidHead = false;
  e.isCentoidTail = false;
}

export function restoreCorruptedEntity(game, e, pushOrigin = null, fallbackAngle = null) {
  if (!e) return;
  const snap = e.corruptedFrom;
  const prevOrbitAngle = e.orbitBaseAngle;
  e.selfOwnerId = null;
  e.magnetByPolyId = null;
  e.magnetByLegionId = null;
  e.magnetTargetSlot = null;
  e.magnetTargetSlotIdx = null;
  e.blitzTrail = [];
  e.angle = 0;

  // Compute gentle radial push-out vector away from the Polymorph's orbit so freed units scatter smoothly
  // instead of teleporting back into their formation spots on frame 1!
  const calcPushTarget = (baseDist = 54) => {
    const startX = clamp(e.x, 28, LOGICAL_W - 28);
    const startY = clamp(e.y, 48, LOGICAL_H - 96);
    if (!pushOrigin) return null;
    const dx = startX - pushOrigin.x;
    const dy = startY - pushOrigin.y;
    const dist = Math.hypot(dx, dy);
    let ux;
    let uy;
    if (dist > 4) {
      ux = dx / dist;
      uy = dy / dist;
    } else {
      const a = fallbackAngle !== null
        ? fallbackAngle
        : (typeof prevOrbitAngle === 'number' ? prevOrbitAngle : Math.random() * Math.PI * 2);
      ux = Math.cos(a);
      uy = Math.sin(a);
    }
    const pushDist = dist > 130 ? Math.min(32, baseDist) : baseDist;
    const maxSafeY = Math.max(startY, PLAYER_MIN_Y - 26);
    return {
      startX,
      startY,
      endX: clamp(startX + ux * pushDist, 28, LOGICAL_W - 28),
      endY: clamp(startY + uy * pushDist, 52, Math.min(maxSafeY, PLAYER_MIN_Y - 26))
    };
  };

  if (!snap) {
    const push = calcPushTarget(52);
    e.homeX = clamp(push ? push.endX : e.x, 36, LOGICAL_W - 36);
    e.homeY = clamp(push ? push.endY : e.y, 56, PLAYER_MIN_Y - 28);
    if (push) {
      e.bounceStartX = push.startX;
      e.bounceStartY = push.startY;
      e.bounceEndX = push.endX;
      e.bounceEndY = push.endY;
      e.bounceT = 0;
      e.bounceDur = 0.34;
      e.bounceToFormation = true;
      e.state = 'BOUNCING';
    } else {
      e.state = 'FORMATION';
    }
    return;
  }

  e.type = snap.type;
  e.maxHp = snap.maxHp;
  e.hp = Math.max(1, Math.min(snap.hp, snap.maxHp));
  e.hitRadius = snap.hitRadius;
  e.ptsForm = snap.ptsForm;
  e.ptsDive = snap.ptsDive;
  e.isEnforcer = snap.isEnforcer;
  e.isElite = snap.isElite;
  e.isMaster = snap.isMaster;
  e.v1Synergy = snap.v1Synergy;
  e.miraiArchetype = snap.miraiArchetype;
  e.pulsarTimer = snap.pulsarTimer || 0;
  e.isBitBugClone = !!snap.isBitBugClone;
  e.bitBugRootId = snap.bitBugRootId || null;
  e.bitBugDivCount = snap.bitBugDivCount || 0;
  e.bitBugCanSplit = !!snap.bitBugCanSplit;
  e.bitBugSplitTimer = snap.bitBugSplitTimer || 0;
  e.miraiLegionId = null;
  e.corruptedFrom = null;

  if (snap.isCentoid && snap.centoidChainSnap) {
    const push = calcPushTarget(38);
    if (push) {
      e.x = push.endX;
      e.y = push.endY;
    }
    e.isCentoid = true;
    e.isCentoidHead = true;
    e.isCentoidTail = true;
    e.centoidOrder = 0;
    e.centoidChainId = snap.centoidChainId || (game.centoidChainIdSeq = (game.centoidChainIdSeq || 1) + 1);
    e.centoidRootId = snap.centoidRootId || e.centoidChainId;
    e.state = 'CENTOID';
    if (!game.centoidChains) game.centoidChains = new Map();
    game.centoidChains.set(e.centoidChainId, {
      ...snap.centoidChainSnap,
      chainId: e.centoidChainId,
      rootId: e.centoidRootId,
      history: [{ x: e.x, y: e.y, angle: 0 }]
    });
  } else {
    e.isCentoid = false;
    e.isCentoidHead = false;
    e.isCentoidTail = false;
    // Remember original formation slot so the enemy returns there naturally on its next dive/blitz re-entry,
    // while staying displaced at its pushed-out orbit spot for now!
    e.origHomeX = clamp(snap.homeX || e.x, 36, LOGICAL_W - 36);
    e.origHomeY = clamp(snap.homeY || e.y, 56, PLAYER_MIN_Y - 28);
    e.rowIdx = snap.rowIdx ?? 1;
    if (e.type === 'SENTRY') {
      e.shieldProg = 0;
    }
    const push = calcPushTarget(56);
    if (push) {
      e.homeX = clamp(push.endX, 36, LOGICAL_W - 36);
      e.homeY = clamp(push.endY, 56, PLAYER_MIN_Y - 28);
      e.bounceStartX = push.startX;
      e.bounceStartY = push.startY;
      e.bounceEndX = push.endX;
      e.bounceEndY = push.endY;
      e.bounceT = 0;
      e.bounceDur = 0.34;
      e.bounceToFormation = true;
      e.state = 'BOUNCING';
    } else {
      e.homeX = clamp(e.x, 36, LOGICAL_W - 36);
      e.homeY = clamp(e.y, 56, PLAYER_MIN_Y - 28);
      e.state = 'FORMATION';
      if (e.type === 'SENTRY') {
        e.shieldState = (e.shieldHp || 0) > 0 ? 'MATERIALIZING' : 'BROKEN';
      }
    }
    if (e.type === 'BOTNET') {
      e.blitzCooldown = BOTNET_POST_ENTRY_MIN_DELAY +
        Math.random() * (BOTNET_POST_ENTRY_MAX_DELAY - BOTNET_POST_ENTRY_MIN_DELAY);
    }
  }
}

export function releaseSoloPolymorphBotnets(game, poly, silent = false) {
  if (!poly) return 0;
  const isSoloPoly = poly.type === 'POLYMORPH' && !poly.miraiLegionId;
  const isMetamorphOwner = poly.type === 'METAMORPH';
  if (!isSoloPoly && !isMetamorphOwner) return 0;
  const owned = game.enemies.filter(o => o.selfOwnerId === poly.id || o.magnetByPolyId === poly.id);
  const origin = { x: poly.x, y: poly.y };
  let released = 0;
  for (let i = 0; i < owned.length; i++) {
    const o = owned[i];
    const spreadAng = (i / Math.max(1, owned.length)) * Math.PI * 2;
    restoreCorruptedEntity(game, o, origin, spreadAng);
    game.spawnDeleteBurst(o.x, o.y, MIRAI_PALETTES.SOLO.hexBot, 7, 115);
    released++;
  }
  if (released > 0) {
    // Give the solo Polymorph a fresh 2.0s delay before it can re-infect again
    poly.infectDelayTimer = POLYMORPH_FORMATION_INFECT_DELAY;
    if (!silent) {
      game.spawnPopup(poly.x, poly.y - 30, 'BOTNETS RELEASED!', MIRAI_PALETTES.SOLO.hexBot, 1.25);
    }
  }
  return released;
}

/* -------------------------------------------------------------------------
   MIRAI LEGION MINI-FORMATION LAYOUTS (8 TOTAL: 4 OFFENSE + 4 DEFENSE)
   - OFFENSE (Palette C, <= 9 Botnets): SPEARHEAD (9), TWIN_FANG (8), TRIDENT_LANCE (9), CROSS_VORTEX (8)
   - DEFENSE (Palette B, <= 15 Botnets): AEGIS_SHELL (15), BULWARK_PHALANX (14), CITADEL_DIAMOND (14), GATE_SENTINEL (15)
   ------------------------------------------------------------------------- */
const OFFENSE_PATTERNS = ['SPEARHEAD', 'TWIN_FANG', 'TRIDENT_LANCE', 'CROSS_VORTEX'];
const DEFENSE_PATTERNS = ['AEGIS_SHELL', 'BULWARK_PHALANX', 'CITADEL_DIAMOND', 'GATE_SENTINEL'];

function buildLegionSlots(archetype, pattern) {
  if (archetype === 'OFFENSE') {
    if (pattern === 'TWIN_FANG') {
      // 8 Botnets in dual sweeping rail batteries flanking Polymorph
      const pts = [
        [-60, -22], [-68, 4], [-60, 30], [-46, 54],
        [60, -22],  [68, 4],  [60, 30],  [46, 54]
      ];
      return pts.slice(0, MIRAI_OFFENSE_MAX_BOTNETS).map(([ox, oy], idx) => ({
        kind: 'STATIC',
        ox,
        oy,
        priority: idx % 4
      }));
    }
    if (pattern === 'TRIDENT_LANCE') {
      // 9 Botnets: 2-deep center spine guarding core + inner shoulders + outer blitz prongs + crown anchor
      const pts = [
        [0, 62], [0, 34],
        [-28, 18], [28, 18],
        [-60, 44], [60, 44],
        [-62, 10], [62, 10],
        [0, -34]
      ];
      return pts.slice(0, MIRAI_OFFENSE_MAX_BOTNETS).map(([ox, oy], idx) => ({
        kind: 'STATIC',
        ox,
        oy,
        priority: idx
      }));
    }
    if (pattern === 'CROSS_VORTEX') {
      // 8 Botnets: 4 tight inner blades sweeping across middle + 4 outer swept turbine blitz tips
      const slots = [];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        slots.push({ kind: 'ORBIT', baseAngle: a, rx: 38, ry: 30, speed: 0.95, priority: i + 4 });
        slots.push({ kind: 'ORBIT', baseAngle: a + 0.24, rx: 72, ry: 52, speed: 0.95, priority: i });
      }
      return slots.slice(0, MIRAI_OFFENSE_MAX_BOTNETS);
    }
    // SPEARHEAD: 9 Botnets forming a razor-sharp arrowhead ahead of Polymorph
    const pts = [
      [0, 68],
      [-26, 48], [26, 48],
      [-52, 26], [52, 26],
      [-76, 2],  [76, 2],
      [-38, -14], [38, -14]
    ];
    return pts.slice(0, MIRAI_OFFENSE_MAX_BOTNETS).map(([ox, oy], idx) => ({
      kind: 'STATIC',
      ox,
      oy,
      priority: idx
    }));
  }

  // DEFENSE
  if (pattern === 'BULWARK_PHALANX') {
    // 14 Botnets: 6 outer front shield + 5 mid front shield + 3 rear flank guards
    const slots = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 0.14 + (i / 5) * Math.PI * 0.72;
      slots.push({ kind: 'ARC', baseAngle: a, rx: 86, ry: 70, cyOff: -8, outer: true });
    }
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * 0.18 + (i / 4) * Math.PI * 0.64;
      slots.push({ kind: 'ARC', baseAngle: a, rx: 54, ry: 44, cyOff: -10, outer: false });
    }
    [[-52, -26], [0, -46], [52, -26]].forEach(([ox, oy]) => {
      slots.push({ kind: 'STATIC', ox, oy, outer: false });
    });
    return slots.slice(0, MIRAI_DEFENSE_MAX_BOTNETS);
  }
  if (pattern === 'CITADEL_DIAMOND') {
    // 14 Botnets: 10-Botnet rigid armored diamond wall (subtly tilting) + 4 inner cross-guards
    const slots = [];
    const outer = [
      [0, 74], [-34, 48], [34, 48], [-66, 20], [66, 20],
      [-80, -8], [80, -8], [-46, -36], [46, -36], [0, -56]
    ];
    outer.forEach(([ox, oy]) => slots.push({ kind: 'TILT', ox, oy, outer: true }));
    [[0, 34], [-36, 0], [36, 0], [0, -32]].forEach(([ox, oy]) => {
      slots.push({ kind: 'STATIC', ox, oy, outer: false });
    });
    return slots.slice(0, MIRAI_DEFENSE_MAX_BOTNETS);
  }
  if (pattern === 'GATE_SENTINEL') {
    // 15 Botnets: 5 close inner sanctum halo + dual counter-sliding 5-Botnet front blast doors
    const slots = [];
    for (let i = 0; i < 5; i++) {
      slots.push({ kind: 'ORBIT', baseAngle: (i / 5) * Math.PI * 2, rx: 44, ry: 32, speed: 0.72, outer: false });
    }
    for (let i = 0; i < 5; i++) {
      slots.push({ kind: 'SLIDE', ox: (i - 2) * 32, oy: 44, slideAmp: 24, slideSpeed: 1.45, slideDir: 1, outer: true });
    }
    for (let i = 0; i < 5; i++) {
      slots.push({ kind: 'SLIDE', ox: (i - 2) * 32, oy: 72, slideAmp: 24, slideSpeed: 1.45, slideDir: -1, outer: true });
    }
    return slots.slice(0, MIRAI_DEFENSE_MAX_BOTNETS);
  }

  // AEGIS_SHELL: 15 Botnets (5 inner rotating ring + 10 outer counter-rotating shield shell)
  const slots = [];
  for (let i = 0; i < 5; i++) {
    slots.push({ kind: 'ORBIT', baseAngle: (i / 5) * Math.PI * 2, rx: 45, ry: 38, speed: 0.72, outer: false });
  }
  for (let i = 0; i < 10; i++) {
    slots.push({ kind: 'ORBIT', baseAngle: (i / 10) * Math.PI * 2, rx: 78, ry: 64, speed: -0.36, outer: true });
  }
  return slots.slice(0, MIRAI_DEFENSE_MAX_BOTNETS);
}

export function getLegionSlotPosition(legion, slot, playerX = LOGICAL_W * 0.5) {
  if (!legion || !slot) return { x: LOGICAL_W * 0.5, y: 140 };
  const minY = (legion.entering || legion.exiting) ? -180 : 38;
  if (slot.kind === 'ORBIT') {
    const a = slot.baseAngle + legion.clock * slot.speed;
    return {
      x: clamp(legion.x + Math.cos(a) * slot.rx, 20, LOGICAL_W - 20),
      y: clamp(legion.y + Math.sin(a) * slot.ry, minY, LOGICAL_H - 120)
    };
  }
  if (slot.kind === 'ARC') {
    const tilt = clamp((playerX - legion.x) / 220, -1, 1) * -0.18;
    const a = slot.baseAngle + tilt;
    return {
      x: clamp(legion.x + Math.cos(a) * slot.rx, 20, LOGICAL_W - 20),
      y: clamp(legion.y + (slot.cyOff || 0) + Math.sin(a) * slot.ry, minY, LOGICAL_H - 120)
    };
  }
  if (slot.kind === 'TILT') {
    const tilt = clamp((playerX - legion.x) / 240, -1, 1) * -0.12;
    const rx = slot.ox * Math.cos(tilt) - slot.oy * Math.sin(tilt);
    const ry = slot.ox * Math.sin(tilt) + slot.oy * Math.cos(tilt);
    return {
      x: clamp(legion.x + rx, 20, LOGICAL_W - 20),
      y: clamp(legion.y + ry, minY, LOGICAL_H - 120)
    };
  }
  if (slot.kind === 'SLIDE') {
    const slide = Math.sin(legion.clock * (slot.slideSpeed || 1.45)) * (slot.slideAmp || 24) * (slot.slideDir || 1);
    return {
      x: clamp(legion.x + (slot.ox || 0) + slide, 20, LOGICAL_W - 20),
      y: clamp(legion.y + (slot.oy || 0), minY, LOGICAL_H - 120)
    };
  }
  return {
    x: clamp(legion.x + (slot.ox || 0), 20, LOGICAL_W - 20),
    y: clamp(legion.y + (slot.oy || 0), minY, LOGICAL_H - 120)
  };
}

function getEmergencyFrontShieldPosition(legion, rankIdx, totalRemaining, playerX = LOGICAL_W * 0.5) {
  const n = Math.max(1, totalRemaining);
  const bias = clamp((playerX - legion.x) / 260, -1, 1) * -0.22;
  const innerCount = Math.min(n, 5);
  const outerCount = Math.min(Math.max(0, n - 5), 6);
  const extraCount = Math.max(0, n - 11);

  let a = Math.PI * 0.5;
  let rx = 42;
  let ry = 36;

  if (rankIdx < innerCount) {
    // Tight frontward inner shield arc right ahead of Polymorph (+Y)
    if (innerCount === 1) {
      a = Math.PI * 0.5;
    } else if (innerCount === 2) {
      a = rankIdx === 0 ? Math.PI * 0.37 : Math.PI * 0.63;
    } else if (innerCount === 3) {
      a = Math.PI * (0.28 + rankIdx * 0.22);
    } else {
      a = Math.PI * (0.16 + (rankIdx / (innerCount - 1)) * 0.68);
    }
    rx = 42;
    ry = 36;
  } else if (rankIdx < innerCount + outerCount) {
    // Second dense overlapping front shield wall directly ahead of inner row
    const oi = rankIdx - innerCount;
    a = outerCount === 1
      ? Math.PI * 0.5
      : Math.PI * (0.12 + (oi / (outerCount - 1)) * 0.76);
    rx = 68;
    ry = 56;
  } else {
    // Third outer front guard layer (for Defense Legions with 12-15 surviving Botnets)
    const ei = rankIdx - innerCount - outerCount;
    a = extraCount <= 1
      ? Math.PI * 0.5
      : Math.PI * (0.18 + (ei / (extraCount - 1)) * 0.64);
    rx = 88;
    ry = 72;
  }

  const ang = clamp(a + bias, Math.PI * 0.08, Math.PI * 0.92);
  return {
    x: clamp(legion.x + Math.cos(ang) * rx, 20, LOGICAL_W - 20),
    y: clamp(legion.y + Math.sin(ang) * ry, 38, LOGICAL_H - 110)
  };
}

function getEffectiveLegionBotPosition(game, leg, b, playerX = LOGICAL_W * 0.5) {
  if (!leg) return { x: b.x, y: b.y };
  if (leg.emergencyShieldActive) {
    const squad = game.enemies
      .filter(o => o.type === 'BOTNET' && o.miraiLegionId === leg.id)
      .sort((a, c) => (a.miraiSlotIdx || 0) - (c.miraiSlotIdx || 0));
    const idx = Math.max(0, squad.indexOf(b));
    return getEmergencyFrontShieldPosition(leg, idx, squad.length, playerX);
  }
  return getLegionSlotPosition(leg, b.miraiSlot, playerX);
}

export function spawnMiraiLegion(game, archetype = 'OFFENSE', cx = LOGICAL_W * 0.5, cy = 152, opts = {}) {
  if (!game.miraiLegions) game.miraiLegions = new Map();
  const arch = archetype === 'DEFENSE' ? 'DEFENSE' : 'OFFENSE';
  const pool = arch === 'OFFENSE' ? OFFENSE_PATTERNS : DEFENSE_PATTERNS;
  const pattern = opts.pattern || pool[Math.floor(Math.random() * pool.length)];

  const legionId = (game.miraiLegionIdSeq = (game.miraiLegionIdSeq || 0) + 1);
  const tightSway = !!opts.tightSway;
  const minX = tightSway ? 92 : 108;
  const targetX = clamp(cx, minX, LOGICAL_W - minX);
  const targetY = clamp(cy, 106, tightSway ? 296 : 238);
  const startY = opts.instant ? targetY : -72;
  const slots = buildLegionSlots(arch, pattern);

  const legion = {
    id: legionId,
    archetype: arch,
    pattern,
    x: targetX,
    y: startY,
    baseX: targetX,
    baseY: targetY,
    startY,
    entering: !opts.instant,
    entryT: opts.instant ? 1 : 0,
    clock: 0,
    swayClock: 0,
    swayDir: Math.random() < 0.5 ? 1 : -1,
    tightSway,
    blitzTimer: arch === 'OFFENSE' ? 1.35 : MIRAI_DEFENSE_ENTRY_FIRE_DELAY,
    normalAttackCount: 0,
    rapidBarrageActive: false,
    rapidBarrageStarted: false,
    rapidBarrageTimer: 0,
    rapidBarrageFiredIds: null,
    launchCursor: 0,
    polyId: null,
    botnetIds: [],
    deadSlots: [],
    replacementsUsed: 0,
    emergencyShieldActive: false,
    challenge: !!opts.challenge,
    challengeTimer: opts.challenge ? (opts.challengeDur || 18.0) : 0,
    exiting: false
  };
  game.miraiLegions.set(legionId, legion);

  // 1) Spawn Master-tier Legion Polymorph core (Offense = 20 HP, Defense = 32 HP!)
  const polyHp = arch === 'DEFENSE' ? MIRAI_LEGION_DEFENSE_POLY_HP : MIRAI_LEGION_POLY_HP;
  const botHp = arch === 'DEFENSE' ? MIRAI_LEGION_DEFENSE_BOTNET_HP : MIRAI_LEGION_OFFENSE_BOTNET_HP;
  const polyId = game.enemyIdSeq++;
  legion.polyId = polyId;
  const poly = {
    id: polyId,
    type: 'POLYMORPH',
    isEnforcer: false,
    isElite: true,
    isMaster: true,
    isCentoid: false,
    isChallengeElite: !!opts.challenge,
    isChallengeExtra: !!opts.challenge,
    isChallengeGuard: false,
    miraiLegionId: legionId,
    miraiArchetype: arch,
    hitRadius: 27,
    maxHp: polyHp,
    hp: polyHp,
    ptsForm: 1200,
    ptsDive: 1200,
    x: targetX,
    y: startY,
    homeX: targetX,
    homeY: targetY,
    rowIdx: 0,
    angle: 0,
    state: 'MIRAI_CORE',
    path: null,
    pathT: 1,
    pathDur: 1,
    hitFlash: 0,
    animPhase: Math.random() * Math.PI * 2,
    diveReadyTimer: 99,
    shotCooldown: 99,
    wingSurgeQueue: 0,
    wingSurgeTimer: 0,
    surgePulse: 0,
    v1Synergy: null,
    speedBuffed: false,
    hpBuffed: false,
    magnetPulseTimer: 0,
    infectedTimer: 0,
    infectedFireCooldown: 0
  };
  game.enemies.push(poly);

  // 2) Spawn Legion Botnets around the Polymorph
  slots.forEach((slot, idx) => {
    const pos = getLegionSlotPosition(legion, slot, game.player ? game.player.x : LOGICAL_W * 0.5);
    const botId = game.enemyIdSeq++;
    legion.botnetIds.push(botId);
    game.enemies.push({
      id: botId,
      type: 'BOTNET',
      isEnforcer: false,
      isElite: false,
      isMaster: false,
      isCentoid: false,
      isChallengeElite: false,
      isChallengeExtra: !!opts.challenge,
      isChallengeGuard: false,
      miraiLegionId: legionId,
      miraiArchetype: arch,
      miraiSlotIdx: idx,
      miraiSlot: slot,
      selfOwnerId: null,
      hitRadius: 15,
      maxHp: botHp,
      hp: botHp,
      ptsForm: 90,
      ptsDive: 180,
      x: pos.x,
      y: pos.y,
      homeX: pos.x,
      homeY: pos.y,
      rowIdx: 1,
      angle: 0,
      state: 'MIRAI_FORMATION',
      path: null,
      pathT: 1,
      pathDur: 1,
      hitFlash: 0,
      animPhase: idx * 0.65,
      diveReadyTimer: 99,
      shotCooldown: 99,
      wingSurgeQueue: 0,
      wingSurgeTimer: 0,
      surgePulse: 0,
      v1Synergy: null,
      speedBuffed: false,
      hpBuffed: false,
      blitzLockTimer: 0,
      blitzVx: 0,
      blitzVy: 0,
      blitzTargetX: pos.x,
      blitzTargetY: LOGICAL_H,
      blitzTrail: [],
      blitzCooldown: 1.5 + idx * 0.25,
      challengeRejoinActive: false,
      challengeRejoinTimer: 0,
      infectedTimer: 0,
      infectedFireCooldown: 0
    });
  });

  const pal = arch === 'OFFENSE' ? MIRAI_PALETTES.OFFENSE : MIRAI_PALETTES.DEFENSE;
  if (!opts.silent) {
    game.spawnPopup(
      targetX,
      Math.max(96, targetY - 38),
      arch === 'OFFENSE' ? 'MIRAI LEGION [OFFENSE]' : 'MIRAI LEGION [DEFENSE]',
      pal.hexPoly,
      1.45
    );
  }
  return legion;
}

export function attachMiraiLegionToMetamorph(game, meta) {
  if (!game || !meta) return null;
  if (!game.miraiLegions) game.miraiLegions = new Map();

  // Random Mirai Formation (any of the 8 Offense/Defense formations) with real Botnets!
  const arch = Math.random() < 0.5 ? 'OFFENSE' : 'DEFENSE';
  const pool = arch === 'OFFENSE' ? OFFENSE_PATTERNS : DEFENSE_PATTERNS;
  const pattern = pool[Math.floor(Math.random() * pool.length)];
  const pal = arch === 'OFFENSE' ? MIRAI_PALETTES.OFFENSE : MIRAI_PALETTES.DEFENSE;

  const legionId = (game.miraiLegionIdSeq = (game.miraiLegionIdSeq || 0) + 1);
  const targetX = clamp(meta.x, 108, LOGICAL_W - 108);
  const targetY = clamp(meta.y, 102, 232);
  const slots = buildLegionSlots(arch, pattern);

  const legion = {
    id: legionId,
    archetype: arch,
    pattern,
    isMetamorphLegion: true,
    x: targetX,
    y: targetY,
    baseX: targetX,
    baseY: targetY,
    startY: targetY,
    entering: false,
    entryT: 1,
    clock: 0,
    swayClock: 0,
    swayDir: Math.random() < 0.5 ? 1 : -1,
    blitzTimer: arch === 'OFFENSE' ? 1.45 : MIRAI_DEFENSE_ENTRY_FIRE_DELAY,
    normalAttackCount: 0,
    rapidBarrageActive: false,
    rapidBarrageStarted: false,
    rapidBarrageTimer: 0,
    rapidBarrageFiredIds: null,
    launchCursor: 0,
    polyId: meta.id,
    botnetIds: [],
    deadSlots: [],
    replacementsUsed: 0,
    emergencyShieldActive: false,
    challenge: false,
    challengeTimer: 0,
    exiting: false
  };
  game.miraiLegions.set(legionId, legion);

  meta.miraiLegionId = legionId;
  meta.miraiArchetype = arch;
  meta.state = 'MIRAI_CORE';
  meta.x = targetX;
  meta.y = targetY;
  meta.homeX = targetX;
  meta.homeY = targetY;
  meta.angle = 0;

  const botHp = arch === 'DEFENSE' ? MIRAI_LEGION_DEFENSE_BOTNET_HP : MIRAI_LEGION_OFFENSE_BOTNET_HP;
  const playerX = game.player ? game.player.x : LOGICAL_W * 0.5;
  slots.forEach((slot, idx) => {
    const pos = getLegionSlotPosition(legion, slot, playerX);
    const botId = game.enemyIdSeq++;
    legion.botnetIds.push(botId);
    game.enemies.push({
      id: botId,
      type: 'BOTNET',
      isEnforcer: false,
      isElite: false,
      isMaster: false,
      isCentoid: false,
      isChallengeElite: false,
      isChallengeExtra: false,
      isChallengeGuard: false,
      miraiLegionId: legionId,
      miraiArchetype: arch,
      miraiSlotIdx: idx,
      miraiSlot: slot,
      selfOwnerId: null,
      hitRadius: 15,
      maxHp: botHp,
      hp: botHp,
      ptsForm: 90,
      ptsDive: 180,
      x: pos.x,
      y: pos.y,
      homeX: pos.x,
      homeY: pos.y,
      rowIdx: 1,
      angle: 0,
      state: 'MIRAI_FORMATION',
      path: null,
      pathT: 1,
      pathDur: 1,
      hitFlash: 0.18,
      animPhase: idx * 0.65,
      diveReadyTimer: 99,
      shotCooldown: 99,
      wingSurgeQueue: 0,
      wingSurgeTimer: 0,
      surgePulse: 0,
      v1Synergy: null,
      speedBuffed: false,
      hpBuffed: false,
      blitzLockTimer: 0,
      blitzVx: 0,
      blitzVy: 0,
      blitzTargetX: pos.x,
      blitzTargetY: LOGICAL_H,
      blitzTrail: [],
      blitzCooldown: 1.5 + idx * 0.25,
      challengeRejoinActive: false,
      challengeRejoinTimer: 0,
      infectedTimer: 0,
      infectedFireCooldown: 0
    });
    game.spawnDeleteBurst(pos.x, pos.y, pal.hexBot, 5, 85);
  });

  return { legion, arch, pattern, pal, botCount: slots.length };
}

function findBotnetLockTarget(game, b) {
  const candidates = [];
  const p = game.player;
  // Cannot lock onto a player with active blinking invincibility frames!
  if (p && p.alive && !p.capturedById && (p.invulnTimer || 0) <= 0) {
    candidates.push({ x: p.x, y: p.y, kind: 'PLAYER', ref: p });
  }
  // Cannot lock onto any Fighter Clone with active blinking invincibility frames!
  if (game.fighterClones && game.fighterClones.length > 0) {
    for (const cl of game.fighterClones) {
      if (cl && cl.detached && (cl.invulnTimer || 0) <= 0) {
        candidates.push({ x: cl.x, y: cl.y, kind: 'CLONE', ref: cl });
      }
    }
  }
  if (candidates.length === 0) return null;

  let best = candidates[0];
  let bestDist = Math.hypot(best.x - b.x, best.y - b.y);
  for (let i = 1; i < candidates.length; i++) {
    const d = Math.hypot(candidates[i].x - b.x, candidates[i].y - b.y);
    if (d < bestDist) {
      bestDist = d;
      best = candidates[i];
    }
  }
  return best;
}

function isBotnetLockedTargetInvalid(game, b) {
  const ref = b.blitzLockTargetRef;
  if (!ref) return false;
  if (b.blitzLockTargetKind === 'PLAYER') {
    return !ref.alive || !!ref.capturedById || (ref.invulnTimer || 0) > 0;
  }
  if (b.blitzLockTargetKind === 'CLONE') {
    const alive = !!(game.fighterClones && game.fighterClones.includes(ref));
    return !alive || !ref.detached || (ref.invulnTimer || 0) > 0;
  }
  return false;
}

export function startBotnetBlitz(game, b, opts = null) {
  if (!b || b.type !== 'BOTNET') return false;
  if (game.sandboxIdle || isEnemyInfected(game, b) || (b.fireDisabledTimer || 0) > 0) return false;
  const target = (opts && opts.target) || findBotnetLockTarget(game, b);
  if (!target) return false;

  const dx = target.x - b.x;
  const dy = target.y - b.y;
  const dist = Math.hypot(dx, dy);
  const angleOffset = (opts && typeof opts.angleOffset === 'number') ? opts.angleOffset : 0;
  const hasBaseAngle = !!(opts && typeof opts.baseAngle === 'number');
  const quiet = !!(opts && opts.quiet);

  let ux = 0;
  let uy = 1;
  if (hasBaseAngle || angleOffset !== 0) {
    const baseAng = hasBaseAngle
      ? opts.baseAngle
      : (dist > 4 ? Math.atan2(dy, dx) : Math.PI * 0.5);
    const aimAng = baseAng + angleOffset;
    ux = Math.cos(aimAng);
    uy = Math.sin(aimAng);
  } else if (dist > 4) {
    ux = dx / dist;
    uy = dy / dist;
  }
  // Ensure the straight ballistic vector never stalls horizontally forever
  if (Math.abs(ux) < 0.08 && Math.abs(uy) < 0.08) {
    ux = 0;
    uy = 1;
  }

  const isLegionBot = !!b.miraiLegionId;
  const isDefLegion = isLegionBot && b.miraiArchetype === 'DEFENSE';
  const baseSpeed = isLegionBot
    ? (BOTNET_BLITZ_SPEED * MIRAI_LEGION_BLITZ_SPEED_MULT)
    : BOTNET_BLITZ_SPEED;
  const blitzSpeed = isDefLegion
    ? (baseSpeed * MIRAI_DEFENSE_BLITZ_SPEED_MULT)
    : baseSpeed;

  const sightDist = Math.max(dist, 220);
  b.blitzPrevState = b.state;
  b.state = 'BOTNET_LOCK';
  b.blitzLockTimer = (opts && typeof opts.lockDur === 'number' && opts.lockDur > 0) ? opts.lockDur : BOTNET_LOCK_DUR;
  b.blitzLockTargetKind = target.kind;
  b.blitzLockTargetRef = target.ref;
  b.blitzTargetX = (hasBaseAngle || angleOffset !== 0) ? (b.x + ux * sightDist) : target.x;
  b.blitzTargetY = (hasBaseAngle || angleOffset !== 0) ? (b.y + uy * sightDist) : target.y;
  b.blitzDirX = ux;
  b.blitzDirY = uy;
  b.blitzVx = ux * blitzSpeed;
  b.blitzVy = uy * blitzSpeed;
  b.angle = Math.atan2(uy, ux) - Math.PI * 0.5;
  b.blitzTrail = [];
  b._quietBlitzSfx = quiet;
  if (b.isChallengeBotnet) b.challengeBlitzUsed = true;
  if (!quiet) game.synth.playBotnetLock();
  return true;
}

function getBotnetReturnAnchor(game, b) {
  if (b.miraiLegionId && game.miraiLegions) {
    const leg = game.miraiLegions.get(b.miraiLegionId);
    if (leg && (b.miraiSlot || leg.emergencyShieldActive)) {
      return getEffectiveLegionBotPosition(game, leg, b, game.player ? game.player.x : LOGICAL_W * 0.5);
    }
  }
  if (b.selfOwnerId) {
    const owner = game.enemies.find(o => o.id === b.selfOwnerId);
    if (owner) {
      const a = (b.orbitBaseAngle || 0) + (game.formationClock || 0) * 1.35;
      const r = b.orbitRadius || 52;
      return {
        x: clamp(owner.x + Math.cos(a) * r, 24, LOGICAL_W - 24),
        y: clamp(owner.y + Math.sin(a) * r * 0.82, 46, LOGICAL_H - 150)
      };
    }
  }
  if (b.challengeRejoinActive) {
    return {
      x: clamp(b.rejoinX || b.homeX || LOGICAL_W * 0.5, 42, LOGICAL_W - 42),
      y: clamp(b.rejoinY || 130, 74, 240)
    };
  }
  return {
    x: clamp(b.homeX || LOGICAL_W * 0.5, 36, LOGICAL_W - 36),
    y: clamp(b.homeY || 140, 60, 320)
  };
}

export function handleMiraiEnemyDestroyed(game, e, directKill = true, destroyEnemyFn = null, scored = true) {
  if (!e) return;

  // 1) Mirai Legion core (Polymorph or Metamorph mimicking Mirai Legion) destroyed -> ALL Botnets in that Legion die with it!
  if ((e.type === 'POLYMORPH' || e.type === 'METAMORPH') && e.miraiLegionId && game.miraiLegions) {
    const legion = game.miraiLegions.get(e.miraiLegionId);
    const pal = e.miraiArchetype === 'OFFENSE' ? MIRAI_PALETTES.OFFENSE : MIRAI_PALETTES.DEFENSE;
    if (legion) {
      // Release any entity currently mid-pull toward this Legion with a gentle outward push from orbit
      const midPull = game.enemies.filter(o => o.magnetByLegionId === legion.id);
      const legOrigin = { x: e.x, y: e.y };
      midPull.forEach((o, mi) => {
        restoreCorruptedEntity(game, o, legOrigin, (mi / Math.max(1, midPull.length)) * Math.PI * 2);
        game.spawnDeleteBurst(o.x, o.y, pal.hexBot, 7, 115);
      });
      const linkedBots = game.enemies.filter(o => o !== e && o.miraiLegionId === legion.id);
      for (const bot of linkedBots) {
        const bi = game.enemies.indexOf(bot);
        if (bi < 0) continue;
        // Mark as chainKilled so linked Botnets do NOT drop 3% individual capsules when core dies!
        bot._chainKilledByPoly = true;
        if (destroyEnemyFn) {
          destroyEnemyFn(game, bi, scored, { skipDrop: true, chainKilled: true });
        } else {
          game.spawnDeleteBurst(bot.x, bot.y, pal.hexBot, 10, 145);
          game.enemies.splice(bi, 1);
        }
      }
      game.miraiLegions.delete(legion.id);
      if (directKill) {
        game.spawnPopup(e.x, e.y - 30, 'LEGION SHATTERED!', pal.hexPoly, 1.35);
      }
    }
    return;
  }

  // 1b) Mirai Legion Botnet defeated -> schedule replacement slot 3.0s later (capped at 4 replacements per Legion!)
  if (e.type === 'BOTNET' && e.miraiLegionId && !e._chainKilledByPoly && game.miraiLegions) {
    const leg = game.miraiLegions.get(e.miraiLegionId);
    if (leg && e.miraiSlot && (leg.replacementsUsed || 0) < MIRAI_LEGION_MAX_REPLACEMENTS) {
      if (!leg.deadSlots) leg.deadSlots = [];
      if (!leg.deadSlots.some(ds => ds.slotIdx === e.miraiSlotIdx)) {
        leg.deadSlots.push({
          slotIdx: e.miraiSlotIdx,
          slot: e.miraiSlot,
          readyTimer: MIRAI_LEGION_REPLACE_DELAY
        });
      }
    }
    return;
  }

  // 1c) Entity destroyed while mid-pull toward a Mirai Legion slot -> re-queue if replacement quota remains
  if (e.magnetByLegionId && e.magnetTargetSlot && game.miraiLegions) {
    const leg = game.miraiLegions.get(e.magnetByLegionId);
    if (leg && (leg.replacementsUsed || 0) < MIRAI_LEGION_MAX_REPLACEMENTS) {
      if (!leg.deadSlots) leg.deadSlots = [];
      if (!leg.deadSlots.some(ds => ds.slotIdx === e.magnetTargetSlotIdx)) {
        leg.deadSlots.push({
          slotIdx: e.magnetTargetSlotIdx,
          slot: e.magnetTargetSlot,
          readyTimer: MIRAI_LEGION_REPLACE_DELAY
        });
      }
    }
  }

  // 2) Solo Polymorph (or Metamorph mimicking Polymorph/Mirai Legion) destroyed -> release & restore any remaining Botnets
  if ((e.type === 'POLYMORPH' && !e.miraiLegionId) || e.type === 'METAMORPH') {
    releaseSoloPolymorphBotnets(game, e, !directKill);
  }
}

export function updateMiraiSystem(game, dt, damageEnemyFn, startDiveFn = null) {
  if (!game.miraiLegions) game.miraiLegions = new Map();
  if (!game.zeroDayBolts) game.zeroDayBolts = [];
  if (!game.virusBullets) game.virusBullets = [];

  const p = game.player;
  const playerX = p ? p.x : LOGICAL_W * 0.5;
  const inTransition =
    game.sectorPhase === 'PRISM_INTRO' ||
    game.sectorPhase === 'BANNER' ||
    game.sectorPhase === 'CHALLENGE_BANNER' ||
    game.sectorPhase === 'CHALLENGE_REWARD' ||
    game.sectorPhase === 'CLEARED';

  // -------------------------------------------------------------------------
  // 1) Update all living Mirai Legions (mini-formations acting as own entities)
  // -------------------------------------------------------------------------
  for (const [legId, leg] of [...game.miraiLegions.entries()]) {
    const poly = game.enemies.find(e => e.id === leg.polyId);
    if (!poly) {
      game.miraiLegions.delete(legId);
      continue;
    }

    if (!game.sandboxPauseAnim) {
      leg.clock += dt;
    }

    if (leg.entering) {
      leg.entryT = clamp(leg.entryT + dt / 1.15, 0, 1);
      const ease = 1 - Math.pow(1 - leg.entryT, 3);
      leg.y = lerp(leg.startY, leg.baseY, ease);
      if (leg.entryT >= 1) {
        leg.entering = false;
        leg.swayClock = 0;
        if (leg.archetype === 'DEFENSE') {
          // 3.0s grace delay after Defense Legion flies into formation before it starts firing
          leg.blitzTimer = MIRAI_DEFENSE_ENTRY_FIRE_DELAY;
        }
      }
    } else if (leg.exiting) {
      leg.y -= 135 * dt;
      if (leg.y < -120) {
        // Challenge Legion escaped cleanly off top
        for (let i = game.enemies.length - 1; i >= 0; i--) {
          if (game.enemies[i].miraiLegionId === legId) {
            game.enemies.splice(i, 1);
          }
        }
        game.miraiLegions.delete(legId);
        continue;
      }
    } else if (
      game.sandboxMode &&
      game.sandbox &&
      game.sandbox.deployMode !== 'OFF' &&
      (game.sandbox.designerActive ||
        game.sandboxPauseAnim ||
        (game.sandbox.snapStep || 0) > 0 ||
        game.sandbox.mirrorX)
    ) {
      // Lock Mirai Legion center onto its exact snapped/mirrored base anchor while editing in Sandbox!
      leg.x = leg.baseX;
      leg.y = leg.baseY;
      leg.swayClock = 0;
    } else if (!game.sandboxPauseAnim) {
      // Autonomous entity movement: separate swayClock starts at 0 post-entry with sin/sin so ZERO spawn teleport!
      leg.swayClock = (leg.swayClock || 0) + dt;
      const ampX = leg.tightSway ? 18 : (leg.archetype === 'OFFENSE' ? 92 : 66);
      const spdX = leg.archetype === 'OFFENSE' ? 0.92 : 0.52;
      const ampY = leg.tightSway ? 8 : (leg.archetype === 'OFFENSE' ? 16 : 11);
      const spdY = leg.archetype === 'OFFENSE' ? 1.35 : 0.85;
      const minX = leg.tightSway ? 88 : 102;
      const maxY = Math.max(255, Math.min(312, leg.baseY + ampY + 4));
      leg.x = clamp(leg.baseX + Math.sin(leg.swayClock * spdX * leg.swayDir) * ampX, minX, LOGICAL_W - minX);
      leg.y = clamp(leg.baseY + Math.sin(leg.swayClock * spdY) * ampY, 96, maxY);

      if (leg.challenge && !game.sandboxIdle) {
        leg.challengeTimer -= dt;
        if (leg.challengeTimer <= 0) {
          leg.exiting = true;
        }
      }
    }

    // Keep Polymorph core locked to the Legion center ONLY while in MIRAI_CORE (let DIVING/RETURNING/BOUNCING move freely!)
    const isDragged = game.sandboxDrag && game.sandboxDrag.kind === 'ENEMY' && game.sandboxDrag.ref === poly;
    if (isDragged) {
      leg.x = poly.x;
      leg.y = poly.y;
      leg.baseX = poly.x;
      leg.baseY = poly.y;
      leg.swayClock = 0;
    } else {
      poly.homeX = leg.x;
      poly.homeY = leg.y;
      if (poly.state === 'MIRAI_CORE') {
        poly.x = leg.x;
        poly.y = leg.y;
      }
    }

    if (poly.magnetPulseTimer > 0) poly.magnetPulseTimer = Math.max(0, poly.magnetPulseTimer - dt);

    // 33% HP Emergency Shield Shift: quickly pulls all remaining Legion Botnets frontward to protect the core!
    // (For Metamorph Mirai Legion form, wait until its +12 HP regen finishes so the random Mirai Formation stays intact first!)
    const emerThresh = leg.isMetamorphLegion
      ? (poly.maxHp * 0.25)
      : (poly.maxHp * MIRAI_LEGION_EMERGENCY_HP_RATIO);
    if (
      !leg.emergencyShieldActive &&
      !(leg.isMetamorphLegion && (poly.regenRemaining || 0) > 0) &&
      poly.hp <= emerThresh + 0.001
    ) {
      leg.emergencyShieldActive = true;
      poly.magnetPulseTimer = 1.05;
      const pal = leg.archetype === 'OFFENSE' ? MIRAI_PALETTES.OFFENSE : MIRAI_PALETTES.DEFENSE;
      game.synth.playPolymorphMagnet();
      game.spawnPopup(poly.x, poly.y - 34, 'SHIELD SHIFT!', pal.hexPoly, 1.35);
    }

    // Replace defeated Mirai Legion Botnets 3.0s after defeat (strictly capped at 4 total infections per Legion!)
    const remainingQuota = Math.max(0, MIRAI_LEGION_MAX_REPLACEMENTS - (leg.replacementsUsed || 0));
    if (remainingQuota <= 0) {
      leg.deadSlots = [];
    } else if (
      leg.deadSlots &&
      leg.deadSlots.length > 0 &&
      poly.state === 'MIRAI_CORE' &&
      !leg.entering &&
      !leg.exiting &&
      !game.sandboxIdle &&
      !isEnemyInfected(game, poly) &&
      !(poly.fireDisabledTimer > 0)
    ) {
      for (const ds of leg.deadSlots) {
        ds.readyTimer = Math.max(0, ds.readyTimer - dt);
      }
      const readyIndices = [];
      for (let di = 0; di < leg.deadSlots.length; di++) {
        if (leg.deadSlots[di].readyTimer <= 0) readyIndices.push(di);
      }
      if (readyIndices.length > 0) {
        const candidates = findEligibleMiraiTargets(game).sort(
          (a, b) => Math.hypot(a.x - poly.x, a.y - poly.y) - Math.hypot(b.x - poly.x, b.y - poly.y)
        );
        let recruited = 0;
        const consumedSlots = new Set();
        for (const di of readyIndices) {
          if (candidates.length === 0 || recruited >= remainingQuota) break;
          const ds = leg.deadSlots[di];
          const cand = candidates.shift();
          capturePreCorruptionSnapshot(game, cand);
          cand.magnetByPolyId = poly.id;
          cand.magnetByLegionId = leg.id;
          cand.magnetTargetSlotIdx = ds.slotIdx;
          cand.magnetTargetSlot = ds.slot;
          cand.magnetT = 0;
          cand.magnetDur = 0.72 + (recruited % 3) * 0.08;
          cand.magnetStartX = cand.x;
          cand.magnetStartY = cand.y;
          cand.state = 'MAGNETIZED';
          cand.angle = 0;
          consumedSlots.add(di);
          recruited++;
        }
        if (recruited > 0) {
          leg.replacementsUsed = (leg.replacementsUsed || 0) + recruited;
          leg.deadSlots = leg.replacementsUsed >= MIRAI_LEGION_MAX_REPLACEMENTS
            ? []
            : leg.deadSlots.filter((_, idx) => !consumedSlots.has(idx));
          poly.magnetPulseTimer = 1.05;
          poly.noGrabTimer = 0;
          const pal = leg.archetype === 'OFFENSE' ? MIRAI_PALETTES.OFFENSE : MIRAI_PALETTES.DEFENSE;
          game.synth.playPolymorphMagnet();
          game.spawnPopup(
            poly.x,
            poly.y - 30,
            recruited > 1 ? `RECRUITING ${recruited} BOTNETS!` : 'RECRUITING BOTNET!',
            pal.hexPoly,
            1.2
          );
        }
      }
    }

    // Mirai Legion Polymorph 6s Empty-Grab Dive:
    // If the Legion has 0 Botnets left and nothing it can grab for 6 seconds, it dives like a regular ship!
    const livingBots = game.enemies.reduce((cnt, e) => (
      (e.type === 'BOTNET' && e.miraiLegionId === legId) ? cnt + 1 : cnt
    ), 0);
    const pullingBots = game.enemies.reduce((cnt, e) => (
      (e.magnetByLegionId === legId) ? cnt + 1 : cnt
    ), 0);
    if (
      poly.state === 'MIRAI_CORE' &&
      !leg.entering &&
      !leg.exiting &&
      !game.sandboxIdle &&
      !isEnemyInfected(game, poly) &&
      !(poly.fireDisabledTimer > 0)
    ) {
      const canStillGrab = remainingQuota > 0 &&
        leg.deadSlots &&
        leg.deadSlots.length > 0 &&
        findEligibleMiraiTargets(game).length > 0;
      if (livingBots === 0 && pullingBots === 0 && !canStillGrab) {
        poly.noGrabTimer = (poly.noGrabTimer || 0) + dt;
        if (poly.noGrabTimer >= POLYMORPH_EMPTY_DIVE_DELAY && startDiveFn) {
          poly.noGrabTimer = 0;
          startDiveFn(game, poly);
        }
      } else {
        poly.noGrabTimer = 0;
      }
    } else if (poly.state !== 'MIRAI_CORE') {
      poly.noGrabTimer = 0;
    }

    // Launch Botnet blitzers from the Legion (Offense fires faster + 40% rapid all-Botnet barrage every 3 normal attacks; Defense is 40% slower!)
    // In Challenges, Legion Botnets share the Challenge 1-3s staggered turn scheduler instead of firing simultaneously!
    const hasAnyTarget = (p && p.alive) || (game.fighterClones && game.fighterClones.some(cl => cl && cl.detached));
    if (isEnemyInfected(game, poly) || (poly.fireDisabledTimer || 0) > 0 || leg.exiting) {
      leg.rapidBarrageActive = false;
      leg.rapidBarrageStarted = false;
      leg.rapidBarrageFiredIds = null;
    }
    if (!leg.entering && !leg.exiting && !game.sandboxIdle && !isEnemyInfected(game, poly) && !(poly.fireDisabledTimer > 0) && hasAnyTarget) {
      if (game.isChallengeStage) {
        if (leg.blitzTimer > 0) leg.blitzTimer = Math.max(0, leg.blitzTimer - dt);
      } else if (leg.archetype === 'OFFENSE' && leg.rapidBarrageActive) {
        // OFFENSE RAPID BARRAGE: launches ALL available Botnets sequentially, freshly re-targeting the player on EVERY launch!
        leg.rapidBarrageTimer -= dt;
        if (leg.rapidBarrageTimer <= 0) {
          if (!leg.rapidBarrageFiredIds) leg.rapidBarrageFiredIds = new Set();
          const allBots = game.enemies.filter(
            e => e.type === 'BOTNET' && e.miraiLegionId === legId && !isEnemyInfected(game, e)
          );
          const readyUnfired = allBots
            .filter(b => b.state === 'MIRAI_FORMATION' && !(b.fireDisabledTimer > 0) && !leg.rapidBarrageFiredIds.has(b.id))
            .sort((a, b) => (a.miraiSlotIdx || 0) - (b.miraiSlotIdx || 0));

          if (readyUnfired.length > 0) {
            // Prioritize targeting the live non-invulnerable player directly on each repeated launch!
            const playerTarget = (p && p.alive && !p.capturedById && (p.invulnTimer || 0) <= 0)
              ? { x: p.x, y: p.y, kind: 'PLAYER', ref: p }
              : null;
            const chosen = readyUnfired[leg.launchCursor % readyUnfired.length];
            const freshTarget = playerTarget || findBotnetLockTarget(game, chosen);
            if (freshTarget && startBotnetBlitz(game, chosen, { target: freshTarget, lockDur: MIRAI_OFFENSE_SWARM_LOCK_DUR })) {
              leg.rapidBarrageStarted = true;
              leg.rapidBarrageFiredIds.add(chosen.id);
              leg.launchCursor++;
              leg.rapidBarrageTimer = MIRAI_OFFENSE_SWARM_INTERVAL;
            } else {
              // Player currently blinking invulnerable / no valid lock target — abort wait gracefully
              leg.rapidBarrageTimer = 0.22;
            }
          } else if (!leg.rapidBarrageStarted && allBots.length > 0) {
            // Wait briefly if all Botnets were mid-blitz right as the 3rd normal attack triggered the barrage
            leg.rapidBarrageTimer = 0.20;
          } else {
            // Every available Botnet has been launched! Brief recovery breather before resuming normal attacks
            leg.rapidBarrageActive = false;
            leg.rapidBarrageStarted = false;
            leg.rapidBarrageFiredIds = null;
            leg.blitzTimer = 2.0 + Math.random() * 0.55;
          }
        }
      } else {
        leg.blitzTimer -= dt;
        if (leg.blitzTimer <= 0) {
          const myBots = game.enemies.filter(
            e => e.type === 'BOTNET' && e.miraiLegionId === legId && !isEnemyInfected(game, e)
          );
          const busyCount = myBots.filter(b => b.state === 'BOTNET_LOCK' || b.state === 'BOTNET_BLITZ').length;
          const canStartVolley = leg.archetype === 'OFFENSE' ? (busyCount < 3) : (busyCount === 0);
          const readyBots = myBots.filter(b => b.state === 'MIRAI_FORMATION' && !(b.fireDisabledTimer > 0));
          let launched = false;
          if (readyBots.length > 0 && canStartVolley) {
            // Every normal Mirai Legion attack throws either 1 dead-on Botnet or a 3-Botnet triple spread (never 2!)
            const maxAdd = leg.archetype === 'OFFENSE' ? Math.max(1, 5 - busyCount) : 3;
            const wantsTriple = Math.random() < MIRAI_LEGION_TRIPLE_VOLLEY_CHANCE;
            const volleyCount = (wantsTriple && readyBots.length >= 3 && maxAdd >= 3) ? 3 : 1;

            const sorted = [...readyBots].sort((a, b) => (a.miraiSlotIdx || 0) - (b.miraiSlotIdx || 0));
            const picked = [];
            const startIdx = leg.launchCursor % sorted.length;
            for (let k = 0; k < volleyCount; k++) {
              picked.push(sorted[(startIdx + k) % sorted.length]);
            }
            // Order picked Botnets left-to-right so triple spreads fan cleanly around the aimed center shot!
            picked.sort((a, b) => a.x - b.x);

            const sharedTarget = findBotnetLockTarget(game, poly) || findBotnetLockTarget(game, picked[0]);
            if (sharedTarget) {
              const baseAngle = Math.atan2(sharedTarget.y - leg.y, sharedTarget.x - leg.x);
              let launchedCount = 0;
              if (picked.length === 1) {
                if (startBotnetBlitz(game, picked[0], { target: sharedTarget })) {
                  launchedCount = 1;
                }
              } else {
                // Triple spread: left fans left (+0.23 rad), center aims straight at player, right fans right (-0.23 rad)
                for (let vi = 0; vi < picked.length; vi++) {
                  const blitzOpts = vi === 1
                    ? { target: sharedTarget, quiet: launchedCount > 0 }
                    : {
                        target: sharedTarget,
                        baseAngle,
                        angleOffset: vi === 0 ? 0.23 : -0.23,
                        quiet: launchedCount > 0
                      };
                  if (startBotnetBlitz(game, picked[vi], blitzOpts)) {
                    launchedCount++;
                  }
                }
              }
              if (launchedCount > 0) {
                launched = true;
                leg.launchCursor += launchedCount;
                if (leg.archetype === 'OFFENSE') {
                  leg.normalAttackCount = (leg.normalAttackCount || 0) + 1;
                  if (leg.normalAttackCount >= MIRAI_OFFENSE_SWARM_AFTER_ATTACKS) {
                    leg.normalAttackCount = 0;
                    if (Math.random() < MIRAI_OFFENSE_SWARM_CHANCE) {
                      leg.rapidBarrageActive = true;
                      leg.rapidBarrageStarted = false;
                      leg.rapidBarrageFiredIds = new Set();
                      leg.rapidBarrageTimer = 0.55;
                      poly.magnetPulseTimer = 1.05;
                      game.synth.playPolymorphMagnet();
                      game.spawnPopup(poly.x, Math.max(46, poly.y - 34), 'BOTNET BARRAGE!', MIRAI_PALETTES.OFFENSE.hexPoly, 1.35);
                    }
                  }
                }
              }
            }
          }
          leg.blitzTimer = launched
            ? (leg.archetype === 'OFFENSE'
              ? (1.15 + Math.random() * 0.45)
              : (MIRAI_DEFENSE_ATTACK_MIN + Math.random() * (MIRAI_DEFENSE_ATTACK_MAX - MIRAI_DEFENSE_ATTACK_MIN)))
            : 0.35;
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // 2) Update Solo Polymorph (and Metamorph mimicking Polymorph/Mirai Legion):
  //    - Sector waves: 2.0s after flying into formation, magnetizes & infects up to 5 entities
  //      at once from Normal–Elite Tiers (tiers 1..3) and fires them 1 at a time every 0.6s
  //    - Challenge mode: solo Polymorph MUST be visibly on the field (never off-screen!) and
  //      only magnetizes visible on-screen Normal–Advanced targets
  //    - If nothing to grab for 6.0s while in formation, dives down like any regular ship!
  // -------------------------------------------------------------------------
  for (const poly of [...game.enemies]) {
    const isSoloPoly = poly.type === 'POLYMORPH' && !poly.miraiLegionId;
    const isMetaPoly = poly.type === 'METAMORPH' && poly.absorbedType === 'POLYMORPH' && !poly.miraiLegionId;
    if (!isSoloPoly && !isMetaPoly) continue;
    if (poly.magnetPulseTimer > 0) poly.magnetPulseTimer = Math.max(0, poly.magnetPulseTimer - dt);

    if (game.sandboxIdle || isEnemyInfected(game, poly) || (poly.fireDisabledTimer || 0) > 0) {
      poly.noGrabTimer = 0;
      continue;
    }
    if (poly.state === 'ENTERING' || poly.state === 'DIVING' || poly.state === 'RETURNING' || poly.state === 'BOUNCING') {
      poly.noGrabTimer = 0;
      continue;
    }

    // Challenge mode solo Polymorphs MUST be visibly on the field before ticking delay or magnetizing/infecting!
    if (game.isChallengeStage && isSoloPoly) {
      const visibleOnField =
        poly.x >= 22 &&
        poly.x <= LOGICAL_W - 22 &&
        poly.y >= 22 &&
        poly.y <= LOGICAL_H - 22;
      if (!visibleOnField) {
        poly.noGrabTimer = 0;
        continue;
      }
    }

    // Strict check: only magnetizes when out of Botnets (0 owned & 0 currently being pulled)
    const ownedCount = game.enemies.reduce((cnt, o) => (
      (o.selfOwnerId === poly.id || o.magnetByPolyId === poly.id) ? cnt + 1 : cnt
    ), 0);

    if (ownedCount > 0) {
      poly.noGrabTimer = 0;
      // In Challenges, the unified Challenge Turn Scheduler launches Botnets every 1-3s; in standard play, fire 1 every 0.6s!
      if (!game.isChallengeStage) {
        const myBots = game.enemies.filter(
          o => o.type === 'BOTNET' && o.selfOwnerId === poly.id && !isEnemyInfected(game, o)
        );
        const readyBots = myBots.filter(b => b.state === 'POLY_ORBIT' && !(b.fireDisabledTimer > 0));
        const anyLocking = myBots.some(b => b.state === 'BOTNET_LOCK');
        if (readyBots.length > 0 && !anyLocking) {
          const fireGap = (isMetaPoly && poly.absorbedType === 'MIRAI_LEGION') ? 1.05 : POLYMORPH_BOTNET_FIRE_INTERVAL;
          poly.botnetFireTimer = (poly.botnetFireTimer ?? fireGap) - dt;
          if (poly.botnetFireTimer <= 0) {
            const sorted = [...readyBots].sort((a, b) => (a.orbitBaseAngle || 0) - (b.orbitBaseAngle || 0));
            const cursor = poly.botnetLaunchCursor || 0;
            const chosen = sorted[cursor % sorted.length];
            const ok = startBotnetBlitz(game, chosen);
            if (ok) {
              poly.botnetLaunchCursor = cursor + 1;
              poly.botnetFireTimer = fireGap;
            } else {
              poly.botnetFireTimer = 0.25;
            }
          }
        }
      }
      continue;
    }

    // Sector waves: Normal–Elite Tiers (tiers 1..3); Challenge mode / Mirai Legion absorb: Normal–Advanced (tiers 1..2)
    const allowEliteTier = !game.isChallengeStage && (isSoloPoly || poly.absorbedType === 'POLYMORPH');
    const maxGrab = (isMetaPoly && poly.absorbedType === 'MIRAI_LEGION') ? 4 : POLYMORPH_MAX_BOTNETS;
    const eligible = findEligibleMiraiTargets(game, {
      maxTier: allowEliteTier ? 3 : 2,
      excludeId: poly.id
    })
      .sort((a, b) => Math.hypot(a.x - poly.x, a.y - poly.y) - Math.hypot(b.x - poly.x, b.y - poly.y))
      .slice(0, maxGrab);

    if (eligible.length === 0) {
      if ((poly.infectDelayTimer || 0) > 0) {
        poly.infectDelayTimer = Math.max(0, poly.infectDelayTimer - dt);
      }
      if (isSoloPoly && poly.state === 'FORMATION') {
        poly.noGrabTimer = (poly.noGrabTimer || 0) + dt;
        if (poly.noGrabTimer >= POLYMORPH_EMPTY_DIVE_DELAY && startDiveFn) {
          poly.noGrabTimer = 0;
          startDiveFn(game, poly);
        }
      }
      continue;
    }

    poly.noGrabTimer = 0;
    if ((poly.infectDelayTimer || 0) > 0) {
      poly.infectDelayTimer = Math.max(0, poly.infectDelayTimer - dt);
      continue;
    }

    poly.magnetPulseTimer = 1.2;
    poly.botnetFireTimer = (isMetaPoly && poly.absorbedType === 'MIRAI_LEGION') ? 1.05 : POLYMORPH_BOTNET_FIRE_INTERVAL;
    poly.botnetLaunchCursor = 0;
    const total = eligible.length;
    eligible.forEach((cand, idx) => {
      capturePreCorruptionSnapshot(game, cand);
      cand.magnetByPolyId = poly.id;
      cand.magnetByLegionId = null;
      cand.magnetT = 0;
      cand.magnetDur = 0.78 + (idx % 3) * 0.08;
      cand.magnetStartX = cand.x;
      cand.magnetStartY = cand.y;
      cand.orbitBaseAngle = (idx / total) * Math.PI * 2;
      cand.orbitRadius = 52;
      cand.state = 'MAGNETIZED';
      cand.angle = 0;
    });
    game.synth.playPolymorphMagnet();
    game.spawnPopup(
      poly.x,
      poly.y - 30,
      total === 1 ? 'CORRUPTING TARGET!' : `CORRUPTING ${total} UNITS!`,
      isMetaPoly ? COLORS.metamorphGold : MIRAI_PALETTES.SOLO.hexPoly,
      1.3
    );
  }

  // -------------------------------------------------------------------------
  // 3) Update Magnetized Entities + Botnet States (Lock / Blitz / Return / Orbit / Legion / Challenge)
  // -------------------------------------------------------------------------
  for (const e of [...game.enemies]) {
    if (game.enemies.indexOf(e) < 0) continue;
    const spdMult = e.speedBuffed ? 1.3 : 1.0;

    // 3a) Entities currently being magnetized & corrupted by a Solo Polymorph OR Mirai Legion
    if (e.state === 'MAGNETIZED') {
      const poly = game.enemies.find(o => o.id === e.magnetByPolyId);
      const leg = e.magnetByLegionId && game.miraiLegions ? game.miraiLegions.get(e.magnetByLegionId) : null;
      if (!poly || isEnemyInfected(game, poly) || (e.magnetByLegionId && !leg)) {
        const pushSrc = poly ? { x: poly.x, y: poly.y } : (leg ? { x: leg.x, y: leg.y } : null);
        restoreCorruptedEntity(game, e, pushSrc);
        continue;
      }
      e.magnetT = (e.magnetT || 0) + dt / Math.max(0.2, e.magnetDur || 0.8);
      const u = clamp(e.magnetT, 0, 1);
      const ease = u * u * (3 - 2 * u);
      let tx;
      let ty;
      if (leg && e.magnetTargetSlot) {
        const pos = getLegionSlotPosition(leg, e.magnetTargetSlot, playerX);
        tx = pos.x;
        ty = pos.y;
      } else {
        const ang = (e.orbitBaseAngle || 0) + (game.formationClock || 0) * 1.35;
        const r = e.orbitRadius || 50;
        tx = clamp(poly.x + Math.cos(ang) * r, 24, LOGICAL_W - 24);
        ty = clamp(poly.y + Math.sin(ang) * r * 0.82, 46, LOGICAL_H - 150);
      }
      e.x = lerp(e.magnetStartX, tx, ease);
      e.y = lerp(e.magnetStartY, ty, ease);

      if (u >= 1) {
        if (leg && e.magnetTargetSlot) {
          // Corrupt into Mirai Legion Botnet replacement (4 HP Offense / 6 HP Defense!)
          const arch = leg.archetype;
          const botHp = arch === 'DEFENSE' ? MIRAI_LEGION_DEFENSE_BOTNET_HP : MIRAI_LEGION_OFFENSE_BOTNET_HP;
          const pal = arch === 'DEFENSE' ? MIRAI_PALETTES.DEFENSE : MIRAI_PALETTES.OFFENSE;
          e.type = 'BOTNET';
          e.isEnforcer = false;
          e.isElite = false;
          e.isMaster = false;
          e.isCentoid = false;
          e.maxHp = botHp;
          e.hp = botHp;
          e.hitRadius = 15;
          e.ptsForm = 90;
          e.ptsDive = 180;
          e.miraiLegionId = leg.id;
          e.miraiArchetype = arch;
          e.miraiSlotIdx = e.magnetTargetSlotIdx;
          e.miraiSlot = e.magnetTargetSlot;
          e.selfOwnerId = null;
          e.magnetByPolyId = null;
          e.magnetByLegionId = null;
          e.magnetTargetSlot = null;
          e.corruptedFrom = null;
          e.state = 'MIRAI_FORMATION';
          e.blitzTrail = [];
          e.angle = 0;
          game.spawnDeleteBurst(e.x, e.y, pal.hexBot, 8, 120);
        } else {
          // Corrupt into Palette-A self-equipped Solo Botnet (keeps e.corruptedFrom so shooting Polymorph restores it!)
          e.type = 'BOTNET';
          e.isEnforcer = false;
          e.isElite = false;
          e.isMaster = false;
          e.isCentoid = false;
          e.maxHp = BOTNET_HP;
          e.hp = BOTNET_HP;
          e.hitRadius = 15;
          e.ptsForm = 90;
          e.ptsDive = 180;
          e.miraiLegionId = null;
          e.miraiArchetype = 'SOLO';
          e.selfOwnerId = poly.id;
          e.magnetByPolyId = null;
          e.state = 'POLY_ORBIT';
          e.blitzCooldown = 1.6 + Math.random() * 1.4;
          e.blitzTrail = [];
          game.spawnDeleteBurst(e.x, e.y, MIRAI_PALETTES.SOLO.hexBot, 7, 110);
        }
      }
      continue;
    }

    if (e.type !== 'BOTNET') continue;

    // Challenge 6s rejoin timer ticks whenever Botnet has rejoined after a blitz
    if (e.challengeRejoinActive && !game.sandboxIdle) {
      e.challengeRejoinTimer = Math.max(0, (e.challengeRejoinTimer || 0) - dt);
      if (e.challengeRejoinTimer <= 0 && e.state !== 'BOTNET_BLITZ' && e.state !== 'BOTNET_LOCK') {
        e.state = 'BOTNET_CHALLENGE_EXIT';
      }
    }

    if (e.state === 'MIRAI_FORMATION') {
      const leg = e.miraiLegionId ? game.miraiLegions.get(e.miraiLegionId) : null;
      if (!leg) {
        e.state = 'FORMATION';
      } else if (!(game.sandboxDrag && game.sandboxDrag.ref === e)) {
        const pos = getEffectiveLegionBotPosition(game, leg, e, playerX);
        if (leg.emergencyShieldActive) {
          // Rapidly glide remaining Botnets frontward into tight shield arc!
          const k = 1 - Math.exp(-14 * dt);
          e.x = lerp(e.x, pos.x, k);
          e.y = lerp(e.y, pos.y, k);
        } else {
          e.x = pos.x;
          e.y = pos.y;
        }
        e.homeX = pos.x;
        e.homeY = pos.y;
        e.angle = 0;
      }
    } else if (e.state === 'POLY_ORBIT') {
      const owner = game.enemies.find(o => o.id === e.selfOwnerId);
      if (!owner) {
        restoreCorruptedEntity(game, e, { x: e.homeX || LOGICAL_W * 0.5, y: e.homeY || 140 });
      } else {
        const ang = (e.orbitBaseAngle || 0) + (game.formationClock || 0) * 1.35;
        const r = e.orbitRadius || 50;
        e.x = clamp(owner.x + Math.cos(ang) * r, 24, LOGICAL_W - 24);
        e.y = clamp(owner.y + Math.sin(ang) * r * 0.82, 46, LOGICAL_H - 150);
        e.homeX = e.x;
        e.homeY = e.y;
        e.angle = 0;
      }
    } else if (e.state === 'BOTNET_LOCK') {
      if (isEnemyInfected(game, e) || (e.fireDisabledTimer || 0) > 0 || isBotnetLockedTargetInvalid(game, e)) {
        e.angle = 0;
        e.blitzLockTargetRef = null;
        e.blitzLockTargetKind = null;
        if (e.blitzPrevState === 'CHALLENGE' || e.blitzPrevState === 'CHALLENGE_EXTRA' || e.blitzPrevState === 'BOTNET_CHALLENGE_PATROL') {
          if (e.blitzPrevState !== 'BOTNET_CHALLENGE_PATROL') e.challengeBlitzUsed = false;
          e.state = e.blitzPrevState;
        } else {
          e.state = e.miraiLegionId ? 'MIRAI_FORMATION' : (e.selfOwnerId ? 'POLY_ORBIT' : 'FORMATION');
        }
        continue;
      }
      e.blitzLockTimer -= dt;
      if (e.blitzLockTimer <= 0) {
        e.state = 'BOTNET_BLITZ';
        e.blitzTrail = [];
        if (!e._quietBlitzSfx) game.synth.playBotnetBlitz();
        e._quietBlitzSfx = false;
      }
    } else if (e.state === 'BOTNET_BLITZ') {
      if (isEnemyInfected(game, e)) {
        e.blitzTrail = [];
        e.angle = 0;
        e.state = e.miraiLegionId ? 'MIRAI_FORMATION' : (e.selfOwnerId ? 'POLY_ORBIT' : 'FORMATION');
        continue;
      }
      e.blitzTrail = e.blitzTrail || [];
      e.blitzTrail.push({ x: e.x, y: e.y, angle: e.angle });
      if (e.blitzTrail.length > 6) e.blitzTrail.shift();

      e.x += e.blitzVx * spdMult * dt;
      e.y += e.blitzVy * spdMult * dt;

      // Wrap off-screen cleanly from the top — explicitly DOES NOT count as a re-entry!
      if (e.x < -34 || e.x > LOGICAL_W + 34 || e.y < -38 || e.y > LOGICAL_H + 38) {
        // Restore original formation slot when a displaced solo Botnet re-enters after blitzing!
        if (!e.miraiLegionId && !e.selfOwnerId && Number.isFinite(e.origHomeX) && Number.isFinite(e.origHomeY)) {
          e.homeX = e.origHomeX;
          e.homeY = e.origHomeY;
          e.origHomeX = null;
          e.origHomeY = null;
        }
        const anchor = getBotnetReturnAnchor(game, e);
        e.x = anchor.x;
        e.y = -24;
        e.angle = 0;
        e.blitzTrail = [];
        if (e.isChallengeBotnet && !e.challengeRejoinActive) {
          e.challengeRejoinActive = true;
          e.challengeRejoinTimer = BOTNET_CHALLENGE_REJOIN_DUR; // 6.0s rejoin timer!
          e.rejoinX = clamp(anchor.x, 54, LOGICAL_W - 54);
          e.rejoinY = 108 + Math.random() * 96;
        }
        e.state = 'BOTNET_RETURN';
      }
    } else if (e.state === 'BOTNET_RICOCHET') {
      // Moved & collision-tested inside updateDeflectedProjectiles(); smoothly hand back to BOTNET_RETURN when finished
      if (e.ricochetDone) {
        e.ricochetDone = false;
        e.angle = 0;
        e.blitzTrail = [];
        if (!e.ricochetHitMid) {
          if (!e.miraiLegionId && !e.selfOwnerId && Number.isFinite(e.origHomeX) && Number.isFinite(e.origHomeY)) {
            e.homeX = e.origHomeX;
            e.homeY = e.origHomeY;
            e.origHomeX = null;
            e.origHomeY = null;
          }
          const anchor = getBotnetReturnAnchor(game, e);
          e.x = anchor.x;
          e.y = -24;
        }
        e.ricochetHitMid = false;
        e.state = 'BOTNET_RETURN';
      }
    } else if (e.state === 'BOTNET_RETURN') {
      const anchor = getBotnetReturnAnchor(game, e);
      const dx = anchor.x - e.x;
      const dy = anchor.y - e.y;
      const dist = Math.hypot(dx, dy);
      const step = 285 * spdMult * dt;
      if (dist <= step) {
        e.x = anchor.x;
        e.y = anchor.y;
        e.angle = 0;
        if (e.miraiLegionId && game.miraiLegions.has(e.miraiLegionId)) {
          e.state = 'MIRAI_FORMATION';
        } else if (e.selfOwnerId && game.enemies.some(o => o.id === e.selfOwnerId)) {
          e.state = 'POLY_ORBIT';
        } else if (e.challengeRejoinActive) {
          e.state = e.challengeRejoinTimer <= 0 ? 'BOTNET_CHALLENGE_EXIT' : 'BOTNET_CHALLENGE_PATROL';
          e.blitzCooldown = BOTNET_POST_ENTRY_MIN_DELAY +
            Math.random() * (BOTNET_POST_ENTRY_MAX_DELAY - BOTNET_POST_ENTRY_MIN_DELAY);
        } else {
          e.state = 'FORMATION';
          e.blitzCooldown = BOTNET_POST_ENTRY_MIN_DELAY +
            Math.random() * (BOTNET_POST_ENTRY_MAX_DELAY - BOTNET_POST_ENTRY_MIN_DELAY);
        }
      } else {
        e.x += (dx / dist) * step;
        e.y += (dy / dist) * step;
      }
    } else if (e.state === 'BOTNET_CHALLENGE_PATROL') {
      const t = game.formationClock || 0;
      e.x = clamp((e.rejoinX || e.homeX) + Math.sin(t * 2.4 + (e.animPhase || 0)) * 34, 30, LOGICAL_W - 30);
      e.y = clamp((e.rejoinY || 140) + Math.cos(t * 1.8 + (e.animPhase || 0)) * 14, 58, 260);
      e.angle = 0;
      // Blitz launches are strictly turn-scheduled (1-3s) by the Challenge Botnet Turn Scheduler below!
    } else if (e.state === 'BOTNET_CHALLENGE_EXIT') {
      e.y -= 230 * dt;
      if (e.y < -38) {
        const rmIdx = game.enemies.indexOf(e);
        if (rmIdx >= 0) game.enemies.splice(rmIdx, 1);
      }
    } else if (e.state === 'FORMATION' && !game.isChallengeStage && !game.sandboxIdle && !isEnemyInfected(game, e)) {
      // Solo wave Botnets wait 2-4s after flying into formation before locking on & blitzing!
      if (e.blitzCooldown === undefined) {
        e.blitzCooldown = BOTNET_POST_ENTRY_MIN_DELAY +
          Math.random() * (BOTNET_POST_ENTRY_MAX_DELAY - BOTNET_POST_ENTRY_MIN_DELAY);
      }
      e.blitzCooldown -= dt;
      if (e.blitzCooldown <= 0) {
        const ok = startBotnetBlitz(game, e);
        e.blitzCooldown = ok
          ? (BOTNET_POST_ENTRY_MIN_DELAY + Math.random() * (BOTNET_POST_ENTRY_MAX_DELAY - BOTNET_POST_ENTRY_MIN_DELAY))
          : 0.35;
      }
    }
  }

  // -------------------------------------------------------------------------
  // 3b) Challenge Staggered Botnet Turn Scheduler:
  //     All present Botnets in Challenges NEVER blitz at the same time —
  //     they take strict round-robin turns blitzing every 1-3 seconds!
  // -------------------------------------------------------------------------
  if (game.isChallengeStage && !game.sandboxIdle && !inTransition) {
    const anyLocking = game.enemies.some(o => o.type === 'BOTNET' && o.state === 'BOTNET_LOCK');
    const anyChallengeBots = game.enemies.some(o => o.type === 'BOTNET');
    if (anyChallengeBots && !anyLocking) {
      if (game.challengeBotnetBlitzTimer === undefined) {
        game.challengeBotnetBlitzTimer = CHALLENGE_BOTNET_BLITZ_MIN +
          Math.random() * (CHALLENGE_BOTNET_BLITZ_MAX - CHALLENGE_BOTNET_BLITZ_MIN);
      }
      game.challengeBotnetBlitzTimer = Math.max(0, game.challengeBotnetBlitzTimer - dt);
      if (game.challengeBotnetBlitzTimer <= 0) {
        const readyChallengeBots = game.enemies.filter((b) => {
          if (b.type !== 'BOTNET') return false;
          if (isEnemyInfected(game, b) || (b.fireDisabledTimer || 0) > 0) return false;
          if (b.x <= 26 || b.x >= LOGICAL_W - 26 || b.y <= 40 || b.y >= 360) return false;

          if (b.state === 'CHALLENGE') {
            return !b.challengeBlitzUsed && (b.pathT || 0) >= 0.14 && (b.pathT || 0) <= 0.82;
          }
          if (b.state === 'CHALLENGE_EXTRA') {
            return !b.challengeBlitzUsed && b.extraData && (b.extraData.clock || 0) >= 0.80;
          }
          if (b.state === 'BOTNET_CHALLENGE_PATROL') {
            return (b.challengeRejoinTimer || 0) > 1.0;
          }
          if (b.state === 'MIRAI_FORMATION') {
            const leg = b.miraiLegionId && game.miraiLegions ? game.miraiLegions.get(b.miraiLegionId) : null;
            if (!leg || leg.entering || leg.exiting || (leg.blitzTimer || 0) > 0) return false;
            const core = game.enemies.find(o => o.id === leg.polyId);
            return !!(core && !isEnemyInfected(game, core) && !(core.fireDisabledTimer > 0));
          }
          if (b.state === 'POLY_ORBIT') {
            const owner = game.enemies.find(o => o.id === b.selfOwnerId);
            return !!(owner && !isEnemyInfected(game, owner) && !(owner.fireDisabledTimer > 0));
          }
          return false;
        });

        if (readyChallengeBots.length > 0) {
          readyChallengeBots.sort((a, b) => {
            const ta = a.lastChallengeBlitzAt || 0;
            const tb = b.lastChallengeBlitzAt || 0;
            if (ta !== tb) return ta - tb;
            return a.id - b.id;
          });
          const chosen = readyChallengeBots[0];
          const ok = startBotnetBlitz(game, chosen);
          if (ok) {
            chosen.lastChallengeBlitzAt = (game.clock || 0) + 0.001;
            game.challengeBotnetBlitzTimer = CHALLENGE_BOTNET_BLITZ_MIN +
              Math.random() * (CHALLENGE_BOTNET_BLITZ_MAX - CHALLENGE_BOTNET_BLITZ_MIN);
          } else {
            game.challengeBotnetBlitzTimer = 0.25;
          }
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // 4) Update Zero-Day Infected Enemies (4s duration; fire 0.5x spd / 0.5x dmg ally virus shots)
  // -------------------------------------------------------------------------
  for (const e of game.enemies) {
    e._drawInfected = false;
  }

  for (const e of [...game.enemies]) {
    if (game.enemies.indexOf(e) < 0) continue;
    if ((e.infectedTimer || 0) <= 0) continue;

    if (!inTransition) {
      e.infectedTimer = Math.max(0, e.infectedTimer - dt);
    }
    if (e.infectedTimer <= 0) {
      e.infectedTimer = 0;
      continue;
    }

    e._drawInfected = true;
    // Mirror glitch aura visually along Centoid segments, while ONLY the head fires virus bullets!
    if (e.isCentoid && e.isCentoidHead) {
      for (const seg of game.enemies) {
        if (seg.isCentoid && seg.centoidChainId === e.centoidChainId) {
          seg._drawInfected = true;
        }
      }
    }

    // Only heads fire for Centoids; every other infected enemy fires converted virus bullets!
    if (e.isCentoid && !e.isCentoidHead) continue;
    if (game.sandboxIdle) continue;

    e.infectedFireCooldown = (e.infectedFireCooldown ?? 0.35) - dt;
    if (e.infectedFireCooldown <= 0) {
      e.infectedFireCooldown = 0.44;
      const myTier = getEnemyRankTier(e);
      let bestTarget = null;
      let bestScore = Infinity;

      for (const cand of game.enemies) {
        if (cand === e) continue;
        if (e.isCentoid && cand.isCentoid && cand.centoidChainId === e.centoidChainId) continue;
        if (cand.isCentoid && !cand.isCentoidHead) continue; // Aim for Centoid heads cleanly
        const d = Math.hypot(cand.x - e.x, cand.y - e.y);
        const alreadyInf = isEnemyInfected(game, cand);
        // No tier restrictions: strongly prioritize ANY non-infected target (including Masters!)
        const score = d + (alreadyInf ? 520 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestTarget = cand;
        }
      }

      if (bestTarget) {
        const ang = Math.atan2(bestTarget.y - e.y, bestTarget.x - e.x);
        game.virusBullets.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * ZERO_DAY_BULLET_SPEED,
          vy: Math.sin(ang) * ZERO_DAY_BULLET_SPEED,
          dmg: ZERO_DAY_BULLET_DMG,
          sourceId: e.id,
          sourceChainId: e.isCentoid ? e.centoidChainId : null,
          sourceTier: myTier,
          life: 2.2
        });
        game.synth.playLaser(true);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 5) Update Zero-Day Payload Bolts (auto-fired after 4s charge)
  // -------------------------------------------------------------------------
  for (let i = game.zeroDayBolts.length - 1; i >= 0; i--) {
    const bolt = game.zeroDayBolts[i];
    bolt.trail.push({ x: bolt.x, y: bolt.y });
    if (bolt.trail.length > 8) bolt.trail.shift();
    bolt.y += bolt.vy * dt;

    const bsHitBolt = hitTestSentryByteShield(game, bolt.x, bolt.y, bolt.radius);
    if (bsHitBolt) {
      game.zeroDayBolts.splice(i, 1);
      game.shotsHit++;
      damageSentryByteShield(game, bsHitBolt, 2.0, bolt.x, bolt.y, false);
      game.spawnDeleteBurst(bolt.x, bolt.y, COLORS.payloadMagenta, 8, 125, 'PLAYER');
      game.spawnPopup(bolt.x, Math.max(46, bolt.y - 24), 'BLOCKED BY BYTESHIELD!', COLORS.forcefieldIce, 1.2);
      const zd = game.zeroDayState;
      if (game.zeroDayBolts.length === 0 && zd && zd.phase === 'FIRED') {
        removePowerupSlot(game, 'PAYLOAD', true);
      }
      if (game.updateStatusPills) game.updateStatusPills();
      continue;
    }

    let hitEnemy = null;
    for (const e of game.enemies) {
      if (Math.hypot(e.x - bolt.x, e.y - bolt.y) <= bolt.radius + (e.hitRadius || 16)) {
        hitEnemy = e;
        break;
      }
    }

    if (hitEnemy) {
      game.zeroDayBolts.splice(i, 1);
      game.shotsHit++;
      const blastX = hitEnemy.x;
      const blastY = hitEnemy.y;
      // Non-circular Fractured Glitch Explosion AoE as big as Lightning Cannon AoE (56px)!
      if (game.spawnGlitchBlast) {
        game.spawnGlitchBlast(blastX, blastY, ZERO_DAY_AOE_RADIUS, 'ZERO_DAY_CANNON');
      }
      game.synth.playZeroDayInfect();

      // Infect direct hit + all enemies inside the 56px Glitch AoE (no tier limit, max 10 infected!)
      let infectedAny = tryInfectEnemy(game, hitEnemy, 4, true, { allowRefresh: true, silent: true });
      let aoeHits = infectedAny ? 1 : 0;
      for (const cand of [...game.enemies]) {
        if (cand === hitEnemy || game.enemies.indexOf(cand) < 0) continue;
        if (cand.isCentoid && !cand.isCentoidHead) continue;
        if (Math.hypot(cand.x - blastX, cand.y - blastY) <= ZERO_DAY_AOE_RADIUS + (cand.hitRadius || 16)) {
          if (tryInfectEnemy(game, cand, 4, true, { allowRefresh: true, silent: true })) {
            infectedAny = true;
            aoeHits++;
          }
        }
      }

      if (infectedAny) {
        // Activate 16.0s Aurex 1.5x Damage Bonus + Zero-Day Bullets!
        const zd = game.zeroDayState;
        if (zd) {
          zd.phase = 'BONUS';
          zd.bonusTimer = ZERO_DAY_BONUS_DUR;
          zd.bonusMax = ZERO_DAY_BONUS_DUR;
          game.powerup.slots.PAYLOAD = POWERUP_MAX_ENERGY;
        }
        game.shake = Math.max(game.shake, 0.2);
        game.spawnPopup(
          blastX,
          Math.max(46, blastY - 26),
          aoeHits > 1 ? `GLITCH AOE x${aoeHits}!` : 'ZERO-DAY INFECT!',
          COLORS.payloadMagenta,
          1.25
        );
        game.spawnPopup(
          game.player ? game.player.x : blastX,
          (game.player ? game.player.y : blastY) - 38,
          `ZERO-DAY // ${ZERO_DAY_BONUS_DMG_MULT}x DMG (${Math.round(ZERO_DAY_BONUS_DUR)}s)`,
          COLORS.payloadTeal,
          1.5
        );
      } else {
        game.spawnDeleteBurst(blastX, blastY, COLORS.payloadMagenta, 8, 115, 'PLAYER');
        game.spawnPopup(blastX, blastY - 24, `MAX ${ZERO_DAY_MAX_INFECTED} INFECTED`, COLORS.payloadMagenta, 1.25);
        removePowerupSlot(game, 'PAYLOAD', true);
      }
      if (game.updateStatusPills) game.updateStatusPills();
      continue;
    }

    if (bolt.y < -30) {
      // Missed! Shot is wasted, no damage bonus!
      game.zeroDayBolts.splice(i, 1);
      const zd = game.zeroDayState;
      if (game.zeroDayBolts.length === 0 && zd && zd.phase === 'FIRED') {
        game.spawnPopup(
          game.player ? game.player.x : LOGICAL_W * 0.5,
          (game.player ? game.player.y : 520) - 34,
          'ZERO-DAY MISSED!',
          COLORS.payloadMagenta,
          1.35
        );
        removePowerupSlot(game, 'PAYLOAD', true);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 6) Update Converted Player Virus Bullets (0.5x speed, 0.5x dmg, spreads infection!)
  // -------------------------------------------------------------------------
  for (let i = game.virusBullets.length - 1; i >= 0; i--) {
    const vb = game.virusBullets[i];
    vb.x += vb.vx * dt;
    vb.y += vb.vy * dt;
    vb.life -= dt;
    if (vb.life <= 0 || vb.x < -24 || vb.x > LOGICAL_W + 24 || vb.y < -24 || vb.y > LOGICAL_H + 24) {
      game.virusBullets.splice(i, 1);
      continue;
    }

    let hit = false;
    for (const target of [...game.enemies]) {
      if (target.id === vb.sourceId) continue;
      if (vb.sourceChainId && target.isCentoid && target.centoidChainId === vb.sourceChainId) continue;
      const ei = game.enemies.indexOf(target);
      if (ei < 0) continue;
      if (Math.hypot(target.x - vb.x, target.y - vb.y) <= (target.hitRadius || 16) + 5) {
        hit = true;
        if (damageEnemyFn) {
          damageEnemyFn(game, ei, vb.dmg, vb.x, vb.y, COLORS.payloadTeal, false, { fromVirusBullet: true, source: 'PAYLOAD' });
        }
        // If target survived the 0.5 dmg hit, spread virus to ANY tier (max 10 infected),
        // or 5% chance to restart the 8s timer if target is already infected!
        if (game.enemies.indexOf(target) >= 0) {
          if (isEnemyInfected(game, target)) {
            if (Math.random() < ZERO_DAY_BULLET_INFECT_CHANCE) {
              tryInfectEnemy(game, target, 4, false, { allowRefresh: true, silent: true });
            }
          } else {
            tryInfectEnemy(game, target, 4, false);
          }
        }
        break;
      }
    }
    if (hit) {
      game.virusBullets.splice(i, 1);
    }
  }
}

export function fireZeroDayBolt(game) {
  const p = game.player;
  if (!p || !p.alive || p.capturedById) return;
  if (!game.zeroDayBolts) game.zeroDayBolts = [];
  game.zeroDayBolts.push({
    x: p.x,
    y: p.y - 20,
    vy: -ZERO_DAY_SHOT_SPEED,
    radius: 13,
    trail: []
  });
  game.shotsFired++;
  game.shake = Math.max(game.shake, 0.14);
  game.synth.playZeroDayFire();
  game.spawnDeleteBurst(p.x, p.y - 18, COLORS.payloadMagenta, 10, 145, 'PLAYER');
  game.spawnDeleteBurst(p.x, p.y - 18, COLORS.payloadTeal, 6, 115, 'PLAYER');
  game.spawnPopup(p.x, p.y - 36, 'ZERO-DAY FIRED!', COLORS.payloadMagenta, 1.1);
}
