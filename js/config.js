/* =========================================================================
   SZARKK — CONSTANTS, LOGICAL PLAYFIELD, COMBAT TUNING & NEXUS ARCHIVE
   ========================================================================= */

export const GAME_VERSION = 'Alpha Test 0.2.22';
export const LOGICAL_W = 480;
export const LOGICAL_H = 640;

// Player free 2D movement arena (bottom 2/5ths of playable field — Touhou-style dodging)
export const PLAYER_MIN_Y = Math.round(LOGICAL_H * 0.60); // 384 (top edge of bottom 2/5ths)
export const PLAYER_MAX_Y = LOGICAL_H - 28;               // 612
export const PLAYER_DEFAULT_Y = LOGICAL_H - 54;           // 586

export const STANDARD_WAVES_PER_SECTOR = 4;     // 4 silent waves per standard sector
export const ELITE_FLUX_START_SECTOR = 2;       // Elite Enforcer [Flux] debuts at Sec 02 Wave 3/4
export const ELITE_FLUX_START_WAVE = 3;
export const ELITE_START_SECTOR = 2;            // Earliest sector any Elite Enforcer can appear
export const ELITE_NULL_START_SECTOR = 3;       // Elite Enforcer [Null] debuts at Sector 03
export const V1_ENFORCER_HP = 3;                // Advanced Tier: V1 Enforcers take 3 hits
export const V1_SYNERGY_RADIUS = 115;           // Proximity (~1 fighter apart) to Flux/Null Enforcer
export const V1_BUFF_AOE_RADIUS = 130;          // Small AOE enemy buff radius when color-shifted V1 dies
export const ELITE_ENFORCER_HP = 6;             // Elite Enforcers take 6 hits (12 in Challenge 2+ Raiders)
export const MASTER_START_SECTOR = 6;           // Master Enforcers appear at Sector 06+ alongside Elites
export const MASTER_ENFORCER_HP = 18;           // Master Enforcers take 18 hits
export const MASTER_DIVE_VOLLEY_CAP = 3;        // Max 3 diving triple-bullet volleys shared across all concurrently diving Master Enforcers
export const MASTER_STREAK_REWARD_COUNT = 10;   // Kill 10 Master Flux or Null without dying -> glowing reward capsule
export const ELITE_ABDUCTION_CHANCE = 0.10;     // 10% chance per wave for 1 Elite Enforcer to abduct
export const MASTER_ABDUCTION_CHANCE = 0.10;    // 10% chance per wave for 1 present Master Enforcer to abduct (waits post-respawn if another abducts)
export const PRISM_SHIELD_HP = 3;               // Light Prism Aura Shield: 3 HP independently per fighter (Clone-style i-frames + pilot blink on break)
export const PRISM_SHIELD_IFRAMES = 0.32;       // Brief per-fighter hit invulnerability so multi-frame hits don't shred all 3 HP at once
export const HARD_FIELD_DEBUFF_CHANCE = 0.50;   // Hard Mode: 50% chance when surviving Master/Elite re-enters
export const HARD_FIELD_DEBUFF_DUR = 4.0;       // 4.0s Flux / Null Field CRT debuff duration
export const NULL_FIELD_DMG_MULT = 0.33;        // Null Field reduces player damage to 0.33x
export const HARD_FIELD_MIN_POWERUPS = 0;       // Active power-ups required for the Field roll
export const HARD_FIELD_ELITES_TRIGGER = true;  // Elite Flux/Null Enforcers (not just Masters) can trigger the Field
export const CHALLENGE_INTERVAL = 2;            // Bonus Challenge stage after every 2nd standard sector (Sec 02->CH.01, Sec 04->CH.02, Sec 06->CH.03...)
export const CHALLENGE_ELITE_START = 2;         // Starting at Challenge 2 (after Sec 04), 2x HP Elite Raiders spawn
export const CHALLENGE_EXTRA_ROUND_START = 2;   // Starting at Challenge 2+, 2 extra tactical rounds spawn
export const CHALLENGE_MASTER_START = 3;        // Starting at Challenge 3 (after Sec 06), guarded Master Enforcers spawn
export const CHALLENGE_CENTOID_TIME_LIMIT = 20.0; // Challenge Extra Rounds: surviving Centoids/Super Centoids/Centophages escape after 20s!
export const HARD_MODE_SECTOR_OFFSET = 5;       // Hard Mode starts at Sec 06+ intensity (H01 = eff. Sec 06, full waves & Masters live)
export const HARD_MODE_CHALLENGE_OFFSET = 2;    // Hard Mode H-CH.01 starts at Challenge 3+ (Guarded Masters + Extra Rounds)

// MILESTONE 2 ENEMY CONSTANTS (Centoid, Super Centoid, Master Centophage, Pulsar & Cost-Based Swaps)
export const CENTOID_START_SECTOR = 4;          // Advanced Tier: Centoids appear Sec 04+
export const CENTOID_SEGMENTS = 8;              // 8 segments make up a Centoid
export const CENTOID_HEAD_HP = 4;               // Centoid Head = 4 HP (body segments = 1 HP)
export const CENTOID_MAX_SPLITS = 2;            // Max 2 living centoids split from 1 original
export const CENTOID_ARC_DMG_MULT = 0.5;        // All Centoids take 50% damage from Arc Wave + Arc Cannon
export const ALPHA_CENTOID_START_SECTOR = 7;    // Elite Tier: Super Centoids appear Sec 07+
export const SUPER_CENTOID_SEGMENTS = 10;       // Super Centoids get 10 segments!
export const SUPER_CENTOID_HEAD_HP = 6;         // Super Centoid Head = 6 HP
export const ALPHA_CENTOID_SEG_HP = 2;          // Super Centoid body segments = 2 HP (headshot deletes entire chain!)
export const ALPHA_CENTOID_DROP_CHANCE = 0.20;  // 20% chance to drop Fighter Clones capsule
export const CENTOPHAGE_START_SECTOR = 8;       // Master Tier: Centophage ONLY appears Sector 08+!
export const CENTOPHAGE_SEGMENTS = 6;           // Centophage starts with 6 segments
export const CENTOPHAGE_HEAD_HP = 8;            // Centophage Head = 8 HP
export const CENTOPHAGE_SEG_HP = 3;             // Centophage body segments = 3 HP
export const CENTOPHAGE_SPEED_MULT = 1.8;       // 1.8x faster than Centoids & Super Centoids!
export const CENTOPHAGE_CHECK_INTERVAL = 2.0;   // Every 2.0s rolls 80% chance to hunt a non-centoid entity
export const CENTOPHAGE_CHASE_CHANCE = 0.80;    // 80% chase roll; on fail -> 6.0s cooldown
export const CENTOPHAGE_FAIL_COOLDOWN = 6.0;    // 6.0s cooldown when 80% chase roll misses
export const CENTOPHAGE_MAX_SEGMENTS = 24;      // Safety segment cap for marathon fights
export const CENTOPHAGE_DROP_CLONE = 0.07;      // Independent 7% drop: Fighter Clones
export const CENTOPHAGE_DROP_LIGHTNING = 0.07;  // Independent 7% drop: Chain Lightning
export const CENTOPHAGE_DROP_PLASMA = 0.25;     // Independent 25% drop: Plasma Rings!
export const CENTOPHAGE_DROP_CHANCE = 0.25;     // Legacy alias
export const PULSAR_START_SECTOR = 7;           // Elite Tier: Pulsars appear Sec 07+
export const PULSAR_HP = 6;                     // 6 HP yellow elite-sized fighter
export const PULSAR_FIRE_INTERVAL = 3.0;        // Leaf-falling electro ball every 3.0s
export const PULSAR_JAM_DUR = 2.0;              // Electro ball jams firing for 2.0s (no damage!)
export const PULSAR_SPARK_SLOW_DUR = 4.0;       // Death sparks slow fire rate 2x for 4.0s (no damage!)
export const PULSAR_DROP_CHANCE = 0.10;         // 10% chance to drop Chain Lightning capsule ONLY
export const PULSAR_LIGHTNING_DMG_MULT = 0.5;   // Pulsars take 50% damage from Chain Lightning + Lightning Cannon & cannot be chained
export const COST_SWAP_CHANCE = 0.05;           // 5% chance per mob per wave (strictly +-1 tier!)

// MIRAI FAMILY CONSTANTS (Botnet Sec 02, Polymorph Sec 03, Mirai Legion Sec 05)
export const BOTNET_START_SECTOR = 2;           // Normal Tier: Solo Botnets appear Sec 02+ (Challenges & non-full waves)
export const BOTNET_HP = 3;                     // 3 HP Drone-sized blitz unit
export const BOTNET_BLITZ_SPEED = 460;          // Same speed as Plasma Rings (PLASMA_RING_SPEED = 460), no homing!
export const BOTNET_LOCK_DUR = 0.52;            // Crisp lock-on telegraph before straight blitz
export const BOTNET_POST_ENTRY_MIN_DELAY = 2.0; // Solo Botnets wait 2-4s after flying into formation (entry & re-entry)
export const BOTNET_POST_ENTRY_MAX_DELAY = 4.0;
export const BOTNET_CHALLENGE_REJOIN_DUR = 6.0; // Challenge Botnets rejoin after blitz wrap on a 6s timer
export const CHALLENGE_MIRAI_SWAP_CHANCE = 0.02;// 2% swap-in chance for solo Botnets & solo Polymorphs in Challenges (Normal & Hard)
export const CHALLENGE_BOTNET_BLITZ_MIN = 1.0;  // Challenge Botnets take turns blitzing every 1-3 seconds (never all at once!)
export const CHALLENGE_BOTNET_BLITZ_MAX = 3.0;
export const POLYMORPH_START_SECTOR = 3;        // Elite Tier: Solo Polymorphs appear Sec 03+ (normal waves, full formations & 2% Challenge swaps)
export const POLYMORPH_HP = 6;                  // 6 HP Master-Enforcer-sized elite engine
export const POLYMORPH_MAX_BOTNETS = 5;         // Solo Polymorph grabs up to 5 eligible entities at once
export const POLYMORPH_BOTNET_FIRE_INTERVAL = 0.6; // Solo Polymorph fires one Botnet at a time every 0.6s
export const POLYMORPH_FORMATION_INFECT_DELAY = 2.0; // Exact 2.0s delay after flying into formation before infecting 5 entities
export const POLYMORPH_SPAWN_INFECT_MIN_DELAY = 2.0; // Legacy alias
export const POLYMORPH_SPAWN_INFECT_MAX_DELAY = 2.0; // Legacy alias
export const POLYMORPH_EMPTY_DIVE_DELAY = 6.0;  // Both individual & Mirai Legion Polymorphs dive like regular ships if nothing to grab for 6s
export const SOLO_POLY_PAYLOAD_DROP = 0.10;     // Solo Polymorphs drop Zero-Day Payload Capsule at 10% chance!
export const MIRAI_LEGION_START_SECTOR = 5;     // Master Tier: Mirai Legion (Polymorph + Botnet mini-formation) Sec 05+

// SECTOR 6 SENTRY & FORCEFIELD CONSTANTS
export const SENTRY_START_SECTOR = 6;           // Elite Tier: Sentry debuts in Sector 06+ (and Hard Mode!)
export const SENTRY_HP = 4;                     // 4 HP armored hull behind its ByteShield
export const SENTRY_SHIELD_HP = 20;             // 20 HP curved Materialized ByteShield (wider than Master Enforcers)
export const SENTRY_SHIELD_HALF_W = 37;         // 74px full width (wider than ~52px Master Enforcer)
export const SENTRY_SHIELD_MAT_DUR = 0.40;      // 0.40s materialize animation (center panel -> flanks)
export const SENTRY_SHIELD_DEMAT_DUR = 0.35;    // 0.35s dematerialize animation before firing
export const SENTRY_FIRE_CHECK_INTERVAL = 5.0;  // Every 5.0s rolls 50% chance to drop shield & fire 3-shot burst
export const SENTRY_FIRE_CHANCE = 0.50;         // 50% chance per 5.0s interval
export const SENTRY_BURST_COUNT = 3;            // 3 consecutive shots
export const SENTRY_BURST_INTERVAL = 0.30;      // 0.30s interval between burst shots
export const SENTRY_DROP_FORCEFIELD = 0.10;     // 10% Forcefield Capsule
export const SENTRY_DROP_PURPLE = 0.01;         // 1% Arc Wave Capsule
export const SENTRY_DROP_PLASMA = 0.01;         // 1% Plasma Rings Capsule

export const FORCEFIELD_POWERUP_START_SECTOR = 6; // Forcefield Capsule unlocks Sector 06+ & joins Light Prism pool!
export const FORCEFIELD_MAX_HP = 8;               // 8 uses (HP) personal Aurex Forcefield
export const FORCEFIELD_MAT_DUR = 0.20;           // Quick 0.20s auto-materialize when not shooting
export const FORCEFIELD_DEMAT_DUR = 0.18;         // Quick 0.18s dematerialize before firing (must finish before shots fire!)
export const FORCEFIELD_IFRAMES = 0.35;           // Brief per-hit i-frames so overlapping impacts don't shred multiple HP at once

// SECTOR 9 METAMORPH & PULSE BEACON CONSTANTS
export const METAMORPH_START_SECTOR = 9;        // Master Tier: Metamorph debuts in Sector 09+ (and Hard Mode!)
export const METAMORPH_HP = 36;                 // 36 HP adaptive Master core (same size as Polymorph)
export const METAMORPH_ADAPT_HP = 24;           // At <= 24 HP, gains 75% resistance to highest-damage power-up
export const METAMORPH_RESIST_MULT = 0.25;      // 75% resistance -> takes 25% damage from adapted power-up
export const METAMORPH_ABSORB_HP = 12;          // At <= 12 HP, absorbs random Elite/Master + regenerates 12 HP
export const METAMORPH_REGEN_TOTAL = 12;        // Regenerates 12 HP total (1 HP every 0.5s over 6.0s)
export const METAMORPH_REGEN_INTERVAL = 0.5;    // +1 HP every 0.5s
export const METAMORPH_FIRE_MIN_INTERVAL = 1.0; // Surprise sniper fire interval min (1.0s)
export const METAMORPH_FIRE_MAX_INTERVAL = 6.0; // Surprise sniper fire interval max (6.0s)
export const METAMORPH_FIRE_INTERVAL = 3.0;     // Legacy alias
export const METAMORPH_SNIPER_TELEGRAPH = 0.24; // Brief laser-sightline flash before sniper shot
export const METAMORPH_SNIPER_HOMING_DUR = 0.72;// Active gentle homing window (stops once past player)
export const METAMORPH_SNIPER_TURN_RATE = 0.66; // Halved again (0.66 rad/s — subtle dodgeable curve!)
export const METAMORPH_SNIPER_ALLY_DMG = 0.5;   // Rips through allies & shields for 0.5 friendly-fire dmg
export const METAMORPH_SNIPER_NULL_THREAD_DMG = 1; // Rips through Null Threads dealing 1 dmg (ignores Flux Threads)
export const METAMORPH_BULLET_SPEED = Math.round(BOTNET_BLITZ_SPEED * 1.5 * 1.2); // 828 px/s (+20% faster!)
export const METAMORPH_DROP_BEACON = 0.30;      // 30% Pulse Beacon Capsule
export const METAMORPH_DROP_PAYLOAD = 0.10;     // 10% Zero-Day Payload Capsule
export const METAMORPH_DROP_PLASMA = 0.04;      // 4% Plasma Rings Capsule
export const METAMORPH_DROP_PURPLE = 0.02;      // 2% Arc Wave Capsule

export const BEACON_POWERUP_START_SECTOR = 9;   // Pulse Beacon Capsule unlocks Sector 09+ & joins Light Prism pool!
export const BEACON_DURATION = 16.0;            // 16.0s active duration once placed (pauses between waves/banners)
export const BEACON_MAX_ACTIVE = 2;             // Up to 2 deployed Pulse Beacons can exist at the same time
export const BEACON_PULSE_INTERVAL = 1.0;       // Pulses once every 1.0 second
export const BEACON_PULSE_RADIUS = 116;         // Expanding pulse blast & shield radius (~3 fighter widths)
export const BEACON_PULSE_DMG = 1.0;            // 1 damage to enemies per pulse
export const BEACON_METAMORPH_DMG_MULT = 2.0;   // Pulse Beacon deals 2x damage to Metamorphs!
export const BEACON_SHIELD_MAX_HP = 3;          // +1 HP shield on 1st pulse then every 2 pulses (max 3 HP)
export const BEACON_SHIELD_PULSE_STRIDE = 2;    // Shield granted on Pulse 1, 3, 5, 7, 9, 11... (once every 2 pulses starting on pulse 1)
export const BEACON_SHIELD_POST_DUR = 16.0;     // Beacon shield lasts 16.0s after the last deployed Beacon disappears
export const BEACON_SHIELD_IFRAMES = 0.35;      // Brief per-hit shield i-frames so overlapping hits don't shred all 3 HP
export const BEACON_ORB_SPEED = 780;            // Quick vertical sweep speed to top of map & back to player while aiming!

