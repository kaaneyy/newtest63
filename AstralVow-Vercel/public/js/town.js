// Positions follow the two painted maps, in percentages of their own art.
const paintTown = (() => {
  const plaza = {
    pool:[49.3,54.2], crystal:[76.5,62.2], water:[95,37], gate:[51,23],
    torches:[[18,45],[23,45],[70,40],[82,44],[87,46],[17,68],[24,65],[13,76]],
    paths:[
      [[21,46],[36,53],[43,59],[55,59],[65,52],[74,48]],
      [[49,25],[48,42],[40,47],[36,53],[24,48]],
      [[50,83],[50,77],[49,68],[43,60],[38,53],[42,46],[57,46],[61,54],[56,61],[49,68],[54,80],[61,86]],
      [[78,49],[64,54],[59,60],[48,66],[36,57]],
    ]
  };
  const lane = {
    pool:[49.5,54.8], crystal:[78.4,65.2], water:[49,35], gate:[49,20],
    torches:[[8,40],[18,40],[71,44],[80,42],[90,43],[9,69],[17,66],[29,67]],
    paths:[
      [[13,43],[24,48],[23,55],[33,59],[61,59],[75,54],[82,48]],
      [[51,43],[37,46],[25,50],[15,43]],
      [[38,94],[42,91],[54,86],[57,76],[52,65],[36,60],[24,54],[36,48],[59,48],[73,54],[60,62],[52,65]],
      [[80,49],[68,54],[64,60],[53,64],[34,60]],
    ]
  };
  const coats = ["#7745bc","#ad3548","#16666a","#3250a5","#ba6228","#42794b","#a13e86","#504b80"];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const upright = matchMedia("(max-aspect-ratio: 1/1)");
  let last = -Infinity, clock = 0, staticFrame = false, w, h, c, unit;
  let wish;
  // Only the empty painted paths respond. All destinations keep native input.
  $("town").addEventListener("click",e=>{
    if (e.target!==$("town") || reduced.matches || !s.motion) return;
    const rect=e.currentTarget.getBoundingClientRect();
    wish={x:e.clientX-rect.left,y:e.clientY-rect.top,start:clock};
    uiCue("card",1);
  });
  function lights(t,dusk) {
    // The evening procession drifts up from the outer streets.
    if (dusk>.48) {
      c.save();
      for (let i=0;i<13;i++) {
        const p=(i*.618+t*.042)%1;
        const x=w*(.08+(i*.31)%.84)+12*sin(t+i), y=h*(.94-p);
        c.globalAlpha=Math.min(1,(dusk-.48)*4)*sin(PI*p);
        glow(x,y,23*unit,"#ff8c1b");
        oval(x,y,5*unit,7*unit,"#ffb051");
        oval(x,y+2*unit,3*unit,4*unit,"#fff6b2");
        c.fillStyle="#8b3946"; c.fillRect(x-3*unit,y+5*unit,6*unit,2*unit);
      }
      c.restore();
    }
    if (!wish || t-wish.start>2.4) return;
    c.save();
    for(let i=0;i<9;i++) {
      const p=(t-wish.start)/2.4;
      const x=wish.x+unit*(p*(i-4)*30+sin(i*4+t*4)*p*22);
      const y=wish.y-unit*(p*(90+i%3*35)+sin(i+t*5)*p*9);
      c.globalAlpha=1-p**3;
      glow(x,y,18*unit,i%2?"#fff4bd":"#de94ff");
      const flap=unit*(.25+.75*Math.abs(sin(t*14+i)));
      for(const side of [-1,1]) {
        oval(x+side*flap*4,y,flap*3.6,unit*6,"#fff3bf",side*.58);
        oval(x+side*flap*3,y+unit*5,flap*2.5,unit*3,"#f4b7ff",-side*.55);
      }
    }
    c.restore();
  }
  const {sin,cos,PI} = Math;
  function oval(x,y,rx,ry,color,angle=0) {
    c.fillStyle=color;
    c.beginPath();
    c.ellipse(x,y,rx,ry,angle,0,PI*2);
    c.fill();
  }
  function glow(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+"00");
    oval(x,y,r,r,g);
  }
  function resident(i,path,t) {
    // Out and back, with a little time at each end for deliveries.
    const n=path.length-1, travel=t*(.32+.045*(i%3))+i*2.23+.4;
    const phase=travel%(2*n+2), back=phase>n;
    const p=Math.min(n,back?2*n+1-phase:phase);
    const j=Math.max(0,Math.min(n-1,Math.floor(p)));
    const [x,y]=path[j], [nx,ny]=path[j+1];
    const q=Math.max(0,p-j);
    const foot=p<0 || p>=n ? 0 : sin(t*10+i);
    const depth=y+(ny-y)*q;
    c.save();
    c.translate((x+(nx-x)*q)*w/100,depth*h/100);
    const k=unit*(.48+depth*.009);
    c.scale(((nx<x)!==back?-1:1)*k,k);
    oval(0,0,8,2.3,"#25133660");
    for (const side of [-1,1]) oval(side*(2+foot*1.5),-2+side*foot,1.9,2.4,"#2a1732");
    c.translate(0,-Math.abs(foot)*1.3);
    c.lineWidth=1;
    c.strokeStyle="#382137";
    c.fillStyle=coats[i];
    c.beginPath(); c.moveTo(-3,-15); c.lineTo(-7-foot,-4);
    c.quadraticCurveTo(0,-1,5,-4); c.lineTo(3,-15); c.fill(); c.stroke();
    oval(-1,-14,5.6,1.4,"#ffe1a0");
    oval(0,-20,6.4,6.3,"#422338");
    oval(2,-19,4.8,4.6,"#ffd09a");
    oval(4,-19,.8,1.3,"#341d39");
    oval(-2,-21,3.5,5.7,i%2?"#70331e":"#efe8d8");
    if (i%2===0) {
      c.fillStyle=coats[i]; c.beginPath(); c.moveTo(-8,-22);
      c.lineTo(-5,-31); c.lineTo(6,-22); c.fill(); c.stroke();
      oval(0,-22,9,1.7,"#ffcf72");
      oval(0,-23,9,1.7,coats[i]);
      c.fillStyle="#603c27"; c.fillRect(6,-20+foot,1.4,19);
      glow(7,-20+foot,7,"#f5fff9");
      oval(7,-20+foot,2,2.6,"#77ffff");
    } else {
      oval(0,-23,6.8,3.6,coats[i]);
      c.fillStyle="#a35732"; c.fillRect(2,-13+foot,8,8);
      c.fillStyle="#ffd37b"; c.fillRect(5,-13+foot,2,8);
    }
    oval(3,-10+foot,1.9,2,"#ffd39d");
    c.restore();
  }
  // Map coordinates and actor sizes are independent so heroes don't stretch
  // when the painted town changes aspect ratio.
  function practicePair() {
    const lineup=[...s.ground.lessons.map(job=>job.id),...s.team,...ids];
    return [...new Set(lineup)].filter(id=>s.lv[id] && !isAway(id)).slice(0,2);
  }
  function practice(t,tall,trainees) {
    const size=tall ? Math.min(w*.158,h*.1) : Math.min(w*.079,h*.143);
    trainees.forEach((id,i)=>{
      const phase=(t/(2.1+i*.23)+i*.47)%1;
      const pose=phase<.27 || phase>.8 ? "" : phase<.53 ? "wind" : "strike";
      const sprite=sheetCell(heroes[id],pose);
      if (!sprite) return;
      const reach=Math.sin(PI*Math.max(0,Math.min(1,(phase-.48)/.32)));
      const x=w*(tall ? [.103,.293][i] : [.207,.305][i]);
      const y=h*(tall ? [.772,.789][i] : [.822,.839][i]);
      const dx=reach*size*.16;
      oval(x+dx,y,size*.32,size*.055,"#3f163887");
      c.drawImage(...sprite,x+dx-size*.5,y-size*(.99+.08*reach+.015*sin(6*t)),size,size);
      if (phase>.53 && phase<.76) {
        const p=(phase-.53)/.23;
        const tx=x+size*.55, ty=y-size*.45;
        glow(tx,ty,size*.31*(1-p),heroes[id].color);
        for(let j=0;j<6;j++) {
          const a=j*PI/3+t, r=size*(.05+p*.26);
          oval(tx+cos(a)*r,ty+sin(a)*r,size*.092*(1-p),size*.022,"#fff8b9",a);
        }
      }
    });
  }

  function spectators(t,tall) {
    // Small groups sit along two curves between the near and far parapets.
    const cx=w*(tall ? .174:.194), cy=h*(tall ? .342:.294);
    const rx=w*(tall ? .163:.104), ry=h*.024;
    const scale=Math.min(w*(tall ? .0024:.0011),h*(tall ? .00165:.0025));
    for(const [i,p] of [-.95,-.87,-.66,-.59,-.51,-.18,-.1,.2,.27,.57,.66,.89].entries()) {
      const x=cx+rx*p, y=cy+ry*(p*p+(i%3===0 ? .47 : 0));
      c.save();
      c.translate(x,y); c.scale(scale,scale);
      oval(0,4,4.8,1.4,"#31193888");
      oval(0,1,3.4,3.7,coats[i%coats.length]);
      const wave=Math.max(0,sin(t*2+i*.62)-.55)*13;
      oval(3,1-wave,1,2.4,"#f6c092",.35);
      c.translate(0,-.7*sin(t*3+i));
      oval(0,-4,3.4,3.6,["#331829","#50394b","#f5be5f"][i%3]);
      oval(.4,-3,2.4,2.1,"#ffcf9e");
      c.restore();
    }
  }

  // Mask the painted gem with a pool of mana and redraw its facets above it.
  function summonStone(t,tall) {
    const [cx,cy]=(tall ? lane : plaza).crystal;
    const x=w*cx/100, y=h*cy/100;
    const rx=w*(tall ? .054:.029), ry=h*(tall ? .055:.095);
    const beat=(1+sin(t*2.2))/2;
    c.save();
    c.translate(x,y); c.scale(rx,ry);
    const aura=c.createRadialGradient(0,0,0,0,0,1.78);
    aura.addColorStop(0,"#4f2175"); aura.addColorStop(.6,"#742aa9");
    aura.addColorStop(.78,"#c44eff66"); aura.addColorStop(1,"#c44eff00");
    oval(0,0,1.78,1.78,aura);
    oval(0,1.32,1.04-beat*.24,.12,"#ffffff9c");
    c.translate(0,-.31*beat);
    glow(0,0,1.38+.27*beat,"#ffcaff");
    const rim=[[0,-1],[-1,-.1],[0,1],[1,-.1]];
    const inner=[[0,-.46],[-.55,-.09],[0,.41],[.55,-.09]];
    function facet(color,...points) {
      c.beginPath();
      for(const pt of points) c.lineTo(...pt);
      c.closePath(); c.fillStyle=color; c.fill();
      c.strokeStyle="#ffedffcc"; c.lineWidth=.019; c.stroke();
    }
    for(let i=0;i<4;i++) {
      const next=(i+1)%4;
      facet(["#b960ff","#8124ff","#ee97ff","#7830da"][i],rim[i],rim[next],inner[i]);
      facet(["#f7bdff","#e38dff","#8e24e3","#e267ff"][i],inner[i],inner[next],rim[next]);
      facet(["#9236ff","#ffbbff","#cf33ff","#7024cb"][i],inner[i],inner[next],[0,0]);
    }
    glow(.28,-.31,.22+beat*.52,"#fffaff");
    oval(.28,-.31,.035,.25,"#ffffff");
    oval(.28,-.31,.24,.022,"#ffffff");
    c.restore();
  }
  return function paint(now) {
    if (document.hidden || now-last<32) return;
    const still=!s.motion || reduced.matches;
    const cv=$("townLife");
    const width=cv.clientWidth, height=cv.clientHeight;
    // Refresh still frames after lesson or roster changes, even at the same size.
    const trainees=practicePair();
    const lineupKey=still && artReady ? [upright.matches,...trainees].join(",") : null;
    if (!width || !height || (lineupKey && staticFrame===lineupKey && width===w && height===h)) return;
    if (!still) clock+=Math.min(.08,(now-last)/1000);
    last=now;
    staticFrame=lineupKey;
    if (width!==w || height!==h) {
      w=width; h=height;
      const ratio=Math.min(devicePixelRatio,1.5,1800/Math.max(w,h));
      cv.width=Math.round(w*ratio); cv.height=Math.round(h*ratio);
      c=cv.getContext("2d"); c.scale(ratio,ratio);
      unit=Math.max(.62,Math.min(1.65,w/650,h/460));
    }
    c.clearRect(0,0,w,h);
    if (still) wish=null;
    const t=still ? 0 : clock, map=upright.matches?lane:plaza;
    // A three-minute twilight cycle. Keep the map readable at midnight.
    const dusk=(1-cos(t*PI/90))/2;
    c.fillStyle="rgba(24,23,88,"+dusk*.44+")"; c.fillRect(0,0,w,h);
    const [gx,gy]=map.gate;
    glow(gx*w/100,gy*h/100,42*unit,"#fff6baaa");
    for (const [x,y] of map.torches) {
      glow(x*w/100,y*h/100,unit*(15+sin(t*4+x)*2+12*dusk),"#ffa91cd4");
      oval(x*w/100,y*h/100,1.6*unit,2*unit,"#fff7b4");
    }
    for (let i=0;i<7;i++) {
      const x=((t*.034+i*.028+.6)%1.4-.2)*w, y=h*(.08+.018*sin(t+i)+.014*(i%3));
      const flap=sin(t*6+i)*3;
      c.beginPath(); c.moveTo(x-6*unit,y+flap); c.lineTo(x,y+1); c.lineTo(x+6*unit,y+flap);
      c.strokeStyle="#382147c9"; c.lineWidth=1.6*unit; c.stroke();
    }
    const [wx,wy]=map.water;
    for(let i=0;i<18;i++) {
      const x=wx*w/100+sin(i*38+t*.7)*w*.035;
      oval(x,h*(wy/100+.018*sin(i*8)),unit*(3+2*sin(i+t*3)),.7,"#fffadeac");
    }
    const [px,py]=map.pool;
    c.save(); c.translate(px*w/100,py*h/100);
    c.scale(w*(upright.matches ? .09 : .04),h*.049);
    for(let i=0;i<46;i++) {
      const p=(i*.347+t*.83)%1;
      oval((i%2?1:-1)*p*(.68+.18*sin(i*2)),p*.55-.55-1.75*p*(1-p),.044,.042,"#dcffffe0");
    }
    c.restore();
    const [cx,cy]=map.crystal;
    spectators(t,upright.matches);
    practice(t,upright.matches,trainees);
    summonStone(t,upright.matches);
    for(let i=0;i<12;i++) {
      const p=(i*.33+t*.32)%1;
      oval(w*(cx/100+.038*sin(t*2+i)),h*(cy/100+.09-p*.16),unit,2*unit,"#fff2ff");
    }
    for(let i=0;i<coats.length;i++) resident(i,map.paths[i%4],t);
    lights(t,dusk);
    for(let i=0;i<40;i++) {
      const p=(i*.618+t*(.028+.007*(i%5)))%1;
      const x=w*((i*.387+p*.32+.022*sin(i+t))%1), y=h*p;
      if (i%3===0) glow(x,y,unit*6,"#fff691");
      else oval(x,y,unit*(2+i%3),unit*(.5+Math.abs(cos(t*2+i))),i%2?"#ffc4dc":"#fff3ef",i+t);
    }
  };
})();
