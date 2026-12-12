/* =========================================================================
   SZARKK — MAIN GAME ORCHESTRATOR & SIMULATION LOOP
   ========================================================================= */

import {
  COLORS,
  HARD_MODE_CHALLENGE_OFFSET,
  HARD_MODE_SECTOR_OFFSET,
  LOGICAL_H,
  LOGICAL_W,
  MASTER_DIVE_VOLLEY_CAP,
  PRISM_SHIELD_HP,
  STANDARD_WAVES_PER_SECTOR,
  STORAGE_KEYS,
  TRACTOR_INITIAL_DELAY
} from './config.js';
import { readLS, writeLS } from './utils.js';
import { SynthEngine } from './audio.js';
import {
  createArcWaveState,
  createForcefieldState,
  createPlasmaRingState,
  createPowerupState,
  createPulseBeaconState,
  createZeroDayState,
  destroyAndCollectCapsule,
  getPowerupDisplayName,
  pickRandomCapsuleType,
  queueReadyPowerup,
  removePowerupSlot,
  updatePowerupCapsules,
  updatePowerupTimers
} from './powerups.js';
import {
  applyThreadDebuff,
  clampPlayerPosition,
  createPlayerState,
  damagePlayer,
  isLightningShieldActive,
  isPlasmaShieldActive,
  updatePlayer
} from './player.js';
import { getTopLeaderboardScore } from './leaderboard.js';
import { damageEnforcerWing, shatterThreadTrail, updateEnforcerWingsAndThreads } from './enforcers.js';
import {
  beginSector,
  damageEnemy,
  damageSentryByteShield,
  destroyEnemy,
  getSentryByteShieldY,
  hitTestSentryByteShield,
  isSentryByteShieldActive,
  updateEnemies,
  updateSectorPhase
} from './enemies.js';
import {
  createForceQuitState,
  updateBitRender,
  updateForceQuit,
  updateGhostFlames
} from './ghost_bitbug.js';
import {
  createWingBladesState,
  updateDeflectedProjectiles,
  updateWingBlades,
  updateWraithBlades
} from './wraith_razor.js';
import {
  updateArcWavesAndCannon,
  updateContinuousLaserBeams,
  updateEnemyBullets,
  updateFighterClonesAndBolts,
  updateHomingMissiles,
  updatePlasmaRings,
  updatePlayerBullets,
  updatePulsarHazards,
  updatePulseBeacon
} from './projectiles.js';
import { renderFrame } from './renderer.js';
import { bindSandboxEvents, startSandboxMode, syncSandboxUI } from './sandbox.js';
import {
  getAurexSkinMeta,
  getEnemySkinMeta,
  loadAurexSkinId,
  loadEnemySkinId,
  loadRenderMode,
  saveAurexSkinId,
  saveEnemySkinId,
  saveRenderMode
} from './skins.js';
import { createGlitchBlast, createPixelExplosion, createPowerupPickupFx } from './renderers/saturn_fx.js';
import { spriteLoader } from './sprite_loader.js';
import { spawnSpriteEffect, updatePlayerAnimation, updateSpriteEffects } from './animator.js';
import { startHardModePrismIntro, updatePrismReveal } from './prism_reveal.js';
import {
  bindEvents,
  buildArchiveCards,
  buildFieldGuide,
  buildSectorsGuide,
  buildSkinCards,
  cacheDomElements,
  hideAllOverlays,
  renderArchivePreviews,
  renderReadyCapsuleButtons,
  renderSkinPreviews,
  resetInputs,
  resizeCanvas,
  showGameOverOverlay,
  syncArchiveTabsUI,
  syncControlsUI,
  syncSkinsUI,
  updateHUD,
  updateStatusPills
} from './ui.js';

