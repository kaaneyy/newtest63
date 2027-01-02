// A shared mesh with a separate skeleton and animation clock for each fighter.
function characterRig(slug, attack, special, scale, closeScale, closeSide = -1) {
  const pool = [];
  // Local offsets from the animated weapon bones in the exported GLBs.
  const [bone, ...offset] = {
    lyra:["Staff",0,0,.7], vesper:["BladeR",.04,0,.49], bruna:["Hammer",.697,0,0],
    neris:["Bow",0,0,.06], zahra:["Corona",0,0,0],
    kaia:["BladeR",0,0,.95],
  }[slug];
  let asset, loading, used = 0;
  function load() {
    if (!loading) {
      loading = new AstralGLTF.GLTFLoader().loadAsync(`assets/characters/${slug}/${slug}.glb`)
        .then(gltf => {
          const material = new THREE.MeshToonMaterial({vertexColors:true, side:THREE.DoubleSide});
          gltf.scene.traverse(part => {
            if (!part.isMesh) return;
            part.material.dispose();
            part.material = material;
            part.frustumCulled = false;
          });
          asset = gltf;
          if (match?.paused && match.in3D) drawScene();
        })
        .catch(error => {
          console.warn(slug + " model unavailable, using standard rig", error);
        });
    }
    return loading;
  }

  function create(scene) {
    const model = AstralGLTF.clone(asset.scene);
    scene.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const actions = {};
    for (const clip of asset.animations) {
      const action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopOnce,1);
      action.clampWhenFinished = true;
      actions[clip.name] = action;
    }
    return {
      model, mixer, actions, weapon:model.getObjectByName(bone),
      corona:model.getObjectByName("Corona"), halo:model.getObjectByName("Halo"),
      head:model.getObjectByName("Head"), hat:model.getObjectByName("Hat"),
      restHead:new THREE.Quaternion(), restHat:new THREE.Quaternion(),
    };
  }

  function begin() {
    used = 0;
    for (const actor of pool) actor.model.visible = false;
  }

  function pose(scene, m, d, x, z, lift, wind, out) {
    if (!asset) { load(); return false; }
    const actor = pool[used] ??= create(scene);
    used++;
    const {model,mixer,actions} = actor;
    const {u} = d;
    const captain = !!m.closeup;
    const t = m.visualTime;
    d.runPhase = undefined;
    let name = "Idle", progress = 0;
    if (captain) {
      name = special;
      progress = t;
    } else if (u.ko != null) {
      name = "Fall";
      progress = 1-d.fade;
    } else if (m.powScene?.u === u && !m.pendingPower) {
      name = special;
      progress = 0.54+0.46*clamp(m.powScene.elapsed*2);
    } else if (u.jump && actions.Leap) {
      name = "Leap";
      progress = clamp((t-u.jump.start)/(u.jump.end-u.jump.start));
    } else if (!u.heal && t-u.reaction < 0.23) {
      name = "Hurt";
      progress = clamp((t-u.reaction)/0.23);
    } else if (u.action) {
      name = u.action.special ? special : attack;
      // Hold the anticipation, accelerate into contact, then ease off.
      // Frame 54% stays pinned to the simulation release.
      progress = s.motion ? .54*wind**1.32 + .46*(1-(1-out)**1.45) : wind*.54 + out*.46;
    } else if (s.motion && u.frozenUntil <= t) {
      name = d.walking ? "Run" : "Idle";
      const cycle = t/actions[name].getClip().duration + u.k*0.17;
      if (d.walking) d.runPhase = cycle*2;
      progress = cycle%1;
    }
    const action = actions[name];
    if (actor.current) {
      actor.head.quaternion.copy(actor.restHead);
      actor.hat?.quaternion.copy(actor.restHat);
    }
    if (actor.current !== action) {
      actor.current?.stop();
      actor.current = action;
      action.reset().play();
      action.paused = true;
    }
    action.time = progress*action.getClip().duration;
    mixer.update(0);
    actor.restHead.copy(actor.head.quaternion);
    if (actor.hat) actor.restHat.copy(actor.hat.quaternion);
    // Look up under the brim when seen from the steep arena camera.
    if (!captain && name !== "Fall") {
      const pitch = Math.asin(m.camera.sin);
      actor.head.rotateX(-pitch*0.4);
      actor.hat?.rotateX(-pitch*0.27);
    }

    model.visible = true;
    model.position.set(x,m.actorSize*(0.02+lift),z);
    model.rotation.y = captain ? closeSide*(0.25+0.19*t) : d.yaw;
    model.scale.setScalar(m.actorSize*(captain ? closeScale : scale));
    if (u.action && actor.weapon) {
      const tip = d.weaponTip ??= new THREE.Vector3();
      actor.weapon.localToWorld(tip.set(...offset));
    }
    if (actor.corona) {
      actor.corona.getWorldPosition(d.sunOrigin ??= new THREE.Vector3());
      d.sunCharge = actor.corona.scale.x;
      if (d.sunCharge>0.2) {
        actor.halo.updateWorldMatrix(true,false);
        d.sunRays ??= Array.from({length:12},()=>new THREE.Vector3());
        d.sunRays.forEach((v,i)=>{
          const a = i*Math.PI/6;
          v.set(.48*Math.sin(a),0,.48*Math.cos(a)).applyMatrix4(actor.halo.matrixWorld);
        });
      }
    }
    return true;
  }

  return { load, begin, pose };
}

const arenaRigs = {
  0: characterRig("lyra", "Cast", "Nova", 0.51, 0.48),
  1: characterRig("kaia", "Slash", "EmberSlash", 0.54, 0.49),
  3: characterRig("vesper", "Slash", "Reap", 0.56, 0.56),
  6: characterRig("zahra", "SunLance", "SolarFlare", 0.51, 0.46, 1),
  9: characterRig("neris", "Shoot", "Stormseeker", 0.54, 0.50, 2),
  10: characterRig("bruna", "Smash", "Stonehaven", 0.59, 0.50, 1),
};

function beginRigFrame() {
  for (const rig of Object.values(arenaRigs)) rig.begin();
}
