# THE WAY TO THE VILLAGE — Phase 2 Implementation Plan

Transform the existing migrated Three.js asset runtime into **THE WAY TO THE VILLAGE**, a complete, atmospheric, story-driven first-person horror game (roughly 5 minutes before the boss encounter) built directly on top of the verified working foundation. All 7 scripted story scenes—from the third-person fall into a dark underground tunnel to the false-exit trap, dragging cinematic, and de-branded Stage 4 arena boss battle—run end-to-end with independent dual-hand webcam tracking, full desktop fallback, a unified replaceable audio system, and a developer-only asset inspector hidden behind a hash route and keyboard shortcut.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The four design preferences below were confirmed during clarification and govern the default player experience. All other requirements from the original Phase 2 brief are preserved in full.

- **Confirmed Decision 1 — Desktop Dual-Hand Aiming Fallback**: When playing without a webcam, the **mouse cursor aims the right-hand weapon** and the **Arrow keys independently steer the left-hand flashlight** (with left-click or Space to fire, `1–4` to switch weapons, `R` to reload, `F` to re-center the flashlight, and `Esc` to pause).
- **Confirmed Decision 2 — Story Pacing & Runtime**: Default pacing targets a **tight ~5-minute cinematic walk** across Scenes 01–06 before the Stage 4 arena boss encounter, paired with an **optional fast-forward toggle** for quicker replay or testing.
- **Confirmed Decision 3 — Placeholder Voice Audio**: Until real recorded voice files are dropped into the public voice audio directories, dialogue plays **subtle character-distinct synthesized tone cues** (using the Web Audio voice bus with automatic audio ducking) synchronized with stylized subtitles. The story never blocks on missing voice files.
- **Confirmed Decision 4 — Developer Asset Inspector Access**: The existing asset inspector is preserved in full but removed from the player-facing main menu. Developers can open it anytime via the **URL hash route** (`#dev` or `#inspector`) or the **`Shift+F1` keyboard shortcut**.
- **Baseline Verification Note**: Inspecting the migrated codebase confirmed three concrete adaptations needed during implementation:
  1. Left-hand tracking currently drives a gesture weapon wheel and must be decoupled so the left wrist strictly aims the flashlight relative to the left shoulder.
  2. Weapon raycasting currently originates from screen-space cursor coordinates and must be aligned with the visible 3D weapon barrel ray.
  3. The existing Stage 4 arena mounts the exterior BINUS celebration plaza inside its exit group; player-facing story mode will strip all BINUS branding and replace the victory exit beyond the north gate with a mysterious fog-shrouded passage.

---

## 1. Overview & Core Concept

- **What It Does**: Delivers an interactive short horror film set inside a subterranean concrete-and-stone tunnel network leading unexpectedly into a sunken gladiator colosseum. The player controls a young woman traveling toward an infected village who accidentally falls underground. While she walks automatically along a scripted spline path through flickering corridors, water puddles, and rusted pipework, the player aims her flashlight with one hand and her weapon with the other—uncovering distant threats, surviving a tunnel zombie ambush, reaching a bright "exit" that springs a trap, getting dragged through an iron gate, and facing **The King · Subject Alpha** before a roaring horde of infected spectators.
- **Target Audience / Persona**: Players on desktop browsers (both with standard webcams for dual-hand body/finger-gun immersion and with standard mouse-and-keyboard setups), plus developers who need quick access to the underlying procedural asset inspector and replaceable audio pipeline.
- **Key Value**: Preserves and elevates every verified working asset from the migration (arena geometry, instanced crowd, 4 procedural weapons, 7 zombie archetypes, 24 OGG clips, local MediaPipe task models and WASM runtime) into one cohesive, tense, end-to-end narrative experience rather than an isolated asset sandbox.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Main Menu**: Full-viewport moody live 3D camera peering down the damp, flickering subterranean tunnel with falling dust motes and distant silhouette fog. Clean typographic stack presenting **THE WAY TO THE VILLAGE** and three options: **New Game**, **Settings**, and **Credits**. Zero asset-inspector chrome appears here.
2. **Input Setup & Webcam Calibration** (on clicking New Game):
   - Choice between **Dual-Hand Webcam** and **Mouse & Keyboard**.
   - Webcam path requests camera permission cleanly with clear error recovery back to keyboard/mouse.
   - Interactive **Dual-Hand Calibration Screen** showing the live mirrored skeleton preview, guiding the player to hold a neutral stance to capture **independent left-shoulder-to-wrist (flashlight)** and **right-shoulder-to-wrist (weapon)** baselines plus finger-gun trigger curl thresholds, with live dual reticle response check before entering Scene 01.
