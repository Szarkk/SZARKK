/* =========================================================================
   SZARKK — SANDBOX FORMATION DESIGNER ENGINE
   Grid Snap, Mirror X symmetry, Undo snapshots, Local Save Slots (max 10),
   Compact JSON Import / Export, and Instant / Animated Custom Deployment
   ========================================================================= */

import {
  COLORS,
  CUSTOM_FORMATION_MAX_SAVES,
  LOGICAL_W,
  PLAYER_MIN_Y,
  STORAGE_KEYS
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
  'BOTNET',
  'V1_ENFORCER',
  'CENTOID',
  'FLUX_ENFORCER',
  'NULL_ENFORCER',
  'POLYMORPH',
  'SENTRY',
  'ALPHA_CENTOID',
  'PULSAR',
  'MASTER_FLUX_ENFORCER',
  'MASTER_NULL_ENFORCER',
  'CENTOPHAGE',
  'MIRAI_LEGION_OFFENSE',
  'MIRAI_LEGION_DEFENSE',
  'METAMORPH'
]);

const CENTOID_TYPES = new Set(['CENTOID', 'ALPHA_CENTOID', 'CENTOPHAGE']);
const LEGION_TYPES = new Set(['MIRAI_LEGION_OFFENSE', 'MIRAI_LEGION_DEFENSE']);

export function snapCoord(val, step, minVal, maxVal) {
  const clamped = clamp(val, minVal, maxVal);
  if (!step || step <= 1) return Math.round(clamped);
  const snapped = Math.round(clamped / step) * step;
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
  if (!Array.isArray(units) || units.length === 0) return '0 UNITS';
  let legions = 0;
  let masters = 0;
  for (const u of units) {
    if (LEGION_TYPES.has(u.t)) legions++;
    else if (u.t === 'METAMORPH' || u.t === 'CENTOPHAGE' || u.t.startsWith('MASTER_')) masters++;
  }
  const parts = [`${units.length} UNIT${units.length === 1 ? '' : 'S'}`];
  if (legions > 0) parts.push(`${legions} LEGION${legions === 1 ? '' : 'S'}`);
  if (masters > 0) parts.push(`${masters} MASTER${masters === 1 ? '' : 'S'}`);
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

  const pType = primary.type;
  const pLegArch = primary.miraiLegionId ? primary.miraiArchetype : null;
  const px = primary.miraiLegionId && game.miraiLegions?.get(primary.miraiLegionId)
    ? game.miraiLegions.get(primary.miraiLegionId).x
    : primary.x;
  const py = primary.miraiLegionId && game.miraiLegions?.get(primary.miraiLegionId)
    ? game.miraiLegions.get(primary.miraiLegionId).y
    : primary.y;

  let mirrorTarget = null;
  if (mirrorX && Math.abs(px - LOGICAL_W * 0.5) >= 12) {
    const mx = LOGICAL_W - px;
    let bestD = Infinity;
    for (const e of game.enemies) {
      if (e === primary) continue;
      if (primary.miraiLegionId && e.miraiLegionId === primary.miraiLegionId) continue;
      if (primary.isCentoid && e.isCentoid && e.centoidChainId === primary.centoidChainId) continue;
      const ex = e.miraiLegionId && game.miraiLegions?.get(e.miraiLegionId)
        ? game.miraiLegions.get(e.miraiLegionId).x
        : e.x;
      const ey = e.miraiLegionId && game.miraiLegions?.get(e.miraiLegionId)
        ? game.miraiLegions.get(e.miraiLegionId).y
        : e.y;
      const sameKind = pLegArch
        ? (!!e.miraiLegionId && e.miraiArchetype === pLegArch)
        : (!e.miraiLegionId && e.type === pType);
      if (!sameKind) continue;
      const d = Math.hypot(ex - mx, ey - py);
      if (d <= 22 && d < bestD) {
        bestD = d;
        mirrorTarget = e;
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
  const isMirrored = !!opts.mirrorX && Math.abs(pt.x - centerX) >= Math.max(12, step * 0.5);

  const spawnOne = (x, y, forceDir = null) => {
    if (LEGION_TYPES.has(type)) {
      const arch = type === 'MIRAI_LEGION_DEFENSE' ? 'DEFENSE' : 'OFFENSE';
      spawnMiraiLegion(game, arch, x, y, {
        instant: true,
        challenge: false,
        tightSway: true,
        silent: true
      });
      return;
    }
    if (CENTOID_TYPES.has(type)) {
      const dirX = forceDir !== null ? forceDir : (x < centerX ? 1 : -1);
      spawnCentoidChain(game, type, x, y, dirX);
      return;
    }
    spawnDirectEnemy(game, type, x, y);
  };

  if (isMirrored) {
    const mx = clamp(LOGICAL_W - pt.x, DESIGNER_MIN_X, DESIGNER_MAX_X);
    if (CENTOID_TYPES.has(type)) {
      const leftDir = pt.x < centerX ? 1 : -1;
      spawnOne(pt.x, pt.y, leftDir);
      spawnOne(mx, pt.y, -leftDir);
    } else {
      spawnOne(pt.x, pt.y);
      spawnOne(mx, pt.y);
    }
  } else {
    const cx = opts.mirrorX ? centerX : pt.x;
    spawnOne(cx, pt.y);
  }
}
