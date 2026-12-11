/* =========================================================================
   SZARKK — SANDBOX FORMATION DESIGNER ENGINE
   Grid Snap, Mirror X symmetry, Undo snapshots, Local Save Slots (max 10),
   Compact JSON Import / Export, and Instant / Animated Custom Deployment
   ========================================================================= */

import {
  COLORS,
  CUSTOM_FORMATION_MAX_SAVES,
  DESIGNER_COST_BASELINE,
  DESIGNER_MASTER_SOFT_WARN,
  LOGICAL_W,
  PLAYER_MIN_Y,
  STORAGE_KEYS,
  UNIT_META
} from './config.js';
import { clamp, readLS, writeLS } from './utils.js';
import {
  ENTRY_PATTERNS,
  SWAY_MODES,
  spawnDirectEnemy,
  spawnEnemyFromItem
} from './enemies.js';
import { spawnCentoidChain } from './special_enemies.js';
import { spawnMiraiLegion } from './mirai.js';

export const DESIGNER_MIN_X = 34;
export const DESIGNER_MAX_X = LOGICAL_W - 34; // 446
export const DESIGNER_MIN_Y = 64;
export const DESIGNER_MAX_Y = PLAYER_MIN_Y - 24; // 360 (safely above dodge zone!)
export const DESIGNER_MAX_UNITS = 60;
export const DESIGNER_SNAP_STEPS = [0, 20, 16]; // OFF, 20px, 16px (both divide 480 evenly -> x=240 exact center!)

export const VALID_DESIGNER_TYPES = new Set([
  'DRONE',
  'INTERCEPTOR',
  'SPOOF',
  'BOTNET',
  'V1_ENFORCER',
  'LANCER',
  'CENTOID',
  'FLUX_ENFORCER',
  'NULL_ENFORCER',
  'POLYMORPH',
  'BIT_BUG',
  'WRAITH',
  'SENTRY',
  'ALPHA_CENTOID',
  'PULSAR',
  'GHOST_PROCESS',
  'MASTER_FLUX_ENFORCER',
  'MASTER_NULL_ENFORCER',
  'CENTOPHAGE',
  'MIRAI_LEGION_OFFENSE',
  'MIRAI_LEGION_DEFENSE',
  'METAMORPH'
]);

const CENTOID_TYPES = new Set(['CENTOID', 'ALPHA_CENTOID', 'CENTOPHAGE']);
const LEGION_TYPES = new Set(['MIRAI_LEGION_OFFENSE', 'MIRAI_LEGION_DEFENSE']);

export const DESIGNER_TIER_INFO = {
  1: { name: 'NORMAL', short: 'N', cost: 1 },
  2: { name: 'ADVANCED', short: 'A', cost: 2 },
  3: { name: 'ELITE', short: 'E', cost: 3 },
  4: { name: 'MASTER', short: 'M', cost: 6 }
};

export function getDesignerUnitMeta(type) {
  const key = LEGION_TYPES.has(type) ? 'MIRAI_LEGION' : type;
  const meta = UNIT_META[key] || { tier: 1, cost: 1, minSec: 1 };
  const tierInfo = DESIGNER_TIER_INFO[meta.tier] || DESIGNER_TIER_INFO[1];
  return {
    tier: meta.tier,
    cost: meta.cost,
    minSec: meta.minSec || 1,
    tierName: tierInfo.name,
    tierShort: tierInfo.short
  };
}

export function getDesignerUnitCost(type) {
  return getDesignerUnitMeta(type).cost;
}

/**
 * Evaluates total threat cost & tier distribution for a formation unit list against the 50-cost baseline
 * (derived from the average max full-formation cost across all 33 built-in waves: 1333 / 33 = 40.39 -> 50).
 */