3. **Seven-Scene Story Sequence** (~5 minutes before boss, with optional fast-forward toggle):
   - **Scene 01 — The Fall**: Third-person cinematic featuring the procedural low-poly female protagonist falling through an overhead shaft onto damp tunnel concrete, brushing dust off, looking up at the unreachable opening, and rising with flashlight and weapon. Subtitled dialogue: *"What the hell... Where am I?"* / *"I need to find another way out."*
   - **Scene 02 — The Tunnel**: Seamless cut to first-person dual-arm rig. Autonomous spline walk begins through modular concrete/stone tunnels with hanging cables, overhead pipes, reflective puddles, and debris. Subtitled dialogue: *"I must find a way out of here."* / *"Just keep moving..."*
   - **Scene 03 — Something Is There**: Tension escalates without revealing everything at once—distant footsteps, metallic bangs, scurrying/passing shadow silhouettes across cross-passages, sparking broken lights, sudden steam/pipe bursts, and subtle autonomous camera micro-glances (without hijacking player hand aiming). Subtitled dialogue: *"What is that?"* / *"Hello? Is someone there?"*
   - **Scene 04 — The Encounter**: Walk pace pauses/slows at a gated junction as reused procedural zombies emerge from the gloom into the player's flashlight cone. Player eliminates the wave using barrel-aligned shooting, reload choreography, and `1–4` weapon switching before the gate clears and the walk resumes.
   - **Scene 05 — The Exit**: Warm daylight-like glare spills ahead down an ascending concrete ramp; tunnel fog lightens and the distant arena crowd murmur gradually swells in volume and warmth. Subtitled dialogue: *"Finally..."* / *"Is that the exit?"*
   - **Scene 06 — The Trap**: An infected ambusher lunges from a side alcove—flashlight tumbles and rolls across the wet floor casting a wild spinning beam—hard cut to black with impact audio—followed by a harrowing third-person/low-angle cinematic of the protagonist being dragged backward through a massive iron gate toward the roaring crimson light.
   - **Scene 07 — Welcome to the Arena**: Full reveal of the reused Stage 4 subterranean colosseum with instanced infected spectators (low initial crowd density, scaling adaptively) and **all BINUS branding and celebration plaza assets removed**. Scripted intro dialogue:
     - Announcer: *"Ladies and gentlemen... we have a new contestant!"*
     - Boss: *"You shouldn't have come here."*
     - Protagonist: *"What... is this place?"*
     - Boss: *"Welcome to the arena."*
     - Seamless transition into the playable **The King · Subject Alpha** boss encounter (Phase 1 and Phase 2 mutation/resurrection). Victory unlocks the massive north gate into an enigmatic fog-drenched exit shaft with ending card and restart; defeat offers immediate boss retry or full story restart.
4. **Pause, Settings, Credits & Developer Inspector**:
   - **Pause Menu** (`Esc` or both hands raised): Resume, Fast-Forward toggle, Restart from Boss / Scene / Beginning, Settings, Exit to Menu.
   - **Settings**: Master / Music / Ambient / SFX / Voice volume sliders with category toggles; Graphics quality tier (Auto Adaptive / Low / Medium / High), crowd density, shadows, FOV, and tracking smoothing/sensitivity.
   - **Credits**: Clean horror-film credits overlay honoring the assets and procedural systems.
   - **Developer Asset Inspector** (`#dev` / `#inspector` or `Shift+F1`): Opens the preserved sandbox (Zombies, Weapons, Arena Director, Audio Console, Hand Tracking) with a one-click return button back to the game.

