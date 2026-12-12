/* =========================================================================
   SZARKK — DATA-DRIVEN SECTORS PROGRESSION CATALOG (NEXUS ARCHIVE TAB)
   Lists every Sector's newly unlocked enemies, power-up capsules (rendered
   with live canvas animations), wave escalation, formations & challenges.
   All numbers pull directly from config.js so the database never drifts.
   ========================================================================= */

import {
  ALPHA_CENTOID_DROP_CHANCE,
  ALPHA_CENTOID_SEG_HP,
  ARC_WAVE_DMG,
  ARC_WAVE_MAX,
  BEACON_DURATION,
  BEACON_MAX_ACTIVE,
  BEACON_METAMORPH_DMG_MULT,
  BEACON_PULSE_DMG,
  BIT_BUG_CLONE_HP,
  BIT_BUG_DEATH_SPLIT_CHANCE,
  BIT_BUG_DEATH_SPLIT_IFRAMES,
  BIT_BUG_DOUBLE_SPLIT_CHANCE,
  BIT_BUG_DROP_BEACON,
  BIT_BUG_DROP_CIPHER,
  BIT_BUG_FIRST_SPLIT_MAX,
  BIT_BUG_FIRST_SPLIT_MIN,
  BIT_BUG_INIT_HP,
  BIT_BUG_MAX_DIVISIONS,
  BIT_BUG_MAX_INITIAL,
  BIT_BUG_MAX_LINEAGE_ALIVE,
  BIT_BUG_SPLIT_COUNT,
  BIT_BUG_SPLIT_MAX,
  BIT_BUG_SPLIT_MIN,
  BIT_RENDER_DMG,
  BIT_RENDER_FIRE_INTERVAL,
  BIT_RENDER_MAX_SHOTS,
  BOTNET_HP,
  CANNON_SHOT_DMG,
  CENTOID_HEAD_HP,
  CENTOID_SEGMENTS,
  CENTOPHAGE_DROP_PLASMA,
  CENTOPHAGE_HEAD_HP,
  CENTOPHAGE_SEGMENTS,
  CENTOPHAGE_SPEED_MULT,
  CHAIN_LIGHTNING_CANNON_DMG,
  CHAIN_LIGHTNING_DMG,
  CHALLENGE_ELITE_START,
  CHALLENGE_EXTRA_ROUND_START,
  CHALLENGE_INTERVAL,
  CHALLENGE_MASTER_START,
  CLONE_DURATION,
  CLONE_HP,
  COST_SWAP_CHANCE,
  CYAN_POWERUP_START_WAVE,
  ELITE_ABDUCTION_CHANCE,
  ELITE_ENFORCER_HP,
  ELITE_FLUX_START_WAVE,
  FIRE_COOLDOWN,
  FLOATING_CAPSULE_CHANCE,
  FLUX_THREAD_MAX_REFRACTIONS,
  FLUX_THREAD_SLOW_DUR,
  FORCEFIELD_MAX_HP,
  FORCE_QUIT_DUR,
  FORCE_QUIT_TOGGLE_INTERVAL,
  GHOST_BLAST_DEBUFF_DUR,
  GHOST_DROP_PURGE,
  GHOST_FATAL_BURN_DUR,
  GHOST_FATAL_FIRST_LOCK_MAX,
  GHOST_FATAL_FIRST_LOCK_MIN,
  GHOST_FATAL_HP,
  GHOST_FATAL_LINGER_MAX,
  GHOST_FATAL_LINGER_MIN,
  GHOST_FATAL_LOCK_COOLDOWN,
  GHOST_FATAL_LOCK_DUR,
  GHOST_FATAL_REGEN_AMT,
  GHOST_FATAL_REGEN_DUR,
  GHOST_FATAL_REGEN_INTERVAL,
  GHOST_FATAL_RELOCK_CHANCE,
  GHOST_FIRE_AURA_DUR,
  GHOST_PROCESS_HP,
  GHOST_TRANSFORM_DELAY,
  HARD_FIELD_DEBUFF_CHANCE,
  HARD_FIELD_DEBUFF_DUR,
  HARD_MODE_CHALLENGE_OFFSET,
  HARD_MODE_MAX_UNLOCK_SECTOR,
  HARD_MODE_SECTOR_OFFSET,
  LANCER_HP,
  LANCER_START_WAVE,
  MASTER_ABDUCTION_CHANCE,
  MASTER_ENFORCER_HP,
  MASTER_STREAK_REWARD_COUNT,
  METAMORPH_ABSORB_HP,
  METAMORPH_ADAPT_HP,
  METAMORPH_DROP_BEACON,
  METAMORPH_HP,
  MIRAI_DEFENSE_MAX_BOTNETS,
  MIRAI_LEGION_DEFENSE_POLY_HP,
  MIRAI_LEGION_POLY_HP,
  MIRAI_OFFENSE_MAX_BOTNETS,
  MIRAI_POLY_PAYLOAD_DROP,
  NULL_FIELD_DMG_MULT,
  NULL_THREAD_DMG_DEBUFF_DUR,
  NULL_THREAD_HITS,
  PLASMA_RING_COUNT,
  PLASMA_RING_DMG,
  POLYMORPH_HP,
  POLYMORPH_MAX_BOTNETS,
  PULSAR_DROP_CHANCE,
  PULSAR_HP,
  PULSAR_JAM_DUR,
  RED_LASER_DRAIN_PER_SEC,
  POWERUP_MAX_ENERGY,
  SENTRY_DROP_FORCEFIELD,
  SENTRY_HP,
  SENTRY_SHIELD_HP,
  SOLO_POLY_PAYLOAD_DROP,
  SPOOF_DIVE_RATE_MULT,
  SPOOF_DIVE_SPEED_MULT,
  SPOOF_EARLY_BREAK_CHANCE,
  SPOOF_HP,
  SPOOF_START_WAVE,
  STANDARD_WAVES_PER_SECTOR,
  SUPER_CENTOID_HEAD_HP,
  SUPER_CENTOID_SEGMENTS,
  TRACTOR_MAX_PER_SECTOR,
  TRACTOR_POST_CHALLENGE_CHANCE,
  V1_ENFORCER_HP,
  WING_BLADES_DUAL_COUNT,
  WING_BLADES_DUAL_DMG,
  WING_BLADES_DUAL_USES,
  WING_BLADES_DUAL_USES_EACH,
  WING_BLADES_SOLO_DMG,
  WING_BLADES_SOLO_USES,
  WING_BLADES_SOLO_USES_EACH,
  WRAITH_DROP_CIPHER,
  WRAITH_DROP_RAZOR,
  WRAITH_HP,
  ZERO_DAY_BONUS_DMG_MULT,
  ZERO_DAY_BONUS_DUR,
  ZERO_DAY_VIRUS_DUR
} from './config.js';

