# First-person hands

Mode 01 does not contain separate first-person hand/arm model files or authored hand animation clips.

The only first-person hand geometry found is a procedural support forearm, wrist, and glove built inside:

- `..\weapons\source\src\three\entities\Weapon.ts` — `buildSupportHand()`

That support hand is positioned alongside the weapon and moved during the rifle, SMG, and flamethrower reload choreography in `Weapon.update()`. The weapon itself has procedural idle sway, aim, recoil, equip, throw, muzzle flash, and flamethrower-jet behavior. No dedicated shooting/reload hand animation assets or right-hand holding model can be extracted.

The source file remains in the `weapons` package to avoid duplicating a second copy of the same implementation.
