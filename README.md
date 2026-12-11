<div align="center">

# SZARKK

**SENTIENT ZENITH AUGMENTATION RECURSIVE KNOWLEDGE KERNEL**

A neon arcade shooter for the browser.  
Pilot the AUREX fighter, stack capsules, and carve a path through the Nexus.

[![Play Now](https://img.shields.io/badge/%E2%96%B6_PLAY_NOW-00f6ff?style=for-the-badge&labelColor=05080c)](https://szarkk.github.io/SZARKK/)
[![Version](https://img.shields.io/badge/Alpha_Test-0.2.22-ff1e42?style=for-the-badge&labelColor=05080c)](https://szarkk.github.io/SZARKK/)

**[ENTER THE NEXUS](https://szarkk.github.io/SZARKK/)** — phone or desktop, no install.

*Early test build. Expect rough edges.*

</div>

---

## Features

- **2D dodge zone** — weave freely across the bottom 2/5ths of the arena
- **Dual Fighter** — rescue a fighter captured by a tractor beam, or earn a 1UP at full 5 lives, to deploy a 2nd fighter (2x firepower). Once per match, a 1UP at 5 lives or another rescue while Dual is already active wraps each fighter in a 3-HP Light Prism Aura Shield
- **Dual Fighter power-up upgrades** — while Dual is active, Bit Render speeds up (0.25s cadence) with 26 shots instead of 20, the Electro Ball Cannon charges in 3s instead of 4s and adds a second atomic blast, and Fighter Clones deploy 4 holograms instead of 3
- **Eleven stackable capsules** — Cyan, Red, Purple, Cipher, Payload, Forcefield, Yellow, Clone, Plasma, Beacon, and Purge. Up to 6 different power-ups can be active at once; a 7th shifts the oldest into paused standby
- **Ready power-up reserves** — extra lives and the Hard Mode prism opener can bank unlocked capsules as Ready buttons (up to 6 slots) that you activate when you choose, by tapping the button or pressing `E`
- **Nose-locked red laser** — a piercing beam locked to the fighter that drains only while firing (2x DPS vs Normal-tier enemies, 1.5x vs Flux Enforcers, 0.5x vs Null Enforcers)
- **Chain Lightning, Bit Render, Zero-Day & more** — arcing bolts with an Electro Ball Cannon, pixelated X-slash cross-bolts, a virus bolt that turns enemies against each other, placeable Pulse Beacons, a defensive Forcefield, and a Force Quit zone wipe
- **Sector campaign** — 4 waves per sector, with a Challenge stage after every 2nd sector and extra tactical rounds from Challenge 2+. 40 built-in formations and 8 entry patterns
- **A growing hostile roster** — Enforcers, Centoids, Super Centoids, Centophages, and Pulsars, plus Botnets, Polymorphs, Mirai Legions, Sentries, the Metamorph, splitting Bit Bugs, and the Ghost Process / Fatal.ERR
- **Hard Mode [H01+]** — starts at Sector 06 intensity with the full roster and all 11 capsules unlocked from H01. Opens with 3 Light Prisms that turn into 3 free Ready capsules, guarantees a capsule on the first H01 Master kill, adds CRT Field debuffs, and awards a Dual Fighter for a perfect Hard Challenge
- **Hangar & skins** — default 32-bit Aurex Fighter and Nexus Fleet art, with the Alpha Test 0.1.2 neon wireframe kept as a legacy skin
- **Training / Sandbox & Formation Designer** — infinite-lives arena to deploy enemies, test loadouts, and build custom formations with grid snap, mirror, undo, 10 save slots, and JSON import / export
- **Local leaderboard** — top 10 scores per mode, saved in your browser, with an expandable round record for each entry
- **Nexus Archive** — in-game tactical database with three tabs: ARCHIVE (ships, enemies, capsules), SECTORS (unlocks by sector), and FIELD GUIDE (rules, matchups, secrets)
- **CRT / SFX / Auto-Fire** — toggle scanlines, sound, and continuous fire from the HUD

## Controls

Move anywhere in the **bottom 2/5ths** of the arena. Auto-Fire off lets you conserve power-ups; toggle it on for continuous fire.

### Desktop

| Action | Input |
| :--- | :--- |
| Move (2D) | `WASD` or Arrow Keys |
| Fire | `Space`, `Z`, `J`, or Click |
| Activate Ready capsule | `E` (or tap its Ready button) |
| Auto-Fire | `F` |
| Pause | `P` or `Esc` |
| Mute | `M` |

The HUD also has **AUTO**, **CRT**, **SFX**, and pause buttons. Switch to **Touch UI** from the dock if you want on-screen fire. Open **SKINS** from the main menu or pause screen to swap Hangar looks, and **SETTINGS** from the main menu for options.

### Touch

| Action | Input |
| :--- | :--- |
| Move | Touch and drag **anywhere below the dotted line** (you do not need to touch the ship) |
| Fire | Hold or tap **FIRE** with your other thumb |
| Ready capsule | Tap its Ready button (works while steering and firing) |
| PC Mode | Switch back to the compact desktop keybar from the dock |

## Power-Ups

Capsules float mid-arena (10% chance each standard wave once unlocked) or drop after a destroyed enemy. **Shoot the capsule** to activate it. Gauges stack — different colors split the bottom meter. Up to 6 different power-ups are active at once; a 7th shifts the oldest into paused standby (an executing Force Quit is never paused).

**Ready reserves.** Banking a capsule stores it as a Ready button instead of activating it. Up to 6 distinct Ready slots show in the gauge bar (duplicates stack); extras wait in a hidden queue.
- A 1UP banks a random unlocked capsule if Dual Fighter is active, or if you are single with more than 3 lives when the 1UP is earned.
- In Hard Mode, the 3 Light Prisms before H01 each turn into a random unlocked Ready capsule.

| Capsule | Unlocks | What you get |
| :--- | :--- | :--- |
| **Cyan — Homing Missiles** | Sector 02, Wave 3+ | 30 conserved volleys of twin missiles. They track enemies, Enforcer Wings, and floating capsules within 2 planes (76 px) on either side. Shatter Null Threads in one hit and deal **1.5x** damage to Null Enforcers (Elite and Master), but **0.5x** to Flux Enforcers. |
| **Red — Continuous Laser** | Sector 03+ | 11 seconds of nose-locked piercing laser (drains **only while firing**). **2x** DPS vs Normal-tier enemies, **1.5x** vs Flux Enforcers, **0.5x** vs Null Enforcers. Blocked by Null Threads; on Flux Threads it refracts into bolts that move 1.5x faster than other Flux-refracted bullets. Mirai Legion units and Solo Polymorphs resist it by 33%, and Bit Bugs by 75%. |
| **Purple — Arc Wave** | Sector 04+ | 6 wide waves (0.5 dmg each) that void enemy shots. After the 6th wave, **double-tap Fire** for an impact-detonating Arc Cannon Shot (4.0 dmg across a 193 px AOE; tap 1 charges, tap 2 fires — or it auto-fires after 3 seconds). All Centoids resist Arc Waves and the Arc Cannon by 50%, and Bit Bugs resist them by 75%. |
| **Cipher — Bit Render** | Sector 04+ (also 10% Bit Bug lineage clear) | Replaces regular bolts with conserved high-velocity cross-bolts (1.5x regular shot speed) on a 1.0s cycle. A hit carves a pixelated X-slash (each arm 140–203 px tip to tip) dealing 8.0 dmg to every enemy, wing, shield, and Null Thread it cuts. **Solo:** 20 shots. **Dual Fighter:** 26 shots on a 0.25s cadence, firing from both noses. |
| **Payload — Zero-Day** | Sector 05+ (early 10% Solo Polymorph drop from Sector 03+) | Tap Fire to charge 3s (no shooting while charging), then a Zero-Day bolt auto-fires. It deals 0 direct HP damage but erupts in a 56 px Glitch Explosion that infects enemies for 8s (max 10, no tier limit). Infected enemies shoot fellow enemies with 0.5-dmg Virus Bullets, and explode in a 64 px spreading glitch AOE when you defeat them. A hit also gives you 16s of 1.5x damage vs infected enemies. |
| **Forcefield** | Sector 06+ (also 10% Sentry drop) | Pure defense (0 damage). An 8-HP hard-light barrier absorbs enemy bullets and collisions. It materializes in 0.20s whenever you stop shooting and dematerializes in 0.18s before your shots fire. |
| **Yellow — Chain Lightning** | Sector 07+ (also 10% Pulsar drop) | Fires 3-bolt bursts (24 shots) across a front 270° arc (152 px range). Each hit deals 1.0 dmg and jumps up to 200 px to as many as 8 additional targets, and touching enemy bullets ricochet back for 1.5 dmg. Firing grants a 1s electric shock aura; colliding enemies bounce 3 planes (114 px) back with firing disabled for 3s. Not shooting for 4s (3s as Dual Fighter) charges the **Electro Ball Cannon**: 6.0 dmg across a 78 px AOE, 6.0-dmg chains to up to 6 other targets, and 3s attack disable on a hit target. **Dual Fighter:** a second atomic blast follows 0.2s later (0.5s materialize, 94 px AOE, slight knockback). Pulsars resist Chain Lightning and the cannon by 50% and cannot be chained. Dying with this gauge active unleashes a full-screen Cross Lightning blast. |
| **Fighter Clones** | Sector 07+ (also 20% Super Centoid drop) | **Solo:** 3 hologram clones (left, right, back). **Dual Fighter:** 4 clones. They break off after 0.8s with 1s of invincibility and 4 HP each, firing 2x-speed dark-purple bolts for 20 seconds. The timer pauses between sectors, waves, and Challenges. Surviving clones keep fighting even if your ship is destroyed. |
| **Plasma Rings** | Sector 08+ (also 25% Centophage drop) | The ship pauses under a damage-blocking shield. You have 4s to aim a guided line (WASD / arrows, or drag on the playfield) and fire 3 piercing rings (2.5 dmg, 0.25s apart). If you wait, they auto-fire in 3 random directions. After the burst you get 0.5s of invincibility, and an 8s ricochet border starts on the first enemy, shield, or wall hit. Sentry ByteShields bounce the rings. |
| **Beacon — Pulse Beacon** | Sector 09+ (also 30% Metamorph drop) | Press Fire to launch a vertical targeting orb that sweeps up and down; move to aim, press Fire again to anchor it for 16s (up to 2 Beacons at once). It pulses every 1s in a 116 px radius for 1.0 dmg (2x vs Metamorphs) and pops capsules in range. Grants +1 HP Beacon Shield on pulse 1 and every 2 pulses after (max 3 HP); the shield lasts 16s after your last Beacon disappears. |
| **Purge — Force Quit** | Sector 10+ (also 10% Ghost Process / Fatal.ERR drop) | A glitch zone preview alternates between the Enemy Zone and the Player Dodge Zone every 1.0s, with no placement timer. Tap Fire to clear hazards in the highlighted zone and delete a random set of entities over 4.0s, scaled to lives: 6 at 1 life, 10 at 2, 14 at 3, 18 at 4, and every purgeable entity at 5. Split Bit Bugs, serpent segments, and Mirai Legion Botnets each count. Fatal.ERR is immune. You can keep firing while purging, and it works even while the Fatal.ERR burning gauge locks out other power-ups. |

## The Nexus

Start with **3 lives** (cap of 5). An extra fighter arrives at **20,000** points, then every **35,000**.

- Standard sectors run **4 waves**
- A **Challenge** stage starts after every 2nd sector (`Sec 02 → CH.01`, `Sec 04 → CH.02`, and so on)
- **Extra rounds:** Challenge 2+ adds 2 extra tactical rounds; Challenge 4+ adds 3. Extra-round pools include Orbital Diamond Vortex, Twin Pincer Spearhead, Double Helix Barrage, and Iron Phalanx Assault (Challenge 2+); Tesla Surge Trial, Serpent Stampede, and Mirai Legion Siege (Challenge 3+); and Predator Frenzy and Apex Nexus Gauntlet (Challenge 4+). In extra rounds, surviving Centoids, Super Centoids, and Centophages escape after 20s
- Perfect Challenge clear: **+10,000**. Otherwise: **+100** per hit
- **Challenge capsule rewards:**
  - Regular round: perfect = 1 capsule; over 50% hits = 75% chance of 1 capsule
  - Extra rounds combined: perfect = 2 capsules; over 75% hits = 1 capsule
  - If any Master spawned and none were killed, the capsule bonus is voided
- Each wave, a unit has a **5%** chance to swap one tier up or down (cost-based)
- **Dual Fighter & Prism Shield:** rescuing a captured fighter (or a 1UP at 5 lives) gives Dual Fighter. Once per match, rescuing another captured fighter (+2,500 pts) or earning a 1UP at 5 lives while already Dual wraps each fighter in a 3-HP Light Prism Aura Shield
- **Hard Mode** labels sectors `H01+` and Challenges `H-CH`. `H01` plays at Sector 06 intensity; `H-CH.01` starts at Challenge 3 rules (guarded Masters and extra rounds). The full roster and all 11 capsules are unlocked from `H01`. Before H01, 3 Light Prisms turn into 3 random unlocked Ready capsules. The first Master kill in `H01` guarantees one random unlocked capsule. Shooting down 100% of enemies across every round of a Hard Mode Challenge (main round plus extra rounds, with all spawned Masters killed) awards a **Dual Fighter** if you are not already Dual. Hard Mode has its own hi-score and leaderboard. When a surviving Master or Elite Flux/Null Enforcer re-enters, there is a 50% chance of a 4s CRT Field: Flux Field slows move and fire rate by 1.5x; Null Field reduces your damage to 0.33x

### Sectors

From the Nexus Archive **SECTORS** tab:

| Sector | Debut |
| :--- | :--- |
| 01 | V1 Enforcer Patrol |
| 02 | Flux Debut & First Data Stream |
| 03 | Null Threads & Solo Polymorphs |
| 04 | Serpents, Bit Bugs & Bit Render |
| 05 | Mirai Legion & Zero-Day Payload |
| 06 | Masters, Sentries & Forcefield |
| 07 | Pulsars, Super Centoids & Clones |
| 08 | Centophage & Plasma Rings |
| 09 | Metamorph & Pulse Beacons |
| 10+ | Ghost Process & Force Quit |
| Hard Mode [H01+] | Full Roster & Field Debuffs |

### Hostiles

Points are formation / diving unless noted.

| Unit | Debut | HP | Points | Notes |
| :--- | :--- | ---: | ---: | :--- |
| Drone | Sector 01 | 1 | 50 / 100 | Swarming scouts |
| Interceptor | Sector 01 | 1 | 80 / 160 | Wide-arc divers that fire amber plasma |
| V1 Enforcer | Sector 01 | 3 | 150 / 400 | Tractor beam kidnap for Dual Fighter (up to 2 abduction attempts per sector). At 1 HP, proximity to Flux or Null shifts its color and bursts an AOE buff on death (+30% speed or +33% HP) |
| Botnet | Sector 02+ | 3 | 90 / 180 | Drone-sized blitzer: 0.52s lock-on, then a straight 460 px/s blitz. 2% swap-in chance in Challenges |
| Elite Enforcer [Flux] | Sec 02, Wave 3+ | 6 (12 in CH.2+ raids) | 350 / 900 | 10% abduction chance per wave. Cyan Enforcer Wings paint Flux Threads that slow your ship for 10s and shatter after 10 bullet/laser refractions |
| Elite Enforcer [Null] | Sector 03+ | 6 (12 in CH.2+ raids) | 400 / 1000 | 10% abduction chance per wave. Crimson wings paint Null Threads that take 5 hits to shatter and inflict −20% DMG for 10s (no slow) |
| Polymorph | Sector 03+ | 6 | 420 / 900 | 2s after entering formation, infects up to 5 Normal–Elite units into personal Botnets and fires them one at a time every 0.6s. 33% laser resist. Drops 10% Zero-Day Payload |
| Centoid | Sector 04+ | 8 segments (head 4 / body 1) | 220 head / 60 seg | Horizontal zig-zag serpent. Headshots erase the whole chain with no split. Otherwise it can split (max 2 living snakes). 50% resist to Arc Wave & Arc Cannon |
| Bit Bug | Sector 04+ | 9 initial / 2 divided | 400 / 450 (divided 110 / 140) | Max 3 initial per round; never shoots. Materializes from thin air and starts walking immediately. After 3–6s each divides 1→4 into 2-HP bugs. 10% chance per division for 2 daughters to stay fertile; fertile bugs divide every 1–10s, up to 4 generations, 36 living per lineage. 50% chance to split on death (1.0s offspring i-frames). 75% resist to Laser and Arc. Initial Bit Bugs cannot be infected by Polymorphs or Mirai Legions. Clearing a lineage: 10% Cipher, 1% Pulse Beacon |
| Mirai Legion | Sector 05+ | Offense core 20, ≤9 Botnets of 4 · Defense core 32, ≤15 Botnets of 6 | Core 1200 / 1200 · Legion Botnets 90 / 180 | Master-tier Polymorph + Botnet mini-formation. Offense: after every 3 attacks, 40% chance to barrage all Botnets. Defense: waits 3s after entering and attacks 40% slower. 40% chance of a 3-Botnet triple spread. Killing the core wipes its Botnets (25% Payload drop) |
| Master Enforcer [Flux / Null] | Sector 06+ | 18 | 750 / 1800 · 850 / 2000 | Aura-ringed dreadnoughts. Kill 10 of one type without dying for a glowing reward capsule. Guarded in Challenge 3+ / Hard Mode |
| Sentry | Sector 06+ | 4 hull + 20 ByteShield | 420 / 900 | Every 5s, 50% chance to drop its shield, fire 3 shots 0.30s apart, and re-shield. ByteShields stop laser piercing, halt Arc Waves, block lightning chains, and bounce Plasma Rings. Drops 10% Forcefield, 1% Arc Wave, 1% Plasma Rings |
| Super Centoid | Sector 07+ | 10 segments (head 6 / body 2) | 450 head / 120 seg | Elite 90°-corridor serpent. Headshots insta-clear the chain. 20% chance to drop Fighter Clones |
| Pulsar | Sector 07+ | 6 | 380 / 950 | Electro orbs jam firing for 2s (no HP damage). Death sparks halve fire rate for 4s. 50% lightning resist, cannot be chained. 10% chance to drop Chain Lightning |
| Centophage | Sector 08+ | 6+ segments (head 8 / body 3, cap 24) | 1200 head / 250 seg | Master-tier hunter, 1.8× Super Centoid speed. Every 2s has an 80% chance to chase a non-Centoid Normal, Advanced, or Elite unit (6s cooldown on a miss) and devour it to grow. Drops: 25% Plasma Rings, 7% Clones, 7% Chain Lightning |
| Metamorph | Sector 09+ | 36 | 1600 / 2600 | Adaptive Master. Snipes every 1–6s (828 px/s) through allies. At ≤24 HP, 75% resist to the power-up that has hurt it most. At ≤12 HP, absorbs a random Elite or Master and regenerates 12 HP. Drops: 30% Pulse Beacon, 10% Zero-Day, 4% Plasma Rings, 2% Arc Wave |
| Ghost Process | Sector 10+ | 4 | 480 / 640 | Floating glitch skull that wraps off-screen to new edges. Oversized fireballs every 2.4–3.4s: the 1st unshielded hit burns your gauge for 8s and marks you for 10s; a 2nd fireball or any Ghost / Fatal.ERR death explosion while marked kills you. If alive 6s, morphs into Fatal.ERR |
| Fatal.ERR | Morph from Ghost Process | 40 | 1100 / 1600 | Max 1 active. No ranged shots. Immune to Force Quit. Locks on 2–4s after morphing for 16s at half speed, 6s cooldown (regenerates 0.25 HP every 0.25s for 3s), then 50% to lock on again. Contact wipes ALL shields (including Prism) or costs 2 lives if unshielded. Death burns your gauge for 8s. 10% Purge drop |
| Enforcer Wings | Deployed by Elites & Masters | 1 | 150 | High-speed drones that paint cyan Flux Threads or crimson Null Threads |

## Training / Sandbox

Open **TRAINING / SANDBOX** from the main menu for an infinite-lives test arena. Deploy or drag any enemy from the full roster, float, tap-place, or Ready-bank capsules, toggle Dual Fighter and power-ups, pause idle animation, and switch enemies between attack and idle. You can also run a **Training Round** that simulates a real Normal or Hard sector, or test Challenge rounds.

The **DESIGNER** tab lets you build custom formations: grid snap (20 px), Mirror X symmetry, undo, multi-select, 10 local save slots, and JSON import / export. A cost meter compares your formation against a 50 baseline and warns past 4 Masters.

Sandbox runs are for practice — they do not write to the leaderboard.

## Leaderboard

After Game Over, record an 8-character **callsign** to a **top 10** board (Normal and Hard are separate). Each run stores score, sector, and accuracy in your browser. Expand an entry to see its full round record: average sector clear time, average challenge clear time, lives gained and lost, most used power-ups, and the ranked version. Clearing the board takes a two-step confirmation. On phones under 430 px wide, the columns are tightened so rank, callsign, score, sector, and accuracy still fit.

## Play locally

This project uses ES modules, so **double-clicking `index.html` will not work** (`file://` blocks the scripts). Serve the folder instead.

On Windows, double-click **`Play SZARKK.bat`**. It runs `tools/local_server.py`, which checks whether port 8000 is already serving this folder and otherwise moves on to the next free port (up to 8099).

Or run a plain server yourself:

```bash
cd SZARKK
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

Or, in VS Code / Antigravity, right-click `index.html` → **Open with Live Server**.

You can also skip the local setup and [play the live build](https://szarkk.github.io/SZARKK/).

## Project structure

```
index.html              # Game shell, HUD, overlays, Hangar, Archive, and sandbox UI
css/style.css           # Neon arcade UI
js/
  main.js               # Game loop and boot
  config.js             # Version, tuning, and Nexus Archive catalog
  player.js             # AUREX movement and fire
  enemies.js            # Sectors, waves, formations, and Challenge stages
  enforcers.js          # Tractor beam, Flux / Null Elites & Masters, Wings
  special_enemies.js    # Centoids, Super Centoids, Centophages, Pulsars, swaps
  mirai.js              # Botnets, Polymorphs, Mirai Legions, Zero-Day
  ghost_bitbug.js       # Bit Bugs, Ghost Process / Fatal.ERR
  powerups.js           # Capsules, stackable gauges, Ready reserves
  prism_reveal.js       # Hard Mode Light Prism opener
  projectiles.js        # Shots, laser, threads, Arc Wave, lightning, clones, rings
  skins.js              # Hangar registry (32-bit default + Alpha Test 0.1.2 legacy)
  sprite_loader.js / sprite_manifest.js / animator.js
  sandbox.js            # Training / Sandbox arena
  formation_designer.js # Sandbox Formation Designer
  sectors_guide.js      # Nexus Archive Sectors tab
  field_guide.js        # Nexus Archive Field Guide tab
  renderer.js / sprites.js / ui.js / audio.js
  renderers/            # 32-bit Saturn ship, fleet, and combat FX
  leaderboard.js        # Local top 10 (Normal / Hard) with round records
  utils.js
assets/                 # Palettes and installed sprite manifest
tools/                  # export_sprites.html, local_server.py
Play SZARKK.bat         # Windows local launcher
legacy/index-original.html   # Earlier single-file snapshot
docs/                   # Art and skins prep notes
```

## Status

**Alpha Test 0.2.22** — a public early test. Systems are in and playable, but this is still a work in progress. *SZARKK* is a working title. Feedback welcome.

## Changelog

**Alpha Test 0.2.22**
- Force Quit deletes a random set of entities based on lives (6 / 10 / 14 / 18 / all at 5). Fatal.ERR is immune. Dual Fighter charges the Electro Ball Cannon in 3s. Bit Bugs start walking as soon as they materialize
- Dual Fighter power-up upgrades: Bit Render 26 shots on a 0.25s cadence, a second atomic Electro Ball Cannon blast, and 4 Fighter Clones
- Swarm Lockdown Bit Bug formation joins the Sector 10+ and Hard Mode pools alongside 4 Ghost formations; Cipher Matrix Bit Bug formation
- A perfect Hard Mode Challenge awards a Dual Fighter; initial Bit Bugs cannot be infected
- Bit Bugs are tougher (9 HP initial), split later, and can divide on death; Fatal.ERR locks on in bursts and regenerates between them; the Ghost Fire Mark burns the gauge; Force Quit lasts 4s and lets you keep firing
- Bit Bugs, Ghost Process / Fatal.ERR, and the Cipher (Bit Render) and Purge (Force Quit) capsules
- Sandbox Formation Designer with grid snap, mirror, undo, 10 save slots, JSON import / export, formation cost tracking, and multi-select
- Nexus Archive Sectors catalog; Arc Cannon detonation set to 4.0 dmg
- Forcefield at 8 HP; Beacon shields linger 16s; laser, homing, and thread matchups retuned

**Alpha Test 0.2.21**
- Matchup resists: Centoids resist Arc shots, Pulsars resist Chain Lightning, Mirai units resist the Continuous Laser
- Metamorph sniper slowed and rips through allies; Pulse Beacons last 16s, stack to 2, and hit Metamorphs for double damage
- Electro Ball Cannon 6.0 dmg with 6 jumps

**Alpha Test 0.2.20**
- Sentry with its 20-HP ByteShield and the Forcefield capsule (Sector 06)
- Metamorph dodgeable sniper shot; Mirai Legion Botnets blitz faster with a triple-spread chance

**Between 0.1.5 and 0.2.20**
- The Metamorph and Pulse Beacon capsule (Sector 09); Light Prism aura became a 3-HP shield; Zero-Day lasts longer with a wider infection

**Alpha Test 0.1.5**
- Botnets, Polymorphs, and Mirai Legions, plus the Payload capsule's Zero-Day bolt
- Chain Lightning shock shield and Electro Ball Cannon
- Local launcher checks port 8000 before falling through to the next free port

**Alpha Test 0.1.4**
- Field Guide tab in the Nexus Archive
- Hard Mode Light Prism reveal grants Ready capsules from unlocked capsules
- Challenge extra rounds let surviving Centoids escape after 20s
- Challenge clears award capsules by hit accuracy; extra lives can bank Ready power-ups
- Phone controls let you fire while tapping capsules

## Credits

Created by [Szarkk](https://github.com/Szarkk).

Inspired by classic arcade formation shooters.
