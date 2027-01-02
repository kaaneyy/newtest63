const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const {readFileSync}=require("node:fs");
const {join}=require("node:path");
const code=["core","data/characters","summon","collection"]
  .map(name=>readFileSync(join(__dirname,"../public/js",name+".js"),"utf8")).join("\n");
function fixture(s={}) {
  const ctx=vm.createContext({
    document:{querySelectorAll:()=>[]},now:()=>0,day:86400000,setInterval(){},
    supplies:[["Moon Nectar"]],match:null,inWar:false,modal:"trader",uiCue(){},save(){},
    s:{lv:Array(12).fill(1),variants:Array(12).fill(0),gems:0,...s}
  });
  vm.runInContext(code,ctx);
  ctx.openTrader=()=>{};
  return ctx;
}
test("recover only proven editions once, even if history is still populated",()=>{
  const c=fixture({finishes:{2:5},summons:{history:[
    {id:2,tier:0},{id:2,tier:0,finish:0},{id:2,tier:1,finish:0},
    {id:2,tier:0,finish:2},{id:2},{id:0,tier:0},{id:88,tier:2}
  ]}});
  const album=c.cardAlbum();
  assert.deepEqual({...album.counts},{"2/0/0":2,"2/1/0":1,"2/0/2":1});
  assert.equal(album.legacy[2],5);
  assert.deepEqual([...album.spares],[1,0,0]);
  const reloaded=fixture(JSON.parse(JSON.stringify(c.s)));
  assert.deepEqual([...reloaded.cardAlbum().spares],[1,0,0]);
});
test("album survives the receipt cap, counts guaranteed finishes and preserves awakening",()=>{
  const c=fixture();
  const album=c.cardAlbum();
  for(let i=0;i<8;i++) c.settlePack(10,0,false,true);
  assert.equal(c.s.summons.history.length,55);
  assert.equal(Object.values(album.counts).reduce((a,b)=>a+b,0),88);
  assert.ok(Object.keys(album.counts).every(k=>!k.endsWith("/0")));
  const before=album.spares[2];
  for(let i=0;i<5;i++) c.summonReward(2,false,2);
  assert.equal(c.s.variants[2],3);
  assert.ok(album.spares[2]>=before);
});
test("only exact repeats can be spent, trades never erase totals or grant a second payout",()=>{
  const c=fixture(), a=c.cardAlbum();
  for(let i=0;i<4;i++) c.recordEdition(a,2,0,0);
  c.recordEdition(a,2,0,1);
  c.recordEdition(a,2,1,0);
  c.modal="codex";
  c.tradeCopies(0);
  c.modal="trader";
  c.tradeCopies(1);
  c.tradeCopies(2);
  c.tradeCopies(-1);
  assert.deepEqual([...a.spares],[3,0,0]);
  c.tradeCopies(0);
  c.tradeCopies(0);
  assert.equal(c.s.nectar,1);
  assert.equal(a.counts["2/0/0"],4);
  assert.equal(a.spares[0],0);
  const loaded=fixture(JSON.parse(JSON.stringify(c.s)));
  loaded.tradeCopies(0);
  assert.equal(loaded.s.nectar,1);
});
test("bulk trades reserve one per hero, rarity and finish, even after reload",()=>{
  const c=fixture(), a=c.cardAlbum();
  for(const id of [2,4]) for(const tier of [0,1]) for(const finish of [0,6])
    for(let n=0;n<=250;n++) c.recordEdition(a,id,tier,finish);
  const counts={...a.counts};
  c.tradeCopies(1,126); // 1,008 cards
  assert.equal(a.spares[0],1000);
  c.tradeCopies(0,333);
  assert.equal(c.s.nectar,333);
  assert.equal(a.spares[0],1);
  c.tradeCopies(3,250);
  assert.equal(c.s.gems,20000);
  assert.equal(a.spares[1],0);
  assert.deepEqual({...a.counts},counts);
  const loaded=fixture(JSON.parse(JSON.stringify(c.s)));
  loaded.tradeCopies(3,250);
  assert.equal(loaded.s.gems,20000);
  assert.deepEqual({...loaded.s.album.counts},counts);
});
test("bulk limit counts cards, validates input and rechecks available repeats",()=>{
  const c=fixture(), a=c.cardAlbum();
  for(let n=0;n<=1001;n++) c.recordEdition(a,2,2,6);
  for(const bad of [0,-1,2.5,NaN,Infinity,"2",null,1001]) c.tradeCopies(4,bad);
  assert.equal(c.s.gems,0);
  c.tradeCopies(4,1000);
  assert.equal(c.s.gems,320000);
  assert.equal(a.spares[2],1);
  c.tradeCopies(4,2);
  assert.equal(a.spares[2],1);
  c.tradeCopies(4);
  assert.equal(a.spares[2],0);
  assert.equal(a.counts["2/2/6"],1002);
});
test("promoted Common fighter can still draw a Godlike Common without demotion",()=>{
  const c=fixture();
  c.summonReward(2,false,1);
  assert.equal(c.s.variants[2],1);
  // Common tier, first Common fighter, final finish ticket.
  const rolls=[0,0,.99999];
  c.Math={random:()=>rolls.shift(),floor:Math.floor,max:Math.max};
  const [draw]=c.settlePack(1,0);
  assert.deepEqual([draw.id,draw.tier,draw.finish],[2,0,6]);
  assert.equal(c.s.variants[2],1);
  assert.equal(c.s.album.counts["2/0/6"],1);
  assert.equal(c.s.album.spares[0],0);
});
test("bookmarks and keyboard navigation omit unrecruited heroes",()=>{
  const c=fixture({lv:[1,0,0,0,1],team:[0],ultraCopies:[0,0,0,0,0],motion:false});
  const tabs={};
  let page="",focus;
  Object.assign(c,{
    face:()=>"",btn:()=>"",cardFront:()=>"",icon:()=>"",
    panel:(title,body)=>{page=body;},
    document:{getElementById:id=>id==="panel" ? {querySelector:()=>tabs} :
      {focus:()=>{focus=id;}}}
  });
  c.openCodex();
  assert.match(page,/id="leaf0"/);
  assert.match(page,/id="leaf4"/);
  assert.doesNotMatch(page,/leaf1|Kaia/);
  const first=page;
  c.openCodex(1);
  assert.equal(page,first);
  tabs.onkeydown({key:"ArrowRight",preventDefault(){}});
  assert.equal(focus,"leaf4");
  tabs.onkeydown({key:"ArrowRight",preventDefault(){}});
  assert.equal(focus,"leaf0");
  c.s.lv[1]=1;
  c.openCodex();
  assert.match(page,/id="leaf1"/);
});
