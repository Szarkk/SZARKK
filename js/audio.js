/* =========================================================================
   SZARKK — PROCEDURAL NEON SYNTHESIZER (WEB AUDIO)
   ========================================================================= */

export class SynthEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.tractorOsc = null;
    this.tractorLfo = null;
    this.tractorGain = null;
    this._noiseBuffer = null;
    this._lastDeleteBurstAt = 0;
  }

  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.28;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // Audio unavailable
    }
  }

  setEnabled(flag) {
    this.enabled = flag;
    if (!flag) this.stopTractorBeam();
    else this.unlock();
  }

  tone(f1, f2, dur, type = 'sawtooth', vol = 0.22, delay = 0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, f1), now);
      if (f2 !== f1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, f2), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {}
  }

  noise(dur, vol = 0.22, freq = 900) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      if (!this._noiseBuffer) {
        // Pre-bake a single reusable 0.6s noise buffer (zero per-explosion main-thread allocs!)
        const len = Math.max(1, Math.floor(this.ctx.sampleRate * 0.6));
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this._noiseBuffer = buf;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, now);
      filter.Q.value = 1.2;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(now, 0, Math.min(dur + 0.02, 0.58));
    } catch {}
  }

  playLaser(weakened = false) {
    if (weakened) {
      this.tone(580, 210, 0.085, 'sawtooth', 0.14);
    } else {
      this.tone(1140, 310, 0.075, 'square', 0.14);
    }
  }

  playMissileLaunch() {
    this.tone(760, 1340, 0.06, 'triangle', 0.16);
    this.noise(0.08, 0.11, 1800);
  }

  playContinuousLaserTick() {
    this.tone(240, 310, 0.07, 'sawtooth', 0.13);
    this.tone(880, 740, 0.06, 'square', 0.09);
  }

  playCapsuleSpawn() {
    this.tone(520, 780, 0.07, 'square', 0.15, 0);
    this.tone(780, 1040, 0.09, 'square', 0.15, 0.06);
  }

  playPowerupPickup(type) {
    const notes = type === 'CYAN'
      ? [523.25, 659.25, 1046.5, 1318.5]
      : (type === 'PURPLE'
        ? [440.0, 587.33, 880.0, 1174.66]
        : (type === 'YELLOW'
          ? [587.33, 783.99, 1174.66, 1567.98]
          : (type === 'CLONE'
            ? [329.63, 493.88, 659.25, 987.77]
            : (type === 'PLASMA'
              ? [392.0, 587.33, 880.0, 1318.5]
              : (type === 'PAYLOAD'
                ? [349.23, 523.25, 783.99, 1244.51]
                : (type === 'FORCEFIELD'
                  ? [493.88, 659.25, 987.77, 1318.5]
                  : [392.0, 523.25, 783.99, 1046.5]))))));
    notes.forEach((f, i) => this.tone(f, f * 1.04, 0.11, 'square', 0.18, i * 0.055));
  }

  playChainLightning() {
    this.noise(0.11, 0.24, 2400);
    this.tone(1680, 420, 0.12, 'sawtooth', 0.18);
    this.tone(920, 1980, 0.09, 'square', 0.12, 0.02);
  }

  playCloneSpawn() {
    this.tone(290, 580, 0.14, 'triangle', 0.18, 0);
    this.tone(440, 880, 0.16, 'sine', 0.18, 0.07);
  }

  playPrismStart() {
    this.tone(523.25, 783.99, 0.14, 'triangle', 0.14, 0);
    this.tone(783.99, 1174.66, 0.16, 'sine', 0.13, 0.06);
  }

  playPrismGlitch() {
    this.noise(0.11, 0.10, 2600);
    this.tone(860, 420, 0.06, 'square', 0.09, 0);
    this.tone(540, 1080, 0.07, 'square', 0.09, 0.06);
  }

  playPrismVortex() {
    this.tone(260, 1180, 0.78, 'triangle', 0.13, 0);
    this.tone(390, 1560, 0.72, 'sine', 0.10, 0.05);
  }

  playPrismTick(step = 0) {
    const base = 440 + (step % 6) * 75;
    this.tone(base, base * 1.18, 0.038, 'square', 0.09, 0);
  }

  playPrismReveal(type) {
    this.playPowerupPickup(type);
  }

  playElectroBall() {
    this.tone(920, 520, 0.11, 'sine', 0.14);
    this.tone(1340, 760, 0.09, 'triangle', 0.1, 0.02);
  }

  playShockJam() {
    this.noise(0.18, 0.22, 1900);
    this.tone(420, 140, 0.22, 'sawtooth', 0.2);
  }

  playCentoidSplit() {
    this.tone(360, 620, 0.1, 'square', 0.15);
    this.tone(620, 310, 0.11, 'triangle', 0.14, 0.05);
  }

  playArcWave() {
    this.tone(310, 760, 0.19, 'sine', 0.22);
    this.tone(460, 920, 0.16, 'triangle', 0.14, 0.02);
  }

  playPlasmaRingLaunch() {
    this.tone(260, 980, 0.16, 'sawtooth', 0.22);
    this.tone(520, 1480, 0.14, 'triangle', 0.16, 0.02);
  }

  playPlasmaRingBounce() {
    this.tone(680, 1320, 0.09, 'sine', 0.18);
    this.tone(1140, 720, 0.08, 'triangle', 0.12, 0.015);
  }

  playBotnetLock() {
    this.tone(860, 1480, 0.08, 'square', 0.11, 0);
    this.tone(1480, 1920, 0.06, 'triangle', 0.09, 0.07);
  }

  playBotnetBlitz() {
    this.tone(1180, 290, 0.16, 'sawtooth', 0.16, 0);
    this.noise(0.10, 0.11, 2200);
  }

  playPolymorphMagnet() {
    this.tone(240, 760, 0.24, 'sawtooth', 0.15, 0);
    this.tone(520, 1040, 0.22, 'triangle', 0.13, 0.06);
  }

  playZeroDayCharge() {
    this.tone(220, 540, 0.28, 'sawtooth', 0.16, 0);
    this.tone(440, 880, 0.26, 'square', 0.11, 0.06);
  }

  playZeroDayFire() {
    this.noise(0.14, 0.20, 2400);
    this.tone(1280, 320, 0.20, 'sawtooth', 0.22, 0);
    this.tone(640, 1680, 0.16, 'square', 0.15, 0.02);
  }

  playZeroDayInfect() {
    this.noise(0.10, 0.15, 2800);
    this.tone(980, 420, 0.08, 'square', 0.14, 0);
    this.tone(540, 1360, 0.11, 'sawtooth', 0.14, 0.05);
  }

  playPurpleBullet(weakened = false) {
    this.tone(weakened ? 780 : 1460, weakened ? 320 : 520, 0.06, 'square', 0.13);
  }

  playProjectileVoid() {
    this.tone(1420, 2100, 0.055, 'sine', 0.12);
  }

  playCannonCharge() {
    this.tone(180, 960, 0.56, 'sawtooth', 0.2);
    this.tone(360, 1440, 0.52, 'triangle', 0.14, 0.04);
  }

  playCannonBoom() {
    this.noise(0.46, 0.36, 420);
    this.tone(220, 38, 0.44, 'sawtooth', 0.32);
    this.tone(520, 90, 0.28, 'square', 0.18, 0.03);
  }

  playArmorPing() {
    this.tone(440, 740, 0.07, 'triangle', 0.2);
  }

  playDeleteBurst(big = false) {
    const nowMs = performance.now();
    if (!big && nowMs - this._lastDeleteBurstAt < 28) return;
    this._lastDeleteBurstAt = nowMs;
    this.noise(big ? 0.34 : 0.18, big ? 0.3 : 0.2, big ? 480 : 1150);
    this.tone(big ? 250 : 480, 48, big ? 0.32 : 0.17, 'sawtooth', big ? 0.25 : 0.15);
  }

  playThreadDeflect() {
    this.tone(940, 1520, 0.07, 'triangle', 0.2);
  }

  playThreadShatter() {
    this.noise(0.2, 0.24, 1650);
    this.tone(1280, 240, 0.2, 'sawtooth', 0.22);
  }

  playShotSlow() {
    this.tone(560, 200, 0.12, 'sine', 0.16);
  }

  playDebuff(isNull = false) {
    this.tone(isNull ? 340 : 480, 110, 0.24, 'sawtooth', 0.22);
    this.tone(isNull ? 185 : 290, 95, 0.25, 'square', 0.14, 0.04);
  }

  playEnforcerWingLaunch(isNull = false) {
    this.tone(isNull ? 300 : 620, isNull ? 160 : 940, 0.12, 'sawtooth', 0.14);
  }

  playWingSurge(isNull = false) {
    this.tone(isNull ? 420 : 540, isNull ? 680 : 860, 0.09, 'square', 0.18, 0);
    this.tone(isNull ? 680 : 860, isNull ? 1020 : 1280, 0.13, 'square', 0.19, 0.07);
  }

  playRescue() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, f * 1.02, 0.14, 'square', 0.2, i * 0.085);
    });
  }

  playSectorStart(isChallenge = false) {
    const notes = isChallenge ? [440, 554.37, 659.25, 880] : [392, 523.25, 659.25];
    notes.forEach((f, i) => this.tone(f, f, 0.13, 'triangle', 0.18, i * 0.085));
  }

  playGameOver() {
    [440, 392, 349.23, 261.63, 196].forEach((f, i) => {
      this.tone(f, f * 0.92, 0.2, 'sawtooth', 0.2, i * 0.12);
    });
  }

  playMetamorphShot() {
    this.tone(1180, 420, 0.13, 'sawtooth', 0.18, 0);
    this.tone(860, 1480, 0.09, 'triangle', 0.14, 0.02);
  }

  playMetamorphAdapt() {
    this.tone(320, 960, 0.18, 'square', 0.18, 0);
    this.tone(640, 1280, 0.22, 'triangle', 0.2, 0.08);
    this.noise(0.12, 0.14, 1800);
  }

  playMetamorphAbsorb() {
    [260, 390, 520, 780, 1040].forEach((f, i) => {
      this.tone(f, f * 1.18, 0.14, 'sawtooth', 0.17, i * 0.055);
    });
    this.noise(0.24, 0.2, 1100);
  }

  playMetamorphRegen() {
    this.tone(620, 920, 0.08, 'sine', 0.11);
  }

  playBeaconDeploy() {
    this.tone(420, 840, 0.12, 'triangle', 0.18, 0);
    this.tone(840, 1120, 0.1, 'sine', 0.14, 0.05);
  }

  playBeaconPlace() {
    this.tone(523.25, 783.99, 0.14, 'triangle', 0.22, 0);
    this.tone(1046.5, 1318.5, 0.18, 'sine', 0.18, 0.06);
  }

  playBeaconPulse() {
    this.tone(360, 720, 0.14, 'sine', 0.14, 0);
    this.tone(720, 480, 0.12, 'triangle', 0.1, 0.04);
  }

  playBeaconShield() {
    this.tone(660, 990, 0.1, 'triangle', 0.17, 0);
    this.tone(990, 1320, 0.12, 'sine', 0.14, 0.04);
  }

  playForcefieldMat() {
    this.tone(360, 820, 0.11, 'triangle', 0.14, 0);
    this.tone(720, 1180, 0.09, 'sine', 0.11, 0.03);
  }

  playForcefieldDemat() {
    this.tone(860, 340, 0.09, 'triangle', 0.12, 0);
  }

  playByteShieldHit() {
    this.tone(780, 1240, 0.065, 'triangle', 0.16, 0);
    this.tone(1180, 880, 0.055, 'sine', 0.11, 0.015);
  }

  playByteShieldBreak() {
    this.noise(0.24, 0.24, 1750);
    this.tone(1120, 260, 0.22, 'sawtooth', 0.22, 0);
    this.tone(740, 180, 0.19, 'triangle', 0.16, 0.04);
  }

  playSentryShot() {
    this.tone(920, 380, 0.09, 'square', 0.14, 0);
    this.tone(640, 280, 0.07, 'triangle', 0.10, 0.02);
  }

  playGhostWarn() {
    this.tone(240, 620, 0.16, 'sawtooth', 0.16, 0);
    this.tone(520, 190, 0.18, 'square', 0.12, 0.08);
  }

  playGhostTransform() {
    this.noise(0.32, 0.24, 980);
    this.tone(140, 480, 0.26, 'sawtooth', 0.22, 0);
    this.tone(420, 92, 0.34, 'sawtooth', 0.20, 0.10);
    this.tone(740, 210, 0.22, 'square', 0.12, 0.06);
  }

  playGhostFireball() {
    this.tone(440, 165, 0.16, 'sawtooth', 0.14, 0);
    this.tone(260, 110, 0.14, 'triangle', 0.12, 0.03);
  }

  playGhostFlame(isFatal = false) {
    this.noise(isFatal ? 0.38 : 0.26, isFatal ? 0.28 : 0.20, isFatal ? 1200 : 1600);
    this.tone(isFatal ? 320 : 480, isFatal ? 72 : 120, isFatal ? 0.36 : 0.24, 'sawtooth', isFatal ? 0.22 : 0.16, 0);
    if (isFatal) {
      this.tone(660, 140, 0.28, 'square', 0.14, 0.06);
    }
  }

  playGhostShieldWipe() {
    this.noise(0.34, 0.30, 1900);
    this.tone(980, 110, 0.32, 'sawtooth', 0.24, 0);
    this.tone(540, 75, 0.30, 'square', 0.18, 0.05);
  }

  playGaugeBurn() {
    this.noise(0.28, 0.22, 1450);
    this.tone(280, 95, 0.26, 'sawtooth', 0.20, 0);
    this.tone(420, 160, 0.20, 'square', 0.13, 0.06);
  }

  playBitBugCharge() {
    this.tone(320, 560, 0.11, 'square', 0.10, 0);
  }

  playBitBugSplit() {
    this.tone(480, 880, 0.08, 'square', 0.11, 0);
    this.tone(660, 1080, 0.08, 'triangle', 0.10, 0.04);
  }

  playForceQuitTick(isPlayerZone = false) {
    const f = isPlayerZone ? 520 : 680;
    this.tone(f, f * 1.12, 0.045, 'triangle', 0.08, 0);
  }

  playForceQuitStart() {
    this.noise(0.24, 0.20, 2100);
    this.tone(880, 220, 0.24, 'sawtooth', 0.18, 0);
    this.tone(440, 1180, 0.22, 'triangle', 0.15, 0.05);
  }

  playForceQuitPop(isBig = false) {
    this.noise(isBig ? 0.11 : 0.06, isBig ? 0.16 : 0.09, isBig ? 1500 : 2400);
    this.tone(isBig ? 540 : 760, isBig ? 140 : 280, isBig ? 0.12 : 0.07, 'square', isBig ? 0.13 : 0.08, 0);
  }

  playBitRenderFire() {
    this.tone(920, 310, 0.11, 'sawtooth', 0.16, 0);
    this.tone(1340, 520, 0.08, 'triangle', 0.12, 0.015);
  }

  playBitRenderSlash() {
    this.noise(0.18, 0.22, 2600);
    this.tone(1180, 220, 0.14, 'sawtooth', 0.20, 0);
    this.tone(760, 150, 0.16, 'square', 0.14, 0.035);
  }

  playBitBugMaterialize() {
    this.tone(240, 740, 0.16, 'square', 0.06, 0);
    this.tone(480, 1120, 0.14, 'triangle', 0.05, 0.05);
  }

  playWraithDart() {
    this.tone(920, 320, 0.10, 'sawtooth', 0.055, 0);
    this.tone(1360, 620, 0.08, 'triangle', 0.045, 0.02);
  }

  playWraithBladeThrow() {
    this.tone(1480, 420, 0.12, 'sawtooth', 0.08, 0);
    this.tone(2100, 960, 0.09, 'square', 0.045, 0.015);
  }

  playWraithBladeRegrow() {
    this.tone(540, 1380, 0.14, 'triangle', 0.065, 0);
    this.tone(1080, 1860, 0.11, 'sine', 0.05, 0.045);
  }

  playWraithSpin() {
    this.tone(260, 620, 0.16, 'sawtooth', 0.075, 0);
    this.tone(520, 980, 0.14, 'square', 0.04, 0.03);
  }

  playSpoofFakeout() {
    this.tone(680, 1180, 0.07, 'square', 0.048, 0);
    this.tone(1040, 520, 0.09, 'triangle', 0.042, 0.045);
  }

  playRazorDeflect() {
    this.tone(1620, 2380, 0.07, 'triangle', 0.075, 0);
    this.tone(960, 1440, 0.055, 'square', 0.035, 0.015);
  }

  playRazorSlice() {
    this.tone(1120, 380, 0.085, 'sawtooth', 0.065, 0);
    this.tone(1740, 820, 0.06, 'triangle', 0.04, 0.012);
  }

  playRazorBreak() {
    this.tone(1280, 240, 0.18, 'sawtooth', 0.11, 0);
    this.tone(860, 170, 0.22, 'square', 0.08, 0.03);
  }

  startTractorBeam() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running' || this.tractorOsc) return;
    try {
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 215;
      lfo.frequency.value = 8.5;
      lfoGain.gain.value = 55;
      gain.gain.value = 0.13;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start();
      lfo.start();
      this.tractorOsc = osc;
      this.tractorLfo = lfo;
      this.tractorGain = gain;
    } catch {}
  }

  stopTractorBeam() {
    if (this.tractorOsc) {
      try { this.tractorOsc.stop(); } catch {}
      this.tractorOsc = null;
    }
    if (this.tractorLfo) {
      try { this.tractorLfo.stop(); } catch {}
      this.tractorLfo = null;
    }
    this.tractorGain = null;
  }
}
