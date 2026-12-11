/* =========================================================================
   UI SYNCHRONIZATION, OVERLAYS, ARCHIVE, LEADERBOARD & 2D DIRECT-DRAG INPUT
   ========================================================================= */

import {
  ARCHIVE_ENTRIES,
  ARC_WAVE_MAX,
  BEACON_DURATION,
  BEACON_SHIELD_MAX_HP,
  BIT_RENDER_DUAL_FIRE_INTERVAL,
  BIT_RENDER_DUAL_MAX_SHOTS,
  BIT_RENDER_FIRE_INTERVAL,
  BIT_RENDER_MAX_SHOTS,
  BIT_RENDER_SHOT_COST,
  CANNON_AUTO_FIRE_DELAY,
  CHAIN_LIGHTNING_CANNON_CHARGE_DUR,
  CHAIN_LIGHTNING_CANNON_DUAL_CHARGE_DUR,
  CHAIN_LIGHTNING_MAX_SHOTS,
  COLORS,
  CYAN_SHOT_ENERGY_COST,
  FORCEFIELD_MAX_HP,
  FORCE_QUIT_DUR,
  FORCE_QUIT_TOGGLE_INTERVAL,
  GAME_VERSION,
  LOGICAL_H,
  LOGICAL_W,
  MAX_READY_SLOTS,
  PLASMA_AIM_TIMEOUT,
  PLASMA_BORDER_DUR,
  PLASMA_RING_COUNT,
  PLAYER_MIN_Y,
  POWERUP_MAX_ENERGY,
  RED_LASER_DRAIN_PER_SEC,
  STORAGE_KEYS,
  TAP_BUFFER_TIME,
  TOUCH_HINT_DURATION,
  WING_BLADES_DUAL_COUNT,
  WING_BLADES_DUAL_USES_EACH,
  WING_BLADES_DURATION,
  WING_BLADES_SOLO_USES,
  YELLOW_SHOT_ENERGY_COST,
  ZERO_DAY_BONUS_DMG_MULT,
  ZERO_DAY_BONUS_DUR,
  ZERO_DAY_CHARGE_DUR,
  getForceQuitEntityLimit
} from './config.js';
import { clamp, writeLS } from './utils.js';
import { activateReadyPowerup, getActivePowerups, getPausedPowerups, getPowerupDisplayName } from './powerups.js';
import { getPlayerMoveSpeedMult } from './player.js';
import {
  disarmSandboxDeploy,
  endSandboxDrag,
  handleSandboxCanvasDeploy,
  handleSandboxCanvasErase,
  moveSandboxDrag,
  setSandboxDrawerOpen,
  startSandboxDrag,
  syncSandboxPowerupTray
} from './sandbox.js';
import {
  drawAurexFighter,
  drawEnemySprite,
  drawEnforcerWingSprite,
  drawPixelCapsule
} from './sprites.js';
import { drawSentryByteShield } from './renderers/saturn_fx.js';
import { getIntactSpinningSwordCount, getWingBladesRemainingUses } from './wraith_razor.js';
import {
  clearLeaderboard,
  getSavedCallsign,
  getTopLeaderboardScore,
  hasAnyLeaderboardEntries,
  loadLeaderboard,
  saveLeaderboardEntry
} from './leaderboard.js';
import {
  AUREX_SKINS,
  ENEMY_SKINS,
  RENDER_MODES,
  getAurexSkinMeta,
  getEnemySkinMeta
} from './skins.js';
import { FIELD_GUIDE_ENTRIES, FIELD_GUIDE_SECTIONS } from './field_guide.js';
import { SECTOR_ENTRIES } from './sectors_guide.js';
import { getCapsulePrismStyle, renderPrismRevealFrame } from './prism_reveal.js';

export function cacheDomElements(game) {
  game.canvas = document.getElementById('game-canvas');
  game.ctx = game.canvas.getContext('2d');
  game.stageContainer = document.getElementById('stage-container');
  game.crtOverlay = document.getElementById('crt-overlay');

  game.elScore = document.getElementById('hud-score');
  game.elHigh = document.getElementById('hud-high');
  game.elSector = document.getElementById('hud-sector');
  game.elLives = document.getElementById('hud-lives');
  game.elStartHigh = document.getElementById('start-high-val');
  game.elMenuCtrlChip = document.getElementById('menu-ctrl-chip');

  game.pwrGaugeBar = document.getElementById('powerup-gauge-bar');
  game.floatingGaugeOverlay = document.getElementById('floating-gauge-overlay');
  game._pwrGaugeKey = '';
  game._pwrSlotEls = {};
  game._fltSlotEls = {};

  game.pillSlow = document.getElementById('pill-slow');
  game.pillSlowTime = document.getElementById('pill-slow-time');
  game.pillSlowFill = document.getElementById('pill-slow-fill');

  game.pillDmg = document.getElementById('pill-dmg');
  game.pillDmgTime = document.getElementById('pill-dmg-time');
  game.pillDmgFill = document.getElementById('pill-dmg-fill');

  game.pillField = document.getElementById('pill-field');
  game.pillFieldLabel = document.getElementById('pill-field-label');
  game.pillFieldTime = document.getElementById('pill-field-time');
  game.pillFieldFill = document.getElementById('pill-field-fill');

  game.pillShock = document.getElementById('pill-shock');
  game.pillShockLabel = document.getElementById('pill-shock-label');
  game.pillShockTime = document.getElementById('pill-shock-time');
  game.pillShockFill = document.getElementById('pill-shock-fill');

  game.pillGhostDmg = document.getElementById('pill-ghost-dmg');
  game.pillGhostDmgTime = document.getElementById('pill-ghost-dmg-time');
  game.pillGhostDmgFill = document.getElementById('pill-ghost-dmg-fill');

  game.pillGaugeBurn = document.getElementById('pill-gauge-burn');
  game.pillGaugeBurnTime = document.getElementById('pill-gauge-burn-time');
  game.pillGaugeBurnFill = document.getElementById('pill-gauge-burn-fill');

  game.pillGhostAura = document.getElementById('pill-ghost-aura');
  game.pillGhostAuraTime = document.getElementById('pill-ghost-aura-time');
  game.pillGhostAuraFill = document.getElementById('pill-ghost-aura-fill');

  game.btnAuto = document.getElementById('btn-auto');
  game.btnCrt = document.getElementById('btn-crt');
  game.btnSfx = document.getElementById('btn-sfx');
  game.btnPause = document.getElementById('btn-pause');

  game.overlayStart = document.getElementById('overlay-start');
  game.overlayControls = document.getElementById('overlay-controls');
  game.overlayArchive = document.getElementById('overlay-archive');
  game.archiveScroll = document.getElementById('archive-scroll');
  game.sectorsScroll = document.getElementById('sectors-scroll');
  game.fieldGuideScroll = document.getElementById('field-guide-scroll');
  game.btnArchiveTabCards = document.getElementById('btn-archive-tab-cards');
  game.btnArchiveTabSectors = document.getElementById('btn-archive-tab-sectors');
  game.btnArchiveTabGuide = document.getElementById('btn-archive-tab-guide');
  game.overlayLeaderboard = document.getElementById('overlay-leaderboard');
  game.overlaySkins = document.getElementById('overlay-skins');
  game.skinsList = document.getElementById('skins-list');
  game.skinsEnemyList = document.getElementById('skins-enemy-list');
  game.btnSkinsTabShips = document.getElementById('btn-skins-tab-ships');
  game.btnSkinsTabEnemies = document.getElementById('btn-skins-tab-enemies');
  game.overlayPause = document.getElementById('overlay-pause');
  game.overlayGameOver = document.getElementById('overlay-gameover');

  game.leaderboardList = document.getElementById('leaderboard-list');
  game.btnLbTabNormal = document.getElementById('btn-lb-tab-normal');
  game.btnLbTabHard = document.getElementById('btn-lb-tab-hard');
  game.btnLbExpand = document.getElementById('btn-lb-expand');
  game.lbExpanded = false;
  game.lbExpandedEntryId = null;
  game.lbClearWrap = document.getElementById('lb-clear-wrap');
  game.lbClearStep0 = document.getElementById('lb-clear-step0');
  game.lbClearStep1 = document.getElementById('lb-clear-step1');
  game.lbClearStep2 = document.getElementById('lb-clear-step2');

  game.btnModeNormal = document.getElementById('btn-mode-normal');
  game.btnModeHard = document.getElementById('btn-mode-hard');
  game.goModeBadge = document.getElementById('go-mode-badge');
  game.goSavePanel = document.getElementById('go-save-panel');
  game.goCallsignInput = document.getElementById('go-callsign-input');
  game.btnSaveScore = document.getElementById('btn-save-score');
  game.goSaveStatus = document.getElementById('go-save-status');

  game.dockDot = document.getElementById('dock-dot');
  game.dockStatusText = document.getElementById('dock-status-text');
  game.touchFire = document.getElementById('touch-fire');
  game.desktopBar = document.getElementById('desktop-bar');
  game.btnShowTouch = document.getElementById('btn-show-touch');
  game.btnHideTouch = document.getElementById('btn-hide-touch');

  const menuVer = document.getElementById('menu-version');
  const pauseVer = document.getElementById('pause-version');
  if (menuVer) menuVer.textContent = GAME_VERSION;
  if (pauseVer) pauseVer.textContent = GAME_VERSION;
}

const MIRAI_ARCHIVE_FORMATIONS = [
  { id: 'SPEARHEAD', name: 'SPEARHEAD', arch: 'OFFENSE', countLabel: '9 BOTNETS', patIdx: 0, polyY: 22 },
  { id: 'TRIDENT_LANCE', name: 'TRIDENT LANCE', arch: 'OFFENSE', countLabel: '9 BOTNETS', patIdx: 2, polyY: 24 },
  { id: 'TWIN_FANG', name: 'TWIN FANG', arch: 'OFFENSE', countLabel: '8 BOTNETS', patIdx: 4, polyY: 29 },
  { id: 'CROSS_VORTEX', name: 'CROSS VORTEX', arch: 'OFFENSE', countLabel: '8 BOTNETS', patIdx: 6, polyY: 29 },
  { id: 'AEGIS_SHELL', name: 'AEGIS SHELL', arch: 'DEFENSE', countLabel: '15 BOTNETS', patIdx: 1, polyY: 29 },
  { id: 'CITADEL_DIAMOND', name: 'CITADEL DIAMOND', arch: 'DEFENSE', countLabel: '14 BOTNETS', patIdx: 3, polyY: 28 },
  { id: 'BULWARK_PHALANX', name: 'BULWARK PHALANX', arch: 'DEFENSE', countLabel: '14 BOTNETS', patIdx: 5, polyY: 21 },
  { id: 'GATE_SENTINEL', name: 'GATE SENTINEL', arch: 'DEFENSE', countLabel: '15 BOTNETS', patIdx: 7, polyY: 21 }
];

export function buildArchiveCards(game) {
  const container = document.getElementById('archive-scroll');
  container.innerHTML = '';
  game.archivePreviews = [];
  game.archiveMiraiFormationPreviews = [];
  game.archiveMiraiFormationsOpen = false;

  for (const entry of ARCHIVE_ENTRIES) {
    const card = document.createElement('article');
    card.className = `archive-card ${entry.cardClass}`;

    const top = document.createElement('div');
    top.className = 'archive-card-top';

    const previewBox = document.createElement('div');
    previewBox.className = 'archive-preview-box';
    const pCanvas = document.createElement('canvas');
    pCanvas.className = 'archive-preview-canvas';
    pCanvas.width = 68;
    pCanvas.height = 58;
    previewBox.appendChild(pCanvas);
    game.archivePreviews.push({ id: entry.id, ctx: pCanvas.getContext('2d') });

    const meta = document.createElement('div');
    meta.className = 'archive-meta';
    meta.innerHTML = `
      <div class="archive-name-row">
        <div class="archive-title-group">
          <span class="archive-name">${entry.name}</span>
          ${entry.capsuleName ? `<span class="archive-capsule-label cap-${entry.badgeClass}">${entry.capsuleName}</span>` : ''}
        </div>
        <span class="tier-badge ${entry.badgeClass}">${entry.badge}</span>
      </div>
      <div class="stat-chips">
        ${entry.stats.map(s => `<span class="stat-chip ${s.cls}">${s.text}</span>`).join('')}
      </div>
    `;

    top.appendChild(previewBox);
    top.appendChild(meta);

    card.appendChild(top);

    // RPG / Shooter-style big-number stat strip (instant glanceable damage, ammo & shield!)
    if (Array.isArray(entry.statBoxes) && entry.statBoxes.length > 0) {
      const strip = document.createElement('div');
      strip.className = 'archive-rpg-stats';
      for (const box of entry.statBoxes) {
        const cell = document.createElement('div');
        cell.className = `rpg-stat-box tone-${box.tone || 'ammo'}`;
        cell.innerHTML = `
          <span class="rpg-stat-label">${box.label}</span>
          <span class="rpg-stat-val">${box.value}</span>
          <span class="rpg-stat-sub">${box.sub || ''}</span>
        `;
        strip.appendChild(cell);
      }
      card.appendChild(strip);
    }

    // Crisp aligned key-value spec sheet (replaces dense walls of prose!)
    if (Array.isArray(entry.specRows) && entry.specRows.length > 0) {
      const table = document.createElement('div');
      table.className = 'archive-spec-rows';
      for (const row of entry.specRows) {
        const line = document.createElement('div');
        line.className = `archive-spec-row ${row.tone ? `tone-${row.tone}` : ''}`;
        const lbl = document.createElement('span');
        lbl.className = 'spec-lbl';
        lbl.textContent = row.label;
        const val = document.createElement('span');
        val.className = 'spec-val';
        val.textContent = row.value;
        line.append(lbl, val);
        table.appendChild(line);
      }
      card.appendChild(table);
    }

    if (entry.fullDesc) {
      const wrap = document.createElement('div');
      wrap.className = 'archive-details-wrap';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'archive-details-toggle';
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.textContent = '▸ FULL DETAILS';

      const panel = document.createElement('div');
      panel.className = 'archive-details-panel hidden';
      const fullP = document.createElement('p');
      fullP.className = 'archive-desc';
      fullP.textContent = entry.fullDesc;
      panel.appendChild(fullP);

      toggleBtn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        const isOpen = panel.classList.toggle('hidden') === false;
        toggleBtn.setAttribute('aria-expanded', String(isOpen));
        toggleBtn.classList.toggle('is-open', isOpen);
        toggleBtn.textContent = isOpen ? '▾ HIDE DETAILS' : '▸ FULL DETAILS';
      });

      wrap.append(toggleBtn, panel);
      card.appendChild(wrap);
    }

    if (entry.desc) {
      const desc = document.createElement('p');
      desc.className = 'archive-desc';
      desc.textContent = entry.desc;
      card.appendChild(desc);
    }

    if (entry.id === 'MIRAI_LEGION') {
      const wrap = document.createElement('div');
      wrap.className = 'archive-formations-wrap';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'archive-form-toggle';
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.textContent = `▸ FORMATIONS (${MIRAI_ARCHIVE_FORMATIONS.length})`;

      const panel = document.createElement('div');
      panel.className = 'archive-form-panel hidden';

      const groups = [
        { arch: 'OFFENSE', title: 'OFFENSE', cls: 'is-off' },
        { arch: 'DEFENSE', title: 'DEFENSE', cls: 'is-def' }
      ];

      for (const grp of groups) {
        const subhead = document.createElement('div');
        subhead.className = `archive-form-subhead ${grp.cls}`;
        subhead.textContent = grp.title;
        panel.appendChild(subhead);

        const grid = document.createElement('div');
        grid.className = 'archive-form-grid';

        for (const fm of MIRAI_ARCHIVE_FORMATIONS.filter(x => x.arch === grp.arch)) {
          const item = document.createElement('div');
          item.className = `archive-form-item ${grp.cls}`;

          const fCanvas = document.createElement('canvas');
          fCanvas.className = 'archive-form-canvas';
          fCanvas.width = 68;
          fCanvas.height = 58;

          const fMeta = document.createElement('div');
          fMeta.className = 'archive-form-meta';
          const fName = document.createElement('span');
          fName.className = 'archive-form-name';
          fName.textContent = fm.name;
          const fTag = document.createElement('span');
          fTag.className = 'archive-form-tag';
          fTag.textContent = fm.countLabel;
          fMeta.append(fName, fTag);

          item.append(fCanvas, fMeta);
          grid.appendChild(item);
          game.archiveMiraiFormationPreviews.push({
            ...fm,
            ctx: fCanvas.getContext('2d')
          });
        }
        panel.appendChild(grid);
      }

      toggleBtn.addEventListener('click', (e) => {
        e.currentTarget.blur();
        game.archiveMiraiFormationsOpen = !game.archiveMiraiFormationsOpen;
        const isOpen = game.archiveMiraiFormationsOpen;
        panel.classList.toggle('hidden', !isOpen);
        toggleBtn.setAttribute('aria-expanded', String(isOpen));
        toggleBtn.classList.toggle('is-open', isOpen);
        toggleBtn.textContent = `${isOpen ? '▾' : '▸'} FORMATIONS (${MIRAI_ARCHIVE_FORMATIONS.length})`;
      });

      wrap.append(toggleBtn, panel);
      card.appendChild(wrap);
    }

    container.appendChild(card);
  }
}