export function evaluateFormationCost(units, baseline = DESIGNER_COST_BASELINE) {
  const tierCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const tierCosts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let totalCost = 0;
  const list = Array.isArray(units) ? units : [];

  for (const u of list) {
    if (!u) continue;
    const type = typeof u === 'string' ? u : (u.t || u.type);
    if (!type) continue;
    const m = getDesignerUnitMeta(type);
    const t = m.tier >= 1 && m.tier <= 4 ? m.tier : 1;
    tierCounts[t]++;
    tierCosts[t] += m.cost;
    totalCost += m.cost;
  }

  const overBy = Math.max(0, totalCost - baseline);
  const masterWarn = tierCounts[4] >= DESIGNER_MASTER_SOFT_WARN;
  let status = 'EMPTY';
  let label = 'EMPTY';
  let tone = 'empty';
  if (totalCost === 0) {
    status = 'EMPTY'; label = 'EMPTY'; tone = 'empty';
  } else if (totalCost <= 29) {
    status = 'LIGHT'; label = 'LIGHT'; tone = 'light';
  } else if (totalCost <= 42) {
    status = 'BALANCED'; label = 'BALANCED'; tone = 'ok';
  } else if (totalCost <= baseline) {
    status = 'HEAVY'; label = 'HEAVY'; tone = 'heavy';
  } else if (totalCost < baseline + 20) {
    status = 'OVER'; label = `OVER +${overBy}`; tone = 'over';
  } else {
    status = 'EXTREME'; label = `EXTREME +${overBy}`; tone = 'extreme';
  }

  let warning = '';
  if (overBy > 0 && masterWarn) {
    warning = `OVER ${baseline} BASELINE (+${overBy}) & ${tierCounts[4]} MASTERS — MAY FEEL UNBEATABLE!`;
  } else if (status === 'EXTREME') {
    warning = `EXTREME COST (+${overBy} OVER ${baseline}) — EXPECT IMPOSSIBLE PRESSURE!`;
  } else if (overBy > 0) {
    warning = `OVER ${baseline} BASELINE (+${overBy}) — HARDER THAN OFFICIAL FULL WAVES`;
  } else if (masterWarn) {
    warning = `${tierCounts[4]} MASTERS ACTIVE (OFFICIAL MAX IS 3–4) — HEAVY PRESSURE!`;
  }

  return {
    totalCost,
    baseline,
    overBy,
    ratio: baseline > 0 ? totalCost / baseline : 0,
    unitCount: list.length,
    tierCounts,
    tierCosts,
    masterCount: tierCounts[4],
    masterWarn,
    isOver: overBy > 0,
    status,
    label,
    tone,
    warning
  };
}

export function snapCoord(val, step, minVal, maxVal) {
  const clamped = clamp(val, minVal, maxVal);
  if (!step || step <= 1) return Math.round(clamped);
  const gridMin = Math.ceil(minVal / step) * step;
  const gridMax = Math.floor(maxVal / step) * step;
  const snapped = Math.round(clamped / step) * step;
  if (gridMin <= gridMax) return clamp(snapped, gridMin, gridMax);
  return clamp(snapped, minVal, maxVal);
}

export function snapDesignerPoint(x, y, step) {
  return {
    x: snapCoord(x, step, DESIGNER_MIN_X, DESIGNER_MAX_X),
    y: snapCoord(y, step, DESIGNER_MIN_Y, DESIGNER_MAX_Y)
  };
}

export function sanitizeFormationName(raw, fallback = 'CUSTOM FORMATION') {
  const cleaned = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9 _\-\[\]\/]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  return cleaned || fallback;
}

export function normalizeFormationDesign(raw, fallbackName = 'CUSTOM FORMATION') {
  if (!raw || typeof raw !== 'object') return null;
  const rawUnits = Array.isArray(raw.units) ? raw.units : [];
  const units = [];
  for (const u of rawUnits) {
    if (!u || typeof u !== 'object') continue;
    const type = String(u.t || u.type || '').toUpperCase().trim();
    if (!VALID_DESIGNER_TYPES.has(type)) continue;
    const nx = Number(u.x);
    const ny = Number(u.y);
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) continue;
    const entry = {
      t: type,
      x: Math.round(clamp(nx, DESIGNER_MIN_X, DESIGNER_MAX_X)),
      y: Math.round(clamp(ny, DESIGNER_MIN_Y, DESIGNER_MAX_Y))
    };
    if (CENTOID_TYPES.has(type)) {
      const d = Number(u.dir);
      entry.dir = d === -1 || d === 1 ? d : (entry.x < LOGICAL_W * 0.5 ? 1 : -1);
    }
    units.push(entry);
    if (units.length >= DESIGNER_MAX_UNITS) break;
  }

  const sway = SWAY_MODES.includes(raw.sway) ? raw.sway : 'SWAY';
  const entry = ENTRY_PATTERNS.includes(raw.entry) ? raw.entry : 'CROSS';

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 40) : null,
    szarkkFormation: 1,
    name: sanitizeFormationName(raw.name, fallbackName),
    sway,
    entry,
    units,
    updatedAt: Number(raw.updatedAt) || Date.now()
  };
}

