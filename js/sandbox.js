/* =========================================================================
   TRAINING / SANDBOX ARENA & TRAINING ROUNDS CONTROLLER
   ========================================================================= */

import { COLORS, CUSTOM_FORMATION_MAX_SAVES, DESIGNER_COST_AVG_MAX, DESIGNER_COST_BASELINE, DESIGNER_MASTER_SOFT_WARN, HARD_FIELD_DEBUFF_DUR, LOGICAL_H, LOGICAL_W, MAX_ACTIVE_POWERUPS, MAX_READY_SLOTS, PLAYER_DEFAULT_Y, PLAYER_MIN_Y, PRISM_SHIELD_HP } from './config.js';
import { clamp } from './utils.js';
import {
  clearActivePowerup,
  collectCapsule,
  getPausedPowerups,
  getReadyDistinctTypes,
  hasPowerup,
  queueReadyPowerup,
  removePowerupSlot,
  resetPlasmaRingState,
  resetPulseBeaconState,
  resetZeroDayState,
  spawnCapsule,
  syncBitRenderDualTransition
} from './powerups.js';
import {
  BASE_FORMATION_STYLES,
  BIT_BUG_FORMATIONS,
  BREACH_FORMATIONS,
  CENTOID_FORMATIONS,
  CENTOPHAGE_FORMATIONS,
  ENTRY_PATTERNS,
  EXTRA_ROUND_MODES,
  GHOST_FORMATIONS,
  MALWARE_SYNDICATE_FORMATIONS,
  METAMORPH_FORMATIONS,
  MIRAI_FORMATIONS,
  PULSAR_FORMATIONS,
  SENTRY_FORMATIONS,
  SWAY_MODES,
  VANGUARD_FORMATIONS,
  WRAITH_FORMATIONS,
  beginChallengeStage,
  beginSector,
  buildStandardWaveQueue,
  spawnDirectEnemy,
  startChallengeExtraRound
} from './enemies.js';
import {
  DESIGNER_MAX_X,
  DESIGNER_MAX_Y,
  DESIGNER_MIN_X,
  DESIGNER_MIN_Y,
  DESIGNER_SNAP_STEPS,
  captureArenaFormation,
  deleteCustomFormation,
  deployCustomFormation,
  deployDesignerEnemy,
  eraseEntityAt,
  evaluateFormationCost,
  getDesignerUnitMeta,
  getSavedFormationById,
  loadSavedFormations,
  parseFormationImport,
  saveCustomFormation,
  serializeFormationDesign,
  snapAllArenaEntities,
  snapDesignerPoint,
  summarizeFormationUnits
} from './formation_designer.js';
import { getLegionSlotPosition } from './mirai.js';
import { isGaugeBurnActive, resetForceQuitState } from './ghost_bitbug.js';
import { resetWingBladesState, syncWingBladesDualTransition } from './wraith_razor.js';
import { hideAllOverlays, openModal, resetInputs, updateHUD, updateStatusPills } from './ui.js';
import { getAurexSkinMeta, getEnemySkinMeta } from './skins.js';

export const SANDBOX_ENEMIES = [
  { id: 'DRONE', label: 'DRONE', cls: 'sbx-c-cyan' },
  { id: 'INTERCEPTOR', label: 'INTERCEPTOR', cls: 'sbx-c-gold' },
  { id: 'SPOOF', label: 'SPOOF', cls: 'sbx-c-spoof' },
  { id: 'BOTNET', label: 'BOTNET', cls: 'sbx-c-payload' },
  { id: 'V1_ENFORCER', label: 'V1 ENFORCER', cls: 'sbx-c-amber' },
  { id: 'LANCER', label: 'LANCER', cls: 'sbx-c-lancer' },
  { id: 'CENTOID', label: 'CENTOID', cls: 'sbx-c-green' },
  { id: 'FLUX_ENFORCER', label: 'ELITE FLUX', cls: 'sbx-c-cyan' },
  { id: 'NULL_ENFORCER', label: 'ELITE NULL', cls: 'sbx-c-red' },
  { id: 'POLYMORPH', label: 'POLYMORPH', cls: 'sbx-c-payload' },
  { id: 'BIT_BUG', label: 'BIT BUG', cls: 'sbx-c-cipher' },
  { id: 'WRAITH', label: 'WRAITH', cls: 'sbx-c-razor' },
  { id: 'SENTRY', label: 'SENTRY', cls: 'sbx-c-sentry' },
  { id: 'ALPHA_CENTOID', label: 'SUPER CENTOID', cls: 'sbx-c-pink' },
  { id: 'PULSAR', label: 'PULSAR', cls: 'sbx-c-yellow' },
  { id: 'GHOST_PROCESS', label: 'GHOST PROCESS', cls: 'sbx-c-ghost' },
  { id: 'MASTER_FLUX_ENFORCER', label: 'MASTER FLUX', cls: 'sbx-c-cyan' },
  { id: 'MASTER_NULL_ENFORCER', label: 'MASTER NULL', cls: 'sbx-c-red' },
  { id: 'CENTOPHAGE', label: 'CENTOPHAGE', cls: 'sbx-c-acid' },
  { id: 'MIRAI_LEGION_OFFENSE', label: 'MIRAI OFFENSE', cls: 'sbx-c-mirai-off' },
  { id: 'MIRAI_LEGION_DEFENSE', label: 'MIRAI DEFENSE', cls: 'sbx-c-mirai-def' },
  { id: 'METAMORPH', label: 'METAMORPH', cls: 'sbx-c-metamorph' }
];

export const SANDBOX_CAPSULES = [
  { id: 'CYAN', label: 'HOMING', cls: 'sbx-c-cyan' },
  { id: 'RED', label: 'LASER', cls: 'sbx-c-red' },
  { id: 'PURPLE', label: 'ARC WAVE', cls: 'sbx-c-purple' },
  { id: 'CIPHER', label: 'BIT RENDER', cls: 'sbx-c-cipher' },
  { id: 'RAZOR', label: 'WING BLADES', cls: 'sbx-c-razor' },
  { id: 'YELLOW', label: 'LIGHTNING', cls: 'sbx-c-yellow' },
  { id: 'CLONE', label: 'CLONES', cls: 'sbx-c-clone' },
  { id: 'PLASMA', label: 'PLASMA', cls: 'sbx-c-plasma' },
  { id: 'PAYLOAD', label: 'ZERO-DAY', cls: 'sbx-c-payload' },
  { id: 'FORCEFIELD', label: 'FORCEFIELD', cls: 'sbx-c-forcefield' },
  { id: 'BEACON', label: 'BEACON', cls: 'sbx-c-beacon' },
  { id: 'PURGE', label: 'FORCE QUIT', cls: 'sbx-c-ghost' }
];

// Extensible registry of Field Buffs / Debuffs for Sandbox toggling
export const SANDBOX_FIELD_EFFECTS = [
  { id: 'CYAN', label: 'FLUX FIELD', sub: '1.5x SLOW', kind: 'DEBUFF', dur: HARD_FIELD_DEBUFF_DUR, cls: 'sbx-c-cyan' },
  { id: 'RED', label: 'NULL FIELD', sub: '0.33x DMG', kind: 'DEBUFF', dur: HARD_FIELD_DEBUFF_DUR, cls: 'sbx-c-red' }
];

function getFormationTierPreset(style) {
  const s = String(style || '');
  if (s.startsWith('CUSTOM:')) {
    return { fixedRoster: true, defaultSec: null, defaultHard: null, hint: 'FIXED UNITS • ONLY CHANGES SECTOR DIFFICULTY' };
  }
  if (MALWARE_SYNDICATE_FORMATIONS.includes(s)) {
    return { fixedRoster: true, defaultSec: 9, defaultHard: true, hint: 'FIXED UNITS (HARD / W4) • ONLY CHANGES DIFFICULTY' };
  }
  if (s === 'PHAGE_OVERFLOW') {
    return { fixedRoster: true, defaultSec: 8, defaultHard: false, hint: 'FIXED UNITS (SEC 08+ W4 / HARD) • ONLY CHANGES DIFFICULTY' };
  }
  if (GHOST_FORMATIONS.includes(s)) {
    return { fixedRoster: false, defaultSec: 10, defaultHard: false, hint: 'DEFAULT: SEC 10+ / HARD • SWAPS ENABLED IN LIVE WAVES' };
  }
  if (METAMORPH_FORMATIONS.includes(s)) {
    return { fixedRoster: false, defaultSec: 9, defaultHard: false, hint: 'DEFAULT: SEC 09 • SETS TOP ENFORCERS & DIFFICULTY' };
  }
  if (CENTOPHAGE_FORMATIONS.includes(s)) {
    return { fixedRoster: false, defaultSec: 8, defaultHard: false, hint: 'DEFAULT: SEC 08 • SETS TOP ENFORCERS & DIFFICULTY' };
  }
  if (PULSAR_FORMATIONS.includes(s)) {
    return { fixedRoster: false, defaultSec: 7, defaultHard: false, hint: 'DEFAULT: SEC 07 • SETS TOP ENFORCERS & DIFFICULTY' };
  }
  if (SENTRY_FORMATIONS.includes(s)) {
    return { fixedRoster: false, defaultSec: 6, defaultHard: false, hint: 'DEFAULT: SEC 06 • SETS TOP ENFORCERS & DIFFICULTY' };
  }
  if (WRAITH_FORMATIONS.includes(s)) {
    return { fixedRoster: false, defaultSec: 5, defaultHard: false, hint: 'DEFAULT: SEC 05+ / HARD • SWAPS ENABLED IN LIVE WAVES' };
  }
  if (MIRAI_FORMATIONS.includes(s)) {
    return { fixedRoster: false, defaultSec: 5, defaultHard: false, hint: 'DEFAULT: SEC 05 • SETS TOP ENFORCERS & DIFFICULTY' };
  }
  if (VANGUARD_FORMATIONS.includes(s)) {
    return { fixedRoster: false, defaultSec: 1, defaultHard: false, hint: s === 'MIRAGE_SWEEP' ? 'DEFAULT: SEC 01 W2+ • SPOOF DECOY FORMATION' : 'DEFAULT: SEC 01 W3+ • LANCER SIEGE FORMATION' };
  }
  if (CENTOID_FORMATIONS.includes(s)) {
    return { fixedRoster: false, defaultSec: 4, defaultHard: false, hint: 'DEFAULT: SEC 04 • SEC 07+ UPGRADES SUPER CENTOID' };
  }
  if (s === 'SWARM_LOCKDOWN') {
    return { fixedRoster: false, defaultSec: 10, defaultHard: false, hint: 'BIT BUG FORM (SEC 10+ / HARD) • SWAPS ENABLED IN LIVE WAVES' };
  }
  if (BIT_BUG_FORMATIONS.includes(s)) {
    return { fixedRoster: false, defaultSec: 4, defaultHard: false, hint: 'DEFAULT: SEC 04+ / HARD • SWAPS ENABLED IN LIVE WAVES' };
  }
  if (BREACH_FORMATIONS.includes(s)) {
    return { fixedRoster: false, defaultSec: 3, defaultHard: false, hint: 'DEFAULT: SEC 03 • SETS TOP ENFORCERS & DIFFICULTY' };
  }
  return { fixedRoster: false, defaultSec: null, defaultHard: null, hint: 'SETS TOP ENFORCERS & DIFFICULTY (NO EXTRA MOBS)' };
}

function createDefaultSandboxConfig() {
  return {
    formation: 'PHALANX',
    entry: 'CROSS',
    sway: 'SWAY',
    tierSec: 7,
    hardTier: false,
    deployMode: 'OFF', // 'OFF' | 'DEPLOY' | 'DRAG' | 'SELECT' | 'ERASE'
    deployKind: null,  // null | 'ENEMY' | 'CAPSULE'
    deployValue: null,
    deployLabel: '',
    capsuleDeployMode: 'TOUCH', // 'TOUCH' | 'FLOAT' | 'READY'
    fieldIndefinite: true, // Default: Field Buffs / Debuffs stay active indefinitely until toggled off
    trainingSec: 7,
    trainingHard: false,
    challengeKey: 'EXTRA:TESLA_SURGE_TRIAL',
    drawerOpen: false,
    drawerTab: 'ARENA', // 'ARENA' | 'DESIGNER'
    designerActive: false,
    snapStep: 0,        // 0 (OFF) | 20 | 16
    mirrorX: false,
    designerTouchedOpts: false,
    designerName: '',
    selectedKeys: new Set(),
    undoStack: [],
    pwrTrayOpen: false,
    cornerCollapsed: false,
    leftCornerCollapsed: false
  };
}

function getSelectableKeyForEnemy(e) {
  if (!e) return null;
  if (e.miraiLegionId) return `L:${e.miraiLegionId}`;
  if (e.isCentoid) return `C:${e.centoidChainId}`;
  return `E:${e.id}`;
}

function getAllSelectableKeys(game) {
  const keys = [];
  const seen = new Set();
  if (game.miraiLegions) {
    for (const leg of game.miraiLegions.values()) {
      if (!leg || leg.isMetamorphLegion) continue;
      const k = `L:${leg.id}`;
      if (!seen.has(k)) { seen.add(k); keys.push(k); }
    }
  }
  for (const e of game.enemies) {
    if (!e || e.miraiLegionId) continue;
    if (e.isCentoid && !e.isCentoidHead) continue;
    const k = getSelectableKeyForEnemy(e);
    if (k && !seen.has(k)) { seen.add(k); keys.push(k); }
  }
  return keys;
}

function pruneSandboxSelection(game) {
  if (!game.sandbox) return new Set();
  if (!(game.sandbox.selectedKeys instanceof Set)) {
    game.sandbox.selectedKeys = new Set();
  }
  if (game.sandbox.selectedKeys.size === 0) return game.sandbox.selectedKeys;
  const alive = new Set(getAllSelectableKeys(game));
  for (const k of [...game.sandbox.selectedKeys]) {
    if (!alive.has(k)) game.sandbox.selectedKeys.delete(k);
  }
  return game.sandbox.selectedKeys;
}

function resetDesignerAnchors(game) {
  if (!game) return;
  game.formationClock = 0;
  if (game.miraiLegions) {
    for (const leg of game.miraiLegions.values()) {
      if (!leg || leg.isMetamorphLegion) continue;
      moveMiraiLegionTo(game, leg.id, leg.baseX ?? leg.x, leg.baseY ?? leg.y);
    }
  }
  for (const e of game.enemies) {
    if (!e || e.miraiLegionId || e.isCentoid) continue;
    if (e.state === 'FORMATION') {
      if (Number.isFinite(e.homeX)) e.x = e.homeX;
      if (Number.isFinite(e.homeY)) e.y = e.homeY;
      if (e.type === 'SENTRY') e.sentrySwayClock = 0;
    }
  }
}

function toggleSelectAllUnits(game) {
  if (!game.sandbox) return;
  const sb = game.sandbox;
  const sel = pruneSandboxSelection(game);
  const all = getAllSelectableKeys(game);
  if (all.length === 0) {
    game.spawnPopup(LOGICAL_W * 0.5, 195, 'NO UNITS ON ARENA', COLORS.amber, 1.0);
    syncSandboxUI(game);
    return;
  }
  if (sel.size === all.length) {
    sel.clear();
    game.spawnPopup(LOGICAL_W * 0.5, 195, 'SELECTION CLEARED', COLORS.white, 0.95);
  } else {
    sel.clear();
    for (const k of all) sel.add(k);
    game.sandboxIdle = true;
    game.sandboxPauseAnim = true;
    sb.designerActive = true;
    sb.deployMode = 'DRAG';
    sb.drawerOpen = false;
    resetDesignerAnchors(game);
    game.spawnPopup(LOGICAL_W * 0.5, 195, `ALL ${all.length} SELECTED — DRAG ANYWHERE`, COLORS.gold, 1.15);
  }
  syncSandboxUI(game);
}