export function buildSectorsGuide(game) {
  const container = game.sectorsScroll || document.getElementById('sectors-scroll');
  if (!container) return;
  container.innerHTML = '';
  game.sectorPreviews = [];

  // Compact quick-jump pill bar for every Sector + Hard Mode
  const nav = document.createElement('div');
  nav.className = 'sec-nav';
  nav.setAttribute('aria-label', 'Sector Quick Jump');
  for (const sec of SECTOR_ENTRIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `sec-jump-btn sec-acc-${sec.accent}`;
    btn.textContent = sec.shortLabel;
    btn.title = `${sec.title} — ${sec.subtitle}`;
    btn.addEventListener('click', (e) => {
      e.currentTarget.blur();
      const target = document.getElementById(`sec-card-${sec.id}`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    nav.appendChild(btn);
  }
  container.appendChild(nav);

  const hint = document.createElement('div');
  hint.className = 'fg-archive-hint';
  hint.textContent = 'Sector progression, live animated unlocks & challenge milestones — switch to ARCHIVE for full unit/power-up specs.';
  container.appendChild(hint);

  const buildShowcaseTile = (item, kind) => {
    const tile = document.createElement('div');
    tile.className = `sector-unit-tile is-${kind} ${item.badgeCls ? `tile-acc-${item.badgeCls}` : ''}`;

    const cvWrap = document.createElement('div');
    cvWrap.className = 'sector-unit-canvas-wrap';
    const cv = document.createElement('canvas');
    cv.className = 'sector-unit-canvas';
    cv.width = 80;
    cv.height = 68;
    cvWrap.appendChild(cv);

    const nameEl = document.createElement('div');
    nameEl.className = 'sector-unit-name';
    nameEl.textContent = item.name;

    const capEl = item.capsuleName ? document.createElement('div') : null;
    if (capEl) {
      capEl.className = `sector-unit-cap ${item.badgeCls ? `cap-${item.badgeCls}` : ''}`;
      capEl.textContent = item.capsuleName;
    }

    const subEl = document.createElement('div');
    subEl.className = `sector-unit-sub ${item.badgeCls ? `sub-${item.badgeCls}` : ''}`;
    subEl.textContent = item.sub;

    if (capEl) tile.append(cvWrap, nameEl, capEl, subEl);
    else tile.append(cvWrap, nameEl, subEl);
    game.sectorPreviews.push({ id: item.id, ctx: cv.getContext('2d'), w: 80, h: 68, el: cv });
    return tile;
  };

  for (const sec of SECTOR_ENTRIES) {
    const card = document.createElement('article');
    card.id = `sec-card-${sec.id}`;
    card.className = `sector-card sec-acc-${sec.accent}`;

    const head = document.createElement('div');
    head.className = 'sector-card-head';
    head.innerHTML = `
      <div class="sector-head-left">
        <span class="sector-title">${sec.title}</span>
        <span class="sector-subtitle">${sec.subtitle}</span>
      </div>
      <span class="sector-badge sec-acc-${sec.accent}">${sec.badge}</span>
    `;
    card.appendChild(head);

    if (sec.metaChips && sec.metaChips.length > 0) {
      const chips = document.createElement('div');
      chips.className = 'stat-chips';
      chips.innerHTML = sec.metaChips
        .map(c => `<span class="stat-chip ${c.cls || ''}">${c.text}</span>`)
        .join('');
      card.appendChild(chips);
    }

    const hasEnemies = Array.isArray(sec.enemies) && sec.enemies.length > 0;
    const hasCapsules = Array.isArray(sec.capsules) && sec.capsules.length > 0;

    if (sec.emptyRosterBanner) {
      const banner = document.createElement('div');
      banner.className = 'sector-hard-banner';
      banner.textContent = sec.emptyRosterBanner;
      card.appendChild(banner);
    } else if (hasEnemies && hasCapsules && sec.enemies.length === 1 && sec.capsules.length === 1) {
      // Balanced side-by-side 2-column showcase when a sector unlocks 1 enemy + 1 capsule
      const split = document.createElement('div');
      split.className = 'sector-unlock-split';

      const eCol = document.createElement('div');
      eCol.className = 'sector-unlock-group';
      const eLbl = document.createElement('div');
      eLbl.className = 'sector-group-label is-enemy';
      eLbl.textContent = 'NEW ENEMY';
      eCol.append(eLbl, buildShowcaseTile(sec.enemies[0], 'enemy'));

      const cCol = document.createElement('div');
      cCol.className = 'sector-unlock-group';
      const cLbl = document.createElement('div');
      cLbl.className = 'sector-group-label is-capsule';
      cLbl.textContent = 'NEW CAPSULE';
      cCol.append(cLbl, buildShowcaseTile(sec.capsules[0], 'capsule'));

      split.append(eCol, cCol);
      card.appendChild(split);
    } else {
      if (hasEnemies) {
        const eGrp = document.createElement('div');
        eGrp.className = 'sector-unlock-group';
        const eLbl = document.createElement('div');
        eLbl.className = 'sector-group-label is-enemy';
        eLbl.textContent = sec.enemies.length === 1 ? 'NEW ENEMY' : `NEW ENEMIES (${sec.enemies.length})`;
        const eGrid = document.createElement('div');
        eGrid.className = `sector-unit-grid cols-${Math.min(3, sec.enemies.length)}`;
        for (const en of sec.enemies) {
          eGrid.appendChild(buildShowcaseTile(en, 'enemy'));
        }
        eGrp.append(eLbl, eGrid);
        card.appendChild(eGrp);
      }

      if (hasCapsules) {
        const cGrp = document.createElement('div');
        cGrp.className = 'sector-unlock-group';
        const cLbl = document.createElement('div');
        cLbl.className = 'sector-group-label is-capsule';
        cLbl.textContent = sec.capsules.length === 1 ? 'NEW CAPSULE' : `NEW CAPSULES (${sec.capsules.length})`;
        const cGrid = document.createElement('div');
        cGrid.className = `sector-unit-grid cols-${Math.min(3, sec.capsules.length)}`;
        for (const cap of sec.capsules) {
          cGrid.appendChild(buildShowcaseTile(cap, 'capsule'));
        }
        cGrp.append(cLbl, cGrid);
        card.appendChild(cGrp);
      } else if (sec.emptyCapsulesText) {
        const emptyCap = document.createElement('div');
        emptyCap.className = 'sector-empty-note';
        emptyCap.textContent = sec.emptyCapsulesText;
        card.appendChild(emptyCap);
      }
    }

    if (sec.notes && sec.notes.length > 0) {
      const notesList = document.createElement('ul');
      notesList.className = 'sector-notes';
      for (const line of sec.notes) {
        const li = document.createElement('li');
        li.textContent = line;
        notesList.appendChild(li);
      }
      card.appendChild(notesList);
    }

    container.appendChild(card);
  }
}

export function buildFieldGuide(game) {
  const container = game.fieldGuideScroll || document.getElementById('field-guide-scroll');
  if (!container) return;
  container.innerHTML = '';

  // Compact quick-jump pill bar at the top of the Field Guide
  const nav = document.createElement('div');
  nav.className = 'fg-nav';
  nav.setAttribute('aria-label', 'Field Guide Sections');
  for (const sec of FIELD_GUIDE_SECTIONS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `fg-jump-btn fg-acc-${sec.accent}`;
    btn.textContent = sec.label;
    btn.addEventListener('click', (e) => {
      e.currentTarget.blur();
      const target = document.getElementById(`fg-sec-${sec.id}`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    nav.appendChild(btn);
  }
  container.appendChild(nav);

  // Subtle cross-link note clarifying Archive (sprites/stats) vs Field Guide (rules/secrets)
  const hint = document.createElement('div');
  hint.className = 'fg-archive-hint';
  hint.textContent = 'Systems, matchups & hidden rules — switch to ARCHIVE for individual ship, enemy & capsule sprites and full stat cards.';
  container.appendChild(hint);

  // Render every section purely from FIELD_GUIDE_SECTIONS & FIELD_GUIDE_ENTRIES
  for (const sec of FIELD_GUIDE_SECTIONS) {
    const entries = FIELD_GUIDE_ENTRIES.filter(entry => entry.section === sec.id);
    if (entries.length === 0) continue;

    const sectionEl = document.createElement('section');
    sectionEl.id = `fg-sec-${sec.id}`;
    sectionEl.className = `fg-section fg-acc-${sec.accent}`;

    const head = document.createElement('div');
    head.className = 'fg-section-head';
    const titleEl = document.createElement('h3');
    titleEl.className = 'fg-section-title';
    titleEl.textContent = sec.title;
    const kickerEl = document.createElement('span');
    kickerEl.className = 'fg-section-kicker';
    kickerEl.textContent = sec.kicker;
    head.append(titleEl, kickerEl);
    sectionEl.appendChild(head);

    const list = document.createElement('div');
    list.className = 'fg-entry-list';
    for (const item of entries) {
      const card = document.createElement('article');
      card.className = `fg-card fg-acc-${item.accent || sec.accent}`;

      const top = document.createElement('div');
      top.className = 'fg-card-top';
      const nameEl = document.createElement('span');
      nameEl.className = 'fg-name';
      nameEl.textContent = item.name;
      top.appendChild(nameEl);

      if (item.tag) {
        const tagEl = document.createElement('span');
        tagEl.className = 'fg-tag';
        tagEl.textContent = item.tag;
        top.appendChild(tagEl);
      }
      card.appendChild(top);

      const linesWrap = document.createElement('div');
      linesWrap.className = 'fg-lines';
      for (const text of (item.lines || [])) {
        const p = document.createElement('p');
        p.className = 'fg-line';
        p.textContent = text;
        linesWrap.appendChild(p);
      }
      card.appendChild(linesWrap);
      list.appendChild(card);
    }

    sectionEl.appendChild(list);
    container.appendChild(sectionEl);
  }
}

export function syncArchiveTabsUI(game) {
  const tab = game.archiveTab || 'ARCHIVE';
  const isArchive = tab === 'ARCHIVE';
  const isSectors = tab === 'SECTORS';
  const isGuide = tab === 'GUIDE';
  if (game.btnArchiveTabCards) game.btnArchiveTabCards.classList.toggle('selected', isArchive);
  if (game.btnArchiveTabSectors) game.btnArchiveTabSectors.classList.toggle('selected', isSectors);
  if (game.btnArchiveTabGuide) game.btnArchiveTabGuide.classList.toggle('selected', isGuide);
  if (game.archiveScroll) game.archiveScroll.classList.toggle('hidden', !isArchive);
  if (game.sectorsScroll) game.sectorsScroll.classList.toggle('hidden', !isSectors);
  if (game.fieldGuideScroll) game.fieldGuideScroll.classList.toggle('hidden', !isGuide);
}

function getMiraiArchivePolyY(patIdx) {
  if (patIdx === 0) return 22; // SPEARHEAD
  if (patIdx === 2) return 24; // TRIDENT_LANCE
  if (patIdx === 3) return 28; // CITADEL_DIAMOND
  if (patIdx === 5 || patIdx === 7) return 21; // BULWARK_PHALANX / GATE_SENTINEL
  return 29; // AEGIS_SHELL / TWIN_FANG / CROSS_VORTEX
}

function getMiraiArchivePatternPts(patIdx, t) {
  if (patIdx === 0) {
    // 0: SPEARHEAD (Offense, 9 Botnets)
    return [
      [34, 51], [23, 44], [45, 44], [13, 35], [55, 35],
      [7, 23], [61, 23], [18, 12], [50, 12]
    ];
  }
  if (patIdx === 1) {
    // 1: AEGIS_SHELL (Defense, 12 Botnets: 4 inner + 8 outer counter-rotating)
    const pts = [];
    for (let i = 0; i < 4; i++) {
      const a = t * 0.95 + (i / 4) * Math.PI * 2;
      pts.push([34 + Math.cos(a) * 14, 29 + Math.sin(a) * 12]);
    }
    for (let i = 0; i < 8; i++) {
      const a = -t * 0.55 + (i / 8) * Math.PI * 2;
      pts.push([34 + Math.cos(a) * 26, 29 + Math.sin(a) * 22]);
    }
    return pts;
  }
  if (patIdx === 2) {
    // 2: TRIDENT_LANCE (Offense, 9 Botnets: 2-deep center spine + shoulders + twin outer prongs + crown)
    return [
      [34, 49], [34, 38], [22, 32], [46, 32],
      [11, 42], [57, 42], [10, 27], [58, 27], [34, 10]
    ];
  }
  if (patIdx === 3) {
    // 3: CITADEL_DIAMOND (Defense, 14 Botnets: 10 diamond perimeter + 4 inner cross)
    const tilt = Math.sin(t * 1.1) * 0.08;
    const outer = [
      [0, 24], [-11, 16], [11, 16], [-21, 7], [21, 7],
      [-26, -3], [26, -3], [-15, -13], [15, -13], [0, -20]
    ];
    const inner = [[0, 12], [-13, 0], [13, 0], [0, -11]];
    const pts = [];
    for (const [ox, oy] of outer) {
      const rx = ox * Math.cos(tilt) - oy * Math.sin(tilt);
      const ry = ox * Math.sin(tilt) + oy * Math.cos(tilt);
      pts.push([34 + rx, 28 + ry]);
    }
    for (const [ox, oy] of inner) pts.push([34 + ox, 28 + oy]);
    return pts;
  }
  if (patIdx === 4) {
    // 4: TWIN_FANG (Offense, 8 Botnets in dual flanking rail columns)
    return [
      [11, 11], [8, 23], [11, 35], [17, 47],
      [57, 11], [60, 23], [57, 35], [51, 47]
    ];
  }
  if (patIdx === 5) {
    // 5: BULWARK_PHALANX (Defense, 12 Botnets: 6 outer arc + 4 inner arc + 2 rear guards)
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 0.12 + (i / 5) * Math.PI * 0.76;
      pts.push([34 + Math.cos(a) * 27, 25 + Math.sin(a) * 24]);
    }
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * 0.18 + (i / 3) * Math.PI * 0.64;
      pts.push([34 + Math.cos(a) * 16, 25 + Math.sin(a) * 14]);
    }
    pts.push([18, 11], [50, 11]);
    return pts;
  }
  if (patIdx === 6) {
    // 6: CROSS_VORTEX (Offense, 8 Botnets: 4 inner sweeping blades + 4 outer swept tips)
    const pts = [];
    const rot = t * 0.95;
    for (let i = 0; i < 4; i++) {
      const aIn = rot + (i / 4) * Math.PI * 2;
      const aOut = aIn + 0.24;
      pts.push([34 + Math.cos(aIn) * 13, 29 + Math.sin(aIn) * 11]);
      pts.push([34 + Math.cos(aOut) * 25, 29 + Math.sin(aOut) * 20]);
    }
    return pts;
  }
  // 7: GATE_SENTINEL (Defense, 15 Botnets: 5 inner halo + dual counter-sliding 5-Botnet front blast doors)
  const pts = [];
  for (let i = 0; i < 5; i++) {
    const a = t * 0.72 + (i / 5) * Math.PI * 2;
    pts.push([34 + Math.cos(a) * 15, 21 + Math.sin(a) * 11]);
  }
  const slide = Math.sin(t * 1.45) * 7;
  for (let i = 0; i < 5; i++) {
    const bx = 34 + (i - 2) * 11;
    pts.push([bx + slide, 38]);
    pts.push([bx - slide, 49]);
  }
  return pts;
}

function drawArchiveEntityCanvas(game, c, id, t, w = 68, h = 58) {
  c.clearRect(0, 0, w, h);
  c.strokeStyle = 'rgba(0, 246, 255, 0.14)';
  c.lineWidth = 1;
  const gxStep = Math.round(w / 4);
  const gyStep = Math.round(h / 4);
  for (let gx = gxStep; gx < w; gx += gxStep) {
    c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, h); c.stroke();
  }
  for (let gy = gyStep; gy < h; gy += gyStep) {
    c.beginPath(); c.moveTo(0, gy); c.lineTo(w, gy); c.stroke();
  }

  c.save();
  c.imageSmoothingEnabled = false;
  const fitScale = (w > 68 && h > 58) ? 1.12 : 1.0;
  c.translate(w * 0.5, h * 0.5);
  c.scale(fitScale, fitScale);
  c.translate(-34, -29);

  const bob = Math.sin(t * 2.6) * 2.5;
  if (id === 'PLAYER') {
    const bank = Math.sin(t * 1.9);
    c.imageSmoothingEnabled = getAurexSkinMeta(game.aurexSkin).renderer === 'ALPHA_VECTOR';
    drawAurexFighter(
      c, 34, 31 + bob, false, false, false, t, null, false, false,
      game.aurexSkin,
      { bankAxis: bank, thrustAxis: 0.3, animClip: bank < -0.25 ? 'bank_left' : (bank > 0.25 ? 'bank_right' : 'idle'), bankFrame: Math.min(3, Math.round(Math.abs(bank) * 3)) }
    );
  } else if (id === 'CAPSULE_CYAN') {
    drawPixelCapsule(c, 34, 29 + bob, 'CYAN', t, 1.35);
  } else if (id === 'CAPSULE_RED') {
    drawPixelCapsule(c, 34, 29 + bob, 'RED', t, 1.35);
  } else if (id === 'CAPSULE_PURPLE') {
    drawPixelCapsule(c, 34, 29 + bob, 'PURPLE', t, 1.35);
  } else if (id === 'CAPSULE_YELLOW') {
    drawPixelCapsule(c, 34, 29 + bob, 'YELLOW', t, 1.35);
  } else if (id === 'CAPSULE_CLONE') {
    drawPixelCapsule(c, 34, 29 + bob, 'CLONE', t, 1.35);
  } else if (id === 'CAPSULE_PLASMA') {
    drawPixelCapsule(c, 34, 29 + bob, 'PLASMA', t, 1.35);
  } else if (id === 'CAPSULE_PAYLOAD') {
    drawPixelCapsule(c, 34, 29 + bob, 'PAYLOAD', t, 1.35);
  } else if (id === 'CAPSULE_BEACON') {
    drawPixelCapsule(c, 34, 29 + bob, 'BEACON', t, 1.35);
  } else if (id === 'CAPSULE_FORCEFIELD') {
    drawPixelCapsule(c, 34, 29 + bob, 'FORCEFIELD', t, 1.35);
  } else if (id === 'CAPSULE_CIPHER') {
    drawPixelCapsule(c, 34, 29 + bob, 'CIPHER', t, 1.35);
  } else if (id === 'CAPSULE_RAZOR') {
    drawPixelCapsule(c, 34, 29 + bob, 'RAZOR', t, 1.35);
  } else if (id === 'CAPSULE_PURGE') {
    drawPixelCapsule(c, 34, 29, 'PURGE', 0, 1.35);
  } else if (id === 'WRAITH') {
    const isPixelEnemy = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';
    c.imageSmoothingEnabled = !isPixelEnemy;
    const spinDemo = (t % 4.0) > 2.8;
    drawEnemySprite(c, {
      type: 'WRAITH',
      state: spinDemo ? 'WRAITH_MELEE' : 'FORMATION',
      wraithSpinning: spinDemo,
      wraithSpinAngle: t * 30,
      wraithBladeMask: [true, true, true, true],
      wraithBladesLeft: 6,
      x: 34,
      y: 31 + bob * 0.7,
      hp: 4,
      maxHp: 4,
      hitFlash: 0,
      angle: 0,
      animPhase: 0
    }, t, 0.86, game.enemySkin);
  } else if (id === 'SPOOF') {
    const isPixelEnemy = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';
    c.imageSmoothingEnabled = !isPixelEnemy;
    drawEnemySprite(c, {
      type: 'SPOOF',
      state: 'DIVING',
      spoofGlitchFlash: (t % 2.4) > 1.85 ? 0.3 : 0,
      x: 34,
      y: 29 + bob,
      hp: 2,
      maxHp: 2,
      hitFlash: 0,
      angle: 0,
      animPhase: 0
    }, t, 1.18, game.enemySkin);
  } else if (id === 'LANCER') {
    const isPixelEnemy = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';
    c.imageSmoothingEnabled = !isPixelEnemy;
    drawEnemySprite(c, {
      type: 'LANCER',
      state: 'LANCER_MARCH',
      x: 34,
      y: 27 + bob * 0.7,
      hp: 5,
      maxHp: 5,
      hitFlash: 0,
      angle: 0,
      animPhase: 0
    }, t, 0.98, game.enemySkin);
  } else if (id === 'GHOST_PROCESS') {
    // Live preview alternates between 1st Form (Ghost Process) & 2nd Form (Fatal.ERR)!
    const isPixelEnemy = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';
    c.imageSmoothingEnabled = !isPixelEnemy;
    const isFatal = (Math.floor(t / 2.4) % 2) === 1;
    drawEnemySprite(c, {
      type: 'GHOST_PROCESS',
      ghostPhase: isFatal ? 2 : 1,
      ghostChasing: isFatal && ((t % 2.4) > 1.4),
      x: 34,
      y: isFatal ? 27 + bob * 0.7 : 29 + bob,
      hp: isFatal ? 40 : 4,
      maxHp: isFatal ? 40 : 4,
      hitFlash: 0,
      angle: 0,
      animPhase: 0
    }, t, isFatal ? 0.76 : 0.96, game.enemySkin);
  } else if (id === 'BIT_BUG') {
    // Live preview shows initial 6-HP Cipher parent (left) & inverted 1-HP cell-divided clone (right)!
    const isPixelEnemy = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';
    c.imageSmoothingEnabled = !isPixelEnemy;
    drawEnemySprite(c, {
      type: 'BIT_BUG',
      isBitBugClone: false,
      bitBugCanSplit: true,
      bitBugSplitTimer: 2.0,
      legClock: t * 5,
      x: 23,
      y: 29 + bob * 0.6,
      hp: 6,
      maxHp: 6,
      hitFlash: 0,
      angle: 0,
      animPhase: 0
    }, t, 0.78, game.enemySkin);
    drawEnemySprite(c, {
      type: 'BIT_BUG',
      isBitBugClone: true,
      bitBugCanSplit: false,
      legClock: t * 6 + 1,
      x: 48,
      y: 31 - bob * 0.6,
      hp: 1,
      maxHp: 1,
      hitFlash: 0,
      angle: 0,
      animPhase: 1.5
    }, t, 0.74, game.enemySkin);
  } else if (id === 'SENTRY') {
    const isPixelEnemy = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';
    c.imageSmoothingEnabled = !isPixelEnemy;
    const sx = 34;
    const sy = 23 + bob * 0.7;
    const sc = 0.78;
    const mockSentry = {
      type: 'SENTRY',
      x: sx,
      y: sy,
      hp: 4,
      maxHp: 4,
      shieldHp: 20,
      shieldMaxHp: 20,
      shieldProg: 1,
      shieldFlash: 0,
      hitFlash: 0,
      angle: 0,
      animPhase: 0
    };
    drawEnemySprite(c, mockSentry, t, sc, game.enemySkin);
    c.save();
    c.translate(sx, sy);
    c.scale(sc, sc);
    drawSentryByteShield(c, { ...mockSentry, x: 0, y: 0 }, t, isPixelEnemy);
    c.restore();
  } else if (id === 'MIRAI_LEGION') {
    // Full 8-Swarm live preview smoothly morphing across all 8 Offense <-> Defense Mirai Legion formations!
    const isPixelEnemy = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';
    c.imageSmoothingEnabled = !isPixelEnemy;
    const phase = (t / 2.3) % 8;
    const patIdx = Math.floor(phase);
    const nextIdx = (patIdx + 1) % 8;
    const local = phase - patIdx;
    const blend = local > 0.80 ? (local - 0.80) / 0.20 : 0;
    const ease = blend * blend * (3 - 2 * blend);

    const arch = patIdx % 2 === 0 ? 'OFFENSE' : 'DEFENSE';
    const nextArch = nextIdx % 2 === 0 ? 'OFFENSE' : 'DEFENSE';
    const drawArch = ease > 0.5 ? nextArch : arch;
    const legionBob = Math.sin(t * 2.6) * 1.4;

    const pA = getMiraiArchivePatternPts(patIdx, t);
    const pB = getMiraiArchivePatternPts(nextIdx, t);
    const count = Math.max(pA.length, pB.length);
    const cyA = getMiraiArchivePolyY(patIdx);
    const cyB = getMiraiArchivePolyY(nextIdx);
    const polyY = cyA + (cyB - cyA) * ease + legionBob;
    const polyHp = drawArch === 'DEFENSE' ? 32 : 20;
    const botHp = drawArch === 'DEFENSE' ? 6 : 4;

    drawEnemySprite(c, {
      type: 'POLYMORPH',
      miraiLegionId: 1,
      miraiArchetype: drawArch,
      x: 34,
      y: polyY,
      hp: polyHp,
      maxHp: polyHp,
      hitFlash: 0,
      angle: 0,
      animPhase: 0
    }, t, 0.45, game.enemySkin);

    for (let bi = 0; bi < count; bi++) {
      const a = pA[bi % pA.length];
      const b = pB[bi % pB.length];
      const bx = a[0] + (b[0] - a[0]) * ease;
      const by = a[1] + (b[1] - a[1]) * ease + legionBob;
      const isActive = drawArch === 'OFFENSE' && bi === 0 && Math.floor(t * 6) % 2 === 0;
      drawEnemySprite(c, {
        type: 'BOTNET',
        miraiLegionId: 1,
        miraiArchetype: drawArch,
        state: isActive ? 'BOTNET_LOCK' : 'MIRAI_FORMATION',
        x: bx,
        y: by,
        hp: botHp,
        maxHp: botHp,
        hitFlash: 0,
        angle: 0,
        animPhase: bi * 0.6
      }, t, 0.34, game.enemySkin);
    }
  } else if (id === 'CENTOID' || id === 'ALPHA_CENTOID' || id === 'CENTOPHAGE') {
    // Miniature 3-segment Centoid / Super Centoid / Master Centophage chain with horned head in front!
    const isAlpha = id === 'ALPHA_CENTOID';
    const isPhage = id === 'CENTOPHAGE';
    const isPixelEnemy = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';
    c.imageSmoothingEnabled = !isPixelEnemy;
    const segs = [
      { x: 18, y: 31 + Math.sin(t * 3.5 + 1.4) * 3.5, head: false, tail: true, ord: 2 },
      { x: 33, y: 29 + Math.sin(t * 3.5 + 0.7) * 3.5, head: false, tail: false, ord: 1 },
      { x: 48, y: 30 + Math.sin(t * 3.5) * 3.5, head: true, tail: false, ord: 0 }
    ];
    for (const s of segs) {
      const hpVal = isPhage ? (s.head ? 8 : 3) : (isAlpha ? (s.head ? 6 : 2) : (s.head ? 4 : 1));
      drawEnemySprite(c, {
        type: id,
        x: s.x,
        y: s.y,
        hp: hpVal,
        maxHp: hpVal,
        hitFlash: 0,
        angle: 0,
        isCentoid: true,
        isCentoidHead: s.head,
        isCentoidTail: s.tail,
        centoidOrder: s.ord
      }, t, 0.72, game.enemySkin);
    }
  } else if (id === 'ENFORCER_WING') {
    const isPixelEnemy = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';
    c.imageSmoothingEnabled = !isPixelEnemy;
    drawEnforcerWingSprite(c, { variant: 'FLUX', x: 22, y: 30 + bob, angle: -Math.PI / 2 }, game.enemySkin, t);
    drawEnforcerWingSprite(c, { variant: 'NULL', x: 46, y: 30 - bob, angle: -Math.PI / 2 }, game.enemySkin, t);
  } else {
    const isMeta = id === 'METAMORPH';
    const isMaster = id === 'MASTER_FLUX_ENFORCER' || id === 'MASTER_NULL_ENFORCER' || isMeta;
    const isPulsar = id === 'PULSAR';
    const isPoly = id === 'POLYMORPH';
    const isBot = id === 'BOTNET';
    const isElite = isMaster || id === 'FLUX_ENFORCER' || id === 'NULL_ENFORCER' || isPulsar || isPoly;
    const isPixelEnemy = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';
    c.imageSmoothingEnabled = !isPixelEnemy;
    drawEnemySprite(c, {
      type: id,
      miraiArchetype: (isPoly || isBot) ? 'SOLO' : null,
      x: 34,
      y: isPulsar ? 27 + bob : 30 + bob,
      hp: isMeta ? 36 : (isMaster ? 18 : (id === 'V1_ENFORCER' || isBot ? 3 : 6)),
      maxHp: isMeta ? 36 : (isMaster ? 18 : (id === 'V1_ENFORCER' || isBot ? 3 : 6)),
      hitFlash: 0,
      angle: 0,
      animPhase: 0
    }, t, (isMaster || isPoly) ? 0.78 : (isPulsar ? 0.88 : (isElite ? 0.92 : 0.92)), game.enemySkin);
  }

  c.restore();
}

export function renderArchivePreviews(game) {
  if (game.overlayArchive.classList.contains('hidden') || game.archiveTab === 'GUIDE') return;
  const t = game.clock;

  if (game.archiveTab === 'SECTORS') {
    if (!game.sectorPreviews || game.sectorPreviews.length === 0) return;
    const scroller = game.sectorsScroll;
    const sRect = scroller ? scroller.getBoundingClientRect() : null;
    for (const p of game.sectorPreviews) {
      if (!p.ctx) continue;
      if (sRect && p.el) {
        const r = p.el.getBoundingClientRect();
        if (r.bottom < sRect.top - 120 || r.top > sRect.bottom + 120) continue;
      }
      drawArchiveEntityCanvas(game, p.ctx, p.id, t, p.w || 80, p.h || 68);
    }
    return;
  }

  for (const p of game.archivePreviews) {
    drawArchiveEntityCanvas(game, p.ctx, p.id, t, 68, 58);
  }

  // Render live mini formation previews inside the collapsible Mirai Legion drawer ONLY when expanded!
  if (game.archiveMiraiFormationsOpen && game.archiveMiraiFormationPreviews && game.archiveMiraiFormationPreviews.length > 0) {
    const isPixelEnemy = getEnemySkinMeta(game.enemySkin).renderer !== 'ALPHA_VECTOR';
    const legionBob = Math.sin(t * 2.6) * 1.4;
    for (const fm of game.archiveMiraiFormationPreviews) {
      const c = fm.ctx;
      if (!c) continue;
      c.imageSmoothingEnabled = !isPixelEnemy;
      c.clearRect(0, 0, 68, 58);
      c.strokeStyle = 'rgba(0, 246, 255, 0.12)';
      c.lineWidth = 1;
      for (let gx = 17; gx < 68; gx += 17) {
        c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, 58); c.stroke();
      }
      for (let gy = 14; gy < 58; gy += 14) {
        c.beginPath(); c.moveTo(0, gy); c.lineTo(68, gy); c.stroke();
      }
      const polyHp = fm.arch === 'DEFENSE' ? 14 : 8;
      drawEnemySprite(c, {
        type: 'POLYMORPH',
        miraiLegionId: 1,
        miraiArchetype: fm.arch,
        x: 34,
        y: fm.polyY + legionBob,
        hp: polyHp,
        maxHp: polyHp,
        hitFlash: 0,
        angle: 0,
        animPhase: 0
      }, t, 0.45, game.enemySkin);
      const pts = getMiraiArchivePatternPts(fm.patIdx, t);
      pts.forEach(([bx, by], bi) => {
        const isActive = fm.arch === 'OFFENSE' && bi === 0 && Math.floor(t * 6) % 2 === 0;
        drawEnemySprite(c, {
          type: 'BOTNET',
          miraiLegionId: 1,
          miraiArchetype: fm.arch,
          state: isActive ? 'BOTNET_LOCK' : 'MIRAI_FORMATION',
          x: bx,
          y: by + legionBob,
          hp: 3,
          maxHp: 3,
          hitFlash: 0,
          angle: 0,
          animPhase: bi * 0.6
        }, t, 0.34, game.enemySkin);
      });
    }
  }
}

const ENEMY_SHOWCASE_CYCLE = [
  { type: 'METAMORPH', scale: 0.78, yOff: 1 },
  { type: 'GHOST_PROCESS', scale: 0.96, yOff: 0 },
  { type: 'BIT_BUG', scale: 0.98, yOff: 0 },
  { type: 'MASTER_FLUX_ENFORCER', scale: 0.76, yOff: 3 },
  { type: 'MASTER_NULL_ENFORCER', scale: 0.76, yOff: 3 },
  { type: 'POLYMORPH', scale: 0.78, yOff: 1 },
  { type: 'CENTOPHAGE', scale: 1.15, yOff: 0, isCentoid: true, isCentoidHead: true },
  { type: 'PULSAR', scale: 0.86, yOff: -1 },
  { type: 'V1_ENFORCER', scale: 1.0, yOff: 0 },
  { type: 'ALPHA_CENTOID', scale: 1.15, yOff: 0, isCentoid: true, isCentoidHead: true },
  { type: 'CENTOID', scale: 1.18, yOff: 0, isCentoid: true, isCentoidHead: true },
  { type: 'BOTNET', scale: 1.22, yOff: 0 },
  { type: 'INTERCEPTOR', scale: 1.18, yOff: 0 },
  { type: 'DRONE', scale: 1.25, yOff: 0 }
];

function createSkinCardElement(skin, onSelect) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = `skin-card ${skin.cardClass}`;
  card.dataset.skinId = skin.id;

  const previewWrap = document.createElement('div');
  previewWrap.className = 'skin-preview-box';
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 64;
  cv.className = `skin-preview-canvas ${skin.renderer !== 'ALPHA_VECTOR' ? 'is-pixel' : ''}`;
  previewWrap.appendChild(cv);

  const info = document.createElement('div');
  info.className = 'skin-info';

  const head = document.createElement('div');
  head.className = 'skin-card-head';
  const title = document.createElement('span');
  title.className = 'skin-name';
  title.textContent = skin.name;
  const badge = document.createElement('span');
  badge.className = `skin-badge ${skin.badgeClass}`;
  badge.textContent = skin.badge;
  head.append(title, badge);

  const desc = document.createElement('p');
  desc.className = 'skin-desc';
  desc.textContent = skin.desc;

  const foot = document.createElement('div');
  foot.className = 'skin-foot';
  const pill = document.createElement('span');
  pill.className = 'skin-equip-pill';
  pill.textContent = 'SELECT SKIN';
  foot.appendChild(pill);

  info.append(head, desc, foot);
  card.append(previewWrap, info);
  card.addEventListener('click', onSelect);

  return { card, pill, ctx: cv.getContext('2d') };
}

export function buildSkinCards(game) {
  if (game.skinsList) {
    game.skinsList.innerHTML = '';
    game.skinPreviews = [];
    for (const skin of AUREX_SKINS) {
      const { card, pill, ctx } = createSkinCardElement(skin, (e) => {
        e.currentTarget.blur();
        game.synth.unlock();
        game.setAurexSkin(skin.id);
        game.synth.playRescue();
      });
      game.skinsList.appendChild(card);
      game.skinPreviews.push({ id: skin.id, renderer: skin.renderer, ctx, card, pill });
    }
  }

  if (game.skinsEnemyList) {
    game.skinsEnemyList.innerHTML = '';
    game.enemySkinPreviews = [];
    for (const skin of ENEMY_SKINS) {
      const { card, pill, ctx } = createSkinCardElement(skin, (e) => {
        e.currentTarget.blur();
        game.synth.unlock();
        game.setEnemySkin(skin.id);
        game.synth.playRescue();
      });
      game.skinsEnemyList.appendChild(card);
      game.enemySkinPreviews.push({ id: skin.id, renderer: skin.renderer, ctx, card, pill });
    }
  }
}

export function syncSkinsUI(game) {
  const tab = game.skinsTab === 'ENEMIES' ? 'ENEMIES' : 'SHIPS';
  if (game.btnSkinsTabShips) game.btnSkinsTabShips.classList.toggle('selected', tab === 'SHIPS');
  if (game.btnSkinsTabEnemies) game.btnSkinsTabEnemies.classList.toggle('selected', tab === 'ENEMIES');
  if (game.skinsList) game.skinsList.classList.toggle('hidden', tab !== 'SHIPS');
  if (game.skinsEnemyList) game.skinsEnemyList.classList.toggle('hidden', tab !== 'ENEMIES');

  if (game.skinPreviews) {
    for (const sp of game.skinPreviews) {
      const equipped = game.aurexSkin === sp.id;
      sp.card.classList.toggle('is-equipped', equipped);
      sp.pill.textContent = equipped ? 'EQUIPPED' : 'SELECT SKIN';
    }
  }
  if (game.enemySkinPreviews) {
    for (const ep of game.enemySkinPreviews) {
      const equipped = game.enemySkin === ep.id;
      ep.card.classList.toggle('is-equipped', equipped);
      ep.pill.textContent = equipped ? 'EQUIPPED' : 'SELECT SKIN';
    }
  }
}

export function renderSkinPreviews(game) {
  if (!game.overlaySkins || game.overlaySkins.classList.contains('hidden')) return;
  const t = game.clock;
  const tab = game.skinsTab === 'ENEMIES' ? 'ENEMIES' : 'SHIPS';

  if (tab === 'SHIPS' && game.skinPreviews) {
    const bank = Math.sin(t * 2.1);
    const thrust = Math.sin(t * 1.4) > 0.35 ? 0.5 : 0;
    const animState = {
      bankAxis: bank,
      thrustAxis: thrust,
      animClip: bank < -0.25 ? 'bank_left' : (bank > 0.25 ? 'bank_right' : (thrust > 0.25 ? 'thrust_up' : 'idle')),
      bankFrame: Math.min(3, Math.round(Math.abs(bank) * 3))
    };

    for (const sp of game.skinPreviews) {
      const c = sp.ctx;
      c.clearRect(0, 0, 64, 64);
      c.imageSmoothingEnabled = sp.renderer === 'ALPHA_VECTOR';
      c.strokeStyle = 'rgba(0, 246, 255, 0.14)';
      c.lineWidth = 1;
      for (let g = 16; g < 64; g += 16) {
        c.beginPath(); c.moveTo(g, 0); c.lineTo(g, 64); c.stroke();
        c.beginPath(); c.moveTo(0, g); c.lineTo(64, g); c.stroke();
      }
      const bob = Math.round(Math.sin(t * 2.6) * 2);
      c.save();
      c.translate(32, 32 + bob);
      c.scale(1.5, 1.5);
      drawAurexFighter(c, 0, 0, false, false, false, t, null, false, false, sp.id, animState);
      c.restore();
    }
  } else if (tab === 'ENEMIES' && game.enemySkinPreviews) {
    const idx = Math.floor(t / 1.7) % ENEMY_SHOWCASE_CYCLE.length;
    const sample = ENEMY_SHOWCASE_CYCLE[idx];
    const bob = Math.round(Math.sin(t * 2.8) * 2);

    for (const ep of game.enemySkinPreviews) {
      const c = ep.ctx;
      c.clearRect(0, 0, 64, 64);
      c.imageSmoothingEnabled = ep.renderer === 'ALPHA_VECTOR';
      c.strokeStyle = 'rgba(0, 246, 255, 0.14)';
      c.lineWidth = 1;
      for (let g = 16; g < 64; g += 16) {
        c.beginPath(); c.moveTo(g, 0); c.lineTo(g, 64); c.stroke();
        c.beginPath(); c.moveTo(0, g); c.lineTo(64, g); c.stroke();
      }
      drawEnemySprite(c, {
        type: sample.type,
        x: 32,
        y: 32 + (sample.yOff || 0) + bob,
        hp: 6,
        maxHp: 6,
        hitFlash: 0,
        angle: 0,
        animPhase: 0,
        isCentoid: !!sample.isCentoid,
        isCentoidHead: !!sample.isCentoidHead,
        centoidOrder: 0
      }, t, sample.scale, ep.id);
    }
  }
}

export function setLeaderboardClearStep(game, step) {
  if (!game.lbClearStep0) return;
  game.lbClearStep0.classList.toggle('hidden', step !== 0);
  game.lbClearStep1.classList.toggle('hidden', step !== 1);
  game.lbClearStep2.classList.toggle('hidden', step !== 2);
}

export function setLeaderboardExpanded(game, expanded) {
  game.lbExpanded = !!expanded;
  if (game.overlayLeaderboard) {
    game.overlayLeaderboard.classList.toggle('is-expanded', game.lbExpanded);
  }
  if (game.btnLbExpand) {
    game.btnLbExpand.classList.toggle('is-expanded', game.lbExpanded);
    game.btnLbExpand.textContent = game.lbExpanded ? '▲ COMPACT' : '▼ EXPAND';
    game.btnLbExpand.title = game.lbExpanded ? 'Compact Leaderboard (Top 6)' : 'Expand Leaderboard';
  }
}

function formatLeaderboardDuration(sec) {
  if (typeof sec !== 'number' || !Number.isFinite(sec) || sec < 0) return '—';
  if (sec >= 60) {
    const mins = Math.floor(sec / 60);
    const rem = (sec - mins * 60).toFixed(1).padStart(4, '0');
    return `${mins}M ${rem}S`;
  }
  return `${sec.toFixed(1)}S`;
}

function getLbPowerupChipClass(type) {
  if (type === 'CYAN') return 'pwr-cyan';
  if (type === 'RED') return 'pwr-red';
  if (type === 'PURPLE') return 'pwr-purple';
  if (type === 'YELLOW') return 'pwr-yellow';
  if (type === 'CLONE') return 'pwr-clone';
  if (type === 'PLASMA') return 'pwr-plasma';
  if (type === 'PAYLOAD') return 'pwr-payload';
  if (type === 'BEACON') return 'pwr-beacon';
  if (type === 'FORCEFIELD') return 'pwr-forcefield';
  if (type === 'CIPHER') return 'pwr-cipher';
  if (type === 'PURGE') return 'pwr-purge';
  return 'pwr-cyan';
}

function buildLbStatCell(label, value, valueCls = '') {
  const cell = document.createElement('div');
  cell.className = 'lb-stat-cell';
  const elLbl = document.createElement('span');
  elLbl.className = 'lb-stat-label';
  elLbl.textContent = label;
  const elVal = document.createElement('span');
  elVal.className = `lb-stat-val${valueCls ? ` ${valueCls}` : ''}`;
  elVal.textContent = value;
  cell.append(elLbl, elVal);
  return cell;
}

function syncLeaderboardAccordionDOM(game) {
  if (!game.leaderboardList) return;
  const cards = game.leaderboardList.querySelectorAll('.lb-entry');
  cards.forEach((card) => {
    const isOpen = !!game.lbExpandedEntryId && card.dataset.entryId === game.lbExpandedEntryId;
    card.classList.toggle('is-open', isOpen);
    const btn = card.querySelector('.lb-row-toggle');
    if (btn) {
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      btn.textContent = isOpen ? '▴' : '▾';
    }
  });
}

export function renderLeaderboard(game) {
  if (!game.leaderboardList) return;
  const viewMode = game.lbViewMode === 'HARD' ? 'HARD' : 'NORMAL';
  if (game.btnLbTabNormal) game.btnLbTabNormal.classList.toggle('selected', viewMode === 'NORMAL');
  if (game.btnLbTabHard) game.btnLbTabHard.classList.toggle('selected', viewMode === 'HARD');

  const entries = loadLeaderboard(viewMode);
  if (game.lbExpandedEntryId && !entries.some(e => e.id === game.lbExpandedEntryId)) {
    game.lbExpandedEntryId = null;
  }
  game.leaderboardList.innerHTML = '';
  setLeaderboardClearStep(game, 0);

  if (game.lbClearWrap) {
    game.lbClearWrap.classList.toggle('hidden', !hasAnyLeaderboardEntries());
  }

  if (entries.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'lb-empty';
    empty.textContent = viewMode === 'HARD'
      ? 'NO HARD MODE RECORDS YET. SURVIVE SEC 06+ INTENSITY AND SAVE YOUR CALLSIGN.'
      : 'NO NORMAL RECORDS YET. COMPLETE A RUN AND SAVE YOUR CALLSIGN TO CLAIM #01.';
    game.leaderboardList.appendChild(empty);
    return;
  }

  entries.forEach((entry, idx) => {
    const rank = idx + 1;
    const isOpen = !!game.lbExpandedEntryId && game.lbExpandedEntryId === entry.id;
    const rankCls = rank <= 3 ? ` rank-${rank}` : '';
    const recentCls = game.lastSavedEntryId && entry.id === game.lastSavedEntryId ? ' is-recent' : '';

    const wrapper = document.createElement('div');
    wrapper.className = `lb-entry${rankCls}${recentCls}${isOpen ? ' is-open' : ''}`;
    wrapper.dataset.entryId = entry.id;

    const row = document.createElement('div');
    row.className = `lb-row${rankCls}${recentCls}`;

    const elRank = document.createElement('span');
    elRank.className = 'lb-rank';
    elRank.textContent = `#${String(rank).padStart(2, '0')}`;

    const elTag = document.createElement('span');
    elTag.className = 'lb-tag';
    elTag.textContent = entry.tag;

    const elScore = document.createElement('span');
    elScore.className = 'lb-score';
    elScore.textContent = String(entry.score).padStart(6, '0');

    const elSec = document.createElement('span');
    elSec.className = 'lb-sec';
    elSec.textContent = `${viewMode === 'HARD' ? 'H' : 'S'}${String(entry.sector).padStart(2, '0')}`;

    const elAcc = document.createElement('span');
    elAcc.className = 'lb-acc';
    elAcc.textContent = entry.accuracy;

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'lb-row-toggle';
    toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    toggleBtn.setAttribute('aria-label', `Toggle full round record for ${entry.tag}`);
    toggleBtn.title = 'View full round record';
    toggleBtn.textContent = isOpen ? '▴' : '▾';

    const toggleRecord = (ev) => {
      ev.stopPropagation();
      game.lbExpandedEntryId = game.lbExpandedEntryId === entry.id ? null : entry.id;
      syncLeaderboardAccordionDOM(game);
    };
    toggleBtn.addEventListener('click', toggleRecord);
    row.addEventListener('click', toggleRecord);

    row.append(elRank, elTag, elScore, elSec, elAcc, toggleBtn);

    // Collapsible Full Round Record Drawer
    const details = document.createElement('div');
    details.className = 'lb-details';
    const st = entry.stats;

    const grid = document.createElement('div');
    grid.className = 'lb-stat-grid';

    const secVal = st && st.avgSectorTime !== null
      ? `${formatLeaderboardDuration(st.avgSectorTime)}${st.sectorsCleared > 0 ? ` (${st.sectorsCleared})` : ''}`
      : '—';
    const chVal = st && st.avgChallengeTime !== null
      ? `${formatLeaderboardDuration(st.avgChallengeTime)}${st.challengesCleared > 0 ? ` (${st.challengesCleared})` : ''}`
      : '—';
    const gainedVal = st ? (st.livesGained > 0 ? `+${st.livesGained}` : '0') : '—';
    const lostVal = st ? String(st.livesLost) : '—';

    grid.append(
      buildLbStatCell('AVG SECTOR CLEAR', secVal, 'cyan'),
      buildLbStatCell('AVG CHALLENGE CLEAR', chVal, 'gold'),
      buildLbStatCell('LIVES GAINED', gainedVal, st && st.livesGained > 0 ? 'emerald' : ''),
      buildLbStatCell('LIVES LOST', lostVal, st && st.livesLost > 0 ? 'warn' : '')
    );

    const pwrRow = document.createElement('div');
    pwrRow.className = 'lb-pwr-row';
    const pwrLabel = document.createElement('span');
    pwrLabel.className = 'lb-stat-label';
    pwrLabel.textContent = 'MOST USED POWER-UPS';
    const pwrChips = document.createElement('div');
    pwrChips.className = 'lb-pwr-chips';

    const sortedPwrs = st && st.powerupUsage
      ? Object.entries(st.powerupUsage)
          .filter(([, cnt]) => cnt > 0)
          .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]))
          .slice(0, 3)
      : [];

    if (sortedPwrs.length > 0) {
      for (const [type, cnt] of sortedPwrs) {
        const chip = document.createElement('span');
        chip.className = `lb-pwr-chip ${getLbPowerupChipClass(type)}`;
        chip.textContent = `${getPowerupDisplayName(type, true)} x${cnt}`;
        pwrChips.appendChild(chip);
      }
    } else {
      const noneChip = document.createElement('span');
      noneChip.className = 'lb-pwr-none';
      noneChip.textContent = st ? 'NONE USED' : '—';
      pwrChips.appendChild(noneChip);
    }
    pwrRow.append(pwrLabel, pwrChips);

    // Version number strictly LAST inside the expanded round record
    const verRow = document.createElement('div');
    verRow.className = 'lb-version-row';
    const verLbl = document.createElement('span');
    verLbl.className = 'lb-stat-label';
    verLbl.textContent = 'RANKED VERSION';
    const verVal = document.createElement('span');
    verVal.className = 'lb-version-val';
    verVal.textContent = st && st.version ? st.version.toUpperCase() : 'PRE-0.1.4 RECORD';
    verRow.append(verLbl, verVal);

    details.append(grid, pwrRow, verRow);
    wrapper.append(row, details);
    game.leaderboardList.appendChild(wrapper);
  });
}