export function captureArenaFormation(game, nameOverride = null) {
  const units = [];
  const seenChains = new Set();

  // 1) Capture Mirai Legions from game.miraiLegions (ignoring child Botnets / Legion Polymorphs in game.enemies)
  if (game.miraiLegions && game.miraiLegions.size > 0) {
    for (const leg of game.miraiLegions.values()) {
      if (!leg || leg.isMetamorphLegion) continue;
      const type = leg.archetype === 'DEFENSE' ? 'MIRAI_LEGION_DEFENSE' : 'MIRAI_LEGION_OFFENSE';
      units.push({
        t: type,
        x: Math.round(clamp(leg.baseX ?? leg.x, DESIGNER_MIN_X, DESIGNER_MAX_X)),
        y: Math.round(clamp(leg.baseY ?? leg.y, DESIGNER_MIN_Y, DESIGNER_MAX_Y))
      });
    }
  }

  // 2) Capture Centoid chains (head only) and standalone enemies
  for (const e of game.enemies) {
    if (!e) continue;
    if (e.miraiLegionId) continue; // Handled via game.miraiLegions above
    if (e.isCentoid) {
      if (!e.isCentoidHead || seenChains.has(e.centoidChainId)) continue;
      seenChains.add(e.centoidChainId);
      const chain = game.centoidChains && game.centoidChains.get(e.centoidChainId);
      const dir = chain && (chain.dirX === 1 || chain.dirX === -1)
        ? chain.dirX
        : (e.x < LOGICAL_W * 0.5 ? 1 : -1);
      units.push({
        t: e.type,
        x: Math.round(clamp(e.x, DESIGNER_MIN_X, DESIGNER_MAX_X)),
        y: Math.round(clamp(e.y, DESIGNER_MIN_Y, DESIGNER_MAX_Y)),
        dir
      });
      continue;
    }
    if (!VALID_DESIGNER_TYPES.has(e.type)) continue;
    units.push({
      t: e.type,
      x: Math.round(clamp(e.homeX ?? e.x, DESIGNER_MIN_X, DESIGNER_MAX_X)),
      y: Math.round(clamp(e.homeY ?? e.y, DESIGNER_MIN_Y, DESIGNER_MAX_Y))
    });
    if (units.length >= DESIGNER_MAX_UNITS) break;
  }

  // Deterministic clean sorting (top-to-bottom, left-to-right) so exported JSON is super readable!
  units.sort((a, b) => a.y - b.y || a.x - b.x || a.t.localeCompare(b.t));

  const sb = game.sandbox;
  return {
    szarkkFormation: 1,
    name: sanitizeFormationName(nameOverride || (sb && sb.designerName) || 'CUSTOM FORMATION'),
    sway: (sb && SWAY_MODES.includes(sb.sway)) ? sb.sway : 'SWAY',
    entry: (sb && ENTRY_PATTERNS.includes(sb.entry)) ? sb.entry : 'CROSS',
    units
  };
}

export function serializeFormationDesign(design) {
  const norm = normalizeFormationDesign(design);
  if (!norm) return '';
  const payload = {
    szarkkFormation: 1,
    name: norm.name,
    sway: norm.sway,
    entry: norm.entry,
    units: norm.units
  };
  return JSON.stringify(payload);
}

export function parseFormationImport(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return { ok: false, error: 'PASTE FORMATION JSON FIRST' };
  let parsed = null;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: 'INVALID JSON FORMAT' };
  }
  const norm = normalizeFormationDesign(parsed, 'IMPORTED FORMATION');
  if (!norm || norm.units.length === 0) {
    return { ok: false, error: 'NO VALID ENEMY UNITS FOUND' };
  }
  return { ok: true, design: norm };
}