function buildGroupDragState(game, pointerId, lx, ly, keySet, anchorEnemy = null) {
  const mirrorOn = !!(game.sandbox && game.sandbox.mirrorX);
  const items = [];
  const mirrorItems = [];
  const seenMirrorKeys = new Set();
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const record = (x, y) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  for (const key of keySet) {
    if (key.startsWith('L:')) {
      const legId = Number(key.slice(2));
      const leg = game.miraiLegions && game.miraiLegions.get(legId);
      if (leg) {
        const sx = leg.baseX ?? leg.x;
        const sy = leg.baseY ?? leg.y;
        const item = { kind: 'LEGION', legionId: legId, startX: sx, startY: sy };
        items.push(item);
        record(sx, sy);
        if (mirrorOn) {
          const rep = game.enemies.find(e => e.miraiLegionId === legId);
          const tw = rep ? findMirrorDragTwin(game, rep) : null;
          const tk = tw ? `L:${tw.legionId}` : null;
          if (tw && tk && !keySet.has(tk) && !seenMirrorKeys.has(tk)) {
            seenMirrorKeys.add(tk);
            mirrorItems.push({ source: item, twin: tw });
          }
        }
      }
    } else if (key.startsWith('C:')) {
      const cid = Number(key.slice(2));
      const head = game.enemies.find(e => e.isCentoid && e.centoidChainId === cid && e.isCentoidHead);
      if (head) {
        const item = { kind: 'CENTOID', chainId: cid, headRef: head, startX: head.x, startY: head.y };
        items.push(item);
        record(head.x, head.y);
        if (mirrorOn) {
          const tw = findMirrorDragTwin(game, head);
          const tk = tw ? `C:${tw.chainId}` : null;
          if (tw && tk && !keySet.has(tk) && !seenMirrorKeys.has(tk)) {
            seenMirrorKeys.add(tk);
            mirrorItems.push({ source: item, twin: tw });
          }
        }
      }
    } else if (key.startsWith('E:')) {
      const eid = Number(key.slice(2));
      const e = game.enemies.find(en => en.id === eid && !en.miraiLegionId && !en.isCentoid);
      if (e) {
        const sx = e.homeX ?? e.x;
        const sy = e.homeY ?? e.y;
        const item = { kind: 'ENEMY', ref: e, startX: sx, startY: sy };
        items.push(item);
        record(sx, sy);
        if (mirrorOn) {
          const tw = findMirrorDragTwin(game, e);
          const tk = tw ? `E:${tw.ref.id}` : null;
          if (tw && tk && !keySet.has(tk) && !seenMirrorKeys.has(tk)) {
            seenMirrorKeys.add(tk);
            mirrorItems.push({ source: item, twin: tw });
          }
        }
      }
    }
  }
  if (items.length === 0) return null;
  let anchorItem = items[0];
  if (anchorEnemy) {
    const ak = getSelectableKeyForEnemy(anchorEnemy);
    const found = items.find(it =>
      (it.kind === 'LEGION' && `L:${it.legionId}` === ak) ||
      (it.kind === 'CENTOID' && `C:${it.chainId}` === ak) ||
      (it.kind === 'ENEMY' && `E:${it.ref.id}` === ak)
    );
    if (found) anchorItem = found;
  }
  return {
    pointerId,
    kind: 'GROUP',
    items,
    mirrorItems,
    anchorStartX: anchorItem.startX,
    anchorStartY: anchorItem.startY,
    minX,
    maxX,
    minY,
    maxY,
    startLx: lx,
    startLy: ly,
    lastX: lx,
    lastY: ly
  };
}

function pushDesignerUndo(game) {
  if (!game.sandbox) return;
  const snap = captureArenaFormation(game);
  if (!Array.isArray(game.sandbox.undoStack)) game.sandbox.undoStack = [];
  game.sandbox.undoStack.push(snap);
  if (game.sandbox.undoStack.length > 25) {
    game.sandbox.undoStack.shift();
  }
}

function undoDesignerAction(game) {
  if (!game.sandbox || !Array.isArray(game.sandbox.undoStack) || game.sandbox.undoStack.length === 0) {
    game.spawnPopup(LOGICAL_W * 0.5, 195, 'NOTHING TO UNDO', COLORS.amber, 0.95);
    return false;
  }
  const snap = game.sandbox.undoStack.pop();
  clearSandboxArena(game, true);
  if (snap && snap.units && snap.units.length > 0) {
    deployCustomFormation(game, snap, true);
  }
  resetDesignerAnchors(game);
  if (game.synth) game.synth.playArmorPing();
  game.spawnPopup(LOGICAL_W * 0.5, 195, 'UNDO APPLIED', COLORS.cyan, 0.9);
  syncSandboxUI(game);
  return true;
}

function cycleDesignerSnap(game) {
  if (!game.sandbox) return;
  game.sandbox.designerTouchedOpts = true;
  const curIdx = DESIGNER_SNAP_STEPS.indexOf(game.sandbox.snapStep || 0);
  const nextStep = DESIGNER_SNAP_STEPS[(curIdx + 1) % DESIGNER_SNAP_STEPS.length];
  game.sandbox.snapStep = nextStep;
  if (nextStep > 0 && game.sandbox.deployMode !== 'OFF') {
    resetDesignerAnchors(game);
  }
  game.spawnPopup(
    LOGICAL_W * 0.5,
    190,
    nextStep > 0 ? `GRID SNAP: ${nextStep}PX` : 'GRID SNAP: OFF',
    nextStep > 0 ? COLORS.cyan : COLORS.white,
    0.95
  );
  syncSandboxUI(game);
}

function toggleDesignerMirror(game) {
  if (!game.sandbox) return;
  game.sandbox.designerTouchedOpts = true;
  game.sandbox.mirrorX = !game.sandbox.mirrorX;
  if (game.sandbox.mirrorX && game.sandbox.deployMode !== 'OFF') {
    resetDesignerAnchors(game);
  }
  game.spawnPopup(
    LOGICAL_W * 0.5,
    190,
    game.sandbox.mirrorX ? 'MIRROR X: ON' : 'MIRROR X: OFF',
    game.sandbox.mirrorX ? COLORS.emerald : COLORS.white,
    0.95
  );
  syncSandboxUI(game);
}

function ensureDesignerDefaults(game) {
  if (!game.sandbox || game.sandbox.designerTouchedOpts) return;
  game.sandbox.snapStep = 20;
  game.sandbox.mirrorX = true;
  game.sandbox.designerTouchedOpts = true;
}

function refreshCustomFormationDropdown(game) {
  const selFmt = document.getElementById('sbx-sel-formation');
  if (!selFmt) return;
  const oldGroup = selFmt.querySelector('optgroup[data-custom-group="1"]');
  if (oldGroup) oldGroup.remove();

  const saved = loadSavedFormations();
  if (saved.length === 0) {
    if (game.sandbox && String(game.sandbox.formation || '').startsWith('CUSTOM:')) {
      game.sandbox.formation = 'PHALANX';
    }
    return;
  }

  const og = document.createElement('optgroup');
  og.label = `CUSTOM FORMATIONS (${saved.length}/${CUSTOM_FORMATION_MAX_SAVES})`;
  og.dataset.customGroup = '1';
  for (const d of saved) {
    const opt = document.createElement('option');
    opt.value = `CUSTOM:${d.id}`;
    const ev = evaluateFormationCost(d.units);
    opt.textContent = `${d.name} (${d.units.length}U • ${ev.totalCost}C${ev.isOver ? '!' : ''})`;
    og.appendChild(opt);
  }
  selFmt.appendChild(og);
  if (game.sandbox && selFmt.value !== game.sandbox.formation) {
    const exists = [...selFmt.options].some(o => o.value === game.sandbox.formation);
    if (exists) selFmt.value = game.sandbox.formation;
  }
}

export function startSandboxMode(game) {
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }
  game.synth.unlock();
  resetInputs(game);
  hideAllOverlays(game);
  game.resetGameData();

  game.sandboxMode = true;
  game.sandboxInfiniteLives = true;
  game.lives = 3;
  game.sandboxIdle = false;
  game.sandboxPauseAnim = false;
  game.sandboxHideBg = false;
  game.sandboxShowGrid = false;
  game.sandboxShowRuler = false;
  game.sandboxDrag = null;
  game.sandboxTrainingRound = false;
  game.sandboxChallengeTest = false;
  game.sandbox = createDefaultSandboxConfig();
  game.hardMode = false;
  game.sector = 1;
  game.state = 'PLAYING';
  game.sectorPhase = 'COMBAT';
  game.player.invulnTimer = 0;
  game.player.x = LOGICAL_W * 0.5;
  game.player.y = PLAYER_DEFAULT_Y;

  game.spawnPopup(LOGICAL_W * 0.5, 220, 'TRAINING / SANDBOX ARENA', COLORS.emerald, 1.45);
  syncSandboxUI(game);
  updateHUD(game);
  updateStatusPills(game);
}

export function clearSandboxArena(game, keepCapsules = false) {
  game.enemies = [];
  game.enemyBullets = [];
  game.wraithBlades = [];
  game.deflectedProjectiles = [];
  game.enforcerWings = [];
  game.threadTrails = [];
  game.electroBalls = [];
  game.pulsarSparks = [];
  game.enemyBuffWaves = [];
  game.lightningBolts = [];
  game.deathCrossLightnings = [];
  game.electroCannonShots = [];
  game.electroAoeBlasts = [];
  game.electroAtomicOrbs = [];
  game.plasmaRings = [];
  game.zeroDayBolts = [];
  game.virusBullets = [];
  game.glitchBlasts = [];
  game.ghostFlames = [];
  game.bitRenderShots = [];
  game.bitRenderSlashes = [];
  resetPlasmaRingState(game);
  resetZeroDayState(game);
  resetPulseBeaconState(game);
  resetForceQuitState(game);
  if (hasPowerup(game, 'PLASMA')) removePowerupSlot(game, 'PLASMA', true);
  if (hasPowerup(game, 'PAYLOAD')) removePowerupSlot(game, 'PAYLOAD', true);
  if (hasPowerup(game, 'BEACON')) removePowerupSlot(game, 'BEACON', true);
  if (hasPowerup(game, 'PURGE')) removePowerupSlot(game, 'PURGE', true);
  if (game.player) {
    game.player.beaconShield = 0;
    game.player.beaconShieldTimer = 0;
    game.player.beaconShieldIframes = 0;
    game.player.beaconShieldFlash = 0;
    game.player.pwrDmgDebuffTimer = 0;
    game.player.gaugeBurnTimer = 0;
    game.player.ghostFireAuraTimer = 0;
    game.player.bitRenderCooldown = 0;
  }
  game.waveQueue = [];
  game.midWaveSpawns = [];
  game.waveSpawnTimer = 0;
  game.sandboxDrag = null;
  game.sandboxSelectBox = null;
  if (game.sandbox && game.sandbox.selectedKeys instanceof Set) {
    game.sandbox.selectedKeys.clear();
  }
  if (game.centoidChains) game.centoidChains.clear();
  if (game.miraiLegions) game.miraiLegions.clear();
  if (!keepCapsules) {
    game.capsules = [];
    game.pendingCapsuleDrops = [];
    game.readyPowerups = [];
  }
  game.floatingCapsulePlan = null;
  game.activeBeamBoss = null;
  game.capturedFighter = null;
  game.capturedFighters = [];
  game.player.capturedById = null;
  game.fieldDebuff = null;
  game.sandboxTrainingRound = false;
  game.sandboxChallengeTest = false;
  game.isChallengeStage = false;
  game.sectorPhase = 'COMBAT';
  game.synth.stopTractorBeam();
  syncSandboxUI(game);
  updateHUD(game);
}

export function spawnSandboxFormation(game, instant = false) {
  if (!game.sandboxMode || !game.sandbox) return;
  const sb = game.sandbox;
  clearSandboxArena(game, true);

  game.hardMode = !!sb.hardTier;
  game.sector = sb.tierSec;
  game.formationStyle = sb.formation;
  game.swayMode = sb.sway;
  game.formationClock = 0;
  game.sandboxTrainingRound = false;
  sb.deployMode = 'OFF';
  sb.deployKind = null;
  sb.deployValue = null;
  sb.deployLabel = '';
  sb.designerActive = false;
  sb.drawerOpen = false;

  if (String(sb.formation || '').startsWith('CUSTOM:')) {
    const cid = sb.formation.slice(7);
    const saved = getSavedFormationById(cid);
    if (saved && deployCustomFormation(game, saved, instant)) {
      game.diveTimer = 1.25;
      game.formationShotTimer = 1.8;
      game.wingLaunchTimer = 2.2;
      game.spawnPopup(
        LOGICAL_W * 0.5,
        185,
        instant ? `SET // ${saved.name}` : `ENTRY // ${saved.name}`,
        COLORS.emerald,
        1.25
      );
      syncSandboxUI(game);
      updateHUD(game);
      return;
    }
  }

  buildStandardWaveQueue(game, sb.tierSec, 4, {
    forcedStyle: sb.formation,
    forcedEntry: sb.entry,
    instant,
    fullFormation: true,
    skipSwaps: true
  });

  game.sectorPhase = instant ? 'COMBAT' : 'ENTRY';
  game.diveTimer = 1.25;
  game.formationShotTimer = 1.8;
  game.wingLaunchTimer = 2.2;
  const fmtName = sb.formation.replaceAll('_', ' ');
  game.spawnPopup(
    LOGICAL_W * 0.5,
    185,
    instant ? `SET // ${fmtName}` : `ENTRY // ${fmtName}`,
    COLORS.cyan,
    1.25
  );
  syncSandboxUI(game);
  updateHUD(game);
}

export function startSandboxTrainingRound(game) {
  if (!game.sandboxMode || !game.sandbox) return;
  const sb = game.sandbox;
  clearSandboxArena(game, false);

  game.sandboxIdle = false;
  game.sandboxPauseAnim = false;
  game.sandboxTrainingRound = true;
  game.hardMode = !!sb.trainingHard;
  game.hardFirstMasterBonusUsed = false;
  sb.deployMode = 'OFF';
  sb.deployKind = null;
  sb.deployValue = null;
  sb.deployLabel = '';
  sb.drawerOpen = false;

  beginSector(game, sb.trainingSec);
  syncSandboxUI(game);
  updateHUD(game);
}

export function startSandboxChallengeTest(game) {
  if (!game.sandboxMode || !game.sandbox) return;
  const sb = game.sandbox;
  const key = sb.challengeKey || 'EXTRA:TESLA_SURGE_TRIAL';
  clearSandboxArena(game, false);

  game.sandboxIdle = false;
  game.sandboxPauseAnim = false;
  game.sandboxTrainingRound = false;
  game.sandboxChallengeTest = true;
  sb.deployMode = 'OFF';
  sb.deployKind = null;
  sb.deployValue = null;
  sb.deployLabel = '';
  sb.drawerOpen = false;

  if (key.startsWith('STD:')) {
    const chNum = clamp(parseInt(key.slice(4), 10) || 1, 1, 6);
    game.hardMode = false;
    game.sector = chNum * 2; // Match the sector just cleared (CH.01->Sec 02, CH.02->Sec 04, CH.03->Sec 06, CH.04->Sec 08)
    beginChallengeStage(game, chNum);
  } else {
    const modeId = key.startsWith('EXTRA:') ? key.slice(6) : key;
    game.isChallengeStage = true;
    game.sector = 10; // All capsule types unlocked when testing specialist/extra challenges in Sandbox
    game.challengeNum = 4;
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
    game.challengeInExtra = true;
    game.challengeSubRound = 1;
    game.challengeExtraRounds = 1;
    startChallengeExtraRound(game, 4, 1, modeId);
  }

  syncSandboxUI(game);
  updateHUD(game);
}

