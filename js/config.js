/* =========================================================================
   SZARKK — CONSTANTS, LOGICAL PLAYFIELD, COMBAT TUNING & NEXUS ARCHIVE
   ========================================================================= */

export const GAME_VERSION = 'Alpha Test 0.2.21';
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
export const FORCEFIELD_MAX_HP = 10;              // 10 HP personal Aurex Forcefield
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
export const BEACON_SHIELD_POST_DUR = 8.0;      // Beacon shield lasts 8.0s after the last deployed Beacon disappears
export const BEACON_SHIELD_IFRAMES = 0.35;      // Brief per-hit shield i-frames so overlapping hits don't shred all 3 HP
export const BEACON_ORB_SPEED = 780;            // Quick vertical sweep speed to top of map & back to player while aiming!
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
export const MIRAI_OFFENSE_MAX_BOTNETS = 9;     // Offensive Mirai Legions: max 9 Botnets (faster blitz launches; 1-shot when launched!)
export const MIRAI_DEFENSE_MAX_BOTNETS = 15;    // Defensive Mirai Legions: max 15 Botnets (defensive shield formations)
export const MIRAI_POLY_PAYLOAD_DROP = 0.25;    // Typical Master rate (25%) for Payload Capsule from Legion Polymorph ONLY
export const MIRAI_BOTNET_DROP_CHANCE = 0.03;   // 3% individual drop chance per capsule from direct-killed Legion Botnets ONLY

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

export const UNIT_META = {
  DRONE:                { tier: 1, cost: 1, minSec: 1 },
  INTERCEPTOR:          { tier: 1, cost: 1, minSec: 1 },
  BOTNET:               { tier: 1, cost: 1, minSec: BOTNET_START_SECTOR },
  V1_ENFORCER:          { tier: 2, cost: 2, minSec: 1 },
  CENTOID:              { tier: 2, cost: 2, minSec: CENTOID_START_SECTOR },
  FLUX_ENFORCER:        { tier: 3, cost: 3, minSec: ELITE_FLUX_START_SECTOR },
  NULL_ENFORCER:        { tier: 3, cost: 3, minSec: ELITE_NULL_START_SECTOR },
  POLYMORPH:            { tier: 3, cost: 3, minSec: POLYMORPH_START_SECTOR },
  SENTRY:               { tier: 3, cost: 3, minSec: SENTRY_START_SECTOR },
  ALPHA_CENTOID:        { tier: 3, cost: 3, minSec: ALPHA_CENTOID_START_SECTOR },
  PULSAR:               { tier: 3, cost: 3, minSec: PULSAR_START_SECTOR },
  MASTER_FLUX_ENFORCER: { tier: 4, cost: 6, minSec: MASTER_START_SECTOR },
  MASTER_NULL_ENFORCER: { tier: 4, cost: 6, minSec: MASTER_START_SECTOR },
  CENTOPHAGE:           { tier: 4, cost: 6, minSec: CENTOPHAGE_START_SECTOR },
  MIRAI_LEGION:         { tier: 4, cost: 6, minSec: MIRAI_LEGION_START_SECTOR, noFullFormSwap: true },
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
  PAYLOAD: PAYLOAD_POWERUP_START_SECTOR,
  FORCEFIELD: FORCEFIELD_POWERUP_START_SECTOR,
  YELLOW: YELLOW_POWERUP_START_SECTOR,
  CLONE: CLONE_POWERUP_START_SECTOR,
  PLASMA: PLASMA_POWERUP_START_SECTOR,
  BEACON: BEACON_POWERUP_START_SECTOR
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
export const CHAIN_LIGHTNING_DISABLE_DUR = 4.0; // Disables repelled enemy firing for 4.0 seconds
export const CHAIN_LIGHTNING_SHIELD_DUR = 2.0;  // 2.0s defensive electric shock invincibility & repel aura on fire
export const CHAIN_LIGHTNING_CANNON_CHARGE_DUR = 4.0; // 4.0s no-shoot overlay charge bar for Electro Ball Cannon
export const CHAIN_LIGHTNING_CANNON_SPEED = 500;      // Upward Electro Ball Cannon velocity
export const CHAIN_LIGHTNING_CANNON_AOE_RADIUS = 78;  // +40% AoE radius (56 -> 78px, ~156px diameter!)
export const CHAIN_LIGHTNING_CANNON_DMG = 6.0;        // 6.0 damage across AoE & up to 6 chain jumps
export const CHAIN_LIGHTNING_CANNON_MAX_JUMPS = 6;    // Lightning chain jumps to up to 6 other targets
export const CHAIN_LIGHTNING_CANNON_DISABLE_DUR = 5.0;// Disables direct-hit target's ranged/summon/botnet attacks for 5.0s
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
export const SLOWED_BULLET_DISSOLVE_TIME = 2.0; // Bullets slowed by Flux Threads dissolve after 2.0s
export const NULL_THREAD_HITS = 5;              // Crimson Null Threads take 5 hits to shatter
export const ELITE_SURGE_CHANCE = 0.12;         // 12% chance for +1..4 consecutive Enforcer Wings
export const MASTER_SURGE_CHANCE = 0.22;        // 22% surge chance for Master Enforcers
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
  // Saved Palette A ("Obsidian Aurora") reserved for upcoming enemy Ghost Process
  metamorphAuroraCyan: '#4dfff6',
  metamorphAuroraBlue: '#21a6ff',
  metamorphAuroraViolet: '#8a5cff',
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
  renderMode: 'szarkk_render_mode'
};