### Visual Identity & Theme

- **Aesthetic Direction**: Grounded low-poly cinematic survival horror—consistent faceted silhouette language across the female protagonist, first-person gloved arms, tunnel modules, zombies, and colosseum so every asset looks authored for the same film.
- **Color Palette & Mood (60-30-10)**:
  - *60% Dominant Neutral Canvas*: Tunnel abyss obsidian (`--background: #080a0c`) fading via `FogExp2` into cold damp slate (`#13181e`), transitioning in Scene 07 to charred colosseum umber (`#100709`).
  - *30% Structural Surfaces*: Weathered concrete/gunmetal overlays (`rgba(12, 14, 17, 0.84)`—solid/translucent without `backdrop-filter` to keep WebGL frame times rock-solid), subtle hairline borders (`rgba(255, 255, 255, 0.09)`), bone-white body text (`#eae5dc`), muted stone secondary labels (`#9d978f`).
  - *10% Accent Budget*: Dried-ember crimson (`--primary: #c92a2a`) reserved strictly for primary actions, boss threat bars, and damage vignettes; tungsten flashlight amber (`--accent: #e5b869`) for warm light pools, speaker names, and reload progress.
- **Typography & Hierarchy (2+1 Font Rule)**:
  - *Display*: **Cinzel** (weights 600–700) for the main horror title, scene title cards, and cinematic outcome headers, balanced to prevent orphan words.
  - *Body & Subtitles*: **Plus Jakarta Sans** (weights 400–600) for menus, settings, calibration instructions, and high-contrast cinema subtitles with subtle dark scrim backing.
  - *Tabular Telemetry*: **JetBrains Mono** (`tabular-nums`) for ammo counts, reload percentage, volume readouts, and separate rendering FPS / tracking latency indicators.
- **Component Styling & Layout**:
  - Zero static pill enclosures or pulsing decorative dots; metadata uses quiet unboxed text with `·` separators.
  - Zero thick left accent borders; separation relies on spacing and all-around hairline rules.
  - During gameplay, the center 3D viewport stays 100% unobstructed: minimal corner weapon/ammo readout, bottom-left health bar, bottom-center subtitle ribbon, subtle unboxed tracking status text, and clean dual reticle markers (a soft dim circle/halo for the flashlight beam aim and a crisp weapon sight matching the true barrel raycast hit point).
- **Interactive Feedback & Motion**: Smooth letterbox bars during Scenes 01, 06, and 07 intro; fast (`<= 180ms`) opacity/transform transitions on overlays; physical camera bob synced to footsteps; dynamic muzzle flash illumination inside the dark tunnel; hitmarker sparks with damage-effectiveness feedback; vignette pulse on low health; graceful `webglcontextlost` fallback view.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Three Strictly Decoupled Aim/Look Controllers**
  - *Chosen Approach*: Separate **CameraLookController** (spline heading + scripted horror micro-glances + recoil/shake), **FlashlightAimController** (left wrist relative to left shoulder, or arrow keys), and **WeaponAimController** (right wrist relative to right shoulder, or mouse cursor).
  - *Why*: In horror combat, an autonomous camera glance toward a sudden pipe noise creates cinematic tension—if the flashlight and weapon were rigidly locked to camera rotation without independent angular targets, player aiming would fight the camera. Separating them keeps both hands steady and responsive.
  - *Alternatives Considered*: Locking camera rotation to the mouse/weapon hand (breaks the independent two-hand requirement and ruins scripted horror framing).