export function handleSandboxCanvasDeploy(game, lx, ly) {
  if (!game.sandboxMode || !game.sandbox || game.sandbox.deployMode !== 'DEPLOY' || !game.sandbox.deployKind) {
    return false;
  }
  const sb = game.sandbox;
  if (sb.deployKind === 'ENEMY') {
    const prevEv = evaluateFormationCost(captureArenaFormation(game).units);
    pushDesignerUndo(game);
    deployDesignerEnemy(game, sb.deployValue, lx, ly, {
      snapStep: sb.snapStep || 0,
      mirrorX: !!sb.mirrorX
    });
    const nextEv = evaluateFormationCost(captureArenaFormation(game).units);
    if (prevEv.totalCost <= DESIGNER_COST_BASELINE && nextEv.totalCost > DESIGNER_COST_BASELINE) {
      game.spawnPopup(
        LOGICAL_W * 0.5,
        186,
        `OVER BUDGET: ${nextEv.totalCost}/${DESIGNER_COST_BASELINE}!`,
        COLORS.nullRed,
        1.35
      );
    } else if (prevEv.masterCount < DESIGNER_MASTER_SOFT_WARN && nextEv.masterCount >= DESIGNER_MASTER_SOFT_WARN) {
      game.spawnPopup(
        LOGICAL_W * 0.5,
        186,
        `WARNING: ${nextEv.masterCount} MASTERS!`,
        COLORS.amber,
        1.25
      );
    }
    game.synth.playCapsuleSpawn();
    syncSandboxUI(game);
    return true;
  }
  if (sb.deployKind === 'CAPSULE') {
    spawnCapsule(game, lx, ly, sb.deployValue, 'SANDBOX_PLACE');
    return true;
  }
  return false;
}

export function handleSandboxCanvasErase(game, lx, ly) {
  if (!game.sandboxMode || !game.sandbox || game.sandbox.deployMode !== 'ERASE') return false;
  pushDesignerUndo(game);
  const removed = eraseEntityAt(game, lx, ly, !!game.sandbox.mirrorX);
  if (!removed && game.sandbox.undoStack && game.sandbox.undoStack.length > 0) {
    game.sandbox.undoStack.pop();
    return false;
  }
  syncSandboxUI(game);
  return true;
}

function findMirrorDragTwin(game, primary) {
  if (!primary) return null;
  const isLeg = !!primary.miraiLegionId;
  const leg = isLeg && game.miraiLegions ? game.miraiLegions.get(primary.miraiLegionId) : null;

  if (isLeg && leg) {
    // 1) Exact explicit mirrorPairId link first
    if (leg.mirrorPairId) {
      for (const other of game.miraiLegions.values()) {
        if (other && other.id !== leg.id && other.mirrorPairId === leg.mirrorPairId) {
          return { kind: 'LEGION', legionId: other.id, startX: other.baseX ?? other.x, startY: other.baseY ?? other.y };
        }
      }
    }
    // 2) Spatial fallback using baseX/baseY (unaffected by live sway!)
    const px = leg.baseX ?? leg.x;
    const py = leg.baseY ?? leg.y;
    if (Math.abs(px - LOGICAL_W * 0.5) < 6) return null;
    const mx = LOGICAL_W - px;
    let best = null;
    let bestD = Infinity;
    for (const other of game.miraiLegions.values()) {
      if (!other || other.id === leg.id || other.archetype !== leg.archetype) continue;
      const ox = other.baseX ?? other.x;
      const oy = other.baseY ?? other.y;
      const d = Math.hypot(ox - mx, oy - py);
      if (d <= 28 && d < bestD) {
        bestD = d;
        best = { kind: 'LEGION', legionId: other.id, startX: ox, startY: oy };
      }
    }
    return best;
  }

  if (primary.isCentoid) {
    // Normalize any clicked body segment to its chain's head!
    const pHead = primary.isCentoidHead
      ? primary
      : (game.enemies.find(e => e.isCentoid && e.centoidChainId === primary.centoidChainId && e.isCentoidHead) || primary);
    const pChain = game.centoidChains?.get(pHead.centoidChainId);
    if (pChain && pChain.mirrorPairId && game.centoidChains) {
      for (const ch of game.centoidChains.values()) {
        if (ch && ch.chainId !== pHead.centoidChainId && ch.mirrorPairId === pChain.mirrorPairId) {
          const mHead = game.enemies.find(e => e.isCentoid && e.centoidChainId === ch.chainId && e.isCentoidHead);
          if (mHead) return { kind: 'CENTOID', chainId: ch.chainId, headRef: mHead, startX: mHead.x, startY: mHead.y };
        }
      }
    }
    const px = pHead.x;
    const py = pHead.y;
    if (Math.abs(px - LOGICAL_W * 0.5) < 6) return null;
    const mx = LOGICAL_W - px;
    let best = null;
    let bestD = Infinity;
    for (const e of game.enemies) {
      if (!e.isCentoid || !e.isCentoidHead || e.centoidChainId === pHead.centoidChainId || e.type !== pHead.type) continue;
      const d = Math.hypot(e.x - mx, e.y - py);
      if (d <= 30 && d < bestD) {
        bestD = d;
        best = { kind: 'CENTOID', chainId: e.centoidChainId, headRef: e, startX: e.x, startY: e.y };
      }
    }
    return best;
  }

  // Standalone enemy: mirrorPairId first, then anchor homeX/homeY fallback!
  if (primary.mirrorPairId) {
    const linked = game.enemies.find(
      e => e !== primary && !e.miraiLegionId && !e.isCentoid && e.mirrorPairId === primary.mirrorPairId
    );
    if (linked) {
      return { kind: 'ENEMY', ref: linked, startX: linked.homeX ?? linked.x, startY: linked.homeY ?? linked.y };
    }
  }
  const px = primary.homeX ?? primary.x;
  const py = primary.homeY ?? primary.y;
  if (Math.abs(px - LOGICAL_W * 0.5) < 6) return null;
  const mx = LOGICAL_W - px;
  let best = null;
  let bestD = Infinity;
  for (const e of game.enemies) {
    if (e === primary || e.miraiLegionId || e.isCentoid || e.type !== primary.type) continue;
    const ex = e.homeX ?? e.x;
    const ey = e.homeY ?? e.y;
    const d = Math.hypot(ex - mx, ey - py);
    if (d <= 28 && d < bestD) {
      bestD = d;
      best = { kind: 'ENEMY', ref: e, startX: ex, startY: ey };
    }
  }
  return best;
}

function moveMiraiLegionTo(game, legId, nx, ny) {
  const leg = game.miraiLegions && game.miraiLegions.get(legId);
  if (!leg) return;
  leg.x = nx;
  leg.y = ny;
  leg.baseX = nx;
  leg.baseY = ny;
  leg.swayClock = 0;
  const px = game.player ? game.player.x : LOGICAL_W * 0.5;
  for (const e of game.enemies) {
    if (e.miraiLegionId !== legId) continue;
    if (e.type === 'POLYMORPH') {
      e.x = nx;
      e.y = ny;
      e.homeX = nx;
      e.homeY = ny;
    } else if (e.state === 'MIRAI_FORMATION' && e.miraiSlot) {
      const pos = getLegionSlotPosition(leg, e.miraiSlot, px);
      e.x = pos.x;
      e.y = pos.y;
      e.homeX = pos.x;
      e.homeY = pos.y;
    }
  }
}

function shiftCentoidChainBy(game, chainId, dx, dy) {
  if (Math.abs(dx) < 0.0001 && Math.abs(dy) < 0.0001) return;
  const chain = game.centoidChains && game.centoidChains.get(chainId);
  for (const seg of game.enemies) {
    if (seg.isCentoid && seg.centoidChainId === chainId) {
      seg.x += dx;
      seg.y += dy;
      seg.homeX = seg.x;
      seg.homeY = seg.y;
    }
  }
  if (chain && chain.history) {
    for (const pt of chain.history) {
      pt.x += dx;
      pt.y += dy;
    }
  }
}

/**
 * Sandbox DRAG mode: grab & reposition any Capsule, Enemy, Mirai Legion, Centoid chain, or the Aurex Fighter!
 * Respects Grid Snap & Mirror X symmetry when toggled on!
 */
export function startSandboxDrag(game, pointerId, lx, ly) {
  if (!game.sandboxMode || !game.sandbox) return false;
  const mode = game.sandbox.deployMode;
  if (mode !== 'DRAG' && mode !== 'SELECT') return false;
  const mirrorOn = !!game.sandbox.mirrorX;
  const sel = pruneSandboxSelection(game);

  const findHitEnemy = () => {
    let bestEnemy = null;
    let bestDist = Infinity;
    for (const e of game.enemies) {
      const d = Math.hypot(e.x - lx, e.y - ly);
      if (d <= e.hitRadius + 12 && d < bestDist) {
        bestDist = d;
        bestEnemy = e;
      }
    }
    return bestEnemy;
  };

  // SELECT MODE: tap to toggle units, drag selected unit to move group, or box-drag empty space!
  // (When MIR:ON, dragging a one-sided selection mirrors its unselected twins symmetrically!)
  if (mode === 'SELECT') {
    const hit = findHitEnemy();
    if (hit) {
      const key = getSelectableKeyForEnemy(hit);
      if (sel.has(key)) {
        // Defer toggle vs group drag until pointer moves > 6px!
        game.sandboxDrag = {
          pointerId,
          kind: 'SELECT_PENDING',
          key,
          twinKey: null,
          anchorEnemy: hit,
          startLx: lx,
          startLy: ly,
          lastX: lx,
          lastY: ly
        };
        return true;
      }
      sel.add(key);
      if (game.synth) game.synth.playCapsuleSpawn();
      syncSandboxUI(game);
      return true;
    }

    // Empty canvas -> start marquee selection rectangle
    game.sandboxSelectBox = { x0: lx, y0: ly, x1: lx, y1: ly };
    game.sandboxDrag = {
      pointerId,
      kind: 'MARQUEE',
      x0: lx,
      y0: ly,
      x1: lx,
      y1: ly,
      moved: false,
      lastX: lx,
      lastY: ly
    };
    return true;
  }

  // DRAG MODE:
  // 1) Check Capsules first (unless dragging a selected all-units group above dodge zone)
  const allKeys = getAllSelectableKeys(game);
  const allSelected = sel.size > 0 && sel.size === allKeys.length;
  if (!allSelected) {
    for (let i = game.capsules.length - 1; i >= 0; i--) {
      const cap = game.capsules[i];
      if (Math.hypot(cap.x - lx, cap.y - ly) <= cap.hitRadius + 10) {
        game.sandboxDrag = { pointerId, kind: 'CAPSULE', ref: cap, lastX: lx, lastY: ly };
        return true;
      }
    }
  }

  // 2) Check Enemies (closest hit within hitRadius + 12)
  const bestEnemy = findHitEnemy();
  if (bestEnemy) {
    const hitKey = getSelectableKeyForEnemy(bestEnemy);
    if (sel.size > 0 && sel.has(hitKey)) {
      const grp = buildGroupDragState(game, pointerId, lx, ly, sel, bestEnemy);
      if (grp) {
        pushDesignerUndo(game);
        game.sandboxDrag = grp;
        return true;
      }
    }
    pushDesignerUndo(game);
    if (bestEnemy.miraiLegionId && game.miraiLegions?.has(bestEnemy.miraiLegionId)) {
      const leg = game.miraiLegions.get(bestEnemy.miraiLegionId);
      const mirrorTwin = mirrorOn ? findMirrorDragTwin(game, bestEnemy) : null;
      game.sandboxDrag = {
        pointerId,
        kind: 'LEGION',
        legionId: leg.id,
        startLx: lx,
        startLy: ly,
        startEx: leg.baseX ?? leg.x,
        startEy: leg.baseY ?? leg.y,
        lastX: lx,
        lastY: ly,
        mirrorTwin
      };
      return true;
    }
    if (bestEnemy.isCentoid) {
      const head = game.enemies.find(e => e.isCentoid && e.centoidChainId === bestEnemy.centoidChainId && e.isCentoidHead) || bestEnemy;
      const mirrorTwin = mirrorOn ? findMirrorDragTwin(game, head) : null;
      game.sandboxDrag = {
        pointerId,
        kind: 'CENTOID',
        chainId: bestEnemy.centoidChainId,
        headRef: head,
        startLx: lx,
        startLy: ly,
        startEx: head.x,
        startEy: head.y,
        lastX: lx,
        lastY: ly,
        mirrorTwin
      };
    } else {
      const mirrorTwin = mirrorOn ? findMirrorDragTwin(game, bestEnemy) : null;
      game.sandboxDrag = {
        pointerId,
        kind: 'ENEMY',
        ref: bestEnemy,
        startLx: lx,
        startLy: ly,
        startEx: bestEnemy.homeX ?? bestEnemy.x,
        startEy: bestEnemy.homeY ?? bestEnemy.y,
        lastX: lx,
        lastY: ly,
        mirrorTwin
      };
    }
    return true;
  }

  // 2b) When a multi-selection (or ALL) is active, dragging empty canvas above dodge zone moves the whole selection!
  if (sel.size > 0 && ly < PLAYER_MIN_Y) {
    const grp = buildGroupDragState(game, pointerId, lx, ly, sel, null);
    if (grp) {
      pushDesignerUndo(game);
      game.sandboxDrag = grp;
      return true;
    }
  }

  // 3) Check Player ship or lower dodge zone
  const p = game.player;
  if (p.alive && !p.capturedById && (Math.hypot(p.x - lx, p.y - ly) <= 52 || ly >= PLAYER_MIN_Y - 14)) {
    game.sandboxDrag = { pointerId, kind: 'PLAYER', ref: p, lastX: lx, lastY: ly };
    return true;
  }

  return false;
}

