# AXIOM — Shenlong Peak

> A browser-based, third-person fantasy adventure prototype. Explore Shenlong Peak, train, take on missions, and uncover the mysteries surrounding the Church of AXIOM.

## 🎮 Play AXIOM

**Play the live prototype:** https://axiom-code-red5.vercel.app

> Best experienced on desktop.

## 🐉 Path A: The Domino Protocol — Dragon Resonance

**Domino Protocol is AXIOM's signature combat mechanic.** Rather than treating every attack as an isolated hit, combat can trigger a resonance chain whose effects extend beyond the target.

### The idea

- **Focused strike:** A successful hit initiates the resonance system. The system is connected to player attacks and damage resolution.
- **Chain resonance:** Resonance can spread its effects across nearby enemies, creating a domino-like chain reaction.
- **Stagger and knockback:** Chain reactions can interrupt enemies and alter their positioning.
- **Corruption:** Chain effects introduce a combat consequence represented by corruption. Corruption is integrated with enemy combat behaviour.
- **Threat escalation:** Enemy movement speed and damage are influenced by Domino Protocol multipliers; staggered enemies can temporarily stop acting.
- **Recovery interaction:** Player recovery calls into Domino Protocol to clear or alter resonance-related state.
- **Mission reset:** The protocol is reset when a new forest encounter is prepared; corruption is reset at relevant mission transitions.
- **Additional resonance actions:** The main game also routes Spirit Bolt attacks through the resonance system.

### Why it matters

Domino Protocol is intended to make combat a tactical choice: the player can pursue powerful chained attacks, but resonance and corruption can have consequences for the encounter. It connects combat, enemy behaviour, player recovery and mission state instead of existing as an isolated damage bonus.

### Integration in the current prototype

`src/main.js` connects the protocol through `src/domino.js`:

- `createDominoProtocol(...)` receives the scene, UI root, player accessor, enemy list, damage callback and XP callback.
- Sword attacks call `domino.resolveHit(...)`.
- Spirit Bolt attacks also call `domino.resolveHit(...)`.
- Enemy AI reads `getEnemySpeedMultiplier()` and `getEnemyDamageMultiplier()`.
- Enemy logic checks `isStaggered(...)`.
- Player recovery calls `onPlayerRecovered()`.
- Mission setup calls `resetForMission()`; mission transitions can call `resetCorruption()`.
- `domino.update(delta)` is called in the game loop.

> **Implementation note:** The game-side integration is present in `main.js`. The exact values, radius/chain rules, meter behaviour, thresholds, effects and balancing are defined in `domino.js`, which should be consulted when documenting those specifics. This README intentionally does not claim exact numbers or details that cannot be confirmed from the integration file alone.

---

## 🎮 About AXIOM

AXIOM is a stylized cinematic fantasy adventure about a young protagonist raised in an orphanage under the Church of AXIOM. After a selection ceremony separates the protagonist from their close friend Max and assigns the protagonist to Shenlong Peak, the player begins a new journey of training, missions, combat and discovery.

The first chapter is designed as a contained experience that introduces the world and its mysteries, while ending on a cliffhanger.

## 📖 Story — Part 1

- **The Orphanage:** The protagonist and Max grow up under the care and teachings of the Church of AXIOM.
- **The Selection Ceremony:** Children are assigned to one of three villages.
- **Separation:** Max is assigned elsewhere; the protagonist is sent to Shenlong Peak.
- **Shenlong Peak:** The player explores the village, trains and undertakes missions under the authority of Ryujin, the Dragon Emperor.
- **Unanswered questions:** Missions and discoveries gradually challenge the Church's public image.
- **Ryu:** The chapter's final major encounter is intended to lead to riddles, a mysterious blessing, Ryu's disappearance and a *To Be Continued* ending.

## 🌄 Current playable prototype

The project is being developed incrementally. Features present in the current `main.js` include:

- Three.js 3D scene with terrain, lighting, fog and a third-person camera.
- Asset-based village scenery and environment props.
- GLB samurai character loading and animation playback.
- Keyboard movement and mouse camera rotation.
- Village guide interaction and dialogue.
- Mission progression for village exploration.
- Forest mission with Forest Imps and an Alpha Imp.
- Enemy pursuit, attack behaviour, health and defeat handling.
- Player vitality, XP feedback and recovery at a healer.
- Combat HUD and contextual interaction prompts.
- Collision handling for the player, enemies, village geometry and scenery.
- Training and story systems connected through the current game loop.
- Domino Protocol integration with sword and Spirit Bolt attacks.
- Summit/Ryu encounter and ending sequence logic present in the codebase.