export function resetInputs(game) {
  game.keys.clear();
  game.firePointerIds.clear();
  game.dragPointerId = null;
  game.dragActive = false;
  game.plasmaAimPointerId = null;
  game._resetDragAnchor = false;
  game._lastReadyPtrId = null;
  game._suppressReadyPtrUntil = 0;
  game.tapFireBuffer = 0;
  game.freshFirePress = false;
  updateControlPressVisuals(game);
}

export function updateControlPressVisuals(game) {
  const f = game.firePointerIds.size > 0;
  if (game.touchFire) game.touchFire.classList.toggle('active', f);
}

export function resizeCanvas(game) {
  const rect = game.stageContainer.getBoundingClientRect();
  const availW = Math.max(180, rect.width);
  const availH = Math.max(240, rect.height);
  game._lastStageW = availW;
  game._lastStageH = availH;
  const aspect = LOGICAL_W / LOGICAL_H;

  let cssW = availW;
  let cssH = cssW / aspect;
  if (cssH > availH) {
    cssH = availH;
    cssW = cssH * aspect;
  }

  cssW = Math.max(180, Math.floor(cssW));
  cssH = Math.max(240, Math.floor(cssH));

  game.canvas.style.width = `${cssW}px`;
  game.canvas.style.height = `${cssH}px`;

  // Keep the mini floating gauge permanently inset cleanly INSIDE the Plasma Arena Border
  // (5px containment rails + 12px corner reflector blocks) on every viewport, never shrinking!
  if (game.stageContainer) {
    const scale = cssW / LOGICAL_W;
    const canvasLeft = Math.max(0, (availW - cssW) * 0.5);
    const canvasBottom = Math.max(0, (availH - cssH) * 0.5);
    const fltSide = Math.ceil(canvasLeft + 16 * scale);
    const fltBottom = Math.ceil(canvasBottom + 14 * scale);
    const sbxBottom = Math.ceil(fltBottom + 26);
    game.stageContainer.style.setProperty('--flt-gauge-side', `${fltSide}px`);
    game.stageContainer.style.setProperty('--flt-gauge-bottom', `${fltBottom}px`);
    game.stageContainer.style.setProperty('--sbx-corner-bottom', `${sbxBottom}px`);
  }

  if (game.renderMode === RENDER_MODES.PIXEL) {
    // 32-Bit Native 480x640 (1:1 PixelLab buffer, dpr=1, nearest-neighbor upscaled via CSS)
    game.canvas.width = LOGICAL_W;
    game.canvas.height = LOGICAL_H;
    game.ctx.setTransform(1, 0, 0, 1, 0, 0);
    game.ctx.imageSmoothingEnabled = false;
  } else {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    game.canvas.width = Math.floor(cssW * dpr);
    game.canvas.height = Math.floor(cssH * dpr);
    game.ctx.setTransform(game.canvas.width / LOGICAL_W, 0, 0, game.canvas.height / LOGICAL_H, 0, 0);
    game.ctx.imageSmoothingEnabled = true;
  }
}

