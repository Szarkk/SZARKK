/* =========================================================================
   ARCADE LEADERBOARD PERSISTENCE (TOP 10 PER MODE: NORMAL & HARD)
   ========================================================================= */

import { STORAGE_KEYS } from './config.js';
import { readLS, writeLS } from './utils.js';

export const LEADERBOARD_MAX_ENTRIES = 10;
export const DEFAULT_CALLSIGNS = ['REZNOR', 'AVA', 'RYNZLIR', 'VECTRON', 'ZEKRULIX', 'YORI', 'NYXI', 'LUXEM'];

export function sanitizeCallsign(raw) {
  const cleaned = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9 _-]/g, '')
    .trim()
    .slice(0, 8);
  return cleaned || 'PILOT';
}

export function isDefaultCallsign(tag) {
  const clean = sanitizeCallsign(tag);
  return clean === 'PILOT' || DEFAULT_CALLSIGNS.includes(clean);
}

export function getRandomDefaultCallsign() {
  return DEFAULT_CALLSIGNS[Math.floor(Math.random() * DEFAULT_CALLSIGNS.length)];
}

export function getSavedCallsign() {
  const saved = readLS(STORAGE_KEYS.callsign, '');
  if (saved) {
    const clean = sanitizeCallsign(saved);
    if (!isDefaultCallsign(clean)) return clean;
  }
  return getRandomDefaultCallsign();
}

export function setSavedCallsign(tag) {
  const clean = sanitizeCallsign(tag);
  // Only persist custom/unique player-typed callsigns; built-in defaults stay randomized!
  if (!isDefaultCallsign(clean)) {
    writeLS(STORAGE_KEYS.callsign, clean);
  }
  return clean;
}

function normalizeRunStats(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const cleanNum = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  const cleanInt = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
  const usage = {};
  if (raw.powerupUsage && typeof raw.powerupUsage === 'object') {
    for (const [k, v] of Object.entries(raw.powerupUsage)) {
      const count = cleanInt(v);
      if (k && count > 0) usage[String(k).toUpperCase()] = count;
    }
  }
  const avgSec = cleanNum(raw.avgSectorTime);
  const avgCh = cleanNum(raw.avgChallengeTime);
  return {
    avgSectorTime: avgSec !== null ? Number(avgSec.toFixed(1)) : null,
    sectorsCleared: cleanInt(raw.sectorsCleared),
    avgChallengeTime: avgCh !== null ? Number(avgCh.toFixed(1)) : null,
    challengesCleared: cleanInt(raw.challengesCleared),
    powerupUsage: usage,
    livesGained: cleanInt(raw.livesGained),
    livesLost: cleanInt(raw.livesLost),
    version: raw.version ? String(raw.version).trim().slice(0, 32) : ''
  };
}

function purgeVerifierTestEntries() {
  try {
    const raw = readLS(STORAGE_KEYS.leaderboard, '[]');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const removed = parsed.filter(item => item && sanitizeCallsign(item.tag) === 'VERIF1');
      if (removed.length > 0) {
        const cleaned = parsed.filter(item => !(item && sanitizeCallsign(item.tag) === 'VERIF1'));
        writeLS(STORAGE_KEYS.leaderboard, JSON.stringify(cleaned));
        // If VERIF1's synthetic test score overwrote HI, restore HI to the highest real score
        for (const mode of ['NORMAL', 'HARD']) {
          const key = mode === 'HARD' ? STORAGE_KEYS.hiHard : STORAGE_KEYS.hi;
          const curHi = parseInt(readLS(key, '0'), 10) || 0;
          const hadRemovedHi = removed.some(r => (r.mode === 'HARD' ? 'HARD' : 'NORMAL') === mode && r.score === curHi);
          if (hadRemovedHi) {
            const topReal = cleaned
              .filter(e => (e.mode === 'HARD' ? 'HARD' : 'NORMAL') === mode && typeof e.score === 'number')
              .reduce((m, e) => Math.max(m, e.score), 0);
            writeLS(key, String(topReal));
          }
        }
      }
    }
    if (sanitizeCallsign(readLS(STORAGE_KEYS.callsign, '')) === 'VERIF1') {
      writeLS(STORAGE_KEYS.callsign, '');
    }
  } catch {}
}

purgeVerifierTestEntries();

