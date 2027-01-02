// One depth-tested batch for every fighter. All motion is a function of
// combat time, so a frozen board doesn't keep spawning particles.
function faerieLights(scene) {
  const capacity = 768;
  const plane = new THREE.PlaneGeometry(2, 2);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setIndex(plane.index);
  geo.setAttribute("position", plane.attributes.position);
  function attribute(name, width) {
    const attr = new THREE.InstancedBufferAttribute(new Float32Array(capacity * width), width);
    attr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, attr);
    return attr;
  }
  const centers = attribute("centerSize", 4), colors = attribute("tintAlpha", 4);
  const shapes = attribute("shape", 3), color = new THREE.Color();
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 centerSize, tintAlpha;
      attribute vec3 shape;
      varying vec4 tint;
      varying vec2 point;
      varying float style;
      void main(){
        tint = tintAlpha;
        point = position.xy;
        style = shape.x;
        vec4 pos = modelViewMatrix * vec4(centerSize.xyz, 1.);
        float c = cos(shape.y), s = sin(shape.y);
        pos.xy += mat2(c,s,-s,c) * (point * vec2(shape.z,1.)) * centerSize.w;
        gl_Position = projectionMatrix * pos;
      }`,
    fragmentShader: `
      varying vec4 tint;
      varying vec2 point;
      varying float style;
      void main(){
        vec2 p = abs(point);
        float r = length(p);
        float halo = max(0.,1.-r);
        float core = halo*halo;
        if(style > 1.5){
          // Paired upper and lower wings, folded by the vertex transform.
          vec2 q = vec2(p.x,point.y);
          vec2 upper = mat2(.8,-.6,.6,.8)*q;
          vec2 lower = mat2(.6,.8,-.8,.6)*q;
          float wing = min(length((upper-vec2(.52,.08))*vec2(2.,3.9)),
                           length((lower-vec2(.34,0.))*vec2(3.1,4.6)));
          float veins = pow(abs(cos(10.*atan(q.y,max(.001,q.x)))),12.);
          core = (1.-smoothstep(.88,1.,wing))*
                 (.33+.42*smoothstep(.62,.89,wing)+.18*veins+.24*halo);
        } else if(style > .5){
          core = 1.-smoothstep(.76,1.,r+14.*p.x*p.y);
        }
        gl_FragColor = vec4(tint.rgb + .38*core, tint.a*(core+.26*halo*halo));
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  scene.add(mesh);
  let count, size, enabled;
  function begin(m) {
    count = 0;
    size = m.actorSize;
    enabled = s.motion && s.lighting !== false;
  }
  function submit() {
    mesh.visible = count > 0;
    geo.instanceCount = count;
    if (count) centers.needsUpdate = colors.needsUpdate = shapes.needsUpdate = true;
  }
  function mote(tint,x,y,z,r,opacity,style=0,angle=0,width=1) {
    if (count >= capacity || opacity <= 0) return;
    color.set(tint);
    centers.setXYZW(count,x,y,z,r*size);
    colors.setXYZW(count,color.r,color.g,color.b,opacity);
    shapes.setXYZ(count++,style,angle,width);
  }
  function butterfly(tint,x,y,z,t,alpha) {
    mote(tint,x,y,z,.135,alpha,2,.45*Math.sin(t*6),.22+.78*Math.abs(Math.sin(t*19)));
    mote("#fff7c7",x,y,z,.055,alpha,1);
  }
  function cast(m,d,x,z,lift,wind,out) {
    const {u} = d, a = u.action;
    if (!enabled || u.ko != null || u.frozenUntil>m.t) return;
    const t = m.visualTime, tint = u.h.color;
    if (u.jump || d.walking && !a) {
      for (let i=0;i<5;i++) {
        const p = (t*2.7+i*.2)%1;
        mote(tint,x-size*p*.36*u.dir,size*(lift+.04+.14*p),z+size*.11*Math.sin(i*9),
          .048, .7*(1-p),1,p*2);
      }
    }
    if (!a) return;
    const support = a.kind==="heal" || a.kind==="shield";
    const power = a.special || m.closeup;
    const charge = Math.sin(wind*Math.PI/2)*(1-out);
    const n = power ? 16 : 7;
    for (let i=0;i<n;i++) {
      const p = (i/n+wind*.7+out*.5)%1;
      const angle = i*2.4+t*4;
      const radius = size*(.28+.2*(1-wind)+out*.24);
      const px = x+radius*Math.cos(angle), py = size*(lift+.16+p*.87), pz = z+radius*Math.sin(angle);
      if ((support || power) && i%6===0) butterfly(tint,px,py,pz,t+i,charge);
      else mote(tint,px,py,pz,.045+.05*p,charge,1,angle*.4);
    }
    // Draw a continuous arc even if a fast-forward frame skipped the swing.
    if (a.kind==="melee" && wind>.56 && out<.68 && !m.closeup) {
      const sweep = clamp((wind-.56)/.44)*.8 + out*.4;
      for (let j=0;j<24;j++) {
        const p = sweep-j*.026;
        if (p<0) break;
        const angle = d.yaw + u.dir*(p-.5)*2.65;
        const radius = size*(.54+.33*Math.sin(Math.PI*p));
        mote(tint,x+radius*Math.sin(angle),size*(lift+.86-.54*p),z+radius*Math.cos(angle),
          .105,.68*(1-j/24)*(1-out/.68),j===0?1:0);
      }
    }
    const tip = d.weaponTip;
    if (tip) {
      mote(tint,tip.x,tip.y,tip.z,power ? .32 : .23,charge*.64);
      mote("#ffefb4",tip.x,tip.y,tip.z,.17,charge,1,t*3);
    }
  }
  function flight(shot,x,y,z,p) {
    if (!enabled) return;
    const tint = shot.kind==="heal" ? "#58ff97" : shot.from.h.color;
    mote(tint,x,y,z,shot.special ? .34 : .21,.72);
    for (let i=0;i<5;i++) {
      const a = p*12+i*2.51;
      mote(tint,x+size*.1*Math.sin(a),y+size*.12*Math.cos(a),z+size*.11*Math.cos(a*2),
        .068,.82,1,a);
    }
    if (shot.special) butterfly(tint,x,y+size*.13,z,p*.5,.92);
  }
  function contacts(m) {
    if (!enabled) return;
    for (const v of m.visuals) {
      const d = m.actors.get(v.to.k);
      const support = v.type==="heal" || v.type==="shield";
      if (!d || !(support || v.type==="hit" || v.type==="freeze")) continue;
      const heavy = v.special || v.crit;
      const p = clamp((m.visualTime-v.time)/(heavy ? .55 : .36));
      if (p>=1) continue;
      const [x,z] = battleGround(m.camera,d.x,d.y);
      const y = size*(.5+Math.max(0,(d.y-d.py)/d.z));
      const tint = support ? "#75ffcf" : !v.amount ? "#a5ecff" : v.from?.h.color || "#ffd389";
      const n = heavy ? 16 : 9;
      mote(tint,x,y,z+size*.17,heavy ? .68 : .45,.85*(1-p)**4);
      for (let i=0;i<n;i++) {
        const a = i*2.4+v.time;
        const r = size*(.15+(heavy ? .65 : .4)*p*(2-p));
        const px = x+r*Math.sin(a), pz = z+r*Math.cos(a);
        const py = y+size*(support ? p-.35 : p*(1.15*Math.cos(i*8)+.56-p));
        if ((heavy || support) && i%5===0) butterfly(tint,px,py,pz,p*.5+i,1-p);
        else mote(i%3?tint:"#fff4bb",px,py,pz,.12-.055*p,1-p,1,a+p*2);
      }
    }
  }
  return {begin,submit,cast,flight,contacts};
}