export function syncControlsUI(game) {
  document.body.classList.toggle('desktop-mode', game.desktopMode);
  document.body.classList.toggle('pixel-mode', game.renderMode === RENDER_MODES.PIXEL);
  if (game.desktopBar) game.desktopBar.classList.toggle('hidden', !game.desktopMode);
  if (game.btnHideTouch) game.btnHideTouch.classList.toggle('hidden', game.isTouch || game.desktopMode);

  game.btnAuto.textContent = `AUTO:${game.autoFire ? 'ON' : 'OFF'}`;
  game.btnAuto.className = `hud-pill ${game.autoFire ? 'auto-on' : 'auto-off'}`;
  if (game.btnCrt) game.btnCrt.className = `hud-pill ${game.crtEnabled ? '' : 'is-off'}`;
  if (game.btnSfx) game.btnSfx.className = `hud-pill ${game.sfxEnabled ? '' : 'is-off'}`;
  if (game.crtOverlay) game.crtOverlay.classList.toggle('crt-off', !game.crtEnabled);

  if (game.btnModeNormal) game.btnModeNormal.classList.toggle('selected', !game.hardMode);
  if (game.btnModeHard) game.btnModeHard.classList.toggle('selected', game.hardMode);

  game.elMenuCtrlChip.textContent = game.desktopMode
    ? `PC 2D KEYS • AUTO: ${game.autoFire ? 'ON' : 'OFF'}`
    : `2D DRAG • AUTO: ${game.autoFire ? 'ON' : 'OFF'}`;

  if (game.dockDot) game.dockDot.className = `status-dot ${game.autoFire ? '' : 'manual'}`;
  if (game.dockStatusText) {
    game.dockStatusText.textContent = game.autoFire
      ? 'TOUCH ANYWHERE TO MOVE // AUTO-FIRE ON'
      : 'TOUCH ANYWHERE TO MOVE // HOLD FIRE';
  }

  const modalAuto = document.getElementById('btn-ctrl-auto');
  if (modalAuto) {
    modalAuto.textContent = `AUTO-FIRE: ${game.autoFire ? 'ON' : 'OFF'}`;
    modalAuto.className = `auto-toggle-btn ${game.autoFire ? 'on' : 'off'}`;
  }
  const btnCtrlCrt = document.getElementById('btn-ctrl-crt');
  if (btnCtrlCrt) {
    btnCtrlCrt.textContent = `CRT: ${game.crtEnabled ? 'ON' : 'OFF'}`;
    btnCtrlCrt.className = `auto-toggle-btn ${game.crtEnabled ? 'on' : 'off'}`;
  }
  const btnCtrlSfx = document.getElementById('btn-ctrl-sfx');
  if (btnCtrlSfx) {
    btnCtrlSfx.textContent = `SFX: ${game.sfxEnabled ? 'ON' : 'OFF'}`;
    btnCtrlSfx.className = `auto-toggle-btn ${game.sfxEnabled ? 'on' : 'off'}`;
  }

  writeLS(STORAGE_KEYS.auto, game.autoFire ? '1' : '0');
  writeLS(STORAGE_KEYS.crt, game.crtEnabled ? '1' : '0');
  writeLS(STORAGE_KEYS.sfx, game.sfxEnabled ? '1' : '0');
}

