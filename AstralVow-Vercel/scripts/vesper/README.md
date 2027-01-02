# Vesper · Crimson Reap

![Vesper wielding two hooked daggers](../../docs/vesper.webp)

Choose **Settings → Arena view → 3D Arena** and put Vesper on your team. Watch her opening leap, then try her captain POW for a close-up. Each Vesper in a duel has an independent skeleton and animation clock.

## Editing the character

Open [Vesper.blend](Vesper.blend) in Blender 4.3. Select the Vesper armature and choose Idle, Run, Leap, Slash, Reap, Hurt or Fall in the Action Editor. The two dagger bones are children of their respective hands. Hair, cape and front panel use separate animation channels.

The game loads [vesper.glb](../../public/assets/characters/vesper/vesper.glb) on demand. Export direct edits as binary glTF with active vertex colors, skinning and all actions. Keep the Head bone name for the arena camera.

## Regenerating from source

The commands below overwrite the Blender file and GLB with the scripted model. Run them from the game directory after saving any manual edits separately.

```sh
blender -b -t 2 --python-exit-code 1 -P scripts/vesper/build.py
node --test tests/rigs.test.cjs
```

The build uses the shared mesh and skeleton helpers in `../character_builder.py`. Vesper’s geometry lives in `head.py`, `body.py` and `weapon.py`. Edit `motion.py` for local bone poses. The arena supplies leap height and travel. Reap sweeps the right blade at 54% and the left at 74% of the clip. The battle engine still controls damage and healing independently of visual blade contact.