const _fmtSec = (n) => `SEC ${String(n).padStart(2, '0')}`;
const _fmtPct = (v) => `${Math.round(v * 100)}%`;
const _HOMING_VOLLEYS = Math.round(POWERUP_MAX_ENERGY / CYAN_SHOT_ENERGY_COST);
const _LASER_SECS = Math.round(POWERUP_MAX_ENERGY / RED_LASER_DRAIN_PER_SEC);

export const ARCHIVE_ENTRIES = [
  {
    id: 'PLAYER',
    name: 'AUREX FIGHTER',
    badge: 'PLAYER CRAFT',
    badgeClass: 'player',
    cardClass: 'tier-player',
    stats: [
      { text: '2D DODGE ZONE', cls: 'emerald' },
      { text: '~6 SHOTS/SEC', cls: '' },
      { text: '5-LIFE 1UP -> DUAL', cls: 'gold' },
      { text: `PRISM SHIELD (${PRISM_SHIELD_HP} HP x2 • 1x/MATCH)`, cls: 'emerald' }
    ],
    desc: `Your AUREX (Adaptive Unified Recursive EXecution) fighter moves freely across the lower 2/5ths of the Nexus for bullet-hell dodging. Rescue a captured fighter — or earn a 1UP at full 5 lives — to deploy a 2nd Dual Fighter! Once per match, earning a 1UP at full 5 lives while Dual Fighter is already active wraps EACH fighter independently in a ${PRISM_SHIELD_HP}-HP Light Prism Aura Shield that dissolves in a chromatic glitch burst with brief pilot invincibility when depleted.`
  },
  {
    id: 'CAPSULE_CYAN',
    name: 'HOMING MISSILES',
    badge: `POWER-UP • ${_fmtSec(CYAN_POWERUP_START_SECTOR)} W${CYAN_POWERUP_START_WAVE}+`,
    badgeClass: 'elite-cyan',
    cardClass: 'tier-pwr-cyan',
    stats: [
      { text: `${_HOMING_VOLLEYS} VOLLEYS (GAUGE)`, cls: 'gold' },
      { text: 'STACKABLE', cls: 'emerald' },
      { text: '±2 PLANE TRACKING', cls: '' },
      { text: '1-HIT NULL THREAD', cls: '' },
      { text: '1.3x VS NULL ENF', cls: 'warn' }
    ],
    desc: `Cyan power-up (${_fmtSec(CYAN_POWERUP_START_SECTOR)} Wave ${CYAN_POWERUP_START_WAVE}+) — shoot the capsule to charge ${_HOMING_VOLLEYS} manual volleys of twin forward-launched homing missiles that track enemies, Enforcer Wings, and capsules within 2 planes on either side! Stacks with different power-ups, shatters crimson Null Threads in 1 hit, and deals 1.3x damage to Elite & Master Null Enforcers.`
  },
  {
    id: 'CAPSULE_RED',
    name: 'CONTINUOUS LASER',
    badge: `POWER-UP • ${_fmtSec(RED_POWERUP_START_SECTOR)}+`,
    badgeClass: 'elite-red',
    cardClass: 'tier-pwr-red',
    stats: [
      { text: 'PIERCING LASER', cls: 'warn' },
      { text: `${_LASER_SECS}s ACTIVE FIRE`, cls: 'gold' },
      { text: 'STACKABLE', cls: 'emerald' },
      { text: '2x VS NORMAL TIER', cls: '' },
      { text: '1.3x VS FLUX ENF', cls: '' }
    ],
    desc: `Red power-up (${_fmtSec(RED_POWERUP_START_SECTOR)}+) — shoot the capsule to charge ${_LASER_SECS}s of active high-frequency nose-locked laser firing (drains ONLY while firing, ${RED_LASER_TICK_DMG} dmg @ ${RED_LASER_TICK_MULT}x tick rate so fast swipes never miss). Deals 2x DPS to Normal tier enemies, pierces straight through ships and Cyan Flux Threads without dissolving (blocked by Null Threads, Sentry ByteShields, Mirai Legion Botnets & Mirai Legion Polymorphs), and deals 1.3x damage to Elite & Master Flux Enforcers.`
  },
  {
    id: 'CAPSULE_PURPLE',
    name: 'ARC WAVE',
    badge: `POWER-UP • ${_fmtSec(PURPLE_POWERUP_START_SECTOR)}+`,
    badgeClass: 'deploy',
    cardClass: 'tier-pwr-purple',
    stats: [
      { text: `${ARC_WAVE_MAX} WIDE WAVES (${ARC_WAVE_DMG} DMG)`, cls: '' },
      { text: 'STACKABLE', cls: 'emerald' },
      { text: 'VOIDS BULLETS', cls: 'gold' },
      { text: 'IMPACT AOE CANNON', cls: 'warn' }
    ],
    desc: `Purple power-up (${_fmtSec(PURPLE_POWERUP_START_SECTOR)}+) — shoot the capsule to charge ${ARC_WAVE_MAX} wide bullet-voiding Arc Waves (${ARC_WAVE_DMG} dmg each)! After the ${ARC_WAVE_MAX}th wave, double-tap Fire to unleash an impact-detonating AOE Cannon Shot (Tap 1 supercharges with violent vibration; Tap 2 fires, or auto-fires after ${CANNON_AUTO_FIRE_DELAY}s — must hit a target to detonate).`
  },
  {
    id: 'CAPSULE_YELLOW',
    name: 'CHAIN LIGHTNING',
    badge: `POWER-UP • ${_fmtSec(YELLOW_POWERUP_START_SECTOR)}+`,
    badgeClass: 'commander',
    cardClass: 'tier-pwr-yellow',
    stats: [
      { text: `${CHAIN_LIGHTNING_MAX_SHOTS} SHOTS (${CHAIN_LIGHTNING_BURST_COUNT}x BOLTS)`, cls: 'gold' },
      { text: `${CHAIN_LIGHTNING_SHIELD_DUR}s SHOCK SHIELD + REPEL`, cls: 'emerald' },
      { text: `${CHAIN_LIGHTNING_CANNON_CHARGE_DUR}s ELECTRO CANNON (${CHAIN_LIGHTNING_CANNON_DMG} DMG)`, cls: 'warn' },
      { text: `${CHAIN_LIGHTNING_CANNON_DISABLE_DUR}s ATTACK DISABLE`, cls: '' }
    ],
    desc: `Yellow power-up (${_fmtSec(YELLOW_POWERUP_START_SECTOR)}+ & ${_fmtPct(PULSAR_DROP_CHANCE)} Pulsar drop) — fires ${CHAIN_LIGHTNING_BURST_COUNT}-bolt bursts across a front 270° arc, chaining up to ${CHAIN_LIGHTNING_JUMP_RANGE}px across ${CHAIN_LIGHTNING_MAX_JUMPS} targets while ricocheting incoming bullets (cannot chain on Pulsars or Sentry ByteShields). Firing grants a ${CHAIN_LIGHTNING_SHIELD_DUR}s defensive electric shock invincibility aura that bounces colliding enemy planes 3 planes back (fire off ${CHAIN_LIGHTNING_DISABLE_DUR}s). Not shooting fills a ${CHAIN_LIGHTNING_CANNON_CHARGE_DUR}s High-Voltage Arc Crawl overlay bar (resets if you attack before it's ready) to fire a ${CHAIN_LIGHTNING_CANNON_DMG}-dmg Electro Ball Cannon (wide ${CHAIN_LIGHTNING_CANNON_AOE_RADIUS}px AoE, chains to up to ${CHAIN_LIGHTNING_CANNON_MAX_JUMPS} other targets, disables the hit target's ranged/summon/Botnet attacks for ${CHAIN_LIGHTNING_CANNON_DISABLE_DUR}s). Dying unleashes Cross Lightning.`
  },
  {
    id: 'CAPSULE_CLONE',
    name: 'FIGHTER CLONES',
    badge: `POWER-UP • ${_fmtSec(CLONE_POWERUP_START_SECTOR)}+`,
    badgeClass: 'deploy',
    cardClass: 'tier-pwr-clone',
    stats: [
      { text: `3 HOLOGRAMS (${CLONE_HP} HP)`, cls: 'emerald' },
      { text: `${CLONE_DURATION}s TIMER (PAUSES)`, cls: 'gold' },
      { text: '2x BOLT SPEED', cls: '' },
      { text: 'STACKABLE', cls: '' }
    ],
    desc: `Dark blue & purple power-up (${_fmtSec(CLONE_POWERUP_START_SECTOR)}+ & ${_fmtPct(ALPHA_CENTOID_DROP_CHANCE)} Super Centoid drop) — deploys 3 hologram clones (left, right, back) that break off after ${CLONE_BREAKOFF_TIME}s with ${CLONE_IFRAMES}s invincibility frames and ${CLONE_HP} HP each, firing dark purple bolts at 2x speed for ${CLONE_DURATION}s (timer pauses between sectors & challenges; clones stay active if you die).`
  },
  {
    id: 'CAPSULE_PLASMA',
    name: 'PLASMA RINGS',
    badge: `POWER-UP • ${_fmtSec(PLASMA_POWERUP_START_SECTOR)}+`,
    badgeClass: 'centophage',
    cardClass: 'tier-pwr-plasma',
    stats: [
      { text: `${PLASMA_RING_COUNT} PIERCING RINGS`, cls: 'emerald' },
      { text: `${PLASMA_RING_SHOT_INTERVAL}s AIMED BURST`, cls: 'gold' },
      { text: `${PLASMA_BORDER_DUR}s RICOCHET BORDER`, cls: '' },
      { text: `${_fmtPct(CENTOPHAGE_DROP_PLASMA)} CENTOPHAGE DROP`, cls: 'warn' }
    ],
    desc: `Green, dark-purple & yellow Plasma Capsule (${_fmtSec(PLASMA_POWERUP_START_SECTOR)}+ & ${_fmtPct(CENTOPHAGE_DROP_PLASMA)} Centophage drop) — wraps your ship in a temporary damage-blocking shield while lighting up the arena borders. You have ${PLASMA_AIM_TIMEOUT}s to aim a guided line in any direction and fire ${PLASMA_RING_COUNT} large piercing Plasma Rings (${PLASMA_RING_SHOT_INTERVAL}s apart), or auto-fire in ${PLASMA_RING_COUNT} random directions! Grants 0.5s post-fire invincibility; the ${PLASMA_BORDER_DUR}s ricochet border timer starts on the first enemy or wall impact.`
  },
  {
    id: 'CAPSULE_PAYLOAD',
    name: 'ZERO-DAY PAYLOAD',
    badge: `POWER-UP • ${_fmtSec(PAYLOAD_POWERUP_START_SECTOR)}+`,
    badgeClass: 'payload',
    cardClass: 'tier-pwr-payload',
    stats: [
      { text: `${ZERO_DAY_CHARGE_DUR}s CHARGE + GLITCH AOE`, cls: 'warn' },
      { text: `${ZERO_DAY_VIRUS_DUR}s VIRUS (MAX ${ZERO_DAY_MAX_INFECTED}, ANY TIER)`, cls: 'emerald' },
      { text: `${ZERO_DAY_BONUS_DUR}s ${ZERO_DAY_BONUS_DMG_MULT}x + 5% BULLETS`, cls: 'gold' },
      { text: 'DEATH GLITCH AOE', cls: '' }
    ],
    desc: `Glitch-magenta & signal-teal Payload Capsule (${_fmtSec(PAYLOAD_POWERUP_START_SECTOR)}+ • drops from Mirai Legion Polymorphs at ${_fmtPct(MIRAI_POLY_PAYLOAD_DROP)}, Solo Polymorphs & Metamorphs at ${_fmtPct(SOLO_POLY_PAYLOAD_DROP)}, plus Light Prisms, 1UP reserves & floating capsules) — tap Fire to charge for ${ZERO_DAY_CHARGE_DUR}s (you cannot fire while charging), then auto-fires a Zero-Day bolt. On hit, erupts in a fractured Glitch Explosion AOE (same size as Electro Ball Cannon) infecting enemies for ${ZERO_DAY_VIRUS_DUR}s (max ${ZERO_DAY_MAX_INFECTED}, NO tier limits so Normal can infect Masters; slows infected Centoids 2x) and activates a ${ZERO_DAY_BONUS_DUR}s ${ZERO_DAY_BONUS_DMG_MULT}x damage bonus + Zero-Day bullets (${_fmtPct(ZERO_DAY_BULLET_INFECT_CHANCE)} chance to infect or restart the ${ZERO_DAY_VIRUS_DUR}s timer). Infected enemies defeated by you explode in a Glitch AOE that spreads infection!`
  },
  {
    id: 'CAPSULE_BEACON',
    name: 'PULSE BEACON',
    badge: `POWER-UP • ${_fmtSec(BEACON_POWERUP_START_SECTOR)}+`,
    badgeClass: 'beacon',
    cardClass: 'tier-pwr-beacon',
    stats: [
      { text: `${BEACON_DURATION}s • MAX ${BEACON_MAX_ACTIVE} ACTIVE`, cls: 'emerald' },
      { text: `${BEACON_PULSE_INTERVAL}s PULSE (${BEACON_METAMORPH_DMG_MULT}x METAMORPH)`, cls: 'warn' },
      { text: `+1 SHIELD / ${BEACON_SHIELD_PULSE_STRIDE} PULSES (${BEACON_SHIELD_POST_DUR}s POST)`, cls: 'gold' },
      { text: `${_fmtPct(METAMORPH_DROP_BEACON)} METAMORPH DROP`, cls: '' }
    ],
    desc: `Signal-teal & glitch-magenta Pulse Beacon Capsule (${_fmtSec(BEACON_POWERUP_START_SECTOR)}+ • ${_fmtPct(METAMORPH_DROP_BEACON)} Metamorph drop & Light Prism pool) — press Fire once to launch a rapid vertical targeting Monolith Diamond orb sweeping up and down relative to your ship, move to align it anywhere on the field, and press Fire again to anchor it for ${BEACON_DURATION}s (up to ${BEACON_MAX_ACTIVE} Beacons can exist at once!). Emits an octagonal pulse wave every ${BEACON_PULSE_INTERVAL}s dealing ${BEACON_PULSE_DMG} damage (${BEACON_METAMORPH_DMG_MULT}x damage to Metamorphs!) and granting +1 HP Beacon Shield on its 1st pulse and once every ${BEACON_SHIELD_PULSE_STRIDE} pulses thereafter (up to ${BEACON_SHIELD_MAX_HP} HP max). When your last Beacon disappears, your remaining Pulse Shield lasts for ${BEACON_SHIELD_POST_DUR} seconds!`
  },
  {
    id: 'CAPSULE_FORCEFIELD',
    name: 'FORCEFIELD',
    badge: `POWER-UP • ${_fmtSec(FORCEFIELD_POWERUP_START_SECTOR)}+`,
    badgeClass: 'forcefield',
    cardClass: 'tier-pwr-forcefield',
    stats: [
      { text: `${FORCEFIELD_MAX_HP} HP HARD-LIGHT BARRIER`, cls: 'emerald' },
      { text: 'AUTO-MAT WHEN IDLE', cls: 'gold' },
      { text: 'DEMAT BEFORE FIRE', cls: 'warn' },
      { text: `${_fmtPct(SENTRY_DROP_FORCEFIELD)} SENTRY • PRISM POOL`, cls: '' }
    ],
    desc: `Frost Platinum Forcefield Capsule (${_fmtSec(FORCEFIELD_POWERUP_START_SECTOR)}+ • ${_fmtPct(SENTRY_DROP_FORCEFIELD)} Sentry drop & Light Prism pool) — equips Aurex with a ${FORCEFIELD_MAX_HP}-HP 3-Panel Hard-Light Aegis that automatically materializes whenever you are not shooting. Pressing Fire rapidly dematerializes the barrier first (waits for the brief dematerialize animation, then fires cleanly), and releasing Fire snaps the Forcefield right back online!`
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
    desc: `Front/mid-line Frost Platinum tactical vanguard fighter (${_fmtSec(SENTRY_START_SECTOR)}+, ${SENTRY_HP} HP hull). Flies in unshielded, then projects a wide curved ${SENTRY_SHIELD_HP}-HP 3-Panel ByteShield (moving 2x slower while shielded). ByteShields block Continuous Laser piercing, stop Arc Waves from phasing through, cannot be chained by Chain Lightning, and bounce Plasma Rings off! Every ${SENTRY_FIRE_CHECK_INTERVAL}s rolls ${_fmtPct(SENTRY_FIRE_CHANCE)} to dematerialize its shield, fire ${SENTRY_BURST_COUNT} shots (${SENTRY_BURST_INTERVAL}s apart), and re-materialize. Drops: ${_fmtPct(SENTRY_DROP_FORCEFIELD)} Forcefield, ${_fmtPct(SENTRY_DROP_PURPLE)} Arc Wave, ${_fmtPct(SENTRY_DROP_PLASMA)} Plasma Rings.`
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
      { text: 'HIT TO RELEASE', cls: 'emerald' }
    ],
    desc: `Master-sized shifting prism malware engine (${_fmtSec(POLYMORPH_START_SECTOR)}+, ${POLYMORPH_HP} HP, 33% resistant to Continuous Laser). Appears as a swap-in across normal waves, full formations, and Challenges (2% chance). In sector waves, ${POLYMORPH_FORMATION_INFECT_DELAY}s after flying into formation (when out of Botnets), it magnetizes & infects up to ${POLYMORPH_MAX_BOTNETS} Normal–Elite tier entities at once into personal Botnets and fires them one at a time every ${POLYMORPH_BOTNET_FIRE_INTERVAL}s (Challenge solo Polymorphs must be visible on screen first). Shooting it releases its Botnets back to normal, and defeating it rolls a ${_fmtPct(SOLO_POLY_PAYLOAD_DROP)} Zero-Day drop!`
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
      { text: `24 HP: -75% PWR • 12 HP: ABSORB +12 HP`, cls: 'emerald' },
      { text: `DROP: ${_fmtPct(METAMORPH_DROP_BEACON)}B / ${_fmtPct(METAMORPH_DROP_PAYLOAD)}Z / ${_fmtPct(METAMORPH_DROP_PLASMA)}P / ${_fmtPct(METAMORPH_DROP_PURPLE)}A`, cls: '' }
    ],
    desc: `Adaptive Master-tier signal-teal & glitch-magenta prism dreadnought (${_fmtSec(METAMORPH_START_SECTOR)}+, ${METAMORPH_HP} HP, takes ${BEACON_METAMORPH_DMG_MULT}x damage from Pulse Beacons). Fires high-velocity lightly-homing sniper lances (${METAMORPH_BULLET_SPEED} px/s) every ${METAMORPH_FIRE_MIN_INTERVAL}–${METAMORPH_FIRE_MAX_INTERVAL}s that rip straight through allies, shields & non-piercable units for ${METAMORPH_SNIPER_ALLY_DMG} friendly-fire dmg (passes through Flux Threads, deals ${METAMORPH_SNIPER_NULL_THREAD_DMG} dmg through Null Threads; ally kills grant no score). At ${METAMORPH_ADAPT_HP} HP, permanently resists the power-up that dealt the most damage by 75% (cannot resist normal Aurex shots). At ${METAMORPH_ABSORB_HP} HP, absorbs a random Elite or Master unit while regenerating ${METAMORPH_REGEN_TOTAL} HP (disables sniper in Mirai Legion & Flux/Null Enforcer forms). Drops: ${_fmtPct(METAMORPH_DROP_BEACON)} Pulse Beacon, ${_fmtPct(METAMORPH_DROP_PAYLOAD)} Zero-Day, ${_fmtPct(METAMORPH_DROP_PLASMA)} Plasma Rings, ${_fmtPct(METAMORPH_DROP_PURPLE)} Arc Wave.`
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
      { text: '1/3 SPREAD • +20% BLITZ', cls: 'gold' },
      { text: `${_fmtPct(MIRAI_POLY_PAYLOAD_DROP)} PAYLOAD / ${_fmtPct(MIRAI_BOTNET_DROP_CHANCE)} BOT`, cls: '' }
    ],
    desc: `Master-tier Polymorph + Botnet mini-formation (${_fmtSec(MIRAI_LEGION_START_SECTOR)}+, immune to Centophage devour) with 8 formations. Both Legion Polymorphs & Legion Botnets resist Continuous Laser by 33% and block Laser piercing! Offensive Legions (Chrome-Violet/Mint, ${MIRAI_LEGION_POLY_HP}-HP core, ≤${MIRAI_OFFENSE_MAX_BOTNETS} ${MIRAI_LEGION_OFFENSE_BOTNET_HP}-HP Botnets) launch fast 1-shot blitzers; Defensive Legions (Coral/Cobalt, ${MIRAI_LEGION_DEFENSE_POLY_HP}-HP core, ≤${MIRAI_DEFENSE_MAX_BOTNETS} ${MIRAI_LEGION_DEFENSE_BOTNET_HP}-HP Botnets) wait ${MIRAI_DEFENSE_ENTRY_FIRE_DELAY}s after entering and fire at half speed. Legion Botnets blitz 20% faster (${Math.round(BOTNET_BLITZ_SPEED * MIRAI_LEGION_BLITZ_SPEED_MULT)} / ${Math.round(BOTNET_BLITZ_SPEED * MIRAI_LEGION_BLITZ_SPEED_MULT * MIRAI_DEFENSE_BLITZ_SPEED_MULT)} px/s), and every attack launches either a single aimed Botnet or a simultaneous 3-Botnet triple spread! At 33% HP, the Polymorph shifts remaining Botnets frontward to shield itself. Defeated Botnets can be replaced ${MIRAI_LEGION_REPLACE_DELAY}s later (max ${MIRAI_LEGION_MAX_REPLACEMENTS} per Legion); if left with nothing to grab for ${POLYMORPH_EMPTY_DIVE_DELAY}s, the Polymorph dives like a regular ship. Killing the Polymorph wipes its Botnets (${_fmtPct(MIRAI_POLY_PAYLOAD_DROP)} Payload drop; ${_fmtPct(MIRAI_BOTNET_DROP_CHANCE)} per directly shot Botnet).`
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
      { text: `${FLUX_THREAD_BULLET_SLOW}x SLOW + DISSOLVE`, cls: 'warn' }
    ],
    desc: `Deploys starting at ${_fmtSec(ELITE_FLUX_START_SECTOR)} Wave ${ELITE_FLUX_START_WAVE}. Takes ${ELITE_ENFORCER_HP} hits to destroy and dives slower than normal ships (${_fmtPct(ELITE_ABDUCTION_CHANCE)} chance per wave for an Elite to attempt abduction). Launches curved cyan Enforcer Wings (${_fmtPct(ELITE_SURGE_CHANCE)} surge) whose double-length Flux Threads slow your ship 4s and slow regular bullets ${FLUX_THREAD_BULLET_SLOW}x (dissolving after ${SLOWED_BULLET_DISSOLVE_TIME}s), though Continuous Lasers pierce straight through them!`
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
      { text: `${NULL_THREAD_HITS}-HIT THREAD WALL`, cls: 'warn' }
    ],
    desc: `Deploys starting at ${_fmtSec(ELITE_NULL_START_SECTOR)}. Takes ${ELITE_ENFORCER_HP} hits to destroy and dives slower than normal ships (${_fmtPct(ELITE_ABDUCTION_CHANCE)} chance per wave for an Elite to attempt abduction). Launches 90° crimson Enforcer Wings (${_fmtPct(ELITE_SURGE_CHANCE)} surge) whose Null Threads BLOCK shots (${NULL_THREAD_HITS} hits to break) and inflict 1s Slow + 4s -20% DMG. In Challenge ${CHALLENGE_ELITE_START}+, raids independently with 2x HP (${ELITE_ENFORCER_HP * 2}) and fires twin Enforcer Wings.`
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
    desc: `Master-tier Flux dreadnought ringed in a radiant cyan aura (${_fmtSec(MASTER_START_SECTOR)}+ alongside Elites, and guarded in Challenge ${CHALLENGE_MASTER_START}+ / Hard Mode). Diving Masters share a max pool of ${MASTER_DIVE_VOLLEY_CAP} triple-bullet volleys across all diving Masters, and one present Master rolls ${_fmtPct(MASTER_ABDUCTION_CHANCE)} per wave to abduct (waiting until post-respawn invincibility ends if another Enforcer abducts). Kill ${MASTER_STREAK_REWARD_COUNT} without dying for a glowing Cyan reward capsule! On Hard Mode, re-entering after a dive can trigger a ${HARD_FIELD_DEBUFF_DUR}s Flux Field (1.5x slower move & fire rate).`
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
    desc: `Master-tier Null warframe blazing with a crimson-red aura (${_fmtSec(MASTER_START_SECTOR)}+ alongside Elites, and guarded in Challenge ${CHALLENGE_MASTER_START}+ / Hard Mode). Diving Masters share a max pool of ${MASTER_DIVE_VOLLEY_CAP} triple-bullet volleys across all diving Masters, and one present Master rolls ${_fmtPct(MASTER_ABDUCTION_CHANCE)} per wave to abduct (waiting until post-respawn invincibility ends if another Enforcer abducts). Kill ${MASTER_STREAK_REWARD_COUNT} without dying for a glowing Red reward capsule! On Hard Mode, re-entering after a dive can trigger a ${HARD_FIELD_DEBUFF_DUR}s Null Field (reduces player damage to ${NULL_FIELD_DMG_MULT}x).`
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