function renderLifeIconHtml(skinId, isSandbox = false, isPrism = false) {
  const skin = getAurexSkinMeta(skinId);
  if (skin.renderer === 'ALPHA_VECTOR') {
    // Classic Alpha Test 0.1.2 neon wireframe chevron life icon
    if (isPrism) {
      return `<svg class="life-ship-svg is-prism" viewBox="0 0 20 22"><polygon points="10,1 19,19 10,14 1,19" fill="rgba(235,245,255,0.88)" stroke="#00f2ff" stroke-width="1.9"/></svg>`;
    }
    return isSandbox
      ? `<svg class="life-ship-svg" viewBox="0 0 20 22"><polygon points="10,1 19,19 10,14 1,19" fill="rgba(180,255,232,0.9)" stroke="#00ffaa" stroke-width="1.8"/></svg>`
      : `<svg class="life-ship-svg" viewBox="0 0 20 22"><polygon points="10,1 19,19 10,14 1,19" fill="rgba(235,245,255,0.85)" stroke="#ffffff" stroke-width="1.8"/></svg>`;
  }

  // 32-Bit Pixel-Art Valkyrie Emblem Aurex Fighter life icon (Design C: 18x20 wide-wing HUD emblem!)
  const p = (isSandbox && !isPrism)
    ? {
        s0: '#032018', s1: '#0A4735', s2: '#1C8565', s3: '#4CD6A8',
        s4: '#9CFCE0', s5: '#E2FFF5', thr: '#E2FFF5'
      }
    : {
        s0: '#0C0E12', s1: '#242934', s2: '#5A6270', s3: '#9EA5B2',
        s4: '#E4E7EE', s5: '#FFFFFF', thr: '#FFFFFF'
      };
  const rects = [];
  const add = (x, y, w, h, c) => rects.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
  const sym = (dx, y, h, c) => { add(8 - dx, y, 1, h, c); add(9 + dx, y, 1, h, c); };

  // Tall razor needle nose + 2px pure-white dorsal spine
  add(7, 3, 4, 14, p.s4);
  add(8, 0, 2, 17, p.s5);
  sym(1, 3, 2, p.s3);

  // Forward mini-canards flanking canopy
  sym(2, 5, 3, p.s4); sym(2, 5, 1, p.s5);
  sym(3, 6, 2, p.s3); sym(3, 6, 1, p.s4);

  // Dark air-intake scoops separating canards from main wings
  sym(2, 9, 4, p.s1);

  // Wide aggressive swept Valkyrie delta wings + vertical wingtip laser cannons
  sym(3, 9, 6, p.s4); sym(3, 9, 2, p.s5); sym(3, 14, 1, p.s2);
  sym(4, 10, 6, p.s4); sym(4, 10, 2, p.s5); sym(4, 14, 1, p.s3); sym(4, 15, 1, p.s2);
  sym(5, 11, 6, p.s4); sym(5, 11, 1, p.s5); sym(5, 15, 1, p.s3); sym(5, 16, 1, p.s2);
  sym(6, 12, 5, p.s4); sym(6, 12, 1, p.s5); sym(6, 15, 1, p.s3); sym(6, 16, 1, p.s2);
  sym(7, 13, 4, p.s3); sym(7, 13, 1, p.s5); sym(7, 16, 1, p.s2);
  sym(8, 10, 1, p.s5); sym(8, 11, 1, p.s3); sym(8, 12, 5, p.s2); sym(8, 13, 2, p.s5);

  // Bold smoked armored bubble canopy + top-left pure-white glint + twin dorsal ridges
  add(7, 5, 4, 5, p.s0);
  add(8, 6, 2, 3, p.s1);
  add(8, 6, 1, 2, p.s5);
  sym(1, 13, 4, p.s3);

  // Swept rear tail stabilizers + twin silver engine bells + compact white glow pips
  sym(3, 16, 3, p.s3); sym(3, 16, 1, p.s4); sym(3, 18, 1, p.s2);
  sym(4, 17, 2, p.s2);
  sym(2, 17, 2, p.s2); sym(2, 17, 1, p.s3);
  add(8, 17, 2, 2, p.s1);
  sym(2, 19, 1, p.thr);

  const cls = isPrism ? 'life-ship-svg is-pixel is-prism' : 'life-ship-svg is-pixel';
  return `<svg class="${cls}" viewBox="0 0 18 20" shape-rendering="crispEdges">${rects.join('')}</svg>`;
}

function syncHudLivesAndPrism(game, isSandbox) {
  const p = game.player;
  const dual = !!(p && p.dual);
  const mHp = p ? Math.max(0, p.prismShieldMain || 0) : 0;
  const wHp = dual ? Math.max(0, p.prismShieldWing || 0) : 0;
  const bHp = p ? Math.min(BEACON_SHIELD_MAX_HP, Math.max(0, p.beaconShield || 0)) : 0;
  const bSec = (bHp > 0 && p && (p.beaconShieldTimer || 0) > 0) ? Math.ceil(p.beaconShieldTimer) : 0;
  const hasPrism = mHp > 0 || wHp > 0;
  const isInf = isSandbox && game.sandboxInfiniteLives !== false;
  const lives = Math.max(0, game.lives || 0);

  // Cache key prevents addScore() HUD refreshes from resetting the Prism plane rainbow CSS animation!
  const key = `${game.aurexSkin}|${isSandbox ? 1 : 0}|${isInf ? 1 : 0}|${lives}|${dual ? 1 : 0}|${mHp}|${wHp}|${bHp}|${bSec}`;
  if (game._hudLivesKey === key) return;
  game._hudLivesKey = key;

  const beaconTitle = bSec > 0
    ? `Pulse Beacon Shield HP (${bHp}/${BEACON_SHIELD_MAX_HP}, ${bSec}s left)`
    : `Pulse Beacon Shield HP (${bHp}/${BEACON_SHIELD_MAX_HP})`;
  const beaconText = bSec > 0 ? `${bHp}&middot;${bSec}s` : `${bHp}`;
  const beaconHtml = bHp > 0
    ? `<span class="hud-beacon-group" title="${beaconTitle}"><span class="beacon-shield-icon">◈</span><span class="life-beacon-badge">${beaconText}</span></span>`
    : '';

  if (hasPrism) {
    // Compress lives to 1 plane icon + count (or ∞), followed by a rolling-rainbow Prism Shield plane icon + HP!
    const lifeIcon = renderLifeIconHtml(game.aurexSkin, isSandbox, false);
    const lifeBadge = isInf
      ? '<span class="life-inf-badge">&infin;</span>'
      : `<span class="life-count-badge${isSandbox ? ' is-sandbox' : ''}">${lives}</span>`;
    const prismIcon = renderLifeIconHtml(game.aurexSkin, false, true);
    const prismText = dual
      ? `<span class="${mHp <= 0 ? 'is-zero' : (mHp === 1 ? 'is-low' : '')}">${mHp}</span><span class="prism-sep">/</span><span class="${wHp <= 0 ? 'is-zero' : (wHp === 1 ? 'is-low' : '')}">${wHp}</span>`
      : `<span class="${mHp === 1 ? 'is-low' : ''}">${mHp}</span>`;

    game.elLives.innerHTML =
      `<span class="hud-life-group" title="Lives Remaining">${lifeIcon}${lifeBadge}</span>` +
      `<span class="hud-prism-group" title="Light Prism Shield HP">${prismIcon}<span class="life-prism-badge">${prismText}</span></span>` +
      beaconHtml;
    game.elLives.classList.add('has-prism');
    return;
  }

  game.elLives.classList.remove('has-prism');
  if (isInf) {
    game.elLives.innerHTML = `${renderLifeIconHtml(game.aurexSkin, true, false)}<span class="life-inf-badge">&infin;</span>${beaconHtml}`;
    return;
  }
  const icon = renderLifeIconHtml(game.aurexSkin, isSandbox, false);
  let html = '';
  for (let i = 0; i < lives; i++) {
    html += icon;
  }
  game.elLives.innerHTML = html + beaconHtml;
}

export function updateHUD(game) {
  game.elScore.textContent = String(game.score).padStart(6, '0');
  game.elHigh.textContent = String(game.highScore).padStart(6, '0');
  game.elStartHigh.textContent = String(game.highScore).padStart(6, '0');
  if (game.sandboxMode) {
    if (game.sandboxChallengeTest) {
      game.elSector.textContent = 'SBX-C';
    } else if (game.sandboxTrainingRound) {
      game.elSector.textContent = `${game.hardMode ? 'TH' : 'T'}${String(game.sector).padStart(2, '0')}`;
    } else {
      game.elSector.textContent = game.hardMode ? 'SBX-H' : 'SBX';
    }
    game.elSector.classList.toggle('is-hard', !!game.hardMode);
    syncHudLivesAndPrism(game, true);
    return;
  }

  if (game.isChallengeStage) {
    game.elSector.textContent = `${game.hardMode ? 'HC' : 'C'}${game.challengeNum}`;
  } else {
    game.elSector.textContent = `${game.hardMode ? 'H' : ''}${String(game.sector).padStart(2, '0')}`;
  }
  game.elSector.classList.toggle('is-hard', game.hardMode);
  syncHudLivesAndPrism(game, false);
}

function groupReadyPowerups(readyList) {
  if (!Array.isArray(readyList) || readyList.length === 0) return [];
  const grouped = [];
  const byType = new Map();
  for (const item of readyList) {
    const type = typeof item === 'string' ? item : (item && item.type);
    if (!type) continue;
    let bucket = byType.get(type);
    if (!bucket) {
      bucket = { type, count: 0 };
      byType.set(type, bucket);
      grouped.push(bucket);
    }
    bucket.count++;
  }
  return grouped;
}

function buildReadySlot(game, group, barClsFor) {
  const { type, count } = group;
  const cls = barClsFor(type);

  const slot = document.createElement('div');
  slot.className = `pwr-slot is-ready-slot ${cls}`;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `pwr-ready-btn ${cls}`;
  btn.dataset.readyType = type;
  btn.dataset.readyCount = String(count);
  const fullName = getPowerupDisplayName(type, false);
  btn.setAttribute('aria-label', count > 1 ? `Activate ${fullName} (x${count})` : `Activate ${fullName}`);
  btn.title = count > 1 ? `Activate ${fullName} (x${count})` : `Activate ${fullName}`;

  const cv = document.createElement('canvas');
  cv.width = 84;
  cv.height = 64;
  cv.className = 'pwr-ready-canvas';
  cv.setAttribute('aria-hidden', 'true');
  btn.appendChild(cv);

  if (count > 1) {
    const stackBadge = document.createElement('span');
    stackBadge.className = 'pwr-ready-stack';
    stackBadge.textContent = `x${count}`;
    btn.appendChild(stackBadge);
  }

  btn.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const now = performance.now();
    // Guard at game-level (NOT per-button closure!) because rebuilding stacked Ready DOM buttons
    // replaces the <button> under the pointer before pointerup/click fires!
    if (game._lastReadyPtrId === e.pointerId && now < (game._suppressReadyPtrUntil || 0)) {
      return;
    }
    game._lastReadyPtrId = e.pointerId;
    game._suppressReadyPtrUntil = now + 220;
    game._suppressReadyClickUntil = now + 500;
    game.synth.unlock();
    activateReadyPowerup(game, type);
  }, { passive: false });
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.blur();
    // Ignore synthetic pointer-generated clicks that land on a newly rebuilt stacked button;
    // keep keyboard activation (e.detail === 0) working cleanly!
    if (performance.now() < (game._suppressReadyClickUntil || 0) || e.detail > 0) {
      return;
    }
    game.synth.unlock();
    activateReadyPowerup(game, type);
  });

  slot.appendChild(btn);
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 42, 32);
    // Regular in-game capsule size (scale 1.0) + full neon glow (stationary, zero animated borders!)
    drawPixelCapsule(ctx, 21, 16, type, Math.PI / 14, 1.0, false);
  }
  return slot;
}

export function renderReadyCapsuleButtons(game) {
  if (game && game.prismReveal && game.prismReveal.active && game._prismEls) {
    renderPrismRevealFrame(game, game._prismEls);
  }
}

function buildFloatingGaugeSlots(game, activeTypes, slotClsFor) {
  const flt = game.floatingGaugeOverlay;
  if (!flt) return;
  flt.innerHTML = '';
  game._fltSlotEls = {};

  if (activeTypes.length === 0) {
    flt.classList.add('hidden');
    return;
  }

  // Ensure floating gauge insets match current stage dimensions even across instant resizes
  if (game.stageContainer) {
    const r = game.stageContainer.getBoundingClientRect();
    if (Math.abs(r.width - (game._lastStageW || 0)) > 1 || Math.abs(r.height - (game._lastStageH || 0)) > 1) {
      resizeCanvas(game);
    }
  }

  flt.classList.remove('hidden');
  for (const type of activeTypes) {
    const slot = document.createElement('div');
    slot.className = `flt-pwr-slot ${slotClsFor(type)}`;

    const elVal = document.createElement('span');
    elVal.className = 'flt-pwr-val';

    const track = document.createElement('div');
    track.className = 'flt-pwr-track';
    const fill = document.createElement('div');
    fill.className = 'flt-pwr-fill';
    track.appendChild(fill);
    let overlayFill = null;
    let overlayCtx = null;
    if (type === 'YELLOW') {
      overlayFill = document.createElement('div');
      overlayFill.className = 'flt-pwr-overlay';
      track.appendChild(overlayFill);
      const ovCv = document.createElement('canvas');
      ovCv.width = 200;
      ovCv.height = 12;
      ovCv.className = 'flt-pwr-arc-canvas';
      ovCv.setAttribute('aria-hidden', 'true');
      track.appendChild(ovCv);
      overlayCtx = ovCv.getContext('2d');
    } else if (type === 'CIPHER') {
      overlayFill = document.createElement('div');
      overlayFill.className = 'flt-cipher-charge';
      track.appendChild(overlayFill);
    }

    slot.append(elVal, track);
    flt.appendChild(slot);
    game._fltSlotEls[type] = { slot, elVal, fill, overlayFill, overlayCtx };
  }
}

function buildPowerupGaugeSlots(game, activeTypes, readyGroups, prismActive = false, pausedList = []) {
  const bar = game.pwrGaugeBar;
  bar.innerHTML = '';
  bar.style.borderTopColor = '';
  game._pwrSlotEls = {};
  game._readyCapsuleCanvases = [];
  game._prismEls = null;

  const barClsFor = (t) => getCapsulePrismStyle(t).cls;
  const slotClsFor = (t) => getCapsulePrismStyle(t).cls;

  // Hard Mode Round 1 Light Prism opener — hides 3 free capsules behind 3 luminous prism buttons
  // that glitch/collapse/roulette into the revealed power-ups right before the Round 1 title card!
  if (prismActive && game.prismReveal && game.prismReveal.active) {
    buildFloatingGaugeSlots(game, [], slotClsFor);
    bar.className = 'pwr-prism pwr-multi';

    const slots = Array.isArray(game.prismReveal.slots) && game.prismReveal.slots.length > 0
      ? game.prismReveal.slots
      : [{ slotIdx: 0, animId: game.prismReveal.animId, targetType: game.prismReveal.targetType }];
    const items = [];

    slots.forEach((pSlot, idx) => {
      const slot = document.createElement('div');
      slot.className = 'pwr-slot is-ready-slot is-prism-slot';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pwr-ready-btn is-prism-reveal';
      btn.disabled = true;
      btn.dataset.prismAnim = pSlot.animId;
      btn.dataset.prismTarget = pSlot.targetType;
      btn.dataset.prismIndex = String(idx);
      btn.setAttribute('aria-label', `Light Prism ${idx + 1} Revealing Free Power-Up`);

      const cv = document.createElement('canvas');
      cv.width = 220;
      cv.height = 64;
      cv.className = 'pwr-prism-canvas';
      cv.setAttribute('aria-hidden', 'true');
      btn.appendChild(cv);

      slot.appendChild(btn);
      bar.appendChild(slot);
      items.push({ btn, canvas: cv, slotIdx: idx });
    });

    game._prismEls = { items, bar };
    renderPrismRevealFrame(game, game._prismEls);
    return;
  }

  const splitFloating = activeTypes.length > 0 && readyGroups.length > 0;

  // When BOTH active power-ups and Ready buttons exist, shift active gauges up as a thin
  // transparent-backdrop bar cleanly inset inside the Plasma Border!
  if (splitFloating) {
    buildFloatingGaugeSlots(game, activeTypes, slotClsFor);
    bar.className = readyGroups.length === 1 ? barClsFor(readyGroups[0].type) : 'pwr-multi';
    for (const grp of readyGroups) {
      bar.appendChild(buildReadySlot(game, grp, barClsFor));
    }
    return;
  }

  // Hide transparent floating bar whenever only gauges, only buttons, or neither are present
  buildFloatingGaugeSlots(game, [], slotClsFor);

  const totalSlots = activeTypes.length + readyGroups.length;
  if (totalSlots === 0) {
    bar.className = 'pwr-empty';
    const slot = document.createElement('div');
    slot.className = 'pwr-slot pwr-empty';
    slot.innerHTML = `
      <div class="pwr-gauge-meta">
        <span class="pwr-gauge-name">POWER-UP GAUGE</span>
        <span class="pwr-gauge-val">STANDBY</span>
      </div>
      <div class="pwr-gauge-track">
        <div class="pwr-gauge-fill" style="width:0%"></div>
      </div>
    `;
    bar.appendChild(slot);
    return;
  }

  if (totalSlots === 1) {
    const soleType = activeTypes.length === 1 ? activeTypes[0] : readyGroups[0].type;
    bar.className = barClsFor(soleType);
  } else {
    bar.className = 'pwr-multi';
  }

  for (const type of activeTypes) {
    const slot = document.createElement('div');
    slot.className = `pwr-slot ${slotClsFor(type)}`;

    const meta = document.createElement('div');
    meta.className = 'pwr-gauge-meta';
    const elName = document.createElement('span');
    elName.className = 'pwr-gauge-name';
    const elVal = document.createElement('span');
    elVal.className = 'pwr-gauge-val';
    meta.append(elName, elVal);

    const track = document.createElement('div');
    track.className = 'pwr-gauge-track';
    const fill = document.createElement('div');
    fill.className = 'pwr-gauge-fill';
    track.appendChild(fill);
    let overlayFill = null;
    let overlayCtx = null;
    if (type === 'YELLOW') {
      overlayFill = document.createElement('div');
      overlayFill.className = 'pwr-gauge-overlay';
      track.appendChild(overlayFill);
      const ovCv = document.createElement('canvas');
      ovCv.width = 200;
      ovCv.height = 12;
      ovCv.className = 'pwr-gauge-arc-canvas';
      ovCv.setAttribute('aria-hidden', 'true');
      track.appendChild(ovCv);
      overlayCtx = ovCv.getContext('2d');
    } else if (type === 'CIPHER') {
      overlayFill = document.createElement('div');
      overlayFill.className = 'pwr-cipher-charge';
      track.appendChild(overlayFill);
    }

    slot.append(meta, track);
    bar.appendChild(slot);
    game._pwrSlotEls[type] = { slot, elName, elVal, fill, overlayFill, overlayCtx };
  }

  for (const grp of readyGroups) {
    bar.appendChild(buildReadySlot(game, grp, barClsFor));
  }

  // Show a compact standby badge whenever a 7th+ power-up shifted older ones into paused standby!
  if (pausedList && pausedList.length > 0) {
    const pSlot = document.createElement('div');
    pSlot.className = `pwr-paused-chip ${slotClsFor(pausedList[0].type)}`;
    const names = pausedList.map(p => getPowerupDisplayName(p.type, true)).join('+');
    pSlot.textContent = `⏸ ${names}`;
    pSlot.title = 'Paused in standby — auto-resumes when an active power-up slot frees up';
    bar.appendChild(pSlot);
  }
}

