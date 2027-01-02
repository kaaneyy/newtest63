# Neris · Stormseeker

![Neris taking flight and drawing her bow](../../docs/neris.webp)

Select **Settings → Arena view → 3D Arena** and put Neris on the team. Her captain POW shows the wing spread and draw at close range. The design follows the left column of [the coastal roster](../../public/assets/characters/coast.webp).

## Edit the character

Open [Neris.blend](Neris.blend) with Blender 4.3. Select the Neris armature and choose Idle, Run, Shoot, Stormseeker, Hurt or Fall in the Action Editor. Export manual edits to [neris.glb](../../public/assets/characters/neris/neris.glb) as binary glTF with active vertex colors, skinning and all actions.

## Regenerate the model

The following commands regenerate the Blender file and game asset from the scripts. Save any manual edits separately before running them from the game directory.

```sh
blender -b -t 2 --python-exit-code 1 -P scripts/neris/build.py
node --test tests/rigs.test.cjs
```

The 25-bone skeleton uses separate left and right wing joints. The string tips follow Bow while the center follows Nock. The Arrow bone scales down as the string snaps forward. The arena draws the projectile separately, with flight time and targeting from the combat engine. The tests check both hand positions, wing motion, draw and release for both attacks.