export class SzarkkGame {
  constructor() {
    cacheDomElements(this);

    this.synth = new SynthEngine();
    const isCoarsePointer = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const hasNoHover = !!(window.matchMedia && window.matchMedia('(hover: none)').matches);
    this.isTouch = isCoarsePointer && hasNoHover;
    this.desktopMode = !this.isTouch;

    // Persistent Settings, Skins & Per-Mode High Scores
    this.hardMode = false;
    this.lbViewMode = 'NORMAL';
    this.skinsTab = 'SHIPS';
    this.archiveTab = 'ARCHIVE';
    this.aurexSkin = loadAurexSkinId();
    this.enemySkin = loadEnemySkinId();
    this.renderMode = loadRenderMode();
    this.autoFire = readLS(STORAGE_KEYS.auto, '0') === '1';
    this.crtEnabled = readLS(STORAGE_KEYS.crt, '1') === '1';
    this.sfxEnabled = readLS(STORAGE_KEYS.sfx, '1') === '1';
    this.synth.setEnabled(this.sfxEnabled);
    this.highScoreNormal = Math.max(parseInt(readLS(STORAGE_KEYS.hi, '0'), 10) || 0, getTopLeaderboardScore('NORMAL'));
    this.highScoreHard = Math.max(parseInt(readLS(STORAGE_KEYS.hiHard, '0'), 10) || 0, getTopLeaderboardScore('HARD'));
    this.highScore = this.highScoreNormal;

    // Independent Multi-Touch Maps (2D Ship Drag + Hold-to-Fire)
    this.keys = new Set();
    this.firePointerIds = new Set();
    this.dragPointerId = null;
    this.dragLastX = 0;
    this.dragLastY = 0;
    this.dragActive = false;
    this.tapFireBuffer = 0;
    this.freshFirePress = false;

    // One-time white text prompt "TOUCH ANYWHERE BELOW TO MOVE" (never re-shown when restarting!)
    this.touchHintShownOnce = this.isTouch;
    this.touchHintState = this.isTouch ? 'GLOWING' : 'OFF'; // OFF | GLOWING | FADING
    this.touchHintTimer = 0;
    this.touchHintMoved = false;

    this.state = 'MENU'; // MENU | PLAYING | PAUSED | GAMEOVER
    this.modalReturnTo = 'MENU';
    this.roundScoreSaved = false;
    this.lastSavedEntryId = null;
    this.clock = 0;
    this.nexusGridOffset = 0;
    this.archivePreviews = [];
    this.sectorPreviews = [];
    this.skinPreviews = [];
    spriteLoader.init();
    if (document.fonts && typeof document.fonts.load === 'function') {
      document.fonts.load('16px "Press Start 2P"').catch(() => {});
      document.fonts.load('700 12px "Silkscreen"').catch(() => {});
    }

    // Background stars & demo fleet
    this.stars = Array.from({ length: 48 }, () => ({
      x: Math.random() * LOGICAL_W,
      y: Math.random() * LOGICAL_H,
      speed: 14 + Math.random() * 44,
      size: Math.random() < 0.35 ? 2 : 1.2,
      cyan: Math.random() < 0.72
    }));

    this.demoFleet = [
      { type: 'V1_ENFORCER', x: 112, y: 118, phase: 0 },
      { type: 'FLUX_ENFORCER', x: 240, y: 102, phase: 1.2 },
      { type: 'NULL_ENFORCER', x: 368, y: 118, phase: 2.4 },
      { type: 'INTERCEPTOR', x: 155, y: 185, phase: 0.7 },
      { type: 'INTERCEPTOR', x: 325, y: 185, phase: 1.9 },
      { type: 'DRONE', x: 240, y: 212, phase: 3.1 }
    ];

    buildArchiveCards(this);
    buildSectorsGuide(this);
    buildFieldGuide(this);
    buildSkinCards(this);
    this.resetGameData();
    bindEvents(this);
    bindSandboxEvents(this);
    syncControlsUI(this);
    syncSkinsUI(this);
    syncArchiveTabsUI(this);
    updateHUD(this);
    resizeCanvas(this);

    this.lastFrame = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  resetGameData() {
    this.score = 0;
    this.nextExtraLife = 20000;
    this.sector = 1;
    this.lives = 3;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.dualRescues = 0;
    this.sectorClearTimes = [];
    this.currentSectorTime = 0;
    this.challengeClearTimes = [];
    this.currentChallengeTime = 0;
    this.powerupUsage = {};
    this.livesGained = 0;
    this.livesLost = 0;
    this.prismShieldUsedThisMatch = false;
    this.masterDiveVolleyBudget = MASTER_DIVE_VOLLEY_CAP;
    this.newRecord = false;
    this.gameOverTimer = 0;
    this.enemyIdSeq = 1;
    this.threadIdSeq = 1;
    this.centoidIdSeq = 1;
    this.centoidChains = new Map();
    this.miraiLegionIdSeq = 1;
    this.miraiLegions = new Map();
    this.bitBugRootSeq = 1;
    this.zeroDayTapQueued = false;
    this.midWaveSpawns = [];
    this.waveQueue = [];
    this.waveSpawnTimer = 0;
    this.sandboxMode = false;
    this.sandboxInfiniteLives = true;
    this.sandboxIdle = false;
    this.sandboxPauseAnim = false;
    this.sandboxHideBg = false;
    this.sandboxShowGrid = false;
    this.sandboxShowRuler = false;
    this.sandboxDrag = null;
    this.sandboxTrainingRound = false;
    this.sandboxChallengeTest = false;
    this.sandbox = null;
    this.diveTimer = 1.1;
    this.formationShotTimer = 2.0;
    this.sectorTractorCount = 0;
    this.justFinishedChallenge = false;
    this.postChallengeAbductionPending = false;
    this.waveEliteAbductionQueued = false;
    this.waveEliteAbductionUsed = false;
    this.waveMasterAbductionQueued = false;
    this.waveMasterAbductionUsed = false;
    this.masterAbductionWaitRespawn = false;
    this.masterAbductionSawDeath = false;
    this.masterFluxStreak = 0;
    this.masterNullStreak = 0;
    this.masterFluxRewardSpawned = false;
    this.masterNullRewardSpawned = false;
    this.hardFirstMasterBonusUsed = false;
    this.fieldDebuff = null; // Hard Mode: { type: 'CYAN' | 'RED', timer, maxTimer }
    this.tractorTimer = TRACTOR_INITIAL_DELAY;
    this.wingLaunchTimer = 2.2;
    this.roundScoreSaved = false;
    this.challengeNum = 0;
    this.isChallengeStage = false;
    this.sectorWave = 1;
    this.sectorTotalWaves = STANDARD_WAVES_PER_SECTOR;
    this.challengeSubRound = 0;
    this.challengeExtraRounds = 0;
    this.challengeInExtra = false;
    this.challengeHits = 0;
    this.challengeTotal = 0;
    this.challengeRegHits = 0;
    this.challengeRegTotal = 0;
    this.challengeRegMastersSpawned = 0;
    this.challengeRegMastersKilled = 0;
    this.challengeExtraHits = 0;
    this.challengeExtraTotal = 0;
    this.challengeExtraMastersSpawned = 0;
    this.challengeExtraMastersKilled = 0;
    this.challengeRewardedRoots = new Set();
    this.challengeSerpentTimer = 0;
    this.challengeSerpentMax = 0;
    this.challengeSerpentEscaping = false;
    this.lastFormationStyle = null;
    this.lastEntryPattern = null;
    this.formationStyle = 'PHALANX';
    this.swayMode = 'SWAY';

    this.shake = 0;
    this.hitStop = 0;
    this.formationClock = 0;
    this.sectorPhase = 'BANNER'; // BANNER | ENTRY | COMBAT | CHALLENGE | CHALLENGE_BANNER | CHALLENGE_REWARD | CLEARED
    this.phaseTimer = 0;
    this.bannerTitle = '';
    this.bannerSub = '';
    this.bannerNote = '';
    this.bannerColor = COLORS.cyan;
    this.bannerNoteColor = null;

    this.powerup = createPowerupState();
    this.readyPowerups = []; // Unstacked reserve power-ups earned from 1UP ({ id, type })
    this.readyIdSeq = 0;
    this.prismReveal = null; // Hard Mode Round 1 Light Prism -> Capsule opener
    this.arcWaveState = createArcWaveState();
    this.plasmaRingState = createPlasmaRingState();
    this.zeroDayState = createZeroDayState();
    this.pulseBeaconState = createPulseBeaconState();
    this.forcefieldState = createForcefieldState();
    this.wingBladesState = createWingBladesState();
    this.forceQuitState = createForceQuitState();

    this.capsules = [];
    this.pendingCapsuleDrops = [];
    this.floatingCapsulePlan = null;
    this.activeLaserBeams = [];
    this.redLaserActive = false;
    this.redLaserPulseTimer = 0;

    this.player = createPlayerState();
    this.capturedFighter = null;
    this.capturedFighters = [];
    this.activeBeamBoss = null;

    this.playerBullets = [];
    this.homingMissiles = [];
    this.arcWaves = [];
    this.plasmaRings = [];
    this.zeroDayBolts = [];
    this.virusBullets = [];
    this.bitRenderShots = [];
    this.bitRenderSlashes = [];
    this.ghostFlames = [];
    this.cannonShots = [];
    this.aoeBlasts = [];
    this.electroCannonShots = [];
    this.electroAoeBlasts = [];
    this.electroAtomicOrbs = [];
    this.lightningBolts = [];
    this.deathCrossLightnings = [];
    this.fighterClones = [];
    this.cloneTimer = 0;
    this.electroBalls = [];
    this.pulsarSparks = [];
    this.enemyBuffWaves = [];
    this.enemyBullets = [];
    this.wraithBlades = [];
    this.deflectedProjectiles = [];
    this.enemies = [];
    this.enforcerWings = [];
    this.threadTrails = [];
    this.particles = [];
    this.pixelExplosions = [];
    this.glitchBlasts = [];
    this.powerupFx = [];
    this.spriteEffects = [];
    this.popups = [];
  }

  clampPlayerPosition() {
    clampPlayerPosition(this);
  }

  clampPlayerX() {
    clampPlayerPosition(this);
  }

  updateHUD() {
    updateHUD(this);
  }

  updateStatusPills() {
    updateStatusPills(this);
  }

  startNewGame() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    this.synth.unlock();
    resetInputs(this);
    hideAllOverlays(this);
    this.resetGameData();
    this.state = 'PLAYING';
    this.player.invulnTimer = 0; // No blinking at game start
    syncSandboxUI(this);
    if (this.hardMode && !this.sandboxMode && startHardModePrismIntro(this)) {
      updateHUD(this);
      updateStatusPills(this);
    } else {
      beginSector(this, 1);
    }
  }