export function moveSandboxDrag(game, pointerId, lx, ly) {
  let d = game.sandboxDrag;
  if (!d || d.pointerId !== pointerId) return false;
  const dx = lx - d.lastX;
  const dy = ly - d.lastY;
  d.lastX = lx;
  d.lastY = ly;
  const snapStep = (game.sandbox && game.sandbox.snapStep) || 0;

  if (d.kind === 'MARQUEE') {
    d.x1 = lx;
    d.y1 = ly;
    if (Math.hypot(lx - d.x0, ly - d.y0) > 6) d.moved = true;
    game.sandboxSelectBox = { x0: d.x0, y0: d.y0, x1: lx, y1: ly };
    return true;
  }

  if (d.kind === 'SELECT_PENDING') {
    if (Math.hypot(lx - d.startLx, ly - d.startLy) <= 6) return true;
    // Promote smoothly to group drag!
    const sel = pruneSandboxSelection(game);
    const grp = buildGroupDragState(game, pointerId, d.startLx, d.startLy, sel, d.anchorEnemy);
    if (!grp) return true;
    pushDesignerUndo(game);
    game.sandboxDrag = grp;
    d = grp;
  }

  if (d.kind === 'GROUP') {
    let rawDx = lx - d.startLx;
    let rawDy = ly - d.startLy;
    if (snapStep > 0) {
      const snappedAnchor = snapDesignerPoint(d.anchorStartX + rawDx, d.anchorStartY + rawDy, snapStep);
      rawDx = snappedAnchor.x - d.anchorStartX;
      rawDy = snappedAnchor.y - d.anchorStartY;
    }
    const cdx = clamp(rawDx, DESIGNER_MIN_X - d.minX, DESIGNER_MAX_X - d.maxX);
    const cdy = clamp(rawDy, DESIGNER_MIN_Y - d.minY, DESIGNER_MAX_Y - d.maxY);
    for (const it of d.items) {
      const tx = Math.round(it.startX + cdx);
      const ty = Math.round(it.startY + cdy);
      if (it.kind === 'LEGION') {
        moveMiraiLegionTo(game, it.legionId, tx, ty);
      } else if (it.kind === 'CENTOID' && it.headRef) {
        shiftCentoidChainBy(game, it.chainId, tx - it.headRef.x, ty - it.headRef.y);
      } else if (it.kind === 'ENEMY' && it.ref) {
        it.ref.x = tx;
        it.ref.y = ty;
        it.ref.homeX = tx;
        it.ref.homeY = ty;
      }
    }
    // Mirror unselected twins symmetrically when MIR:ON!
    if (d.mirrorItems && d.mirrorItems.length > 0) {
      for (const pair of d.mirrorItems) {
        const tx = Math.round(pair.source.startX + cdx);
        const ty = Math.round(pair.source.startY + cdy);
        const mx = Math.round(clamp(LOGICAL_W - tx, DESIGNER_MIN_X, DESIGNER_MAX_X));
        const tw = pair.twin;
        if (tw.kind === 'LEGION') {
          moveMiraiLegionTo(game, tw.legionId, mx, ty);
        } else if (tw.kind === 'CENTOID') {
          const mHead = game.enemies.find(e => e.isCentoid && e.centoidChainId === tw.chainId && e.isCentoidHead);
          if (mHead) shiftCentoidChainBy(game, tw.chainId, mx - mHead.x, ty - mHead.y);
        } else if (tw.kind === 'ENEMY' && tw.ref) {
          tw.ref.x = mx;
          tw.ref.y = ty;
          tw.ref.homeX = mx;
          tw.ref.homeY = ty;
        }
      }
    }
    return true;
  }

  if (d.kind === 'CAPSULE' && d.ref) {
    const cap = d.ref;
    const nx = clamp(cap.x + dx, 24, LOGICAL_W - 24);
    const ny = clamp(cap.y + dy, 46, LOGICAL_H - 44);
    cap.x = nx;
    cap.y = ny;
    cap.anchorX = nx;
    cap.anchorY = ny;
    cap.targetX = nx;
    cap.targetY = ny;
    return true;
  }

  if (d.kind === 'LEGION') {
    const rawX = d.startEx + (lx - d.startLx);
    const rawY = d.startEy + (ly - d.startLy);
    const pt = snapStep > 0
      ? snapDesignerPoint(rawX, rawY, snapStep)
      : { x: clamp(rawX, DESIGNER_MIN_X, DESIGNER_MAX_X), y: clamp(rawY, DESIGNER_MIN_Y, DESIGNER_MAX_Y) };
    moveMiraiLegionTo(game, d.legionId, pt.x, pt.y);
    if (d.mirrorTwin && d.mirrorTwin.kind === 'LEGION') {
      moveMiraiLegionTo(game, d.mirrorTwin.legionId, clamp(LOGICAL_W - pt.x, DESIGNER_MIN_X, DESIGNER_MAX_X), pt.y);
    }
    return true;
  }

  if (d.kind === 'ENEMY' && d.ref) {
    const e = d.ref;
    const rawX = d.startEx + (lx - d.startLx);
    const rawY = d.startEy + (ly - d.startLy);
    const maxY = game.sandbox && game.sandbox.designerActive ? DESIGNER_MAX_Y : LOGICAL_H - 44;
    const pt = snapStep > 0
      ? snapDesignerPoint(rawX, rawY, snapStep)
      : { x: clamp(rawX, 24, LOGICAL_W - 24), y: clamp(rawY, 46, maxY) };
    e.x = pt.x;
    e.y = pt.y;
    e.homeX = pt.x;
    e.homeY = pt.y;
    if (d.mirrorTwin && d.mirrorTwin.kind === 'ENEMY' && d.mirrorTwin.ref) {
      const m = d.mirrorTwin.ref;
      const mx = clamp(LOGICAL_W - pt.x, 24, LOGICAL_W - 24);
      m.x = mx;
      m.y = pt.y;
      m.homeX = mx;
      m.homeY = pt.y;
    }
    return true;
  }

  if (d.kind === 'CENTOID') {
    const head = d.headRef;
    const rawX = d.startEx + (lx - d.startLx);
    const rawY = d.startEy + (ly - d.startLy);
    const pt = snapStep > 0
      ? snapDesignerPoint(rawX, rawY, snapStep)
      : { x: clamp(rawX, DESIGNER_MIN_X, DESIGNER_MAX_X), y: clamp(rawY, DESIGNER_MIN_Y, DESIGNER_MAX_Y) };
    if (head) {
      shiftCentoidChainBy(game, d.chainId, pt.x - head.x, pt.y - head.y);
      if (d.mirrorTwin && d.mirrorTwin.kind === 'CENTOID') {
        const mHead = game.enemies.find(e => e.isCentoid && e.centoidChainId === d.mirrorTwin.chainId && e.isCentoidHead);
        if (mHead) {
          const mx = clamp(LOGICAL_W - pt.x, DESIGNER_MIN_X, DESIGNER_MAX_X);
          shiftCentoidChainBy(game, d.mirrorTwin.chainId, mx - mHead.x, pt.y - mHead.y);
        }
      }
    } else {
      shiftCentoidChainBy(game, d.chainId, dx, dy);
    }
    return true;
  }

  if (d.kind === 'PLAYER' && d.ref) {
    d.ref.x += dx;
    d.ref.y += dy;
    game.clampPlayerPosition();
    return true;
  }

  return false;
}

export function endSandboxDrag(game, pointerId) {
  const d = game.sandboxDrag;
  if (!d || d.pointerId !== pointerId) return false;

  if (d.kind === 'SELECT_PENDING' && game.sandbox) {
    const sel = pruneSandboxSelection(game);
    sel.delete(d.key);
    if (d.twinKey) sel.delete(d.twinKey);
    if (game.synth) game.synth.playArmorPing();
  } else if (d.kind === 'MARQUEE' && game.sandbox) {
    const sel = pruneSandboxSelection(game);
    if (!d.moved) {
      sel.clear();
    } else {
      const xMin = Math.min(d.x0, d.x1);
      const xMax = Math.max(d.x0, d.x1);
      const yMin = Math.min(d.y0, d.y1);
      const yMax = Math.max(d.y0, d.y1);
      const inBox = (x, y) => x >= xMin && x <= xMax && y >= yMin && y <= yMax;
      sel.clear();
      if (game.miraiLegions) {
        for (const leg of game.miraiLegions.values()) {
          if (leg && !leg.isMetamorphLegion && inBox(leg.x, leg.y)) {
            sel.add(`L:${leg.id}`);
          }
        }
      }
      for (const e of game.enemies) {
        if (!e || e.miraiLegionId) continue;
        if (e.isCentoid && !e.isCentoidHead) continue;
        if (inBox(e.x, e.y)) {
          sel.add(getSelectableKeyForEnemy(e));
        }
      }
      if (sel.size > 0 && game.synth) game.synth.playCapsuleSpawn();
    }
    game.sandboxSelectBox = null;
  }

  game.sandboxDrag = null;
  game.sandboxSelectBox = null;
  syncSandboxUI(game);
  return true;
}

export function setSandboxDrawerOpen(game, open) {
  if (!game.sandbox) return;
  game.sandbox.drawerOpen = !!open;
  syncSandboxUI(game);
}

export function disarmSandboxDeploy(game) {
  if (!game.sandbox) return;
  game.sandbox.deployMode = 'OFF';
  game.sandbox.deployKind = null;
  game.sandbox.deployValue = null;
  game.sandbox.deployLabel = '';
  game.sandbox.designerActive = false;
  if (game.sandbox.selectedKeys instanceof Set) game.sandbox.selectedKeys.clear();
  game.sandboxDrag = null;
  game.sandboxSelectBox = null;
  syncSandboxUI(game);
}

export function syncSandboxPowerupTray(game) {
  const corner = document.getElementById('sandbox-pwr-corner');
  const body = document.getElementById('sbx-corner-body');
  const tray = document.getElementById('sbx-pwr-tray');
  const btnTray = document.getElementById('sbx-btn-pwr-tray');
  const btnCollapse = document.getElementById('sbx-btn-collapse-corner');
  if (!corner || !tray || !btnTray) return;

  const active = !!game.sandboxMode && game.state === 'PLAYING' && !!game.sandbox;
  const drawerOpen = active && !!game.sandbox.drawerOpen;
  const hideForBar = active && game.sandbox.deployMode !== 'OFF';
  corner.classList.toggle('hidden', !active || drawerOpen || hideForBar);

  // Sync mirror bottom-left collapsible Sandbox stack
  const leftCorner = document.getElementById('sandbox-left-corner');
  const leftBody = document.getElementById('sbx-left-body');
  const btnCollapseLeft = document.getElementById('sbx-btn-collapse-left');
  if (leftCorner) {
    leftCorner.classList.toggle('hidden', !active || drawerOpen || hideForBar);
    if (active) {
      const leftCollapsed = !!game.sandbox.leftCornerCollapsed;
      leftCorner.classList.toggle('is-collapsed', leftCollapsed);
      if (leftBody) leftBody.classList.toggle('hidden', leftCollapsed);
      if (btnCollapseLeft) {
        btnCollapseLeft.textContent = leftCollapsed ? 'SHOW ▲' : 'HIDE ▼';
        btnCollapseLeft.classList.toggle('is-collapsed', leftCollapsed);
      }
    }
  }
  if (!active) {
    tray.classList.add('hidden');
    return;
  }

  const collapsed = !!game.sandbox.cornerCollapsed;
  corner.classList.toggle('is-collapsed', collapsed);
  if (body) body.classList.toggle('hidden', collapsed);
  if (btnCollapse) {
    btnCollapse.textContent = collapsed ? 'SHOW ▲' : 'HIDE ▼';
    btnCollapse.classList.toggle('is-collapsed', collapsed);
  }

  const open = !collapsed && !!game.sandbox.pwrTrayOpen;
  tray.classList.toggle('hidden', !open);
  btnTray.textContent = open ? 'PWR ▼' : 'PWR ▲';
  btnTray.classList.toggle('is-open', open);

  const btnRuler = document.getElementById('sbx-btn-ruler');
  if (btnRuler) {
    btnRuler.textContent = game.sandboxShowRuler ? 'RULER:ON' : 'RULER';
    btnRuler.classList.toggle('is-on', !!game.sandboxShowRuler);
  }

  const btnQuickPrism = document.getElementById('sbx-btn-quick-prism');
  if (btnQuickPrism && game.player) {
    const p = game.player;
    const mHp = p.prismShieldMain || 0;
    const wHp = p.dual ? (p.prismShieldWing || 0) : 0;
    const hasPrism = mHp > 0 || wHp > 0;
    btnQuickPrism.textContent = hasPrism
      ? (p.dual ? `PRISM ${mHp}/${wHp}` : `PRISM:${mHp}`)
      : 'PRISM';
    btnQuickPrism.classList.toggle('is-on', hasPrism);
  }

  const burning = isGaugeBurnActive(game);
  const btnAll = document.getElementById('sbx-pwr-all');
  if (btnAll) {
    btnAll.classList.toggle('is-burn-locked', burning);
    btnAll.disabled = burning;
  }

  const pausedSet = new Set(getPausedPowerups(game).map(p => p.type));
  document.querySelectorAll('.sbx-pwr-chip').forEach((btn) => {
    const type = btn.dataset.pwr;
    const isOn = hasPowerup(game, type);
    const isPaused = pausedSet.has(type);
    const locked = burning && type !== 'PURGE';
    btn.classList.toggle('is-active', isOn);
    btn.classList.toggle('is-paused-slot', isPaused);
    btn.classList.toggle('is-burn-locked', locked);
    btn.disabled = locked;
    const mark = btn.querySelector('.sbx-pwr-mark');
    if (mark) mark.textContent = locked ? '!' : (isOn ? '✓' : (isPaused ? '⏸' : '+'));
  });
}