// SECTOR 4 BIT BUG & CIPHER CAPSULE (BIT RENDER) CONSTANTS
export const BIT_BUG_START_SECTOR = 4;          // Elite Tier: Bit Bugs debut Sector 04+ (and Hard Mode!)
export const BIT_BUG_INIT_HP = 9;               // 9 HP initially (prevents early wave spawn-camping while staying snipeable)
export const BIT_BUG_CLONE_HP = 2;              // 2 HP after cell division (blue / purple / red palette!)
export const BIT_BUG_MAX_INITIAL = 3;           // Max 3 initial Bit Bugs at wave start
export const BIT_BUG_FIRST_SPLIT_MIN = 3.0;     // Does not split in formation until the 3.0–6.0s mark (independent per bug)
export const BIT_BUG_FIRST_SPLIT_MAX = 6.0;     // Upper bound of initial formation split delay (3–6s)
export const BIT_BUG_FIRST_SPLIT_DELAY = 3.0;   // Base alias (min formation split delay)
export const BIT_BUG_SPLIT_MIN = 1.0;           // Unsynchronized clone division timer min (1.0–10.0s)
export const BIT_BUG_SPLIT_MAX = 10.0;          // Unsynchronized clone division timer max (1.0–10.0s)
export const BIT_BUG_SPLIT_INTERVAL = 4.0;      // Legacy alias
export const BIT_BUG_SPLIT_ANIM_DUR = 0.52;     // Smooth mitosis stretch-and-bud animation before spawning 4
export const BIT_BUG_SPLIT_COUNT = 4;           // Multiplies into 4 daughter bugs
export const BIT_BUG_DOUBLE_SPLIT_CHANCE = 0.10;// 10% chance per division for 2 daughters to stay fertile instead of 1
export const BIT_BUG_MAX_DIVISIONS = 4;         // Max 4 split generations per lineage (1 initial + 3 clone splits)
export const BIT_BUG_MAX_LINEAGE_ALIVE = 36;    // Safe per-lineage living cap so 50% double-branching stays silky smooth
export const BIT_BUG_DEATH_SPLIT_CHANCE = 0.50; // 50% chance for a fertile Bit Bug to split 1->4 when defeated
export const BIT_BUG_DEATH_SPLIT_IFRAMES = 1.0; // 1.0s invincibility frames on death-split offspring so they aren't spawn-killed
export const BIT_BUG_MAT_START_U = 0.45;        // Normalized entry pathT when thin-air materialization begins
export const BIT_BUG_GRID_SPEED = 48;           // Slow digital Grid Bug crawler glide speed
export const BIT_BUG_RESIST_MULT = 0.25;        // 75% resistant to Continuous Laser & Arc Wave (incl. Arc Cannon)
export const BIT_BUG_DROP_CIPHER = 0.10;        // 10% Cipher Capsule (rolls once per lineage when cleared!)
export const BIT_BUG_DROP_BEACON = 0.01;        // 1% Pulse Beacon (rare early drop, rolls once per lineage!)
export const CIPHER_POWERUP_START_SECTOR = 4;   // Cipher Capsule (Bit Render) unlocks Sector 04+
export const BIT_RENDER_MAX_SHOTS = 20;         // 20 conserved X-cross shots per gauge (solo)
export const BIT_RENDER_DUAL_MAX_SHOTS = 26;    // 26 conserved X-cross shots when collected/activated as Dual Fighter (never dropped to 20 if a fighter dies!)
export const BIT_RENDER_SHOT_COST = 100 / 20;   // 5 energy per shot (Dual Fighter grants 26 * 5 = 130 energy)
export const BIT_RENDER_FIRE_INTERVAL = 1.0;    // 1.0s cooldown cadence for X-cross shot (solo)
export const BIT_RENDER_DUAL_FIRE_INTERVAL = 0.25; // 0.25s rapid cadence while Dual Fighter is active!
export const BIT_RENDER_DMG = 8.0;              // 8.0 damage per hit & X-slash AoE
export const BIT_RENDER_SPEED_MULT = 1.5;       // 1.5x faster than regular Aurex shots (760 * 1.5 = 1140 px/s)
export const BIT_RENDER_BASE_DIAMETER = 156;    // Matches Chain Lightning Cannon AoE diameter (78 * 2 = 156px)
export const BIT_RENDER_LEN_MIN = 0.90;         // Each slash random length: 10% shorter (0.90x)...
export const BIT_RENDER_LEN_MAX = 1.30;         // ...to 30% longer (1.30x) than Lightning Cannon AoE diameter

// SECTOR 10 GHOST PROCESS (FATAL.ERR) & PURGE CAPSULE (FORCE QUIT) CONSTANTS
export const GHOST_PROCESS_START_SECTOR = 10;   // Elite Tier: Ghost Process debuts Sector 10+ (and Hard Mode!)
export const GHOST_PROCESS_HP = 4;              // 1st Form (Ghost Process): 4 HP floating glitch skull
export const GHOST_FATAL_HP = 40;               // 2nd Form (Fatal.ERR): 40 HP distorted horror skull
export const GHOST_TRANSFORM_DELAY = 6.0;       // Transforms into Fatal.ERR if alive 6.0s (max 1 on field at a time!)
export const GHOST_TRANSFORM_ANIM = 0.65;       // Distorted morph sequence duration into Fatal.ERR
export const GHOST_MOVE_SPEED = 112;            // Matches Pulsar electro ball travel speed (~112 px/s)
export const GHOST_FATAL_FIRST_LOCK_MIN = 2.0;  // 100% initial lock-on 2.0–4.0s after turning into Fatal.ERR
export const GHOST_FATAL_FIRST_LOCK_MAX = 4.0;
export const GHOST_FATAL_CHASE_DELAY = 2.0;     // Base alias (min initial lock-on delay)
export const GHOST_FATAL_LOCK_DUR = 16.0;       // Lock-on pursuit lasts 16.0s
export const GHOST_FATAL_LOCK_SPEED_MULT = 0.5; // Movement speed halved (56 px/s) while locked on
export const GHOST_FATAL_LOCK_COOLDOWN = 6.0;   // 6.0s cooldown between lock-on attempts
export const GHOST_FATAL_RELOCK_CHANCE = 0.50;  // 50% chance to lock on again after cooldown
export const GHOST_FATAL_REGEN_DUR = 3.0;       // Regenerates during first 3.0s of cooldown
export const GHOST_FATAL_REGEN_INTERVAL = 0.25; // +0.25 HP every 0.25s (12 ticks = +3.0 HP total)
export const GHOST_FATAL_REGEN_AMT = 0.25;
export const GHOST_FIRE_MIN_INTERVAL = 2.4;     // 1st Form fireball cadence min (2nd Form has NO ranged attacks!)
export const GHOST_FIRE_MAX_INTERVAL = 3.4;     // 1st Form fireball cadence max
export const GHOST_FIREBALL_SPEED = 235;        // Floating glitch fireball speed
export const GHOST_FIREBALL_RADIUS = 13;        // 3x bigger than regular enemy bullets (~4.2px -> 13px)
export const GHOST_FIRE_AURA_DUR = 10.0;        // 1st fireball hit burns gauge + marks player with burning aura for 10.0s
export const GHOST_WRAP_PAUSE = 0.34;           // Brief offscreen glitch phase before reappearing from another edge
export const GHOST_BLAST_RADIUS = 78;           // Same AoE radius as Lightning Cannon (78px)
export const GHOST_BLAST_PWR_DMG_MULT = 0.50;   // -50% power-up damage when caught in 1st Form glitch flame
export const GHOST_BLAST_DEBUFF_DUR = 8.0;      // 8.0s power-up damage reduction duration
export const GHOST_FATAL_BLAST_RADIUS = Math.round(78 * 1.20 * 1.10); // 103px (+10% over previous 94px, +32% larger than 1st form 78px!)
export const GHOST_FATAL_LINGER_MIN = 2.0;        // Additional min seconds Fatal.ERR glitch flame lingers after detonation
export const GHOST_FATAL_LINGER_MAX = 6.0;        // Additional max seconds Fatal.ERR glitch flame lingers after detonation
export const GHOST_FATAL_BURN_DUR = 8.0;        // 8.0s burning glitch gauge disabling power-ups (except Force Quit / Purge!)
export const GHOST_DROP_PURGE = 0.10;           // 10% Purge Capsule drop chance
export const PURGE_POWERUP_START_SECTOR = 10;   // Purge Capsule (Force Quit) unlocks Sector 10+
export const FORCE_QUIT_TOGGLE_INTERVAL = 1.0;  // 1.0s alternation between Enemy Zone & Player Dodge Zone
export const FORCE_QUIT_DUR = 4.0;              // Random staggered purge across 4.0s window (player can fire while purging!)
export const FORCE_QUIT_LIMIT_BY_LIVES = {      // Random purgeable entity cap by current lives (5+ lives = ALL)
  1: 6,
  2: 10,
  3: 14,
  4: 18
};
export function getForceQuitEntityLimit(lives) {
  const n = Math.floor(Number.isFinite(lives) ? lives : 3);
  if (n >= 5) return Infinity;
  if (n <= 1) return FORCE_QUIT_LIMIT_BY_LIVES[1];
  return FORCE_QUIT_LIMIT_BY_LIVES[n] ?? FORCE_QUIT_LIMIT_BY_LIVES[3];
}

export const MIRAI_LASER_DMG_MULT = 0.67;       // 33% damage resistance vs Continuous Laser for Mirai Legion Poly/Botnets & Solo Polymorphs
export const MIRAI_LEGION_POLY_HP = 20;         // Mirai Legion [Offense] Polymorph has 20 HP; killing it destroys its Botnets too!
export const MIRAI_LEGION_DEFENSE_POLY_HP = 32; // Mirai Legion [Defense] Polymorph has 32 HP; killing it destroys its Botnets too!
export const MIRAI_LEGION_OFFENSE_BOTNET_HP = 4; // Mirai Legion [Offense] Botnets have 4 HP in formation (1-shot while launched!)
export const MIRAI_LEGION_DEFENSE_BOTNET_HP = 6; // Mirai Legion [Defense] Botnets have 6 HP
export const MIRAI_LEGION_REPLACE_DELAY = 3.0;  // 3.0s after a Legion Botnet is defeated, Legion can infect eligible entities to replace it
export const MIRAI_LEGION_MAX_REPLACEMENTS = 4; // Max 4 total defeated-Botnet replacement infections per Mirai Legion
export const MIRAI_LEGION_EMERGENCY_HP_RATIO = 1 / 3; // At <= 33% Polymorph HP, remaining Botnets rapidly shift frontward to shield the core!
export const MIRAI_LEGION_BLITZ_SPEED_MULT = 1.2; // Mirai Legion Botnets blitz 20% faster than solo Botnets (Offense 552 / Defense 276 px/s)
export const MIRAI_LEGION_TRIPLE_VOLLEY_CHANCE = 0.40; // 40% chance on a Legion attack to throw a 3-Botnet triple spread (otherwise 1 dead-on shot)
export const MIRAI_DEFENSE_BLITZ_SPEED_MULT = 0.5; // Defense Mirai Legion launches Botnets at half the blitz speed of Offense (276 px/s)
export const MIRAI_DEFENSE_ENTRY_FIRE_DELAY = 3.0; // 3.0s grace delay after Defense Mirai Legion flies into formation before firing
export const MIRAI_DEFENSE_ATTACK_MIN = 4.58;      // Defense attack interval min (2.75 / 0.60 -> 40% slower attack speed!)
export const MIRAI_DEFENSE_ATTACK_MAX = 6.00;      // Defense attack interval max (3.60 / 0.60 -> 40% slower attack speed!)
export const MIRAI_OFFENSE_SWARM_AFTER_ATTACKS = 3;// Offense Legion rolls rapid all-Botnet barrage after every 3 normal attacks
export const MIRAI_OFFENSE_SWARM_CHANCE = 0.40;    // 40% chance to trigger rapid all-Botnet barrage
export const MIRAI_OFFENSE_SWARM_INTERVAL = 0.24;  // Rapid sequential re-targeted launch cadence (0.24s per Botnet)
export const MIRAI_OFFENSE_SWARM_LOCK_DUR = 0.34;  // Snappier lock telegraph during rapid barrage (fresh aim per launch!)
export const MIRAI_OFFENSE_MAX_BOTNETS = 9;     // Offensive Mirai Legions: max 9 Botnets (faster blitz launches; 1-shot when launched!)
export const MIRAI_DEFENSE_MAX_BOTNETS = 15;    // Defensive Mirai Legions: max 15 Botnets (defensive shield formations)
export const MIRAI_POLY_PAYLOAD_DROP = 0.25;    // Typical Master rate (25%) for Payload Capsule from Legion Polymorph ONLY
export const MIRAI_BOTNET_DROP_CHANCE = 0;      // 0% — Mirai Legion Botnets do not drop power-ups (Solo Botnets keep standard 0.1% drop)

// POWER-UP CAP & ZERO-DAY PAYLOAD CONSTANTS
export const MAX_ACTIVE_POWERUPS = 6;           // Max 6 active power-ups; 7th shifts oldest into paused standby!
export const MAX_READY_SLOTS = 6;               // Max 6 distinct Ready activation button slots shown; extras wait in hidden queue!
export const PAYLOAD_POWERUP_START_SECTOR = 5;  // Payload Capsule (Zero-Day) drops from Mirai Legion Polymorphs (Sec 05+)
export const ZERO_DAY_CHARGE_DUR = 3.0;         // 3.0s charge (cannot fire while charging!), then auto-fires
export const ZERO_DAY_SHOT_SPEED = 680;         // Fast upward Zero-Day payload bolt
export const ZERO_DAY_AOE_RADIUS = 56;          // Same AoE radius as Electro Ball Cannon (56px) — glitch explosion AoE!
export const ZERO_DAY_DEATH_AOE_RADIUS = 64;    // Infected enemy defeated by player explodes in a glitch AoE that spreads infection
export const ZERO_DAY_VIRUS_DUR = 8.0;          // Each infected enemy stays infected for 8.0s (Centoids move 2x slower!)
export const ZERO_DAY_BONUS_DUR = 16.0;         // 16.0s Aurex 1.5x damage bonus (activates on hit; wasted if missed!)
export const ZERO_DAY_BONUS_DMG_MULT = 1.5;     // 1.5x damage to infected enemies across ALL active power-ups & shots
export const ZERO_DAY_MAX_INFECTED = 10;        // Max 10 infected entities active at once (no tier limit!)
export const ZERO_DAY_BULLET_INFECT_CHANCE = 0.05; // Zero-Day bullets: 5% chance to infect non-infected or restart 8s timer on infected
export const ZERO_DAY_BULLET_SPEED = 380;       // Half player bullet speed (760 * 0.5 = 380 px/s)
export const ZERO_DAY_BULLET_DMG = 0.5;         // Half player bullet damage (0.5 dmg)

// MIXED SQUAD WAVE ENTRY (40% chance per live wave to assign distinct entry paths per mirrored row band)
export const MIXED_ENTRY_CHANCE = 0.40;

// SPOOF (Sector 01 Wave 2+ Normal Decoy Diver) & LANCER (Sector 01 Wave 3+ Advanced Siege Striker)
export const SPOOF_START_SECTOR = 1;
export const SPOOF_START_WAVE = 2;
export const SPOOF_HP = 2;
export const SPOOF_DIVE_RATE_MULT = 1.5;          // Dives 1.5x more frequently than standard scouts
export const SPOOF_DIVE_SPEED_MULT = 1.5;         // Dives 1.5x faster during attack swoops
export const SPOOF_FAKEOUT_CHANCE = 0.50;         // 50% chance to fake out: half mid-dive snap-back, half low bottom U-turn scoop
export const SPOOF_EARLY_BREAK_CHANCE = 0.25;     // 25% chance to break off its wave-entry curve early and dive

export const LANCER_START_SECTOR = 1;
export const LANCER_START_WAVE = 3;
export const LANCER_HP = 5;
export const LANCER_MARCH_FAST_SPEED = 82;        // Downward surge phase speed during stepped lane advance
export const LANCER_MARCH_BRACE_SPEED = 24;       // Brief slow brace phase between downward surges
export const LANCER_LANE_SWAY_AMP = 28;           // Smooth horizontal oscillation around locked dive lane
export const LANCER_DIVE_FIRE_INTERVAL = 2.50;    // Straight-down twin plasma salvo cadence while advancing (2x slower)

// WRAITH (Sector 05+ Elite Bladed Dragonfly — Fastest Enemy in the Game)
export const WRAITH_START_SECTOR = 5;
export const WRAITH_HP = 4;
export const WRAITH_FAST_SPEED = 600;             // Fastest enemy burst reposition speed (exceeds Offense Botnet blitz 552)
export const WRAITH_SLOW_SPEED = 255;             // Slows down to normal ship speed while ranged blades are detached
export const WRAITH_ATTACK_INTERVAL = 3.0;        // Every 3.0s rolls 50% chance to launch a Ranged or Melee attack
export const WRAITH_ATTACK_CHANCE = 0.50;
export const WRAITH_BLADE_COUNT = 6;              // 6 bladed wings total (3 pairs flanking elongated dragonfly fuselage)
export const WRAITH_RANGED_BLADES = 4;            // Releases 4 outer blades on ranged attack (2 stub wings remain)
export const WRAITH_BLADE_SPEED = 490;            // Straight ballistic blade launch velocity
export const WRAITH_BLADE_LOCK_DUR = 0.36;        // Brief aim-lock telegraph before releasing salvo / starting sweep
export const WRAITH_BLADE_SWEEP_STAGGER = 0.13;   // Consecutive L->R or R->L rapid blade launch spacing
export const WRAITH_RANGED_COOLDOWN = 6.0;        // 6.0s cooldown before released blades regrow
export const WRAITH_MELEE_BLITZ_COUNT = 3;        // 3 short-range stop-and-retarget blitzes while rotor-spinning
export const WRAITH_MELEE_BLITZ_SPEED = 295;      // Moderate blitz lunge velocity (stops directly on locked target point)
export const WRAITH_MELEE_BLITZ_RANGE = 135;      // Max short-range reach per blitz step before stopping & retargeting
export const WRAITH_MELEE_COOLDOWN = 6.0;         // 6.0s cooldown beginning AFTER returning into formation
export const WRAITH_MELEE_SHRED_INTERVAL = 0.18;  // Rapid shield-shred contact interval while helicopter-spinning
export const WRAITH_DROP_RAZOR = 0.10;            // 10% Razor Capsule (Wing Blades) drop
export const WRAITH_DROP_CIPHER = 0.01;           // 1% Cipher Capsule (Bit Render) drop