function renderHighVoltageArcOverlay(ctx, w, h, ch, isCharged, t) {
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);
  if (ch <= 0.01) return;
  const drawSeg = (x0, y0, x1, y1, sz, col) => {
    ctx.fillStyle = col;
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    const half = Math.floor(sz * 0.5);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      ctx.fillRect(Math.round(x0 + (x1 - x0) * u) - half, Math.round(y0 + (y1 - y0) * u) - half, sz, sz);
    }
  };
  if (isCharged) {
    // Full-bar sizzling horizontal electric filament!
    let px = 0;
    let py = Math.floor(h * 0.5);
    for (let x = 14; x <= w; x += 14) {
      const ny = 2 + ((Math.floor(t * 32 + x * 0.7) * 7) % Math.max(2, h - 4));
      drawSeg(px, py, x, ny, 2, COLORS.cyan);
      drawSeg(px, py, x, ny, 1, '#ffffff');
      px = x;
      py = ny;
    }
  } else {
    // Live crackling spark head riding the leading edge of the 4s charge bar!
    const tipX = Math.max(2, Math.round(ch * (w - 2)));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tipX - 2, 0, 3, h);
    for (let s = 0; s < 3; s++) {
      const sx = tipX - 3 - Math.floor((t * 45 + s * 7) % 16);
      const sy = 1 + ((Math.floor(t * 30 + s * 5) * 3) % Math.max(2, h - 2));
      ctx.fillStyle = s === 0 ? '#ffffff' : COLORS.cyan;
      ctx.fillRect(Math.max(0, sx), sy, 4, 2);
    }
  }
}

export function updateStatusPills(game) {
  const p = game.player;

  if (game.pwrGaugeBar) {
    const prismActive = !!(game.prismReveal && game.prismReveal.active);
    const activeTypes = getActivePowerups(game);
    const pausedList = getPausedPowerups(game);
    const allReadyGroups = groupReadyPowerups(game.readyPowerups);
    // Strict 6-slot display cap on activation buttons; extra distinct types stay in hidden queue until a slot clears!
    const readyGroups = allReadyGroups.slice(0, MAX_READY_SLOTS);
    const activeKey = activeTypes.length > 0 ? activeTypes.join('|') : 'EMPTY';
    const pausedKey = pausedList.length > 0 ? `Q:${pausedList.map(x => x.type).join(',')}` : 'Q:NONE';
    const readyKey = readyGroups.length > 0
      ? `R:${readyGroups.map(g => `${g.type}x${g.count}`).join(',')}`
      : 'R:NONE';
    const prismKey = prismActive
      ? (Array.isArray(game.prismReveal.slots)
        ? `P:${game.prismReveal.slots.map(s => `${s.animId}:${s.targetType}`).join(',')}`
        : `P:${game.prismReveal.animId}:${game.prismReveal.targetType}`)
      : 'P:NONE';
    const key = `${activeKey}#${pausedKey}#${readyKey}#${prismKey}`;
    if (key !== game._pwrGaugeKey) {
      game._pwrGaugeKey = key;
      buildPowerupGaugeSlots(game, activeTypes, readyGroups, prismActive, pausedList);
      if (game.sandboxMode) syncSandboxPowerupTray(game);
    }

    const splitFloating = activeTypes.length > 0 && readyGroups.length > 0;
    const compact = splitFloating || activeTypes.length >= 2;
    for (const type of activeTypes) {
      const refs = splitFloating ? (game._fltSlotEls && game._fltSlotEls[type]) : game._pwrSlotEls[type];
      if (!refs) continue;
      const energy = game.powerup.slots[type] || 0;
      const pct = clamp((energy / POWERUP_MAX_ENERGY) * 100, 0, 100);

      if (type === 'PURPLE') {
        const aw = game.arcWaveState;
        if (aw.phase === 'CANNON_CHARGING') {
          if (refs.elName) refs.elName.textContent = compact ? 'TAP FIRE!' : 'OVERCHARGE // TAP TO FIRE';
          refs.elVal.textContent = `${aw.cannonTimer.toFixed(1)}s`;
          refs.fill.style.width = `${clamp((aw.cannonTimer / CANNON_AUTO_FIRE_DELAY) * 100, 4, 100)}%`;
        } else if (aw.phase === 'CANNON_READY') {
          if (refs.elName) refs.elName.textContent = compact ? 'CANNON 2x' : 'CANNON PRIMED // 2x TAP';
          refs.elVal.textContent = 'READY';
          refs.fill.style.width = '100%';
        } else {
          const left = Math.max(0, ARC_WAVE_MAX - aw.wavesFired);
          if (refs.elName) {
            refs.elName.textContent = compact
              ? 'ARC WAVE'
              : (game.autoFire ? 'ARC WAVE // AUTO' : 'ARC WAVE // CONSERVE');
          }
          refs.elVal.textContent = compact ? `${left}/${ARC_WAVE_MAX}` : `${left}/${ARC_WAVE_MAX} WAVES`;
          refs.fill.style.width = `${pct}%`;
        }
      } else if (type === 'CYAN') {
        const maxShots = Math.round(POWERUP_MAX_ENERGY / CYAN_SHOT_ENERGY_COST);
        const shotsLeft = Math.ceil(energy / CYAN_SHOT_ENERGY_COST);
        if (refs.elName) refs.elName.textContent = compact ? 'HOMING' : 'HOMING MISSILES';
        refs.elVal.textContent = compact ? `${shotsLeft}/${maxShots}` : `${shotsLeft}/${maxShots} SHOTS`;
        refs.fill.style.width = `${pct}%`;
      } else if (type === 'RED') {
        const secLeft = energy / RED_LASER_DRAIN_PER_SEC;
        if (refs.elName) refs.elName.textContent = compact ? 'LASER' : 'CONTINUOUS LASER';
        refs.elVal.textContent = `${secLeft.toFixed(1)}s`;
        refs.fill.style.width = `${pct}%`;
      } else if (type === 'YELLOW') {
        const shotsLeft = Math.max(0, Math.min(CHAIN_LIGHTNING_MAX_SHOTS, Math.ceil((energy - 0.01) / YELLOW_SHOT_ENERGY_COST)));
        const cannonChargeDur = p.dual ? CHAIN_LIGHTNING_CANNON_DUAL_CHARGE_DUR : CHAIN_LIGHTNING_CANNON_CHARGE_DUR;
        const ch = clamp((p.lightningCannonCharge || 0) / Math.max(0.1, cannonChargeDur), 0, 1);
        const isCharged = ch >= 0.999;
        if (refs.elName) {
          refs.elName.textContent = isCharged
            ? (compact ? '⚡ CANNON' : 'CHAIN LIGHTNING // ⚡ CANNON RDY')
            : (compact ? 'LIGHTNING' : 'CHAIN LIGHTNING');
        }
        refs.elVal.textContent = isCharged
          ? (compact ? `⚡${shotsLeft}` : `⚡ RDY • ${shotsLeft}/${CHAIN_LIGHTNING_MAX_SHOTS}`)
          : (compact ? `${shotsLeft}/${CHAIN_LIGHTNING_MAX_SHOTS}` : `${shotsLeft}/${CHAIN_LIGHTNING_MAX_SHOTS} SHOTS`);
        refs.fill.style.width = `${pct}%`;
        if (refs.overlayFill) {
          refs.overlayFill.style.width = `${(ch * 100).toFixed(1)}%`;
        }
        if (refs.overlayCtx) {
          renderHighVoltageArcOverlay(refs.overlayCtx, 200, 12, ch, isCharged, game.clock || 0);
        }
        if (refs.slot) {
          refs.slot.classList.toggle('is-cannon-charged', isCharged);
        }
      } else if (type === 'CLONE') {
        const secLeft = Math.max(0, game.cloneTimer || 0);
        const cnt = (game.fighterClones || []).length;
        if (refs.elName) refs.elName.textContent = compact ? `CLONES x${cnt}` : `FIGHTER CLONES (x${cnt})`;
        refs.elVal.textContent = `${secLeft.toFixed(1)}s`;
        refs.fill.style.width = `${pct}%`;
      } else if (type === 'PLASMA') {
        const ps = game.plasmaRingState;
        if (ps && ps.phase === 'AIMING') {
          const aimLeft = Math.max(0, ps.aimTimer !== undefined ? ps.aimTimer : PLASMA_AIM_TIMEOUT);
          const aimMax = Math.max(0.1, ps.aimMax || PLASMA_AIM_TIMEOUT);
          if (refs.elName) refs.elName.textContent = compact ? 'PLASMA AIM' : 'PLASMA RINGS // AIM & FIRE';
          refs.elVal.textContent = `${aimLeft.toFixed(1)}s`;
          refs.fill.style.width = `${clamp((aimLeft / aimMax) * 100, 0, 100)}%`;
        } else if (ps && ps.phase === 'FIRING') {
          if (refs.elName) {
            refs.elName.textContent = compact
              ? 'PLASMA FIRE'
              : (ps.randomAutoFire ? 'PLASMA RINGS // RANDOM AUTO' : 'PLASMA RINGS // FIRING');
          }
          refs.elVal.textContent = `${ps.shotsLeft}/${PLASMA_RING_COUNT}`;
          refs.fill.style.width = '100%';
        } else if (ps && ps.borderActive) {
          const secLeft = Math.max(0, ps.borderTimer || 0);
          if (refs.elName) refs.elName.textContent = compact ? 'PLASMA BDR' : 'PLASMA BORDER';
          refs.elVal.textContent = ps.borderTimerStarted ? `${secLeft.toFixed(1)}s` : 'ARMED';
          refs.fill.style.width = `${clamp((secLeft / Math.max(0.1, ps.borderMax || PLASMA_BORDER_DUR)) * 100, 0, 100)}%`;
        } else {
          if (refs.elName) refs.elName.textContent = 'PLASMA RINGS';
          refs.elVal.textContent = '0.0s';
          refs.fill.style.width = '0%';
        }
      } else if (type === 'PAYLOAD') {
        const zd = game.zeroDayState;
        if (zd && zd.phase === 'READY') {
          if (refs.elName) refs.elName.textContent = compact ? 'ZERO-DAY' : 'ZERO-DAY // TAP FIRE';
          refs.elVal.textContent = 'TAP';
          refs.fill.style.width = '100%';
        } else if (zd && zd.phase === 'CHARGING') {
          const chProg = clamp(1 - (zd.chargeTimer / Math.max(0.1, zd.chargeMax || ZERO_DAY_CHARGE_DUR)), 0, 1);
          if (refs.elName) refs.elName.textContent = compact ? 'CHARGING' : 'ZERO-DAY // CHARGING';
          refs.elVal.textContent = `${zd.chargeTimer.toFixed(1)}s`;
          refs.fill.style.width = `${Math.max(4, chProg * 100)}%`;
        } else if (zd && zd.phase === 'FIRED') {
          if (refs.elName) refs.elName.textContent = compact ? 'ZERO-DAY' : 'ZERO-DAY // IN FLIGHT';
          refs.elVal.textContent = 'LIVE';
          refs.fill.style.width = '100%';
        } else if (zd && zd.phase === 'BONUS') {
          const bPct = clamp((zd.bonusTimer / Math.max(0.1, zd.bonusMax || ZERO_DAY_BONUS_DUR)) * 100, 0, 100);
          if (refs.elName) {
            refs.elName.textContent = compact
              ? `0-DAY ${ZERO_DAY_BONUS_DMG_MULT}x`
              : `ZERO-DAY // ${ZERO_DAY_BONUS_DMG_MULT}x DMG`;
          }
          refs.elVal.textContent = `${zd.bonusTimer.toFixed(1)}s`;
          refs.fill.style.width = `${bPct}%`;
        } else {
          if (refs.elName) refs.elName.textContent = 'ZERO-DAY';
          refs.elVal.textContent = '0.0s';
          refs.fill.style.width = '0%';
        }
      } else if (type === 'BEACON') {
        const bs = game.pulseBeaconState;
        const liveList = (bs && Array.isArray(bs.beacons)) ? bs.beacons : [];
        const liveCount = liveList.length;
        const maxLeft = liveList.reduce((m, b) => Math.max(m, b.timer || 0), 0);
        if (bs && bs.phase === 'READY') {
          if (refs.elName) {
            refs.elName.textContent = liveCount > 0
              ? (compact ? `BEACON +${liveCount}` : `BEACON ${Math.min(2, liveCount + 1)} // TAP FIRE`)
              : (compact ? 'BEACON' : 'PULSE BEACON // TAP FIRE');
          }
          refs.elVal.textContent = liveCount > 0 ? `${maxLeft.toFixed(0)}s•TAP` : 'TAP';
          refs.fill.style.width = '100%';
        } else if (bs && bs.phase === 'AIMING') {
          if (refs.elName) {
            refs.elName.textContent = liveCount > 0
              ? (compact ? `PLACE #${Math.min(2, liveCount + 1)}` : `BEACON #${Math.min(2, liveCount + 1)} // FIRE TO PLACE`)
              : (compact ? 'PLACE!' : 'BEACON // FIRE TO PLACE');
          }
          refs.elVal.textContent = liveCount > 0 ? `${maxLeft.toFixed(0)}s•AIM` : 'AIM';
          refs.fill.style.width = '100%';
        } else if (liveCount > 0) {
          const bPct = clamp((maxLeft / Math.max(0.1, BEACON_DURATION)) * 100, 0, 100);
          if (refs.elName) {
            refs.elName.textContent = liveCount >= 2
              ? (compact ? `BEACON x${liveCount}` : `PULSE BEACON x${liveCount}`)
              : (compact ? 'BEACON' : 'PULSE BEACON');
          }
          refs.elVal.textContent = `${maxLeft.toFixed(1)}s`;
          refs.fill.style.width = `${bPct}%`;
        } else {
          if (refs.elName) refs.elName.textContent = 'PULSE BEACON';
          refs.elVal.textContent = '0.0s';
          refs.fill.style.width = '0%';
        }
      } else if (type === 'FORCEFIELD') {
        const ff = game.forcefieldState;
        const maxHp = (ff && ff.maxHp) || FORCEFIELD_MAX_HP;
        const hp = ff ? Math.max(0, Math.min(maxHp, ff.hp || 0)) : 0;
        const phase = ff ? ff.phase : 'OFF';
        const statusTag = phase === 'DEMATERIALIZING'
          ? 'DEMAT'
          : (phase === 'DOWN'
            ? 'FIRING'
            : (phase === 'MATERIALIZING' ? 'MAT' : 'SHIELD UP'));
        if (refs.elName) {
          refs.elName.textContent = compact
            ? 'FORCEFIELD'
            : `FORCEFIELD // ${statusTag}`;
        }
        refs.elVal.textContent = compact ? `${hp}/${maxHp}` : `${hp}/${maxHp} HP`;
        refs.fill.style.width = `${clamp((hp / Math.max(1, maxHp)) * 100, 0, 100)}%`;
      } else if (type === 'CIPHER') {
        const shotsLeft = Math.max(0, Math.min(BIT_RENDER_DUAL_MAX_SHOTS, Math.ceil((energy - 0.01) / BIT_RENDER_SHOT_COST)));
        const maxShots = shotsLeft > BIT_RENDER_MAX_SHOTS
          ? BIT_RENDER_DUAL_MAX_SHOTS
          : (p.dual ? (game.powerup.cipherMaxShots || BIT_RENDER_MAX_SHOTS) : BIT_RENDER_MAX_SHOTS);
        const interval = p.dual ? BIT_RENDER_DUAL_FIRE_INTERVAL : BIT_RENDER_FIRE_INTERVAL;
        const cd = Math.max(0, p.bitRenderCooldown || 0);
        const ch = clamp(1 - cd / Math.max(0.05, interval), 0, 1);
        const isRdy = cd <= 0.03;
        const cipherPct = clamp((shotsLeft / Math.max(1, maxShots)) * 100, 0, 100);
        if (refs.elName) {
          refs.elName.textContent = compact
            ? (isRdy ? '✕ BIT RNDR' : `BIT ${cd.toFixed(2)}s`)
            : (isRdy ? 'BIT RENDER // ✕ READY' : `BIT RENDER // CHG ${cd.toFixed(2)}s`);
        }
        refs.elVal.textContent = compact ? `${shotsLeft}/${maxShots}` : `${shotsLeft}/${maxShots} SHOTS`;
        refs.fill.style.width = `${cipherPct}%`;
        if (refs.overlayFill) {
          refs.overlayFill.style.width = `${(ch * 100).toFixed(1)}%`;
        }
        if (refs.slot) {
          refs.slot.classList.toggle('is-cipher-ready', isRdy);
        }
      } else if (type === 'RAZOR') {
        const ws = game.wingBladesState;
        const secLeft = ws ? Math.max(0, ws.timer || 0) : 0;
        const remUses = getWingBladesRemainingUses(game);
        const isDual = !!p.dual;
        const maxUses = isDual ? (WING_BLADES_DUAL_COUNT * WING_BLADES_DUAL_USES_EACH) : WING_BLADES_SOLO_USES;
        const intact = isDual ? getIntactSpinningSwordCount(game) : 4;
        const barPct = clamp(Math.min(secLeft / Math.max(0.1, WING_BLADES_DURATION), remUses / Math.max(1, maxUses)) * 100, 0, 100);
        if (refs.elName) {
          refs.elName.textContent = isDual
            ? (compact ? `SWORDS x${intact}` : `SPINNING SWORDS // ${intact}/${WING_BLADES_DUAL_COUNT} INTACT`)
            : (compact ? 'WING BLADES' : 'WING BLADES // SHIELD');
        }
        refs.elVal.textContent = isDual
          ? (compact ? `${remUses}•${secLeft.toFixed(0)}s` : `${remUses}/${maxUses} • ${secLeft.toFixed(1)}s`)
          : (compact ? `${remUses}•${secLeft.toFixed(0)}s` : `${remUses}/${maxUses} USES • ${secLeft.toFixed(1)}s`);
        refs.fill.style.width = `${barPct}%`;
      } else if (type === 'PURGE') {
        const fq = game.forceQuitState;
        if (fq && fq.phase === 'PURGING') {
          const zLbl = fq.lockedZone === 'PLAYER' ? 'DODGE' : 'ENEMY';
          const isCapped = Number.isFinite(fq.entityLimit);
          const cntLbl = isCapped ? `${fq.entitiesPurged || 0}/${fq.entityLimit}` : 'ALL';
          if (refs.elName) {
            refs.elName.textContent = compact ? `PURGE ${zLbl}` : `FORCE QUIT // PURGING ${zLbl}`;
          }
          refs.elVal.textContent = compact
            ? cntLbl
            : `${cntLbl} • ${Math.max(0, fq.timer || 0).toFixed(1)}s`;
          refs.fill.style.width = `${clamp(((fq.timer || 0) / Math.max(0.1, fq.maxTimer || FORCE_QUIT_DUR)) * 100, 0, 100)}%`;
        } else {
          const limit = getForceQuitEntityLimit(game.lives);
          const capLbl = Number.isFinite(limit) ? `${limit} MAX` : 'ALL';
          const zLbl = (fq && fq.zone === 'PLAYER') ? 'PLAYER ZONE' : 'ENEMY ZONE';
          const zShort = (fq && fq.zone === 'PLAYER') ? 'DODGE' : 'ENEMY';
          if (refs.elName) {
            refs.elName.textContent = compact ? `F-QUIT:${zShort}` : `FORCE QUIT // ${zLbl}`;
          }
          refs.elVal.textContent = capLbl;
          refs.fill.style.width = '100%';
        }
      }
    }

    // Fatal.ERR 8-second burning glitch power-up gauge visual & button lockout (PURGE / Force Quit exempt!)
    const gaugeBurn = (p.gaugeBurnTimer || 0) > 0;
    game.pwrGaugeBar.classList.toggle('is-gauge-burning', gaugeBurn);
    if (gaugeBurn) {
      game.pwrGaugeBar.dataset.burnLabel = `GAUGE ON FIRE ${p.gaugeBurnTimer.toFixed(1)}s // ONLY FORCE QUIT`;
    } else if (game.pwrGaugeBar.dataset.burnLabel) {
      delete game.pwrGaugeBar.dataset.burnLabel;
    }
    if (game.floatingGaugeOverlay) {
      game.floatingGaugeOverlay.classList.toggle('is-gauge-burning', gaugeBurn);
    }
    game.pwrGaugeBar.querySelectorAll('.pwr-ready-btn').forEach((btn) => {
      const locked = gaugeBurn && btn.dataset.readyType !== 'PURGE';
      btn.classList.toggle('is-burn-locked', locked);
      btn.disabled = locked || btn.classList.contains('is-prism-reveal');
    });
    game.pwrGaugeBar.querySelectorAll('.pwr-slot:not(.is-ready-slot):not(.pwr-empty)').forEach((sl) => {
      sl.classList.toggle('is-burn-locked', gaugeBurn && !sl.classList.contains('pwr-purge'));
    });
    if (game.floatingGaugeOverlay) {
      game.floatingGaugeOverlay.querySelectorAll('.flt-pwr-slot').forEach((sl) => {
        sl.classList.toggle('is-burn-locked', gaugeBurn && !sl.classList.contains('pwr-purge'));
      });
    }
  }

  if (p.slowTimer > 0) {
    game.pillSlow.classList.remove('hidden');
    game.pillSlowTime.textContent = `${p.slowTimer.toFixed(1)}s`;
    game.pillSlowFill.style.width = `${clamp((p.slowTimer / Math.max(1, p.slowMax)) * 100, 0, 100)}%`;
  } else {
    game.pillSlow.classList.add('hidden');
  }

  if (p.dmgDebuffTimer > 0) {
    game.pillDmg.classList.remove('hidden');
    game.pillDmgTime.textContent = `${p.dmgDebuffTimer.toFixed(1)}s`;
    game.pillDmgFill.style.width = `${clamp((p.dmgDebuffTimer / p.dmgDebuffMax) * 100, 0, 100)}%`;
  } else {
    game.pillDmg.classList.add('hidden');
  }

  if (game.pillField) {
    if (game.fieldDebuff && (game.fieldDebuff.indefinite || game.fieldDebuff.timer > 0)) {
      const fd = game.fieldDebuff;
      const isCyan = fd.type === 'CYAN';
      game.pillField.className = `status-pill ${isCyan ? 'slow' : 'dmg'}`;
      game.pillFieldLabel.textContent = isCyan ? 'FLUX FIELD 1.5x SLOW' : 'NULL FIELD 0.33x DMG';
      game.pillFieldTime.textContent = fd.indefinite ? '∞' : `${fd.timer.toFixed(1)}s`;
      game.pillFieldFill.style.width = fd.indefinite
        ? '100%'
        : `${clamp((fd.timer / Math.max(0.1, fd.maxTimer)) * 100, 0, 100)}%`;
    } else {
      game.pillField.classList.add('hidden');
    }
  }

  if (game.pillShock) {
    if (p.fireJamTimer > 0) {
      game.pillShock.classList.remove('hidden');
      game.pillShockLabel.textContent = 'WEAPONS JAMMED';
      game.pillShockTime.textContent = `${p.fireJamTimer.toFixed(1)}s`;
      game.pillShockFill.style.width = `${clamp((p.fireJamTimer / Math.max(0.1, p.fireJamMax)) * 100, 0, 100)}%`;
    } else if (p.sparkSlowTimer > 0) {
      game.pillShock.classList.remove('hidden');
      game.pillShockLabel.textContent = 'FIRE RATE 2x SLOW';
      game.pillShockTime.textContent = `${p.sparkSlowTimer.toFixed(1)}s`;
      game.pillShockFill.style.width = `${clamp((p.sparkSlowTimer / Math.max(0.1, p.sparkSlowMax)) * 100, 0, 100)}%`;
    } else {
      game.pillShock.classList.add('hidden');
    }
  }

  if (game.pillGhostDmg) {
    if ((p.pwrDmgDebuffTimer || 0) > 0) {
      game.pillGhostDmg.classList.remove('hidden');
      game.pillGhostDmgTime.textContent = `${p.pwrDmgDebuffTimer.toFixed(1)}s`;
      game.pillGhostDmgFill.style.width = `${clamp((p.pwrDmgDebuffTimer / Math.max(0.1, p.pwrDmgDebuffMax || 8)) * 100, 0, 100)}%`;
    } else {
      game.pillGhostDmg.classList.add('hidden');
    }
  }

  if (game.pillGaugeBurn) {
    if ((p.gaugeBurnTimer || 0) > 0) {
      game.pillGaugeBurn.classList.remove('hidden');
      game.pillGaugeBurnTime.textContent = `${p.gaugeBurnTimer.toFixed(1)}s`;
      game.pillGaugeBurnFill.style.width = `${clamp((p.gaugeBurnTimer / Math.max(0.1, p.gaugeBurnMax || 8)) * 100, 0, 100)}%`;
    } else {
      game.pillGaugeBurn.classList.add('hidden');
    }
  }

  if (game.pillGhostAura) {
    if ((p.ghostFireAuraTimer || 0) > 0) {
      game.pillGhostAura.classList.remove('hidden');
      game.pillGhostAuraTime.textContent = `${p.ghostFireAuraTimer.toFixed(1)}s`;
      game.pillGhostAuraFill.style.width = `${clamp((p.ghostFireAuraTimer / Math.max(0.1, p.ghostFireAuraMax || 10)) * 100, 0, 100)}%`;
    } else {
      game.pillGhostAura.classList.add('hidden');
    }
  }
}

