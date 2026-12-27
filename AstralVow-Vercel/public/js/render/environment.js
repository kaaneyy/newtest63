// The water and atmosphere run on a separate, resolution-limited pass behind the UI.
const iceTeam = "#48ecff",
  sunTeam = "#ff914d",
  uniform = (f) => (f.side ? sunTeam : iceTeam);
let lake = null;
function buildLake() {
  let gl = new THREE.WebGLRenderer({ alpha: false, antialias: false, powerPreference: "low-power" });
  gl.domElement.id = "lake";
  gl.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    lake.lost = true;
  });
  gl.domElement.addEventListener("webglcontextrestored", () => {
    lake.lost = false;
    lake.stamp = "";
  });
  let view = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2),
    stage = new THREE.Scene();
  let tex = new THREE.Texture(pictures.battle);
  tex.needsUpdate = true;
  let N = 128,
    data = new Uint8Array(N * N * 4),
    seed = 1047;
  for (let k = 0; k < data.length; k++) {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    data[k] = seed >>> 24;
  }
  let noise = new THREE.DataTexture(data, N, N);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.minFilter = noise.magFilter = THREE.LinearFilter;
  noise.needsUpdate = true;
  let u = {
    art: { value: tex },
    grain: { value: noise },
    clock: { value: 0 },
    frameData: { value: new THREE.Vector4() },
    hitLight: { value: new THREE.Vector4() },
    cam: { value: new THREE.Vector2() },
  };
  let mat = new THREE.ShaderMaterial({
    uniforms: u,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 pos;
 void main(){pos=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 pos;
 uniform sampler2D art,grain;
 uniform float clock;
 uniform vec4 frameData,hitLight;
 uniform vec2 cam;
 vec4 n(vec2 v){return texture2D(grain,v/128.);}
 vec3 readArt(vec2 v){return texture2D(art,vec2(v.x,1.-v.y)).rgb;}
 vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){
 float t=clock,aspect=frameData.x,focus=frameData.y,level=frameData.z;
 vec2 p=(pos-.5)/frameData.w+.5+cam;
 vec2 uv=vec2(.5+(p.x-.5)*min(1.,aspect*.57),p.y<level?p.y*.58/level:.58+(p.y-level)*.42/(1.-level));
 vec3 src=readArt(uv);
 float l=dot(src,vec3(.25,.60,.15));
 vec3 col=mix(src,vec3(l*.57,l*.78,l*1.12),.63)*vec3(.70,.83,.93);
 float edge=abs(p.x-.5);
 float mist=0.;
 // March layers of advected noise through the distant moonlit haze.
 for(int i=0;i<5;i++){
 float z=float(i)*.21;
 vec2 ray=vec2(p.x*aspect,p.y*2.)*(3.+z*3.)+vec2(t*.17+z*6.,z*15.);
 float density=.65*n(ray).g+.35*n(ray*2.34-vec2(.43*t,0.)).a;
 float alt=(p.y-level+.13-z*.09)*8.5;
 mist+=smoothstep(.26,.85,density)*exp(-alt*alt)*.108;
 }
 col=mix(col,vec3(.53,.78,.94),mist);
 if(p.y>level){
 float d=(p.y-level)/(1.-level);
 vec2 plan=vec2((p.x-.5)*aspect*3.6,4.)/(d+.34);
 vec4 flow=n(plan*.56+vec2(.18*t,.13*t));
 vec4 wave=n(plan*1.83-flow.xy*.82-vec2(.12*t,.3*t));
 vec2 grad=(flow.xz+wave.yw-.99)*vec2(.19,.31);
 vec3 norm=normalize(vec3(grad,1.));
 float rough=clamp(.18+.39*wave.x+.27*(1.-l),0.,1.);
 vec2 mirror=vec2(uv.x,.58-(uv.y-.58)*1.18)+norm.xy*vec2(.032,.1)*(.5+d);
 vec2 r=vec2(.002,.012)*rough;
 vec3 reflected=.46*readArt(mirror)+.27*(readArt(mirror+r)+readArt(mirror-r));
 reflected=mix(reflected,vec3(dot(reflected,vec3(.3,.5,.2))),.44)*vec3(.50,.82,1.);
 float spec=pow(max(0.,dot(norm,normalize(vec3(.14,.25,1.)))),mix(112.,15.,rough));
 float caustic=1.-abs(sin(plan.x*2.4+flow.x*5.+sin(plan.y+t*.62))+cos(plan.y*2.7+wave.a*3.-t*.45))*.65;
 caustic=pow(max(0.,caustic),10.)*smoothstep(.18,.82,flow.y);
 vec3 floorTint=mix(vec3(.06,.55,.82),vec3(1.,.38,.12),smoothstep(.32,.68,p.x));
 vec3 wet=col*vec3(.54,.76,.9)+reflected*(.54-.22*d)*(1.-rough*.44);
 wet+=floorTint*(.045+edge*.19)+vec3(.18,.69,.9)*(caustic*.145+spec*.072);
 col=mix(col,wet,smoothstep(0.,.032,d));
 }
 vec2 dist=(pos-hitLight.xy)*vec2(aspect,1.);
 vec3 light=mix(vec3(.09,.72,1.),vec3(1.,.31,.045),hitLight.w);
 float vignette=1.-.26*edge-.21*pow(abs(pos.y-.5)*2.,2.);
 col*=vignette*(1.-.33*focus);
 vec3 hdr=col*col*.83+light*hitLight.z*exp(-dot(dist,dist)*11.)*.53;
 gl_FragColor=vec4(sqrt(aces(hdr)),1.);
 }`,
  });
  let quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  stage.add(quad);
  let ctx = gl.getContext(),
    debug = ctx.getExtension("WEBGL_debug_renderer_info");
  let low =
    debug &&
    /SwiftShader|llvmpipe|software|softpipe/i.test(ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  return { gl, u, view, stage, lost: false, low, slow: 0, stamp: "" };
}
let shimmer = null;
function currents(c, w, h, t) {
  if (!shimmer) {
    let n = 192,
      cv = surface(n),
      cx = cv.getContext("2d"),
      b = cx.createImageData(n, n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        let x = (i / n) * pi * 2,
          y = (j / n) * pi * 2,
          k = (j * n + i) * 4;
        let f =
          Math.sin(4 * x + 1.8 * Math.cos(y * 3) + Math.sin(x + y * 2)) +
          Math.cos(6 * y + Math.sin(x * 4 - y));
        b.data[k] = 80;
        b.data[k + 1] = 193;
        b.data[k + 2] = 255;
        b.data[k + 3] = 48 * Math.max(0, 1 - Math.abs(f)) ** 5;
      }
    cx.putImageData(b, 0, 0);
    shimmer = cv;
  }
  c.save();
  c.globalCompositeOperation = "lighter";
  let level = h * (w > h ? 0.47 : 0.32);
  for (let i = 0; i < 2; i++) {
    let tw = Math.max(w * 0.58, 366),
      th = (h - level) * 0.84;
    c.globalAlpha = 0.21 + 0.07 * Math.sin(i * 3 + t * 1.8);
    for (let x = -(i ? 0.26 : 0.77) * tw + Math.sin(t * 0.68 + i * 4) * 18; x < w; x += tw)
      c.drawImage(shimmer, x, level + Math.cos(t * 0.72 + i * 2) * 4 + i * h * 0.09, tw, th);
  }
  c.restore();
}
function waterStage(m, c, focus, close) {
  let { w, h, t } = m,
    bg = pictures.battle;
  if (!bg.naturalWidth) return;
  if (!lake && renderer && s.lighting !== false) {
    try {
      lake = buildLake();
    } catch {
      lake = { lost: true };
    }
  }
  let travel = s.motion && s.auto ? Math.sin(t * 0.53) * 0.014 : 0;
  let zoom = 1.042 + (s.motion ? 0.066 * focus + 0.088 * close : 0);
  if (lake && !lake.lost && s.lighting !== false) {
    let { gl, stage, view, u } = lake,
      can = gl.domElement;
    if (!can.isConnected) {
      $("playfield").prepend(can);
      lake.stamp = "";
    }
    let now = performance.now();
    if (lake.frame && now - lake.frame < 500) {
      lake.slow = Math.max(0, lake.slow + (now - lake.frame > 47 ? 1 : -0.6));
      if (lake.slow > 7) lake.low = true;
    }
    lake.frame = now;
    let ratio = Math.min(devicePixelRatio, 1.45, Math.sqrt(810000 / (w * h)));
    let sw = Math.round(w * ratio),
      sh = Math.round(h * ratio);
    if (can.width !== sw || can.height !== sh) gl.setSize(sw, sh, false);
    let flash = m.light,
      energy = flash ? clamp(1 - (t - flash.t) / 0.37) ** 2 : 0;
    u.clock.value = s.motion ? t : 0;
    u.frameData.value.set(w / h, focus, w > h ? 0.47 : 0.32, zoom);
    u.cam.value.set(travel - ((m.kick || 0) * Math.sin(t * 143) * 22) / w, 0);
    u.hitLight.value.set(
      flash?.x || 0,
      flash?.y || 0,
      energy * (flash?.strength || 0),
      flash?.side || 0,
    );
    if (lake.low) {
      // Hold one fully shaded background on slow GPUs and animate the surface separately.
      let stamp = sw + "x" + sh;
      if (lake.stamp !== stamp) {
        u.frameData.value.set(w / h, 0, w > h ? 0.47 : 0.32, 1.01);
        u.cam.value.set(0, 0);
        u.hitLight.value.set(0, 0, 0, 0);
        gl.render(stage, view);
        lake.stamp = stamp;
      }
      can.style.transform = "scale(" + zoom + ") translateX(" + -travel * 100 + "%)";
      if (s.motion) currents(c, w, h, t);
      c.fillStyle = "rgba(3,9,23," + 0.45 * focus + ")";
      c.fillRect(-12, -12, w + 24, h + 24);
      if (energy > 0)
        glow(
          c,
          w * flash.x,
          h * flash.y,
          h * 0.49,
          flash.side ? sunTeam : iceTeam,
          energy * 0.31 * flash.strength,
        );
    } else gl.render(stage, view);
    return;
  }
  let k = Math.max(w / bg.width, h / bg.height) * zoom;
  c.drawImage(bg, (w - bg.width * k) / 2, (h - bg.height * k) / 2, bg.width * k, bg.height * k);
  c.fillStyle = "rgba(5,21,41," + (0.49 + focus * 0.25) + ")";
  c.fillRect(0, 0, w, h);
}