// RAZOR CAPSULE -> WING BLADES (Solo) / SPINNING SWORDS (Dual Fighter) — NO TIMER (use-based until broken!)
export const RAZOR_POWERUP_START_SECTOR = 5;
export const WING_BLADES_DURATION = 0;            // No duration timer — persists until all blades break or wiped by FATAL.ERR
export const WING_BLADES_SOLO_COUNT = 4;          // 4 individual bladed wings (2 per side)
export const WING_BLADES_SOLO_USES_EACH = 10;     // 10 uses per individual wing before breaking (40 total)
export const WING_BLADES_SOLO_USES = WING_BLADES_SOLO_COUNT * WING_BLADES_SOLO_USES_EACH; // 40 total solo uses
export const WING_BLADES_SOLO_DMG = 1.0;          // 1.0 dmg per wing contact tick (solo)
export const WING_BLADES_HIT_INTERVAL = 0.20;     // 1 dmg per 0.2s per target (solo) / per blade-target (dual)
export const WING_BLADES_DUAL_COUNT = 4;          // 4 oversized quad clockwise-spinning sword wings (Dual Fighter)
export const WING_BLADES_DUAL_USES_EACH = 15;     // 15 uses per Spinning Sword before breaking (60 total)
export const WING_BLADES_DUAL_USES = WING_BLADES_DUAL_COUNT * WING_BLADES_DUAL_USES_EACH; // 60 total dual uses
export const WING_BLADES_DUAL_DMG = 2.0;          // 2.0 dmg per Spinning Sword slice (Dual Fighter)
export const WING_BLADES_SPIN_SPEED = 4.2;        // Moderate clockwise angular velocity (rad/s)
export const WING_BLADES_DEFLECT_DMG = 1.0;       // Ricocheted standard projectiles / Wraith blades / orbs deal 1.0 dmg
export const WING_BLADES_DEFLECT_SNIPER_DMG = 2.0;// Ricocheted Metamorph sniper shots deal 2.0 dmg
export const WING_BLADES_DEFLECT_BOTNET_DMG = 1.5;// Ricocheted blitzing Botnets deal 1.5 dmg on impact

export const UNIT_META = {
  DRONE:                { tier: 1, cost: 1, minSec: 1 },
  INTERCEPTOR:          { tier: 1, cost: 1, minSec: 1 },
  SPOOF:                { tier: 1, cost: 1, minSec: SPOOF_START_SECTOR },
  BOTNET:               { tier: 1, cost: 1, minSec: BOTNET_START_SECTOR },
  V1_ENFORCER:          { tier: 2, cost: 2, minSec: 1 },
  LANCER:               { tier: 2, cost: 2, minSec: LANCER_START_SECTOR },
  CENTOID:              { tier: 2, cost: 2, minSec: CENTOID_START_SECTOR },
  FLUX_ENFORCER:        { tier: 3, cost: 3, minSec: ELITE_FLUX_START_SECTOR },
  NULL_ENFORCER:        { tier: 3, cost: 3, minSec: ELITE_NULL_START_SECTOR },
  POLYMORPH:            { tier: 3, cost: 3, minSec: POLYMORPH_START_SECTOR },
  BIT_BUG:              { tier: 3, cost: 3, minSec: BIT_BUG_START_SECTOR },
  WRAITH:               { tier: 3, cost: 3, minSec: WRAITH_START_SECTOR },
  SENTRY:               { tier: 3, cost: 3, minSec: SENTRY_START_SECTOR },
  ALPHA_CENTOID:        { tier: 3, cost: 3, minSec: ALPHA_CENTOID_START_SECTOR },
  PULSAR:               { tier: 3, cost: 3, minSec: PULSAR_START_SECTOR },
  GHOST_PROCESS:        { tier: 3, cost: 3, minSec: GHOST_PROCESS_START_SECTOR },
  MASTER_FLUX_ENFORCER: { tier: 4, cost: 6, minSec: MASTER_START_SECTOR },
  MASTER_NULL_ENFORCER: { tier: 4, cost: 6, minSec: MASTER_START_SECTOR },
  CENTOPHAGE:           { tier: 4, cost: 6, minSec: CENTOPHAGE_START_SECTOR },
  MIRAI_LEGION:         { tier: 4, cost: 6, minSec: MIRAI_LEGION_START_SECTOR },
  METAMORPH:            { tier: 4, cost: 6, minSec: METAMORPH_START_SECTOR }
};

// POWER-UP CONSTANTS (Stackable Gauge-based Cyan, Red, Purple, Yellow, Clone, Plasma, Payload & Pulse Beacon Capsules!)
export const CYAN_POWERUP_START_SECTOR = 2;     // Cyan Capsule unlocks at Sector 02 Wave 3/4
export const CYAN_POWERUP_START_WAVE = 3;
export const RED_POWERUP_START_SECTOR = 3;      // Red Capsule unlocks at Sector 03
export const POWERUP_START_SECTOR = 2;          // Earliest sector capsules unlock (Sec 02 Wave 3+)
export const PURPLE_POWERUP_START_SECTOR = 4;   // Purple Capsule (Arc Wave) starts Sector 04+
export const YELLOW_POWERUP_START_SECTOR = 7;   // Yellow Capsule (Chain Lightning) starts Sector 07+
export const CLONE_POWERUP_START_SECTOR = 7;    // Dark Blue/Purple Capsule (Fighter Clones) starts Sector 07+
export const PLASMA_POWERUP_START_SECTOR = 8;   // Plasma Capsule (Plasma Rings) unlocks Sector 08+ & 25% Centophage drop

// Dynamic Hard Mode unlock floor: automatically tracks the highest unlock sector across ALL mobs & capsules!
// Every new power-up registered here automatically joins Light Prisms, 1UP reserves, floating capsules & Challenge bonuses.
export const CAPSULE_UNLOCK_SECTORS = {
  CYAN: CYAN_POWERUP_START_SECTOR,
  RED: RED_POWERUP_START_SECTOR,
  PURPLE: PURPLE_POWERUP_START_SECTOR,
  CIPHER: CIPHER_POWERUP_START_SECTOR,
  RAZOR: RAZOR_POWERUP_START_SECTOR,
  PAYLOAD: PAYLOAD_POWERUP_START_SECTOR,
  FORCEFIELD: FORCEFIELD_POWERUP_START_SECTOR,
  YELLOW: YELLOW_POWERUP_START_SECTOR,
  CLONE: CLONE_POWERUP_START_SECTOR,
  PLASMA: PLASMA_POWERUP_START_SECTOR,
  BEACON: BEACON_POWERUP_START_SECTOR,
  PURGE: PURGE_POWERUP_START_SECTOR
};
export const HARD_MODE_MAX_UNLOCK_SECTOR = Math.max(
  ...Object.values(UNIT_META).map(m => m.minSec || 1),
  ...Object.values(CAPSULE_UNLOCK_SECTORS)
);
export const PLASMA_RING_COUNT = 3;             // Fires 3 piercing plasma rings in quick succession
export const PLASMA_RING_SHOT_INTERVAL = 0.25;  // 0.25s between each aimed ring
export const PLASMA_RING_SPEED = 460;           // Slightly faster than enemy bullets (~300-430)
export const PLASMA_RING_RADIUS = 17;           // Slightly bigger than Pulsar electro balls (13px)
export const PLASMA_RING_DMG = 2.5;             // Piercing pass-through damage
export const PLASMA_RING_HIT_COOLDOWN = 0.22;   // Per-target pass-through cooldown (resets on border bounce!)
export const PLASMA_AIM_TIMEOUT = 4.0;          // 4.0s to aim before auto-firing 3 rings in 3 random directions!
export const PLASMA_BORDER_DUR = 8.0;           // Glowing ricochet border lasts 8.0s after FIRST enemy or border hit!
export const POWERUP_MAX_ENERGY = 100;          // Full horizontal power-up gauge capacity per slot
export const CYAN_SHOT_ENERGY_COST = 100 / 30;  // 30 conserved Homing Missile volleys per full gauge
export const YELLOW_SHOT_ENERGY_COST = 100 / 24;// 24 conserved Chain Lightning shots (3 individual bolts per burst = 3 ammo, 8 bursts)
export const CHAIN_LIGHTNING_MAX_SHOTS = 24;
export const CHAIN_LIGHTNING_RANGE = 152;       // Short range (~4 fighters long) across front 270-degree arc
export const CHAIN_LIGHTNING_JUMP_RANGE = 200;  // Extended 200px edge-to-edge chain jump distance
export const CHAIN_LIGHTNING_MAX_JUMPS = 8;     // Jumps to up to 8 additional targets
export const CHAIN_LIGHTNING_DMG = 1.0;         // 1.0 base damage per hit & jump
export const CHAIN_LIGHTNING_REPEL_DIST = 114;  // Enemy plane bounce-off distance (~3 planes = 3 * 38px)
export const CHAIN_LIGHTNING_DISABLE_DUR = 3.0; // Disables repelled enemy firing for 3.0 seconds
export const CHAIN_LIGHTNING_SHIELD_DUR = 1.0;  // 1.0s defensive electric shock invincibility & repel aura on fire
export const CHAIN_LIGHTNING_CANNON_CHARGE_DUR = 4.0;      // 4.0s no-shoot overlay charge bar for Electro Ball Cannon (solo)
export const CHAIN_LIGHTNING_CANNON_DUAL_CHARGE_DUR = 3.0; // 3.0s faster Electro Ball Cannon charge bar while Dual Fighter is active!
export const CHAIN_LIGHTNING_CANNON_SPEED = 500;      // Upward Electro Ball Cannon velocity
export const CHAIN_LIGHTNING_CANNON_AOE_RADIUS = 78;  // +40% AoE radius (56 -> 78px, ~156px diameter!)
export const CHAIN_LIGHTNING_CANNON_DMG = 6.0;        // 6.0 damage across AoE & up to 6 chain jumps
export const CHAIN_LIGHTNING_CANNON_MAX_JUMPS = 6;    // Lightning chain jumps to up to 6 other targets
export const CHAIN_LIGHTNING_CANNON_DISABLE_DUR = 3.0;// Disables hit target's ranged/summon/botnet attacks for 3.0s
export const CHAIN_LIGHTNING_ATOMIC_DELAY = 0.20;     // Dual Fighter: 0.2s pause after 1st Cannon AoE animation finishes
export const CHAIN_LIGHTNING_ATOMIC_MAT_DUR = 0.50;   // Dual Fighter: 0.5s atomic electro ball materialization before 2nd blast
export const CHAIN_LIGHTNING_ATOMIC_AOE_RADIUS = Math.round(CHAIN_LIGHTNING_CANNON_AOE_RADIUS * 1.20); // 94px (+20% bigger 2nd AoE!)
export const CHAIN_LIGHTNING_ATOMIC_BLAST_DUR = 0.68; // Distinct atomic resonance 2nd AoE animation duration
export const CHAIN_LIGHTNING_ATOMIC_PUSH_DIST = 44;   // Slight radial knockback distance on enemies hit by the 2nd atomic AoE
export const HOMING_TRACK_HALF_WIDTH = 76;      // Homing tracking corridor: 2 planes (76px) on each side
export const CHAIN_LIGHTNING_BURST_COUNT = 3;   // 3 bolts fired per burst
export const CHAIN_LIGHTNING_BURST_INTERVAL = 0.25; // 3 bolts go out over 0.50s (0.00s, 0.25s, 0.50s)
export const CHAIN_LIGHTNING_BURST_COOLDOWN = 0.80; // Waits 0.80s after burst before firing again
export const CLONE_DURATION = 20.0;             // 20.0s countdown (pauses between sectors/challenges/waves!)
export const CLONE_BREAKOFF_TIME = 0.8;         // Clones stay left/right/back for 0.8s then break off
export const CLONE_IFRAMES = 1.0;               // 1.0s invincibility frames upon breaking off
export const CLONE_HP = 4;                      // 4 HP per autonomous hologram clone
export const CLONE_FIRE_COOLDOWN = 0.24;        // Rapid dark-purple bolt cadence (2x bolt velocity!)
export const RED_LASER_DRAIN_PER_SEC = 100 / 11.0; // 11.0s of active firing time (drains ONLY while firing)
export const RED_LASER_TICK_MULT = 20;          // 20x tick rate (~121 ticks/sec) at 0.1 dmg = exact 2.0 dmg/cycle with zero swipe phasing
export const RED_LASER_TICK_DMG = 2.0 / RED_LASER_TICK_MULT;    // 0.1 base dmg per rapid laser tick (2x vs Normal tier!)
export const RED_LASER_THREAD_CHIP = 1.0 / RED_LASER_TICK_MULT; // 0.05 Null Thread chip per rapid tick (exact same ~1s shatter)
export const RED_LASER_FLUX_REFRACT_SPEED_MULT = 1.5; // Refracted Laser bullets move 1.5x faster than other Flux-refracted bullets
export const RED_LASER_VS_NORMAL_MULT = 2.0;    // 2x damage vs Normal tier (Drones & Interceptors)
export const RED_LASER_VS_FLUX_MULT = 1.5;      // +50% damage vs all Flux Enforcers (Elite & Master)
export const RED_LASER_VS_NULL_MULT = 0.5;      // -50% damage vs all Null Enforcers (Elite & Master)
export const HOMING_VS_NULL_MULT = 1.5;         // +50% damage vs all Null Enforcers (Elite & Master)
export const HOMING_VS_FLUX_MULT = 0.5;         // -50% damage vs all Flux Enforcers (Elite & Master)
export const CAPSULE_DROP_DELAY = 1.0;          // Destroyed enemies drop capsules 1 second later
export const FLOATING_CAPSULE_CHANCE = 0.10;    // 10% chance every standard wave once capsules unlock
export const TOUCH_HINT_DURATION = 1.5;         // Touch indicator lasts 1.5s starting immediately upon touch

// Mid-arena playfield bounds where power-up capsules float and are shot to activate
export const CAPSULE_BOUNDS = {
  minX: 62,
  maxX: LOGICAL_W - 62,
  minY: 205,
  maxY: 352
};

// PURPLE ARC WAVE CONSTANTS
export const ARC_WAVE_MAX = 6;                  // 6 conserved Arc Wave charges per gauge
export const ARC_WAVE_DMG = 0.5;                // 0.5 dmg per wave (defensive bullet-clear + chip into 2x AoE Cannon!)
export const ARC_WAVE_INTERVAL = 0.78;          // Auto-fire spacing when AUTO:ON
export const ARC_WAVE_MANUAL_COOLDOWN = 0.45;   // Manual fire spacing when AUTO:OFF
export const ARC_WAVE_SPEED = 420;              // Upward wave speed
export const PURPLE_FIRE_SPEED_MULT = 1.5;      // Purple bullets shoot 1.5x faster
export const CANNON_SHOT_SPEED = 480;           // AOE Cannon Shot velocity
export const CANNON_SHOT_DMG = 4.0;             // AOE Arc Cannon detonation damage (4.0 base dmg across 193px AoE)
export const CANNON_AOE_RADIUS = 193;           // Nerfed 30% from 276 -> 193px AOE blast radius (detonates on impact only!)
export const CANNON_AUTO_FIRE_DELAY = 3.0;      // Auto-fires 3s after 1st cannon tap if not double-tapped

// WEAPON & THREAD CONSTANTS
export const FIRE_COOLDOWN = 0.165;             // ~6 shots/sec uncapped rapid pulse
export const TAP_BUFFER_TIME = 0.12;            // 120ms tap queue
export const PLAYER_BULLET_SPEED = 760;
export const HOMING_MISSILE_SPEED = 540;
export const PLAYER_SPEED = 310;
export const THREAD_LIFETIME = 4.8;             // Double-length Threads (4.8s duration & 2x path span)
export const FLUX_THREAD_BULLET_SLOW = 9;       // Cyan Flux Threads slow passing bullets by 9x
export const FLUX_THREAD_MAX_REFRACTIONS = 10;  // Cyan Flux Threads shatter after 10 bullet/laser refractions
export const FLUX_THREAD_SLOW_DUR = 10.0;       // Cyan Flux Thread stasis slow lasts 10.0s
export const SLOWED_BULLET_DISSOLVE_TIME = 2.0; // Bullets slowed by Flux Threads dissolve after 2.0s
export const NULL_THREAD_HITS = 5;              // Crimson Null Threads take 5 hits to shatter
export const NULL_THREAD_DMG_DEBUFF_DUR = 10.0; // Crimson Null Thread -20% DMG debuff lasts 10.0s (NO stasis slow!)
export const ELITE_SURGE_CHANCE = 0.12;         // 12% chance for +1..2 consecutive Enforcer Wings (Elites)
export const ELITE_SURGE_MAX_EXTRA = 2;         // Elite Flux & Null Wing Surge spawns +1..2 extra wings
export const MASTER_SURGE_CHANCE = 0.22;        // 22% surge chance for Master Enforcers (+1..4 extra wings)
export const MASTER_SURGE_MAX_EXTRA = 4;        // Master Flux & Null Wing Surge spawns +1..4 extra wings
export const ELITE_SURGE_INTERVAL = 0.36;

// V1 ENFORCER TRACTOR BEAM TUNING (Slightly livelier + 80% post-challenge abduction)
export const TRACTOR_INITIAL_DELAY = 7.5;       // Wait before first tractor beam opportunity
export const TRACTOR_INTERVAL = 16.5;           // Cooldown between occasional tractor sweeps
export const TRACTOR_RETRY_DELAY = 10.5;        // Retry delay if beaming boss is destroyed mid-sweep
export const TRACTOR_MAX_PER_SECTOR = 2;        // Cap abduction attempts per sector so it's never spammy
export const TRACTOR_POST_CHALLENGE_CHANCE = 0.80; // 80% chance an existing V1 Enforcer abducts after each Challenge
export const TRACTOR_BEAM_Y = PLAYER_MIN_Y - 58; // Hover cleanly above the bottom 2/5ths player arena
export const TRACTOR_APPROACH_DUR = 1.15;       // Smooth flanking swoop to locked lane (no homing!)
export const TRACTOR_BEAM_DUR = 3.0;            // Active tractor beam cone duration
export const TRACTOR_LIFT_DUR = 1.25;           // Visual lift duration once player is kidnapped
export const TRACTOR_PULL_RADIUS = 48;          // Horizontal cone radius for gentle magnetic pull
export const TRACTOR_CAPTURE_RADIUS = 34;       // Horizontal radius for kidnapping lock