export function hideAllOverlays(game) {
  game.overlayStart.classList.add('hidden');
  game.overlayControls.classList.add('hidden');
  game.overlayArchive.classList.add('hidden');
  if (game.overlayLeaderboard) game.overlayLeaderboard.classList.add('hidden');
  if (game.overlaySkins) game.overlaySkins.classList.add('hidden');
  game.overlayPause.classList.add('hidden');
  game.overlayGameOver.classList.add('hidden');
}

export function openModal(game, which, returnTo) {
  game.modalReturnTo = returnTo;
  if (returnTo === 'SANDBOX') {
    game.state = 'PAUSED';
    game.synth.stopTractorBeam();
    resetInputs(game);
    if (game.sandbox) {
      game.sandbox.drawerOpen = false;
      game.sandbox.pwrTrayOpen = false;
    }
    if (game.syncSandboxUI) game.syncSandboxUI();
  }
  hideAllOverlays(game);
  if (which === 'ARCHIVE') {
    syncArchiveTabsUI(game);
    game.overlayArchive.classList.remove('hidden');
  } else if (which === 'LEADERBOARD') {
    game.lbViewMode = game.hardMode ? 'HARD' : 'NORMAL';
    game.lbExpandedEntryId = null;
    setLeaderboardExpanded(game, false);
    renderLeaderboard(game);
    game.overlayLeaderboard.classList.remove('hidden');
  } else if (which === 'SKINS' && game.overlaySkins) {
    syncSkinsUI(game);
    game.overlaySkins.classList.remove('hidden');
  } else {
    game.overlayControls.classList.remove('hidden');
  }
}

export function closeModal(game) {
  setLeaderboardClearStep(game, 0);
  game.lbExpandedEntryId = null;
  setLeaderboardExpanded(game, false);
  hideAllOverlays(game);
  if (game.modalReturnTo === 'SANDBOX') {
    game.state = 'PLAYING';
    if (game.syncSandboxUI) game.syncSandboxUI();
  } else if (game.modalReturnTo === 'PAUSED') game.overlayPause.classList.remove('hidden');
  else if (game.modalReturnTo === 'GAMEOVER') game.overlayGameOver.classList.remove('hidden');
  else game.overlayStart.classList.remove('hidden');
}

export function showGameOverOverlay(game) {
  const shots = Math.max(0, game.shotsFired || 0);
  const hits = Math.min(shots, Math.max(0, game.shotsHit || 0));
  const acc = shots > 0 ? clamp((hits / shots) * 100, 0, 100).toFixed(1) : '0.0';
  document.getElementById('go-score').textContent = String(game.score).padStart(6, '0');
  document.getElementById('go-high').textContent = String(game.highScore).padStart(6, '0');
  document.getElementById('go-sector').textContent = `${game.hardMode ? 'H' : ''}${String(game.sector).padStart(2, '0')}`;
  document.getElementById('go-acc').textContent = `${acc}%`;
  document.getElementById('go-shots').textContent = String(shots);
  document.getElementById('go-hits').textContent = String(hits);
  document.getElementById('go-rescues').textContent = String(game.dualRescues);
  document.getElementById('go-record-badge').classList.toggle('hidden', !game.newRecord);
  if (game.goModeBadge) game.goModeBadge.classList.toggle('hidden', !game.hardMode);

  game.roundScoreSaved = false;
  if (game.goCallsignInput) {
    game.goCallsignInput.value = getSavedCallsign();
  }
  if (game.score > 0) {
    if (game.goSavePanel) game.goSavePanel.classList.remove('hidden');
    if (game.goSaveStatus) game.goSaveStatus.classList.add('hidden');
  } else {
    if (game.goSavePanel) game.goSavePanel.classList.add('hidden');
    if (game.goSaveStatus) {
      game.goSaveStatus.textContent = 'SCORE POINTS TO LOG A RUN ON THE LEADERBOARD';
      game.goSaveStatus.classList.remove('hidden');
    }
  }

  game.overlayGameOver.classList.remove('hidden');
}

function submitRoundScore(game) {
  if (game.roundScoreSaved || game.score <= 0) return;
  const mode = game.hardMode ? 'HARD' : 'NORMAL';
  const rawTag = game.goCallsignInput ? game.goCallsignInput.value : 'PILOT';
  const shots = Math.max(0, game.shotsFired || 0);
  const hits = Math.min(shots, Math.max(0, game.shotsHit || 0));
  const acc = shots > 0 ? `${clamp((hits / shots) * 100, 0, 100).toFixed(1)}%` : '0.0%';

  const secTimes = Array.isArray(game.sectorClearTimes) ? game.sectorClearTimes : [];
  const chTimes = Array.isArray(game.challengeClearTimes) ? game.challengeClearTimes : [];
  const avgSectorTime = secTimes.length > 0
    ? Number((secTimes.reduce((s, v) => s + v, 0) / secTimes.length).toFixed(1))
    : null;
  const avgChallengeTime = chTimes.length > 0
    ? Number((chTimes.reduce((s, v) => s + v, 0) / chTimes.length).toFixed(1))
    : null;

  const result = saveLeaderboardEntry({
    tag: rawTag,
    score: game.score,
    sector: game.sector,
    accuracy: acc,
    mode,
    stats: {
      avgSectorTime,
      sectorsCleared: secTimes.length,
      avgChallengeTime,
      challengesCleared: chTimes.length,
      powerupUsage: game.powerupUsage ? { ...game.powerupUsage } : {},
      livesGained: game.livesGained || 0,
      livesLost: game.livesLost || 0,
      version: GAME_VERSION
    }
  });

  game.roundScoreSaved = true;
  game.lastSavedEntryId = result.entry.id;
  game.lbViewMode = mode;
  game.highScore = Math.max(game.highScore, result.entry.score, getTopLeaderboardScore(mode));
  if (game.hardMode) {
    game.highScoreHard = game.highScore;
    writeLS(STORAGE_KEYS.hiHard, game.highScoreHard);
  } else {
    game.highScoreNormal = game.highScore;
    writeLS(STORAGE_KEYS.hi, game.highScoreNormal);
  }
  updateHUD(game);
  document.getElementById('go-high').textContent = String(game.highScore).padStart(6, '0');

  if (game.goSavePanel) game.goSavePanel.classList.add('hidden');
  if (game.goSaveStatus) {
    const rankStr = result.rank ? `RANK #${String(result.rank).padStart(2, '0')}` : 'OUTSIDE TOP 10';
    if (result.status === 'REPLACED') {
      game.goSaveStatus.textContent = `NEW BEST (${mode}) FOR ${result.entry.tag} // ${rankStr}`;
    } else if (result.status === 'KEPT_BEST') {
      const bestStr = String(result.entry.score).padStart(6, '0');
      game.goSaveStatus.textContent = `EXISTING BEST KEPT FOR ${result.entry.tag} (${bestStr}) // ${rankStr}`;
    } else {
      game.goSaveStatus.textContent = `SAVED (${mode}) AS ${result.entry.tag} // ${rankStr}`;
    }
    game.goSaveStatus.classList.remove('hidden');
  }
  game.synth.playRescue();
}

