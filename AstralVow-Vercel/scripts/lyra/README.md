# Lyra · Moon elf prototype

![Idle, staff cast, run and Astral Nova rendered with the game loader](../../docs/lyra.webp)

Choose **Settings → Arena view → 3D Arena** and put Lyra on your team. Her captain POW shows the model at close range. The standard rig remains visible until the GLB is ready and stays available if the model request fails. Other heroes and Classic use their existing art.

## Edit and export

Open [Lyra.blend](Lyra.blend) in Blender 4.3. Select the Lyra armature and use the Dope Sheet’s Action Editor to choose Idle, Run, Cast, Nova, Hurt or Fall. The mesh uses vertex colors. For direct edits, export a binary glTF with skinning, active vertex colors and all actions to [lyra.glb](../../public/assets/characters/lyra/lyra.glb).

The Python sources regenerate both files from scratch, overwriting manual edits. From the game directory run

```sh
blender -b -t 2 --python-exit-code 1 -P scripts/lyra/build.py
node --test tests/rigs.test.cjs
```

Head and hat geometry are in `head.py`, outfit and limbs in `body.py`, and local animation keys in `motion.py`. The staff lives in `weapon.py`. Shared mesh helpers and the rest skeleton live in `../character_builder.py`. Blender uses Z up and negative Y forward. Keep the Head and Hat bone names for camera compensation. Cast and Nova release at 54% of their clip, mapped onto the combat clock by `public/js/render/rigs.js`.

The game ships the matching Three.js r160 GLTFLoader and SkeletonUtils clone helper. To rebuild the browser bundle independently of the model run

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" three@0.160.0 esbuild@0.25.0
NODE_PATH="$tools/node_modules" node scripts/lyra/loader.cjs
```

## Prototype limits

The export has one material and one skinned mesh with 25,037 triangles. Each visible Lyra adds one model draw call and has an independent skeleton. Simultaneous casts can still overlap. Clothing uses hand-keyed motion, so extreme poses can clip. Projectiles follow the arena’s existing trajectories. Mobile layouts were checked in Chromium. Frame rate and thermal behavior on physical phones still need testing before expanding the roster.