export function loadSavedFormations() {
  const raw = readLS(STORAGE_KEYS.customFormations, null);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const out = [];
    for (const item of arr) {
      const norm = normalizeFormationDesign(item);
      if (norm && norm.units.length > 0) {
        if (!norm.id) norm.id = `cf_${Date.now()}_${out.length}`;
        out.push(norm);
      }
      if (out.length >= CUSTOM_FORMATION_MAX_SAVES) break;
    }
    return out;
  } catch {
    return [];
  }
}

function persistSavedFormations(list) {
  const clean = list.slice(0, CUSTOM_FORMATION_MAX_SAVES).map((d) => ({
    id: d.id,
    szarkkFormation: 1,
    name: d.name,
    sway: d.sway,
    entry: d.entry,
    units: d.units,
    updatedAt: d.updatedAt || Date.now()
  }));
  writeLS(STORAGE_KEYS.customFormations, JSON.stringify(clean));
  return clean;
}

export function saveCustomFormation(design, preferredId = null) {
  const norm = normalizeFormationDesign(design);
  if (!norm || norm.units.length === 0) {
    return { ok: false, error: 'PLACE AT LEAST 1 ENEMY FIRST' };
  }

  const list = loadSavedFormations();
  // Overwrite matching ID or matching name cleanly; otherwise insert up to max 10 saves
  let idx = preferredId ? list.findIndex(d => d.id === preferredId) : -1;
  if (idx < 0) {
    idx = list.findIndex(d => d.name === norm.name);
  }

  if (idx >= 0) {
    norm.id = list[idx].id;
    norm.updatedAt = Date.now();
    list[idx] = norm;
    persistSavedFormations(list);
    return { ok: true, status: 'UPDATED', design: norm, list };
  }

  if (list.length >= CUSTOM_FORMATION_MAX_SAVES) {
    return {
      ok: false,
      error: `SAVE SLOTS FULL (${CUSTOM_FORMATION_MAX_SAVES}/${CUSTOM_FORMATION_MAX_SAVES}) — DELETE ONE OR REUSE A NAME`
    };
  }

  norm.id = `cf_${Date.now().toString(36)}_${Math.floor(Math.random() * 9999)}`;
  norm.updatedAt = Date.now();
  list.unshift(norm);
  persistSavedFormations(list);
  return { ok: true, status: 'SAVED', design: norm, list };
}

export function deleteCustomFormation(id) {
  const list = loadSavedFormations().filter(d => d.id !== id);
  return persistSavedFormations(list);
}

export function getSavedFormationById(id) {
  return loadSavedFormations().find(d => d.id === id) || null;
}

export function summarizeFormationUnits(units) {
  if (!Array.isArray(units) || units.length === 0) return '0 UNITS • 0 COST';
  const ev = evaluateFormationCost(units);
  const parts = [
    `${units.length}U`,
    `${ev.totalCost}/${ev.baseline} COST`
  ];
  if (ev.masterCount > 0) parts.push(`${ev.masterCount}M`);
  return parts.join(' • ');
}

function buildCustomEntryPath(entryPattern, squad, homeX, homeY) {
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
      { x: sx, y: 310 - (squad % 4) * 32 },
      { x: fromLeft ? 190 : 290, y: 380 },
      { x: fromLeft ? 375 : 105, y: 175 },
      { x: homeX, y: homeY }
    ];
  }
  return [
    { x: sx, y: 118 + (squad % 4) * 26 },
    { x: fromLeft ? 340 : 140, y: 310 },
    { x: fromLeft ? 120 : 360, y: 205 },
    { x: homeX, y: homeY }
  ];
}

/**
 * Deploys a normalized Custom Formation onto the Sandbox arena (instant or animated entry!).
 */
