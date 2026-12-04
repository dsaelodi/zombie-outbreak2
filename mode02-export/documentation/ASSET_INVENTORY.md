# Mode 02 asset inventory

Mode 01 source root: `C:\Users\Asus\Desktop\PROJECT\.vscode\zombie-outbreak2`

Paths in the **Exact File Path** column show both the Mode 01 origin and the extracted copy. Copy paths are relative to `mode02-export\`. The package preserves source files without editing them.

| Asset | Exact File Path | Format | Dependencies | Reusable? |
|---|---|---|---|---|
| Stage 4 arena floor, walls, stands, gates, lights, and props | Source `src\three\world\ArenaChunk.ts`; export `arena\source\src\three\world\ArenaChunk.ts` | TypeScript; runtime Three.js geometry | `three`; sibling arena sources; browser canvas for floor texture | Yes — instantiate `ArenaChunk` |
| Stage 4 floor texture/material construction | Same `ArenaChunk.ts` path above | CanvasTexture and Three.js materials generated in code | Three.js; browser canvas | Yes — procedural, no texture image required |
| Arena crowd and animated spectators | Source `src\three\world\ZombieCrowdManager.ts`; export `arena\source\src\three\world\ZombieCrowdManager.ts` | TypeScript; instanced geometry | Three.js; `CrowdDensityLevel` type | Yes — 600–1,800 procedural crowd instances |
| Exit celebration plaza/signage set | Source `src\three\world\BinusCelebrationScene.ts`; export `arena\source\src\three\world\BinusCelebrationScene.ts` | TypeScript; generated geometry/materials | Three.js; browser canvas for generated text | Yes — used by `ArenaChunk` |
| Arena crowd density type/config dependency | Source `src\data\gameConfig.ts`; export `arena\source\src\data\gameConfig.ts` | TypeScript | None for this type | Yes |
| Assault rifle (slot 1) | Source `src\three\entities\Weapon.ts`; export `weapons\source\src\three\entities\Weapon.ts` | Procedural Three.js mesh/material code | Three.js; weapon ID type; `AssetManager` interface | Yes — no external model/texture |
| SMG (slot 2) | Source `src\three\entities\Weapon.ts`; export `weapons\source\src\three\entities\Weapon.ts` | Procedural Three.js mesh/material code | Same as above | Yes — no external model/texture |
| Flamethrower (slot 3) | Source `src\three\entities\Weapon.ts`; export `weapons\source\src\three\entities\Weapon.ts` | Procedural Three.js mesh/material code | Same as above | Yes — no external model/texture |
| Frag grenade (slot 4) | Source `src\three\entities\Weapon.ts`; export `weapons\source\src\three\entities\Weapon.ts` | Procedural Three.js mesh/material code | Same as above | Yes — no external model/texture |
| Weapon first-person positioning, sway, recoil, firing effects and reload choreography | Source `src\three\entities\Weapon.ts`; export `weapons\source\src\three\entities\Weapon.ts` | TypeScript animation/effect code | Three.js; `utils\math.ts` | Yes — visual effects and animation are procedural |
| Weapon ammo, cooldown, reload phases, and switching state | Source `src\three\systems\WeaponManager.ts`; export `weapons\source\src\three\systems\WeaponManager.ts` | TypeScript | `EventBus`, `gameConfig.ts`, `weapons.ts` | Yes — logic reference |
| Weapon fire and combat dispatch | Source `src\three\systems\CombatSystem.ts`; export `weapons\source\src\three\systems\CombatSystem.ts` | TypeScript | Mode 01 combat systems/entities and Three.js | Yes — integration reference; not standalone |
| Grenade flight/explosion handling | Source `src\three\systems\GrenadeManager.ts`; export `weapons\source\src\three\systems\GrenadeManager.ts` | TypeScript | Three.js and combat/game state types | Yes — integration reference |
| Weapon IDs, slot order, and stats | Source `src\data\weapons.ts`; export `weapons\source\src\data\weapons.ts` | TypeScript | None | Yes |
| Optional weapon GLB loader (not configured) | Source `src\three\AssetManager.ts`; export `weapons\source\src\three\AssetManager.ts`; manifest `public\assets\asset-manifest.json` | TypeScript / JSON | Three.js GLTFLoader; SkeletonUtils | Optional — manifest weapon is `null` |
| Numeric helpers used by weapon animation | Source `src\utils\math.ts`; export `weapons\source\src\utils\math.ts` | TypeScript | None | Yes |
| Procedural support forearm, wrist and glove | Source `src\three\entities\Weapon.ts`; export `weapons\source\src\three\entities\Weapon.ts` | Procedural Three.js meshes | Three.js | Limited — one support hand/forearm only; no standalone model |
| First-person hand/arm holding, shooting, and reload animation files | No separate Mode 01 files; reload arm motion is in `src\three\entities\Weapon.ts` | None separate | `Weapon.ts` | No separate assets exist |
| Zombie body/rig, variant visuals, animation behavior and attacks | Source `src\three\entities\Zombie.ts`; export `zombies\source\src\three\entities\Zombie.ts` | TypeScript; procedural pivot rig and meshes | Three.js; zombie stats; math; `AssetManager` type | Yes — source-based; no standalone model |
| Zombie spawning integration | Source `src\three\systems\SpawnSystem.ts`; export `zombies\source\src\three\systems\SpawnSystem.ts` | TypeScript | Mode 01 world, stages, events, and `Zombie` | Yes — integration reference |
| Zombie weakness badge visual | Source `src\three\entities\WeaknessBadge.ts`; export `zombies\source\src\three\entities\WeaknessBadge.ts` | TypeScript; generated canvas/Three.js sprite | Three.js; browser canvas | Yes |
| Zombie variants, stats and damage rules | Source `src\data\zombies.ts`; export `zombies\source\src\data\zombies.ts` | TypeScript | Weapon ID type | Yes |
| Zombie model/animation override manifest | Source `public\assets\asset-manifest.json`; listed here (not copied; all model overrides are null) | JSON | `AssetManager` | No current GLB assets to extract |
| Webcam initialization | Source `src\cv\CameraManager.ts`; export `documentation\tracking\source\src\cv\CameraManager.ts` | TypeScript / browser MediaDevices API | Secure browser context | Yes |
| Pose and hand landmark detection | Source `src\cv\PoseTracker.ts`; export `documentation\tracking\source\src\cv\PoseTracker.ts` | TypeScript | `@mediapipe/tasks-vision`; task models; WASM | Yes |
| Left/right hand selection, finger evaluation, and aim offsets | Source `src\cv\LandmarkUtils.ts`; export `documentation\tracking\source\src\cv\LandmarkUtils.ts` | TypeScript | MediaPipe result types; `utils\math.ts`; local types | Yes |
| Gesture recognition (finger-gun trigger and pause) | Source `src\cv\GestureRecognizer.ts`; export `documentation\tracking\source\src\cv\GestureRecognizer.ts` | TypeScript | `PoseConfig`; local types | Yes |
| Two-hand weapon-wheel gesture state machine | Source `src\cv\LeftHandGestureController.ts`; export `documentation\tracking\source\src\cv\LeftHandGestureController.ts` | TypeScript | Weapon order; game config; math | Yes |
| Tracking orchestration, aim smoothing and tracking preview | Source `src\cv\PoseController.ts`; export `documentation\tracking\source\src\cv\PoseController.ts` | TypeScript | Other copied `cv` files; config; math; MediaPipe | Yes |
| Pose calibration | Source `src\cv\PoseCalibration.ts`; export `documentation\tracking\source\src\cv\PoseCalibration.ts` | TypeScript | Local types/math | Yes |
| Tracking data interfaces and landmark indices | Source `src\cv\types.ts`; export `documentation\tracking\source\src\cv\types.ts` | TypeScript | Weapon ID type | Yes |
| Pose input provider; keyboard `Digit1`–`Digit4` mapping | Source `src\input\PoseInputProvider.ts`; export `documentation\tracking\source\src\input\PoseInputProvider.ts` | TypeScript | `PoseController`; player input and weapon types | Yes |
| Mouse input provider; keyboard `Digit1`–`Digit4` mapping | Source `src\input\MouseInputProvider.ts`; export `documentation\tracking\source\src\input\MouseInputProvider.ts` | TypeScript | Player input and weapon types | Yes |
| Pose task model | Source `public\models\pose_landmarker_lite.task`; export `documentation\tracking\runtime\models\pose_landmarker_lite.task` | MediaPipe `.task` model | MediaPipe Tasks Vision | Yes |
| Hand task model | Source `public\models\hand_landmarker.task`; export `documentation\tracking\runtime\models\hand_landmarker.task` | MediaPipe `.task` model | MediaPipe Tasks Vision | Yes |
| MediaPipe WASM runtime files | Source `public\wasm\vision_wasm_internal.js`, `vision_wasm_internal.wasm`, `vision_wasm_module_internal.js`, `vision_wasm_module_internal.wasm`; export `documentation\tracking\runtime\wasm\` (same filenames) | JavaScript / WebAssembly | `@mediapipe/tasks-vision` | Yes |
| Weapon audio: gunshot samples | Source `public\assets\audio\gunshot.ogg`, `gunshot-var.ogg`; export `audio\ogg\` (same filenames) | OGG audio | Audio manifest / Web Audio | Yes |
| Weapon audio: empty, handling, reload | Source `public\assets\audio\weapon-empty.ogg`, `weapon-handling.ogg`, `weapon-reload.ogg`; export `audio\ogg\` (same filenames) | OGG audio | Audio manifest / Web Audio | Yes |
| Zombie audio: attack | Source `public\assets\audio\zombie-attack.ogg`; export `audio\ogg\zombie-attack.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Zombie audio: death | Source `public\assets\audio\zombie-death.ogg`; export `audio\ogg\zombie-death.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Zombie audio: groan | Source `public\assets\audio\zombie-groan.ogg`; export `audio\ogg\zombie-groan.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Zombie audio: hit | Source `public\assets\audio\zombie-hit.ogg`; export `audio\ogg\zombie-hit.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Zombie audio: walk | Source `public\assets\audio\zombie-walk.ogg`; export `audio\ogg\zombie-walk.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Environment ambience: city | Source `public\assets\audio\ambience-city.ogg`; export `audio\ogg\ambience-city.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Environment ambience: distant zombie | Source `public\assets\audio\ambience-distant-zombie.ogg`; export `audio\ogg\ambience-distant-zombie.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Environment ambience: wind | Source `public\assets\audio\ambience-wind.ogg`; export `audio\ogg\ambience-wind.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Music: game over | Source `public\assets\audio\music-gameover.ogg`; export `audio\ogg\music-gameover.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Music: gameplay | Source `public\assets\audio\music-gameplay.ogg`; export `audio\ogg\music-gameplay.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Music: menu | Source `public\assets\audio\music-menu.ogg`; export `audio\ogg\music-menu.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Music: victory | Source `public\assets\audio\music-victory.ogg`; export `audio\ogg\music-victory.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Mission/UI audio: mission fail | Source `public\assets\audio\mission-fail.ogg`; export `audio\ogg\mission-fail.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Mission/UI audio: mission start | Source `public\assets\audio\mission-start.ogg`; export `audio\ogg\mission-start.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Mission/UI audio: stage complete | Source `public\assets\audio\stage-complete.ogg`; export `audio\ogg\stage-complete.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| UI audio: click | Source `public\assets\audio\ui-click.ogg`; export `audio\ogg\ui-click.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| UI audio: pause | Source `public\assets\audio\ui-pause.ogg`; export `audio\ogg\ui-pause.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| UI audio: resume | Source `public\assets\audio\ui-resume.ogg`; export `audio\ogg\ui-resume.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| UI audio: select | Source `public\assets\audio\ui-select.ogg`; export `audio\ogg\ui-select.ogg` | OGG audio | Audio manifest / Web Audio | Yes |
| Footsteps, weapon variations, impacts, arena crowd ambience/cheers | Source `src\audio\ProceduralAudio.ts`, `src\audio\ArenaCrowdAudioController.ts`; exports `audio\source\src\audio\...` | TypeScript / Web Audio synthesis | Web Audio API; copied audio manifest and support files | Yes — no standalone files |
| Audio IDs and file mapping | Source `src\audio\AudioManifest.ts`; export `audio\source\src\audio\AudioManifest.ts` | TypeScript | Audio files; `SoundId` contract | Yes |
| Audio loading/playback and category controls | Source `src\audio\AudioManager.ts`; export `audio\source\src\audio\AudioManager.ts` | TypeScript | Web Audio API; manifest; procedural audio; settings | Yes |

## Export notes

- There are no arena, weapon, player-hand, or zombie GLB/FBX/OBJ assets in the Mode 01 public asset tree. `public\assets\asset-manifest.json` sets all model overrides to `null`.
- Stage 4 does not use external texture or shader files. Its geometry, standard/basic materials, canvas textures, particles, and lighting are assembled by the included TypeScript.
- The OGG inventory lists files actually present under `public\assets\audio`. Footsteps, several weapon-specific firing/reload sounds, and Stage 4 crowd effects are synthesized in source and therefore have no audio-file path.
- No font packages, install artifacts, `node_modules`, unrelated image/prompt files, or Mode 01 build output were included.
