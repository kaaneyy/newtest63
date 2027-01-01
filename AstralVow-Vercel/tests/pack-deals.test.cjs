const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const fixture = require("../scripts/balance-fixture.cjs");

function shop(saved) {
  const c = fixture(42,saved);
  for (const name of ["market","bundles"])
    c.run(readFileSync(join(__dirname,"../public/js",name+".js"),"utf8"));
  c.run('modal="packDeals"; showPack=()=>{}; save=()=>{this.saved=JSON.stringify(s)}');
  return c;
}

test("deals discount pack and supply prices, deliver once and resume after reload",()=>{
  const deals = shop().run("packBundles");
  assert.deepEqual(Array.from(deals,d=>d.packs),[1,3,5,10]);
  for (const [i,d] of deals.entries()) {
    const c = shop(), s = c.player;
    assert.equal(d.retail,800*d.packs+(d.gold+300*d.nectar+900*d.runes+1200*d.charms)*160/2000);
    assert.equal(d.price,d.retail*(100-d.discount)/100);
    if(i) assert.ok(d.price>deals[i-1].price && d.price/d.packs<deals[i-1].price/deals[i-1].packs);
    s.gems=d.price-1;
    const before={...s};
    c.buyPackDeal(d.id);
    assert.deepEqual({...s},before);
    s.gems++;
    c.buyPackDeal(d.id);
    const packs=[s.pendingPack,...s.pendingPack.remaining];
    const tiers=packs.map(p=>p.tier), rewards=packs.flatMap(p=>p.rewards);
    assert.ok(packs.every((p,j)=>p.count===5 && p.rewards.length===5 && p.position===j+1 && p.total===d.packs));
    assert.equal(tiers.length,d.packs);
    assert.equal(rewards.length,d.packs*5);
    assert.equal(s.gems,rewards.filter(r=>r.crystal).length);
    assert.equal(s.gold,before.gold+d.gold);
    assert.equal(s.nectar,before.nectar+d.nectar);
    assert.equal(s.shards,before.shards+d.runes);
    assert.equal(s.boost,before.boost+d.charms);
    if(i===3) assert.equal(tiers[9],2);
    tiers.forEach((tier,j)=>{
      const cards=rewards.slice(j*5,j*5+5);
      assert.ok(new Set(cards.map(r=>r.tier)).size>1);
      if(tier===2) assert.ok(cards.some(r=>r.tier===2));
    });
    const loaded=shop(c.saved);
    loaded.player.gems=d.price;
    loaded.buyPackDeal(d.id);
    assert.equal(loaded.player.gems,d.price);
    assert.equal(JSON.stringify(loaded.player.pendingPack),JSON.stringify(s.pendingPack));
  }
});

test("ten times the standard price covers every bonus card without changing seeded draws",()=>{
  for(const count of [1,3,5,10,50]) {
    const normal=fixture(83), foil=fixture(83);
    normal.player.gems=count*160;
    foil.player.gems=count*1600-1;
    assert.equal(foil.drawSummons(count,false,false,true).length,0);
    foil.player.gems++;

    const a=normal.drawSummons(count), b=foil.drawSummons(count,false,false,true);
    assert.equal(b.length,count+Math.floor(count/10));
    assert.ok(b.every(r=>r.finish>0));
    const ids=cards=>Array.from(cards,r=>[r.id,r.tier,r.bonus]);
    assert.deepEqual(ids(a),ids(b));
    assert.equal(normal.player.gems,foil.player.gems);
  }
});

test("deal previews show the purchased pack count, Eclipse and exact bonuses",()=>{
  const c=shop();
  for (const d of c.run("packBundles")) {
    const html=c.dealContents(d);
    assert.equal((html.match(/class="foil"/g)||[]).length,d.packs);
    assert.equal(html.includes("<strong>Eclipse</strong>"),d.eclipse);
    assert.ok(html.includes(d.packs*5+" cards"));
    for(const [name,n] of Object.entries({Gold:d.gold,Nectar:d.nectar,Runes:d.runes,Charms:d.charms}))
      assert.equal(html.includes("<b>"+c.run("fmt("+n+")")+"</b><small>"+name+"</small>"),n>0);
  }
});

test("Vault has nine independent rolls and a final Eclipse, advancing without re-granting",()=>{
  const c=shop();
  c.player.gems=10000;
  c.run(`const original=weightedTier, rolls=[0,.8,.999,0,0,.8,0,.999,.8];
    weightedTier=rates=>rates[0]===79 ? original(rates,rolls.shift()) : original(rates)`);
  c.buyPackDeal("eclipse");
  assert.equal(c.run("rolls.length"),0);
  const loaded=shop(c.saved), s=loaded.player;
  const balance=s.gems;
  for(const tier of [0,1,2,0,0,1,0,2,1,2]){
    const pack=s.pendingPack;
    assert.equal(pack.tier,tier);
    assert.equal(pack.torn,false);
    assert.equal(pack.rewards.length,5);
    loaded.completePack(pack);
  }
  assert.equal(s.pendingPack,undefined);
  assert.equal(s.gems,balance);
  assert.equal(s.summons.history.length,50);
});

test("a better finish on a duplicate retains the crystal and gets its own reveal",()=>{
  const c=shop();
  c.run("rollFinish=()=>1");
  const gems=c.player.gems;
  const cards=[1,2,3].map(()=>c.summonReward(0,false,1));
  assert.match(cards[0].result,/Duplicate.*Finish upgraded/);
  assert.doesNotMatch(cards[1].result,/Finish upgraded/);
  assert.equal(c.quickRepeat(cards[0]),false);
  assert.equal(c.highlightLabel(cards[0]),"Finish upgraded");
  assert.equal(c.revealGroups(cards).length,2);
  assert.equal(c.player.gems,gems+3);
});