export function bindEvents(game) {
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => resizeCanvas(game)).observe(game.stageContainer);
  }
  window.addEventListener('resize', () => resizeCanvas(game));

  // Top HUD buttons
  game.btnAuto.addEventListener('click', (e) => {
    e.currentTarget.blur();
    game.synth.unlock();
    game.autoFire = !game.autoFire;
    syncControlsUI(game);
  });

  if (game.btnCrt) {
    game.btnCrt.addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.crtEnabled = !game.crtEnabled;
      syncControlsUI(game);
    });
  }

  if (game.btnSfx) {
    game.btnSfx.addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.sfxEnabled = !game.sfxEnabled;
      game.synth.setEnabled(game.sfxEnabled);
      syncControlsUI(game);
    });
  }

  if (game.btnArchiveTabCards) {
    game.btnArchiveTabCards.addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.archiveTab = 'ARCHIVE';
      syncArchiveTabsUI(game);
    });
  }

  if (game.btnArchiveTabSectors) {
    game.btnArchiveTabSectors.addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.archiveTab = 'SECTORS';
      syncArchiveTabsUI(game);
    });
  }

  if (game.btnArchiveTabGuide) {
    game.btnArchiveTabGuide.addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.archiveTab = 'GUIDE';
      syncArchiveTabsUI(game);
    });
  }

  game.btnPause.addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (game.state === 'PLAYING') game.pauseGame();
    else if (game.state === 'PAUSED') game.resumeGame();
  });

  // Desktop <-> Touch UI manual toggle
  if (game.btnShowTouch) {
    game.btnShowTouch.addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.desktopMode = false;
      // Show one-time white text prompt ONLY if it hasn't been shown yet (never spammed on restarts!)
      if (!game.touchHintShownOnce) {
        game.touchHintShownOnce = true;
        game.touchHintState = 'GLOWING';
        game.touchHintTimer = 0;
        game.touchHintMoved = false;
      }
      resetInputs(game);
      syncControlsUI(game);
      resizeCanvas(game);
    });
  }

  if (game.btnHideTouch) {
    game.btnHideTouch.addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.desktopMode = true;
      game.touchHintState = 'OFF';
      game.touchHintTimer = 0;
      game.touchHintMoved = false;
      resetInputs(game);
      syncControlsUI(game);
      resizeCanvas(game);
    });
  }

  // Difficulty Mode Toggle (Normal vs Hard Mode [Sec 06+])
  if (game.btnModeNormal) {
    game.btnModeNormal.addEventListener('click', () => game.setHardMode(false));
  }
  if (game.btnModeHard) {
    game.btnModeHard.addEventListener('click', () => game.setHardMode(true));
  }

  // Leaderboard Mode Tabs (Normal vs Hard)
  if (game.btnLbTabNormal) {
    game.btnLbTabNormal.addEventListener('click', () => {
      game.lbViewMode = 'NORMAL';
      game.lbExpandedEntryId = null;
      renderLeaderboard(game);
    });
  }
  if (game.btnLbTabHard) {
    game.btnLbTabHard.addEventListener('click', () => {
      game.lbViewMode = 'HARD';
      game.lbExpandedEntryId = null;
      renderLeaderboard(game);
    });
  }

  // Main Menu, Pause, Game Over buttons
  document.getElementById('btn-start').addEventListener('click', () => game.startNewGame());
  document.getElementById('btn-replay').addEventListener('click', () => game.startNewGame());
  document.getElementById('btn-restart').addEventListener('click', () => {
    if (game.sandboxMode) game.startSandbox();
    else game.startNewGame();
  });
  document.getElementById('btn-resume').addEventListener('click', () => game.resumeGame());
  document.getElementById('btn-pause-menu').addEventListener('click', () => game.returnToMainMenu());
  document.getElementById('btn-go-menu').addEventListener('click', () => game.returnToMainMenu());

  // Archive, Controls & Leaderboard modals
  document.getElementById('btn-open-archive').addEventListener('click', () => openModal(game, 'ARCHIVE', 'MENU'));
  document.getElementById('btn-pause-archive').addEventListener('click', () => openModal(game, 'ARCHIVE', 'PAUSED'));
  document.getElementById('btn-archive-back').addEventListener('click', () => closeModal(game));

  document.getElementById('btn-open-controls').addEventListener('click', () => openModal(game, 'CONTROLS', 'MENU'));
  document.getElementById('btn-pause-controls').addEventListener('click', () => openModal(game, 'CONTROLS', 'PAUSED'));
  document.getElementById('btn-ctrl-back').addEventListener('click', () => closeModal(game));

  document.getElementById('btn-open-leaderboard').addEventListener('click', () => openModal(game, 'LEADERBOARD', 'MENU'));
  document.getElementById('btn-pause-leaderboard').addEventListener('click', () => openModal(game, 'LEADERBOARD', 'PAUSED'));
  document.getElementById('btn-go-leaderboard').addEventListener('click', () => openModal(game, 'LEADERBOARD', 'GAMEOVER'));
  document.getElementById('btn-lb-back').addEventListener('click', () => closeModal(game));
  if (game.btnLbExpand) {
    game.btnLbExpand.addEventListener('click', (e) => {
      e.currentTarget.blur();
      setLeaderboardExpanded(game, !game.lbExpanded);
    });
  }

  // Skins Hangar Modal (SHIPS & ENEMIES tabs)
  document.getElementById('btn-open-skins')?.addEventListener('click', () => openModal(game, 'SKINS', 'MENU'));
  document.getElementById('btn-pause-skins')?.addEventListener('click', () => openModal(game, 'SKINS', 'PAUSED'));
  document.getElementById('btn-skins-back')?.addEventListener('click', () => closeModal(game));
  if (game.btnSkinsTabShips) {
    game.btnSkinsTabShips.addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.skinsTab = 'SHIPS';
      syncSkinsUI(game);
    });
  }
  if (game.btnSkinsTabEnemies) {
    game.btnSkinsTabEnemies.addEventListener('click', (e) => {
      e.currentTarget.blur();
      game.skinsTab = 'ENEMIES';
      syncSkinsUI(game);
    });
  }

  // Game Over Save Score
  if (game.btnSaveScore) {
    game.btnSaveScore.addEventListener('click', () => {
      game.synth.unlock();
      submitRoundScore(game);
    });
  }
  if (game.goCallsignInput) {
    game.goCallsignInput.addEventListener('keydown', (e) => {
      if (e.code === 'Enter') {
        e.preventDefault();
        game.synth.unlock();
        submitRoundScore(game);
      }
    });
  }

  // Leaderboard 2-Step Double Confirmation Clear UI
  document.getElementById('btn-lb-clear-init').addEventListener('click', () => {
    setLeaderboardClearStep(game, 1);
  });
  document.getElementById('btn-lb-clear-cancel1').addEventListener('click', () => {
    setLeaderboardClearStep(game, 0);
  });
  document.getElementById('btn-lb-clear-step1').addEventListener('click', () => {
    setLeaderboardClearStep(game, 2);
  });
  document.getElementById('btn-lb-clear-cancel2').addEventListener('click', () => {
    setLeaderboardClearStep(game, 0);
  });
  document.getElementById('btn-lb-clear-confirm').addEventListener('click', () => {
    clearLeaderboard();
    game.highScore = 0;
    game.highScoreNormal = 0;
    game.highScoreHard = 0;
    game.newRecord = false;
    game.lastSavedEntryId = null;
    updateHUD(game);
    const goHigh = document.getElementById('go-high');
    if (goHigh) goHigh.textContent = '000000';
    game.synth.playDeleteBurst(true);
    renderLeaderboard(game);
  });

  document.getElementById('btn-ctrl-auto').addEventListener('click', () => {
    game.autoFire = !game.autoFire;
    syncControlsUI(game);
  });
  document.getElementById('btn-ctrl-crt').addEventListener('click', () => {
    game.crtEnabled = !game.crtEnabled;
    syncControlsUI(game);
  });
  document.getElementById('btn-ctrl-sfx').addEventListener('click', () => {
    game.sfxEnabled = !game.sfxEnabled;
    game.synth.setEnabled(game.sfxEnabled);
    syncControlsUI(game);
  });

  // Independent Multi-Touch Mobile Hold-to-Fire Button (supports simultaneous drag + fire + capsule taps!)
  if (game.touchFire) {
    const releaseFirePtr = (e) => {
      if (game.firePointerIds.delete(e.pointerId)) {
        updateControlPressVisuals(game);
      }
    };
    game.touchFire.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      game.synth.unlock();
      game.firePointerIds.add(e.pointerId);
      game.tapFireBuffer = TAP_BUFFER_TIME;
      game.freshFirePress = true;
      try { game.touchFire.setPointerCapture(e.pointerId); } catch {}
      updateControlPressVisuals(game);
    }, { passive: false });
    game.touchFire.addEventListener('pointerup', releaseFirePtr);
    game.touchFire.addEventListener('pointercancel', releaseFirePtr);
    game.touchFire.addEventListener('lostpointercapture', releaseFirePtr);
    game.touchFire.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }

  if (game.pwrGaugeBar) {
    game.pwrGaugeBar.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }

  // Touch anywhere inside the playable bottom 2/5ths of the arena (no need to touch on/near the plane!)
  const isWithinDodgeZone = (clientX, clientY) => {
    const p = game.player;
    if (!p.alive || p.capturedById) return false;
    const rect = game.canvas.getBoundingClientRect();
    const ly = ((clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H;
    return ly >= PLAYER_MIN_Y - 6;
  };

  game.canvas.addEventListener('pointerdown', (e) => {
    if (game.state !== 'PLAYING') return;
    game.synth.unlock();

    if (e.pointerType === 'touch' && game.desktopMode) {
      game.desktopMode = false;
      if (!game.touchHintShownOnce) {
        game.touchHintShownOnce = true;
        game.touchHintState = 'GLOWING';
        game.touchHintTimer = 0;
      }
      syncControlsUI(game);
      resizeCanvas(game);
    }

    // Sandbox DRAG / DEPLOY pointer handling on canvas
    if (game.sandboxMode && game.sandbox && game.sandbox.deployMode !== 'OFF') {
      const rect = game.canvas.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W;
      const ly = ((e.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H;

      if (game.sandbox.deployMode === 'DRAG' || game.sandbox.deployMode === 'SELECT') {
        if (e.pointerType !== 'mouse' || e.button === 0) {
          e.preventDefault();
          startSandboxDrag(game, e.pointerId, lx, ly);
          return;
        }
      } else if (game.sandbox.deployMode === 'ERASE') {
        if (e.pointerType !== 'mouse' || e.button === 0) {
          e.preventDefault();
          handleSandboxCanvasErase(game, lx, ly);
          return;
        }
      } else if (game.sandbox.deployMode === 'DEPLOY' && game.sandbox.deployKind) {
        if (e.pointerType !== 'mouse' || e.button === 0) {
          e.preventDefault();
          handleSandboxCanvasDeploy(game, lx, ly);
          return;
        }
      }
    }

    // Plasma Rings 360-degree pointer aiming & click-to-fire during ship pause!
    const ps = game.plasmaRingState;
    if (ps && (ps.phase === 'AIMING' || ps.phase === 'FIRING') && game.player && game.player.alive) {
      const rect = game.canvas.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W;
      const ly = ((e.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H;
      const dx = lx - game.player.x;
      const dy = ly - game.player.y;
      if (Math.hypot(dx, dy) > 4) {
        ps.aimAngle = Math.atan2(dy, dx);
      }
      e.preventDefault();
      if (e.pointerType === 'mouse' && e.button === 0 && ps.phase === 'AIMING') {
        game.tapFireBuffer = TAP_BUFFER_TIME;
        game.freshFirePress = true;
      } else if (e.pointerType !== 'mouse') {
        // Touch drag anywhere on canvas aims the guided line WITHOUT arming ship drag or accumulating teleport delta!
        game.plasmaAimPointerId = e.pointerId;
        if (e.pointerId === game.dragPointerId) {
          game.dragLastX = e.clientX;
          game.dragLastY = e.clientY;
        }
      }
      return;
    }

    // Zero-Day Payload: tapping anywhere on the canvas (on touch or desktop) triggers the 3s charge when READY — never fires a bullet!
    if (game.zeroDayState && game.zeroDayState.phase === 'READY') {
      if (game.zeroDayState.tapGrace <= 0) {
        game.zeroDayTapQueued = true;
      }
      if (game.desktopMode && e.pointerType === 'mouse' && e.button === 0) {
        e.preventDefault();
        return;
      }
    }

    // In Desktop Mode, left-click on canvas fires; in Touch UI mode, touch/drag anywhere in bottom 2/5ths!
    if (game.desktopMode && e.pointerType === 'mouse') {
      if (e.button === 0) {
        e.preventDefault();
        game.firePointerIds.add(e.pointerId);
        game.tapFireBuffer = TAP_BUFFER_TIME;
        game.freshFirePress = true;
      }
      return;
    }

    if (game.firePointerIds.has(e.pointerId)) return;
    if (game.dragPointerId !== null && game.dragPointerId !== e.pointerId) return;

    if (isWithinDodgeZone(e.clientX, e.clientY)) {
      e.preventDefault();
      game.dragPointerId = e.pointerId;
      game.dragLastX = e.clientX;
      game.dragLastY = e.clientY;
      game.dragActive = true;
      // Start 1.5s text prompt fade immediately upon touching anywhere below the dotted line
      if (game.touchHintState === 'GLOWING') {
        game.touchHintState = 'FADING';
        game.touchHintTimer = TOUCH_HINT_DURATION;
      }
    }
  }, { passive: false });

  // Global 2D pointermove / pointerup so direct dragging & Sandbox entity dragging never drop off-edge
  window.addEventListener('pointermove', (e) => {
    if (game.sandboxDrag && game.sandboxDrag.pointerId === e.pointerId && game.state === 'PLAYING') {
      e.preventDefault();
      const rect = game.canvas.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W;
      const ly = ((e.clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H;
      moveSandboxDrag(game, e.pointerId, lx, ly);
      return;
    }
    // Live 360-degree guided-line aiming during Plasma Rings pause (NEVER moves ship OR accumulates drag delta!)
    const ps = game.plasmaRingState;
    if (game.state === 'PLAYING' && ps && (ps.phase === 'AIMING' || ps.phase === 'FIRING') && game.player && game.player.alive) {
      // Keep any held drag pointer re-anchored in place so zero delta carries over after firing ends!
      if (e.pointerId === game.dragPointerId) {
        game.dragLastX = e.clientX;
        game.dragLastY = e.clientY;
      }
      if (!ps.randomAutoFire && (e.pointerType === 'mouse' || e.pointerId === game.plasmaAimPointerId || e.pointerId === game.dragPointerId)) {
        const rect = game.canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const lx = ((e.clientX - rect.left) / rect.width) * LOGICAL_W;
          const ly = ((e.clientY - rect.top) / rect.height) * LOGICAL_H;
          const dx = lx - game.player.x;
          const dy = ly - game.player.y;
          if (Math.hypot(dx, dy) > 4) {
            ps.aimAngle = Math.atan2(dy, dx);
          }
        }
      }
      return;
    }
    if (e.pointerId === game.dragPointerId && game.dragActive && game.state === 'PLAYING') {
      e.preventDefault();
      if (game._resetDragAnchor) {
        game.dragLastX = e.clientX;
        game.dragLastY = e.clientY;
        game._resetDragAnchor = false;
        return;
      }
      const dx = e.clientX - game.dragLastX;
      const dy = e.clientY - game.dragLastY;
      game.dragLastX = e.clientX;
      game.dragLastY = e.clientY;
      if (game.player.alive && !game.player.capturedById) {
        const rect = game.canvas.getBoundingClientRect();
        const scaleX = LOGICAL_W / Math.max(1, rect.width);
        const scaleY = LOGICAL_H / Math.max(1, rect.height);
        const slowMult = getPlayerMoveSpeedMult(game);
        game.player.x += dx * scaleX * slowMult;
        game.player.y += dy * scaleY * slowMult;
        game.clampPlayerPosition();
      }
    }
  }, { passive: false });

  const releasePointer = (e) => {
    endSandboxDrag(game, e.pointerId);
    if (e.pointerId === game.plasmaAimPointerId) {
      game.plasmaAimPointerId = null;
    }
    if (e.pointerId === game._lastReadyPtrId) {
      game._lastReadyPtrId = null;
      game._suppressReadyPtrUntil = 0;
    }
    if (e.pointerId === game.dragPointerId) {
      game.dragPointerId = null;
      game.dragActive = false;
      game._resetDragAnchor = false;
    }
    if (game.firePointerIds.delete(e.pointerId)) {
      updateControlPressVisuals(game);
    }
  };
  window.addEventListener('pointerup', releasePointer);
  window.addEventListener('pointercancel', releasePointer);
  window.addEventListener('blur', () => resetInputs(game));

  game.canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

  // Keyboard (guard against active text input / select dropdowns!)
  window.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
      if (e.code === 'Escape') e.target.blur();
      return;
    }

    const c = e.code;
    if (
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyZ', 'KeyJ'].includes(c) &&
      game.state === 'PLAYING'
    ) {
      e.preventDefault();
    }
    game.synth.unlock();
    if (c === 'KeyP' || c === 'Escape') {
      const modalOpen =
        !game.overlayControls.classList.contains('hidden') ||
        !game.overlayArchive.classList.contains('hidden') ||
        (game.overlaySkins && !game.overlaySkins.classList.contains('hidden')) ||
        (game.overlayLeaderboard && !game.overlayLeaderboard.classList.contains('hidden'));
      if (modalOpen) {
        closeModal(game);
      } else if (c === 'Escape' && game.sandboxMode && game.sandbox && game.sandbox.drawerOpen) {
        setSandboxDrawerOpen(game, false);
      } else if (c === 'Escape' && game.sandboxMode && game.sandbox && game.sandbox.deployMode !== 'OFF') {
        disarmSandboxDeploy(game);
      } else if (game.state === 'PLAYING') {
        game.pauseGame();
      } else if (game.state === 'PAUSED') {
        game.resumeGame();
      }
      return;
    }
    if (c === 'KeyM') {
      game.sfxEnabled = !game.sfxEnabled;
      game.synth.setEnabled(game.sfxEnabled);
      syncControlsUI(game);
      return;
    }
    if (c === 'KeyF') {
      game.autoFire = !game.autoFire;
      syncControlsUI(game);
      return;
    }
    if (c === 'KeyE' && game.state === 'PLAYING' && !e.repeat) {
      activateReadyPowerup(game);
      return;
    }
    if ((c === 'Space' || c === 'KeyZ' || c === 'KeyJ') && !game.keys.has(c)) {
      game.tapFireBuffer = TAP_BUFFER_TIME;
      game.freshFirePress = true;
    }
    game.keys.add(c);
  });

  window.addEventListener('keyup', (e) => {
    game.keys.delete(e.code);
  });

  window.addEventListener('blur', () => {
    resetInputs(game);
  });
}