export const COLORS = {
  cyan: '#00f6ff',
  cyanSoft: '#7efaff',
  blue: '#2277ff',
  emerald: '#00ffaa',
  amber: '#ff9900',
  gold: '#ffd447',
  v1Orange: '#ff5a1f',
  nullRed: '#ff1e42',
  purple: '#c44dff',
  purpleBright: '#ebbdff',
  yellow: '#ffe640',
  yellowOrange: '#ff9e1b',
  cloneBlue: '#2f5bff',
  clonePurple: '#8a3dff',
  centoidGreen: '#2dff7a',
  centoidDarkGreen: '#0c7c3b',
  centoidGold: '#ffd942',
  alphaBlue: '#2a4cff',
  alphaPurple: '#6f2cff',
  alphaPink: '#ff52c8',
  centophageAcid: '#ccff00',
  centophagePurple: '#4e30b8',
  centophageViolet: '#8d5cff',
  payloadMagenta: '#ff3b9a',
  payloadTeal: '#26f0c8',
  miraiOffViolet: '#b988ff',
  miraiOffMint: '#2bffaa',
  miraiDefCoral: '#ff6d47',
  miraiDefCobalt: '#4a9bff',
  // Flipped Solo Polymorph palette for Metamorph & Pulse Beacon (Signal Teal main + Glitch Magenta accents)
  metamorphGold: '#26f0c8',
  metamorphSilver: '#98a4bc',
  metamorphCrimson: '#ff3b9a',
  beaconEmerald: '#26f0c8',
  beaconBright: '#c8fff3',
  beaconAccent: '#ff3b9a',
  // Frost Platinum palette for Sentry & Forcefield
  forcefieldIce: '#8ea4ff',
  forcefieldBright: '#f5f9ff',
  forcefieldDeep: '#4b5fd9',
  forcefieldRose: '#ff6488',
  // Palette A ("Obsidian Aurora" — old Metamorph palette!) for Ghost Process / Fatal.ERR & Purge Capsule (Force Quit)
  metamorphAuroraCyan: '#4dfff6',
  metamorphAuroraBlue: '#21a6ff',
  metamorphAuroraViolet: '#8a5cff',
  ghostHull: '#06080f',
  ghostOutline: '#f5f8ff',
  ghostCyan: '#4dfff6',
  ghostBlue: '#21a6ff',
  ghostIndigo: '#6c5cff',
  ghostViolet: '#b46bff',
  // Bit Bug (Initial) & Cipher Capsule (Bit Render) palette: Dark Red + Crimson + subtle Dark Purple & Dark Blue
  cipherDarkRed: '#5c081a',
  cipherRed: '#e8173c',
  cipherBrightRed: '#ff4263',
  cipherDarkPurple: '#4d1773',
  cipherDarkBlue: '#152e8a',
  cipherGlint: '#ffc2ce',
  // Cell-divided 1-HP Bit Bug palette: Blue / Purple / Red
  bitBugInvDark: '#131d5c',
  bitBugInvTeal: '#2858e8',
  bitBugInvCyan: '#4a86ff',
  bitBugInvLime: '#8d3dff',
  bitBugInvGold: '#ff284d',
  bitBugInvBright: '#d4dcff',
  // Liquid Mercury palette (Smoked Obsidian, Mirror Steel-Chrome & Ruby Eyes) for Wraith & Razor Capsule (Wing Blades)
  wraithOutline: '#0d0f14',
  wraithDark: '#3b414e',
  wraithJade: '#9ea8ba',
  wraithBright: '#e6ecf5',
  wraithChrome: '#ffffff',
  wraithEye: '#ff5c7c',
  wraithEyeCore: '#ffd9e1',
  // Holographic Sky-Mirage palette for Spoof (Sector 01 W2+ decoy scout)
  spoofDeep: '#0c2952',
  spoofSky: '#38c0ff',
  spoofBright: '#c2f0ff',
  spoofHolo: '#ff6ee0',
  // Cobalt-Titanium & Forged Bronze-Amber palette for Lancer (Sector 01 W3+ siege striker)
  lancerDark: '#1b2236',
  lancerSlate: '#5c6e91',
  lancerBronze: '#f2b84b',
  lancerEmber: '#ff7024',
  lancerBright: '#fff1cc',
  white: '#ecffff'
};

// MIRAI FAMILY PALETTES:
// - A (SOLO): Glitch Magenta + Signal Teal (Individual Botnet, Individual Polymorph & Payload Capsule)
// - C (OFFENSE): Chrome-Violet + Acid Mint (Mirai Legion [Offense])
// - B (DEFENSE): Hyper Coral + Electric Cobalt (Mirai Legion [Defense])
export const MIRAI_PALETTES = {
  SOLO: {
    poly:     ['#2D0821', '#7A114B', '#D41C73', '#FF3B9A', '#FFC4E4'],
    bot:      ['#072420', '#0D574C', '#129E88', '#26F0C8', '#C8FFF3'],
    botCore:  '#FF2A85',
    polyCore: '#26F0C8',
    hexPoly:  '#ff3b9a',
    hexBot:   '#26f0c8',
    rgbA:     [255, 42, 133],
    rgbB:     [38, 240, 200]
  },
  OFFENSE: {
    poly:     ['#170D2E', '#3D2278', '#7B44D9', '#B988FF', '#F0E6FF'],
    bot:      ['#07261A', '#0D5E3C', '#14A86B', '#2BFFAA', '#CCFFEA'],
    botCore:  '#B988FF',
    polyCore: '#2BFFAA',
    hexPoly:  '#b988ff',
    hexBot:   '#2bffaa',
    rgbA:     [185, 136, 255],
    rgbB:     [43, 255, 170]
  },
  DEFENSE: {
    poly:     ['#33100A', '#7D2314', '#D94326', '#FF6D47', '#FFD0BE'],
    bot:      ['#0A1638', '#143382', '#1F5ED9', '#4A9BFF', '#CBE4FF'],
    botCore:  '#FF5733',
    polyCore: '#4A9BFF',
    hexPoly:  '#ff6d47',
    hexBot:   '#4a9bff',
    rgbA:     [255, 109, 71],
    rgbB:     [74, 155, 255]
  }
};

// 32-BIT SATURN NEON-ALLOY MASTER PALETTE (40 Colors: 8 Hue-Shifted 5-Shade Ramps)
// S1 Outline -> S2 Shadow -> S3 Midtone -> S4 Bright -> S5 Core/Specular
export const SATURN_PALETTE = {
  endframe: ['#04050E', '#0A0F24', '#122042', '#1D3C6E', '#396EA6'],
  aurex:    ['#2D354F', '#5A6988', '#9BADB7', '#DBE8F5', '#FFFFFF'],
  flux:     ['#082442', '#0D5680', '#129CD6', '#2BE8FF', '#D4FFFF'],
  null:     ['#38081C', '#7A1030', '#CC1B42', '#FF4769', '#FFC2CF'],
  v1:       ['#3D1414', '#802B19', '#D4551E', '#FF9338', '#FFE299'],
  pulsar:   ['#45220C', '#8F5110', '#E09B19', '#FFE44D', '#FFFFD1'],
  arc:      ['#1D1042', '#48218A', '#8838DB', '#D46BFF', '#F7D6FF'],
  centoid:  ['#092E24', '#12633D', '#1FA854', '#5CF27A', '#D4FFBF']
};

export const CUSTOM_FORMATION_MAX_SAVES = 10;
// Formation Designer Cost Baseline:
// Official 34 built-in full formations (max sector / Hard H03+) span 32–50 cost, avg max 40.68 -> rounded up to nearest 10 = 50!
export const DESIGNER_COST_BASELINE = 50;
export const DESIGNER_COST_AVG_MAX = 40.7;
export const DESIGNER_MASTER_SOFT_WARN = 4; // Official waves cap at 2–3 Masters (4 only on max-roll Centophage Hive Ambush)

export const STORAGE_KEYS = {
  hi: 'szarkk_hi',
  hiHard: 'szarkk_hi_hard',
  auto: 'szarkk_auto',
  crt: 'szarkk_crt',
  sfx: 'szarkk_sfx',
  leaderboard: 'szarkk_leaderboard',
  callsign: 'szarkk_callsign',
  aurexSkin: 'szarkk_aurex_skin',
  enemySkin: 'szarkk_enemy_skin',
  renderMode: 'szarkk_render_mode',
  customFormations: 'szarkk_custom_formations'
};

const _fmtSec = (n) => `SEC ${String(n).padStart(2, '0')}`;
const _fmtPct = (v) => `${Math.round(v * 100)}%`;
const _HOMING_VOLLEYS = Math.round(POWERUP_MAX_ENERGY / CYAN_SHOT_ENERGY_COST);
const _LASER_SECS = Math.round(POWERUP_MAX_ENERGY / RED_LASER_DRAIN_PER_SEC);
const _LASER_DPS = (2.0 / FIRE_COOLDOWN).toFixed(1);
const _CLONE_SPS = (1 / CLONE_FIRE_COOLDOWN).toFixed(1);
const _CLONE_TOTAL_DPS = (3 / CLONE_FIRE_COOLDOWN).toFixed(1);

