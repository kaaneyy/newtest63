# Zahra · Solar Flare

![Zahra raising her solar spear](../../docs/zahra.webp)

Select **Settings → Arena view → 3D Arena** and field Zahra. Her captain POW shows the moving sun dial and expanding rays up close. Her design uses [the Sunborn portrait](../../public/assets/characters/portraits.webp) and [her original spear and robes](../../public/assets/characters/idle-extra.webp).

## Edit in Blender

Open [Zahra.blend](Zahra.blend) in Blender 4.3. Select the Zahra armature and choose Idle, Run, SunLance, SolarFlare, Hurt or Fall in the Action Editor. Export direct edits to [zahra.glb](../../public/assets/characters/zahra/zahra.glb) as binary glTF with active vertex colors, skinning and all six actions.

## Rebuild the character

Save any manual edits separately. The following commands regenerate both the Blender file and the game asset from source. Run them from the game directory.

```sh
blender -b -t 2 --python-exit-code 1 -P scripts/zahra/build.py
node --test tests/rigs.test.cjs
```

The 23-bone rig uses the shared two-handed grip solver in `../character_builder.py`. The Spear bone controls the shaft. Corona controls the sunstone rays and provides the launch position for the 3D projectiles and POW beam. Halo rotates behind the head. Both attack animations release at 54% of the clip.

The rig tests check both hand positions during the attack and the expansion and return of the sunstone rays. The battle engine still determines damage, targets and impact timing.
