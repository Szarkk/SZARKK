/* =========================================================================
   SZARKK — DATA-DRIVEN FIELD GUIDE (GAME RULES, MATCHUPS & SECRETS)
   Zero overlap with the ARCHIVE bestiary (which owns individual unit &
   capsule sprites/stats). Pulls live numbers & unlocks directly from code.
   To document a new mechanic, rule, or mode, add one entry below.
   ========================================================================= */

import {
  BEACON_DURATION,
  BEACON_MAX_ACTIVE,
  BEACON_METAMORPH_DMG_MULT,
  BEACON_PULSE_DMG,
  BEACON_PULSE_INTERVAL,
  BEACON_SHIELD_MAX_HP,
  BEACON_SHIELD_POST_DUR,
  BEACON_SHIELD_PULSE_STRIDE,
  BIT_BUG_CLONE_HP,
  BIT_BUG_DEATH_SPLIT_CHANCE,
  BIT_BUG_DEATH_SPLIT_IFRAMES,
  BIT_BUG_DOUBLE_SPLIT_CHANCE,
  BIT_BUG_FIRST_SPLIT_MAX,
  BIT_BUG_FIRST_SPLIT_MIN,
  BIT_BUG_INIT_HP,
  BIT_BUG_MAX_DIVISIONS,
  BIT_BUG_MAX_INITIAL,
  BIT_BUG_MAX_LINEAGE_ALIVE,
  BIT_BUG_SPLIT_COUNT,
  BIT_BUG_SPLIT_MAX,
  BIT_BUG_SPLIT_MIN,
  BIT_BUG_START_SECTOR,
  BIT_RENDER_DMG,
  BIT_RENDER_FIRE_INTERVAL,
  BIT_RENDER_MAX_SHOTS,
  BIT_RENDER_SPEED_MULT,
  CENTOID_MAX_SPLITS,
  CHALLENGE_CENTOID_TIME_LIMIT,
  CHALLENGE_ELITE_START,
  CHALLENGE_EXTRA_ROUND_START,
  CHALLENGE_INTERVAL,
  CHALLENGE_MASTER_START,
  COST_SWAP_CHANCE,
  ELITE_ABDUCTION_CHANCE,
  FLOATING_CAPSULE_CHANCE,
  FLUX_THREAD_BULLET_SLOW,
  FLUX_THREAD_MAX_REFRACTIONS,
  FLUX_THREAD_SLOW_DUR,
  FORCEFIELD_MAX_HP,
  FORCE_QUIT_DUR,
  FORCE_QUIT_TOGGLE_INTERVAL,
  GHOST_BLAST_DEBUFF_DUR,
  GHOST_FATAL_BLAST_RADIUS,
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
  GHOST_PROCESS_START_SECTOR,
  GHOST_TRANSFORM_DELAY,
  HARD_FIELD_DEBUFF_CHANCE,
  HARD_FIELD_DEBUFF_DUR,
  HARD_MODE_CHALLENGE_OFFSET,
  HARD_MODE_MAX_UNLOCK_SECTOR,
  HARD_MODE_SECTOR_OFFSET,
  HOMING_VS_FLUX_MULT,
  HOMING_VS_NULL_MULT,
  MASTER_ABDUCTION_CHANCE,
  MASTER_STREAK_REWARD_COUNT,
  MAX_ACTIVE_POWERUPS,
  MAX_READY_SLOTS,
  METAMORPH_ABSORB_HP,
  METAMORPH_ADAPT_HP,
  METAMORPH_HP,
  METAMORPH_REGEN_INTERVAL,
  METAMORPH_REGEN_TOTAL,
  NULL_FIELD_DMG_MULT,
  NULL_THREAD_DMG_DEBUFF_DUR,
  NULL_THREAD_HITS,
  PRISM_SHIELD_HP,
  RED_LASER_FLUX_REFRACT_SPEED_MULT,
  RED_LASER_VS_FLUX_MULT,
  RED_LASER_VS_NORMAL_MULT,
  RED_LASER_VS_NULL_MULT,
  SENTRY_BURST_COUNT,
  SENTRY_BURST_INTERVAL,
  SENTRY_FIRE_CHECK_INTERVAL,
  SENTRY_HP,
  SENTRY_SHIELD_HP,
  SENTRY_START_SECTOR,
  STANDARD_WAVES_PER_SECTOR,
  TRACTOR_POST_CHALLENGE_CHANCE,
  ZERO_DAY_BONUS_DMG_MULT,
  ZERO_DAY_BONUS_DUR,
  ZERO_DAY_BULLET_INFECT_CHANCE,
  ZERO_DAY_CHARGE_DUR,
  ZERO_DAY_MAX_INFECTED,
  ZERO_DAY_VIRUS_DUR
} from './config.js';
import { EXTRA_ROUND_MODES } from './enemies.js';