export function deployCustomFormation(game, design, instant = true) {
  const norm = normalizeFormationDesign(design);
  if (!norm || norm.units.length === 0) return false;

  game.swayMode = norm.sway || 'SWAY';
  game.formationStyle = `CUSTOM_${norm.name}`;
  game.formationClock = 0;
  game.waveQueue = [];
  game.waveSpawnTimer = 0;

  if (instant) {
    for (const u of norm.units) {
      if (LEGION_TYPES.has(u.t)) {
        const arch = u.t === 'MIRAI_LEGION_DEFENSE' ? 'DEFENSE' : 'OFFENSE';
        spawnMiraiLegion(game, arch, u.x, u.y, {
          instant: true,
          challenge: false,
          tightSway: true,
          silent: true
        });
      } else if (CENTOID_TYPES.has(u.t)) {
        spawnCentoidChain(game, u.t, u.x, u.y, u.dir || (u.x < LOGICAL_W * 0.5 ? 1 : -1));
      } else {
        spawnEnemyFromItem(game, {
          type: u.t,
          homeX: u.x,
          homeY: u.y,
          rowIdx: clamp(Math.floor((u.y - 70) / 62), 0, 3),
          path: null,
          instant: true,
          challenge: false,
          challengeElite: false
        });
      }
    }
    game.sectorPhase = 'COMBAT';
    return true;
  }

  // Animated fly-in entry!
  const entryPattern = (game.sandbox && game.sandbox.entry) || norm.entry || 'CROSS';
  let regIdx = 0;
  let legionIdx = 0;
  let centoidIdx = 0;
  for (const u of norm.units) {
    if (LEGION_TYPES.has(u.t)) {
      game.waveQueue.push({
        delay: 0.35 + legionIdx * 0.25,
        type: u.t,
        homeX: u.x,
        homeY: u.y,
        tightSway: true,
        silent: true,
        challenge: false,
        challengeElite: false
      });
      legionIdx++;
    } else if (CENTOID_TYPES.has(u.t)) {
      const dirX = u.dir || (u.x < LOGICAL_W * 0.5 ? 1 : -1);
      game.waveQueue.push({
        delay: 0.45 + centoidIdx * 0.35,
        type: u.t,
        isCentoidSpawn: true,
        startX: dirX > 0 ? 34 : LOGICAL_W - 34,
        startY: u.y,
        dirX,
        homeX: u.x,
        homeY: u.y,
        challenge: false,
        challengeElite: false
      });
      centoidIdx++;
    } else {
      const squad = u.x < LOGICAL_W * 0.5 ? (regIdx % 2 === 0 ? 0 : 2) : (regIdx % 2 === 0 ? 1 : 3);
      game.waveQueue.push({
        delay: 0.16 + regIdx * 0.075,
        type: u.t,
        homeX: u.x,
        homeY: u.y,
        rowIdx: clamp(Math.floor((u.y - 70) / 62), 0, 3),
        path: buildCustomEntryPath(entryPattern, squad, u.x, u.y),
        pathDur: 1.25,
        challenge: false,
        challengeElite: false
      });
      regIdx++;
    }
  }
  game.waveQueue.sort((a, b) => a.delay - b.delay);
  game.sectorPhase = 'ENTRY';
  return true;
}

/**
 * Deletes an enemy (or its full Centoid chain / Mirai Legion) at logical canvas coordinates (lx, ly).
 * Returns true if an entity was erased.
 */