const pct = (v) => `${Math.round(v * 100)}%`;
const LASER_DPS = (2.0 / FIRE_COOLDOWN).toFixed(1);
const LASER_SECS = Math.round(POWERUP_MAX_ENERGY / RED_LASER_DRAIN_PER_SEC);

export const SECTOR_ENTRIES = [
  {
    id: 'SEC_01',
    shortLabel: '01',
    title: 'SECTOR 01',
    subtitle: 'V1 ENFORCER PATROL',
    badge: `${STANDARD_WAVES_PER_SECTOR} WAVES`,
    accent: 'cyan',
    metaChips: [
      { text: `${STANDARD_WAVES_PER_SECTOR} WAVES`, cls: '' },
      { text: `SPOOF W${SPOOF_START_WAVE} • LANCER W${LANCER_START_WAVE}`, cls: 'emerald' },
      { text: 'NO CAPSULES YET', cls: 'gold' }
    ],
    enemies: [
      { id: 'DRONE', name: 'DRONE', sub: 'NORMAL • 1 HP', badgeCls: 'basic' },
      { id: 'INTERCEPTOR', name: 'INTERCEPTOR', sub: 'NORMAL • 1 HP', badgeCls: 'basic' },
      { id: 'SPOOF', name: 'SPOOF', sub: `W${SPOOF_START_WAVE}+ • ${SPOOF_HP} HP`, badgeCls: 'spoof' },
      { id: 'V1_ENFORCER', name: 'V1 ENFORCER', sub: `ADV • ${V1_ENFORCER_HP} HP`, badgeCls: 'commander' },
      { id: 'LANCER', name: 'LANCER', sub: `W${LANCER_START_WAVE}+ • ${LANCER_HP} HP`, badgeCls: 'lancer' }
    ],
    capsules: [],
    emptyCapsulesText: 'No power-up capsules drop in Sector 01 — capsules begin in Sector 02 Wave 3.',
    notes: [
      'Opens Wave 1 with 4 top-row V1 Enforcers over classic Phalanx, Chevron, Twin Flanks, Diamond & Arch formations.',
      `Wave ${SPOOF_START_WAVE} debuts SPOOF (${SPOOF_HP} HP, no shots — dives ${SPOOF_DIVE_SPEED_MULT}x faster and ${SPOOF_DIVE_RATE_MULT}x more often, mixes mid-swoop mirage snap-backs with low-altitude bottom U-turn scoops back up into formation, and has a ${pct(SPOOF_EARLY_BREAK_CHANCE)} early entry break-off) alongside the Mirage Sweep formation.`,
      `Wave ${LANCER_START_WAVE} debuts LANCER (${LANCER_HP} HP — fires twin plasma bolts straight down and conducts a stepped, swaying vertical lane descent) alongside the Lancer Spearhead formation.`,
      `V1 Enforcers attempt up to ${TRACTOR_MAX_PER_SECTOR} Tractor Beam abductions per sector — rescue your captured ship to unlock Dual Fighter!`
    ]
  },
  {
    id: 'SEC_02',
    shortLabel: '02',
    title: 'SECTOR 02',
    subtitle: 'FLUX DEBUT & FIRST DATA STREAM',
    badge: 'CH.01 AFTER',
    accent: 'cyan',
    metaChips: [
      { text: `WAVE ${ELITE_FLUX_START_WAVE}+ ELITE DEBUT`, cls: 'warn' },
      { text: `${pct(FLOATING_CAPSULE_CHANCE)} FLOATING CAPS`, cls: 'emerald' },
      { text: 'CH.01 DATA STREAM', cls: 'gold' }
    ],
    enemies: [
      { id: 'BOTNET', name: 'BOTNET', sub: `NORMAL • ${BOTNET_HP} HP`, badgeCls: 'payload' },
      { id: 'FLUX_ENFORCER', name: 'ELITE FLUX', sub: `W${ELITE_FLUX_START_WAVE}+ • ${ELITE_ENFORCER_HP} HP`, badgeCls: 'elite-cyan' },
      { id: 'ENFORCER_WING', name: 'ENFORCER WING', sub: 'DEPLOY • 1 HP', badgeCls: 'deploy' }
    ],
    capsules: [
      { id: 'CAPSULE_CYAN', name: 'HOMING MISSILES', capsuleName: 'CYAN CAPSULE', sub: `W${CYAN_POWERUP_START_WAVE}+ • 1x2 DMG`, badgeCls: 'elite-cyan' }
    ],
    notes: [
      `Waves 1–2 run classic V1 Enforcers; Wave ${ELITE_FLUX_START_WAVE} introduces 1 Elite Enforcer [Flux] (${pct(ELITE_ABDUCTION_CHANCE)}/wave Elite abduction roll) + Cyan Capsules, escalating to 2 Elites on Wave 4.`,
      `Floating capsules (${pct(FLOATING_CAPSULE_CHANCE)}/wave), 0.1% mob drops, Flux Threads (${FLUX_THREAD_SLOW_DUR}s slow, shatter after ${FLUX_THREAD_MAX_REFRACTIONS} refractions), and V1 Cyan Synergy (+30% enemy speed pulse) activate at Wave ${CYAN_POWERUP_START_WAVE}+.`,
      `Clearing Sector 02 launches Challenge 01 (CH.01 Data Stream) — after any Challenge, a V1 Enforcer has an ${pct(TRACTOR_POST_CHALLENGE_CHANCE)} abduction chance!`
    ]
  },
  {
    id: 'SEC_03',
    shortLabel: '03',
    title: 'SECTOR 03',
    subtitle: 'NULL THREADS & SOLO POLYMORPHS',
    badge: `${STANDARD_WAVES_PER_SECTOR} WAVES`,
    accent: 'red',
    metaChips: [
      { text: '1 -> 3 ELITES (W1-W4)', cls: 'warn' },
      { text: `${NULL_THREAD_HITS}-HIT NULL WALLS`, cls: 'warn' },
      { text: `${pct(SOLO_POLY_PAYLOAD_DROP)} ZERO-DAY DROP (EARLY!)`, cls: 'gold' }
    ],
    enemies: [
      { id: 'NULL_ENFORCER', name: 'ELITE NULL', sub: `ELITE • ${ELITE_ENFORCER_HP} HP`, badgeCls: 'elite-red' },
      { id: 'POLYMORPH', name: 'POLYMORPH', sub: `ELITE • ${POLYMORPH_HP} HP`, badgeCls: 'payload' }
    ],
    capsules: [
      { id: 'CAPSULE_RED', name: 'CONT. LASER', capsuleName: 'RED CAPSULE', sub: `~${LASER_DPS}/s • ${LASER_SECS}s`, badgeCls: 'elite-red' }
    ],
    notes: [
      `Wave 1 debuts Elite Enforcer [Null]; Waves 2–4 combine Flux & Null Elites (up to 3 Elites on Wave 4). Null Threads block shots and cut outgoing DMG by 20% for ${NULL_THREAD_DMG_DEBUFF_DUR}s (no stasis slow).`,
      `Unlocks 3 Breach Formations (Polymorph Nest, Botnet Pincer, Swarm Cell) showcasing Botnets & Solo Polymorphs (33% Laser resist; defeat Polymorph to release & restore infected Botnets)!`,
      'Continuous Laser deals 2x DPS to Normal tier & 1.5x to Flux Enforcers (0.5x vs Null Enforcers), refracts into 1.5x-speed bolts on Flux Threads, and unlocks V1 Red Synergy (+33% enemy HP pulse).'
    ]
  },
  {
    id: 'SEC_04',
    shortLabel: '04',
    title: 'SECTOR 04',
    subtitle: 'SERPENTS, BIT BUGS & BIT RENDER',
    badge: 'CH.02 AFTER',
    accent: 'purple',
    metaChips: [
      { text: '4 CENTOID • 1 BIT BUG FORM', cls: 'emerald' },
      { text: '75% LASER/ARC RES (BUGS)', cls: 'warn' },
      { text: `CH.0${CHALLENGE_ELITE_START}: EXTRA ROUNDS`, cls: 'gold' }
    ],
    enemies: [
      { id: 'CENTOID', name: 'CENTOID', sub: `${CENTOID_SEGMENTS} SEG • ${CENTOID_HEAD_HP} HP HEAD`, badgeCls: 'player' },
      { id: 'BIT_BUG', name: 'BIT BUG', sub: `ELITE • ${BIT_BUG_INIT_HP}→${BIT_BUG_CLONE_HP} HP`, badgeCls: 'cipher' }
    ],
    capsules: [
      { id: 'CAPSULE_PURPLE', name: 'ARC WAVE', capsuleName: 'PURPLE CAPSULE', sub: `${ARC_WAVE_DMG}x${ARC_WAVE_MAX} + ${CANNON_SHOT_DMG} CANNON`, badgeCls: 'deploy' },
      { id: 'CAPSULE_CIPHER', name: 'BIT RENDER', capsuleName: 'CIPHER CAPSULE', sub: `${BIT_RENDER_DMG} DMG X • ${BIT_RENDER_MAX_SHOTS} SHOTS`, badgeCls: 'cipher' }
    ],
    notes: [
      'Unlocks 4 dedicated Centoid Formations (Serpent Nest, Coil Wall, Gauntlet, Swarm Nexus), the Cipher Matrix Bit Bug Formation (cost-based swaps enabled), plus 0–3 mid-wave Centoids in non-Centoid waves.',
      `Bit Bugs (max ${BIT_BUG_MAX_INITIAL} at wave start, ${BIT_BUG_INIT_HP} HP initial) materialize directly from thin air instead of flying in, never shoot, and start walking across the grid right away — each independently counts down ${BIT_BUG_FIRST_SPLIT_MIN}–${BIT_BUG_FIRST_SPLIT_MAX}s before dividing 1→${BIT_BUG_SPLIT_COUNT} into blue/purple/red ${BIT_BUG_CLONE_HP}-HP digital grid crawlers. Every split has a ${pct(BIT_BUG_DOUBLE_SPLIT_CHANCE)} chance for 2 daughters to stay fertile instead of 1, each on an unsynchronized ${BIT_BUG_SPLIT_MIN}–${BIT_BUG_SPLIT_MAX}s timer (max ${BIT_BUG_MAX_DIVISIONS} gens, ${BIT_BUG_MAX_LINEAGE_ALIVE} living cap/lineage; ${pct(BIT_BUG_DEATH_SPLIT_CHANCE)} death-split with ${BIT_BUG_DEATH_SPLIT_IFRAMES}s spawn i-frames). Both forms resist Laser & Arc Wave/Cannon by 75%!`,
      `Clearing an entire Bit Bug lineage rolls ${pct(BIT_BUG_DROP_CIPHER)} Cipher Capsule (Bit Render: ${BIT_RENDER_FIRE_INTERVAL}s charge replacing regular bolts, ${BIT_RENDER_DMG}-dmg pixelated X-slash, 1.5x bolt speed) + rare ${pct(BIT_BUG_DROP_BEACON)} early Pulse Beacon!`,
      `Clearing Sector 04 triggers CH.0${CHALLENGE_ELITE_START}: adds 2x-HP Elite Raiders (${ELITE_ENFORCER_HP * 2} HP) and ${CHALLENGE_EXTRA_ROUND_START} Extra Tactical Rounds!`
    ]
  },
  {
    id: 'SEC_05',
    shortLabel: '05',
    title: 'SECTOR 05',
    subtitle: 'MIRAI LEGION, WRAITH & WING BLADES',
    badge: 'FIRST MASTER',
    accent: 'mirai',
    metaChips: [
      { text: '1 -> 4 ELITES (W1-W4)', cls: 'warn' },
      { text: '3 LEGION • 3 WRAITH FORMS', cls: 'emerald' },
      { text: 'FASTEST ELITE DEBUT', cls: 'gold' }
    ],
    enemies: [
      { id: 'WRAITH', name: 'WRAITH', sub: `ELITE • ${WRAITH_HP} HP`, badgeCls: 'razor' },
      { id: 'MIRAI_LEGION', name: 'MIRAI LEGION', sub: `${MIRAI_LEGION_POLY_HP}/${MIRAI_LEGION_DEFENSE_POLY_HP} HP MASTER`, badgeCls: 'mirai-legion' }
    ],
    capsules: [
      { id: 'CAPSULE_RAZOR', name: 'WING BLADES', capsuleName: 'RAZOR CAPSULE', sub: `${WING_BLADES_SOLO_USES}/${WING_BLADES_DUAL_USES} USES • NO TIMER`, badgeCls: 'razor' },
      { id: 'CAPSULE_PAYLOAD', name: 'ZERO-DAY', capsuleName: 'PAYLOAD CAPSULE', sub: `0 DMG • ${ZERO_DAY_BONUS_DMG_MULT}x (${ZERO_DAY_BONUS_DUR}s)`, badgeCls: 'payload' }
    ],
    notes: [
      `Unlocks 3 Wraith Formations (Blade Swarm, Razor Citadel, Dragonfly Nest) showcasing WRAITH (${WRAITH_HP} HP, fastest enemy in the Nexus) — throws 4 wing blades simultaneously or in a quick L↔R sweep (slowing to normal ship speed for 6s; blades block Homing Missiles), OR rotor-spins into 3 short-range stop-and-retarget melee blitzes that shred shields and deflect Plasma Rings.`,
      `Wraith drops ${pct(WRAITH_DROP_RAZOR)} Razor Capsule (WING BLADES: 2 wings/side, ${WING_BLADES_SOLO_USES_EACH} uses each [${WING_BLADES_SOLO_USES} total], no timer; Dual Fighter upgrades into ${WING_BLADES_DUAL_COUNT} clockwise SPINNING SWORDS dealing ${WING_BLADES_DUAL_DMG} dmg with ${WING_BLADES_DUAL_USES_EACH} uses each [${WING_BLADES_DUAL_USES} total], no timer — deflected hits ricochet back for 1 dmg, 1.5 dmg for Botnets, and 2 dmg for Metamorph snipers; counts as a shield against FATAL.ERR!) and ${pct(WRAITH_DROP_CIPHER)} Cipher Capsule.`,
      `First Master-tier entity! Unlocks 3 Mirai Legion Formations (Legion Spear, Legion Bastion, Twin Vector) plus mid-wave Legions in Offense (≤${MIRAI_OFFENSE_MAX_BOTNETS} Botnets) or Defense (≤${MIRAI_DEFENSE_MAX_BOTNETS} Botnets) swarms. Core kill rolls ${pct(MIRAI_POLY_PAYLOAD_DROP)} Zero-Day Payload (${ZERO_DAY_VIRUS_DUR}s infection + ${ZERO_DAY_BONUS_DUR}s ${ZERO_DAY_BONUS_DMG_MULT}x DMG).`
    ]
  },
  {
    id: 'SEC_06',
    shortLabel: '06',
    title: 'SECTOR 06',
    subtitle: 'MASTERS, SENTRIES & FORCEFIELD',
    badge: 'CH.03 AFTER',
    accent: 'forcefield',
    metaChips: [
      { text: 'MASTERS JOIN W2–W4', cls: 'warn' },
      { text: '3 SENTRY FORMATIONS', cls: 'emerald' },
      { text: `CH.0${CHALLENGE_MASTER_START}: GUARDED MASTERS`, cls: 'gold' }
    ],
    enemies: [
      { id: 'SENTRY', name: 'SENTRY', sub: `${SENTRY_HP} HP + ${SENTRY_SHIELD_HP} SHIELD`, badgeCls: 'sentry' },
      { id: 'MASTER_FLUX_ENFORCER', name: 'MASTER FLUX', sub: `MASTER • ${MASTER_ENFORCER_HP} HP`, badgeCls: 'elite-cyan' },
      { id: 'MASTER_NULL_ENFORCER', name: 'MASTER NULL', sub: `MASTER • ${MASTER_ENFORCER_HP} HP`, badgeCls: 'elite-red' }
    ],
    capsules: [
      { id: 'CAPSULE_FORCEFIELD', name: 'FORCEFIELD', capsuleName: 'FORCEFIELD CAPSULE', sub: `0 DMG • ${FORCEFIELD_MAX_HP} HP SHIELD`, badgeCls: 'forcefield' }
    ],
    notes: [
      `Master Flux & Null Enforcers (${MASTER_ENFORCER_HP} HP) enter Wave 2 (1 Master) through Wave 4 (2 Masters), with ${pct(MASTER_ABDUCTION_CHANCE)}/wave abductions & ${MASTER_STREAK_REWARD_COUNT}-kill streak reward capsules.`,
      `Unlocks 3 Sentry Formations (ByteShield Line, Aegis Chevron, Twin Gate) plus wave swap-ins (${pct(SENTRY_DROP_FORCEFIELD)} Forcefield drop), projecting ${SENTRY_SHIELD_HP}-HP ByteShields that stop Laser piercing, halt Arc Waves, block Lightning chains & bounce Plasma Rings.`,
      `Clearing Sector 06 unlocks CH.0${CHALLENGE_MASTER_START}: Guarded Master Enforcers & Specialist Extra Rounds (Tesla Surge, Serpent Stampede, Mirai Legion Siege)!`
    ]
  },
  {
    id: 'SEC_07',
    shortLabel: '07',
    title: 'SECTOR 07',
    subtitle: 'PULSARS, SUPER CENTOIDS & CLONES',
    badge: `${STANDARD_WAVES_PER_SECTOR} WAVES`,
    accent: 'yellow',
    metaChips: [
      { text: '4 PULSAR FORMATIONS', cls: 'gold' },
      { text: '50% LIGHTNING RESIST (PULSAR)', cls: 'warn' },
      { text: '2 NEW CAPSULES', cls: 'emerald' }
    ],
    enemies: [
      { id: 'PULSAR', name: 'PULSAR', sub: `ELITE • ${PULSAR_HP} HP`, badgeCls: 'commander' },
      { id: 'ALPHA_CENTOID', name: 'SUPER CENTOID', sub: `${SUPER_CENTOID_SEGMENTS} SEG • ${SUPER_CENTOID_HEAD_HP} HP`, badgeCls: 'deploy' }
    ],
    capsules: [
      { id: 'CAPSULE_YELLOW', name: 'CHAIN LIGHTNING', capsuleName: 'YELLOW CAPSULE', sub: `${CHAIN_LIGHTNING_DMG} DMG • ${CHAIN_LIGHTNING_CANNON_DMG} CANNON`, badgeCls: 'commander' },
      { id: 'CAPSULE_CLONE', name: 'FIGHTER CLONES', capsuleName: 'CLONE CAPSULE', sub: `3x (${CLONE_HP} HP • ${CLONE_DURATION}s)`, badgeCls: 'deploy' }
    ],
    notes: [
      `Unlocks 4 dedicated Pulsar Formations (Tesla Arc, Storm Battery, Diamond Coil, Twin Conduit) plus 0–5 mid-wave Pulsars & 0–4 Super Centoids.`,
      `Pulsars (${pct(PULSAR_DROP_CHANCE)} Chain Lightning drop) fire ${PULSAR_JAM_DUR}s fire-jamming electro balls, slow fire rate on death, resist Lightning by 50%, and cannot be chained.`,
      `Super Centoids (${SUPER_CENTOID_SEGMENTS} segments, ${ALPHA_CENTOID_SEG_HP} HP body, 90° corridors) drop Fighter Clones at ${pct(ALPHA_CENTOID_DROP_CHANCE)}!`
    ]
  },
  {
    id: 'SEC_08',
    shortLabel: '08',
    title: 'SECTOR 08',
    subtitle: 'CENTOPHAGE & PLASMA RINGS',
    badge: 'CH.04 AFTER',
    accent: 'plasma',
    metaChips: [
      { text: '5 CENTOPHAGE FORMATIONS', cls: 'emerald' },
      { text: 'DUAL MASTERS ON W3+', cls: 'warn' },
      { text: 'CH.04: 3 EXTRA ROUNDS', cls: 'gold' }
    ],
    enemies: [
      { id: 'CENTOPHAGE', name: 'CENTOPHAGE', sub: `${CENTOPHAGE_SEGMENTS}+ SEG • ${CENTOPHAGE_HEAD_HP} HP`, badgeCls: 'centophage' }
    ],
    capsules: [
      { id: 'CAPSULE_PLASMA', name: 'PLASMA RINGS', capsuleName: 'PLASMA CAPSULE', sub: `${PLASMA_RING_DMG} DMG/PASS (x${PLASMA_RING_COUNT})`, badgeCls: 'centophage' }
    ],
    notes: [
      `Unlocks 5 Centophage Formations (Feeding Grounds, Hive Ambush, Apex Gauntlet, Parasite Nexus, plus Phage Overflow on Wave 4 / Hard Mode) and mid-wave Centophages moving ${CENTOPHAGE_SPEED_MULT}x faster while devouring allies to grow.`,
      `Wave 3 now escalates to BOTH Master Flux & Master Null Enforcers simultaneously. Centophages drop Plasma Rings at ${pct(CENTOPHAGE_DROP_PLASMA)} (+7% Clones / +7% Lightning).`,
      'Clearing Sector 08 triggers CH.04 Overdrive: 3 Guarded Masters + 3 Extra Rounds including Predator Frenzy & Apex Nexus Gauntlet!'
    ]
  },
  {
    id: 'SEC_09',
    shortLabel: '09',
    title: 'SECTOR 09',
    subtitle: 'METAMORPH & PULSE BEACONS',
    badge: `${STANDARD_WAVES_PER_SECTOR} WAVES`,
    accent: 'beacon',
    metaChips: [
      { text: '2 METAMORPH FORMATIONS', cls: 'emerald' },
      { text: `2x BEACON VS METAMORPH`, cls: 'gold' },
      { text: 'SYNDICATE W4 POOLS', cls: 'warn' }
    ],
    enemies: [
      { id: 'METAMORPH', name: 'METAMORPH', sub: `MASTER • ${METAMORPH_HP} HP`, badgeCls: 'metamorph' }
    ],
    capsules: [
      { id: 'CAPSULE_BEACON', name: 'PULSE BEACON', capsuleName: 'PULSE BEACON CAPSULE', sub: `${BEACON_PULSE_DMG}/s • ${BEACON_METAMORPH_DMG_MULT}x META`, badgeCls: 'beacon' }
    ],
    notes: [
      `Unlocks 2 Metamorph Formations (Prism Crown, Sniper Citadel) plus adaptive ${METAMORPH_HP}-HP mid-wave Metamorphs (snipes every 1–6s with friendly-fire piercing).`,
      `At ${METAMORPH_ADAPT_HP} HP, Metamorph gains 75% resistance to your top power-up (never standard shots); at ${METAMORPH_ABSORB_HP} HP it downloads an Elite/Master's powers and regens 12 HP.`,
      `Pulse Beacons (${pct(METAMORPH_DROP_BEACON)} Metamorph drop; up to ${BEACON_MAX_ACTIVE} active for ${BEACON_DURATION}s) deal ${BEACON_METAMORPH_DMG_MULT}x damage to Metamorphs while charging up to a 3-HP Beacon Shield!`,
      'Wave 4 full formations also unlock all 5 Malware Syndicate Full Formations (Mirai Hive, Apex Citadel, Aegis Bastion, Vanguard Trap, Firewall Blitz).'
    ]
  },
  {
    id: 'SEC_10',
    shortLabel: '10+',
    title: 'SECTOR 10+',
    subtitle: 'GHOST PROCESS & FORCE QUIT',
    badge: 'FULL ROSTER',
    accent: 'ghost',
    metaChips: [
      { text: '4 GHOST • 1 BIT BUG FORM', cls: 'emerald' },
      { text: 'ALL MOBS & CAPSULES LIVE', cls: 'emerald' },
      { text: 'MAX 1 FATAL.ERR ACTIVE', cls: 'warn' },
      { text: `CH EVERY ${CHALLENGE_INTERVAL} SECTORS`, cls: 'gold' }
    ],
    enemies: [
      { id: 'GHOST_PROCESS', name: 'GHOST PROCESS', sub: `ELITE • ${GHOST_PROCESS_HP} / ${GHOST_FATAL_HP} HP`, badgeCls: 'ghost' }
    ],
    capsules: [
      { id: 'CAPSULE_PURGE', name: 'FORCE QUIT', capsuleName: 'PURGE CAPSULE', sub: `6–18 / ALL • ${FORCE_QUIT_DUR}s`, badgeCls: 'ghost' }
    ],
    notes: [
      `Unlocks 4 Ghost Formations (Ghost Protocol, Brood Feast, Spectral Vault & Dead Signal) plus the Swarm Lockdown Bit Bug Formation (Ghost secondary) — all Sector 10+ & Hard Mode with cost-based swaps enabled — completing the full SZARKK roster! Ghost Process (${GHOST_PROCESS_HP} HP) wraps off-screen from new edges (not re-entry) and fires 3x glitch fireballs (2 hits to kill: 1st hit burns gauge & marks you for ${GHOST_FIRE_AURA_DUR}s; a 2nd fireball or any Ghost/Fatal.ERR death explosion while marked kills you!). After ${GHOST_TRANSFORM_DELAY}s alive it morphs into Fatal.ERR (${GHOST_FATAL_HP} HP, max 1, no ranged shots, immune to Force Quit).`,
      `Fatal.ERR locks on (100%) ${GHOST_FATAL_FIRST_LOCK_MIN}–${GHOST_FATAL_FIRST_LOCK_MAX}s after morphing for ${GHOST_FATAL_LOCK_DUR}s at half speed, then enters a ${GHOST_FATAL_LOCK_COOLDOWN}s cooldown (+${GHOST_FATAL_REGEN_AMT} HP every ${GHOST_FATAL_REGEN_INTERVAL}s for ${GHOST_FATAL_REGEN_DUR}s) before retrying at ${pct(GHOST_FATAL_RELOCK_CHANCE)}. Contact wipes ALL shields (incl. Prism) or takes 2 lives if unshielded; death flame inflicts -50% pwr DMG (${GHOST_BLAST_DEBUFF_DUR}s, 1st form) or bursts +32% wider and lingers ${GHOST_FATAL_LINGER_MIN}–${GHOST_FATAL_LINGER_MAX}s inflicting ${GHOST_FATAL_BURN_DUR}s burning gauge lockout (2nd form).`,
      `Purge Capsule (${pct(GHOST_DROP_PURGE)} drop) toggles between Enemy Zone & Player Dodge Zone with no placement timer — tap Fire to lock a ${FORCE_QUIT_DUR}s purge that clears zone hazards and deletes random entities based on your lives (1: 6, 2: 10, 3: 14, 4: 18, 5: ALL — incl. split Bit Bugs, serpent segments & Mirai Legion Botnets; Fatal.ERR is immune! Free to fire while purging; works even while gauge is on fire!).`
    ]
  },
  {
    id: 'HARD',
    shortLabel: 'HARD',
    title: 'HARD MODE [H01+]',
    subtitle: 'FULL ROSTER & FIELD DEBUFFS',
    badge: `EFF. SEC 0${1 + HARD_MODE_SECTOR_OFFSET}+`,
    accent: 'hard',
    metaChips: [
      { text: `ALL SEC 01–${String(HARD_MODE_MAX_UNLOCK_SECTOR).padStart(2, '0')} UNLOCKED`, cls: 'warn' },
      { text: '5 MALWARE SYNDICATE FORMATIONS', cls: 'emerald' },
      { text: `${pct(HARD_FIELD_DEBUFF_CHANCE)} FIELD DEBUFFS`, cls: 'gold' }
    ],
    enemies: [],
    capsules: [],
    emptyRosterBanner: `ALL SECTOR 01–${String(HARD_MODE_MAX_UNLOCK_SECTOR).padStart(2, '0')} ENEMIES, FORMATIONS & CAPSULES ARE LIVE FROM H01 WAVE 1!`,
    notes: [
      'Opens with 3 animated Light Prisms granting 3 free random unlocked capsules before H01 starts, plus 1 guaranteed capsule on your first H01 Master kill.',
      `H01 runs full formations every wave at Sector 0${1 + HARD_MODE_SECTOR_OFFSET}+ intensity (including both Bit Bug Formations [Cipher Matrix & Swarm Lockdown] and all 4 Ghost Formations with swaps enabled, plus all 5 choreographed Malware Syndicate Full Formations: Mirai Hive, Apex Citadel, Aegis Bastion, Vanguard Trap & Firewall Blitz).`,
      `Surviving Elite & Master Enforcers returning from dives roll ${pct(HARD_FIELD_DEBUFF_CHANCE)} for a ${HARD_FIELD_DEBUFF_DUR}s Flux Field (1.5x slow) or Null Field (${NULL_FIELD_DMG_MULT}x DMG). Challenges begin at CH.0${1 + HARD_MODE_CHALLENGE_OFFSET}+ — shooting down 100% of enemies across ALL rounds of a Hard Mode Challenge (main Data Stream + every Extra Round) awards a Dual Fighter!`
    ]
  }
];