  startSandbox() {
    startSandboxMode(this);
  }

  syncSandboxUI() {
    syncSandboxUI(this);
  }

  pauseGame() {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    this.synth.stopTractorBeam();
    resetInputs(this);
    hideAllOverlays(this);
    if (this.sandbox) this.sandbox.drawerOpen = false;
    syncSandboxUI(this);
    this.overlayPause.classList.remove('hidden');
  }

  resumeGame() {
    if (this.state !== 'PAUSED') return;
    hideAllOverlays(this);
    this.state = 'PLAYING';
    syncSandboxUI(this);
  }

  returnToMainMenu() {
    this.synth.stopTractorBeam();
    resetInputs(this);
    hideAllOverlays(this);
    this.resetGameData();
    this.state = 'MENU';
    syncSandboxUI(this);
    updateStatusPills(this);
    updateHUD(this);
    this.overlayStart.classList.remove('hidden');
  }

  triggerGameOver() {
    this.state = 'GAMEOVER';
    this.gameOverTimer = 0;
    this.synth.stopTractorBeam();
    this.synth.playGameOver();
    resetInputs(this);
    hideAllOverlays(this);
    showGameOverOverlay(this);
  }

  damagePlayer(hitX = null, hitY = null, opts = null) {
    damagePlayer(this, hitX, hitY, opts);
  }