- **Decision 2 — Barrel-Aligned Raycasting Over Pure Screen-Center Projection**
  - *Chosen Approach*: Compute the weapon target point from the right-hand controller, orient the first-person right arm and weapon pivot smoothly toward that world target, and fire both ballistic raycasts and flame/grenade vectors directly from the **actual visible weapon muzzle transform** along the barrel's forward world vector (projecting where the barrel lands onto the HUD reticle).
  - *Why*: Guarantees what the player sees the gun pointing at is exactly where bullets hit—even during recoil recovery, autonomous camera glances, or steep angle shots in the narrow tunnel.
  - *Alternatives Considered*: Firing straight along the camera screen ray regardless of weapon orientation (causes visible mismatch in close quarters).

- **Decision 3 — Modular Chunked Tunnel With Shared Material Library & Instancing**
  - *Chosen Approach*: Build the ~180 m subterranean tunnel from reusable modular segment archetypes (straight concrete vault, stone-lined bend, pipe junction, flooded puddle hall, broken-light alcove, barred security gate, ascending exit ramp) using a shared procedural canvas texture/material registry, instanced rivets/brackets/debris/drips, distance-based segment culling, and at most 2–3 active shadow/dynamic point lights near the player alongside the real flashlight `SpotLight`.
  - *Why*: Delivers rich architectural detail and dramatic lighting contrast with minimal draw calls and zero external GLB/texture 404s, sustaining smooth frame rates even on laptops and software WebGL.
  - *Alternatives Considered*: One massive merged static mesh or dozens of real shadow-casting ceiling lights (kills performance and lacks frustum culling).

- **Decision 4 — Unified Replaceable Audio Architecture With Zero Fake Files**
  - *Chosen Approach*: Keep all 24 existing real OGG files wired by stable audio IDs and organize the replaceable asset directory structure under the public audio tree (with dedicated music, ambience, sfx, and character voice subfolders). For any ID whose audio file has not been dropped in yet, synthesize a realistic procedural Web Audio placeholder on the fly—including subtle character-tuned vocal tone cues for missing voice lines—and clearly label procedural placeholders in the developer inspector without creating empty dummy files. Add a dedicated **Voice bus** that automatically ducks music, ambience, and SFX while dialogue plays.
  - *Why*: Authors can drop real `.ogg` voice recordings or custom horror SFX into the documented folders and they will play immediately with zero code changes, while the game already ships with complete, rich, synchronized audio out of the box.

- **Decision 5 — Separate Rendering FPS & Tracking Latency Adaptive Quality**
  - *Chosen Approach*: Track smoothed rendering frame time and MediaPipe inference latency independently. Adaptive quality adjusts renderer pixel ratio, selective shadow toggles, particle density, and arena spectator count when rendering FPS dips—while keeping MediaPipe hand-tracking inference cadence responsive and unobstructed. On software WebGL, pace the render loop cleanly via WebGL fence sync (`afterDraw`) without altering scene content or gameplay logic.
  - *Why*: Prevents heavy visual frames (e.g., Stage 4 colosseum flames + crowd) from starving webcam gesture detection.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### System & Component Architecture

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                           React Application Shell                          │
│  ┌──────────────────────┐  ┌────────────────────┐  ┌────────────────────┐  │
│  │  Route Guard (#dev / │  │ Player UI Overlays │  │ Dev Asset Inspector│  │
│  │  Shift+F1 shortcut)  │  │ (Main Menu, Setup, │  │ (Preserved Sandbox │  │
│  └──────────┬───────────┘  │  Calibration, HUD, │  │  + Audio Preview)  │  │
│             │              │  Subtitles, Pause, │  └─────────┬──────────┘  │
│             │              │  Settings, Credits)│            │             │
└─────────────┼──────────────┴─────────┬──────────┴────────────┼─────────────┘
              │                        │                       │
              ▼                        ▼                       ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                        GameEngine / Story Runtime                          │