export function eraseEntityAt(game, lx, ly, mirrorX = false) {
  const removeTarget = (target) => {
    if (!target) return false;
    if (target.miraiLegionId) {
      const legId = target.miraiLegionId;
      for (let i = game.enemies.length - 1; i >= 0; i--) {
        if (game.enemies[i].miraiLegionId === legId) {
          game.enemies.splice(i, 1);
        }
      }
      if (game.miraiLegions) game.miraiLegions.delete(legId);
      game.spawnDeleteBurst(target.x, target.y, COLORS.nullRed, 14, 140);
      return true;
    }
    if (target.isCentoid) {
      const cid = target.centoidChainId;
      for (let i = game.enemies.length - 1; i >= 0; i--) {
        if (game.enemies[i].isCentoid && game.enemies[i].centoidChainId === cid) {
          game.enemies.splice(i, 1);
        }
      }
      if (game.centoidChains) game.centoidChains.delete(cid);
      game.spawnDeleteBurst(target.x, target.y, COLORS.nullRed, 14, 140);
      return true;
    }
    const idx = game.enemies.indexOf(target);
    if (idx >= 0) {
      game.enemies.splice(idx, 1);
      game.spawnDeleteBurst(target.x, target.y, COLORS.nullRed, 10, 115);
      return true;
    }
    return false;
  };

  const findClosest = (tx, ty) => {
    let best = null;
    let bestD = Infinity;
    for (const e of game.enemies) {
      const d = Math.hypot(e.x - tx, e.y - ty);
      if (d <= e.hitRadius + 14 && d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  };

  const primary = findClosest(lx, ly);
  if (!primary) return false;

  const pLeg = primary.miraiLegionId ? game.miraiLegions?.get(primary.miraiLegionId) : null;
  const pHead = primary.isCentoid
    ? (game.enemies.find(e => e.isCentoid && e.centoidChainId === primary.centoidChainId && e.isCentoidHead) || primary)
    : primary;
  const pChain = primary.isCentoid ? game.centoidChains?.get(primary.centoidChainId) : null;
  const pType = pHead.type;
  const pLegArch = pLeg ? pLeg.archetype : null;
  const pPairId = pLeg ? pLeg.mirrorPairId : (pChain ? pChain.mirrorPairId : pHead.mirrorPairId);
  const px = pLeg ? (pLeg.baseX ?? pLeg.x) : (pHead.homeX ?? pHead.x);
  const py = pLeg ? (pLeg.baseY ?? pLeg.y) : (pHead.homeY ?? pHead.y);

  let mirrorTarget = null;
  if (mirrorX) {
    // 1) Exact explicit mirrorPairId link first (works even after sway or moving across center!)
    if (pPairId) {
      if (pLeg && game.miraiLegions) {
        for (const other of game.miraiLegions.values()) {
          if (other && other.id !== pLeg.id && other.mirrorPairId === pPairId) {
            mirrorTarget = game.enemies.find(e => e.miraiLegionId === other.id) || null;
            break;
          }
        }
      } else if (primary.isCentoid && game.centoidChains) {
        for (const ch of game.centoidChains.values()) {
          if (ch && ch.chainId !== primary.centoidChainId && ch.mirrorPairId === pPairId) {
            mirrorTarget = game.enemies.find(e => e.isCentoid && e.centoidChainId === ch.chainId && e.isCentoidHead) || null;
            break;
          }
        }
      } else {
        mirrorTarget = game.enemies.find(e => e !== pHead && !e.miraiLegionId && !e.isCentoid && e.mirrorPairId === pPairId) || null;
      }
    }
    // 2) Spatial fallback using anchor homeX/homeY (unaffected by live formation sway!)
    if (!mirrorTarget && Math.abs(px - LOGICAL_W * 0.5) >= 6) {
      const mx = LOGICAL_W - px;
      let bestD = Infinity;
      for (const e of game.enemies) {
        if (e === primary || e === pHead) continue;
        if (primary.miraiLegionId && e.miraiLegionId === primary.miraiLegionId) continue;
        if (primary.isCentoid && e.isCentoid && e.centoidChainId === primary.centoidChainId) continue;
        if (e.isCentoid && !e.isCentoidHead) continue;
        const oLeg = e.miraiLegionId ? game.miraiLegions?.get(e.miraiLegionId) : null;
        const sameKind = pLegArch
          ? (!!oLeg && oLeg.archetype === pLegArch)
          : (!oLeg && e.type === pType);
        if (!sameKind) continue;
        const ex = oLeg ? (oLeg.baseX ?? oLeg.x) : (e.homeX ?? e.x);
        const ey = oLeg ? (oLeg.baseY ?? oLeg.y) : (e.homeY ?? e.y);
        const d = Math.hypot(ex - mx, ey - py);
        if (d <= 28 && d < bestD) {
          bestD = d;
          mirrorTarget = e;
        }
      }
    }
  }

  removeTarget(primary);
  if (mirrorTarget) removeTarget(mirrorTarget);
  if (game.synth) game.synth.playArmorPing();
  return true;
}

/**
 * Snaps every living unit currently on the Sandbox arena to the given grid step.
 */
export function snapAllArenaEntities(game, step = 20) {
  const s = step > 1 ? step : 20;
  let moved = 0;

  if (game.miraiLegions) {
    for (const leg of game.miraiLegions.values()) {
      if (!leg || leg.isMetamorphLegion) continue;
      const p = snapDesignerPoint(leg.baseX ?? leg.x, leg.baseY ?? leg.y, s);
      leg.x = p.x;
      leg.y = p.y;
      leg.baseX = p.x;
      leg.baseY = p.y;
      leg.swayClock = 0;
      moved++;
    }
  }

  const shiftedChains = new Set();
  for (const e of game.enemies) {
    if (!e || e.miraiLegionId) continue;
    if (e.isCentoid) {
      if (!e.isCentoidHead || shiftedChains.has(e.centoidChainId)) continue;
      shiftedChains.add(e.centoidChainId);
      const p = snapDesignerPoint(e.x, e.y, s);
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      for (const seg of game.enemies) {
        if (seg.isCentoid && seg.centoidChainId === e.centoidChainId) {
          seg.x += dx;
          seg.y += dy;
          seg.homeX = seg.x;
          seg.homeY = seg.y;
        }
      }
      const chain = game.centoidChains && game.centoidChains.get(e.centoidChainId);
      if (chain && chain.history) {
        for (const pt of chain.history) {
          pt.x += dx;
          pt.y += dy;
        }
      }
      moved++;
      continue;
    }
    const p = snapDesignerPoint(e.homeX ?? e.x, e.homeY ?? e.y, s);
    e.x = p.x;
    e.y = p.y;
    e.homeX = p.x;
    e.homeY = p.y;
    moved++;
  }
  return moved;
}

/**
 * Helper used by Designer Mirror-X deploy: spawns 1 centered unit or 2 exact X-mirrored units!
 */
export function deployDesignerEnemy(game, type, lx, ly, opts = {}) {
  const step = opts.snapStep || 0;
  const pt = snapDesignerPoint(lx, ly, step);
  const centerX = LOGICAL_W * 0.5;
  // When grid snap is on, ONLY place 1 centered unit if snapped literally onto x=240;
  // when grid snap is off, use a tight 6px center deadzone so near-center pairs still mirror!
  const isCentered = step > 0 ? Math.abs(pt.x - centerX) < 0.5 : Math.abs(pt.x - centerX) < 6;
  const isMirrored = !!opts.mirrorX && !isCentered;

  const spawnOne = (x, y, forceDir = null, legionPattern = null, pairId = null) => {
    if (LEGION_TYPES.has(type)) {
      const arch = type === 'MIRAI_LEGION_DEFENSE' ? 'DEFENSE' : 'OFFENSE';
      const leg = spawnMiraiLegion(game, arch, x, y, {
        instant: true,
        challenge: false,
        tightSway: true,
        silent: true,
        pattern: legionPattern || undefined
      });
      if (leg && pairId) leg.mirrorPairId = pairId;
      return leg;
    }
    if (CENTOID_TYPES.has(type)) {
      const dirX = forceDir !== null ? forceDir : (x < centerX ? 1 : -1);
      const beforeIds = new Set(game.centoidChains ? game.centoidChains.keys() : []);
      spawnCentoidChain(game, type, x, y, dirX);
      if (pairId && game.centoidChains) {
        for (const [cid, ch] of game.centoidChains.entries()) {
          if (!beforeIds.has(cid)) {
            ch.mirrorPairId = pairId;
            break;
          }
        }
      }
      return null;
    }
    const beforeLen = game.enemies.length;
    spawnDirectEnemy(game, type, x, y);
    if (pairId && game.enemies.length > beforeLen) {
      const spawned = game.enemies[game.enemies.length - 1];
      if (spawned) spawned.mirrorPairId = pairId;
    }
    return null;
  };

  if (isMirrored) {
    const mx = clamp(LOGICAL_W - pt.x, DESIGNER_MIN_X, DESIGNER_MAX_X);
    const pairId = `mp_${(game._mirrorPairSeq = (game._mirrorPairSeq || 0) + 1)}`;
    if (LEGION_TYPES.has(type)) {
      // Match Legion pattern across left & right twins so mirrored Legions actually look mirrored!
      const firstLeg = spawnOne(pt.x, pt.y, null, null, pairId);
      spawnOne(mx, pt.y, null, firstLeg ? firstLeg.pattern : null, pairId);
    } else if (CENTOID_TYPES.has(type)) {
      const leftDir = pt.x < centerX ? 1 : -1;
      spawnOne(pt.x, pt.y, leftDir, null, pairId);
      spawnOne(mx, pt.y, -leftDir, null, pairId);
    } else {
      spawnOne(pt.x, pt.y, null, null, pairId);
      spawnOne(mx, pt.y, null, null, pairId);
    }
  } else {
    const cx = opts.mirrorX ? centerX : pt.x;
    spawnOne(cx, pt.y);
  }
}
