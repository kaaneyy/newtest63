const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const THREE = require("../public/vendor/three.min.js");
const read = path => readFileSync(join(__dirname,"../public",path));
const gltf = Function("globalThis",read("vendor/gltf.min.js")+"\nreturn AstralGLTF;")({ THREE });

for (const [id,slug,clips] of [
  [0,"lyra",["Cast","Fall","Hurt","Idle","Nova","Run"]],
  [3,"vesper",["Fall","Hurt","Idle","Leap","Reap","Run","Slash"]],
  [6,"zahra",["Fall","Hurt","Idle","Run","SolarFlare","SunLance"]],
  [9,"neris",["Fall","Hurt","Idle","Run","Shoot","Stormseeker"]],
  [10,"bruna",["Fall","Hurt","Idle","Run","Smash","Stonehaven"]],
]) test(slug + " has one skinned draw and independent combat clips", async () => {
  const bytes = read(`assets/characters/${slug}/${slug}.glb`);
  const buffer = bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length);
  const asset = await new gltf.GLTFLoader().parseAsync(buffer, "");
  assert.deepEqual(asset.animations.map(a=>a.name).sort(),clips);
  const meshes = [];
  asset.scene.traverse(node => { if (node.isMesh) meshes.push(node); });
  assert.equal(meshes.length,1);
  assert.ok(meshes[0].isSkinnedMesh && meshes[0].geometry.attributes.color);

  let loads = 0;
  const model = Function("THREE","AstralGLTF","s","match","clamp",
    read("js/render/rigs.js")+"\nreturn arenaRigs["+id+"]; ")(THREE,{
      ...gltf, GLTFLoader:class {async loadAsync(){loads++; return asset;}}
    },{motion:true},null,x=>Math.max(0,Math.min(1,x)));
  const scene = new THREE.Scene();
  const m = {visualTime:0.6,camera:{sin:0.6},actorSize:120};
  const d = {u:{k:1,frozenUntil:0},yaw:0,fade:1};
  const pose = actor => model.pose(scene,m,actor,0,0,0,1,0);
  assert.equal(pose(d),false);
  await model.load();
  model.begin();
  assert.ok(pose(d));
  assert.ok(pose({...d,u:{...d.u,action:{special:true}}}));
  assert.equal(loads,1);
  const [a,b] = scene.children;
  const hand = a.getObjectByName("HandR");
  scene.updateMatrixWorld(true);
  assert.notDeepEqual(hand.matrixWorld.elements,b.getObjectByName("HandR").matrixWorld.elements);
  const head = a.getObjectByName("Head").quaternion.clone();
  model.begin();
  pose(d);
  assert.ok(!b.visible);
  assert.deepEqual(head.toArray(),a.getObjectByName("Head").quaternion.toArray());
  if (slug === "neris") {
    const bow = a.getObjectByName("Bow");
    const nock = a.getObjectByName("Nock");
    const arrow = a.getObjectByName("Arrow");
    const wing = a.getObjectByName("WingL");
    const folded = wing.quaternion.clone();
    for (const special of [false,true]) {
      const archer = {...d,u:{...d.u,action:{special}}};
      model.begin();
      model.pose(scene,m,archer,0,0,0,.46/.54,0);
      scene.updateMatrixWorld(true);
      for (const [bone,side] of [[bow,"L"],[nock,"R"]]) {
        const grip = new THREE.Vector3(0,-.035,-.04).applyMatrix4(a.getObjectByName("Hand"+side).matrixWorld);
        assert.ok(grip.distanceTo(bone.getWorldPosition(new THREE.Vector3())) < m.actorSize*.01);
      }
      assert.ok(arrow.scale.x>.95 && wing.quaternion.angleTo(folded)>.2);
      assert.ok(nock.position.y>.48);
      model.begin();
      model.pose(scene,m,archer,0,0,0,1,.1);
      assert.ok(arrow.scale.x<.01 && nock.position.y<.15);
    }
  }
  if (slug === "bruna" || slug === "zahra") {
    // Each glTF bone retains Blender local axes. Compare the two grip points
    // against the handle in world space through the windup and follow-through.
    const weapon = a.getObjectByName(slug === "bruna" ? "Hammer" : "Spear");
    for (const special of [false,true]) for (let i=0; i<=60; i++) {
      const t = i/60;
      model.begin();
      model.pose(scene,m,{...d,u:{...d.u,action:{special}}},0,0,0,
        Math.min(1,t/.54), Math.max(0,(t-.54)/.46));
      scene.updateMatrixWorld(true);
      if (slug === "zahra") {
        const corona = a.getObjectByName("Corona");
        if (i===32 && special) assert.ok(corona.scale.x>1);
        if (i===60) assert.ok(corona.scale.x<.2);
      }
      for (const [side,k] of [["R",-1],["L",1]]) {
        const grip = new THREE.Vector3(0,-.035,-.04).applyMatrix4(a.getObjectByName("Hand"+side).matrixWorld);
        const shaft = new THREE.Vector3(k*.32,0,0).applyMatrix4(weapon.matrixWorld);
        assert.ok(grip.distanceTo(shaft)<m.actorSize*.012, "lost grip at "+t);
      }
    }
  }
  if (slug === "vesper") {
    assert.ok(a.getObjectByName("BladeR") && a.getObjectByName("BladeL"));
    const leg = a.getObjectByName("ThighR");
    const idle = leg.quaternion.clone();
    model.begin();
    assert.ok(pose({...d,u:{...d.u,jump:{start:0.3,end:0.9}}}));
    assert.ok(leg.quaternion.angleTo(idle)>0.1);
  }
});