export function syncSandboxUI(game) {
  const exitBtn = document.getElementById('sbx-btn-exit');
  const drawer = document.getElementById('sandbox-drawer');
  const deployBar = document.getElementById('sandbox-deploy-bar');
  if (!drawer) return;

  const active = !!game.sandboxMode && (game.state === 'PLAYING' || game.state === 'PAUSED');
  document.body.classList.toggle('sandbox-active', active);
  if (exitBtn) exitBtn.classList.toggle('hidden', !active);
  syncSandboxPowerupTray(game);
  if (!active || !game.sandbox) {
    drawer.classList.add('hidden');
    if (deployBar) deployBar.classList.add('hidden');
    return;
  }

  const sb = game.sandbox;
  const sel = pruneSandboxSelection(game);
  const allCount = getAllSelectableKeys(game).length;
  drawer.classList.toggle('hidden', !sb.drawerOpen);

  // Sync ARENA | DESIGNER tabs inside Sandbox Drawer
  const isDesTab = sb.drawerTab === 'DESIGNER';
  document.getElementById('sbx-tab-arena')?.classList.toggle('selected', !isDesTab);
  document.getElementById('sbx-tab-designer')?.classList.toggle('selected', isDesTab);
  document.getElementById('sbx-panel-arena')?.classList.toggle('hidden', isDesTab);
  document.getElementById('sbx-panel-designer')?.classList.toggle('hidden', !isDesTab);

  // Bottom Deploy / Drag / Select / Erase / Stop Action Bar
  if (deployBar) {
    const showBar = sb.deployMode !== 'OFF' && !sb.drawerOpen;
    deployBar.classList.toggle('hidden', !showBar);

    const tag = document.getElementById('sbx-deploy-entity-tag');
    if (tag) {
      if (sb.deployMode === 'ERASE') {
        tag.textContent = 'ERASE';
      } else if (sb.deployMode === 'SELECT') {
        tag.textContent = sel.size > 0 ? `SEL: ${sel.size}` : 'TAP / BOX SEL';
      } else if (sb.deployMode === 'DRAG') {
        tag.textContent = sel.size > 0 ? `DRAG (${sel.size})` : 'DRAG 1';
      } else if (sb.deployKind === 'ENEMY' && sb.deployValue) {
        const um = getDesignerUnitMeta(sb.deployValue);
        tag.textContent = `${sb.deployLabel || 'DEPLOY'} [${um.cost}]`;
      } else {
        tag.textContent = sb.deployLabel || 'DEPLOY';
      }
    }

    const depCostEl = document.getElementById('sbx-dep-cost');
    if (depCostEl) {
      const liveEv = evaluateFormationCost(captureArenaFormation(game).units);
      depCostEl.textContent = `${liveEv.totalCost}/${liveEv.baseline}`;
      depCostEl.className = `sbx-dep-cost is-${liveEv.tone}${liveEv.masterWarn && !liveEv.isOver ? ' is-master-warn' : ''}`;
      depCostEl.title = liveEv.warning
        ? `Cost ${liveEv.totalCost}/${liveEv.baseline} (${liveEv.unitCount} units, ${liveEv.masterCount} Masters) — ${liveEv.warning}`
        : `Formation Cost: ${liveEv.totalCost}/${liveEv.baseline} (${liveEv.label}) • Official avg max: ${DESIGNER_COST_AVG_MAX}`;
    }

    const btnDep = document.getElementById('sbx-mode-deploy');
    const btnDrg = document.getElementById('sbx-mode-drag');
    const btnSel = document.getElementById('sbx-mode-select');
    const btnErs = document.getElementById('sbx-mode-erase');
    if (btnDep) {
      btnDep.disabled = !sb.deployKind;
      btnDep.classList.toggle('selected', sb.deployMode === 'DEPLOY');
    }
    if (btnDrg) {
      btnDrg.classList.toggle('selected', sb.deployMode === 'DRAG');
    }
    if (btnSel) {
      btnSel.classList.toggle('selected', sb.deployMode === 'SELECT');
    }
    if (btnErs) {
      btnErs.classList.toggle('selected', sb.deployMode === 'ERASE');
    }

    const btnDepAll = document.getElementById('sbx-dep-all');
    if (btnDepAll) {
      const isAll = allCount > 0 && sel.size === allCount;
      btnDepAll.textContent = isAll ? `ALL(${sel.size})` : 'ALL';
      btnDepAll.classList.toggle('is-on', isAll);
      btnDepAll.disabled = allCount === 0;
    }

    const btnDepSnap = document.getElementById('sbx-dep-snap');
    if (btnDepSnap) {
      const st = sb.snapStep || 0;
      btnDepSnap.textContent = st > 0 ? `SNAP:${st}` : 'SNAP:OFF';
      btnDepSnap.classList.toggle('is-on', st > 0);
    }
    const btnDepMirror = document.getElementById('sbx-dep-mirror');
    if (btnDepMirror) {
      btnDepMirror.textContent = sb.mirrorX ? 'MIR:ON' : 'MIR:OFF';
      btnDepMirror.classList.toggle('is-on', !!sb.mirrorX);
    }
    const btnDepUndo = document.getElementById('sbx-dep-undo');
    if (btnDepUndo) {
      const uLen = Array.isArray(sb.undoStack) ? sb.undoStack.length : 0;
      btnDepUndo.disabled = uLen === 0;
      btnDepUndo.textContent = uLen > 0 ? `UNDO(${uLen})` : 'UNDO';
    }
  }

  // Sync Designer Drawer Tab widgets
  if (sb.drawerOpen && isDesTab) {
    syncDesignerDrawerUI(game);
  }

  const btnTools = document.getElementById('sbx-btn-tools');
  if (btnTools) {
    btnTools.textContent = sb.drawerOpen ? 'TOOLS ▲' : 'TOOLS ▼';
    btnTools.classList.toggle('is-open', sb.drawerOpen);
  }

  const btnAi = document.getElementById('sbx-btn-ai');
  if (btnAi) {
    btnAi.textContent = game.sandboxIdle ? 'AI:IDLE' : 'AI:ATK';
    btnAi.className = `sbx-corner-btn ${game.sandboxIdle ? 'is-idle' : 'is-attack'}`;
  }

  const btnAiDrawer = document.getElementById('sbx-drawer-ai');
  if (btnAiDrawer) {
    btnAiDrawer.textContent = game.sandboxIdle ? 'ENEMIES: IDLE' : 'ENEMIES: ATTACK';
    btnAiDrawer.className = `sbx-action-btn ${game.sandboxIdle ? 'amber' : 'danger'}`;
  }

  const btnAnim = document.getElementById('sbx-btn-anim');
  if (btnAnim) {
    btnAnim.textContent = game.sandboxPauseAnim ? 'ANIM:OFF' : 'ANIM:ON';
    btnAnim.className = `sbx-corner-btn ${game.sandboxPauseAnim ? 'is-paused' : ''}`;
  }

  const btnAnimDrawer = document.getElementById('sbx-drawer-anim');
  if (btnAnimDrawer) {
    btnAnimDrawer.textContent = game.sandboxPauseAnim ? 'IDLE ANIM: PAUSED' : 'IDLE ANIM: ON';
    btnAnimDrawer.className = `sbx-action-btn ${game.sandboxPauseAnim ? 'amber' : 'secondary'}`;
  }

  const btnBg = document.getElementById('sbx-btn-toggle-bg');
  if (btnBg) {
    btnBg.textContent = game.sandboxHideBg ? 'ENDFRAME BG: OFF' : 'ENDFRAME BG: ON';
    btnBg.className = `sbx-action-btn ${game.sandboxHideBg ? 'secondary' : 'primary'}`;
  }

  const btnGrid = document.getElementById('sbx-btn-toggle-grid');
  if (btnGrid) {
    btnGrid.textContent = game.sandboxShowGrid ? 'MEASURE GRID: ON' : 'MEASURE GRID: OFF';
    btnGrid.className = `sbx-action-btn ${game.sandboxShowGrid ? 'emerald' : 'secondary'}`;
  }

  const btnDual = document.getElementById('sbx-btn-dual');
  if (btnDual) {
    btnDual.textContent = `DUAL:${game.player.dual ? 'ON' : 'OFF'}`;
    btnDual.className = `sbx-corner-btn ${game.player.dual ? 'is-on' : ''}`;
  }

  const btnDualDrawer = document.getElementById('sbx-drawer-dual');
  if (btnDualDrawer) {
    btnDualDrawer.textContent = `DUAL FIGHTER: ${game.player.dual ? 'ON' : 'OFF'}`;
    btnDualDrawer.className = `sbx-action-btn ${game.player.dual ? 'emerald' : 'secondary'}`;
  }

  // Infinite vs Limited Lives toggle + Gain / Delete Lives + Prism Shield Passive button
  const isInfLives = game.sandboxInfiniteLives !== false;
  const btnLivesInf = document.getElementById('sbx-lives-inf');
  const btnLivesLim = document.getElementById('sbx-lives-lim');
  if (btnLivesInf) btnLivesInf.classList.toggle('selected', isInfLives);
  if (btnLivesLim) btnLivesLim.classList.toggle('selected', !isInfLives);

  const kicker = document.getElementById('sbx-drawer-kicker');
  if (kicker) {
    kicker.textContent = isInfLives
      ? '// INFINITE LIVES • LIVE TESTING //'
      : `// LIMITED LIVES (${game.lives}/5 • AUTO-LOOP) //`;
  }

  const btnGainLife = document.getElementById('sbx-btn-gain-life');
  if (btnGainLife) {
    if (isInfLives) {
      btnGainLife.textContent = '+1 LIFE (1UP)';
    } else if (game.lives >= 5 && !game.player.dual) {
      btnGainLife.textContent = '+1 LIFE -> DUAL!';
    } else if (game.lives >= 5 && game.player.dual) {
      btnGainLife.textContent = game.prismShieldUsedThisMatch
        ? '+1 LIFE -> READY (PRISM USED)'
        : '+1 LIFE -> PRISM!';
    } else {
      btnGainLife.textContent = `+1 LIFE (${game.lives}/5)`;
    }
  }

  const btnDelLife = document.getElementById('sbx-btn-del-life');
  if (btnDelLife) {
    btnDelLife.textContent = isInfLives ? '-1 LIFE (LIMITED)' : `-1 LIFE (${game.lives}/5)`;
  }

  const btnPrismDrawer = document.getElementById('sbx-btn-prism-shield');
  if (btnPrismDrawer && game.player) {
    const p = game.player;
    const mHp = p.prismShieldMain || 0;
    const wHp = p.dual ? (p.prismShieldWing || 0) : 0;
    const hasPrism = mHp > 0 || wHp > 0;
    btnPrismDrawer.textContent = hasPrism
      ? (p.dual ? `PRISM SHIELD: ${mHp}+${wHp} HP` : `PRISM SHIELD: ${mHp}/${PRISM_SHIELD_HP} HP`)
      : 'PRISM SHIELD: OFF';
    btnPrismDrawer.className = `sbx-action-btn ${hasPrism ? 'prism-on' : 'secondary'}`;
  }

  const btnHardMode = document.getElementById('sbx-btn-hard-mode');
  if (btnHardMode) {
    btnHardMode.textContent = game.hardMode ? 'HARD MODE: ON' : 'HARD MODE: OFF';
    btnHardMode.className = `sbx-action-btn ${game.hardMode ? 'hard-on' : 'secondary'}`;
  }

  const btnSkin = document.getElementById('sbx-btn-skin');
  if (btnSkin) {
    const skinMeta = getAurexSkinMeta(game.aurexSkin);
    btnSkin.textContent = `SHIP: ${skinMeta.name}`;
    btnSkin.className = `sbx-action-btn ${skinMeta.id === 'saturn_32bit' ? 'primary' : 'amber'}`;
  }

  const btnEnemySkin = document.getElementById('sbx-btn-enemy-skin');
  if (btnEnemySkin) {
    const enemyMeta = getEnemySkinMeta(game.enemySkin);
    btnEnemySkin.textContent = `ENEMIES: ${enemyMeta.name}`;
    btnEnemySkin.className = `sbx-action-btn ${enemyMeta.id === 'saturn_fleet' ? 'emerald' : 'amber'}`;
  }

  const btnFieldInf = document.getElementById('sbx-field-mode-inf');
  const btnFieldTimed = document.getElementById('sbx-field-mode-timed');
  if (btnFieldInf) btnFieldInf.classList.toggle('selected', !!sb.fieldIndefinite);
  if (btnFieldTimed) btnFieldTimed.classList.toggle('selected', !sb.fieldIndefinite);

  document.querySelectorAll('.sbx-field-chip').forEach((chip) => {
    const isOn = !!(game.fieldDebuff && game.fieldDebuff.type === chip.dataset.fieldId);
    chip.classList.toggle('is-active', isOn);
  });

  const btnCapTouch = document.getElementById('sbx-cap-mode-touch');
  const btnCapFloat = document.getElementById('sbx-cap-mode-float');
  const btnCapReady = document.getElementById('sbx-cap-mode-ready');
  if (btnCapTouch) btnCapTouch.classList.toggle('selected', sb.capsuleDeployMode === 'TOUCH');
  if (btnCapFloat) btnCapFloat.classList.toggle('selected', sb.capsuleDeployMode === 'FLOAT');
  if (btnCapReady) btnCapReady.classList.toggle('selected', sb.capsuleDeployMode === 'READY');

  const btnTrainNorm = document.getElementById('sbx-train-normal');
  const btnTrainHard = document.getElementById('sbx-train-hard');
  if (btnTrainNorm) btnTrainNorm.classList.toggle('selected', !sb.trainingHard);
  if (btnTrainHard) btnTrainHard.classList.toggle('selected', sb.trainingHard);

  const btnTrainStart = document.getElementById('sbx-btn-start-training');
  const btnTrainStop = document.getElementById('sbx-btn-stop-training');
  if (btnTrainStart) {
    btnTrainStart.textContent = game.sandboxTrainingRound
      ? `RESTART SEC ${String(sb.trainingSec).padStart(2, '0')}`
      : 'START TRAINING ROUND';
  }
  if (btnTrainStop) {
    btnTrainStop.classList.toggle('hidden', !game.sandboxTrainingRound);
  }

  const btnChStart = document.getElementById('sbx-btn-start-challenge');
  const btnChStop = document.getElementById('sbx-btn-stop-challenge');
  if (btnChStart) {
    btnChStart.textContent = game.sandboxChallengeTest ? 'RESTART CHALLENGE' : 'START CHALLENGE';
  }
  if (btnChStop) {
    btnChStop.classList.toggle('hidden', !game.sandboxChallengeTest);
  }
  const selChallenge = document.getElementById('sbx-sel-challenge');
  if (selChallenge && selChallenge.value !== sb.challengeKey) {
    selChallenge.value = sb.challengeKey;
  }

  // Sync selects
  const selFmt = document.getElementById('sbx-sel-formation');
  if (selFmt && selFmt.value !== sb.formation) selFmt.value = sb.formation;
  const selEntry = document.getElementById('sbx-sel-entry');
  if (selEntry && selEntry.value !== sb.entry) selEntry.value = sb.entry;
  const selSway = document.getElementById('sbx-sel-sway');
  if (selSway && selSway.value !== sb.sway) selSway.value = sb.sway;
  const selTier = document.getElementById('sbx-sel-tier');
  if (selTier) {
    const val = sb.hardTier ? 'HARD' : String(sb.tierSec);
    if (selTier.value !== val) selTier.value = val;
  }
  const tierPreset = getFormationTierPreset(sb.formation);
  const tierLabel = document.getElementById('sbx-tier-label');
  if (tierLabel) {
    tierLabel.textContent = 'SECTOR LEVEL';
  }
  const tierHint = document.getElementById('sbx-tier-hint');
  if (tierHint) {
    tierHint.textContent = tierPreset.hint;
    tierHint.classList.toggle('is-fixed', !!tierPreset.fixedRoster);
  }
  const selTrainSec = document.getElementById('sbx-sel-train-sec');
  if (selTrainSec && Number(selTrainSec.value) !== sb.trainingSec) {
    selTrainSec.value = String(sb.trainingSec);
  }

  // Highlight active deploy chip
  document.querySelectorAll('.sbx-deploy-chip').forEach((chip) => {
    const isSel = sb.deployKind === chip.dataset.kind && sb.deployValue === chip.dataset.value && sb.deployMode !== 'OFF';
    chip.classList.toggle('selected', isSel);
  });
}