│                                                                            │
│  ┌─────────────────────────┐          ┌─────────────────────────────────┐  │
│  │   StoryDirector (FSM)   │◄────────►│   SplinePathController          │  │
│  │  Scenes 01 → 07, Cues,  │          │  Auto-walk waypoints, bob,      │  │
│  │  Timed Beats, Subtitle  │          │  gate stops, fast-forward mult  │  │
│  │  Timeline, Encounters   │          └─────────────────────────────────┘  │
│  └────────────┬────────────┘                                               │
│               │ triggers audio, cameras, traps, dialogue, boss phases      │
│               ▼                                                            │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                Decoupled Input & Aim Control Triad                   │  │
│  │  ┌──────────────────┐ ┌─────────────────────┐ ┌───────────────────┐  │  │
│  │  │ CameraLookCtrl   │ │ FlashlightAimCtrl   │ │ WeaponAimCtrl     │  │  │
│  │  │ (Spline + horror │ │ (Left wrist vs L    │ │ (Right wrist vs R │  │  │
│  │  │  glances + shake)│ │  shoulder / Arrows) │ │  shoulder / Mouse)│  │  │
│  │  └──────────────────┘ └──────────┬──────────┘ └─────────┬─────────┘  │  │
│  └──────────────────────────────────┼──────────────────────┼────────────┘  │
│                                     ▼                      ▼               │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                     Three.js Scene & World Layer                     │  │
│  │  • Procedural Female Protagonist (3rd-person rig: S01 & S06)         │  │
│  │  • Dual First-Person Arms (Left arm + Flashlight SpotLight /         │  │
│  │    Right arm + Reused Weapon meshes & reload choreography)           │  │
│  │  • Modular Tunnel World (Chunk culling, puddles, pipes, cables,      │  │
│  │    flickering lamps, debris, gates, shadow scare actor, exit ramp)   │  │
│  │  • Reused Stage 4 Arena + Instanced Crowd (BINUS branding removed)   │  │
│  │  • Reused Zombies, Weakness Badges, The King Boss, Combat & FX       │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                            │
│  ┌─────────────────────────┐  ┌──────────────────┐  ┌───────────────────┐  │
│  │ MediaPipe PoseController│  │ Enhanced Audio   │  │ PerformanceMonitor│  │
│  │ Dual-hand tracking +    │  │ Manager & Synth  │  │ Smoothed Render   │  │
│  │ dual calibration +      │  │ (24 OGG + synth  │  │ FPS vs Tracking   │  │
│  │ latency timer (no left- │  │  placeholders +  │  │ ms + Adaptive DPR │  │
│  │ hand weapon switch)     │  │  Voice ducking)  │  │ / Shadows / Crowd │  │
│  └─────────────────────────┘  └──────────────────┘  └───────────────────┘  │
└────────────────────────────────────────────────────────────────────────────┘
```

### Data Model & Persistent State

- **Game Flow State**: `main_menu | input_setup | calibration | playing | paused | victory | defeat`, completely separate from the developer route toggle (`devMode: boolean`).
- **Story Scene State**: Active scene ID (`01_fall` through `07_arena`), normalized spline progress (`0..1`), encounter lock flags (pauses auto-walk during Scene 04 zombie combat until cleared), cinematic letterbox factor, fade-to-black curtain alpha, dropped-flashlight physics state (Scene 06), fast-forward multiplier (`1.0×` or `2.5×`), and active subtitle entry (`speaker`, `text`, `accentTone`, `remainingSec`).
- **Dual-Hand Calibration & Settings** (persisted in `localStorage`): Independent left and right shoulder-to-wrist baselines (`dx, dy`), finger-gun ready/curled angle thresholds, independent smoothing factors, audio volumes (`master`, `music`, `ambient`, `sfx`, `voice`) plus per-category mute flags, and graphics preset (`auto | low | medium | high`, shadow toggle, initial crowd density defaulting to `low`).
- **Unified Audio Manifest Registry**: Stable semantic IDs covering music, tunnel ambience, wind, water dripping, electrical hum, footsteps, breathing, flashlight click/buzz/drop, weapon firing & reload, zombie vocals & attacks, metal impacts, gate opening, body dragging, crowd ambience & cheers, announcer lines, boss lines, protagonist lines, and UI sounds—each declaring optional replaceable file path, category (`music | ambient | sfx | voice | ui`), cooldown ms, priority, random pitch variance, spatial attenuation parameters, and whether a real asset exists vs. procedural Web Audio synthesis fallback.
- **Performance Telemetry State**: Independent exponential moving averages for `renderFps`, `renderFrameMs`, `trackingLatencyMs`, `trackingFps`, and active adaptive quality tier.

### Interactive Component & State Mapping

- **Main Menu (`New Game`, `Settings`, `Credits`)**: `New Game` opens the input mode choice screen; `Settings` opens the live audio/graphics/tracking modal (immediately updating `AudioManager` gains and renderer quality); `Credits` toggles the film credits view.
- **Webcam Permission & Calibration Flow**: Starting webcam triggers `CameraManager` + local MediaPipe WASM/model load; failures display plain recovery text with a single-click switch to Mouse & Keyboard. In Calibration, a countdown or manual capture button records samples for **both** left-hand flashlight neutral position and right-hand weapon neutral position plus trigger curl, immediately updating live aim indicators before **Begin Story** launches Scene 01.
- **Live Gameplay Controls**:
  - *Left hand (Webcam) / Arrow keys (Desktop)* → updates `FlashlightAimController` yaw/pitch → rotates left forearm & real `SpotLight` target + subtle volumetric cone.
  - *Right hand (Webcam) / Mouse cursor (Desktop)* → updates `WeaponAimController` target → rotates right forearm & active `Weapon` barrel → projects exact barrel raycast onto HUD reticle.
  - *Right finger-gun curl / Left-click / Space* → fires active weapon from muzzle along barrel world vector through reused `CombatSystem` and `GrenadeManager`.
  - *Keyboard `1–4` or minimal bottom-right weapon slot click* → calls `WeaponManager.switchWeapon()` (left hand never triggers weapon switching).
  - *`R` key* → triggers reload choreography (`mag_out → mag_in → bolt_rack`) synchronized with procedural right/support hand animation and audio.
  - *`F` key* → re-centers flashlight aim when using arrow keys; `T` or Pause toggle switches fast-forward pacing (`1× / 2.5×`).
  - *`Esc` / `P` / both wrists raised* → pauses simulation, camera loop timers, and ambient crowd bed, opening the Pause overlay.
- **Arena Reveal & Boss Fight Lifecycle**: Scene 06 completion swaps tunnel visibility off and activates the de-branded Stage 4 arena (hiding/removing BINUS signage and plaza), plays the scripted 4-line announcer/boss/protagonist intro sequence with synchronized subtitles and crowd swells, and hands control cleanly into the boss fight against **The King · Subject Alpha** (Phase 1 → Phase 2 mutation + arena crimson atmosphere shift + victory gate reveal or defeat retry).
- **Developer Inspector Route (`#dev` / `#inspector` or `Shift+F1`)**: Cleanly suspends the story engine when entered, mounts the preserved asset inspector (with an updated audio console reflecting both the original OGG files and new replaceable audio IDs / procedural placeholder tags), and restores the player experience when exited.

### Key Verification Milestones

1. Main menu boots directly into **THE WAY TO THE VILLAGE** with zero inspector links and zero BINUS references.
2. Independent dual-hand controls move flashlight and weapon separately in both webcam and mouse+arrow-key modes, with weapon hits matching visible barrel orientation.
3. Full 7-scene playthrough completes end-to-end (Scene 01 fall → Scene 02 tunnel walk → Scene 03 scares → Scene 04 zombie combat → Scene 05 bright false exit + swelling crowd → Scene 06 side ambush, dropped flashlight, black cut, drag through gate → Scene 07 de-branded arena intro dialogue + Phase 1/2 boss fight → win/lose + restart).
4. Audio crossfades, spatial attenuation, crowd swell, and voice-bus ducking work with zero missing-file errors and zero empty dummy audio files.
5. TypeScript (`tsc --noEmit`) and production build (`npm run build`) pass cleanly, and browser runtime verification confirms rendering, interactive flows, and adaptive performance monitoring.
