// World units are pixels on the camera's focus plane. Positive Z faces the
// stands, Y is elevation. The HUD uses the same pinhole projection as WebGL.
function battleCamera(m) {
  const { minX, maxX, top, bottom } = m.floorGeometry;
  const angle = m.portrait ? 0.84 : 0.65;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  const distance = Math.max(m.w, m.h) * 1.42;
  const near = (bottom - top) / 2;
  const depth = near / (sin + near * cos / distance);
  const far = -near / (sin - near * cos / distance);
  const width = (maxX - minX) * (1 - depth * cos / distance);
  return { cx: (maxX + minX)/2, cy: (top + bottom)/2, sin, cos, distance, depth, far, width };
}

function groundScale(cam, y) {
  return 1 + (y - cam.cy) * cam.cos / (cam.distance * cam.sin);
}

function battlePoint(m, x, y) {
  const cam = m.camera;
  const z = mix(cam.far, cam.depth, (y - 9)/42);
  const scale = cam.distance / (cam.distance - z * cam.cos);
  return [cam.cx + (x - 50) * cam.width/84 * scale, cam.cy + z * cam.sin * scale];
}

function battleGround(cam, x, y) {
  const scale = groundScale(cam, y);
  return [(x - cam.cx)/scale, (y - cam.cy)/(cam.sin * scale)];
}

