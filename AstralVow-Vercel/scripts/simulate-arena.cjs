// node scripts/simulate-arena.cjs [rounds] [team size] [seed]
// Shuffle into equal-level teams each round. Sit out any incomplete pairing.
// Randomize captains and mirror every matchup. Include traits and Tactical AI,
// excluding collection bonuses, chemistry, gear and manual orders.
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const source = ["data/characters","battle/engine"].map(path =>
  readFileSync(join(__dirname,"../public/js",path+".js"),"utf8")).join("\n");
const {heroes,arenaKit,traitMultiplier,initArena,arenaStep,arenaTick} =
  Function(source+"\nreturn {heroes,arenaKit,traitMultiplier,initArena,arenaStep,arenaTick}")();
const rounds = Number(process.argv[2] || 200), size = Number(process.argv[3] || 3);
let seed = Number(process.argv[4] || 12345);
if (![1,2,3,4,5].includes(size) || !Number.isInteger(rounds) || rounds<1) throw Error("Use positive rounds and team size 1 through 5");
const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const rows = heroes.map(()=>({games:0,wins:0,casts:0,first:0,damage:0,healing:0,alive:0}));
let fights=0, seconds=0, timeouts=0;
function fight(left,right,combatSeed) {
  const fighters=[left,right].flatMap((team,side)=>team.map(id=>{
    const h=heroes[id], hp=Math.round(h.hp*traitMultiplier(team,2));
    return {id,h,hp,max:hp,atk:Math.round(h.atk*traitMultiplier(team,1)),
      skill:traitMultiplier(team,0),side:!!side,level:1,tier:1};
  }));
  fighters.forEach((u,k)=>u.k=k);
  const m=initArena({fighters,sim:true,
    random:()=> (combatSeed=(Math.imul(combatSeed,1664525)+1013904223)>>>0)/4294967296,
    emit(e){
      if(e.type==="start" && e.special) e.from.firstCast ??= m.t;
    }});
  while(!m.result) arenaStep(m,arenaTick);
  fights++;
  seconds+=m.t;
  if(m.t>=m.limit) timeouts++;
  for(const u of fighters){
    const r=rows[u.id];
    r.games++;
    if(u.side===(m.result==="loss")) r.wins++;
    if(u.firstCast){ r.casts++; r.first+=u.firstCast; }
    r.damage+=u.damage;
    r.healing+=u.healing;
    r.alive+=u.ko??m.t;
  }
}
for(let n=0;n<rounds;n++){
  const ids=heroes.map(h=>h.id);
  for(let i=ids.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [ids[i],ids[j]]=[ids[j],ids[i]];
  }
  while(ids.length>=2*size){
    const a=ids.splice(0,size),b=ids.splice(0,size);
    random();
    fight(a,b,seed);
    fight(b,a,seed);
  }
}
const fmt=x=>Number.isFinite(x) ? Number(x.toFixed(1)) : null;
console.log({size,fights,seconds:fmt(seconds/fights),timeouts});
console.table(rows.map((r,i)=>({name:heroes[i].name,atk:heroes[i].atk,cycle:arenaKit[i][3],charge:arenaKit[i][4],
  games:r.games,winPct:fmt(100*r.wins/r.games),castPct:fmt(100*r.casts/r.games),firstSec:r.casts?fmt(r.first/r.casts):null,
  dps:fmt(r.damage/r.alive),hps:fmt(r.healing/r.alive)})));