export const ARCHIVE_ENTRIES = [
  {
    id: 'PLAYER',
    name: 'AUREX FIGHTER',
    badge: 'PLAYER CRAFT',
    badgeClass: 'player',
    cardClass: 'tier-player',
    stats: [
      { text: '2D DODGE ZONE', cls: 'emerald' },
      { text: 'DUAL FIGHTER CAPABLE', cls: 'gold' }
    ],
    statBoxes: [
      { label: 'BOLT DMG', value: '1.0', sub: 'PER SHOT', tone: 'dmg' },
      { label: 'FIRE RATE', value: '~6/S', sub: '2x IF DUAL', tone: 'ammo' },
      { label: 'PRISM SHIELD', value: `${PRISM_SHIELD_HP} HP x2`, sub: '1x / MATCH', tone: 'def' }
    ],
    specRows: [
      { label: 'DUAL FIGHTER', value: 'Rescue captured ship or earn 1UP at full 5 lives' },
      { label: 'PRISM AURA', value: `1UP at 5 lives or 2nd rescue while Dual -> ${PRISM_SHIELD_HP} HP x2` },
      { label: 'MOVEMENT', value: 'Free 2D dodging across the lower 2/5ths of the arena' }
    ],
    fullDesc: `Your AUREX (Adaptive Unified Recursive EXecution) fighter fires standard 1.0-dmg pulse bolts (~6/sec per ship) and moves freely across the lower 2/5ths of the Nexus for bullet-hell dodging. Rescue a captured fighter — or earn a 1UP at full 5 lives — to deploy a 2nd Dual Fighter (2x firepower)! Once per match, earning a 1UP at full 5 lives or rescuing another captured fighter (+2,500 pts) while Dual Fighter is already active wraps EACH fighter independently in a ${PRISM_SHIELD_HP}-HP Light Prism Aura Shield (${PRISM_SHIELD_IFRAMES}s hit i-frames; dissolves in a chromatic glitch burst with 1.5s pilot invincibility when depleted).`,
    desc: ''
  },
  {
    id: 'CAPSULE_CYAN',
    name: 'HOMING MISSILES',
    capsuleName: 'CYAN CAPSULE',
    badge: `POWER-UP • ${_fmtSec(CYAN_POWERUP_START_SECTOR)} W${CYAN_POWERUP_START_WAVE}+`,
    badgeClass: 'elite-cyan',
    cardClass: 'tier-pwr-cyan',
    stats: [
      { text: 'TRACKING SALVO', cls: '' },
      { text: 'STACKABLE', cls: 'emerald' }
    ],
    statBoxes: [
      { label: 'MISSILE DMG', value: '1.0 x2', sub: '2.0 / VOLLEY', tone: 'dmg' },
      { label: 'AMMO', value: `${_HOMING_VOLLEYS}`, sub: 'VOLLEYS', tone: 'ammo' },
      { label: 'VS NULL ENF', value: `${HOMING_VS_NULL_MULT}x`, sub: '+50% BONUS', tone: 'buff' }
    ],
    specRows: [
      { label: 'TRACKING', value: 'Locks enemies, Enforcer Wings & capsules within ±2 planes' },
      { label: 'SPECIAL', value: 'Shatters crimson Null Thread walls in 1 hit' },
      { label: 'STRONG VS', value: 'All Null Enforcers (+50% DMG)', tone: 'strong' },
      { label: 'WEAK VS', value: 'All Flux Enforcers (-50% DMG)', tone: 'warn' },
      { label: 'HOW TO GET', value: `${_fmtSec(CYAN_POWERUP_START_SECTOR)} Wave ${CYAN_POWERUP_START_WAVE}+ • 10% Elite Flux • 25% Master Flux` }
    ],
    fullDesc: `Cyan power-up (${_fmtSec(CYAN_POWERUP_START_SECTOR)} Wave ${CYAN_POWERUP_START_WAVE}+ • drops from Elite Flux at 10%, Master Flux at 25%, Elite Null at 2%, Master Null at 5%, plus floating capsules, 1UP reserves & Light Prisms) — shoot the capsule to charge ${_HOMING_VOLLEYS} manual volleys of twin forward-launched homing missiles dealing 1.0 dmg per missile (2.0 dmg per volley per ship). Deals +50% (${HOMING_VS_NULL_MULT}x) damage to Elite & Master Null Enforcers and -50% (${HOMING_VS_FLUX_MULT}x) damage to Elite & Master Flux Enforcers. Missiles track targets within ±2 planes ahead (never spinning backward), shatter crimson Null Threads in 1 hit (blocked by Sentry ByteShields), and stack with up to ${MAX_ACTIVE_POWERUPS} active power-ups.`,
    desc: ''
  },
  {
    id: 'CAPSULE_RED',
    name: 'CONTINUOUS LASER',
    capsuleName: 'RED CAPSULE',
    badge: `POWER-UP • ${_fmtSec(RED_POWERUP_START_SECTOR)}+`,
    badgeClass: 'elite-red',
    cardClass: 'tier-pwr-red',
    stats: [
      { text: 'PIERCING BEAM', cls: 'warn' },
      { text: 'STACKABLE', cls: 'emerald' }
    ],
    statBoxes: [
      { label: 'BEAM DPS', value: `~${_LASER_DPS}/S`, sub: `${RED_LASER_TICK_DMG} / TICK`, tone: 'dmg' },
      { label: 'DURATION', value: `${_LASER_SECS} SEC`, sub: 'FIRE ONLY', tone: 'ammo' },
      { label: 'BONUS DMG', value: `${RED_LASER_VS_NORMAL_MULT}x / ${RED_LASER_VS_FLUX_MULT}x`, sub: 'NORM / FLUX', tone: 'buff' }
    ],
    specRows: [
      { label: 'FLUX THREAD', value: `Refracts into ${RED_LASER_FLUX_REFRACT_SPEED_MULT}x-speed laser bolts (${FLUX_THREAD_MAX_REFRACTIONS} refractions break thread)` },
      { label: 'BLOCKED BY', value: 'Null Threads, Sentry ByteShields & Mirai Legions' },
      { label: 'STRONG VS', value: 'Normal Tier (2x DMG) • All Flux Enforcers (+50% DMG)', tone: 'strong' },
      { label: 'WEAK VS', value: 'All Null Enforcers (-50%) • Mirai/Solo Poly (-33%) • Bit Bugs (-75%)', tone: 'warn' },
      { label: 'HOW TO GET', value: `${_fmtSec(RED_POWERUP_START_SECTOR)}+ • 10% Elite Null • 25% Master Null` }
    ],
    fullDesc: `Red power-up (${_fmtSec(RED_POWERUP_START_SECTOR)}+ • drops from Elite Null at 10%, Master Null at 25%, Elite Flux at 2%, Master Flux at 5%, plus floating capsules, 1UP reserves & Light Prisms) — charges ${_LASER_SECS}s of nose-locked continuous beam firing (drains ONLY while firing, ${RED_LASER_TICK_DMG} dmg @ ${RED_LASER_TICK_MULT}x tick rate = ~${_LASER_DPS} dmg/sec per ship so fast swipes never miss). Deals ${RED_LASER_VS_NORMAL_MULT}x DPS to Normal tier (Drones & Interceptors) and +50% (${RED_LASER_VS_FLUX_MULT}x) to Elite & Master Flux Enforcers, while dealing -50% (${RED_LASER_VS_NULL_MULT}x) to Elite & Master Null Enforcers and -33% to Mirai Legion Polymorphs, Legion Botnets & Solo Polymorphs. Pierces regular ships cleanly; hitting a Cyan Flux Thread refracts the beam into slowed red laser-bolts moving ${RED_LASER_FLUX_REFRACT_SPEED_MULT}x faster than other refracted bullets (each refraction counts toward shattering the Flux Thread after ${FLUX_THREAD_MAX_REFRACTIONS} refractions). Blocked by crimson Null Threads (chips to shatter in ~1s), Sentry ByteShields, Mirai Legion Botnets & Mirai Legion Polymorphs.`,
    desc: ''
  },
  {
    id: 'CAPSULE_PURPLE',
    name: 'ARC WAVE',
    capsuleName: 'PURPLE CAPSULE',
    badge: `POWER-UP • ${_fmtSec(PURPLE_POWERUP_START_SECTOR)}+`,
    badgeClass: 'deploy',
    cardClass: 'tier-pwr-purple',
    stats: [
      { text: 'BULLET CLEAR + FINISHER', cls: 'gold' },
      { text: 'STACKABLE', cls: 'emerald' }
    ],
    statBoxes: [
      { label: 'WAVE DMG', value: `${ARC_WAVE_DMG}`, sub: 'PER WAVE', tone: 'dmg' },
      { label: 'CANNON DMG', value: `${CANNON_SHOT_DMG}.0`, sub: `${CANNON_AOE_RADIUS}px AOE`, tone: 'cannon' },
      { label: 'AMMO', value: `${ARC_WAVE_MAX} + 1`, sub: 'WAVES + CANNON', tone: 'ammo' }
    ],
    specRows: [
      { label: 'EFFECT', value: 'Waves void enemy bullets • Cannon shatters Threads & bullets' },
      { label: 'CANNON', value: `Double-tap Fire after Wave ${ARC_WAVE_MAX} (${CANNON_AUTO_FIRE_DELAY}s auto) — must hit target` },
      { label: 'WEAK VS', value: 'All Centoids (-50% DMG) • Bit Bugs (-75% DMG)', tone: 'warn' }
    ],
    fullDesc: `Purple power-up (${_fmtSec(PURPLE_POWERUP_START_SECTOR)}+ • drops from Master Enforcers at 10%, Elite Enforcers & Metamorphs at 2%, Sentries at 1%, plus floating capsules, 1UP reserves & Light Prisms) — charges ${ARC_WAVE_MAX} wide bullet-voiding Arc Waves dealing ${ARC_WAVE_DMG} dmg each (stopped by Sentry ByteShields; all Centoids resist Arc Waves & Arc Cannon by 50%). After the ${ARC_WAVE_MAX}th wave, double-tap Fire to launch an impact-detonating Arc Cannon Shot dealing ${CANNON_SHOT_DMG}.0 dmg across a ${CANNON_AOE_RADIUS}px AOE blast that voids all enemy bullets and shatters all Flux/Null Threads inside (Tap 1 supercharges with violent vibration; Tap 2 fires, or auto-fires after ${CANNON_AUTO_FIRE_DELAY}s — must hit an enemy, wing, shield or Null Thread to detonate).`,
    desc: ''
  },
  {
    id: 'CAPSULE_YELLOW',
    name: 'CHAIN LIGHTNING',
    capsuleName: 'YELLOW CAPSULE',
    badge: `POWER-UP • ${_fmtSec(YELLOW_POWERUP_START_SECTOR)}+`,
    badgeClass: 'commander',
    cardClass: 'tier-pwr-yellow',
    stats: [
      { text: '270° ARC + SHOCK AURA', cls: 'gold' },
      { text: 'STACKABLE', cls: 'emerald' }
    ],
    statBoxes: [
      { label: 'BOLT DMG', value: `${CHAIN_LIGHTNING_DMG}.0`, sub: `${CHAIN_LIGHTNING_BURST_COUNT}x • ${CHAIN_LIGHTNING_MAX_JUMPS} JUMPS`, tone: 'dmg' },
      { label: 'CANNON DMG', value: `${CHAIN_LIGHTNING_CANNON_DMG}.0`, sub: `${CHAIN_LIGHTNING_CANNON_AOE_RADIUS}px • ${CHAIN_LIGHTNING_CANNON_MAX_JUMPS} JUMPS`, tone: 'cannon' },
      { label: 'AMMO', value: `${CHAIN_LIGHTNING_MAX_SHOTS}`, sub: `${CHAIN_LIGHTNING_MAX_SHOTS / CHAIN_LIGHTNING_BURST_COUNT} BURSTS`, tone: 'ammo' }
    ],
    specRows: [
      { label: 'ELECTRO CANNON', value: `Don't shoot ${CHAIN_LIGHTNING_CANNON_CHARGE_DUR}s -> ${CHAIN_LIGHTNING_CANNON_DMG}.0 DMG AOE + ${CHAIN_LIGHTNING_CANNON_DISABLE_DUR}s attack disable` },
      { label: 'DUAL FIGHTER', value: `${CHAIN_LIGHTNING_CANNON_DUAL_CHARGE_DUR}s Cannon charge • ${CHAIN_LIGHTNING_ATOMIC_DELAY}s after 1st AoE: ${CHAIN_LIGHTNING_ATOMIC_MAT_DUR}s atomic orb -> ${CHAIN_LIGHTNING_ATOMIC_AOE_RADIUS}px (+20%) AoE w/ pushback & ${CHAIN_LIGHTNING_CANNON_DISABLE_DUR}s disable`, tone: 'strong' },
      { label: 'SHOCK SHIELD', value: `${CHAIN_LIGHTNING_SHIELD_DUR}s invuln aura • Repels ships (${CHAIN_LIGHTNING_DISABLE_DUR}s off) • 1.5 DMG ricochet` },
      { label: 'ON DEATH', value: `Cross Lightning 1-SHOTS everything in cross + ${CHAIN_LIGHTNING_DMG}.0 chains` },
      { label: 'WEAK VS', value: 'Pulsars (-50% DMG, no chain) • Cannot chain ByteShields', tone: 'warn' }
    ],
    fullDesc: `Yellow power-up (${_fmtSec(YELLOW_POWERUP_START_SECTOR)}+ • drops from Pulsars at ${_fmtPct(PULSAR_DROP_CHANCE)}, Centophages at ${_fmtPct(CENTOPHAGE_DROP_LIGHTNING)}, plus floating capsules, 1UP reserves & Light Prisms) — fires ${CHAIN_LIGHTNING_BURST_COUNT}-bolt bursts (${CHAIN_LIGHTNING_MAX_SHOTS} total shots / ${CHAIN_LIGHTNING_MAX_SHOTS / CHAIN_LIGHTNING_BURST_COUNT} bursts) across a front 270° arc (${CHAIN_LIGHTNING_RANGE}px range), dealing ${CHAIN_LIGHTNING_DMG}.0 dmg per hit and chaining up to ${CHAIN_LIGHTNING_JUMP_RANGE}px across ${CHAIN_LIGHTNING_MAX_JUMPS} extra targets while ricocheting touching enemy bullets back for 1.5 dmg (Pulsars resist by 50% and neither Pulsars nor Sentry ByteShields can be chained). Firing grants a ${CHAIN_LIGHTNING_SHIELD_DUR}s electric shock invincibility aura that repels colliding enemies 3 planes back with ${CHAIN_LIGHTNING_DISABLE_DUR}s fire-disable. Not shooting for ${CHAIN_LIGHTNING_CANNON_CHARGE_DUR}s fills the High-Voltage Arc Crawl bar (resets if you shoot early) to fire an Electro Ball Cannon dealing ${CHAIN_LIGHTNING_CANNON_DMG}.0 dmg across a ${CHAIN_LIGHTNING_CANNON_AOE_RADIUS}px AOE + ${CHAIN_LIGHTNING_CANNON_DMG}.0-dmg chains to up to ${CHAIN_LIGHTNING_CANNON_MAX_JUMPS} other targets while disabling the hit target's attacks & summons for ${CHAIN_LIGHTNING_CANNON_DISABLE_DUR}s. Dying while holding Chain Lightning unleashes full-screen Cross Lightning that 1-shots everything in the cross and branches ${CHAIN_LIGHTNING_DMG}.0-dmg chains.`,
    desc: ''
  },
  {
    id: 'CAPSULE_CLONE',
    name: 'FIGHTER CLONES',
    capsuleName: 'CLONE CAPSULE',
    badge: `POWER-UP • ${_fmtSec(CLONE_POWERUP_START_SECTOR)}+`,
    badgeClass: 'deploy',
    cardClass: 'tier-pwr-clone',
    stats: [
      { text: 'AUTONOMOUS WINGMEN', cls: '' },
      { text: 'STACKABLE', cls: 'emerald' }
    ],
    statBoxes: [
      { label: 'BOLT DMG', value: '1.0', sub: `~${_CLONE_SPS}/S EACH`, tone: 'dmg' },
      { label: 'SQUAD', value: `3x (${CLONE_HP} HP)`, sub: `~${_CLONE_TOTAL_DPS}/S TOTAL`, tone: 'def' },
      { label: 'DURATION', value: `${CLONE_DURATION} SEC`, sub: 'PAUSES IDLE', tone: 'ammo' }
    ],
    specRows: [
      { label: 'BEHAVIOR', value: `Breaks off after ${CLONE_BREAKOFF_TIME}s (${CLONE_IFRAMES}s i-frames) firing 2x-speed bolts` },
      { label: 'DUAL FIGHTER', value: 'Deploys 4 clones (left & back of left fighter, right & back of right fighter)', tone: 'strong' },
      { label: 'PERSISTENCE', value: 'Timer pauses between waves/sectors • Stays active if you die' },
      { label: 'HOW TO GET', value: `${_fmtSec(CLONE_POWERUP_START_SECTOR)}+ • ${_fmtPct(ALPHA_CENTOID_DROP_CHANCE)} Super Centoid • ${_fmtPct(CENTOPHAGE_DROP_CLONE)} Centophage` }
    ],
    fullDesc: `Dark blue & purple power-up (${_fmtSec(CLONE_POWERUP_START_SECTOR)}+ • drops from Super Centoids at ${_fmtPct(ALPHA_CENTOID_DROP_CHANCE)}, Centophages at ${_fmtPct(CENTOPHAGE_DROP_CLONE)}, plus floating capsules, 1UP reserves & Light Prisms) — deploys 3 hologram clones (left, right, back) that break off after ${CLONE_BREAKOFF_TIME}s with ${CLONE_IFRAMES}s invincibility frames and ${CLONE_HP} HP each. Each clone autonomously targets enemies across the formation and fires 1.0-dmg dark-purple bolts at 2x bullet speed (~${_CLONE_SPS} shots/sec per clone, ~${_CLONE_TOTAL_DPS} DPS combined) for ${CLONE_DURATION}s. The timer pauses cleanly between waves, sectors & challenges, and surviving clones keep fighting even if your ship is destroyed.`,
    desc: ''
  },
  {
    id: 'CAPSULE_PLASMA',
    name: 'PLASMA RINGS',
    capsuleName: 'PLASMA CAPSULE',
    badge: `POWER-UP • ${_fmtSec(PLASMA_POWERUP_START_SECTOR)}+`,
    badgeClass: 'centophage',
    cardClass: 'tier-pwr-plasma',
    stats: [
      { text: 'RICOCHET PIERCE', cls: 'emerald' },
      { text: 'AIM SHIELD', cls: 'gold' }
    ],
    statBoxes: [
      { label: 'RING DMG', value: `${PLASMA_RING_DMG}`, sub: 'PER PASS', tone: 'dmg' },
      { label: 'RINGS', value: `${PLASMA_RING_COUNT}x`, sub: `${PLASMA_RING_SHOT_INTERVAL}s BURST`, tone: 'ammo' },
      { label: 'WALL BOUNCE', value: `${PLASMA_BORDER_DUR} SEC`, sub: 'ARENA BORDER', tone: 'buff' }
    ],
    specRows: [
      { label: 'HOW TO USE', value: `${PLASMA_AIM_TIMEOUT}s Aim Shield (auto-fires random ${PLASMA_RING_COUNT}x) + 0.5s post-fire invuln` },
      { label: 'SPECIAL', value: 'Pierces ships • Pass-through cooldown resets on every bounce' },
      { label: 'HOW TO GET', value: `${_fmtSec(PLASMA_POWERUP_START_SECTOR)}+ • ${_fmtPct(CENTOPHAGE_DROP_PLASMA)} Centophage • ${_fmtPct(METAMORPH_DROP_PLASMA)} Metamorph` }
    ],
    fullDesc: `Green, dark-purple & yellow Plasma Capsule (${_fmtSec(PLASMA_POWERUP_START_SECTOR)}+ • drops from Centophages at ${_fmtPct(CENTOPHAGE_DROP_PLASMA)}, Metamorphs at ${_fmtPct(METAMORPH_DROP_PLASMA)}, Sentries at ${_fmtPct(SENTRY_DROP_PLASMA)}, plus floating capsules, 1UP reserves & Light Prisms) — wraps your ship in a temporary damage-blocking shield while lighting up the arena borders. You have ${PLASMA_AIM_TIMEOUT}s to aim a guided line in any direction and fire ${PLASMA_RING_COUNT} large piercing Plasma Rings (${PLASMA_RING_SHOT_INTERVAL}s apart; auto-fires in ${PLASMA_RING_COUNT} random directions if time runs out), dealing ${PLASMA_RING_DMG} dmg per pass-through (${PLASMA_RING_HIT_COOLDOWN}s per-target cooldown that resets immediately on every wall or Sentry ByteShield bounce; chips Null Threads by 2 hits on pass-through). Grants 0.5s post-fire invincibility; the ${PLASMA_BORDER_DUR}s ricochet border timer starts on the first enemy, shield or wall impact.`,
    desc: ''
  },
  {
    id: 'CAPSULE_PAYLOAD',
    name: 'ZERO-DAY PAYLOAD',
    capsuleName: 'PAYLOAD CAPSULE',
    badge: `POWER-UP • ${_fmtSec(PAYLOAD_POWERUP_START_SECTOR)}+`,
    badgeClass: 'payload',
    cardClass: 'tier-pwr-payload',
    stats: [
      { text: 'VIRUS + DAMAGE BUFF', cls: 'gold' },
      { text: 'NO TIER LIMIT', cls: 'emerald' }
    ],
    statBoxes: [
      { label: 'CANNON DMG', value: '0 HP', sub: 'INFECT ONLY', tone: 'none' },
      { label: 'ALL DMG BUFF', value: `${ZERO_DAY_BONUS_DMG_MULT}x`, sub: `FOR ${ZERO_DAY_BONUS_DUR} SEC`, tone: 'buff' },
      { label: 'VIRUS SHOT', value: `${ZERO_DAY_BULLET_DMG}`, sub: 'ENEMY VS ENEMY', tone: 'dmg' }
    ],
    specRows: [
      { label: 'HOW TO USE', value: `Tap Fire -> ${ZERO_DAY_CHARGE_DUR}s charge (no shooting) -> ${ZERO_DAY_AOE_RADIUS}px infect AOE` },
      { label: 'VIRUS EFFECT', value: `${ZERO_DAY_VIRUS_DUR}s virus (max ${ZERO_DAY_MAX_INFECTED}, slows Centoids 2x) • Kills spread ${ZERO_DAY_DEATH_AOE_RADIUS}px AOE` },
      { label: 'BONUS BULLETS', value: `1.0 DMG Zero-Day bullets (${_fmtPct(ZERO_DAY_BULLET_INFECT_CHANCE)} infect/reset) • 2 vs ByteShield` },
      { label: 'HOW TO GET', value: `Early ${_fmtPct(SOLO_POLY_PAYLOAD_DROP)} Solo Poly (Sec 03+) • ${_fmtPct(MIRAI_POLY_PAYLOAD_DROP)} Mirai Legion • ${_fmtPct(METAMORPH_DROP_PAYLOAD)} Meta` }
    ],
    fullDesc: `Glitch-magenta & signal-teal Payload Capsule (joins floating capsules, Light Prisms & 1UP reserves at ${_fmtSec(PAYLOAD_POWERUP_START_SECTOR)}+, and can drop early from Solo Polymorphs at ${_fmtPct(SOLO_POLY_PAYLOAD_DROP)} starting in ${_fmtSec(POLYMORPH_START_SECTOR)}+; also drops from Mirai Legion Polymorphs at ${_fmtPct(MIRAI_POLY_PAYLOAD_DROP)} and Metamorphs at ${_fmtPct(METAMORPH_DROP_PAYLOAD)}) — tap Fire to charge for ${ZERO_DAY_CHARGE_DUR}s (you cannot fire while charging), then auto-fires a Zero-Day Cannon bolt. The bolt deals 0 direct enemy HP damage (deals 2.0 shield dmg if blocked by a Sentry ByteShield); instead it erupts in a fractured ${ZERO_DAY_AOE_RADIUS}px Glitch Explosion AOE infecting enemies for ${ZERO_DAY_VIRUS_DUR}s (max ${ZERO_DAY_MAX_INFECTED}, no tier limits so Normal can infect Masters; slows infected Centoids 2x). Infected enemies stop attacking you and shoot fellow enemies with ${ZERO_DAY_BULLET_DMG}-dmg Virus Bullets that spread infection, and explode in a ${ZERO_DAY_DEATH_AOE_RADIUS}px spreading Glitch AOE when defeated by you. Landing the bolt also activates ${ZERO_DAY_BONUS_DUR}s of ${ZERO_DAY_BONUS_DMG_MULT}x damage vs infected enemies across ALL active weapons + 1.0-dmg Zero-Day Bullets (${_fmtPct(ZERO_DAY_BULLET_INFECT_CHANCE)} chance to infect or reset the ${ZERO_DAY_VIRUS_DUR}s timer).`,
    desc: ''
  },
  {
    id: 'CAPSULE_BEACON',
    name: 'PULSE BEACON',
    capsuleName: 'PULSE BEACON CAPSULE',
    badge: `POWER-UP • ${_fmtSec(BEACON_POWERUP_START_SECTOR)}+`,
    badgeClass: 'beacon',
    cardClass: 'tier-pwr-beacon',
    stats: [
      { text: 'DEPLOYABLE TURRET + SHIELD', cls: 'emerald' },
      { text: `MAX ${BEACON_MAX_ACTIVE} ACTIVE`, cls: 'gold' }
    ],
    statBoxes: [
      { label: 'PULSE DMG', value: `${BEACON_PULSE_DMG}.0/S`, sub: `${BEACON_PULSE_RADIUS}px AOE`, tone: 'dmg' },
      { label: 'VS METAMORPH', value: `${BEACON_PULSE_DMG * BEACON_METAMORPH_DMG_MULT}.0/S`, sub: `${BEACON_METAMORPH_DMG_MULT}x BONUS`, tone: 'cannon' },
      { label: 'SHIELD / TIME', value: `${BEACON_SHIELD_MAX_HP} HP`, sub: `${BEACON_DURATION}s (${BEACON_SHIELD_POST_DUR}s POST)`, tone: 'def' }
    ],
    specRows: [
      { label: 'HOW TO USE', value: 'Tap 1 launches sweeping orb • Tap 2 anchors it anywhere' },
      { label: 'SHIELD', value: `+1 HP on Pulse 1 & every ${BEACON_SHIELD_PULSE_STRIDE} pulses (lasts ${BEACON_SHIELD_POST_DUR}s after last expires)` },
      { label: 'STRONG VS', value: `Metamorphs (${BEACON_METAMORPH_DMG_MULT}x DMG)`, tone: 'strong' },
      { label: 'HOW TO GET', value: `${_fmtSec(BEACON_POWERUP_START_SECTOR)}+ • ${_fmtPct(METAMORPH_DROP_BEACON)} Metamorph • Light Prism pool` }
    ],
    fullDesc: `Signal-teal & glitch-magenta Pulse Beacon Capsule (${_fmtSec(BEACON_POWERUP_START_SECTOR)}+ • ${_fmtPct(METAMORPH_DROP_BEACON)} Metamorph drop, plus floating capsules, 1UP reserves & Light Prism pool) — press Fire once to launch a rapid vertical Monolith Diamond targeting orb sweeping up and down relative to your ship, move freely to align it anywhere on the field, and press Fire again to anchor it for ${BEACON_DURATION}s (timer pauses during banners & wave gaps; up to ${BEACON_MAX_ACTIVE} Beacons can exist simultaneously). Emits an octagonal ${BEACON_PULSE_RADIUS}px pulse wave every ${BEACON_PULSE_INTERVAL}s dealing ${BEACON_PULSE_DMG}.0 dmg (${BEACON_PULSE_DMG * BEACON_METAMORPH_DMG_MULT}.0 dmg / ${BEACON_METAMORPH_DMG_MULT}x vs Metamorphs!), popping capsules in range, and granting +1 HP Beacon Shield on Pulse 1 and once every ${BEACON_SHIELD_PULSE_STRIDE} pulses thereafter (up to ${BEACON_SHIELD_MAX_HP} HP max, ${BEACON_SHIELD_IFRAMES}s hit i-frames). Once your last deployed Beacon disappears, any remaining Beacon Shield lasts for ${BEACON_SHIELD_POST_DUR} seconds.`,
    desc: ''
  },
  {
    id: 'CAPSULE_FORCEFIELD',
    name: 'FORCEFIELD',
    capsuleName: 'FORCEFIELD CAPSULE',
    badge: `POWER-UP • ${_fmtSec(FORCEFIELD_POWERUP_START_SECTOR)}+`,
    badgeClass: 'forcefield',
    cardClass: 'tier-pwr-forcefield',
    stats: [
      { text: 'PURE DEFENSE', cls: 'emerald' },
      { text: 'AUTO-MATERIALIZE', cls: 'gold' }
    ],
    statBoxes: [
      { label: 'DAMAGE', value: 'NONE', sub: 'DEFENSE ONLY', tone: 'none' },
      { label: 'SHIELD HP', value: `${FORCEFIELD_MAX_HP} HP`, sub: '3-PANEL AEGIS', tone: 'def' },
      { label: 'TOGGLE', value: 'AUTO', sub: 'IDLE = SHIELD', tone: 'ammo' }
    ],
    specRows: [
      { label: 'PROTECTION', value: `Blocks bullets & direct hits (${FORCEFIELD_IFRAMES}s hit i-frames, 0.75s break i-frames)` },
      { label: 'FIRING RULE', value: `Dematerializes (${FORCEFIELD_DEMAT_DUR}s) before shots • Snaps back (${FORCEFIELD_MAT_DUR}s) idle` },
      { label: 'HOW TO GET', value: `${_fmtSec(FORCEFIELD_POWERUP_START_SECTOR)}+ • ${_fmtPct(SENTRY_DROP_FORCEFIELD)} Sentry • Light Prism pool` }
    ],
    fullDesc: `Frost Platinum Forcefield Capsule (${_fmtSec(FORCEFIELD_POWERUP_START_SECTOR)}+ • ${_fmtPct(SENTRY_DROP_FORCEFIELD)} Sentry drop, plus floating capsules, 1UP reserves & Light Prism pool) — pure defense (deals 0 damage). Equips Aurex with a ${FORCEFIELD_MAX_HP}-HP 3-Panel Hard-Light Aegis that absorbs incoming enemy bullets and direct collisions (${FORCEFIELD_IFRAMES}s per-hit i-frames so overlapping hits never shred multiple HP at once; grants 0.75s pilot invincibility when shattered). Automatically materializes in ${FORCEFIELD_MAT_DUR}s whenever you stop shooting; pressing Fire rapidly dematerializes the barrier first (${FORCEFIELD_DEMAT_DUR}s) before weapons fire, and releasing Fire snaps the Forcefield right back online.`,
    desc: ''
  },
  {
    id: 'CAPSULE_CIPHER',
    name: 'BIT RENDER',
    capsuleName: 'CIPHER CAPSULE',
    badge: `POWER-UP • ${_fmtSec(CIPHER_POWERUP_START_SECTOR)}+`,
    badgeClass: 'cipher',
    cardClass: 'tier-pwr-cipher',
    stats: [
      { text: 'CRIMSON X-SLASH', cls: 'warn' },
      { text: 'STACKABLE', cls: 'emerald' }
    ],
    statBoxes: [
      { label: 'SLASH DMG', value: `${BIT_RENDER_DMG}.0`, sub: 'PER X-CROSS', tone: 'dmg' },
      { label: 'AMMO', value: `${BIT_RENDER_MAX_SHOTS}`, sub: `${BIT_RENDER_FIRE_INTERVAL}s CADENCE`, tone: 'ammo' },
      { label: 'X SPAN', value: `${Math.round(BIT_RENDER_BASE_DIAMETER * BIT_RENDER_LEN_MIN)}–${Math.round(BIT_RENDER_BASE_DIAMETER * BIT_RENDER_LEN_MAX)}px`, sub: `${BIT_RENDER_SPEED_MULT}x BOLT SPD`, tone: 'cannon' }
    ],
    specRows: [
      { label: 'ATTACK SPEED', value: `${BIT_RENDER_FIRE_INTERVAL}s charge cycle per X-cross shot (replaces regular bolts)` },
      { label: 'DUAL FIGHTER', value: `${BIT_RENDER_DUAL_FIRE_INTERVAL}s cadence • ${BIT_RENDER_DUAL_MAX_SHOTS} shots (+${BIT_RENDER_DUAL_MAX_SHOTS - BIT_RENDER_MAX_SHOTS} right away if upgraded mid-gauge; kept if >${BIT_RENDER_MAX_SHOTS} on ship loss) • Alternating L/R nose fire`, tone: 'strong' },
      { label: 'IMPACT EFFECT', value: 'Pixelated dark-red, crimson, purple & blue X-slash cleaving intersecting foes' },
      { label: 'HOW TO GET', value: `${_fmtSec(CIPHER_POWERUP_START_SECTOR)}+ • ${_fmtPct(BIT_BUG_DROP_CIPHER)} Bit Bug lineage clear • ${_fmtPct(WRAITH_DROP_CIPHER)} Wraith • Light Prism pool` }
    ],
    fullDesc: `Dark-red, crimson, dark-purple & dark-blue Cipher Capsule (${_fmtSec(CIPHER_POWERUP_START_SECTOR)}+ • ${_fmtPct(BIT_BUG_DROP_CIPHER)} drop when clearing a Bit Bug lineage, plus floating capsules, 1UP reserves & Light Prism pool) — replaces regular Aurex bolts with ${BIT_RENDER_MAX_SHOTS} conserved high-velocity cross-bolts (${BIT_RENDER_SPEED_MULT}x regular Aurex shot speed) on a ${BIT_RENDER_FIRE_INTERVAL}s charge cycle (still stacks with other power-ups). Landing a hit carves a razor-sharp pixelated cross "X" slash in dark red, crimson, subtle dark purple & dark blue, with each arm rolling a random tip-to-tip length between 10% shorter and 30% longer than the Lightning Cannon AoE diameter (${Math.round(BIT_RENDER_BASE_DIAMETER * BIT_RENDER_LEN_MIN)}–${Math.round(BIT_RENDER_BASE_DIAMETER * BIT_RENDER_LEN_MAX)}px), dealing ${BIT_RENDER_DMG}.0 damage to every enemy, wing, shield & Null Thread it cuts (once per X).`,
    desc: ''
  },
  {
    id: 'CAPSULE_RAZOR',
    name: 'WING BLADES',
    capsuleName: 'RAZOR CAPSULE',
    badge: `POWER-UP • ${_fmtSec(RAZOR_POWERUP_START_SECTOR)}+`,
    badgeClass: 'razor',
    cardClass: 'tier-pwr-razor',
    stats: [
      { text: 'DEFLECT + MELEE', cls: 'emerald' },
      { text: 'SHIELD LAYER', cls: 'warn' }
    ],
    statBoxes: [
      { label: 'SOLO WINGS', value: `${WING_BLADES_SOLO_USES_EACH} x${WING_BLADES_SOLO_COUNT}`, sub: `${WING_BLADES_SOLO_USES} • NO TIMER`, tone: 'ammo' },
      { label: 'SLICE DMG', value: `${WING_BLADES_SOLO_DMG.toFixed(0)} / ${WING_BLADES_DUAL_DMG.toFixed(0)}`, sub: 'SOLO / DUAL', tone: 'dmg' },
      { label: 'DUAL SWORDS', value: `${WING_BLADES_DUAL_USES_EACH} x${WING_BLADES_DUAL_COUNT}`, sub: `${WING_BLADES_DUAL_USES} • NO TIMER`, tone: 'strong' }
    ],
    specRows: [
      { label: 'SOLO MODE', value: `2 bladed wings per side (${WING_BLADES_SOLO_USES_EACH} uses per wing, ${WING_BLADES_SOLO_USES} total, NO timer) — deflects & ricochets projectiles & blitzing Botnets, deals ${WING_BLADES_SOLO_DMG} dmg per ${WING_BLADES_HIT_INTERVAL}s; each wing breaks individually at 0` },
      { label: 'DUAL FIGHTER', value: `Transforms into ${WING_BLADES_DUAL_COUNT} giant clockwise-spinning SPINNING SWORDS dealing ${WING_BLADES_DUAL_DMG} dmg per slice (${WING_BLADES_DUAL_USES_EACH} uses per sword, ${WING_BLADES_DUAL_USES} total, NO timer; +${WING_BLADES_DUAL_USES - WING_BLADES_SOLO_USES} if upgraded mid-pickup, excess kept on ship loss)`, tone: 'strong' },
      { label: 'RICOCHET DMG', value: `${WING_BLADES_DEFLECT_DMG} dmg standard projectiles • ${WING_BLADES_DEFLECT_BOTNET_DMG} dmg blitzing Botnets • ${WING_BLADES_DEFLECT_SNIPER_DMG} dmg Metamorph snipers`, tone: 'buff' },
      { label: 'SHIELD TAG', value: 'Counts as a shield layer — FATAL.ERR contact wipes all active blades immediately', tone: 'warn' },
      { label: 'HOW TO GET', value: `${_fmtSec(RAZOR_POWERUP_START_SECTOR)}+ • ${_fmtPct(WRAITH_DROP_RAZOR)} Wraith • Light Prism pool` }
    ],
    fullDesc: `Liquid-mercury & mirror-chrome Razor Capsule (${_fmtSec(RAZOR_POWERUP_START_SECTOR)}+ • ${_fmtPct(WRAITH_DROP_RAZOR)} drop from Wraiths, plus floating capsules, 1UP reserves & Light Prism pool) — equips your solo Aurex Fighter with 2 bladed wings on each side that deflect & ricochet incoming projectiles and blitzing Botnets back into enemies (${WING_BLADES_DEFLECT_DMG} dmg standard shots/blades/orbs, ${WING_BLADES_DEFLECT_BOTNET_DMG} dmg blitzing Botnets, ${WING_BLADES_DEFLECT_SNIPER_DMG} dmg Metamorph snipers) and slice touching enemies for ${WING_BLADES_SOLO_DMG} dmg every ${WING_BLADES_HIT_INTERVAL}s. Each of the ${WING_BLADES_SOLO_COUNT} wings holds ${WING_BLADES_SOLO_USES_EACH} uses (${WING_BLADES_SOLO_USES} total) with NO timer and shatters individually once depleted. While Dual Fighter is active, they forge into ${WING_BLADES_DUAL_COUNT} oversized clockwise-spinning SPINNING SWORDS dealing ${WING_BLADES_DUAL_DMG} dmg per slice with ${WING_BLADES_DUAL_USES_EACH} uses each (${WING_BLADES_DUAL_USES} total, NO timer). Upgrading to Dual mid-pickup adds +${WING_BLADES_DUAL_USES_EACH - WING_BLADES_SOLO_USES_EACH} uses per wing (capped at ${WING_BLADES_DUAL_USES_EACH}), and losing a fighter preserves remaining uses. Both forms count as active shields and can be wiped instantly by FATAL.ERR contact.`,
    desc: ''
  },
  {
    id: 'CAPSULE_PURGE',
    name: 'FORCE QUIT',
    capsuleName: 'PURGE CAPSULE',
    badge: `POWER-UP • ${_fmtSec(PURGE_POWERUP_START_SECTOR)}+`,
    badgeClass: 'ghost',
    cardClass: 'tier-pwr-purge',
    stats: [
      { text: 'ZONE TERMINATOR', cls: 'gold' },
      { text: 'BURN-IMMUNE', cls: 'emerald' }
    ],
    statBoxes: [
      { label: 'ZONE SELECT', value: 'NO TIMER', sub: 'ENEMY / DODGE', tone: 'buff' },
      { label: 'PURGE TIME', value: `${FORCE_QUIT_DUR.toFixed(1)}s`, sub: 'FREE TO FIRE', tone: 'ammo' },
      { label: 'EFFECT', value: `${FORCE_QUIT_LIMIT_BY_LIVES[1]}–${FORCE_QUIT_LIMIT_BY_LIVES[4]} / ALL`, sub: 'BY LIVES', tone: 'cannon' }
    ],
    specRows: [
      { label: 'HOW TO USE', value: 'Alternates between Enemy Zone & Player Dodge Zone (no timer) — tap Fire to lock' },
      { label: 'ENTITY CAP', value: `1♥:${FORCE_QUIT_LIMIT_BY_LIVES[1]} • 2♥:${FORCE_QUIT_LIMIT_BY_LIVES[2]} • 3♥:${FORCE_QUIT_LIMIT_BY_LIVES[3]} • 4♥:${FORCE_QUIT_LIMIT_BY_LIVES[4]} • 5♥:ALL random entities (incl. split bugs, segments & Legion Botnets)` },
      { label: 'IMMUNITY', value: 'Ghost Process 2nd form (FATAL.ERR) is immune to Force Quit', tone: 'warn' },
      { label: 'PURGE FIELD', value: `Staggered ${FORCE_QUIT_DUR.toFixed(1)}s wipe (also clears zone hazards); free to fire while purging!` },
      { label: 'SPECIAL', value: 'Works even while Fatal.ERR burns & disables your Power-Up Gauge!', tone: 'strong' },
      { label: 'HOW TO GET', value: `${_fmtSec(PURGE_POWERUP_START_SECTOR)}+ • ${_fmtPct(GHOST_DROP_PURGE)} Ghost Process / Fatal.ERR • Light Prism pool` }
    ],
    fullDesc: `Obsidian Aurora Purge Capsule (${_fmtSec(PURGE_POWERUP_START_SECTOR)}+ • ${_fmtPct(GHOST_DROP_PURGE)} Ghost Process & Fatal.ERR drop, plus floating capsules, 1UP reserves & Light Prism pool) — once activated, an Obsidian Aurora glitch zone preview alternates between the upper Enemy Zone and lower Player Dodge Zone with no placement timer. Tap Fire to engulf the highlighted zone in a glitch containment field for ${FORCE_QUIT_DUR.toFixed(1)}s (you can continue firing while purging!), clearing projectiles, threads, Enforcer Wings & protruding shields while randomly terminating enemy entities scaled to your remaining lives: ${FORCE_QUIT_LIMIT_BY_LIVES[1]} at 1 life, ${FORCE_QUIT_LIMIT_BY_LIVES[2]} at 2 lives, ${FORCE_QUIT_LIMIT_BY_LIVES[3]} at 3 lives (default), ${FORCE_QUIT_LIMIT_BY_LIVES[4]} at 4 lives, and ALL purgeable entities at 5 lives — counting individual cell-divided Bit Bugs, individual serpent segments, and Mirai Legion Botnets. Ghost Process 2nd form (FATAL.ERR) is immune to Force Quit! Still usable during Fatal.ERR's 8-second burning-gauge power-up lockout.`,
    desc: ''
  },
  {
    id: 'DRONE',
    name: 'DRONE',
    badge: 'NORMAL',
    badgeClass: 'basic',
    cardClass: 'tier-basic',
    stats: [
      { text: 'HP: 1', cls: '' },
      { text: 'PTS: 50 / 100', cls: 'gold' },
      { text: 'DROP: 0.1%', cls: '' }
    ],
    desc: `Geometric lower-rank scouts that swarm in sweeping dives. Fragile in combat, with a rare 0.1% capsule drop chance starting in ${_fmtSec(CYAN_POWERUP_START_SECTOR)} Wave ${CYAN_POWERUP_START_WAVE}.`
  },
  {
    id: 'INTERCEPTOR',
    name: 'INTERCEPTOR',
    badge: 'NORMAL',
    badgeClass: 'basic',
    cardClass: 'tier-basic',
    stats: [
      { text: 'HP: 1', cls: '' },
      { text: 'PTS: 80 / 160', cls: 'gold' },
      { text: 'DROP: 0.1%', cls: '' }
    ],
    desc: 'Mid-row assault interceptors that dive in wide arcs while firing amber plasma bolts.'
  },
  {
    id: 'SPOOF',
    name: 'SPOOF',
    badge: `NORMAL • ${_fmtSec(SPOOF_START_SECTOR)} W${SPOOF_START_WAVE}+`,
    badgeClass: 'spoof',
    cardClass: 'tier-spoof',
    stats: [
      { text: `HP: ${SPOOF_HP}`, cls: '' },
      { text: `NO BULLETS • ${SPOOF_DIVE_SPEED_MULT}x SPD & RATE`, cls: 'warn' },
      { text: 'FAKE-OUT SWOOPS', cls: 'emerald' },
      { text: `${_fmtPct(SPOOF_EARLY_BREAK_CHANCE)} EARLY BREAK`, cls: 'gold' }
    ],
    desc: `Holographic decoy scout debuting in ${_fmtSec(SPOOF_START_SECTOR)} Wave ${SPOOF_START_WAVE} (${SPOOF_HP} HP). Carries no ranged weapon, relying on high-pressure bluff dives at ${SPOOF_DIVE_SPEED_MULT}x speed and ${SPOOF_DIVE_RATE_MULT}x standard frequency with two fake-out styles — either snapping back to formation mid-swoop in a mirage flicker, or committing deep toward the bottom before whipping through a tight low-altitude U-turn scoop and climbing straight back up the flank into formation. Has a ${_fmtPct(SPOOF_EARLY_BREAK_CHANCE)} chance to break off its wave-entry flight path early and dive immediately.`
  },
  {
    id: 'BOTNET',
    name: 'BOTNET',
    badge: `NORMAL • ${_fmtSec(BOTNET_START_SECTOR)}+`,
    badgeClass: 'payload',
    cardClass: 'tier-mirai-solo',
    stats: [
      { text: `HP: ${BOTNET_HP}`, cls: '' },
      { text: 'NO BULLETS • BLITZ', cls: 'warn' },
      { text: `${BOTNET_BLITZ_SPEED} px/s STRAIGHT`, cls: 'emerald' },
      { text: 'SWAP-IN • 2% CHALLENGES', cls: '' }
    ],
    desc: `Corrupted Drone-sized malware striker (${_fmtSec(BOTNET_START_SECTOR)}+, ${BOTNET_HP} HP). Appears as a swap-in across normal waves, full formations, and Challenges (2% chance). Does not shoot bullets — waits ${BOTNET_POST_ENTRY_MIN_DELAY}-${BOTNET_POST_ENTRY_MAX_DELAY}s after flying into formation (entry & re-entry), then locks onto a non-invulnerable player or clone (cannot lock onto blinking i-frames) and blitzes straight at Plasma Ring speed (${BOTNET_BLITZ_SPEED} px/s, no homing). In Challenges, present Botnets take turns blitzing every ${CHALLENGE_BOTNET_BLITZ_MIN}-${CHALLENGE_BOTNET_BLITZ_MAX}s and rejoin on a ${BOTNET_CHALLENGE_REJOIN_DUR}s timer.`
  },
  {
    id: 'V1_ENFORCER',
    name: 'V1 ENFORCER',
    badge: 'ADVANCED',
    badgeClass: 'commander',
    cardClass: 'tier-commander',
    stats: [
      { text: `HP: ${V1_ENFORCER_HP}`, cls: '' },
      { text: 'PTS: 150 / 400', cls: 'gold' },
      { text: 'FLUX/NULL SYNERGY', cls: 'warn' },
      { text: 'TRACTOR BEAM', cls: 'emerald' }
    ],
    desc: `Advanced-tier arch commander (${V1_ENFORCER_HP} HP, 20% slower movement, lower fire rate). Deploys a Tractor Beam to capture your Aurex Fighter. At 1 HP near a Cyan Enforcer it shifts Cyan and bursts an AOE +30% speed buff on death; near a Red Enforcer it shifts Red and bursts an AOE +33% HP buff on death.`
  },
  {
    id: 'LANCER',
    name: 'LANCER',
    badge: `ADVANCED • ${_fmtSec(LANCER_START_SECTOR)} W${LANCER_START_WAVE}+`,
    badgeClass: 'lancer',
    cardClass: 'tier-lancer',
    stats: [
      { text: `HP: ${LANCER_HP}`, cls: '' },
      { text: 'TWIN VERTICAL BARRAGE', cls: 'gold' },
      { text: 'STEPPED LANE ADVANCE', cls: 'warn' }
    ],
    desc: `Armored twin-rail siege striker debuting in ${_fmtSec(LANCER_START_SECTOR)} Wave ${LANCER_START_WAVE} (${LANCER_HP} HP). Fires twin plasma bolts straight down at a measured, deliberate cadence. On attack runs, it locks a vertical lane and executes a stepped, stop-and-surge marching descent while swaying side-to-side — firing periodic dual downward shots until cycling off the bottom edge.`
  },
  {
    id: 'CENTOID',
    name: 'CENTOID',
    badge: `ADVANCED • ${_fmtSec(CENTOID_START_SECTOR)}+`,
    badgeClass: 'player',
    cardClass: 'tier-centoid',
    stats: [
      { text: `${CENTOID_SEGMENTS} SEGMENTS`, cls: '' },
      { text: `HEAD: ${CENTOID_HEAD_HP} HP / SEG: 1 HP`, cls: 'gold' },
      { text: 'HEADSHOT = INSTA-CLEAR', cls: 'emerald' },
      { text: `SPLITS (MAX ${CENTOID_MAX_SPLITS})`, cls: 'warn' }
    ],
    desc: `Green & gold ${CENTOID_SEGMENTS}-segment cyber-serpent (${_fmtSec(CENTOID_START_SECTOR)}+). Reinforced ${CENTOID_HEAD_HP} HP head with 1 HP body segments and 50% resistance to Arc Wave & Arc Cannon. Zig-zags horizontally across the arena, stepping down and rebounding upward at the bottom. Destroy the head to erase the entire Centoid at once without splitting!`
  },
  {
    id: 'ALPHA_CENTOID',
    name: 'SUPER CENTOID',
    badge: `ELITE • ${_fmtSec(ALPHA_CENTOID_START_SECTOR)}+`,
    badgeClass: 'deploy',
    cardClass: 'tier-alpha',
    stats: [
      { text: `${SUPER_CENTOID_SEGMENTS} SEGMENTS`, cls: 'warn' },
      { text: `HEAD: ${SUPER_CENTOID_HEAD_HP} HP / SEG: ${ALPHA_CENTOID_SEG_HP} HP`, cls: 'gold' },
      { text: '50% ARC RESIST', cls: '' },
      { text: `DROP: ${_fmtPct(ALPHA_CENTOID_DROP_CHANCE)} CLONES`, cls: 'emerald' }
    ],
    desc: `Elite dark-blue, purple & pink ${SUPER_CENTOID_SEGMENTS}-segment serpent (${_fmtSec(ALPHA_CENTOID_START_SECTOR)}+) with a ${SUPER_CENTOID_HEAD_HP} HP head, ${ALPHA_CENTOID_SEG_HP} HP body segments, and 50% resistance to Arc Wave & Arc Cannon. Snaps along sharp 90° corridors like Null Threads; splitting caps at ${CENTOID_MAX_SPLITS} living snakes and headshots erase the entire chain. ${_fmtPct(ALPHA_CENTOID_DROP_CHANCE)} chance to drop Fighter Clones.`
  },
  {
    id: 'CENTOPHAGE',
    name: 'CENTOPHAGE',
    badge: `MASTER • ${_fmtSec(CENTOPHAGE_START_SECTOR)}+`,
    badgeClass: 'centophage',
    cardClass: 'tier-centophage',
    stats: [
      { text: `${CENTOPHAGE_SEGMENTS}+ SEGMENTS`, cls: 'emerald' },
      { text: `HEAD: ${CENTOPHAGE_HEAD_HP} HP / SEG: ${CENTOPHAGE_SEG_HP} HP`, cls: 'warn' },
      { text: `${CENTOPHAGE_SPEED_MULT}x SPD • 50% ARC RESIST`, cls: 'gold' },
      { text: `DROP: ${_fmtPct(CENTOPHAGE_DROP_PLASMA)}P / ${_fmtPct(CENTOPHAGE_DROP_CLONE)}C / ${_fmtPct(CENTOPHAGE_DROP_LIGHTNING)}L`, cls: '' }
    ],
    desc: `Master-tier parasitic Overlord Centoid (${_fmtSec(CENTOPHAGE_START_SECTOR)}+, 50% resistant to Arc Wave & Arc Cannon) moving ${CENTOPHAGE_SPEED_MULT}x faster than Centoids & Super Centoids. Every ${CENTOPHAGE_CHECK_INTERVAL}s rolls ${_fmtPct(CENTOPHAGE_CHASE_CHANCE)} to hunt a non-Centoid entity (${CENTOPHAGE_FAIL_COOLDOWN}s cooldown on miss) and devour it to grow: +1 segment for Normal, +2 for Advanced, and +3 for Elite prey! Independent drops: ${_fmtPct(CENTOPHAGE_DROP_PLASMA)} Plasma Rings, ${_fmtPct(CENTOPHAGE_DROP_CLONE)} Clones, ${_fmtPct(CENTOPHAGE_DROP_LIGHTNING)} Chain Lightning.`
  },
  {
    id: 'BIT_BUG',
    name: 'BIT BUG',
    badge: `ELITE • ${_fmtSec(BIT_BUG_START_SECTOR)}+`,
    badgeClass: 'cipher',
    cardClass: 'tier-bitbug',
    stats: [
      { text: `HP: ${BIT_BUG_INIT_HP} -> ${BIT_BUG_CLONE_HP}`, cls: '' },
      { text: `1->${BIT_BUG_SPLIT_COUNT} (${BIT_BUG_SPLIT_MIN.toFixed(0)}–${BIT_BUG_SPLIT_MAX.toFixed(0)}s • ${_fmtPct(BIT_BUG_DOUBLE_SPLIT_CHANCE)} x2)`, cls: 'warn' },
      { text: '75% LASER & ARC RESIST', cls: 'warn' },
      { text: `DROP: ${_fmtPct(BIT_BUG_DROP_CIPHER)}C / ${_fmtPct(BIT_BUG_DROP_BEACON)}B`, cls: 'gold' }
    ],
    desc: `Alien digital grid crawler (${_fmtSec(BIT_BUG_START_SECTOR)}+, max ${BIT_BUG_MAX_INITIAL} per round start). Materializes straight into position from thin air (matching standard wave-entry timing) at ${BIT_BUG_INIT_HP} HP in Cipher crimson/purple/blue armor and never shoots. Immediately begins walking across the grid once materialized while each initial bug independently counts down ${BIT_BUG_FIRST_SPLIT_MIN.toFixed(0)}–${BIT_BUG_FIRST_SPLIT_MAX.toFixed(0)}s before dividing into ${BIT_BUG_SPLIT_COUNT} blue/purple/red ${BIT_BUG_CLONE_HP}-HP crawlers. Every division rolls a ${_fmtPct(BIT_BUG_DOUBLE_SPLIT_CHANCE)} chance for 2 daughters to stay fertile instead of 1 (marked by a pulsing red core), and each fertile bug independently divides every ${BIT_BUG_SPLIT_MIN.toFixed(0)}–${BIT_BUG_SPLIT_MAX.toFixed(0)}s (unsynchronized, up to ${BIT_BUG_MAX_DIVISIONS} generations, capped at ${BIT_BUG_MAX_LINEAGE_ALIVE} living per lineage). Defeating any fertile Bit Bug before max divisions rolls a ${_fmtPct(BIT_BUG_DEATH_SPLIT_CHANCE)} chance to immediately split 1→${BIT_BUG_SPLIT_COUNT} with ${BIT_BUG_DEATH_SPLIT_IFRAMES.toFixed(1)}s spawn invincibility frames (suppressed by Force Quit). Both initial and divided Bit Bugs resist Continuous Laser & all Arc Wave / Arc Cannon damage by 75%. Initial Bit Bugs cannot be infected by Polymorphs or Mirai Legions (cell-divided clones can still be infected). Clearing a full lineage rolls ${_fmtPct(BIT_BUG_DROP_CIPHER)} Cipher Capsule (Bit Render) and ${_fmtPct(BIT_BUG_DROP_BEACON)} Pulse Beacon.`
  },
  {
    id: 'GHOST_PROCESS',
    name: 'GHOST PROCESS',
    badge: `ELITE • ${_fmtSec(GHOST_PROCESS_START_SECTOR)}+`,
    badgeClass: 'ghost',
    cardClass: 'tier-ghost',
    stats: [
      { text: `HP: ${GHOST_PROCESS_HP} / ${GHOST_FATAL_HP} (FATAL.ERR)`, cls: 'warn' },
      { text: `${GHOST_TRANSFORM_DELAY.toFixed(0)}s MORPH • ${GHOST_FATAL_LOCK_DUR.toFixed(0)}s LOCK`, cls: 'gold' },
      { text: '2-HIT FIREBALL MARK', cls: 'emerald' },
      { text: `DROP: ${_fmtPct(GHOST_DROP_PURGE)} PURGE`, cls: '' }
    ],
    desc: `Obsidian Aurora floating glitch skull (${_fmtSec(GHOST_PROCESS_START_SECTOR)}+, ${GHOST_PROCESS_HP} HP) drifting at electro-ball speed and wrapping off-screen to emerge from another edge (never counts as re-entry). Fires oversized 3x glitch fireballs (2 hits to kill!): the 1st unshielded hit burns your Power-Up Gauge (${GHOST_FATAL_BURN_DUR.toFixed(0)}s) and marks you with a subtle burning aura for ${GHOST_FIRE_AURA_DUR.toFixed(0)}s — hitting a 2nd fireball or ANY Ghost/Fatal.ERR death explosion while marked kills you! Defeating 1st form bursts a ${GHOST_BLAST_RADIUS}px glitch flame cutting power-up DMG by 50% for ${GHOST_BLAST_DEBUFF_DUR.toFixed(0)}s. If alive for ${GHOST_TRANSFORM_DELAY.toFixed(0)}s (max 1 active at a time), mutates into distorted 2nd form FATAL.ERR (${GHOST_FATAL_HP} HP, no ranged shots): locks on at 100% chance ${GHOST_FATAL_FIRST_LOCK_MIN.toFixed(0)}–${GHOST_FATAL_FIRST_LOCK_MAX.toFixed(0)}s after morphing for ${GHOST_FATAL_LOCK_DUR.toFixed(0)}s at half speed, then enters a ${GHOST_FATAL_LOCK_COOLDOWN.toFixed(0)}s cooldown (regenerating ${GHOST_FATAL_REGEN_AMT} HP every ${GHOST_FATAL_REGEN_INTERVAL}s for ${GHOST_FATAL_REGEN_DUR.toFixed(0)}s) before retrying lock-on at ${_fmtPct(GHOST_FATAL_RELOCK_CHANCE)}. Touching FATAL.ERR wipes ALL shields at once (including Prism Shields), or deducts 2 lives if unshielded! FATAL.ERR is immune to Force Quit. Defeating FATAL.ERR bursts a ${GHOST_FATAL_BLAST_RADIUS}px (+32% vs 1st form) glitch flame that lingers for an additional ${GHOST_FATAL_LINGER_MIN.toFixed(0)}–${GHOST_FATAL_LINGER_MAX.toFixed(0)}s, burning your Power-Up Gauge for ${GHOST_FATAL_BURN_DUR.toFixed(0)}s (only Force Quit / Purge allowed). ${_fmtPct(GHOST_DROP_PURGE)} Purge Capsule drop.`
  },
  {
    id: 'WRAITH',
    name: 'WRAITH',
    badge: `ELITE • ${_fmtSec(WRAITH_START_SECTOR)}+`,
    badgeClass: 'razor',
    cardClass: 'tier-wraith',
    stats: [
      { text: `HP: ${WRAITH_HP}`, cls: '' },
      { text: `${WRAITH_FAST_SPEED} px/s • FASTEST`, cls: 'emerald' },
      { text: 'BLOCKS HOMING / PLASMA', cls: 'warn' },
      { text: `DROP: ${_fmtPct(WRAITH_DROP_RAZOR)}R / ${_fmtPct(WRAITH_DROP_CIPHER)}C`, cls: 'gold' }
    ],
    desc: `Liquid-mercury 6-winged bladed dragonfly striker (${_fmtSec(WRAITH_START_SECTOR)}+, ${WRAITH_HP} HP) — the fastest-moving enemy in the Nexus, occasionally darting between vantage points at blistering speed. Every ${WRAITH_ATTACK_INTERVAL.toFixed(0)}s it rolls ${_fmtPct(WRAITH_ATTACK_CHANCE)} to unleash a Ranged or Melee assault. RANGED: detaches ${WRAITH_RANGED_BLADES} bladed wings either all at once tightly aimed around your fighter OR in a rapid left-to-right / right-to-left sweep (${WRAITH_RANGED_COOLDOWN.toFixed(0)}s cooldown to regrow; slows to normal ship speed while blades are detached). Detached blades intercept & block Homing Missiles! MELEE: swoops near your fighter spinning its 6 wings like a high-speed rotor that rapidly shreds shields and deflects Plasma Rings, performing ${WRAITH_MELEE_BLITZ_COUNT} short-range moderate-speed blitzes that stop on each targeted point before retargeting — then climbs back into formation for a ${WRAITH_MELEE_COOLDOWN.toFixed(0)}s cooldown. Drops: ${_fmtPct(WRAITH_DROP_RAZOR)} Razor Capsule (Wing Blades), ${_fmtPct(WRAITH_DROP_CIPHER)} Cipher Capsule (Bit Render).`
  },
  {
    id: 'SENTRY',
    name: 'SENTRY',
    badge: `ELITE • ${_fmtSec(SENTRY_START_SECTOR)}+`,
    badgeClass: 'sentry',
    cardClass: 'tier-sentry',
    stats: [
      { text: `HULL: ${SENTRY_HP} HP`, cls: '' },
      { text: `BYTESHIELD: ${SENTRY_SHIELD_HP} HP`, cls: 'emerald' },
      { text: '2x SLOWER SHIELDED', cls: 'warn' },
      { text: `DROP: ${_fmtPct(SENTRY_DROP_FORCEFIELD)}F / ${_fmtPct(SENTRY_DROP_PURPLE)}A / ${_fmtPct(SENTRY_DROP_PLASMA)}P`, cls: 'gold' }
    ],
    desc: `Swap-in front/mid-line Frost Platinum tactical vanguard fighter (${_fmtSec(SENTRY_START_SECTOR)}+, ${SENTRY_HP} HP hull). Appears via the 5% cost-based wave swap pool (repositioning to the vanguard whenever swapped into a wave). Flies in unshielded, then projects a wide curved ${SENTRY_SHIELD_HP}-HP 3-Panel ByteShield (moving 2x slower while shielded). ByteShields block Continuous Laser piercing, stop Arc Waves from phasing through, cannot be chained by Chain Lightning, and bounce Plasma Rings off! Every ${SENTRY_FIRE_CHECK_INTERVAL}s rolls ${_fmtPct(SENTRY_FIRE_CHANCE)} to dematerialize its shield, fire ${SENTRY_BURST_COUNT} shots (${SENTRY_BURST_INTERVAL}s apart), and re-materialize. Drops: ${_fmtPct(SENTRY_DROP_FORCEFIELD)} Forcefield, ${_fmtPct(SENTRY_DROP_PURPLE)} Arc Wave, ${_fmtPct(SENTRY_DROP_PLASMA)} Plasma Rings.`
  },
  {
    id: 'PULSAR',
    name: 'PULSAR',
    badge: `ELITE • ${_fmtSec(PULSAR_START_SECTOR)}+`,
    badgeClass: 'commander',
    cardClass: 'tier-pulsar',
    stats: [
      { text: `HP: ${PULSAR_HP}`, cls: '' },
      { text: `${PULSAR_JAM_DUR}s FIRE JAM ORBS`, cls: 'warn' },
      { text: `${PULSAR_SPARK_SLOW_DUR}s 2x SLOW SPARKS`, cls: '' },
      { text: `DROP: ${_fmtPct(PULSAR_DROP_CHANCE)} LIGHTNING`, cls: 'gold' }
    ],
    desc: `Yellow elite-sized fighter with twin lightning rods (${_fmtSec(PULSAR_START_SECTOR)}+). 50% resistant to Chain Lightning & Electro Ball Cannon and immune to Lightning chaining! Drops leaf-falling electro balls every ${PULSAR_FIRE_INTERVAL}s that jam your firing for ${PULSAR_JAM_DUR}s (no HP damage), and explodes on death into downward sparks that halve fire rate for ${PULSAR_SPARK_SLOW_DUR}s. ${_fmtPct(PULSAR_DROP_CHANCE)} chance to drop Chain Lightning.`
  },
  {
    id: 'POLYMORPH',
    name: 'POLYMORPH',
    badge: `ELITE • ${_fmtSec(POLYMORPH_START_SECTOR)}+`,
    badgeClass: 'payload',
    cardClass: 'tier-mirai-solo',
    stats: [
      { text: `HP: ${POLYMORPH_HP}`, cls: '' },
      { text: '33% LASER RESIST', cls: 'warn' },
      { text: `${_fmtPct(SOLO_POLY_PAYLOAD_DROP)} ZERO-DAY DROP`, cls: 'gold' },
      { text: 'KILL TO RELEASE', cls: 'emerald' }
    ],
    desc: `Master-sized shifting prism malware engine (${_fmtSec(POLYMORPH_START_SECTOR)}+, ${POLYMORPH_HP} HP, 33% resistant to Continuous Laser). Appears as a swap-in across normal waves, full formations, and Challenges (2% chance). In sector waves, ${POLYMORPH_FORMATION_INFECT_DELAY}s after flying into formation (when out of Botnets), it magnetizes & infects up to ${POLYMORPH_MAX_BOTNETS} Normal–Elite tier entities at once into personal Botnets and fires them one at a time every ${POLYMORPH_BOTNET_FIRE_INTERVAL}s (Challenge solo Polymorphs must be visible on screen first). Defeating it pushes its surviving Botnets outward from orbit as they restore to their original enemies and rolls a ${_fmtPct(SOLO_POLY_PAYLOAD_DROP)} Zero-Day Payload drop (or 4% random unlocked capsule)!`
  },
  {
    id: 'METAMORPH',
    name: 'METAMORPH',
    badge: `MASTER • ${_fmtSec(METAMORPH_START_SECTOR)}+`,
    badgeClass: 'metamorph',
    cardClass: 'tier-metamorph',
    stats: [
      { text: `HP: ${METAMORPH_HP}`, cls: 'warn' },
      { text: `SNIPER (${METAMORPH_FIRE_MIN_INTERVAL}-${METAMORPH_FIRE_MAX_INTERVAL}s • FRIENDLY FIRE)`, cls: 'gold' },
      { text: `24 HP: -75% PWR • 12 HP: DOWNLOAD +12 HP`, cls: 'emerald' },
      { text: `DROP: ${_fmtPct(METAMORPH_DROP_BEACON)}B / ${_fmtPct(METAMORPH_DROP_PAYLOAD)}Z / ${_fmtPct(METAMORPH_DROP_PLASMA)}P / ${_fmtPct(METAMORPH_DROP_PURPLE)}A`, cls: '' }
    ],
    desc: `Adaptive Master-tier signal-teal & glitch-magenta prism dreadnought (${_fmtSec(METAMORPH_START_SECTOR)}+, ${METAMORPH_HP} HP, takes ${BEACON_METAMORPH_DMG_MULT}x damage from Pulse Beacons). Fires high-velocity lightly-homing sniper lances (${METAMORPH_BULLET_SPEED} px/s) every ${METAMORPH_FIRE_MIN_INTERVAL}–${METAMORPH_FIRE_MAX_INTERVAL}s that rip straight through allies, shields & non-piercable units for ${METAMORPH_SNIPER_ALLY_DMG} friendly-fire dmg (passes through Flux Threads, deals ${METAMORPH_SNIPER_NULL_THREAD_DMG} dmg through Null Threads; ally kills grant no score). At ${METAMORPH_ADAPT_HP} HP, permanently resists the power-up that dealt the most damage by 75% (cannot resist normal Aurex shots). At ${METAMORPH_ABSORB_HP} HP, downloads a random Elite or Master unit's powers while regenerating ${METAMORPH_REGEN_TOTAL} HP (disables sniper in Mirai Legion & Flux/Null Enforcer forms). Drops: ${_fmtPct(METAMORPH_DROP_BEACON)} Pulse Beacon, ${_fmtPct(METAMORPH_DROP_PAYLOAD)} Zero-Day, ${_fmtPct(METAMORPH_DROP_PLASMA)} Plasma Rings, ${_fmtPct(METAMORPH_DROP_PURPLE)} Arc Wave.`
  },
  {
    id: 'MIRAI_LEGION',
    name: 'MIRAI LEGION',
    badge: `MASTER • ${_fmtSec(MIRAI_LEGION_START_SECTOR)}+`,
    badgeClass: 'mirai-legion',
    cardClass: 'tier-mirai-legion',
    stats: [
      { text: `CORE: ${MIRAI_LEGION_POLY_HP} / ${MIRAI_LEGION_DEFENSE_POLY_HP} HP`, cls: 'warn' },
      { text: '33% LASER RESIST • BLOCKS PIERCE', cls: 'emerald' },
      { text: '1/3 SPREAD • OFFENSE BARRAGE', cls: 'gold' },
      { text: `${_fmtPct(MIRAI_POLY_PAYLOAD_DROP)} PAYLOAD DROP`, cls: '' }
    ],
    desc: `Master-tier Polymorph + Botnet mini-formation (${_fmtSec(MIRAI_LEGION_START_SECTOR)}+, immune to Centophage devour) with 8 formations. Both Legion Polymorphs & Legion Botnets resist Continuous Laser by 33% and block Laser piercing! Offensive Legions (Chrome-Violet/Mint, ${MIRAI_LEGION_POLY_HP}-HP core, ≤${MIRAI_OFFENSE_MAX_BOTNETS} ${MIRAI_LEGION_OFFENSE_BOTNET_HP}-HP Botnets) launch fast 1-shot blitzers, and after every ${MIRAI_OFFENSE_SWARM_AFTER_ATTACKS} normal attacks roll ${_fmtPct(MIRAI_OFFENSE_SWARM_CHANCE)} to rapidly barrage ALL available Botnets (re-targeting you on every launch)! Defensive Legions (Coral/Cobalt, ${MIRAI_LEGION_DEFENSE_POLY_HP}-HP core, ≤${MIRAI_DEFENSE_MAX_BOTNETS} ${MIRAI_LEGION_DEFENSE_BOTNET_HP}-HP Botnets) wait ${MIRAI_DEFENSE_ENTRY_FIRE_DELAY}s after entering and fire at a 40% slower cadence (${MIRAI_DEFENSE_ATTACK_MIN.toFixed(1)}–${MIRAI_DEFENSE_ATTACK_MAX.toFixed(1)}s) with half blitz speed. Legion Botnets blitz 20% faster (${Math.round(BOTNET_BLITZ_SPEED * MIRAI_LEGION_BLITZ_SPEED_MULT)} / ${Math.round(BOTNET_BLITZ_SPEED * MIRAI_LEGION_BLITZ_SPEED_MULT * MIRAI_DEFENSE_BLITZ_SPEED_MULT)} px/s), and normal attacks launch either a single aimed Botnet or a simultaneous 3-Botnet triple spread! At 33% HP, the Polymorph shifts remaining Botnets frontward to shield itself. Defeated Botnets can be replaced ${MIRAI_LEGION_REPLACE_DELAY}s later (max ${MIRAI_LEGION_MAX_REPLACEMENTS} per Legion); if left with nothing to grab for ${POLYMORPH_EMPTY_DIVE_DELAY}s, the Polymorph dives like a regular ship. Killing the Polymorph wipes its Botnets (${_fmtPct(MIRAI_POLY_PAYLOAD_DROP)} Payload drop; Legion Botnets do not drop power-ups).`
  },
  {
    id: 'FLUX_ENFORCER',
    name: 'ELITE ENFORCER [FLUX]',
    badge: `ELITE • ${_fmtSec(ELITE_FLUX_START_SECTOR)} W${ELITE_FLUX_START_WAVE}+`,
    badgeClass: 'elite-cyan',
    cardClass: 'tier-flux',
    stats: [
      { text: `HP: ${ELITE_ENFORCER_HP} (${ELITE_ENFORCER_HP * 2} IN CH.${CHALLENGE_ELITE_START}+)`, cls: '' },
      { text: `${_fmtPct(ELITE_ABDUCTION_CHANCE)} ABDUCT / WAVE`, cls: 'emerald' },
      { text: 'DROP: 10%C / 2%R / 2%P', cls: 'gold' },
      { text: `${FLUX_THREAD_SLOW_DUR}s SLOW • ${FLUX_THREAD_MAX_REFRACTIONS}-REFRACT BREAK`, cls: 'warn' }
    ],
    desc: `Deploys starting at ${_fmtSec(ELITE_FLUX_START_SECTOR)} Wave ${ELITE_FLUX_START_WAVE}. Takes ${ELITE_ENFORCER_HP} hits to destroy, does NOT fire bullets while diving, and rolls ${_fmtPct(ELITE_ABDUCTION_CHANCE)} per wave for an Elite abduction. Takes +50% dmg from Continuous Laser and -50% dmg from Homing Missiles. Launches curved cyan Enforcer Wings (${_fmtPct(ELITE_SURGE_CHANCE)} surge for +1–${ELITE_SURGE_MAX_EXTRA}) whose double-length Flux Threads inflict ${FLUX_THREAD_SLOW_DUR}s Stasis Slow, slow regular bullets ${FLUX_THREAD_BULLET_SLOW}x (dissolving after ${SLOWED_BULLET_DISSOLVE_TIME}s), refract Continuous Lasers into ${RED_LASER_FLUX_REFRACT_SPEED_MULT}x-speed laser bolts, and shatter after ${FLUX_THREAD_MAX_REFRACTIONS} refractions!`
  },
  {
    id: 'NULL_ENFORCER',
    name: 'ELITE ENFORCER [NULL]',
    badge: `ELITE • ${_fmtSec(ELITE_NULL_START_SECTOR)}+`,
    badgeClass: 'elite-red',
    cardClass: 'tier-null',
    stats: [
      { text: `HP: ${ELITE_ENFORCER_HP} (${ELITE_ENFORCER_HP * 2} IN CH.${CHALLENGE_ELITE_START}+)`, cls: '' },
      { text: `${_fmtPct(ELITE_ABDUCTION_CHANCE)} ABDUCT / WAVE`, cls: 'emerald' },
      { text: 'DROP: 10%R / 2%C / 2%P', cls: 'gold' },
      { text: `${NULL_THREAD_HITS}-HIT WALL • ${NULL_THREAD_DMG_DEBUFF_DUR}s -20% DMG`, cls: 'warn' }
    ],
    desc: `Deploys starting at ${_fmtSec(ELITE_NULL_START_SECTOR)}. Takes ${ELITE_ENFORCER_HP} hits to destroy, does NOT fire bullets while diving, and rolls ${_fmtPct(ELITE_ABDUCTION_CHANCE)} per wave for an Elite abduction. Takes +50% dmg from Homing Missiles and -50% dmg from Continuous Laser. Launches 90° crimson Enforcer Wings (${_fmtPct(ELITE_SURGE_CHANCE)} surge for +1–${ELITE_SURGE_MAX_EXTRA}) whose Null Threads BLOCK shots (${NULL_THREAD_HITS} hits to break) and inflict ${NULL_THREAD_DMG_DEBUFF_DUR}s -20% DMG (no stasis slow). In Challenge ${CHALLENGE_ELITE_START}+, raids independently with 2x HP (${ELITE_ENFORCER_HP * 2}) and fires twin Enforcer Wings.`
  },
  {
    id: 'MASTER_FLUX_ENFORCER',
    name: 'MASTER ENFORCER [FLUX]',
    badge: `MASTER • ${_fmtSec(MASTER_START_SECTOR)}+`,
    badgeClass: 'elite-cyan',
    cardClass: 'tier-flux',
    stats: [
      { text: `HP: ${MASTER_ENFORCER_HP}`, cls: 'warn' },
      { text: 'CYAN AURA', cls: '' },
      { text: 'DROP: 25%C / 5%R / 10%P', cls: 'gold' },
      { text: `${MASTER_STREAK_REWARD_COUNT}-KILL STREAK REWARD`, cls: 'emerald' }
    ],
    desc: `Master-tier Flux dreadnought ringed in a radiant cyan aura (${_fmtSec(MASTER_START_SECTOR)}+ alongside Elites, and guarded in Challenge ${CHALLENGE_MASTER_START}+ / Hard Mode). Takes +50% dmg from Continuous Laser and -50% dmg from Homing Missiles. Diving Masters share a max pool of ${MASTER_DIVE_VOLLEY_CAP} triple-bullet volleys across all diving Masters, and one present Master rolls ${_fmtPct(MASTER_ABDUCTION_CHANCE)} per wave to abduct (waiting until post-respawn invincibility ends if another Enforcer abducts). Kill ${MASTER_STREAK_REWARD_COUNT} without dying for a glowing Cyan reward capsule! On Hard Mode, re-entering after a dive can trigger a ${HARD_FIELD_DEBUFF_DUR}s Flux Field (1.5x slower move & fire rate).`
  },
  {
    id: 'MASTER_NULL_ENFORCER',
    name: 'MASTER ENFORCER [NULL]',
    badge: `MASTER • ${_fmtSec(MASTER_START_SECTOR)}+`,
    badgeClass: 'elite-red',
    cardClass: 'tier-null',
    stats: [
      { text: `HP: ${MASTER_ENFORCER_HP}`, cls: 'warn' },
      { text: 'CRIMSON AURA', cls: '' },
      { text: 'DROP: 25%R / 5%C / 10%P', cls: 'gold' },
      { text: `${MASTER_STREAK_REWARD_COUNT}-KILL STREAK REWARD`, cls: 'emerald' }
    ],
    desc: `Master-tier Null warframe blazing with a crimson-red aura (${_fmtSec(MASTER_START_SECTOR)}+ alongside Elites, and guarded in Challenge ${CHALLENGE_MASTER_START}+ / Hard Mode). Takes +50% dmg from Homing Missiles and -50% dmg from Continuous Laser. Diving Masters share a max pool of ${MASTER_DIVE_VOLLEY_CAP} triple-bullet volleys across all diving Masters, and one present Master rolls ${_fmtPct(MASTER_ABDUCTION_CHANCE)} per wave to abduct (waiting until post-respawn invincibility ends if another Enforcer abducts). Kill ${MASTER_STREAK_REWARD_COUNT} without dying for a glowing Red reward capsule! On Hard Mode, re-entering after a dive can trigger a ${HARD_FIELD_DEBUFF_DUR}s Null Field (reduces player damage to ${NULL_FIELD_DMG_MULT}x).`
  },
  {
    id: 'ENFORCER_WING',
    name: 'ENFORCER WINGS',
    badge: 'DEPLOYABLE',
    badgeClass: 'deploy',
    cardClass: 'tier-deploy',
    stats: [
      { text: 'HP: 1', cls: '' },
      { text: 'PTS: 150', cls: 'gold' },
      { text: `THREAD ~${THREAD_LIFETIME}s (2x)`, cls: 'warn' }
    ],
    desc: 'High-speed drones launched by Elite & Master Enforcers. Flux Wings carve double-length curved cyan Flux Threads; Null Wings snap along extended 90° crimson Null Thread corridors.'
  }
];