const sec = (n) => `SEC ${String(n).padStart(2, '0')}`;
const pct = (v) => `${Math.round(v * 100)}%`;

const CLASSIC_EXTRA_NAMES = EXTRA_ROUND_MODES
  .filter(m => (m.minEffChallenge || 2) <= 2)
  .map(m => m.title.replace(/\s*\[.*?\]/g, ''))
  .join(', ');
const SPECIALIST_EXTRA_NAMES = EXTRA_ROUND_MODES
  .filter(m => (m.minEffChallenge || 2) >= 3)
  .map(m => m.title.replace(/\s*\[.*?\]/g, ''))
  .join(', ');

export const FIELD_GUIDE_SECTIONS = [
  { id: 'controls', label: 'CONTROLS', title: 'CONTROLS', kicker: 'MOVEMENT, FIRE & SHORTCUTS', accent: 'cyan' },
  { id: 'rules', label: 'MATCHUPS', title: 'MATCHUPS & RULES', kicker: 'STACKING, COUNTERS & TIPS', accent: 'emerald' },
  { id: 'challenges', label: 'CHALLENGES', title: 'CHALLENGES & EXTRA ROUNDS', kicker: 'DATA STREAMS & BONUS MODES', accent: 'purple' },
  { id: 'hidden', label: 'HIDDEN', title: 'HIDDEN MECHANICS', kicker: 'BONUSES, STREAKS & RESERVES', accent: 'gold' },
  { id: 'hardmode', label: 'HARD MODE', title: 'HARD MODE', kicker: 'FULL ROSTER & FIELD DEBUFFS', accent: 'red' }
];