function populateSandboxDom(game) {
  const selFmt = document.getElementById('sbx-sel-formation');
  if (selFmt && selFmt.options.length === 0) {
    const addGroup = (label, list) => {
      const og = document.createElement('optgroup');
      og.label = label;
      for (const id of list) {
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = id.replaceAll('_', ' ');
        og.appendChild(opt);
      }
      selFmt.appendChild(og);
    };
    addGroup('BASE FORMATIONS (5)', BASE_FORMATION_STYLES);
    addGroup('VANGUARD FORMATIONS [SEC 01 W2+] (2)', VANGUARD_FORMATIONS);
    addGroup('BREACH FORMATIONS [SEC 03+] (3)', BREACH_FORMATIONS);
    addGroup('CENTOID FORMATIONS [SEC 04+] (4)', CENTOID_FORMATIONS);
    addGroup('BIT BUG FORMATIONS [SEC 04+ / 10+] (2)', BIT_BUG_FORMATIONS);
    addGroup('MIRAI LEGION FORMATIONS [SEC 05+] (3)', MIRAI_FORMATIONS);
    addGroup('WRAITH FORMATIONS [SEC 05+ / HARD] (3)', WRAITH_FORMATIONS);
    addGroup('SENTRY FORMATIONS [SEC 06+] (3)', SENTRY_FORMATIONS);
    addGroup('PULSAR FORMATIONS [SEC 07+] (4)', PULSAR_FORMATIONS);
    addGroup('CENTOPHAGE FORMATIONS [SEC 08+] (5)', CENTOPHAGE_FORMATIONS);
    addGroup('METAMORPH FORMATIONS [SEC 09+] (2)', METAMORPH_FORMATIONS);
    addGroup('GHOST FORMATIONS [SEC 10+ / HARD] (4)', GHOST_FORMATIONS);
    addGroup('MALWARE SYNDICATE [HARD / W4] (5)', MALWARE_SYNDICATE_FORMATIONS);
  }
  refreshCustomFormationDropdown(game);

  const selEntry = document.getElementById('sbx-sel-entry');
  if (selEntry && selEntry.options.length === 0) {
    for (const id of ENTRY_PATTERNS) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = id.replaceAll('_', ' ');
      selEntry.appendChild(opt);
    }
  }

  const selSway = document.getElementById('sbx-sel-sway');
  if (selSway && selSway.options.length === 0) {
    for (const id of SWAY_MODES) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = id.replaceAll('_', ' ');
      selSway.appendChild(opt);
    }
  }

  const selTier = document.getElementById('sbx-sel-tier');
  if (selTier && selTier.options.length === 0) {
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach((s) => {
      const opt = document.createElement('option');
      opt.value = String(s);
      opt.textContent = `SEC ${String(s).padStart(2, '0')} FLEET`;
      selTier.appendChild(opt);
    });
    const hardOpt = document.createElement('option');
    hardOpt.value = 'HARD';
    hardOpt.textContent = 'HARD FLEET (MASTERS)';
    selTier.appendChild(hardOpt);
  }

  const selTrainSec = document.getElementById('sbx-sel-train-sec');
  if (selTrainSec && selTrainSec.options.length === 0) {
    for (let s = 1; s <= 12; s++) {
      const opt = document.createElement('option');
      opt.value = String(s);
      opt.textContent = `SECTOR ${String(s).padStart(2, '0')}`;
      selTrainSec.appendChild(opt);
    }
  }

  const selChallenge = document.getElementById('sbx-sel-challenge');
  if (selChallenge && selChallenge.options.length === 0) {
    const newModes = EXTRA_ROUND_MODES.slice(4);
    const classicModes = EXTRA_ROUND_MODES.slice(0, 4);
    const addChallengeGroup = (label, entries) => {
      const og = document.createElement('optgroup');
      og.label = label;
      for (const item of entries) {
        const opt = document.createElement('option');
        opt.value = item.value;
        opt.textContent = item.label;
        og.appendChild(opt);
      }
      selChallenge.appendChild(og);
    };
    addChallengeGroup(
      `NEW SPECIALIST CHALLENGES (${newModes.length})`,
      newModes.map(m => ({ value: `EXTRA:${m.id}`, label: m.title }))
    );
    addChallengeGroup(
      'CLASSIC EXTRA CHALLENGES (4)',
      classicModes.map(m => ({ value: `EXTRA:${m.id}`, label: m.title }))
    );
    addChallengeGroup('STANDARD CHALLENGE STAGES (4)', [
      { value: 'STD:1', label: 'CH.01 // CLASSIC DATA STREAM' },
      { value: 'STD:2', label: 'CH.02 // ELITE RAIDERS + EXTRAS' },
      { value: 'STD:3', label: 'CH.03 // MASTER ESCORTS + EXTRAS' },
      { value: 'STD:4', label: 'CH.04 // TRIPLE MASTERS OVERDRIVE' }
    ]);
  }

  const enemyGrid = document.getElementById('sbx-enemy-grid');
  if (enemyGrid && enemyGrid.childElementCount === 0) {
    for (const en of SANDBOX_ENEMIES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sbx-chip sbx-deploy-chip ${en.cls}`;
      btn.dataset.kind = 'ENEMY';
      btn.dataset.value = en.id;
      btn.textContent = en.label;
      btn.addEventListener('click', () => {
        if (!game.sandbox) return;
        game.sandbox.deployKind = 'ENEMY';
        game.sandbox.deployValue = en.id;
        game.sandbox.deployLabel = en.label;
        game.sandbox.deployMode = 'DEPLOY';
        game.sandbox.drawerOpen = false;
        game.spawnPopup(LOGICAL_W * 0.5, 190, `DEPLOY: ${en.label}`, COLORS.cyan, 1.1);
        syncSandboxUI(game);
      });
      enemyGrid.appendChild(btn);
    }
  }

  const capGrid = document.getElementById('sbx-capsule-grid');
  if (capGrid && capGrid.childElementCount === 0) {
    for (const cap of SANDBOX_CAPSULES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sbx-chip sbx-deploy-chip ${cap.cls}`;
      btn.dataset.kind = 'CAPSULE';
      btn.dataset.value = cap.id;
      btn.textContent = cap.label;
      btn.addEventListener('click', () => {
        if (!game.sandbox) return;
        if (game.sandbox.capsuleDeployMode === 'FLOAT') {
          spawnCapsule(game, 0, 0, cap.id, 'FLOAT');
          game.sandbox.drawerOpen = false;
          syncSandboxUI(game);
        } else if (game.sandbox.capsuleDeployMode === 'READY') {
          const beforeTypes = getReadyDistinctTypes(game);
          const goesToHiddenQueue = beforeTypes.length >= MAX_READY_SLOTS && !beforeTypes.includes(cap.id);
          queueReadyPowerup(game, cap.id);
          game.sandbox.drawerOpen = false;
          game.synth.playRescue();
          game.spawnPopup(
            LOGICAL_W * 0.5,
            190,
            goesToHiddenQueue ? `${cap.label} QUEUED (${MAX_READY_SLOTS}/${MAX_READY_SLOTS})` : `${cap.label} READY!`,
            COLORS.gold,
            1.2
          );
          updateStatusPills(game);
          syncSandboxUI(game);
        } else {
          game.sandbox.deployKind = 'CAPSULE';
          game.sandbox.deployValue = cap.id;
          game.sandbox.deployLabel = `${cap.label} CAP`;
          game.sandbox.deployMode = 'DEPLOY';
          game.sandbox.drawerOpen = false;
          game.spawnPopup(LOGICAL_W * 0.5, 190, `PLACE: ${cap.label} CAP`, COLORS.gold, 1.1);
          syncSandboxUI(game);
        }
      });
      capGrid.appendChild(btn);
    }
  }

  // Bottom-Left Collapsible Power-Up Direct Selector List
  const pwrTrayList = document.getElementById('sbx-pwr-tray-list');
  if (pwrTrayList && pwrTrayList.childElementCount === 0) {
    for (const cap of SANDBOX_CAPSULES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sbx-pwr-item sbx-pwr-chip ${cap.cls}`;
      btn.dataset.pwr = cap.id;
      btn.innerHTML = `<span>${cap.label}</span><span class="sbx-pwr-mark">+</span>`;
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.synth.unlock();
        if (isGaugeBurnActive(game) && cap.id !== 'PURGE') {
          if (game.synth && game.synth.playArmorPing) game.synth.playArmorPing();
          game.spawnPopup(game.player.x, game.player.y - 30, 'GAUGE BURNING — ONLY PURGE!', COLORS.ghostViolet || '#b46bff', 1.15);
          syncSandboxPowerupTray(game);
          return;
        }
        if (hasPowerup(game, cap.id)) {
          const canAddSecondBeacon =
            cap.id === 'BEACON' &&
            game.pulseBeaconState &&
            game.pulseBeaconState.phase === 'PLACED' &&
            Array.isArray(game.pulseBeaconState.beacons) &&
            game.pulseBeaconState.beacons.length < 2;
          if (canAddSecondBeacon) {
            collectCapsule(game, { type: cap.id, x: game.player.x, y: game.player.y });
          } else {
            removePowerupSlot(game, cap.id, true);
            updateStatusPills(game);
          }
        } else {
          collectCapsule(game, { type: cap.id, x: game.player.x, y: game.player.y });
        }
        syncSandboxPowerupTray(game);
      });
      pwrTrayList.appendChild(btn);
    }
  }

  // Extensible Field Buffs / Debuffs Grid
  const fieldGrid = document.getElementById('sbx-field-grid');
  if (fieldGrid && fieldGrid.childElementCount === 0) {
    for (const eff of SANDBOX_FIELD_EFFECTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sbx-chip sbx-field-chip ${eff.cls}`;
      btn.dataset.fieldId = eff.id;
      btn.innerHTML = `<span>${eff.label}</span><span class="sbx-field-sub">${eff.sub}</span>`;
      btn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.synth.unlock();
        const alreadyActive = game.fieldDebuff && game.fieldDebuff.type === eff.id;
        if (alreadyActive) {
          game.fieldDebuff = null;
          game.spawnPopup(LOGICAL_W * 0.5, 190, `${eff.label} OFF`, COLORS.white, 1.0);
        } else {
          const isIndef = !!(game.sandbox && game.sandbox.fieldIndefinite);
          game.fieldDebuff = {
            type: eff.id,
            timer: eff.dur,
            maxTimer: eff.dur,
            indefinite: isIndef
          };
          game.synth.playDebuff(eff.id === 'RED');
          game.spawnPopup(
            LOGICAL_W * 0.5,
            190,
            `${eff.label} ${isIndef ? '[∞]' : `[${eff.dur.toFixed(0)}s]`}`,
            eff.id === 'RED' ? COLORS.nullRed : COLORS.cyan,
            1.2
          );
        }
        updateStatusPills(game);
        syncSandboxUI(game);
      });
      fieldGrid.appendChild(btn);
    }
  }
}