> This is a prototype, not a claim that every feature listed in the full product vision is complete, polished or fully tested.

## 🕹️ Controls

| Input | Action |
|---|---|
| `W` | Move forward |
| `A` | Move left |
| `S` | Move backward |
| `D` | Move right |
| Hold right mouse button + move mouse | Rotate camera |
| `E` | Interact / advance dialogue |
| `F` | Sword attack |
| `R` | Spirit Bolt (when available/unlocked) |
| `Q` | Dragon's Blessing / special action (subject to current unlock/system implementation) |
| `C` | Toggle collider debug visualization |

Controls and availability may evolve as the prototype changes.

## 🧭 Gameplay loop

1. Explore Shenlong Peak and its surroundings.
2. Talk to NPCs and follow mission objectives.
3. Train and develop combat capabilities.
4. Engage enemies using regular attacks and resonance-based combat.
5. Earn XP and progress through missions.
6. Encounter narrative clues and continue toward the chapter's planned climax.

## ⚔️ Combat and progression

- **Sword combat:** Close-range attacks against enemies.
- **Spirit Bolt:** A ranged ability connected to the resonance system (availability depends on progression/unlock state).
- **Guard/defence and attributes:** Training and progression systems are being developed to support offence, magic and defence.
- **Enemy behaviour:** Enemies pursue, attack, react to stagger and are affected by protocol multipliers.
- **XP:** Defeating enemies and completing missions can reward XP.
- **Recovery:** When defeated, the player can recover through the healer sequence.

## 🏔️ World

**Shenlong Peak** is the first intended playable village chapter. The environment includes a village, forest encounter area, mountain scenery and a summit sequence. The playable scope is intentionally bounded to keep the prototype achievable and suitable for browser performance.

## 🛠️ Technology

- **JavaScript**
- **Three.js** — 3D rendering and scene management
- **Vite** — development server and build tool
- **GLB/glTF** — 3D character and environment assets
- **Three.js `GLTFLoader`** — model loading
- **Three.js `AnimationMixer`** — character animation
- **HTML/CSS** — interface and HUD

The PRD describes a future/target architecture and may include technologies or features not yet implemented in the current code.

## 📁 Project structure

```text
AXIOM/
├── public/
│   └── models/
│       ├── samurai.glb
│       └── village/        # Environment models and assets
├── src/
│   ├── main.js             # Scene, gameplay, player, missions and orchestration
│   ├── domino.js            # Domino Protocol / resonance combat
│   ├── trainingGrounds.js  # Training functionality
│   └── style.css            # Game styling
├── index.html
└── package.json
```

This structure reflects the files referenced by the current project code; your local asset folders may contain additional files.

## 🚀 Run locally

### Prerequisites

- Node.js and npm installed
- A modern desktop browser with WebGL support

### Setup

```bash
# Clone the repository
git clone https://github.com/Archit-1344/Axiom_Web.git
cd AXIOM

# Install dependencies
npm install

# Start the Vite development server
npm run dev
```

Open the local URL printed by Vite (commonly `http://localhost:5173/`).

### Build

```bash
npm run build
```

If the build script is configured in `package.json`, this produces the production build in Vite's output directory.

## 📌 Project vision and roadmap

The broader Part 1 vision described in the PRD includes:

- A short orphanage prologue.
- The Selection Ceremony and separation from Max.
- Arrival and exploration at Shenlong Peak.
- Offence, magic and defence training.
- Missions, monsters, NPCs and clues.
- The final encounter with Ryu.
- A mysterious blessing, Ryu's disappearance and a *To Be Continued* ending.

Additional villages, Max's parallel story, the Church's full mystery, expanded RPG systems and further chapters are future scope.

## ⚠️ Prototype status

AXIOM is actively being built. Gameplay, balance, visuals, story content and controls are subject to change. The README distinguishes current code integration from the wider intended scope; implementation details and balance for Domino Protocol should be checked in `domino.js`.

## 📜 Credits and assets

Third-party models, animations, textures, audio and other assets should be credited here with their original sources and licenses before public release. Verify each asset's license and redistribution requirements.

---

*AXIOM — Part 1: Shenlong Peak. The journey begins.*
