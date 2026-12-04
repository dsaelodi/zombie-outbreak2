# Mode 02 reusable asset export

This package contains selected Mode 01 source, runtime tracking files, and audio for **THE WAY TO THE VILLAGE**. It does not contain the Mode 01 repository, `node_modules`, or generated build output. Mode 01 was not modified.

## What is and is not included

- **Stage 4 arena:** the complete environment is constructed at runtime by Three.js source, not stored as a GLB/FBX/OBJ. The source, crowd, finale set, procedural floor texture, materials, lights, props, and animated details are included under `arena\source\`. No custom shaders or external textures are needed.
- **Weapons:** all four weapon meshes (assault rifle, SMG, flamethrower, frag grenade), materials, muzzle/jet effects, positioning, recoil, sway, and reload choreography are procedural in `weapons\source\`. The current asset manifest has no weapon GLB configured.
- **Hands:** Mode 01 has no separate first-person hand/arm model or authored hand-animation files. A small procedural gloved support hand/forearm is part of `Weapon.ts`; it is animated during reloads. See `hands\README.md`.
- **Zombies:** the current manifest has no zombie GLBs configured. Zombie meshes, simple pivot rigging, procedural animation, stats, and spawning are source-based; there are no separate animation files.
- **Hand tracking:** the dual-hand source, MediaPipe task models, and WebAssembly runtime are included under `documentation\tracking\`. Runtime package dependency: `@mediapipe/tasks-vision` (Mode 01 uses `^1.2.3`). Serve the copied runtime files from a secure origin (HTTPS or localhost).
- **Audio:** reusable OGG files are in `audio\ogg\`. Procedural footsteps, some weapon sounds, and Stage 4 crowd sounds are implemented in the copied audio source; they do not have standalone audio files.

## Loading the Stage 4 environment

The arena can be created as a separate Three.js group without constructing the Mode 01 `World` or campaign. The source needs the `three` package (Mode 01 uses `^0.187.0`) and the three neighboring source files plus the type definition copied alongside it.

```ts
const arena = new ArenaChunk(renderer.capabilities.getMaxAnisotropy(), 'medium', false);
scene.add(arena.root);

// Each render frame:
arena.update(deltaSeconds, elapsedSeconds);

// On teardown:
scene.remove(arena.root);
arena.dispose();
```

`ArenaChunk` builds the arena, lighting, crowd, and the optional exterior celebration scene. Its exterior group begins hidden and the gate, atmosphere, and crowd have public control methods. Enable renderer shadows in the consuming project if desired; the constructor disables some shadow work when `isSoftwareGl` is true. The generated floor texture uses a browser canvas, so construct it in a browser environment.

## Loading weapons and source dependencies

`weapons\source\src\three\entities\Weapon.ts` attaches a weapon group to a supplied camera. The procedural first-person root offset is `(0.24, -0.23, -0.48)`. Construct the weapon with an `AssetManager` instance; because the exported Mode 01 manifest sets `weapon` to `null`, the assault rifle uses its procedural fallback. The other three weapons are always built procedurally.

Use `WeaponManager` for slot/ammo/reload state, `CombatSystem` for combat fire handling, and `Weapon.update()` for per-frame visual animation. `MouseInputProvider` and `PoseInputProvider` both map `Digit1`–`Digit4` to rifle, SMG, flamethrower, and grenade. `Game.ts` in the original repository connects the input selection to `WeaponManager` and the visible weapon. The full combat orchestration is not duplicated as a standalone Mode 02 game framework.

## Zombie models and animation behavior

`zombies\source\src\three\entities\Zombie.ts` builds the procedural variants and their pivot-based visuals; its update logic drives idle/walk/attack/hit/death behavior and boss-specific states. `SpawnSystem.ts` is the spawning integration reference. The optional GLB loader in `AssetManager.ts` can use standard-anatomy zombie GLBs if supplied in a future project; expected clip names are `Idle`, `Walk`, `Attack`, `Hit`, and `Death`. No such model or clip files are currently configured in Mode 01.

## Tracking behavior verified in source

- `CameraManager.ts` requests a 640×480 user-facing webcam stream.
- `PoseTracker.ts` runs one Pose Landmarker and a Hand Landmarker configured for up to **two hands**.
- `LandmarkUtils.ts` selects distinct right and left hands by wrist proximity to pose wrists, with MediaPipe handedness labels as fallback.
- The **right hand** aims by its wrist offset from the right shoulder and fires with a finger-gun stance plus index curl.
- The **left hand** opens the weapon wheel by holding a fist and closes it with an open hand. While the wheel is open, the **right hand** selects weapons by holding up 1–4 fingers. Thus dual-hand control is implemented, not merely inferred from two-hand detection.
- Both pose wrists raised above their shoulders for the configured hold duration trigger pause.
- Keyboard `1`–`4` switches directly in both pose and mouse input modes.

The tracking code and the task/WASM files are reference copies, not a separately bootstrapped application. Keep the model URLs and WASM directory paths aligned with `ASSET_CONFIG` in the copied `gameConfig.ts`; the Mode 01 defaults are `/models/pose_landmarker_lite.task`, `/models/hand_landmarker.task`, and `/wasm`.

## Audio use

Copy files from `audio\ogg\` into the new project's public audio directory and use the exact asset IDs/paths in `audio\source\src\audio\AudioManifest.ts`. `AudioManager.ts` loads and plays the manifest entries. `ProceduralAudio.ts` synthesizes footsteps, selected weapon effects, impacts, and crowd sounds through Web Audio. `ArenaCrowdAudioController.ts` generates Stage 4 crowd ambience; no crowd recording is needed.

The complete source-origin and export-path inventory is in `ASSET_INVENTORY.md`.