export function bindSandboxEvents(game) {
  populateSandboxDom(game);

  document.getElementById('btn-open-sandbox')?.addEventListener('click', () => startSandboxMode(game));

  document.getElementById('sbx-btn-exit')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    game.returnToMainMenu();
  });

  document.getElementById('sbx-btn-tools')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    setSandboxDrawerOpen(game, !game.sandbox.drawerOpen);
  });

  document.getElementById('sbx-btn-close-drawer')?.addEventListener('click', () => {
    setSandboxDrawerOpen(game, false);
  });

  const toggleAi = (e) => {
    if (e && e.currentTarget) e.currentTarget.blur();
    game.sandboxIdle = !game.sandboxIdle;
    game.spawnPopup(
      LOGICAL_W * 0.5,
      200,
      game.sandboxIdle ? 'ENEMIES: IDLE MODE' : 'ENEMIES: ATTACK MODE',
      game.sandboxIdle ? COLORS.amber : COLORS.nullRed,
      1.1
    );
    syncSandboxUI(game);
  };
  document.getElementById('sbx-btn-ai')?.addEventListener('click', toggleAi);
  document.getElementById('sbx-drawer-ai')?.addEventListener('click', toggleAi);

  const toggleAnim = (e) => {
    if (e && e.currentTarget) e.currentTarget.blur();
    game.sandboxPauseAnim = !game.sandboxPauseAnim;
    game.spawnPopup(
      LOGICAL_W * 0.5,
      200,
      game.sandboxPauseAnim ? 'IDLE ANIM: PAUSED' : 'IDLE ANIM: RESUMED',
      game.sandboxPauseAnim ? COLORS.purpleBright : COLORS.cyan,
      1.05
    );
    syncSandboxUI(game);
  };
  document.getElementById('sbx-btn-anim')?.addEventListener('click', toggleAnim);
  document.getElementById('sbx-drawer-anim')?.addEventListener('click', toggleAnim);

  document.getElementById('sbx-btn-toggle-bg')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    game.sandboxHideBg = !game.sandboxHideBg;
    syncSandboxUI(game);
  });

  document.getElementById('sbx-btn-toggle-grid')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    game.sandboxShowGrid = !game.sandboxShowGrid;
    syncSandboxUI(game);
  });

  const toggleDual = (e) => {
    if (e && e.currentTarget) e.currentTarget.blur();
    game.player.dual = !game.player.dual;
    syncBitRenderDualTransition(game);
    syncWingBladesDualTransition(game);
    game.clampPlayerPosition();
    game.synth.playRescue();
    game.spawnPopup(
      game.player.x,
      game.player.y - 30,
      game.player.dual ? 'DUAL-FIGHTER ON' : 'SINGLE FIGHTER',
      COLORS.emerald,
      1.1
    );
    updateHUD(game);
    updateStatusPills(game);
    syncSandboxUI(game);
  };
  document.getElementById('sbx-btn-dual')?.addEventListener('click', toggleDual);
  document.getElementById('sbx-drawer-dual')?.addEventListener('click', toggleDual);

  // Training Lives Mode (Infinite vs Limited with auto-loop, zero Game Over!) + Gain / Delete Lives
  const setLivesInfinite = (inf) => (e) => {
    if (e && e.currentTarget) e.currentTarget.blur();
    game.synth.unlock();
    game.sandboxInfiniteLives = !!inf;
    if (!game.sandboxInfiniteLives) {
      game.lives = clamp(game.lives || 3, 1, 5);
      game.spawnPopup(LOGICAL_W * 0.5, 195, `LIMITED LIVES (${game.lives}/5 • AUTO-LOOP)`, COLORS.emerald, 1.25);
    } else {
      game.spawnPopup(LOGICAL_W * 0.5, 195, 'INFINITE LIVES ON', COLORS.cyan, 1.15);
    }
    updateHUD(game);
    syncSandboxUI(game);
  };
  document.getElementById('sbx-lives-inf')?.addEventListener('click', setLivesInfinite(true));
  document.getElementById('sbx-lives-lim')?.addEventListener('click', setLivesInfinite(false));

  document.getElementById('sbx-btn-gain-life')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    game.synth.unlock();
    if (game.sandboxInfiniteLives !== false) {
      game.sandboxInfiniteLives = false;
      game.lives = 3;
    }
    // Uses real grantExtraLife() so 5 lives -> Dual Fighter and 5 lives + Dual -> Prism Shield work identically to live play!
    game.grantExtraLife();
  });

  document.getElementById('sbx-btn-del-life')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    game.synth.unlock();
    if (game.sandboxInfiniteLives !== false) {
      game.sandboxInfiniteLives = false;
      game.lives = 3;
    }
    game.lives--;
    if (game.lives <= 0) {
      // Training mode never shows Game Over — loops back to default 3 limited lives!
      game.lives = 3;
      game.synth.playRescue();
      game.spawnPopup(game.player.x, game.player.y - 34, 'LIVES LOOPED -> 3', COLORS.emerald, 1.3);
    } else {
      game.synth.playArmorPing();
      game.spawnPopup(game.player.x, game.player.y - 34, `LIFE -1 (${game.lives}/5)`, COLORS.nullRed, 1.15);
    }
    updateHUD(game);
    syncSandboxUI(game);
  });

  // Light Prism Aura Shield Passive Toggle (8 HP per active fighter independently)
  const togglePrismShield = (e) => {
    if (e && e.currentTarget) e.currentTarget.blur();
    game.synth.unlock();
    const p = game.player;
    if (!p) return;
    const allActive = (p.prismShieldMain || 0) > 0 && (!p.dual || (p.prismShieldWing || 0) > 0);
    if (allActive) {
      if ((p.prismShieldMain || 0) > 0 && game.spawnGlitchBlast) {
        game.spawnGlitchBlast(p.dual ? p.x - 14 : p.x, p.y, 34, 'PRISM_DISSOLVE');
      }
      if (p.dual && (p.prismShieldWing || 0) > 0 && game.spawnGlitchBlast) {
        game.spawnGlitchBlast(p.x + 14, p.y, 34, 'PRISM_DISSOLVE');
      }
      p.prismShieldMain = 0;
      p.prismShieldWing = 0;
      p.prismShieldMainIframes = 0;
      p.prismShieldWingIframes = 0;
      p.prismShieldMainFlash = 0;
      p.prismShieldWingFlash = 0;
      if (game.synth && game.synth.playPrismGlitch) game.synth.playPrismGlitch();
      game.spawnPopup(p.x, p.y - 30, 'PRISM SHIELD OFF', '#ff52c8', 1.1);
    } else {
      p.prismShieldMain = PRISM_SHIELD_HP;
      p.prismShieldWing = p.dual ? PRISM_SHIELD_HP : 0;
      p.prismShieldMainIframes = 0;
      p.prismShieldWingIframes = 0;
      p.prismShieldMainFlash = 0;
      p.prismShieldWingFlash = 0;
      if (game.synth && game.synth.playPrismReveal) game.synth.playPrismReveal('CYAN');
      else game.synth.playRescue();
      game.spawnPopup(
        p.x,
        p.y - 32,
        p.dual ? `PRISM SHIELD (${PRISM_SHIELD_HP} HP x2)` : `PRISM SHIELD (${PRISM_SHIELD_HP} HP)`,
        '#7efaff',
        1.25
      );
    }
    updateHUD(game);
    syncSandboxUI(game);
  };
  document.getElementById('sbx-btn-prism-shield')?.addEventListener('click', togglePrismShield);
  document.getElementById('sbx-btn-quick-prism')?.addEventListener('click', togglePrismShield);

  // Bottom Deploy / Drag / Stop Controls
  document.getElementById('sbx-mode-deploy')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox || !game.sandbox.deployKind) return;
    game.sandbox.deployMode = 'DEPLOY';
    game.sandboxDrag = null;
    syncSandboxUI(game);
  });

  const enterDragMode = (e) => {
    if (e && e.currentTarget) e.currentTarget.blur();
    if (!game.sandbox) return;
    game.sandbox.deployMode = 'DRAG';
    game.sandbox.drawerOpen = false;
    game.sandboxDrag = null;
    game.spawnPopup(LOGICAL_W * 0.5, 195, 'DRAG ANY ENEMY, CAPSULE OR SHIP', COLORS.emerald, 1.15);
    syncSandboxUI(game);
  };
  document.getElementById('sbx-mode-drag')?.addEventListener('click', enterDragMode);
  document.getElementById('sbx-btn-start-drag')?.addEventListener('click', enterDragMode);

  document.getElementById('sbx-mode-stop')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    disarmSandboxDeploy(game);
  });

  document.getElementById('sbx-btn-clear')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    clearSandboxArena(game, false);
    game.spawnPopup(LOGICAL_W * 0.5, 200, 'ARENA CLEARED', COLORS.cyan, 1.0);
  });

  document.getElementById('sbx-btn-hard-mode')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    game.hardMode = !game.hardMode;
    game.spawnPopup(
      LOGICAL_W * 0.5,
      195,
      game.hardMode ? 'SANDBOX HARD MODE: ON' : 'SANDBOX HARD MODE: OFF',
      game.hardMode ? COLORS.nullRed : COLORS.cyan,
      1.15
    );
    syncSandboxUI(game);
    updateHUD(game);
  });

  const openSandboxSkins = (tab = 'SHIPS') => (e) => {
    if (e && e.currentTarget) e.currentTarget.blur();
    game.synth.unlock();
    game.skinsTab = tab;
    openModal(game, 'SKINS', 'SANDBOX');
  };
  document.getElementById('sbx-btn-skin')?.addEventListener('click', openSandboxSkins('SHIPS'));
  document.getElementById('sbx-btn-enemy-skin')?.addEventListener('click', openSandboxSkins('ENEMIES'));
  document.getElementById('sbx-btn-open-skins')?.addEventListener('click', openSandboxSkins('SHIPS'));

  document.getElementById('sbx-field-mode-inf')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    game.sandbox.fieldIndefinite = true;
    if (game.fieldDebuff) {
      game.fieldDebuff.indefinite = true;
      game.fieldDebuff.timer = game.fieldDebuff.maxTimer;
    }
    updateStatusPills(game);
    syncSandboxUI(game);
  });

  document.getElementById('sbx-field-mode-timed')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    game.sandbox.fieldIndefinite = false;
    if (game.fieldDebuff) {
      game.fieldDebuff.indefinite = false;
      game.fieldDebuff.timer = game.fieldDebuff.maxTimer;
    }
    updateStatusPills(game);
    syncSandboxUI(game);
  });

  const clearPowerupsAction = (e) => {
    if (e && e.currentTarget) e.currentTarget.blur();
    clearActivePowerup(game);
    game.player.slowTimer = 0;
    game.player.dmgDebuffTimer = 0;
    game.player.fireJamTimer = 0;
    game.player.sparkSlowTimer = 0;
    game.player.pwrDmgDebuffTimer = 0;
    game.player.gaugeBurnTimer = 0;
    game.player.ghostFireAuraTimer = 0;
    game.player.bitRenderCooldown = 0;
    game.ghostFlames = [];
    game.bitRenderShots = [];
    game.bitRenderSlashes = [];
    resetForceQuitState(game);
    if (game.fieldDebuff && !game.fieldDebuff.indefinite) {
      game.fieldDebuff = null;
    }
    updateStatusPills(game);
    syncSandboxPowerupTray(game);
    game.spawnPopup(game.player.x, game.player.y - 28, 'POWER-UPS CLEARED', COLORS.white, 1.0);
  };
  document.getElementById('sbx-btn-clear-pwr')?.addEventListener('click', clearPowerupsAction);
  document.getElementById('sbx-btn-quick-clear-pwr')?.addEventListener('click', clearPowerupsAction);

  document.getElementById('sbx-btn-pwr-tray')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    game.sandbox.pwrTrayOpen = !game.sandbox.pwrTrayOpen;
    syncSandboxPowerupTray(game);
  });

  document.getElementById('sbx-btn-collapse-corner')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    game.sandbox.cornerCollapsed = !game.sandbox.cornerCollapsed;
    if (game.sandbox.cornerCollapsed) {
      game.sandbox.pwrTrayOpen = false;
    }
    syncSandboxPowerupTray(game);
  });

  document.getElementById('sbx-btn-collapse-left')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    game.sandbox.leftCornerCollapsed = !game.sandbox.leftCornerCollapsed;
    syncSandboxPowerupTray(game);
  });

  document.getElementById('sbx-btn-ruler')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    game.sandboxShowRuler = !game.sandboxShowRuler;
    syncSandboxPowerupTray(game);
  });

  document.getElementById('sbx-btn-reset-pos')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    const p = game.player;
    if (!p) return;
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
    p.alive = true;
    p.respawnTimer = 0;
    p.capturedById = null;
    if (game.fighterClones && game.fighterClones.length > 0) {
      for (const cl of game.fighterClones) {
        if (!cl.detached) {
          cl.x = clamp(p.x + (cl.ox || 0), 20, LOGICAL_W - 20);
          cl.y = clamp(p.y + (cl.oy || 0), PLAYER_MIN_Y, LOGICAL_H - 18);
        }
      }
    }
    game.spawnPopup(p.x, p.y - 28, 'POS RESET (0,0)', COLORS.emerald, 0.95);
  });

  document.getElementById('sbx-pwr-all')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    game.synth.unlock();
    if (isGaugeBurnActive(game)) {
      if (game.synth && game.synth.playArmorPing) game.synth.playArmorPing();
      game.spawnPopup(game.player.x, game.player.y - 30, 'GAUGE BURNING — USE PURGE OR CLR PWR', COLORS.ghostViolet || '#b46bff', 1.15);
      syncSandboxPowerupTray(game);
      return;
    }
    // Fresh random selection of MAX_ACTIVE_POWERUPS (6) from all unlocked Sandbox capsules!
    clearActivePowerup(game);
    const pool = [...SANDBOX_CAPSULES];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const chosen = pool.slice(0, Math.min(MAX_ACTIVE_POWERUPS, pool.length));
    for (const cap of chosen) {
      collectCapsule(game, { type: cap.id, x: game.player.x, y: game.player.y });
    }
    game.spawnPopup(
      game.player.x,
      game.player.y - 34,
      `RANDOM ${chosen.length} POWER-UPS!`,
      COLORS.gold,
      1.3
    );
    syncSandboxPowerupTray(game);
  });

  document.getElementById('sbx-sel-formation')?.addEventListener('change', (e) => {
    if (!game.sandbox) return;
    game.sandbox.formation = e.target.value;
    const preset = getFormationTierPreset(e.target.value);
    if (preset.defaultSec !== null) {
      game.sandbox.hardTier = !!preset.defaultHard;
      game.sandbox.tierSec = preset.defaultSec;
    }
    syncSandboxUI(game);
  });
  document.getElementById('sbx-sel-entry')?.addEventListener('change', (e) => {
    if (game.sandbox) game.sandbox.entry = e.target.value;
  });
  document.getElementById('sbx-sel-sway')?.addEventListener('change', (e) => {
    if (game.sandbox) {
      game.sandbox.sway = e.target.value;
      game.swayMode = e.target.value; // Live preview sway rhythm immediately!
    }
  });
  document.getElementById('sbx-sel-tier')?.addEventListener('change', (e) => {
    if (!game.sandbox) return;
    if (e.target.value === 'HARD') {
      game.sandbox.hardTier = true;
      game.sandbox.tierSec = 6;
    } else {
      game.sandbox.hardTier = false;
      game.sandbox.tierSec = clamp(parseInt(e.target.value, 10) || 7, 1, 12);
    }
  });

  document.getElementById('sbx-btn-spawn-entry')?.addEventListener('click', () => {
    spawnSandboxFormation(game, false);
  });
  document.getElementById('sbx-btn-set-instant')?.addEventListener('click', () => {
    spawnSandboxFormation(game, true);
  });

  document.getElementById('sbx-cap-mode-touch')?.addEventListener('click', () => {
    if (game.sandbox) {
      game.sandbox.capsuleDeployMode = 'TOUCH';
      syncSandboxUI(game);
    }
  });
  document.getElementById('sbx-cap-mode-float')?.addEventListener('click', () => {
    if (game.sandbox) {
      game.sandbox.capsuleDeployMode = 'FLOAT';
      if (game.sandbox.deployKind === 'CAPSULE') disarmSandboxDeploy(game);
      else syncSandboxUI(game);
    }
  });
  document.getElementById('sbx-cap-mode-ready')?.addEventListener('click', () => {
    if (game.sandbox) {
      game.sandbox.capsuleDeployMode = 'READY';
      if (game.sandbox.deployKind === 'CAPSULE') disarmSandboxDeploy(game);
      else syncSandboxUI(game);
    }
  });

  document.getElementById('sbx-sel-train-sec')?.addEventListener('change', (e) => {
    if (game.sandbox) game.sandbox.trainingSec = clamp(parseInt(e.target.value, 10) || 1, 1, 12);
  });
  document.getElementById('sbx-train-normal')?.addEventListener('click', () => {
    if (game.sandbox) {
      game.sandbox.trainingHard = false;
      syncSandboxUI(game);
    }
  });
  document.getElementById('sbx-train-hard')?.addEventListener('click', () => {
    if (game.sandbox) {
      game.sandbox.trainingHard = true;
      syncSandboxUI(game);
    }
  });
  document.getElementById('sbx-btn-start-training')?.addEventListener('click', () => {
    startSandboxTrainingRound(game);
  });
  document.getElementById('sbx-btn-stop-training')?.addEventListener('click', () => {
    clearSandboxArena(game, false);
    game.spawnPopup(LOGICAL_W * 0.5, 200, 'TRAINING STOPPED', COLORS.amber, 1.1);
  });

  document.getElementById('sbx-sel-challenge')?.addEventListener('change', (e) => {
    if (game.sandbox) game.sandbox.challengeKey = e.target.value;
  });
  document.getElementById('sbx-btn-start-challenge')?.addEventListener('click', () => {
    startSandboxChallengeTest(game);
  });
  document.getElementById('sbx-btn-stop-challenge')?.addEventListener('click', () => {
    clearSandboxArena(game, false);
    game.spawnPopup(LOGICAL_W * 0.5, 200, 'CHALLENGE STOPPED', COLORS.amber, 1.1);
  });

  // =========================================================================
  // FORMATION DESIGNER TAB & CONTEXTUAL CANVAS TOOLBAR EVENTS
  // =========================================================================
  const setDesignerStatus = (id, msg, isErr = false) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!msg) {
      el.classList.add('hidden');
      return;
    }
    el.textContent = msg;
    el.classList.toggle('is-err', !!isErr);
    el.classList.remove('hidden');
  };

  document.getElementById('sbx-tab-arena')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    game.sandbox.drawerTab = 'ARENA';
    refreshCustomFormationDropdown(game);
    syncSandboxUI(game);
  });

  document.getElementById('sbx-tab-designer')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    game.sandbox.drawerTab = 'DESIGNER';
    ensureDesignerDefaults(game);
    setDesignerStatus('sbx-des-save-status', '');
    setDesignerStatus('sbx-des-io-status', '');
    syncSandboxUI(game);
  });

  // Populate Designer Unit Palette (separate chips from Arena tab, includes tier cost pill on each unit!)
  const desGrid = document.getElementById('sbx-des-enemy-grid');
  if (desGrid && desGrid.childElementCount === 0) {
    for (const en of SANDBOX_ENEMIES) {
      const meta = getDesignerUnitMeta(en.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sbx-chip sbx-deploy-chip sbx-des-chip ${en.cls}`;
      btn.dataset.kind = 'ENEMY';
      btn.dataset.value = en.id;
      btn.title = `${en.label} • ${meta.tierName} Tier • Cost ${meta.cost}`;

      const nameSpan = document.createElement('span');
      nameSpan.className = 'sbx-des-chip-name';
      nameSpan.textContent = en.label;

      const costSpan = document.createElement('span');
      costSpan.className = `sbx-cost-pill is-t${meta.tier}`;
      costSpan.textContent = String(meta.cost);

      btn.append(nameSpan, costSpan);
      btn.addEventListener('click', () => {
        if (!game.sandbox) return;
        ensureDesignerDefaults(game);
        game.sandboxIdle = true;
        game.sandboxPauseAnim = true;
        game.sandbox.designerActive = true;
        game.sandbox.deployKind = 'ENEMY';
        game.sandbox.deployValue = en.id;
        game.sandbox.deployLabel = en.label;
        game.sandbox.deployMode = 'DEPLOY';
        game.sandbox.drawerOpen = false;
        resetDesignerAnchors(game);
        game.spawnPopup(LOGICAL_W * 0.5, 190, `PLACE: ${en.label} (COST ${meta.cost})`, COLORS.emerald, 1.05);
        syncSandboxUI(game);
      });
      desGrid.appendChild(btn);
    }
  }

  document.getElementById('sbx-des-enter-canvas')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    ensureDesignerDefaults(game);
    game.sandboxIdle = true;
    game.sandboxPauseAnim = true;
    game.sandbox.designerActive = true;
    if (!game.sandbox.deployKind || game.sandbox.deployKind !== 'ENEMY') {
      game.sandbox.deployKind = 'ENEMY';
      game.sandbox.deployValue = 'DRONE';
      game.sandbox.deployLabel = 'DRONE';
      game.sandbox.deployMode = 'DRAG';
    } else if (game.sandbox.deployMode === 'OFF') {
      game.sandbox.deployMode = 'DEPLOY';
    }
    game.sandbox.drawerOpen = false;
    resetDesignerAnchors(game);
    game.spawnPopup(LOGICAL_W * 0.5, 190, 'DESIGNER MODE ACTIVE', COLORS.emerald, 1.15);
    syncSandboxUI(game);
  });

  document.getElementById('sbx-des-test-live')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    game.formationClock = 0;
    game.sandboxIdle = false;
    game.sandboxPauseAnim = false;
    game.sandbox.designerActive = false;
    game.sandbox.deployMode = 'OFF';
    game.sandbox.drawerOpen = false;
    game.diveTimer = 1.1;
    game.formationShotTimer = 1.6;
    game.wingLaunchTimer = 2.0;
    game.spawnPopup(LOGICAL_W * 0.5, 190, 'TEST LIVE // AI ATTACK!', COLORS.gold, 1.25);
    syncSandboxUI(game);
  });

  document.getElementById('sbx-des-snap')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    cycleDesignerSnap(game);
  });
  document.getElementById('sbx-dep-snap')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    cycleDesignerSnap(game);
  });

  document.getElementById('sbx-des-mirror')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    toggleDesignerMirror(game);
  });
  document.getElementById('sbx-dep-mirror')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    toggleDesignerMirror(game);
  });

  document.getElementById('sbx-des-undo')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    undoDesignerAction(game);
  });
  document.getElementById('sbx-dep-undo')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    undoDesignerAction(game);
  });

  document.getElementById('sbx-des-snap-all')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    const step = game.sandbox.snapStep > 0 ? game.sandbox.snapStep : 20;
    pushDesignerUndo(game);
    const n = snapAllArenaEntities(game, step);
    resetDesignerAnchors(game);
    game.spawnPopup(LOGICAL_W * 0.5, 190, `SNAPPED ${n} UNITS (${step}PX)`, COLORS.cyan, 1.1);
    syncSandboxUI(game);
  });

  document.getElementById('sbx-des-clear')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    pushDesignerUndo(game);
    clearSandboxArena(game, true);
    game.spawnPopup(LOGICAL_W * 0.5, 195, 'DESIGN CANVAS CLEARED', COLORS.amber, 1.0);
    syncSandboxUI(game);
  });

  document.getElementById('sbx-des-drag')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    ensureDesignerDefaults(game);
    game.sandboxIdle = true;
    game.sandboxPauseAnim = true;
    game.sandbox.designerActive = true;
    game.sandbox.deployMode = 'DRAG';
    game.sandbox.drawerOpen = false;
    game.sandboxDrag = null;
    resetDesignerAnchors(game);
    syncSandboxUI(game);
  });

  const enterEraseMode = (e) => {
    if (e && e.currentTarget) e.currentTarget.blur();
    if (!game.sandbox) return;
    game.sandbox.deployMode = 'ERASE';
    game.sandbox.drawerOpen = false;
    game.sandboxDrag = null;
    resetDesignerAnchors(game);
    game.spawnPopup(LOGICAL_W * 0.5, 195, 'ERASE MODE: TAP ANY ENEMY', COLORS.nullRed, 1.05);
    syncSandboxUI(game);
  };
  document.getElementById('sbx-des-erase')?.addEventListener('click', (e) => {
    if (game.sandbox) {
      ensureDesignerDefaults(game);
      game.sandboxIdle = true;
      game.sandboxPauseAnim = true;
      game.sandbox.designerActive = true;
    }
    enterEraseMode(e);
  });
  document.getElementById('sbx-mode-erase')?.addEventListener('click', enterEraseMode);

  // Quick TOOLS button inside contextual bottom Deploy/Designer bar
  document.getElementById('sbx-dep-tools')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    game.sandbox.drawerOpen = true;
    syncSandboxUI(game);
  });

  // SELECT SOME (tap or marquee box-select units, drag any selected unit to move group!)
  const enterSelectMode = (e) => {
    if (e && e.currentTarget) e.currentTarget.blur();
    if (!game.sandbox) return;
    game.sandbox.deployMode = 'SELECT';
    game.sandbox.drawerOpen = false;
    game.sandboxDrag = null;
    game.sandboxSelectBox = null;
    resetDesignerAnchors(game);
    game.spawnPopup(LOGICAL_W * 0.5, 195, 'TAP OR BOX-DRAG TO SELECT', COLORS.cyan, 1.05);
    syncSandboxUI(game);
  };
  document.getElementById('sbx-mode-select')?.addEventListener('click', enterSelectMode);
  document.getElementById('sbx-des-select')?.addEventListener('click', (e) => {
    if (game.sandbox) {
      ensureDesignerDefaults(game);
      game.sandboxIdle = true;
      game.sandboxPauseAnim = true;
      game.sandbox.designerActive = true;
    }
    enterSelectMode(e);
  });

  // ALL / DRAG ALL toggle
  document.getElementById('sbx-dep-all')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    toggleSelectAllUnits(game);
  });
  document.getElementById('sbx-des-drag-all')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    ensureDesignerDefaults(game);
    const all = getAllSelectableKeys(game);
    if (all.length === 0) {
      game.spawnPopup(LOGICAL_W * 0.5, 195, 'NO UNITS ON ARENA', COLORS.amber, 1.0);
      return;
    }
    const sel = pruneSandboxSelection(game);
    sel.clear();
    for (const k of all) sel.add(k);
    game.sandboxIdle = true;
    game.sandboxPauseAnim = true;
    game.sandbox.designerActive = true;
    game.sandbox.deployMode = 'DRAG';
    game.sandbox.drawerOpen = false;
    resetDesignerAnchors(game);
    game.spawnPopup(LOGICAL_W * 0.5, 195, `ALL ${all.length} SELECTED — DRAG ANYWHERE`, COLORS.gold, 1.15);
    syncSandboxUI(game);
  });

  // Save Custom Formation (Max 10 slots)
  const nameInput = document.getElementById('sbx-des-name');
  nameInput?.addEventListener('input', (e) => {
    if (game.sandbox) game.sandbox.designerName = e.target.value;
  });

  document.getElementById('sbx-des-save')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    const rawName = (nameInput && nameInput.value) || game.sandbox.designerName || '';
    const captured = captureArenaFormation(game, rawName || `CUSTOM ${loadSavedFormations().length + 1}`);
    const res = saveCustomFormation(captured);
    if (!res.ok) {
      setDesignerStatus('sbx-des-save-status', res.error, true);
      if (game.synth) game.synth.playArmorPing();
      return;
    }
    game.sandbox.designerName = res.design.name;
    if (nameInput) nameInput.value = res.design.name;
    refreshCustomFormationDropdown(game);
    setDesignerStatus(
      'sbx-des-save-status',
      `${res.status}: "${res.design.name}" (${res.design.units.length} UNITS • ${res.list.length}/${CUSTOM_FORMATION_MAX_SAVES})`,
      false
    );
    if (game.synth) game.synth.playRescue();
    syncSandboxUI(game);
  });

  // Export / Copy / Import JSON
  const jsonBox = document.getElementById('sbx-des-json');
  const copyJsonText = async (txt) => {
    if (!txt) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(txt);
        return true;
      }
    } catch {
      // Fallback below
    }
    if (jsonBox) {
      jsonBox.value = txt;
      jsonBox.focus();
      jsonBox.select();
      try {
        return document.execCommand('copy');
      } catch {
        return false;
      }
    }
    return false;
  };

  document.getElementById('sbx-des-export')?.addEventListener('click', async (e) => {
    e.currentTarget.blur();
    const rawName = (nameInput && nameInput.value) || (game.sandbox && game.sandbox.designerName) || 'CUSTOM FORMATION';
    const captured = captureArenaFormation(game, rawName);
    if (!captured.units.length) {
      setDesignerStatus('sbx-des-io-status', 'ARENA IS EMPTY — PLACE ENEMIES FIRST', true);
      return;
    }
    const serialized = serializeFormationDesign(captured);
    if (jsonBox) jsonBox.value = serialized;
    const copied = await copyJsonText(serialized);
    setDesignerStatus(
      'sbx-des-io-status',
      copied
        ? `EXPORTED & COPIED (${captured.units.length} UNITS)!`
        : `EXPORTED ${captured.units.length} UNITS — SELECT & COPY ABOVE`,
      false
    );
  });

  document.getElementById('sbx-des-copy')?.addEventListener('click', async (e) => {
    e.currentTarget.blur();
    const txt = jsonBox ? jsonBox.value.trim() : '';
    if (!txt) {
      setDesignerStatus('sbx-des-io-status', 'CLICK EXPORT FIRST TO GENERATE JSON', true);
      return;
    }
    const copied = await copyJsonText(txt);
    setDesignerStatus('sbx-des-io-status', copied ? 'COPIED TO CLIPBOARD!' : 'SELECT TEXT ABOVE TO COPY', !copied);
  });

  document.getElementById('sbx-des-import')?.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (!game.sandbox) return;
    const res = parseFormationImport(jsonBox ? jsonBox.value : '');
    if (!res.ok) {
      setDesignerStatus('sbx-des-io-status', res.error, true);
      if (game.synth) game.synth.playArmorPing();
      return;
    }
    pushDesignerUndo(game);
    clearSandboxArena(game, true);
    game.sandboxIdle = true;
    game.sandboxPauseAnim = true;
    deployCustomFormation(game, res.design, true);
    resetDesignerAnchors(game);
    game.sandbox.designerName = res.design.name;
    if (nameInput) nameInput.value = res.design.name;
    setDesignerStatus('sbx-des-io-status', `IMPORTED "${res.design.name}" (${res.design.units.length} UNITS)!`, false);
    game.spawnPopup(LOGICAL_W * 0.5, 190, `IMPORTED // ${res.design.name}`, COLORS.emerald, 1.25);
    if (game.synth) game.synth.playRescue();
    syncSandboxUI(game);
  });
}