  applyThreadDebuff(variant) {
    applyThreadDebuff(this, variant);
  }

  getEffectiveSector() {
    return this.hardMode ? this.sector + HARD_MODE_SECTOR_OFFSET : this.sector;
  }

  getEffectiveChallengeNum() {
    return this.hardMode ? this.challengeNum + HARD_MODE_CHALLENGE_OFFSET : this.challengeNum;
  }

  setHardMode(enabled) {
    this.hardMode = !!enabled;
    this.highScore = this.hardMode ? this.highScoreHard : this.highScoreNormal;
    syncControlsUI(this);
    updateHUD(this);
  }

  setAurexSkin(skinId) {
    this.aurexSkin = saveAurexSkinId(skinId);
    syncSkinsUI(this);
    syncSandboxUI(this);
    updateHUD(this);
  }

  setEnemySkin(skinId) {
    this.enemySkin = saveEnemySkinId(skinId);
    syncSkinsUI(this);
    syncSandboxUI(this);
  }

  setRenderMode(mode) {
    this.renderMode = saveRenderMode(mode);
    syncControlsUI(this);
    syncSkinsUI(this);
    syncSandboxUI(this);
    resizeCanvas(this);
  }

  grantExtraLife() {
    const prevLives = this.lives;
    const hasDual = !!(this.player && this.player.dual);
    this.lives = Math.min(5, this.lives + 1);
    if (!this.sandboxMode && this.lives > prevLives) {
      this.livesGained = (this.livesGained || 0) + (this.lives - prevLives);
    }
    this.nextExtraLife += 35000;

    // AUREX Fighter Direct Buffs at full 5 lives:
    // - 5 lives + single fighter -> gain a 2nd fighter (Dual Fighter!)
    // - 5 lives + Dual Fighter   -> gain Light Prism Aura Shield (once per match!)
    let aurexBonus = null;
    if (prevLives >= 5 && this.player) {
      if (!hasDual) {
        this.player.dual = true;
        this.clampPlayerPosition();
        aurexBonus = 'DUAL';
      } else if (!this.prismShieldUsedThisMatch) {
        this.prismShieldUsedThisMatch = true;
        this.player.prismShieldMain = PRISM_SHIELD_HP;
        this.player.prismShieldWing = PRISM_SHIELD_HP;
        this.player.prismShieldMainIframes = 0;
        this.player.prismShieldWingIframes = 0;
        this.player.prismShieldMainFlash = 0;
        this.player.prismShieldWingFlash = 0;
        aurexBonus = 'PRISM_SHIELD';
      }
    }

    // Reserve READY power-up trigger:
    // - Dual Fighter active on ANY life gain, OR
    // - Single Fighter with > 3 lives when gaining a life
    // Only picks from currently unlocked power-up types!
    let grantedType = null;
    if (hasDual || prevLives > 3) {
      const freeSandbox = !!(this.sandboxMode && !this.sandboxTrainingRound && !this.sandboxChallengeTest);
      const effSec = freeSandbox
        ? 99
        : (this.getEffectiveSector ? this.getEffectiveSector() : this.sector);
      const waveForUnlock = (freeSandbox || this.isChallengeStage) ? 4 : (this.sectorWave || 1);
      grantedType = pickRandomCapsuleType(effSec, waveForUnlock, this.hardMode, this.isChallengeStage);
      if (grantedType) {
        queueReadyPowerup(this, grantedType);
      }
    }

    const shortName = grantedType ? getPowerupDisplayName(grantedType, true) : null;
    if (aurexBonus === 'PRISM_SHIELD') {
      const msg = shortName ? `PRISM SHIELD + ${shortName}!` : `1UP // PRISM SHIELD (${PRISM_SHIELD_HP} HP x2)!`;
      this.spawnPopup(this.player.x, this.player.y - 38, msg, '#7efaff', 1.75);
      if (this.synth && this.synth.playPrismReveal) this.synth.playPrismReveal('CYAN');
      else this.synth.playRescue();
    } else if (aurexBonus === 'DUAL') {
      const msg = shortName ? `DUAL FIGHTER + ${shortName}!` : '1UP // DUAL FIGHTER!';
      this.spawnPopup(this.player.x, this.player.y - 38, msg, COLORS.emerald, 1.75);
      this.synth.playRescue();
    } else if (shortName) {
      this.spawnPopup(this.player.x, this.player.y - 38, `1UP + ${shortName} READY!`, COLORS.gold, 1.65);
      this.synth.playRescue();
    } else {
      this.spawnPopup(this.player.x, this.player.y - 38, '1UP // EXTRA FIGHTER', COLORS.emerald, 1.5);
      this.synth.playRescue();
    }
    updateHUD(this);
    updateStatusPills(this);
    if (this.sandboxMode && this.syncSandboxUI) {
      this.syncSandboxUI();
    }
  }