// One reusable context and a bounded set of instanced meshes across rounds.
// Matrices are rebuilt from the combat clock, including after pause or resize.
const arena3D = (() => {
  let lights, renderer, scene, camera, batches, color, local, sun, failed = false;
  const stack = [];
  let level = 0;
  const gold = "#ffca68", night = "#182044", white = "#fff4dd";
  function init() {
    renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
    renderer.domElement.id = "gardenArt";
    renderer.domElement.addEventListener("webglcontextlost", () => {
      failed = true;
      if (match?.in3D) { sizeScene(); drawScene(); }
    });
    scene = new THREE.Scene();
    lights = faerieLights(scene);
    camera = new THREE.PerspectiveCamera();
    scene.add(new THREE.HemisphereLight(0xfff5ff, 0x9281ba, 1.3));
    sun = new THREE.DirectionalLight(0xffedd9, 1.6);
    sun.position.set(-4,8,5);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0x80cbff, 1.4);
    rim.position.set(3,4,-6);
    scene.add(rim);
    local = new THREE.Object3D();
    color = new THREE.Color();
    stack.push(new THREE.Matrix4());
    batches = {};
    const shapes = {
      box:new THREE.BoxGeometry(), orb:new THREE.SphereGeometry(1,12,9),
      gem:new THREE.OctahedronGeometry(), spike:new THREE.ConeGeometry(1,1,7),
      drum:new THREE.CylinderGeometry(1,1,1,16), skirt:new THREE.CylinderGeometry(0.5,1,1,10),
      hoop:new THREE.TorusGeometry(1,0.022,5,36),
      light:new THREE.OctahedronGeometry(), mist:new THREE.SphereGeometry(1,12,8),
      zone:new THREE.BoxGeometry(), shade:new THREE.CylinderGeometry(1,1,1,20),
    };
    for (const [key, geo] of Object.entries(shapes)) {
      const opacity = {mist:0.27, zone:0.25, shade:0.47}[key];
      const mat = opacity
        ? new THREE.MeshBasicMaterial({transparent:true, opacity, depthWrite:false})
        : key === "light" || key === "hoop" ? new THREE.MeshBasicMaterial()
        : new THREE.MeshLambertMaterial({flatShading:key !== "orb"});
      const batch = new THREE.InstancedMesh(geo, mat, 768);
      batch.frustumCulled = false;
      batches[key] = batch;
      scene.add(batch);
    }
  }

  function mount(m, ratio) {
    if (failed) return false;
    if (!renderer) {
      try { init(); }
      catch (error) {
        failed = true;
        console.warn("3D arena unavailable", error);
        toast("WebGL unavailable · Using Classic");
        return false;
      }
    }
    const canvas = renderer.domElement;
    if ($("gardenArt") !== canvas) $("gardenArt").replaceWith(canvas);
    renderer.setSize(Math.round(m.w*ratio), Math.round(m.h*ratio), false);
    return true;
  }

  function detach() {
    if (!renderer || $("gardenArt") !== renderer.domElement) return;
    const canvas = document.createElement("canvas");
    canvas.id = "gardenArt";
    renderer.domElement.replaceWith(canvas);
  }

  function transform(x,y,z,rx,ry,rz,sx,sy,sz) {
    local.position.set(x,y,z);
    local.rotation.set(rx,ry,rz,"YXZ");
    local.scale.set(sx,sy,sz);
    local.updateMatrix();
    stack[level+1] ??= new THREE.Matrix4();
    return stack[level+1].multiplyMatrices(stack[level],local.matrix);
  }
  function joint(x,y,z,rx=0,ry=0,rz=0,scale=1) {
    transform(x,y,z,rx,ry,rz,scale,scale,scale);
    level++;
  }
  function end() { level--; }
  function part(key,tint,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0) {
    const batch = batches[key], i = batch.count++;
    batch.setMatrixAt(i, transform(x,y,z,rx,ry,rz,sx,sy,sz));
    batch.setColorAt(i,color.set(tint));
  }
  function ring(tint,x,y,z,r) {
    part("hoop",tint,x,y,z,r,r,r,pi/2);
  }

  function citadel(m,t) {
    const {width,far,depth} = m.camera;
    const step = m.actorSize;
    const w = width + step*1.5, h = depth-far + step;
    const mid = (far+depth)/2;
    joint(0,0,mid);
    for (const [y,extra,tint] of [[-0.39,0.1,night],[-0.32,0.13,gold],[-0.24,0.17,"#394776"],
      [-0.16,0.2,night],[-0.095,0.18,"#c6a462"],[-0.06,0.1,"#192e51"]]) {
      part("box",tint,0,y*step,0,w+extra*step,step*0.1,h+extra*step);
    }
    const nx = m.portrait ? 8 : 14, nz = Math.min(36, Math.max(1, Math.round(nx*h/w)));
    for (let i=0;i<nx;i++) for (let j=0;j<nz;j++) {
      const tile = ["#344466","#3a5073","#33496c","#3a4e6f"][(i*3+j)%4];
      part("box",tile,((i+0.5)/nx-0.5)*w,-0.01*step,((j+0.5)/nz-0.5)*h,
        w/nx*0.98,0.02*step,h/nz*0.98);
    }
    for (let i=0;i<24;i++) {
      const x = w*((i+0.5)/24-0.5);
      for (const side of [-1,1]) {
        part("gem",i%3 ? "#95aabd" : gold,x,0.3,side*(h/2-0.1*step),step*0.035,1,step*0.056);
      }
    }
    const radius = Math.min(w,h)*0.33;
    for (const r of [1,0.91,0.45]) ring("#a89476",0,0.2,0,radius*r);
    for (let i=0;i<8;i++) {
      joint(0,0,0,0,i*pi/4);
      part("gem","#d1b478",0,0.45,radius*0.43,radius*0.15,0.5,radius*(i%2?0.3:0.51));
      end();
    }
    for (const side of [-1,1]) {
      const tint = side < 0 ? "#43ebff" : "#ff9451";
      part("box",gold,0,0.2,side*(h/2-4),w,1,2);
      part("box",tint,side*(w/2-5),0.4,0,3,1,h);
      for (let j=0;j<3;j++) {
        joint(side*(w/2+0.012*step),0,(j-1)*h*0.49,0,0,0,step*(j===2?0.42:0.74));
        for (const [y,r,height,tone] of [[0,0.35,0.18,night],[0.12,0.3,0.1,gold],
          [0.45,0.24,0.59,"#576590"],[0.77,0.31,0.08,gold],[0.86,0.33,0.11,night]]) {
          part("drum",tone,0,y,0,r,height,r);
        }
        part("gem",tint,0,1.31+0.06*Math.sin(t*3+j),0,0.21,0.4,0.21,0,t);
        ring(tint,0,0.93,0,0.29);
        end();
      }
    }
    end();
    // Tactic tiles use the same world bounds as the simulation.
    m.tactics.forEach((team,side)=>{
      if (team.until<=m.t || team.field<0) return;
      const zones = [[[8,9,92,20],[8,40,92,51]],[[35,9,65,51]],[[8,9,36,51]],[[50,9,92,51]]];
      for (const [x,y,x1,y1] of zones[team.field]) {
        const tint = fields[team.field].color;
        part("zone",tint,(side?-1:1)*((x+x1)/2-50)*width/84,2, mix(far,depth,((y+y1)/2-9)/42),
          (x1-x)*width/84,1,(y1-y)*(depth-far)/42);
        for (let i=0;i<18;i++) {
          const u = (i*0.618 + t*0.25)%1;
          const v = (i*0.392 + 0.07*Math.sin(t*2+i))%1;
          const r = step*0.025;
          part("light",tint,(side?-1:1)*(mix(x,x1,u)-50)*width/84,
            3+r*(2+Math.sin(t*4+i)),mix(far,depth,(mix(y,y1,v)-9)/42),r,r*1.7,r);
        }
      }
    });
  }

  // Hair, armor, complexion and weapon for each roster ID.
  const designs = [
    ["#a26ad9","#502283","#ffdbb5","star"], ["#e63531","#9b2039","#ffc89f","blade"],
    ["#84ecaa","#15725d","#d78f68","leaf"], ["#412053","#861035","#edacb5","reaper"],
    ["#eefaff","#3279c4","#ffdcc1","frost"], ["#ffcd54","#ffefcf","#f2ad72","shield"],
    ["#422446","#cb6131","#a55a39","sun"], ["#ff93bd","#bf3469","#ffcfaf","heart"],
    ["#15845a","#125046","#e9ab79","fang"], ["#416cec","#1e427d","#faca9c","bow"],
    ["#be572c","#54354a","#b26850","hammer"], ["#42b4bc","#43578c","#f8b799","pearl"],
  ];

  function weapon(type,tint,t,energy) {
    const length = type === "sun" ? 0.62 : 0.4;
    part("drum",night,0,0.11,0,0.021,0.52,0.021);
    part("drum",gold,0,0.13,0,0.034,0.052,0.034);
    if (type === "blade" || type === "fang") {
      part("box",gold,0,0.14,0,0.24,0.04,0.06);
      part("gem",white,0,0.35,0,0.067,0.29,0.034);
      part("light",tint,0,0.36,0.021,0.029,0.25,0.017);
    } else if (type === "hammer") {
      part("box",night,0,0.39,0,0.2,0.21,0.36);
      for (const k of [-1,1]) part("box",gold,0,0.39,k*0.17,0.23,0.24,0.05);
    } else if (type === "reaper" || type === "bow") {
      for (let i=-3;i<=3;i++) {
        const a = i*0.42;
        part("gem",i%2?tint:gold,0,(type==="bow"?0:0.26)+Math.sin(a)*0.32,
          Math.cos(a)*0.32-0.14,0.04,0.13,0.035,-a);
      }
    } else {
      part("drum",gold,0,length*0.5,0,0.018,length,0.018);
      joint(0,length,0,0,t*2);
      part("gem",tint,0,0,0,0.087,type==="sun"?0.22:0.12,0.087);
      if (type==="pearl") part("orb",white,0,0,0,0.08,0.08,0.08);
      if (type==="heart") for (const k of [-1,1]) part("orb",tint,k*0.046,0.05,0,0.06,0.06,0.06);
      const rays = {star:5,leaf:3,frost:6,sun:4}[type];
      for (let j=0;j<rays;j++) {
        joint(0,0,0,0,0,j*pi*2/rays);
        part("light",tint,0,0.1,0,0.026,0.08,0.026);
        end();
      }
      end();
    }
    if (energy>0) {
      const radius = 0.18*energy;
      part("mist",tint,0,length,0,radius,radius,radius);
      for (let i=0;i<4;i++) {
        const a = i*pi/2+t*12;
        part("light",white,radius*Math.sin(a),length,radius*Math.cos(a),0.02,0.045,0.02);
      }
    }
  }

  function hero(m,d,t) {
    const {u,fade,stride} = d, {id,action:a} = u;
    const [hair,armor,skin,type] = designs[id];
    const tint = u.h.color;
    const [x,z] = battleGround(m.camera,d.x,d.y);
    const size = m.actorSize;
    const frozen = u.frozenUntil>m.t;
    const motion = s.motion && !frozen;
    const time = motion ? t : 0;
    const step = motion ? Math.sin(time*14+u.k)*stride : 0;
    const breath = motion ? Math.sin(time*3+u.k)*0.016 : 0;
    const wind = a ? clamp((m.visualTime-a.start)/Math.max(0.01,a.release-a.start)) : 0;
    const out = a ? clamp((m.visualTime-a.release)/Math.max(0.01,a.end-a.release)) : 0;
    const draw = Math.sin(wind*pi);
    const pow = m.powScene?.u===u && !m.pendingPower;
    const drive = clamp((wind-0.58)/0.42);
    const strike = pow ? 1 : motion ? drive**1.45*(1-out)**1.6 : drive*(1-out);
    const melee = a?.kind === "melee" || pow;
    const target = a?.target || u.mark;
    const dx = target && target!==u ? target.x-u.x : u.dir;
    const dz = target && target!==u ? target.y-u.y : 0;
    const yaw = Math.atan2(dx || u.dir*0.01,dz*0.85+Math.abs(dx)*0.58);
    // Turn via the shortest arc. Recoil and footwork remain purely visual.
    const delta = yaw - (d.yaw ?? yaw);
    d.yaw = motion ? (d.yaw ?? yaw) + Math.atan2(Math.sin(delta),Math.cos(delta)) *
      (1-Math.exp(-18*(m.visualTime-(d.turnTime??m.visualTime)))) : yaw;
    d.turnTime = m.visualTime;
    const lift = Math.max(0,(d.y-d.py)/d.z);
    part("shade","#050813",x+size*0.1,1.6,z-size*0.12,size*0.28,0.32,size*0.26);
    joint(x,0,z,0,d.yaw,0,size*0.91);
    part("shade","#080d27",0,0.012,0,0.39,0.004,0.29);
    ring(uniform(u),0,0.022,0,0.39);
    const rarity = u.rarity===3 ? deadlyTier : summonTiers[u.rarity];
    if (rarity) ring(rarity.color,0,0.024,0,0.335);
    if (u.shield>0 || frozen)
      part("mist",frozen?"#80eaff":gold,0,0.56,0,0.49,0.63,0.49);
    if (arenaRigs[id]?.pose(scene,m,d,x,z,lift,wind,out)) {
      end();
      lights.cast(m,d,x,z,lift,wind,out);
      if (id===6 && d.sunCharge>0.2 && s.lighting!==false) {
        const r = size*d.sunCharge*0.12;
        const orb = d.sunOrigin;
        part("mist","#ffbe39",orb.x,orb.y,orb.z,r,r,r);
        part("light",white,orb.x,orb.y,orb.z,r*0.46,r*0.46,r*0.46);
        for (const spark of d.sunRays) {
          part("light",white,spark.x,spark.y,spark.z,r*.08,r*.17,r*.08);
        }
      }
      return;
    }
    const gather = motion ? draw*(1-strike) : 0;
    const lunge = melee ? 0.26*strike-0.055*gather : 0.045*strike;
    // Compress before lunging. Casters float through the release instead.
    const rise = melee ? -0.039*gather : motion ? 0.07*(draw+strike) : 0;
    joint(0,lift+rise+0.025+Math.abs(step)*0.03,lunge,0,0,(1-fade)*1.45,Math.max(0.01,fade));
    for (const k of [-1,1]) {
      joint(k*0.087,0.32,0,step*k*0.78-k*lunge);
      part("drum",night,0,-0.1,0,0.061,0.2,0.061);
      part("drum",gold,0,-0.17,0,0.074,0.042,0.074);
      part("orb",armor,0,-0.235,0.026,0.081,0.091,0.113);
      end();
    }
    joint(0,0.32+breath,0,d.angle+strike*0.19-gather*0.13,melee?(draw-strike)*0.63:0);
    part("skirt",armor,0,0.015,0,0.205,0.18,0.175);
    part("skirt",gold,0,-0.053,0,0.211,0.04,0.18);
    part("orb",armor,0,0.165,0,0.164,0.197,0.127);
    part("drum",gold,0,0.103,0,0.16,0.032,0.135);
    part("gem",tint,0,0.236,0.13,0.057,0.075,0.039);
    for (const k of [-1,1]) {
      // Wings, tails and hair follow the upper spine.
      if ([2,5,9,4].includes(id)) {
        for (let i=0;i<3;i++)
          part("gem",i===1?tint:white,k*(0.21+i*0.049),0.18+0.077*i,-0.18,
            0.083,0.23,0.072,-0.54+breath*9,0,-k*(1.3-i*0.28+gather*0.32-strike*0.23));
      } else {
        part("orb",hair,k*0.147,0.306,-0.17,0.105,0.26,0.108,0.32+breath*6);
      }
      const armed = k===(u.dir > 0 ? -1 : 1) || type==="fang";
      const swing = armed ? melee ? draw*0.68-strike*0.94 : -draw*0.49-strike*0.72 : step*0.48;
      joint(k*0.18,0.253,0,swing,armed ? 0.21*strike : 0,k*0.43);
      part("orb",gold,0,0,0,0.092,0.091,0.096);
      part("drum",armor,0,-0.09,0,0.059,0.15,0.059);
      joint(0,-0.153,0,-0.18-strike*0.42);
      part("box",gold,0,0,0.066,0.088,0.088,0.13);
      part("orb",skin,0,0,0.154,0.061,0.061,0.061);
      joint(0,0,0.15,armed ? 0.62+strike*(melee?2.16:0.82)-draw*1.8 : 0,0,-k*0.33);
      if (armed) {
        weapon(type,tint,time,draw+strike);
        if (a) (d.weaponTip ??= new THREE.Vector3()).set(0,0.4,0).applyMatrix4(stack[level]);
      }
      else if (id===5) {
        part("drum",gold,0,0,0,0.2,0.058,0.2,pi/2);
        part("gem",tint,0,0,0.061,0.14,0.17,0.06);
      }
      end(); end(); end();
    }
    joint(0,0.51,0,-0.31+breath*2,-0.3*Math.atan2(Math.sin(d.yaw),Math.cos(d.yaw)));
    part("orb",hair,0,0.059,-0.048,0.285,0.28,0.262);
    part("orb",skin,0,-0.011,0.048,0.243,0.236,0.224);
    for (const k of [-1,1]) {
      part("orb",night,k*0.094,-0.023,0.249,0.037,0.063,0.021);
      part("orb",white,k*0.094,0.004,0.269,0.014,0.017,0.008);
      part("orb",hair,k*0.145,0.173,0.14,0.158,0.106,0.137,0.1,0,-k*0.52);
      part("orb",hair,k*0.237,0.052,0.086,0.065,0.19,0.106);
      if ([3,4,7,8].includes(id))
        part("spike",id===3||id===8?gold:hair,k*0.207,0.285,0,0.095,0.25,0.103,0,0,-k*0.4);
      if ([1,7,11].includes(id)) part("orb",hair,k*0.24,0.18,-0.16,0.14,0.146,0.14);
      part("gem",gold,k*0.258,-0.103,0.088,0.034,0.073,0.031);
    }
    part("gem",gold,0,0.18,0.254,0.092,0.108,0.04);
    part("gem",tint,0,0.18,0.283,0.054,0.067,0.027);
    if (id===5 || u.captain) ring(gold,0,0.39,0,0.19);
    end(); end(); end(); end();
    lights.cast(m,d,x,z,lift,wind,out);
  }

  // Tilt the arrow along its arc. The combat clock controls its arrival.
  function stormArrow(m, shot, x, z, tx, tz, p) {
    const size = m.actorSize;
    const length = Math.hypot(tx-x,tz-z);
    const offset = Math.min(length*0.33, size*0.41);
    const q = p + (1-p)*offset/(length || 1);
    const start = shot.special ? 0.86 : 0.71;
    const height = mix(start,0.51,p)+0.54*p*(1-p);
    const pitch = -Math.atan2(size*(0.51-start+0.54*(1-2*p)),length-offset);
    lights.flight(shot,mix(x,tx,q),height*size,mix(z,tz,q),p);
    joint(mix(x,tx,q),height*size,mix(z,tz,q),pitch,Math.atan2(tx-x,tz-z),0,size);
    const tint = shot.special ? "#63faff" : "#8bcaff";
    part("light",white,0,0,-0.15,0.023,0.023,0.26);
    for (const side of [-1,1]) {
      part("light",tint,side*0.038,0,-0.042,0.026,0.031,0.098,0,-side*0.47);
      if (shot.special && s.motion) {
        for (let j=0; j<5; j++) {
          const a = side*(j%2 ? -1 : 1);
          part("light",tint,0,side*0.047,-0.13-j*0.091,0.016,0.013,0.073,
            a*0.58,Math.sin(28*p+j)*0.44);
        }
      }
    }
    end();
  }

  // Freeze the launch point for each shot. Reproject after a resize and
  // keep the projectile independent of the caster's subsequent movement.
  const sunOrigins = new WeakMap();
  function solarLance(m,shot,tip,tx,tz,p) {
    let start = sunOrigins.get(shot);
    if (!start || start.camera!==m.camera) {
      if (!tip) return false;
      start = {camera:m.camera,x:tip.x,y:tip.y,z:tip.z};
      sunOrigins.set(shot,start);
    }
    const r = m.actorSize, dy = r*0.5-start.y;
    const dx = tx-start.x, dz = tz-start.z;
    const pitch = -Math.atan2(dy,Math.hypot(dx,dz));
    lights.flight(shot,start.x+p*dx,start.y+p*dy,start.z+p*dz,p);
    joint(start.x+p*dx,start.y+p*dy,start.z+p*dz,pitch,Math.atan2(dx,dz),0,r);
    const radius = shot.special ? 0.097 : 0.066;
    part("light","#ffb123",0,0,0,radius,radius,0.16);
    part("light",white,0,0,0,radius*.72,radius*.72,.23);
    if (shot.special) {
      for (let i=0;i<6;i++) {
        const a=i*pi/3+(s.motion ? p*3 : 0);
        part("light",gold,Math.cos(a)*.087,Math.sin(a)*.087,0,.071,.014,.017,0,0,a);
      }
    }
    const tail = Math.min(.6, p*Math.hypot(dx,dy,dz)/r);
    if (tail>0) part("light",gold,0,0,-tail/2,.026,.026,tail/2);
    end();
    return true;
  }

  function projectile(m,shot) {
    const {from,to,start,end} = shot;
    const target = m.actors.get(to.k);
    if (!target) return;
    const origin = battlePoint(m,shot.x0,shot.y0);
    const [x,z] = battleGround(m.camera,...origin);
    const [tx,tz] = battleGround(m.camera,target.x,target.y);
    const progress = clamp((m.visualTime-start)/(end-start));
    if (from.id===6 && solarLance(m,shot,m.actors.get(from.k)?.sunOrigin,tx,tz,progress)) return;
    if (from.id===9) return stormArrow(m,shot,x,z,tx,tz,progress);
    const tint = shot.kind==="heal" ? "#58ff97" : from.h.color;
    for (let j=0;j<9;j++) {
      const p = progress-j*0.029;
      if (p<0) break;
      const r = m.actorSize*(1-j/10)*(shot.special?0.13:0.085);
      const height = m.actorSize*(0.54+1.42*p*(1-p));
      if (!j) lights.flight(shot,mix(x,tx,p),height,mix(z,tz,p),p);
      part("light",j?tint:white,mix(x,tx,p),height,mix(z,tz,p),r,r,r,p*6,p*9);
    }
  }

  function draw(m,all) {
    const {distance,sin,cos,cx,cy} = m.camera;
    camera.fov = Math.atan(m.h/(2*distance))*360/pi;
    camera.aspect = m.w/m.h;
    camera.far = distance*4;
    camera.position.set(0,sin*distance,cos*distance);
    camera.lookAt(0,0,0);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = 1-2*cx/m.w;
    camera.projectionMatrix.elements[9] = 2*cy/m.h-1;
    sun.intensity = s.lighting === false ? 0.7 : 1.6;
    for (const batch of Object.values(batches)) batch.count = 0;
    const t = s.motion ? m.visualTime : 0;
    beginRigFrame();
    lights.begin(m);
    citadel(m,t);
    for (const d of all) {
      hero(m,d,t);
      movementFoley(m,d);
    }
    for (const shot of m.shots) projectile(m,shot);
    lights.contacts(m);
    submit(renderer,camera);
  }

  function submit(output,view) {
    for (const batch of Object.values(batches)) {
      batch.instanceMatrix.needsUpdate = true;
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    }
    lights.submit();
    output.render(scene,view);
  }
  // POW freezes the board underneath the close-up. Keep that framebuffer
  // intact and render the same rig into a reusable transparent portrait.
  let portrait, closeup;
  function captain(shot,t,x,y,size) {
    if (!portrait) {
      try {
        portrait = new THREE.WebGLRenderer({alpha:true,antialias:true});
        portrait.setSize(576,576,false);
        closeup = new THREE.OrthographicCamera(-0.87,0.87,0.87,-0.87,0.1,10);
        closeup.position.set(0,1.05,4);
        closeup.lookAt(0,0.56,0);
      } catch {
        return false;
      }
    }
    if (shot.last3DTime!==t) {
      for (const batch of Object.values(batches)) batch.count = 0;
      const u = {...shot.u, mark:null, dir:-1, shield:0, frozenUntil:0,
        action:{start:0,release:0.54,end:1.25,kind:"melee"}};
      beginRigFrame();
      const stage = {closeup:true, camera:{cx:0,cy:0,distance:4,sin:1,cos:0}, actorSize:1, visualTime:t, t};
      const pose = {u,x:0,y:0,z:1,py:0,angle:0,fade:1,stride:0,yaw:0.45+t*0.42,turnTime:t};
      lights.begin(stage);
      hero(stage,pose,t);
      submit(portrait,closeup);
      if (pose.sunOrigin) {
        const tip = pose.sunOrigin.project(closeup);
        shot.solarTip = [x+size*.82*.87*tip.x, y-size*.82*(.56+.87*tip.y)];
      }
      shot.last3DTime=t;
    }
    size *= 0.82;
    shot.ctx.drawImage(portrait.domElement,x-size*0.87,y-size*1.43,size*1.74,size*1.74);
    return true;
  }

  return { mount, detach, draw, captain };
})();