function syncDesignerDrawerUI(game) {
  const sb = game.sandbox;
  if (!sb) return;

  const liveCaptured = captureArenaFormation(game);
  const liveEv = evaluateFormationCost(liveCaptured.units);
  const unitCountEl = document.getElementById('sbx-des-unit-count');
  if (unitCountEl) {
    unitCountEl.textContent = `${liveCaptured.units.length} UNIT${liveCaptured.units.length === 1 ? '' : 'S'} ON ARENA`;
  }

  const costPanel = document.getElementById('sbx-des-cost-panel');
  const costVal = document.getElementById('sbx-des-cost-val');
  const costBadge = document.getElementById('sbx-des-cost-badge');
  const costFill = document.getElementById('sbx-des-cost-fill');
  const costAvgTick = document.getElementById('sbx-des-cost-avg-tick');
  const costTiers = document.getElementById('sbx-des-cost-tiers');
  const costWarn = document.getElementById('sbx-des-cost-warn');
  if (costPanel) {
    costPanel.className = `sbx-des-cost-panel is-${liveEv.tone}${liveEv.masterWarn && !liveEv.isOver ? ' is-master-warn' : ''}`;
  }
  if (costVal) {
    costVal.textContent = `${liveEv.totalCost} / ${liveEv.baseline}`;
  }
  if (costBadge) {
    costBadge.textContent = liveEv.label;
    costBadge.className = `sbx-des-cost-badge is-${liveEv.tone}`;
  }
  if (costFill) {
    const pct = clamp((liveEv.totalCost / Math.max(1, liveEv.baseline)) * 100, 0, 100);
    costFill.style.width = `${pct.toFixed(1)}%`;
  }
  if (costAvgTick) {
    const avgPct = clamp((DESIGNER_COST_AVG_MAX / Math.max(1, liveEv.baseline)) * 100, 0, 100);
    costAvgTick.style.left = `${avgPct.toFixed(1)}%`;
  }
  if (costTiers) {
    const tc = liveEv.tierCounts;
    const tp = liveEv.tierCosts;
    costTiers.innerHTML =
      `<span class="is-t1">N:${tc[1]}${tc[1] ? `(${tp[1]})` : ''}</span>` +
      `<span class="sbx-tier-sep">&bull;</span>` +
      `<span class="is-t2">A:${tc[2]}${tc[2] ? `(${tp[2]})` : ''}</span>` +
      `<span class="sbx-tier-sep">&bull;</span>` +
      `<span class="is-t3">E:${tc[3]}${tc[3] ? `(${tp[3]})` : ''}</span>` +
      `<span class="sbx-tier-sep">&bull;</span>` +
      `<span class="is-t4">M:${tc[4]}${tc[4] ? `(${tp[4]})` : ''}</span>`;
  }
  if (costWarn) {
    if (liveEv.warning) {
      costWarn.textContent = liveEv.warning;
      costWarn.classList.toggle('is-amber', !liveEv.isOver && liveEv.masterWarn);
      costWarn.classList.remove('hidden');
    } else {
      costWarn.classList.add('hidden');
    }
  }

  const btnSnap = document.getElementById('sbx-des-snap');
  if (btnSnap) {
    const st = sb.snapStep || 0;
    btnSnap.textContent = st > 0 ? `GRID SNAP: ${st}PX` : 'GRID SNAP: OFF';
    btnSnap.className = `sbx-action-btn ${st > 0 ? 'primary' : 'secondary'}`;
  }

  const btnMirror = document.getElementById('sbx-des-mirror');
  if (btnMirror) {
    btnMirror.textContent = sb.mirrorX ? 'MIRROR X: ON' : 'MIRROR X: OFF';
    btnMirror.className = `sbx-action-btn ${sb.mirrorX ? 'emerald' : 'secondary'}`;
  }

  const btnUndo = document.getElementById('sbx-des-undo');
  if (btnUndo) {
    const uLen = Array.isArray(sb.undoStack) ? sb.undoStack.length : 0;
    btnUndo.textContent = `UNDO (${uLen})`;
    btnUndo.disabled = uLen === 0;
  }

  const saved = loadSavedFormations();
  const countEl = document.getElementById('sbx-des-save-count');
  if (countEl) {
    countEl.textContent = `${saved.length} / ${CUSTOM_FORMATION_MAX_SAVES} SLOTS`;
  }

  const listEl = document.getElementById('sbx-des-saved-list');
  if (!listEl) return;
  listEl.innerHTML = '';

  if (saved.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'sbx-des-empty';
    empty.textContent = `NO SAVED FORMATIONS YET (0/${CUSTOM_FORMATION_MAX_SAVES}). PLACE UNITS & HIT SAVE!`;
    listEl.appendChild(empty);
    return;
  }

  const nameInput = document.getElementById('sbx-des-name');
  const jsonBox = document.getElementById('sbx-des-json');
  const saveStatus = document.getElementById('sbx-des-save-status');

  for (const item of saved) {
    const row = document.createElement('div');
    row.className = 'sbx-des-slot';

    const head = document.createElement('div');
    head.className = 'sbx-des-slot-head';
    const nm = document.createElement('span');
    nm.className = 'sbx-des-slot-name';
    nm.textContent = item.name;
    const slotEv = evaluateFormationCost(item.units);
    const meta = document.createElement('span');
    meta.className = `sbx-des-slot-meta${slotEv.isOver ? ' is-over' : (slotEv.masterWarn ? ' is-warn' : '')}`;
    meta.textContent = summarizeFormationUnits(item.units);
    head.append(nm, meta);

    const actions = document.createElement('div');
    actions.className = 'sbx-des-slot-actions';

    const btnLoad = document.createElement('button');
    btnLoad.type = 'button';
    btnLoad.className = 'sbx-des-slot-btn is-load';
    btnLoad.textContent = 'LOAD';
    btnLoad.addEventListener('click', () => {
      pushDesignerUndo(game);
      clearSandboxArena(game, true);
      game.sandboxIdle = true;
      game.sandboxPauseAnim = true;
      deployCustomFormation(game, item, true);
      resetDesignerAnchors(game);
      sb.designerName = item.name;
      sb.designerActive = true;
      sb.deployMode = 'DRAG';
      sb.drawerOpen = false;
      if (nameInput) nameInput.value = item.name;
      game.spawnPopup(LOGICAL_W * 0.5, 190, `LOADED // ${item.name}`, COLORS.emerald, 1.2);
      syncSandboxUI(game);
    });

    const btnTest = document.createElement('button');
    btnTest.type = 'button';
    btnTest.className = 'sbx-des-slot-btn is-test';
    btnTest.textContent = 'TEST';
    btnTest.addEventListener('click', () => {
      clearSandboxArena(game, true);
      game.sandboxIdle = false;
      game.sandboxPauseAnim = false;
      sb.designerActive = false;
      sb.deployMode = 'OFF';
      sb.drawerOpen = false;
      deployCustomFormation(game, item, false);
      game.diveTimer = 1.25;
      game.formationShotTimer = 1.8;
      game.wingLaunchTimer = 2.2;
      game.spawnPopup(LOGICAL_W * 0.5, 190, `TEST // ${item.name}`, COLORS.gold, 1.25);
      syncSandboxUI(game);
      updateHUD(game);
    });

    const btnCopy = document.createElement('button');
    btnCopy.type = 'button';
    btnCopy.className = 'sbx-des-slot-btn';
    btnCopy.textContent = 'COPY';
    btnCopy.addEventListener('click', async () => {
      const txt = serializeFormationDesign(item);
      if (jsonBox) jsonBox.value = txt;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(txt);
        }
      } catch {
        // Text is already placed into JSON box
      }
      if (saveStatus) {
        saveStatus.textContent = `COPIED "${item.name}" JSON!`;
        saveStatus.classList.remove('is-err', 'hidden');
      }
    });

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'sbx-des-slot-btn is-del';
    btnDel.textContent = '✕';
    btnDel.title = `Delete ${item.name}`;
    btnDel.addEventListener('click', () => {
      deleteCustomFormation(item.id);
      refreshCustomFormationDropdown(game);
      if (saveStatus) {
        saveStatus.textContent = `DELETED "${item.name}"`;
        saveStatus.classList.remove('is-err', 'hidden');
      }
      syncSandboxUI(game);
    });

    actions.append(btnLoad, btnTest, btnCopy, btnDel);
    row.append(head, actions);
    listEl.appendChild(row);
  }
}