export const FIELD_GUIDE_ENTRIES = [
  // =========================================================================
  // CONTROLS
  // =========================================================================
  {
    section: 'controls',
    name: '2D DODGE ZONE',
    tag: 'LOWER 2/5 ARENA',
    accent: 'cyan',
    lines: [
      'Move freely anywhere below the dotted line to weave around bullets and threads.',
      'On touchscreens, drag anywhere below the line—no need to touch the ship directly.'
    ]
  },
  {
    section: 'controls',
    name: 'DESKTOP CONTROLS',
    tag: 'KEYBOARD + MOUSE',
    accent: 'cyan',
    lines: [
      'WASD / Arrows move, Space / Z / Click fires, F toggles Auto-Fire, and E activates a Ready capsule.',
      'Press P or Esc to pause, M to mute SFX, and aim Plasma Rings with your mouse cursor.'
    ]
  },
  {
    section: 'controls',
    name: 'TOUCH & AUTO-FIRE',
    tag: 'MOBILE READY',
    accent: 'emerald',
    lines: [
      'Steer with one thumb below the dotted line and tap or hold FIRE with your other thumb.',
      'Turn Auto-Fire OFF to conserve shots on limited-ammo power-ups, or ON for continuous fire.'
    ]
  },

  // =========================================================================
  // MATCHUPS & RULES (NO UNIT/CAPSULE DUPLICATION — SEE ARCHIVE FOR SPRITES)
  // =========================================================================
  {
    section: 'rules',
    name: 'CAPSULE STACKING & MAX 6 CAP',
    tag: `MAX ${MAX_ACTIVE_POWERUPS} ACTIVE`,
    accent: 'emerald',
    lines: [
      `Shoot floating or dropped capsules to stack up to ${MAX_ACTIVE_POWERUPS} different power-ups at once (duplicate pickups refill to 100%).`,
      `Picking up a 7th different power-up shifts the oldest active one into paused standby—it automatically resumes as soon as an active slot frees up.`
    ]
  },
  {
    section: 'rules',
    name: 'ZERO-DAY PAYLOAD & INFECTION',
    tag: `${ZERO_DAY_BONUS_DMG_MULT}x ALL PWR (${ZERO_DAY_BONUS_DUR}s)`,
    accent: 'purple',
    lines: [
      `Active Zero-Day Payload wraps your ship in a glitch-gradient aura. Tap Fire to charge for ${ZERO_DAY_CHARGE_DUR}s (cannot fire while charging), then auto-fires a Glitch Explosion AOE bolt!`,
      `On hit, infects enemies in the blast for ${ZERO_DAY_VIRUS_DUR}s (max ${ZERO_DAY_MAX_INFECTED}, no tier limit, infected Centoids move 2x slower) and activates ${ZERO_DAY_BONUS_DUR}s of ${ZERO_DAY_BONUS_DMG_MULT}x damage + Zero-Day bullets (${pct(ZERO_DAY_BULLET_INFECT_CHANCE)} infect / timer restart). Defeating infected enemies triggers a spreading Glitch Explosion AOE!`
    ]
  },
  {
    section: 'rules',
    name: 'SENTRY BYTESHIELD & FORCEFIELD',
    tag: `${sec(SENTRY_START_SECTOR)}+ • ${SENTRY_SHIELD_HP} HP / ${FORCEFIELD_MAX_HP} HP`,
    accent: 'cyan',
    lines: [
      `Sentries (${SENTRY_HP} HP hull) guard the front/middle lines behind a curved ${SENTRY_SHIELD_HP}-HP ByteShield (2x slower while shielded). ByteShields stop Continuous Laser piercing, halt Arc Waves, cannot be chained by Chain Lightning, and bounce Plasma Rings off—wait for their ${SENTRY_FIRE_CHECK_INTERVAL}s / 50% dematerialize window (${SENTRY_BURST_COUNT} shots @ ${SENTRY_BURST_INTERVAL}s) to hit the exposed hull!`,
      `Forcefield Capsules (${FORCEFIELD_MAX_HP} HP, Sentry drop & Light Prism pool) automatically materialize a 3-Panel barrier around Aurex whenever you stop shooting, and quickly dematerialize first before your weapons fire.`
    ]
  },
  {
    section: 'rules',
    name: 'PULSE BEACON DEPLOYMENT',
    tag: `${BEACON_DURATION}s • MAX ${BEACON_MAX_ACTIVE} • ${BEACON_SHIELD_POST_DUR}s POST`,
    accent: 'emerald',
    lines: [
      `Press Fire once to launch the oscillating Beacon Orb sweeping up & down relative to your ship; move freely to aim and press Fire again to anchor it for ${BEACON_DURATION}s (up to ${BEACON_MAX_ACTIVE} Beacons can exist at once!).`,
      `Pulses every ${BEACON_PULSE_INTERVAL}s for ${BEACON_PULSE_DMG} damage (${BEACON_METAMORPH_DMG_MULT}x vs Metamorphs!) and grants +1 HP Beacon Shield (max ${BEACON_SHIELD_MAX_HP} HP) on the 1st pulse and once every ${BEACON_SHIELD_PULSE_STRIDE} pulses thereafter. Once your last Beacon disappears, your active Pulse Shield lasts for ${BEACON_SHIELD_POST_DUR}s.`
    ]
  },
  {
    section: 'rules',
    name: 'METAMORPH ADAPTATION',
    tag: `${METAMORPH_HP} HP MASTER`,
    accent: 'gold',
    lines: [
      `At ${METAMORPH_ADAPT_HP} HP, Metamorph permanently gains 75% resistance against whichever power-up dealt the most damage to it (cannot resist normal Aurex shots)—switch weapons or deploy Pulse Beacons (${BEACON_METAMORPH_DMG_MULT}x dmg) to break through!`,
      `At ${METAMORPH_ABSORB_HP} HP, it downloads a random Elite or Master tier enemy's movement & attacks (disables sniper in Mirai Legion & Flux/Null Enforcer forms) and regenerates ${METAMORPH_REGEN_TOTAL} HP (+1 HP every ${METAMORPH_REGEN_INTERVAL}s). Its sniper shots can rip through allies & shields for 0.5 dmg (0 score on ally kills).`
    ]
  },
  {
    section: 'rules',
    name: 'BIT BUGS & BIT RENDER (CIPHER)',
    tag: `${sec(BIT_BUG_START_SECTOR)}+ • ${BIT_BUG_INIT_HP}→${BIT_BUG_CLONE_HP} HP • ${BIT_RENDER_DMG} DMG`,
    accent: 'red',
    lines: [
      `Up to ${BIT_BUG_MAX_INITIAL} initial Bit Bugs (${BIT_BUG_INIT_HP} HP) can spawn at round start, materializing straight from thin air (same timing as flying waves). They never shoot and immediately start walking across the grid while each independently counts down ${BIT_BUG_FIRST_SPLIT_MIN}–${BIT_BUG_FIRST_SPLIT_MAX}s before 1→${BIT_BUG_SPLIT_COUNT} mitosis into blue/purple/red ${BIT_BUG_CLONE_HP}-HP digital grid crawlers. Every division rolls a ${pct(BIT_BUG_DOUBLE_SPLIT_CHANCE)} chance for 2 daughters to stay fertile instead of 1 (pulsing red nucleus), each running an independent unsynchronized ${BIT_BUG_SPLIT_MIN}–${BIT_BUG_SPLIT_MAX}s split timer (max ${BIT_BUG_MAX_DIVISIONS} generations, ${BIT_BUG_MAX_LINEAGE_ALIVE} living cap/lineage; defeating a fertile bug rolls a ${pct(BIT_BUG_DEATH_SPLIT_CHANCE)} death-split chance with ${BIT_BUG_DEATH_SPLIT_IFRAMES}s spawn i-frames). Drops roll once per lineage when the last bug in that lineage dies (10% Cipher, 1% rare early Pulse Beacon).`,
      `Cipher Capsule equips Bit Render (${BIT_RENDER_MAX_SHOTS} conserved shots, ${BIT_RENDER_FIRE_INTERVAL}s cooldown replacing regular white Aurex bolts, ${BIT_RENDER_SPEED_MULT}x bolt speed). On impact it carves a pixelated organic cross "X" slash (0.9x–1.3x Lightning Cannon AoE diameter) for ${BIT_RENDER_DMG} damage.`
    ]
  },
  {
    section: 'rules',
    name: 'GHOST PROCESS & FORCE QUIT',
    tag: `${sec(GHOST_PROCESS_START_SECTOR)}+ • ${GHOST_PROCESS_HP}/${GHOST_FATAL_HP} HP • 2-HIT MARK`,
    accent: 'purple',
    lines: [
      `Ghost Process (${GHOST_PROCESS_HP} HP) drifts off-screen and wraps from new edges without counting as re-entry, firing 3x-sized glitch fireballs (2 hits to kill: 1st unshielded hit burns your gauge & marks you with a subtle burning aura for ${GHOST_FIRE_AURA_DUR}s; a 2nd fireball or ANY Ghost/Fatal.ERR death AoE while marked kills you!). After ${GHOST_TRANSFORM_DELAY}s alive it morphs into Fatal.ERR (${GHOST_FATAL_HP} HP, strictly max 1 on field, no ranged shots).`,
      `Fatal.ERR locks on (100%) ${GHOST_FATAL_FIRST_LOCK_MIN}–${GHOST_FATAL_FIRST_LOCK_MAX}s after morphing for ${GHOST_FATAL_LOCK_DUR}s at half speed, then enters a ${GHOST_FATAL_LOCK_COOLDOWN}s cooldown (+${GHOST_FATAL_REGEN_AMT} HP every ${GHOST_FATAL_REGEN_INTERVAL}s for ${GHOST_FATAL_REGEN_DUR}s) before retrying lock-on at ${pct(GHOST_FATAL_RELOCK_CHANCE)}. Touching Fatal.ERR wipes ALL shields at once (including Prism Shields) or takes 2 lives if unshielded!`,
      `Death flames (when unmarked): Ghost Process drops a Lightning-sized glitch blast (-50% power-up DMG for ${GHOST_BLAST_DEBUFF_DUR}s); Fatal.ERR's larger ${GHOST_FATAL_BLAST_RADIUS}px (+32% vs 1st form) glitch flame lingers for an additional ${GHOST_FATAL_LINGER_MIN}–${GHOST_FATAL_LINGER_MAX}s and sets your Power-Up Gauge on fire for ${GHOST_FATAL_BURN_DUR}s (locking all power-ups & buttons EXCEPT Force Quit / Purge).`,
      `Purge Capsule arms Force Quit: placement alternates between the Enemy Zone & Player Dodge Zone with no timer. Tap Fire to lock a ${FORCE_QUIT_DUR}s staggered purge that clears zone hazards and deletes random entities scaled to your lives (1 life: 6, 2: 10, 3: 14, 4: 18, 5: ALL — incl. split Bit Bugs, serpent segments & Mirai Legion Botnets). Fatal.ERR (2nd form) is immune to Force Quit! You can keep firing freely while purging.`
    ]
  },
  {
    section: 'rules',
    name: 'FLUX VS. NULL & RESISTANCES',
    tag: 'COUNTERS & RESISTS',
    accent: 'cyan',
    lines: [
      `Homing Missiles shatter crimson Null Threads (${NULL_THREAD_HITS}-hit walls; ${NULL_THREAD_DMG_DEBUFF_DUR}s -20% DMG, no slow) in 1 hit and deal ${HOMING_VS_NULL_MULT}x to Null Enforcers (${HOMING_VS_FLUX_MULT}x vs Flux Enforcers). Continuous Laser deals ${RED_LASER_VS_FLUX_MULT}x to Flux Enforcers (${RED_LASER_VS_NULL_MULT}x vs Null Enforcers), ${RED_LASER_VS_NORMAL_MULT}x vs Normal ships, and refracts on Cyan Flux Threads (${FLUX_THREAD_SLOW_DUR}s stasis slow; breaks after ${FLUX_THREAD_MAX_REFRACTIONS} refractions) into ${RED_LASER_FLUX_REFRACT_SPEED_MULT}x-speed laser bolts.`,
      `Innate resistances: Bit Bugs (initial & split) resist Continuous Laser and ALL Arc Wave/Cannon damage by 75%; all Centoids resist Arc Wave/Cannon by 50%; Pulsars resist Chain Lightning/Cannon by 50% (and cannot be chained); Mirai Legion Polymorphs/Botnets + Solo Polymorphs resist Continuous Laser by 33% (Legions also block Laser piercing).`
    ]
  },
  {
    section: 'rules',
    name: 'SERPENT HEADSHOTS & SPLITS',
    tag: `MAX ${CENTOID_MAX_SPLITS} SNAKES`,
    accent: 'plasma',
    lines: [
      `Destroying a Centoid, Super Centoid, or Centophage head erases its entire chain at once without splitting.`,
      `Body hits split serpents (capped at ${CENTOID_MAX_SPLITS} living chains); Centophages devour nearby non-Centoids to grow longer.`
    ]
  },
  {
    section: 'rules',
    name: 'TRACTOR BEAM & DUAL FIGHTER',
    tag: 'TWIN FIREPOWER',
    accent: 'amber',
    lines: [
      `V1 Enforcers, Elites (${pct(ELITE_ABDUCTION_CHANCE)}/wave), and Masters (${pct(MASTER_ABDUCTION_CHANCE)}/wave) can abduct your fighter with a Tractor Beam.`,
      `Rescue your captured ship—or earn a 1UP at full 5 lives—for Dual Fighter! Once per match, earning a 1UP at 5 lives while Dual wraps EACH fighter in an independent ${PRISM_SHIELD_HP}-HP Light Prism Aura Shield.`
    ]
  },
  {
    section: 'rules',
    name: 'SPOOF & LANCER VANGUARDS',
    tag: 'SEC 01 W2 / W3+',
    accent: 'cyan',
    lines: [
      'Spoofs (Wave 2+, 2 HP) carry no guns, dive 1.5x faster and 1.5x more often using two fake-outs (mid-swoop snap-back or a deep low-altitude bottom U-turn scoop back up the flank), and have a 25% chance to peel off wave-entry paths early.',
      'Lancers (Wave 3+, 5 HP) fire twin bolts straight down and descend in a stepped, stop-and-surge marching cadence while swaying across their locked vertical lane.'
    ]
  },
  {
    section: 'rules',
    name: 'WRAITH & WING BLADES',
    tag: 'SEC 05+ • RAZOR',
    accent: 'emerald',
    lines: [
      'Wraith (4 HP) is the fastest enemy in the Nexus (slowing to normal ship speed for 6s after launching 4 ranged blades). Its detached blades block Homing Missiles, and its spinning 3-blitz melee rotor shreds shields and deflects Plasma Rings.',
      'Razor Capsule equips Wing Blades (2 wings/side, 1 dmg/0.2s, 10 uses per individual wing [40 total], no timer). Dual Fighter forges 4 giant clockwise Spinning Swords (2 dmg/slice, 15 uses per sword [60 total], no timer). Deflected threats ricochet back into enemies (1 dmg standard projectiles, 1.5 dmg blitzing Botnets, 2 dmg Metamorph snipers). Both forms count as shields and are wiped by FATAL.ERR.'
    ]
  },

  // =========================================================================
  // CHALLENGES & EXTRA ROUNDS
  // =========================================================================
  {
    section: 'challenges',
    name: 'DATA STREAM CADENCE',
    tag: `EVERY ${CHALLENGE_INTERVAL} SECTORS`,
    accent: 'gold',
    lines: [
      `Every ${CHALLENGE_INTERVAL} standard sectors (${STANDARD_WAVES_PER_SECTOR} waves each) unlocks a bonus Data Stream challenge (+10,000 pts for 100%).`,
      'No mid-wave floating capsules appear in challenges—capsules come from enemy drops and clear bonuses.'
    ]
  },
  {
    section: 'challenges',
    name: 'CHALLENGE ESCALATION',
    tag: `CH.0${CHALLENGE_ELITE_START} → CH.04+`,
    accent: 'purple',
    lines: [
      `CH.0${CHALLENGE_ELITE_START}+ adds 2x-HP Elite Raiders and ${CHALLENGE_EXTRA_ROUND_START} Extra Rounds; CH.0${CHALLENGE_MASTER_START}+ adds guarded Master Enforcers.`,
      'CH.04+ (and Hard H-CH.02+) escalates to 3 guarded Masters plus 3 Extra Rounds with Master escorts.'
    ]
  },
  {
    section: 'challenges',
    name: 'CLASSIC EXTRA ROUNDS',
    tag: `CH.0${CHALLENGE_EXTRA_ROUND_START}+`,
    accent: 'cyan',
    lines: [
      `${CLASSIC_EXTRA_NAMES}.`,
      'Test any standard challenge or individual extra round anytime in Training / Sandbox.'
    ]
  },
  {
    section: 'challenges',
    name: 'SPECIALIST EXTRA ROUNDS',
    tag: 'CH.03–04+',
    accent: 'plasma',
    lines: [
      `${SPECIALIST_EXTRA_NAMES}.`,
      `Feature Pulsars, Centoids, Super Centoids, and Master Centophage arenas (serpents escape after ${CHALLENGE_CENTOID_TIME_LIMIT}s).`
    ]
  },

  // =========================================================================
  // HIDDEN MECHANICS
  // =========================================================================
  {
    section: 'hidden',
    name: 'MASTER 10-KILL STREAK',
    tag: `${MASTER_STREAK_REWARD_COUNT} KILLS / 0 DEATHS`,
    accent: 'gold',
    lines: [
      `Destroy ${MASTER_STREAK_REWARD_COUNT} Master Flux (or ${MASTER_STREAK_REWARD_COUNT} Master Null) without dying to spawn a glowing Cyan (or Red) reward capsule.`,
      'Dying resets both streaks; collecting the glowing capsule starts the next streak.'
    ]
  },
  {
    section: 'hidden',
    name: 'CHALLENGE CAPSULE REWARDS',
    tag: 'END-OF-ROUND BONUS',
    accent: 'emerald',
    lines: [
      'Regular round: >50% kills = 75% chance for 1 capsule (100% = guaranteed 1). Combined Extra Rounds: >75% = 1 capsule, 100% = 2.',
      'MASTER RULE: If any Master spawns, you must kill at least 1 Master or the kill-% capsule bonus is voided.'
    ]
  },
  {
    section: 'hidden',
    name: '1UP READY RESERVES',
    tag: 'ON-DEMAND BUTTON',
    accent: 'cyan',
    lines: [
      'Earn an extra life (20,000 pts, then every 35,000) while Dual Fighter is active—or at 4+ lives single—to bank a random unlocked capsule.',
      `Up to ${MAX_READY_SLOTS} distinct activation button slots appear in the gauge bar (duplicates stack x2, x3); additional distinct reserves wait in a hidden queue and slide in automatically as soon as a slot empties (tap or press E).`
    ]
  },
  {
    section: 'hidden',
    name: 'V1 ENFORCER SYNERGY',
    tag: '1 HP LINK BUFF',
    accent: 'amber',
    lines: [
      'Dropping a V1 Enforcer to 1 HP near a Flux or Null Enforcer links its hull color.',
      'When it dies, nearby enemies gain a non-stacking +30% speed (Cyan) or +33% HP (Red) pulse.'
    ]
  },
  {
    section: 'hidden',
    name: 'WAVE SWAPS & ABDUCTIONS',
    tag: 'DYNAMIC FLEETS',
    accent: 'purple',
    lines: [
      `Each wave rolls a ${pct(COST_SWAP_CHANCE)} cost-based ±1 tier unit swap and a ${pct(FLOATING_CAPSULE_CHANCE)} floating capsule chance once unlocked.`,
      `Right after clearing a Challenge, an existing V1 Enforcer has an ${pct(TRACTOR_POST_CHALLENGE_CHANCE)} chance to attempt abduction.`
    ]
  },

  // =========================================================================
  // HARD MODE
  // =========================================================================
  {
    section: 'hardmode',
    name: 'ROUND 1 LIGHT PRISMS',
    tag: '3 FREE STARTER CAPSULES',
    accent: 'cyan',
    lines: [
      'Every Hard Mode run opens with 3 Light Prism buttons that glitch, vortex-collapse, or roulette into 3 free random unlocked capsules right before H01 begins.',
      'Trigger them on demand whenever you want (tap a capsule button or press E).'
    ]
  },
  {
    section: 'hardmode',
    name: 'FULL ROSTER FROM H01',
    tag: `${sec(1 + HARD_MODE_SECTOR_OFFSET)}+ INTENSITY`,
    accent: 'red',
    lines: [
      `Hard Mode starts at ${sec(1 + HARD_MODE_SECTOR_OFFSET)} pacing with all enemies and capsules through ${sec(HARD_MODE_MAX_UNLOCK_SECTOR)} unlocked immediately.`,
      `Hard Challenges start at CH.0${1 + HARD_MODE_CHALLENGE_OFFSET} difficulty with guarded Masters and Extra Rounds.`
    ]
  },
  {
    section: 'hardmode',
    name: 'ROUND 1 MASTER BONUS',
    tag: 'H01 OPENER ONLY',
    accent: 'gold',
    lines: [
      'Your first Master kill in Hard Mode Sector 1 (H01) guarantees 1 random unlocked capsule floats into the arena.',
      'Triggers once per run on Round 1 to give every Hard run an early tactical spike.'
    ]
  },
  {
    section: 'hardmode',
    name: 'FLUX & NULL FIELD DEBUFFS',
    tag: `${pct(HARD_FIELD_DEBUFF_CHANCE)} ON RE-ENTRY`,
    accent: 'red',
    lines: [
      `Surviving Elite or Master Enforcers returning from a dive have a ${pct(HARD_FIELD_DEBUFF_CHANCE)} chance to activate a ${HARD_FIELD_DEBUFF_DUR}s arena field.`,
      `Flux Field slows move & fire rate 1.5x; Null Field reduces outgoing damage to ${NULL_FIELD_DMG_MULT}x (does not stack with thread debuffs).`
    ]
  }
];