  addScore(pts, x, y, color = COLORS.cyan) {
    if (this.sandboxMode) {
      if (x !== undefined && y !== undefined) {
        this.spawnPopup(x, y, `+${pts}`, color, 0.9);
      }
      return;
    }
    this.score += pts;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.newRecord = true;
      if (this.hardMode) {
        this.highScoreHard = this.highScore;
        writeLS(STORAGE_KEYS.hiHard, this.highScoreHard);
      } else {
        this.highScoreNormal = this.highScore;
        writeLS(STORAGE_KEYS.hi, this.highScoreNormal);
      }
    }
    if (this.score >= this.nextExtraLife) {
      this.grantExtraLife();
    }
    if (x !== undefined && y !== undefined) {
      this.spawnPopup(x, y, `+${pts}`, color, 0.9);
    }
    updateHUD(this);
  }

  spawnPopup(x, y, text, color = COLORS.cyan, life = 1.1) {
    this.popups.push({ x, y, text, color, life, maxLife: life });
  }

  spawnDeleteBurst(x, y, color, count = 14, speed = 165, fxSide = 'ENEMY') {
    const isPixelFx = fxSide === 'PLAYER'
      ? (getAurexSkinMeta(this.aurexSkin).renderer !== 'ALPHA_VECTOR')
      : (getEnemySkinMeta(this.enemySkin).renderer !== 'ALPHA_VECTOR');

    if (isPixelFx) {
      // Play PixelLab animated explosion/spark clip if installed; otherwise 32-bit pixel fireball!
      const fxKey = count >= 20
        ? 'FX_EXP_LARGE'
        : (count >= 12 ? 'FX_EXP_MED' : (count >= 6 ? 'FX_EXP_SMALL' : 'FX_HIT_SPARK'));
      const playedClip = spawnSpriteEffect(this, fxKey, x, y);
      if (!playedClip && count >= 7) {
        const tier = count >= 22 ? 'LARGE' : (count >= 13 ? 'MED' : 'SMALL');
        this.pixelExplosions.push(createPixelExplosion(x, y, color, tier));
      }
    }

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 32 + Math.random() * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.3 + Math.random() * 0.42,
        maxLife: 0.72,
        size: 2 + Math.random() * 4,
        color,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9,
        isPixel: isPixelFx
      });
    }
  }

  spawnPowerupFx(x, y, color, kind = 'SHIP_SYNC', extra = {}) {
    const isPixel = getAurexSkinMeta(this.aurexSkin).renderer !== 'ALPHA_VECTOR';
    if (!this.powerupFx) this.powerupFx = [];
    this.powerupFx.push(createPowerupPickupFx(x, y, color, kind, isPixel, extra));
  }

  spawnGlitchBlast(x, y, radius = 56, variant = 'ZERO_DAY_CANNON') {
    if (!this.glitchBlasts) this.glitchBlasts = [];
    let extra = null;
    if (variant === 'PRISM_DISSOLVE' && this.player) {
      const p = this.player;
      const isWing = p.dual && x > p.x;
      extra = {
        phaseSnap: ((this.clock * 0.29) + (isWing ? 0.05 : 0)) % 1,
        bankAxis: p.bankAxis || 0,
        thrustAxis: p.thrustAxis || 0,
        animClip: p.animClip || 'idle',
        bankFrame: p.bankFrame || 0
      };
    }
    this.glitchBlasts.push(createGlitchBlast(x, y, radius, variant, extra));
  }

  updateParticlesAndPopups(dt) {
    if (this.glitchBlasts && this.glitchBlasts.length > 0) {
      for (let i = this.glitchBlasts.length - 1; i >= 0; i--) {
        const gb = this.glitchBlasts[i];
        gb.age += dt;
        if (gb.age >= gb.maxLife) this.glitchBlasts.splice(i, 1);
      }
    }
    if (this.pixelExplosions && this.pixelExplosions.length > 0) {
      for (let i = this.pixelExplosions.length - 1; i >= 0; i--) {
        const ex = this.pixelExplosions[i];
        ex.age += dt;
        if (ex.age >= ex.maxLife) this.pixelExplosions.splice(i, 1);
      }
    }
    if (this.powerupFx && this.powerupFx.length > 0) {
      for (let i = this.powerupFx.length - 1; i >= 0; i--) {
        const fx = this.powerupFx[i];
        fx.age += dt;
        if (fx.age >= fx.maxLife) this.powerupFx.splice(i, 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 28 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  update(dt) {
    this.clock += dt;
    this.nexusGridOffset = (this.nexusGridOffset + dt * 1.45) % 1;

    for (const s of this.stars) {
      s.y += s.speed * dt;
      if (s.y > LOGICAL_H) {
        s.y = -4;
        s.x = Math.random() * LOGICAL_W;
      }
    }

    if (this.state !== 'PLAYING') return;

    if (this.gameOverTimer > 0) {
      this.gameOverTimer -= dt;
      if (this.gameOverTimer <= 0) {
        this.gameOverTimer = 0;
        if (this.lives <= 0) {
          this.triggerGameOver();
          return;
        }
      }
    }

    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return;
    }
    // Track active combat clear timers for Leaderboard full round records (pauses automatically when PAUSED or on banners)
    if (!this.sandboxMode) {
      if (!this.isChallengeStage) {
        if (
          this.sectorPhase === 'ENTRY' ||
          this.sectorPhase === 'COMBAT' ||
          this.sectorPhase === 'WAVE_GAP'
        ) {
          this.currentSectorTime = (this.currentSectorTime || 0) + dt;
        }
      } else if (this.sectorPhase === 'CHALLENGE') {
        this.currentChallengeTime = (this.currentChallengeTime || 0) + dt;
      }
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    if (this.touchHintState === 'FADING') {
      this.touchHintTimer -= dt;
      if (this.touchHintTimer <= 0) {
        this.touchHintTimer = 0;
        this.touchHintState = 'OFF';
      }
    }
    if (this.fieldDebuff && !this.fieldDebuff.indefinite) {
      const inTransition =
        this.sectorPhase === 'PRISM_INTRO' ||
        this.sectorPhase === 'BANNER' ||
        this.sectorPhase === 'CHALLENGE_BANNER' ||
        this.sectorPhase === 'CHALLENGE_REWARD' ||
        this.sectorPhase === 'CLEARED';
      if (!inTransition) {
        this.fieldDebuff.timer -= dt;
        if (this.fieldDebuff.timer <= 0) {
          this.fieldDebuff = null;
          if (this.sandboxMode && this.syncSandboxUI) this.syncSandboxUI();
        }
      }
    }

    updatePowerupTimers(this, dt);
    updatePlayer(this, dt);
    updatePlayerAnimation(this, dt);
    if (this.sectorPhase === 'PRISM_INTRO' && this.prismReveal && this.prismReveal.active) {
      updatePrismReveal(this, dt, () => {
        updateStatusPills(this);
        beginSector(this, 1);
      });
    } else {
      updateSectorPhase(this, dt);
    }
    updatePowerupCapsules(this, dt);
    updateEnemies(this, dt);
    updateEnforcerWingsAndThreads(this, dt);
    updateContinuousLaserBeams(this, dt);
    updateArcWavesAndCannon(this, dt);
    updatePlasmaRings(this, dt);
    updatePulseBeacon(this, dt);
    updateForceQuit(this, dt, {
      destroyEnemy,
      damageEnforcerWing,
      shatterThreadTrail,
      removePowerupSlot
    });
    updateBitRender(this, dt, {
      damageEnemy,
      damageSentryByteShield,
      getSentryByteShieldY,
      hitTestSentryByteShield,
      isSentryByteShieldActive,
      damageEnforcerWing,
      shatterThreadTrail,
      destroyAndCollectCapsule
    });
    updateGhostFlames(this, dt, isPlasmaShieldActive, isLightningShieldActive);
    const razorCombatHooks = {
      removePowerupSlot,
      isPlasmaShieldActive,
      isSentryByteShieldActive,
      getSentryByteShieldY,
      damageSentryShield: (g, e, dmg, sx, sy) => damageSentryByteShield(g, e, dmg, sx, sy, false),
      damageEnforcerWing,
      damageEnemy: (g, e, dmg, src) => {
        const ei = g.enemies.indexOf(e);
        if (ei >= 0) damageEnemy(g, ei, dmg, e.x, e.y, COLORS.wraithBright, false, { source: src });
      },
      spawnBurst: (g, x, y, col, n, spd) => g.spawnDeleteBurst(x, y, col, n, spd, 'PLAYER'),
      spawnScorePopup: (g, x, y, txt, col) => g.spawnPopup(x, y, txt, col, 0.85)
    };
    updateWingBlades(this, dt, razorCombatHooks);
    updateDeflectedProjectiles(this, dt, razorCombatHooks);
    updateWraithBlades(this, dt, {
      getPlayerShipOffsets: (g) => (g.player && g.player.dual ? [-14, 14] : [0]),
      isPlasmaShieldActive,
      isLightningShieldActive,
      damagePlayer,
      damageFighterClone: (g, ci, dmg) => {
        const cl = g.fighterClones && g.fighterClones[ci];
        if (!cl) return;
        cl.hp -= dmg;
        cl.invulnTimer = 0.28;
        cl.hitFlash = 0.14;
        if (cl.hp <= 0) {
          g.spawnDeleteBurst(cl.x, cl.y, COLORS.clonePurple, 10, 140, 'PLAYER');
          g.fighterClones.splice(ci, 1);
        }
      },
      spawnBurst: (g, x, y, col, n, spd) => g.spawnDeleteBurst(x, y, col, n, spd, 'PLAYER')
    });
    updateFighterClonesAndBolts(this, dt);
    updatePlayerBullets(this, dt);
    updateHomingMissiles(this, dt);
    updatePulsarHazards(this, dt);
    updateEnemyBullets(this, dt);
    updateSpriteEffects(this, dt);
    this.updateParticlesAndPopups(dt);
    updateStatusPills(this);
  }

  render() {
    renderFrame(this);
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.update(dt);
    this.render();
    renderReadyCapsuleButtons(this);
    renderArchivePreviews(this);
    renderSkinPreviews(this);
    requestAnimationFrame((t) => this.loop(t));
  }
}

function boot() {
  window.__szarkk = new SzarkkGame();
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
}