function loadAllEntries() {
  try {
    const raw = readLS(STORAGE_KEYS.leaderboard, '[]');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(item => item && typeof item.score === 'number' && Number.isFinite(item.score))
      .map(item => ({
        ...item,
        mode: item.mode === 'HARD' ? 'HARD' : 'NORMAL',
        stats: normalizeRunStats(item.stats)
      }));
  } catch {
    return [];
  }
}

function isBetterEntry(candidate, existing) {
  if (!existing) return true;
  if (candidate.score !== existing.score) return candidate.score > existing.score;
  if ((candidate.sector || 0) !== (existing.sector || 0)) {
    return (candidate.sector || 0) > (existing.sector || 0);
  }
  return (candidate.ts || 0) > (existing.ts || 0);
}

function deduplicateByTag(entries) {
  const bestByTag = new Map();
  for (const item of entries) {
    const cleanTag = sanitizeCallsign(item.tag);
    const normalized = { ...item, tag: cleanTag };
    const prev = bestByTag.get(cleanTag);
    if (!prev || isBetterEntry(normalized, prev)) {
      bestByTag.set(cleanTag, normalized);
    }
  }
  return Array.from(bestByTag.values());
}

export function loadLeaderboard(mode = 'NORMAL') {
  const targetMode = mode === 'HARD' ? 'HARD' : 'NORMAL';
  return deduplicateByTag(loadAllEntries().filter(item => item.mode === targetMode))
    .sort((a, b) => (b.score - a.score) || ((b.sector || 0) - (a.sector || 0)) || ((b.ts || 0) - (a.ts || 0)))
    .slice(0, LEADERBOARD_MAX_ENTRIES);
}

export function hasAnyLeaderboardEntries() {
  return loadAllEntries().length > 0;
}

export function saveLeaderboardEntry({ tag, score, sector, accuracy, mode = 'NORMAL', stats = null }) {
  const cleanTag = setSavedCallsign(tag);
  const targetMode = mode === 'HARD' ? 'HARD' : 'NORMAL';
  const all = loadAllEntries();
  const entry = {
    id: `${Date.now()}_${Math.floor(Math.random() * 1e6)}`,
    mode: targetMode,
    tag: cleanTag,
    score: Math.max(0, Math.floor(score || 0)),
    sector: Math.max(1, Math.floor(sector || 1)),
    accuracy: String(accuracy || '0.0%'),
    stats: normalizeRunStats(stats),
    ts: Date.now()
  };

  const otherMode = all.filter(e => e.mode !== targetMode);
  const sameMode = deduplicateByTag(all.filter(e => e.mode === targetMode));
  const existingIdx = sameMode.findIndex(e => e.tag === cleanTag);

  let status = 'NEW';
  let savedEntry = entry;
  let previousScore = null;

  if (existingIdx >= 0) {
    const existing = sameMode[existingIdx];
    const beatsScore =
      entry.score > existing.score ||
      (entry.score === existing.score && entry.sector > (existing.sector || 0));
    if (beatsScore) {
      previousScore = existing.score;
      sameMode[existingIdx] = entry;
      status = 'REPLACED';
      savedEntry = entry;
    } else {
      status = 'KEPT_BEST';
      savedEntry = existing;
    }
  } else {
    sameMode.push(entry);
  }

  sameMode.sort((a, b) => (b.score - a.score) || ((b.sector || 0) - (a.sector || 0)) || ((b.ts || 0) - (a.ts || 0)));
  const trimmedSame = sameMode.slice(0, LEADERBOARD_MAX_ENTRIES);

  writeLS(STORAGE_KEYS.leaderboard, JSON.stringify([...otherMode, ...trimmedSame]));

  const rankIndex = trimmedSame.findIndex(e => e.id === savedEntry.id);
  return {
    entry: savedEntry,
    entries: trimmedSame,
    rank: rankIndex >= 0 ? rankIndex + 1 : null,
    status,
    previousScore
  };
}

export function clearLeaderboard() {
  writeLS(STORAGE_KEYS.leaderboard, '[]');
  writeLS(STORAGE_KEYS.hi, '0');
  writeLS(STORAGE_KEYS.hiHard, '0');
}

export function getTopLeaderboardScore(mode = 'NORMAL') {
  const entries = loadLeaderboard(mode);
  return entries.length > 0 ? entries[0].score : 0;
}
