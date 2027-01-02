# Bruna · Stonehaven

![Bruna demonstrating her hammer swing and Stonehaven](../../docs/bruna.webp)

Choose **Settings → Arena view → 3D Arena**, put Bruna on the team and use her captain POW to see Stonehaven up close. The model is based on Bruna’s portrait and poses in the middle column of [the coastal roster](../../public/assets/characters/coast.webp).

## Edit in Blender

Open [Bruna.blend](Bruna.blend) in Blender 4.3. Select the Bruna armature and choose Idle, Run, Smash, Stonehaven, Hurt or Fall in the Action Editor. Export manual changes as a [binary glTF](../../public/assets/characters/bruna/bruna.glb) with active vertex colors, skinning and all six actions.

## Rebuild from source

The commands below regenerate both files, overwriting manual edits. Run them from the game directory.

```sh
blender -b -t 2 --python-exit-code 1 -P scripts/bruna/build.py
node --test tests/rigs.test.cjs
```

The hammer is attached to the spine. In `motion.py`, the handle drives both hands and the elbow positions are solved from the arm lengths. The builder samples at 60 Hz to keep the grips attached through the fast downswing. The rig test checks both grips against the exported hammer across Smash and Stonehaven.

The arena uses its existing damage and shield logic. Stonehaven raises the hammer to protect the ally with the lowest health percentage. The visual contact point can vary with fighter spacing.
