const test = require("node:test"),
  assert = require("node:assert/strict");
const { readFileSync } = require("node:fs"),
  { join } = require("node:path"),
  vm = require("node:vm");
const source = [
  "core",
  "data/characters",
  "data/room-media",
  "data/stories",
  "data/vault",
  "data/truces",
  "vault",
  "state",
  "voices",
  "battle/engine",
  "battle/combat",
  "battle/board",
  "castle",
  "tournament",
  "whispers",
  "league",
  "training-mastery",
  "training",
  "navigation",
  "relics",
  "relic-ui",
  "coven",
  "market",
  "summon",
  "bundles",
  "daily",
  "ledger",
  "court",
]
  .map((name) => readFileSync(join(__dirname, "../public/js", name + ".js"), "utf8"))
  .join("\n");
function fixture(old = false) {
  const c = vm.createContext({
    document: { querySelectorAll: () => [], getElementById: () => ({ scrollTop: 0 }) },
    localStorage: {
      getItem: () => (old ? JSON.stringify({ wins: 5, lv: [12, 14, 11], friends: [] }) : null),
    },
    setInterval() {},
    clearTimeout() {},
    chime() {},
  });
  vm.runInContext(
    source +
      "\nthis.showProfile=profile;save=leagueHub=render=profile=toast=market=()=>{};this.player=s;this.units=heroes;",
    c,
  );
  return c;
}
test("League placements and permanent mastery, with access retained for veterans", () => {
  const c = fixture(),
    s = c.player;
  assert.equal(s.league.qualified, false);
  c.rewardLeague(false, 1);
  c.rewardLeague(true, 1);
  assert.equal(s.lv.filter(Boolean).length, 2);
  assert.equal(s.league.qualified, false);
  c.rewardLeague(false, 1);
  assert.equal(s.league.qualified, true);
  assert.equal(s.league.marks, 8);
  const attack = vm.runInContext("stats(1).atk", c);
  c.trainAbility(1);
  assert.ok(vm.runInContext("stats(1).atk", c) > attack);
  assert.equal(s.shards, 2);
  assert.equal(s.league.marks, 5);
  c.trainAbility(1);
  assert.equal(s.league.rank[1], 1);
  c.exchangeRune();
  assert.equal(s.league.marks, 2);
  assert.equal(s.shards, 3);
  s.league.marks += 4;
  c.trainAbility(1);
  assert.equal(s.league.rank[1], 2);
  assert.equal(s.league.marks, 0);
  assert.equal(fixture(true).player.league.qualified, true);
});
test("bench streaks change actual stats, deployment recovers and inspires", () => {
  const c = fixture();
  const base = vm.runInContext("stats(0)", c);
  for (let i = 0; i < 3; i++) c.recordParticipation([1, 2]);
  assert.equal(c.mood(0).name, "Sad");
  assert.ok(vm.runInContext("stats(0).atk", c) < base.atk);
  c.recordParticipation([1, 2]);
  c.recordParticipation([1, 2]);
  assert.equal(c.mood(0).name, "Angry");
  assert.ok(vm.runInContext("stats(0).hp", c) < base.hp);
  c.recordParticipation([0, 1, 2]);
  c.recordParticipation([0, 1, 2]);
  assert.equal(c.mood(0).name, "Inspired");
  assert.ok(vm.runInContext("stats(0).atk", c) > base.atk);
});
test("Auto finishes an affordable pair and keeps its captain", () => {
  const c = fixture();
  const me = {
    leader: 0,
    wins: 2,
    tiers: { 0: 1 },
    board: [0],
    money: 5,
    shop: [
      { id: 1, cost: 2, tier: 1 },
      { id: 2, cost: 3, tier: 2 },
      { id: 4, cost: 5, tier: 2 },
    ],
  };
  c.club = me;
  vm.runInContext("war={round:3,clubs:[club],paid:[],drops:[]}", c);
  assert.ok(c.optimize(me) >= 0);
  assert.ok(c.optimize(me) >= 0);
  assert.equal(c.optimize(me), -1);
  assert.equal(me.money, 0);
  assert.deepEqual([...me.board].sort(), [0, 1, 2]);
});
test("both dialogue options grant a keepsake only once", () => {
  for (const x of [1, 3]) {
    const c = fixture(),
      s = c.player;
    vm.runInContext("identity=()=>'';this.panel=()=>{}", c);
    c.offerMemory(0);
    c.replyTo(0, 0, x);
    const current = s.shards;
    c.replyTo(0, 0, x);
    assert.equal(current, 3);
    assert.equal(s.shards, 3);
    assert.equal(s.friends[0].records[0], 3);
  }
});
test("background training honors deadlines, rune balances and permanent limits", () => {
  const c = fixture(), s = c.player;
  assert.equal(c.lessonTime(2),120000);
  assert.equal(c.lessonTime(40),86400000);
  for(let i=3;i<=40;i++) assert.ok(c.lessonTime(i)>c.lessonTime(i-1));
  assert.equal(c.enroll(8),false);
  assert.equal(c.enroll(0),true);
  assert.equal(c.enroll(0),false);
  assert.equal(c.enroll(1),false);
  assert.equal(s.gold,12300);
  assert.equal(s.shards,2);
  const end = s.ground.lessons[0].end;
  assert.equal(c.settleLessons(end-1).length,0);
  assert.equal(c.settleLessons(end).length,1);
  assert.equal(c.settleLessons(end+1).length,0);
  assert.equal(s.lv[0],2);
  assert.equal(s.friends[0].practiceMarks,5);
  assert.equal(s.energy[0],c.staminaCap(0));
  s.lv[0]=39;
  c.enroll(0);
  c.settleLessons(s.ground.lessons[0].end);
  assert.equal(s.lv[0],40);
  assert.equal(c.enroll(0),false);
});
test("grounds open two and three slots and settle simultaneous lessons after reload", () => {
  const c = fixture(), s = c.player;
  s.ground.completed=100;
  s.lv[0]=20;
  s.lv[1]=9;
  assert.equal(c.groundLevel(),1);
  c.advanceLevel(1);
  assert.equal(c.groundLevel(),2);
  s.lv[2]=19;
  s.lv[1]=20;
  assert.equal(c.enroll(0),true);
  assert.equal(c.enroll(2),true);
  assert.equal(c.enroll(1),false);
  c.settleLessons(s.ground.lessons[1].end);
  assert.equal(c.groundLevel(),3);
  s.lv[3]=1;
  c.unlockGrounds();
  assert.equal(c.enroll(2),true);
  assert.equal(c.enroll(1),true);
  assert.equal(c.enroll(3),false);
  const reload = fixture();
  Object.assign(reload.player, JSON.parse(JSON.stringify(s)));
  assert.equal(reload.settleLessons(Date.now()+86400000).length,3);
  assert.deepEqual([...reload.player.lv.slice(0,3)],[21,21,21]);
  assert.equal(reload.player.ground.completed,104);
  assert.equal(reload.groundLevel(),3);
  assert.equal(fixture(true).groundLevel(),2);
});
test("old high-tier offers give a single event level and ignore permanent stats", () => {
  const c = fixture(),
    s = c.player;
  vm.runInContext(
    "war={clubs:[{tiers:{},board:[],wins:0},{tiers:{0:1},board:[0]}],round:7,difficulty:1,paid:[],drops:[]};this.home=war.clubs[0];this.away=war.clubs[1]",
    c,
  );
  s.lv[0] = 40;
  s.league.rank[0] = 5;
  s.friends[0].records = [3, 3];
  const team = c.home;
  team.money = 60;
  team.shop = Array.from({ length: 6 }, () => ({ id: 0, tier: 5, cost: 6 }));
  for (let j = 0; j < 5; j++) {
    assert.ok(c.buyCard(team, j));
    const u = c.unitStats(team, 0);
    assert.equal(u.level, j + 1);
    if (!j) assert.deepEqual(u, c.unitStats(c.away, 0));
    assert.equal(u.shield > 0, j >= 2);
  }
  assert.equal(c.buyCard(team, 5), false);
  assert.equal(team.money, 30);
  assert.equal(s.lv[0], 40);
  assert.ok(c.offers(team).every((o) => o.id !== 0 && o.tier === 1));
});
test("a benched fighter requests a place, Auto honors the swap and deployment clears the promise", () => {
  const c = fixture(),
    s = c.player;
  c.unlockFighter(2);
  c.unlockFighter(3);
  for (let i = 0; i < 6; i++) c.recordParticipation([0, 1, 2]);
  assert.equal(s.request, 3);
  vm.runInContext("closePanel=toast=()=>{}", c);
  c.replyRequest(3, true, 0);
  c.planTrio();
  assert.deepEqual([...s.team], [3, 1, 2]);
  assert.equal(s.request, undefined);
  assert.equal(s.promised, 3);
  c.recordParticipation(s.team);
  assert.equal(s.promised, undefined);
  assert.equal(s.friends[3].absent, 0);
});
test("Quick Duel ignores Auto without disabling the saved preference", () => {
  const c = fixture();
  c.player.auto = true;
  c.auto();
  assert.equal(c.autoEnabled(), false);
  assert.equal(c.player.auto, true);
  vm.runInContext("inLeague=true", c);
  assert.equal(c.autoEnabled(), true);
  vm.runInContext("inLeague=false;inWar=true", c);
  assert.equal(c.autoEnabled(), true);
});
test("daily duplicates pay crystals at any level", () => {
  const c = fixture(),
    s = c.player;
  vm.runInContext(
    "rollCard=()=> ({id:8,tier:2}); this.time=86400000*500-1; Date.now=()=>time;",
    c,
  );
  const { gems, shards } = s;
  assert.equal(c.drawSummons(5, true).length, 0);
  assert.equal(c.drawSummons(1, true).length, 1);
  assert.equal(s.lv[8], 1);
  assert.equal(c.drawSummons(1, true).length, 0);
  c.time++;
  s.friends[8].runes = 1;
  c.drawSummons(1, true);
  assert.equal(s.lv[8], 1);
  assert.equal(s.friends[8].runes, 1);
  assert.equal(s.shards, shards);
  s.lv[8] = 40;
  c.time += 86400000;
  c.drawSummons(1, true);
  assert.equal(s.lv[8], 40);
  assert.equal(s.shards, shards);
  assert.equal(s.gems, gems + 2);
  assert.equal(c.dailyReady(), false);
});
test("crystal batches charge once and grant one crystal for each duplicate, including repeats", () => {
  const c = fixture(),
    s = c.player;
  vm.runInContext("rollCard=()=> ({id:2,tier:0})", c);
  assert.equal(c.drawSummons(5).length, 5);
  assert.equal(s.lv[2], 1);
  assert.equal(s.shards, 2);
  assert.equal(s.gems, 484);
  assert.equal(c.drawSummons(5).length, 0);
  assert.equal(c.drawSummons(-1).length, 0);
  assert.equal(s.gems, 484);
  assert.ok(c.dailyReady());
});
test("training requires gold and cannot charge twice", () => {
  const c = fixture(), s = c.player;
  s.gold = 199;
  assert.equal(c.enroll(0),false);
  assert.equal(s.gold,199);
  s.gold = 200;
  assert.equal(c.enroll(0),true);
  assert.equal(s.gold,0);
  assert.equal(c.enroll(0),false);
  assert.equal(s.lv[0],1);
});
test("all favorites are hidden until discovered and mismatches consume one item without bond", () => {
  const c = fixture(),
    s = c.player;
  const { friends, gifts } = vm.runInContext("room=()=>{};({friends,gifts})", c);
  s.lv.fill(11);
  assert.equal(gifts.length, s.lv.length);
  assert.equal(new Set(friends.map((f) => f[1])).size, s.lv.length);
  for (let i = 0; i < s.lv.length; i++) {
    const j = friends[i][1],
      bad = (j + 1) % gifts.length;
    const before = s.friends[i].value;
    assert.match(c.profileNotes(i), /Undiscovered/);
    s.gifts[j] = s.gifts[bad] = 1;
    c.give(i, bad);
    assert.equal(s.gifts[bad], 0);
    assert.equal(s.friends[i].value, before);
    assert.match(c.giftNote(i, bad), /Disliked/);
    assert.match(c.profileNotes(i), /Undiscovered/);
    c.give(i, j);
    assert.equal(s.friends[i].value, before + 15);
    assert.equal(s.gifts[j], 0);
    assert.ok(c.profileNotes(i).includes(gifts[j][0]));
    c.give(i, j);
    assert.equal(s.friends[i].value, before + 15);
  }
});
test("old gift inventory is preserved when expanding the catalog", () => {
  const c = vm.createContext({
    document: { querySelectorAll: () => [] },
    localStorage: { getItem: () => JSON.stringify({ gifts: [2, 4, 6] }) },
    setInterval() {},
  });
  vm.runInContext(source + "\nthis.inventory=s.gifts", c);
  assert.deepEqual([...c.inventory], [2, 4, 6, ...Array(9).fill(0)]);
});

test("two Lv 1 starters, matched rivals and no permanent unlock on promotion", () => {
  const c = fixture(),
    s = c.player;
  assert.deepEqual([...s.team], [0, 1]);
  c.setLeagueRivals();
  assert.equal(s.enemy.length, 2);
  assert.equal(s.lv.filter(Boolean).length, 2);
  let prev = 0;
  for (let i = 0; i < 12; i++) {
    c.rewardLeague(true, 1);
    c.setLeagueRivals();
    const { index, level } = c.leagueStanding();
    assert.equal(index, [0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3][i]);
    assert.equal(s.lv.filter(Boolean).length, 2);
    assert.equal(s.enemy.length, s.team.length);
    assert.equal(s.team.length, 2);
    assert.ok(s.levels.every((l) => l === level && l >= prev));
    assert.equal(level, 1);
    assert.equal(s.shards, i < 2 ? 2 : 4);
    prev = level;
  }
});
test("a permanent recruit fills an empty third slot without replacing either starter", () => {
  const c = fixture(),
    s = c.player;
  vm.runInContext("inLeague=true", c);
  c.setLeagueRivals();
  c.summonReward(5, false);
  c.summonReward(5, false);
  c.summonReward(6, false);
  assert.deepEqual([...s.team], [0, 1, 5]);
  assert.equal(s.enemy.length, 3);
  assert.equal(s.levels.length, 3);
});
test("team name pricing is free once and keeps an ongoing tournament in sync", () => {
  const c = fixture(),
    s = c.player;
  const before = s.gold;
  assert.equal(c.nameTeam("  Scarlet   Dawn "), "");
  assert.equal(s.teamName, "Scarlet Dawn");
  assert.equal(s.gold, before);
  vm.runInContext("war={clubs:[{}]}", c);
  assert.ok(c.nameTeam("<bad>"));
  assert.ok(c.nameTeam("Scarlet Dawn"));
  assert.equal(c.nameTeam("Moonrise"), "");
  assert.equal(vm.runInContext("me().name", c), "Moonrise");
  assert.equal(s.gold, before - 1000);
  s.gold = 999;
  assert.ok(c.nameTeam("Another"));
  assert.equal(c.teamName(), "Moonrise");
});
test("replacement keeps the cell and rejects duplicate, locked and exhausted fighters", () => {
  const c = fixture(),
    s = c.player;
  c.unlockFighter(2);
  c.unlockFighter(3);
  vm.runInContext("inLeague=true", c);
  s.energy[1] = s.energy[3] = 0;
  s.formation = { 0: 2, 1: 4, 2: 7 };
  for (const i of [0, 3, 4]) assert.equal(c.substitute(1, i), false);
  s.energy[3] = 1;
  assert.ok(c.substitute(1, 3));
  assert.deepEqual([...s.team], [0, 3, 2]);
  assert.equal(s.formation[3], 4);
  assert.equal(s.formation[1], undefined);
});
test("the reel selects a single pack matching the purchased size", () => {
  const c = fixture();
  c.player.gems = 100000;
  for (const n of [1, 3, 5, 10, 50]) {
    const spin = c.drawSummons(n, false, true);
    assert.equal(c.player.pendingPack.tier, spin.cards[spin.landing].tier);
    assert.ok(spin.cards.every(p => p.count === n && !("id" in p)));
    delete c.player.pendingPack;
  }
});

test("pentagrams reflect level, mood and mastery without altering arena stats", () => {
  const c = fixture(),
    s = c.player;
  const first = c.currentAptitudes(0).scores;
  c.advanceLevel(0);
  const second = c.currentAptitudes(0).scores;
  assert.ok(second.every((n, i) => n > first[i]));
  s.friends[0].benched = 3;
  assert.ok(c.currentAptitudes(0).scores[0] < second[0]);
  s.friends[0].benched = 0;
  s.league.rank[0] = 1;
  assert.ok(c.currentAptitudes(0).scores[0] > second[0]);
  assert.ok(c.attributes(0).includes("Lv 2"));
});

test("wand empowerment requires three wins even on a two-fighter team", () => {
  const c = fixture();
  const el = { style: { setProperty() {} }, querySelector: () => ({}) };
  c.document.getElementById = () => el;
  c.player.motion = false;
  vm.runInContext("playNotice=thump=()=>{};arenaWand=(m,spell,empowered)=>{m.empowered=empowered}", c);
  for (const wins of [2, 3]) {
    c.player.streak = wins;
    const m = vm.runInContext("match={t:4,offerAt:4,casts:0}", c);
    c.updateWand(m, 0.01);
    assert.equal(el.innerHTML.includes("Empowered"), wins === 3);
    c.cast();
    assert.equal(m.empowered, wins === 3);
    assert.equal(m.casts, 1);
  }
});

test("difficulty changes only from idle Settings and freezes through a suspended tournament", () => {
  const c = fixture();
  c.document.getElementById = () => ({ classList: { contains: () => true } });
  vm.runInContext("settings=landing=()=>{};", c);
  c.selectDifficulty(2);
  assert.equal(c.player.difficulty, 1);
  vm.runInContext("modal='settings'", c);
  c.selectDifficulty(2);
  assert.equal(c.player.difficulty, 2);
  for (const state of [
    "inLeague=true",
    "inLeague=false; match={}",
    "match=null; inWar=true",
    "inWar=false;war={complete:false}",
  ]) {
    vm.runInContext(state, c);
    c.selectDifficulty(0);
    assert.equal(c.player.difficulty, 2);
  }
  vm.runInContext("war.complete=true", c);
  c.selectDifficulty(0);
  assert.equal(c.player.difficulty, 0);
});

test("Back reopens the parent view at the same scroll position", () => {
  const c = fixture(),
    elements = { shade: { hidden: true }, panel: { scrollTop: 0 }, toast: {} };
  c.document.getElementById = (id) => elements[id];
  let calls = 0;
  const open = () => {
    calls++;
    c.panel("Parent", "", "parent", open);
  };
  open();
  elements.panel.scrollTop = 115;
  c.panel("Child", "", "child");
  c.gameBack();
  assert.equal(calls, 2);
  assert.equal(elements.panel.scrollTop, 115);
  c.gameBack();
  assert.equal(elements.shade.hidden, true);
});

test("a nine-fighter save gains three locked slots without losing progress", () => {
  const old = {
    team: [8, 4, 2],
    lv: [12, 14, 11, 0, 15, 0, 0, 0, 20],
    energy: [5, 5, 4, 5, 3, 5, 5, 5, 1],
    friends: Array.from({ length: 9 }, () => ({ value: 51 })),
    league: { games: 6, wins: 4, marks: 17, qualified: true, rank: [0, 0, 0, 0, 2, 0, 0, 0, 4] },
  };
  const c = vm.createContext({
    document: { querySelectorAll: () => [] },
    localStorage: { getItem: () => JSON.stringify(old) },
    setInterval() {},
  });
  const s = vm.runInContext(source + "\ns", c);
  assert.deepEqual([...s.team], old.team);
  assert.deepEqual([...s.lv], [...old.lv, 0, 0, 0]);
  assert.deepEqual([...s.energy], [10, 10, 4, 10, 3, 10, 5, 20, 1, 10, 5, 20]);
  assert.deepEqual([...s.league.rank], [...old.league.rank, 0, 0, 0]);
  assert.equal(s.friends[8].value, 51);
  assert.equal(s.friends[11].value, 30);
  assert.equal(s.league.marks, 17);
  assert.equal(s.league.division, 9); // Legacy Silver becomes Silver IV.
});
test("League Auto maximizes chemistry-adjusted power and fills every possible slot with rested fighters", () => {
  const c = fixture(),
    s = c.player;
  s.lv.fill(15);
  s.team = [0, 1, 2];
  s.lv[0] = 40;
  s.energy[0] = 0;
  s.league.rank[4] = 5;
  const available = s.lv.map((_, i) => i).slice(1);
  let best = 0;
  for (const i of available)
    for (const j of available)
      for (const k of available)
        if (i < j && j < k) {
          const team = [i, j, k];
          best = Math.max(best, c.power(false, team) * (1 + c.chemistryScore(team) / 400));
        }
  c.planTrio();
  assert.equal(c.power() * (1 + c.chemistryScore(s.team) / 400), best);
  assert.ok(!s.team.includes(0));
  s.energy.fill(0);
  s.energy[0] = 1;
  s.energy[3] = 1;
  c.planTrio();
  assert.ok(s.team.includes(0) && s.team.includes(3));
  assert.equal(new Set(s.team).size, 3);
  assert.equal(s.team.filter((i) => s.energy[i]).length, 2);
});
test("Auto offers a choice only when a promised lineup is behind and a stronger option exists", () => {
  const c = fixture(),
    s = c.player;
  c.unlockFighter(2);
  c.unlockFighter(3);
  s.promised = 3;
  s.team = [3, 1, 2];
  s.lv[0] = 40;
  s.lv[3] = 1;
  s.lv[1] = s.lv[2] = 12;
  s.levels.fill(1);
  assert.equal(c.planTrio(), undefined);
  s.levels.fill(40);
  const proposed = c.planTrio();
  assert.ok(proposed.includes(0));
  assert.deepEqual([...s.team], [3, 1, 2]);
  s.energy[0] = 0;
  assert.equal(c.planTrio(), undefined);
  s.energy[0] = 1;
  vm.runInContext('inLeague=true;s.auto=true;modal="auto-swap";closePanel=()=>{modal=""}', c);
  c.acceptAutoSwap();
  assert.equal(s.promised, undefined);
  assert.deepEqual([...s.team].sort(), [...proposed].sort());
});
test("Crown Auto ignores League exhaustion", () => {
  const c = fixture(),
    s = c.player;
  vm.runInContext(
    "war={round:1,paid:[0,2],clubs:[{leader:0,tiers:{0:1,1:5,2:5,3:1},board:[0,1],wins:0}]};this.home=me()",
    c,
  );
  const expected = c.bestBoard(c.home).list;
  s.energy.fill(0);
  const board = c.bestBoard(c.home).list;
  assert.deepEqual(board, expected);
  assert.equal(board.length, 2);
});
test("fight traits omit zero counts while retaining singletons and bonus thresholds", () => {
  const c = fixture();
  assert.equal(c.synergyRows([]), "");
  const html = c.synergyRows([0]);
  assert.equal((html.match(/<button/g) || []).length, 2);
  assert.match(html, /Star, 1 deployed, thresholds 2 and 3/);
  assert.doesNotMatch(html, /0 deployed/);
});
test("rated matches move the opposing coven on the local ladder", () => {
  const c = fixture(),
    s = c.player;
  c.rateMatch(0, false, true);
  assert.equal(s.rating, 1025);
  assert.equal(s.ratings[0], 985);
  c.rateMatch(1, true, false);
  assert.equal(s.rating, 1001);
  assert.equal(s.ratings[1], 1194);
  assert.equal(s.ratings[0], 985);
});
test("New game requires the confirmation view and clears only Astral Vow", () => {
  const c = fixture(),
    events = [];
  c.localStorage.removeItem = (k) => events.push(k);
  c.location = { reload: () => events.push("reload") };
  c.startNewGame();
  vm.runInContext('modal="new-game";match={}', c);
  c.startNewGame();
  assert.deepEqual(events, []);
  vm.runInContext("match=null", c);
  c.startNewGame();
  assert.deepEqual(events, ["astral-vow-1", "reload"]);
});
test("Castle and Coven hide guests and stale locked memories while the tournament includes every fighter", () => {
  const c = fixture(),
    s = c.player;
  vm.runInContext("panel=(title,body)=>this.html=body", c);
  s.friends[2].memory = 0;
  assert.equal(c.encounterLink(), "");
  c.castle();
  assert.equal((c.html.match(/roomtile/g) || []).length, 2);
  c.team();
  assert.equal((c.html.match(/class="card /g) || []).length, 2);
  assert.equal((c.captainGrid().match(/onclick="captain/g) || []).length, s.lv.length);
  const before = c.html;
  c.profile(2);
  c.visit(2);
  assert.equal(c.html, before);
  c.unlockFighter(2);
  c.castle();
  assert.equal((c.html.match(/roomtile/g) || []).length, 3);
});
test("tournament upgrades respect round pacing and retain each captain after board sorting", () => {
  const c = fixture();
  vm.runInContext(
    "war={round:2,paid:[],clubs:[{leader:1,board:[0,1],tiers:{0:1,1:2}},{leader:2,board:[3,2],tiers:{2:2,3:1}}]};this.clubs=war.clubs",
    c,
  );
  const [a, b] = c.clubs,
    hand = c.offers(a).filter(Boolean);
  assert.equal(c.draftCard(a, 0).cost, 2);
  assert.ok(!hand.some((o) => o.id === 1));
  assert.ok(!c.draftPool(b).includes(2));
  assert.deepEqual(
    Array.from(
      c.makeUnits(a, b).filter((u) => u.captain),
      (u) => u.id,
    ),
    [1, 2],
  );
  vm.runInContext("war.round=4", c);
  assert.ok(!c.draftPool(b).includes(2));
  a.tiers[0] = 2;
  assert.ok(c.draftPool(b).includes(2));
});
test("four-card shops favor recruits and progressively reduce higher-level copies", () => {
  const c = fixture(),
    club = { tiers: { 0: 1, 1: 2, 2: 3, 3: 4, 4: 5 }, board: [0, 1, 2, 3, 4] };
  c.club = club;
  vm.runInContext(
    "war={round:7,clubs:[club],paid:[]};let seed=951; Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)",
    c,
  );
  const counts = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 5000; i++) {
    const hand = c.offers(club).map((o) => o.id);
    assert.equal(new Set(hand).size, 4);
    for (const id of hand) if (id < 6) counts[id]++;
  }
  const [one, two, three, four, max, fresh] = counts;
  assert.equal(max, 0);
  assert.ok(fresh > one && one > two && two > three && three > four);
  assert.ok(four < fresh / 10 && four > 0);
});
test("chemistry is normalized, order independent and tracks teammates' relationships", () => {
  const c = fixture();
  assert.equal(c.chemistryScore([]), 0);
  assert.equal(c.chemistryScore([0]), 50);
  const team = [0, 2, 5],
    first = c.chemistryScore(team);
  assert.equal(first, c.chemistryScore([5, 0, 2]));
  for (const pair of [
    [0, 2],
    [0, 5],
    [2, 5],
  ])
    c.changePair(...pair, 20);
  assert.equal(c.chemistryScore(team), 100);
  c.changePair(0, 2, -20);
  assert.ok(c.chemistryScore(team) < 100);
  c.changePair(0, 5, -20);
  assert.ok(c.chemistryScore(team) < first);
});
test("Auto brings a better bonded reserve onto the board even with a closed shop", () => {
  const c = fixture();
  vm.runInContext(
    "war={round:1,paid:[],clubs:[{leader:0,board:[0,10],tiers:{0:1,10:1,5:1},wins:0,money:0,shop:[]}]};this.club=me()",
    c,
  );
  const club = c.club;
  assert.ok(c.clubPower(club, [0, 10]) > c.clubPower(club, [0, 5]));
  assert.ok(c.chemistryScore([0, 5]) > c.chemistryScore([0, 10]));
  c.optimize(club);
  assert.deepEqual([...club.board], [0, 5]);
  c.player.energy[5] = 0;
  c.optimize(club);
  assert.deepEqual([...club.board], [0, 5]);
});
test("switching Auto off preserves planning cells and never resets live fighters", () => {
  const c = fixture(),
    s = c.player;
  s.auto = true;
  s.formation = { 0: 5, 1: 2 };
  vm.runInContext("inLeague=true;Math.random=()=>0.5", c);
  c.auto();
  assert.deepEqual({ ...s.formation }, { 0: 3, 1: 5 });
  vm.runInContext(
    "watchHUD=()=>{};match={fighters:[{id:0,side:false,slot:6,x:12},{id:1,side:false,slot:2,x:48},{id:0,side:true,slot:4,x:66}]};this.live=match.fighters",
    c,
  );
  const before = JSON.stringify(c.live);
  c.auto();
  c.auto();
  assert.deepEqual({ ...s.formation }, { 0: 6, 1: 2 });
  assert.equal(JSON.stringify(c.live), before);
});
test("rivals pace the deployed team and veterans keep their levels", () => {
  const c = fixture(),
    s = c.player;
  assert.deepEqual([...fixture(true).player.lv.slice(0, 3)], [12, 14, 11]);
  assert.deepEqual([...s.lv.filter(Boolean)], [1, 1]);
  s.lv[0] = s.lv[1] = 3;
  s.lv[9] = 40;
  for (const [division, level] of [[0, 1], [1, 2], [5, 3], [17, 4]]) {
    s.league.division = division;
    c.setLeagueRivals();
    assert.deepEqual([...s.levels], [level, level]);
  }
  s.rating = 4000;
  c.syncRivalLevels(false);
  assert.deepEqual([...s.levels], [4, 3]);
});
test("trait guide distinguishes missing members and shows both thresholds", () => {
  const c = fixture();
  vm.runInContext("panel=(title,body)=>{this.html=body}", c);
  c.showTrait(1);
  assert.equal((c.html.match(/class="missing"/g) || []).length, 4);
  assert.match(c.html, /1 more/);
  assert.match(c.html, /2 more/);
  for (const group of ["race", "rank", "role"]) {
    c.showTrait(0, false, group);
    assert.match(c.html, /Lyra/);
  }
});

test("Summon keeps the reel, crystal costs and daily action without unrelated navigation", () => {
  const c = fixture();
  vm.runInContext("panel=(title,body)=>{this.html=body}", c);
  c.player.gems = 160;
  c.summon();
  assert.match(c.html, /reelWindow/);
  assert.match(c.html, /Free summon/);
  assert.match(c.html, /160 crystals/);
  assert.match(c.html, /pull\(5\)" disabled/);
  assert.deepEqual(
    [...c.html.matchAll(/onclick="pull\((\d+)\)"/g)].map((m) => Number(m[1])),
    [1, 3, 5, 10, 50],
  );
  assert.match(c.html, /summonHistory\(\)/);
  assert.doesNotMatch(c.html, /Pack odds|%|packOdds/);
  assert.doesNotMatch(c.html, /market\(|team\(|rune|UTC|Lv 40|purse|wish/i);
  vm.runInContext("s.lastFreeDay=summonDay()", c);
  c.summon();
  assert.match(c.html, /Free in \d\d:\d\d:\d\d/);
});

test("castle visits and Coven bios match recorded greetings even when sad or angry", () => {
  const c = fixture();
  vm.runInContext(
    "panel=(title,body)=>this.html=body;playVoice=(id,line)=>this.clip=[id,line];this.journals=journals",
    c,
  );
  for (const { id, name } of c.units) {
    c.player.lv[id] = 1;
    const quote = `<p class="voice">“${c.journals[id].hello}”</p>`;
    const sheet = readFileSync(
      join(__dirname, "../public/assets/audio/voices", name.toLowerCase(), "README.md"),
      "utf8",
    );
    assert.ok(
      sheet
        .split("\n")
        .find((row) => row.includes("`visit.mp3`"))
        .includes(c.journals[id].hello),
    );
    for (const benched of [0, 4, 7]) {
      c.player.friends[id].benched = benched;
      c.visit(id);
      assert.deepEqual([...c.clip], [id, "visit"]);
      assert.ok(c.html.includes(quote), name);
    }
    c.showProfile(id);
    assert.ok(c.html.includes(quote), name);
    c.room(id, "Gift reaction");
    assert.ok(c.html.includes('class="voice">“Gift reaction”'));
  }
});

test("Every room reserves its indexed media space before showing the mood and greeting", () => {
  const c = fixture();
  vm.runInContext("panel=(title,body)=>this.html=body;this.index=roomMediaIndex", c);
  for (const { id, name } of c.units) {
    c.player.lv[id] = 1;
    c.player.friends[id].value = 10;
    const key = name.toLowerCase();
    delete c.index[key];
    c.room(id);
    assert.doesNotMatch(c.html, /class="roomMedia"/);
    c.index[key] = { layout: "portrait", sources: ["assets/characters/" + key + "/visit.gif"] };
    c.room(id);
    assert.match(c.html, /data-media="portrait"/);
    assert.ok(c.html.includes(`class="roomMedia" role="img" aria-label="${name}"`));
    const note = c.html.indexOf(c.mood(id).line);
    assert.ok(note > c.html.indexOf("Sad · −6% attack") && note < c.html.indexOf('class="voice"'));
    assert.equal((c.profileNotes(id).match(/role="img"/g) || []).length, 3);
    assert.doesNotMatch(c.profileNotes(id), />\s*(Loves|Avoids|Favorite)\s*</);
  }
});

test("Vault is gated by permanent levels, including old saves, and only marks opened records read", () => {
  const c = fixture();
  vm.runInContext("panel=(title,body)=>this.html=body;this.lore=vaultLore", c);
  c.openVault();
  assert.equal((c.html.match(/class="vaultFolio"/g) || []).length, 2);
  const home = c.html;
  c.vaultShelf(3);
  c.vaultRead(3, 0);
  c.vaultRead(0, 1);
  assert.equal(c.html, home);
  assert.equal(c.vaultUnread(0), 1);
  c.vaultRead(0, 0);
  assert.ok(c.html.includes(c.lore[0].entries[0].text));
  assert.equal(c.vaultUnread(0), 0);
  for (const [level, count] of [
    [4, 1],
    [5, 2],
    [11, 2],
    [12, 3],
    [19, 3],
    [20, 4],
    [40, 4],
  ]) {
    c.player.lv[0] = level;
    c.vaultShelf(0);
    assert.equal(c.vaultOpenCount(0), count);
    assert.equal(c.vaultUnread(0), count - 1);
    assert.equal((c.html.match(/Sealed until/g) || []).length, 4 - count);
    assert.equal(c.html.includes(c.lore[0].entries[2].title), level >= 12);
  }
  assert.equal(fixture(true).vaultUnread(0), 3);
});

test("allies and rivals are reciprocal, influence first meetings and yield to earned affinity", () => {
  const c = fixture();
  const lore = vm.runInContext("vaultLore", c);
  assert.equal(lore.length, c.units.length);
  for (const [i, record] of lore.entries()) {
    assert.equal(record.entries.length, 4);
    assert.equal(lore[record.ally].ally, i);
    assert.equal(lore[record.rival].rival, i);
    assert.ok(c.relation(i, record.ally) > 0);
    assert.ok(c.relation(i, record.rival) < 0);
  }
  c.player.pairs["0-3"] = 0;
  assert.equal(c.relation(3, 0), 0);
  c.changePair(0, 3, 4);
  assert.equal(c.relation(3, 0), 4);
});

test("each memory names its Vault connection and its branches match the voice sheet", () => {
  const c = fixture();
  const lore = vm.runInContext("vaultLore", c);
  const journals = vm.runInContext("journals", c);
  for (const { id, name } of c.units) {
    const sheet = readFileSync(
      join(__dirname, "../public/assets/audio/voices", name.toLowerCase(), "README.md"),
      "utf8",
    );
    for (const [k, other] of [lore[id].ally, lore[id].rival].entries()) {
      const lines = journals[id].stories[k].lines;
      assert.ok(lines.join(" ").includes(c.units[other].name), name);
      for (const [suffix, context, spoken] of [
        ["intro", "Opening", lines[0]],
        ["reply-a", lines[1], lines[2]],
        ["reply-b", lines[3], lines[4]],
      ]) {
        const row = "| `story-" + (k + 1) + "-" + suffix + ".mp3` | " + context + " | " + spoken + " |";
        assert.ok(sheet.includes(row), name + " " + row);
      }
    }
  }
});

test("war histories are reciprocal with unique titles and a truce for every rivalry", () => {
  const c = fixture();
  const ties = vm.runInContext("warTies", c),
    lore = vm.runInContext("vaultLore", c);
  assert.equal(new Set(lore.map((l) => l.warTitle)).size, lore.length);
  const counts = { 1: 0, "-1": 0 };
  for (const [i, links] of ties.entries()) {
    assert.ok(lore[i].oath && lore[i].entries[3].text);
    assert.equal(new Set(links.map((link) => link.id)).size, links.length);
    for (const { id, sign, note } of links) {
      assert.notEqual(id, i);
      assert.ok(note);
      assert.equal(c.warLink(id, i), sign);
      assert.equal(c.relation(i, id), sign * 5);
      if (id < i) continue;
      counts[sign]++;
      if (sign < 0) {
        const pair = [
          { id: i, side: false },
          { id, side: false },
        ];
        assert.equal(c.truceLines(pair).length, 2);
        c.changePair(i, id, 7);
        assert.equal(c.truceLines(pair), null);
        c.changePair(i, id, -7);
      }
    }
  }
  assert.deepEqual(counts, { 1: 13, "-1": 13 });
});

test("war bonds stack to two, cancel and protect the 0–100 score range", () => {
  const c = fixture();
  for (const [team, count] of [
    [[0], 0],
    [[1, 5], -1],
    [[0, 5], 1],
    [[0, 5, 1], 0],
    [[5, 1, 7, 3], -2],
    [[11, 10, 2, 1], 2],
  ]) {
    const { attack, chemistry } = c.teamBonds(team);
    assert.equal(attack, count * 4);
    assert.equal(chemistry, count * 6);
    const score = c.chemistryScore(team);
    assert.ok(score >= 0 && score <= 100);
    assert.equal(c.chemistryScore([...team].reverse()), score);
  }
  assert.match(c.chemistrySummary([5, 1, 7]), /-12 chemistry · -8% team ATK/);
});

test("both sides of tournament and duel get matching war modifiers on top of traits", () => {
  const c = fixture();
  vm.runInContext(
    `
   s.team=[0,5];s.enemy=[1,4];s.difficulty=1;s.league.qualified=true;
   s.lv.fill(1);s.levels=[1,1];
   war={clubs:[s.team,s.enemy].map(board=>({board,leader:board[0],tiers:{0:1,1:1,4:1,5:1}})),difficulty:1};
   this.warUnits=makeUnits(...war.clubs);
   war=null;
   this.document.getElementById=()=>({classList:{add(){},remove(){}}});
   closePanel=checkEnergy=syncRivalLevels=()=>{};
   this.uiCue=()=>{};
   start();
   this.duelUnits=match.fighters;this.stats=stats;
 `,
    c,
  );
  for (const unit of c.warUnits) {
    const multiplier = unit.side ? 0.96 : 1.04;
    assert.equal(unit.atk, Math.round(unit.h.atk * multiplier));
    const duel = c.duelUnits.find((u) => u.id === unit.id);
    assert.equal(duel.atk, Math.round(c.stats(unit.id, 1, !unit.side).atk * multiplier));
  }
});

test("runes grant fixed 10% XP without completing training or wasting a rune", () => {
  const c = fixture(), s = c.player;
  vm.runInContext("this.time=100000; Date.now=()=>time",c);
  s.friends[0].runes=1;
  s.shards=10;
  assert.equal(c.boostLesson(0),false);
  c.enroll(0);
  const job=c.lessonFor(0), end=job.end;
  c.time+=12000;
  assert.equal(c.boostLesson(0),true);
  assert.equal(job.end,end-12000);
  assert.equal(s.friends[0].runes,0);
  assert.equal(s.shards,10);
  for(let i=0;i<7;i++) assert.equal(c.boostLesson(0),true);
  assert.equal(c.boostLesson(0),false);
  assert.equal(s.shards,3);
  assert.equal(s.lv[0],1);
  assert.equal(job.end-c.time,12000);
  c.settleLessons(job.end);
  assert.equal(s.lv[0],2);
});

test("daily duplicates preserve level and both rune balances", () => {
  const c = fixture(),
    s = c.player;
  s.lv[0] = 39;
  s.friends[0].runes = 4;
  s.shards = 12;
  const gems = s.gems;
  c.summonReward(0, true);
  assert.equal(s.lv[0], 39);
  assert.equal(s.gems,gems+1);
  assert.equal(s.friends[0].runes, 4);
  assert.equal(s.shards, 12);
});

test("the deployed average caps rivals even after the player benches a strong tournament unit", () => {
  const c = fixture(),
    s = c.player;
  s.rating = 9000;
  s.lv[0] = 1;
  s.lv[1] = 2;
  s.lv[3] = 40;
  c.syncRivalLevels(false);
  assert.deepEqual([...s.levels], [2, 2]);
  vm.runInContext(
    "war={round:7,difficulty:2,clubs:[{leader:0,board:[0,1],tiers:{0:1,1:5,3:1}},{leader:2,board:[2],tiers:{2:5}}]};this.clubs=war.clubs",
    c,
  );
  const [a, b] = c.clubs;
  assert.equal(c.unitStats(b, 2).tier, 4);
  a.board = [0, 3];
  const enemy = c.makeUnits(a, b).find((u) => u.side);
  assert.equal(enemy.level, 2);
  assert.equal(enemy.tier, 2);
  assert.equal(enemy.shield, 0);
  assert.equal(b.tiers[2], 5);
  assert.equal(c.unitStats(a, 1).level, 5);
});

test("bulk redemption leaves spare marks and rejects stale or invalid requests", () => {
  const c = fixture(),
    s = c.player;
  s.league.marks = 17;
  assert.match(c.exchangeButton(), /15 marks → 5 runes/);
  for (const amount of [-1, 0, 1.5, NaN, 6, 5, 5]) c.exchangeRune(amount);
  assert.equal(s.league.marks, 2);
  assert.equal(s.shards, 7);
});

test("Calla keeps the highest variant independently of levels and gains attack only in League", () => {
  const c = fixture(),
    s = c.player;
  assert.deepEqual([...s.variants.slice(0, 3)], [1, 1, null]);
  const old = fixture(true);
  assert.deepEqual(
    [...old.player.variants.slice(0, 3)],
    Array.from(old.units.slice(0, 3), (h) => h.stars - 3),
  );
  assert.equal(c.summonReward(11, false, 0).fresh, true);
  s.lv[11] = 12;
  s.league.rank[11] = 2;
  const attack = (own = true, league = true) =>
    vm.runInContext("stats(11,12," + own + "," + league + ").atk", c);
  const common = attack(),
    duel = attack(true, false),
    enemy = attack(false);
  assert.equal(c.summonReward(11, false, 1).upgraded, true);
  const epic = attack();
  assert.ok(epic > common);
  c.summonReward(11, false, 0);
  assert.equal(attack(), epic);
  c.summonReward(11, true, 2);
  assert.ok(attack() > epic);
  assert.equal(attack(true, false), duel);
  assert.equal(attack(false), enemy);
  assert.deepEqual([s.variants[11], s.lv[11], s.league.rank[11]], [2, 12, 2]);
});
test("League Auto ranks all rested teams by chemistry and power including variants", () => {
  const c = fixture(),
    s = c.player;
  s.auto = true;
  s.lv.fill(5);
  s.variants.fill(0);
  s.variants[11] = 2;
  s.energy[4] = 0;
  s.team = [0, 1, 2];
  vm.runInContext("inLeague=true;Math.random=()=>0.5", c);
  const score = (team) => c.lineupValue(team, c.power(false, team, true));
  const teams = [
    ...c.lineups(
      s.lv.map((_, i) => i).filter((i) => s.energy[i]),
      3,
    ),
  ].sort((a, b) => score(b) - score(a));
  c.planTrio();
  assert.equal(score(s.team), score(teams[0]));
  assert.ok(!s.team.includes(4));
  assert.ok(vm.runInContext("leaguePlanKey===leagueRosterKey()", c));
  vm.runInContext("Math.random=()=>0", c);
  c.planTrio();
  assert.equal(score(s.team), score(teams.at(-1)));
  assert.ok(!s.team.includes(4));
  vm.runInContext("let draws=[0,.99];Math.random=()=>draws.shift()", c);
  c.planTrio();
  assert.equal(score(s.team), score(teams[1]));
  c.planTrio(false);
  assert.equal(score(s.team), score(teams[0]));
  for (let wins = 0; wins <= 9; wins++) {
    s.streak = wins;
    const rate = Math.min(5, 1 + wins);
    assert.equal(c.autoErrorRate(), rate);
    assert.equal(
      c.autoRank(6, () => rate / 100),
      0,
    );
    assert.notEqual(
      c.autoRank(6, () => (rate - 0.01) / 100),
      0,
    );
  }
});

test("Vault reveals each rivalry independently and reserves the oath for all four records", () => {
  const c = fixture(),
    s = c.player;
  s.lv.fill(20);
  vm.runInContext("panel=(title,body)=>this.html=body;this.ties=warTies;this.lore=vaultLore", c);
  for (const h of c.units) {
    const id = h.id;
    const links = c.ties[id].filter((t) => t.sign < 0);
    const records = links.map((t) => c.lore[id].rivalRecords[t.id]);
    assert.equal(new Set(records).size, links.length);
    assert.ok(records.every((n) => [1, 2, 3, 4].includes(n)));
    for (const k of [3, 0, 2, 1]) {
      c.vaultShelf(id);
      assert.ok(!c.html.includes(c.lore[id].oath));
      for (const tie of c.ties[id]) {
        const index = c.lore[id].rivalRecords[tie.id] - 1;
        assert.equal(c.html.includes(tie.note), tie.sign > 0 || !!s.friends[id].readVault?.[index]);
        assert.ok(c.html.includes(c.units[tie.id].name));
      }
      c.vaultRead(id, k);
      for (const link of links)
        assert.equal(c.html.includes(link.note), c.lore[id].rivalRecords[link.id] === k + 1);
    }
    assert.match(c.html, /Oath revealed/);
    c.vaultShelf(id);
    assert.ok(c.html.includes(c.lore[id].oath));
    for (const tie of c.ties[id]) assert.ok(c.html.includes(tie.note));
  }
});
test("the fifth Ultra Rare awakens only its owner, including a daily draw, without changing level or the reel", () => {
  const c = fixture(),
    s = c.player;
  vm.runInContext("rollCard=()=> ({id:11,tier:2});s.gems=5000", c);
  c.drawSummons(1);
  assert.equal(s.ultraCopies[11], 1);
  assert.throws(() => c.summonReward(11, false, 3), /Invalid draw tier/);
  c.summonReward(1, false, 2);
  c.summonReward(11, false, 1);
  c.drawSummons(3);
  assert.deepEqual([s.ultraCopies[1], s.ultraCopies[11], s.variants[11]], [1, 4, 2]);
  assert.match(c.deadlyHint(11), /4\/5/);
  const attack = () => vm.runInContext("stats(11,1,true,true).atk", c);
  const ultra = attack();
  s.summons.ultra = 199;
  const [last] = c.drawSummons(1, true);
  assert.equal(last.tier, 2);
  assert.equal(last.awakened, true);
  assert.deepEqual([s.summons.ultra, s.summons.epic], [0, 5]);
  assert.deepEqual([s.lv[11], s.variants[11], c.variantBonus(11)], [1, 3, 20]);
  assert.equal(c.deadlyHint(11), "");
  assert.ok(attack() > ultra);
  assert.equal(attack(), Math.round(c.units[11].atk * 1.07 * 1.2));
  assert.equal(vm.runInContext("stats(11,1,true,false).atk", c), Math.round(c.units[11].atk * 1.07));
  const shards = s.shards;
  for (const tier of [0, 1, 2]) assert.equal(c.summonReward(11, false, tier).awakened, false);
  assert.deepEqual([s.variants[11], s.ultraCopies[11], s.shards], [3, 5, shards]);
});
test("existing Ultra Rare collections migrate once without losing or double-counting the original", () => {
  const c = fixture();
  function load(player) {
    const ctx = vm.createContext({
      localStorage: { getItem: () => JSON.stringify(player) },
      document: { querySelectorAll: () => [] },
      setInterval() {},
    });
    vm.runInContext(source + ";this.player=s", ctx);
    return ctx.player;
  }
  const card = { id: 1, tier: 2, fresh: false, upgraded: false };
  c.player.variants[0] = c.player.variants[1] = 2;
  delete c.player.ultraCopies;
  c.player.summons = { history: [card, card, { ...card, upgraded: true }] };
  const migrated = load(c.player);
  assert.deepEqual([...migrated.ultraCopies.slice(0, 2)], [1, 3]);
  assert.equal(load(migrated).ultraCopies[1], 3);
  c.player.summons.history = Array(4).fill(card);
  assert.equal(load(c.player).variants[1], 3);
  const prior = fixture().player;
  prior.lv[6] = prior.lv[8] = prior.lv[10] = 12;
  prior.variants[0] = prior.variants[6] = 0;
  prior.variants[8] = 1;
  prior.variants[10] = 3;
  const restored = load(prior);
  assert.deepEqual(
    [0, 6, 8, 10].map((id) => restored.variants[id]),
    [1, 2, 2, 3],
  );
  assert.deepEqual(
    [6, 8, 10].map((id) => restored.ultraCopies[id]),
    [1, 1, 5],
  );
  assert.equal(restored.lv[8], 12);
  assert.equal(restored.variants[3], null);
  assert.equal(load(restored).ultraCopies[8], 1);
});

test("original rarity floors apply to every reel, with five matching Ultras needed for Deadly", () => {
  const c = fixture();
  const pools = vm.runInContext("summonPools", c);
  assert.deepEqual([...pools[0]], [2, 4, 7, 11]);
  assert.deepEqual([...pools[1]], [0, 1, 2, 3, 4, 5, 7, 9, 11]);
  assert.deepEqual(
    [...pools[2]],
    Array.from(c.units, (h) => h.id),
  );
  assert.deepEqual([...c.summonRates()], [77.7, 22, 0.3]);
  for (const id of [6, 8, 10]) {
    for (const tier of [0, 1]) assert.throws(() => c.summonReward(id, false, tier), /Invalid draw tier/);
    assert.equal(c.player.lv[id], 0);
    for (let n = 1; n <= 5; n++) {
      const result = c.summonReward(id, false, 2);
      assert.equal(c.player.ultraCopies[id], n);
      assert.equal(result.awakened, n === 5);
      assert.equal(c.player.variants[id], n === 5 ? 3 : 2);
    }
  }
});

test("combat uses owned or guest rarity and simulates rival copies independently of the collection", () => {
  const c = fixture();
  vm.runInContext(readFileSync(join(__dirname, "../public/js/battle/hud.js"), "utf8"), c);
  c.player.variants[1] = 3;
  const before = JSON.stringify(c.player);
  const fighter = { id: 1, side: false, level: 5 };
  assert.equal(c.battleRarity(fighter), 3);
  assert.equal(c.battleRarity({ ...fighter, id: 8 }), 2);
  const rival = { ...fighter, side: true };
  assert.equal(
    c.battleRarity(rival, () => 0.99),
    1,
  );
  assert.equal(
    c.battleRarity({ ...rival, id: 8 }, () => 0.99),
    2,
  );
  assert.equal(
    c.battleRarity({ ...rival, id: 2 }, () => 0.99),
    0,
  );
  assert.equal(
    c.battleRarity({ ...rival, level: 4 }, () => 0),
    2,
  );
  assert.equal(
    c.battleRarity(rival, () => 0),
    3,
  );
  assert.match(c.battleName({ ...rival, rarity: 1 }), /rarity1/);
  assert.equal(JSON.stringify(c.player), before);
});

test("Auto weights severity only after a miss, caps the streak, and merges ranks on short lists", () => {
  const c = fixture();
  assert.equal(
    c.autoRank(1, () => assert.fail("only one legal option")),
    0,
  );
  let prior;
  for (let wins = 0; wins <= 7; wins++) {
    c.player.streak = wins;
    const histogram = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 100; i++) {
      const rolls = [0, (i + 0.5) / 100];
      histogram[c.autoRank(6, () => rolls.shift())]++;
      assert.equal(rolls.length, 0);
      for (let n = 2; n <= 5; n++) {
        const seq = [0, i / 100];
        const index = c.autoRank(n, () => seq.shift());
        assert.ok(index > 0 && index < n);
      }
    }
    if (wins >= 5) assert.deepEqual(histogram, [0, 30, 20, 20, 20, 10]);
    if (prior && wins <= 5) {
      assert.ok(histogram[1] < prior[1]);
      assert.ok(histogram[5] > prior[5]);
    }
    prior = histogram;
  }
  assert.deepEqual(
    [0.05, 0.15, 0.4, 0.6, 0.8].map((r) => {
      const draws = [0, r];
      return c.autoRank(101, () => draws.shift());
    }),
    [100, 99, 75, 50, 1],
  );
});

test("Auto places each fighter once per round, keeps slots on refresh, and leaves other formations alone", () => {
  const c = fixture(),
    s = c.player;
  const team = [0, 1, 3];
  vm.runInContext(
    "s.auto=true;inLeague=true;s.streak=5;this.calls=0;Math.random=()=>{calls++;return 0}",
    c,
  );
  const placed = c.autoFormation(team);
  assert.deepEqual({ ...placed }, { 0: 8, 1: 6, 3: 3 });
  assert.equal(c.calls, 6);
  assert.deepEqual({ ...c.autoFormation(team) }, { ...placed });
  assert.deepEqual({ ...c.arenaFormation(team, placed) }, { ...placed });
  assert.equal(c.calls, 6);
  s.league.games++;
  vm.runInContext("Math.random=()=>.5", c);
  assert.deepEqual({ ...c.autoFormation(team) }, { ...c.arenaFormation(team) });
  vm.runInContext("inWar=true;war={round:1};Math.random=()=>0", c);
  assert.deepEqual({ ...c.autoFormation(team) }, { ...placed });
  vm.runInContext("Math.random=()=>.5;war.round++", c);
  assert.deepEqual({ ...c.autoFormation(team) }, { ...c.arenaFormation(team) });
});
test("a weak draft choice stays affordable and the preview survives repeated evaluation", () => {
  const c = fixture();
  vm.runInContext(
    "s.auto=true;s.streak=5;war={round:1,paid:[],clubs:[{leader:0,board:[0],tiers:{0:1},wins:0,money:1}]};this.club=me();Math.random=()=>0",
    c,
  );
  const club = c.club;
  club.shop = [1, 2, 3, 4].map((id) => ({ id, tier: 1, cost: id === 4 ? 2 : 1 }));
  c.player.energy[3] = 0;
  const expected = [0, 1, 2].sort(
    (a, b) => c.bestBoard(club, club.shop[a]).score - c.bestBoard(club, club.shop[b]).score,
  )[0];
  assert.equal(c.chooseOffer(club), expected);
  vm.runInContext("Math.random=()=>.5", c);
  assert.equal(c.chooseOffer(club), expected);
  assert.equal(c.optimize(club), expected);
  assert.equal(club.money, 0);
  assert.ok(club.board.includes(0));
});

test("energy charges once per fight with parallel, staggered stamina recovery and no partial payments", () => {
  const c = fixture(),
    s = c.player;
  vm.runInContext("inLeague=true;this.clock=s.mainClock;Date.now=()=>clock", c);
  const minute = 60000;
  const tick = (n) => {
    c.clock += n * minute;
    c.recoverEnergy(c.clock);
  };
  assert.equal(c.payForBattle([0, 1]), true);
  assert.deepEqual([s.mainEnergy, s.energy[0], s.energy[1]], [19, 9, 9]);
  tick(5);
  assert.equal(c.payForBattle([0, 2]), true);
  tick(5);
  assert.deepEqual([s.mainEnergy, s.energy[0], s.energy[1], s.energy[2]], [19, 8, 9, 19]);
  tick(10);
  assert.deepEqual([s.mainEnergy, s.energy[0], s.energy[1], s.energy[2]], [20, 9, 10, 19]);
  tick(5);
  assert.equal(s.energy[2], 20);
  s.energy[1] = 0;
  assert.equal(c.payForBattle([0, 1]), false);
  assert.deepEqual([s.mainEnergy, s.energy[0]], [20, 9]);
  s.mainEnergy = 0;
  assert.equal(c.payForBattle([0]), false);
  assert.equal(s.energy[0], 9);
});
test("main energy banks only during long absences, never double counts or erases overflow", () => {
  const c = fixture(),
    s = c.player;
  const start = s.mainClock;
  c.recoverEnergy(start + 119 * 60000);
  assert.equal(s.mainEnergy, 20);
  c.recoverEnergy(start + 239 * 60000);
  assert.equal(s.mainEnergy, 32);
  c.recoverEnergy(start + 239 * 60000);
  assert.equal(s.mainEnergy, 32);
  c.recoverEnergy(start + 24 * 3600000);
  assert.equal(s.mainEnergy, 40);
  c.payForBattle([1]);
  c.recoverEnergy(start + 24 * 3600000 + 60000);
  assert.equal(s.mainEnergy, 39);
});
test("stamina follows permanent variant upgrades, and banked Nectar targets just one fighter", () => {
  const c = fixture(),
    s = c.player;
  c.summonReward(2, false, 0);
  assert.equal(s.energy[2], 20);
  c.summonReward(2, false, 1);
  assert.equal(s.energy[2], 10);
  c.summonReward(2, false, 2);
  assert.equal(s.energy[2], 5);
  for (let i = 0; i < 4; i++) c.summonReward(2, false, 2);
  c.summonReward(2, false, 0);
  assert.deepEqual([s.energy[2], s.variants[2]], [3, 3]);
  vm.runInContext('inLeague=true;modal="energyHub";energyHub=uiCue=()=>{}', c);
  s.nectar = 2;
  c.useNectar(2);
  assert.equal(s.nectar, 2);
  c.payForBattle([0, 2]);
  c.useNectar(2);
  assert.deepEqual([s.nectar, s.energy[0], s.energy[2], s.recovery[2], s.mainEnergy], [1, 9, 3, 0, 19]);
});

test("Crown charges two captain picks per UTC day and ignores fighter stamina like Quick Duel", () => {
  const c = fixture(),
    s = c.player;
  s.league.qualified = true;
  s.energy.fill(0);
  vm.runInContext(
    "this.clock=day-1;Date.now=()=>clock;closePanel=newRound=paintWar=playVoice=()=>{}",
    c,
  );
  assert.equal(c.payForBattle([0, 1]), true);
  assert.equal(c.crownRemaining(), 2);
  c.captain(1);
  c.captain(0);
  assert.equal(c.crownRemaining(), 1);
  vm.runInContext("war=null", c);
  c.captain(0);
  assert.equal(c.crownRemaining(), 0);
  vm.runInContext("war=null", c);
  c.captain(1);
  assert.equal(vm.runInContext("war", c), null);
  c.clock++;
  assert.equal(c.crownRemaining(), 2);
  c.captain(1);
  assert.equal(c.crownRemaining(), 1);
  assert.equal(s.mainEnergy, 19);
  assert.equal(s.energy[0], 0);
});
test("Whispers shows only available speakers and partners and remembers each side independently", async () => {
  const c = fixture();
  const raw = "Main: Lyra\nPartner: Kaia\nScene 1 — xxxx\nLyra: *pxxx* xxx\nKaia: *xxx* xxxx.";
  c.input = raw + "\n" + raw.replaceAll("Kaia", "Sylvie");
  vm.runInContext(
    "whisperBook=parseWhispers(input);panel=(title,html,key)=>{modal=key;this.html=html}",
    c,
  );
  await c.openWhispers();
  assert.equal(c.html.match(/chooseWhisperPartner/g).length, 3);
  assert.deepEqual([...c.whisperPartners(0)], [1, 2]);
  assert.deepEqual([...c.whisperPartners(1)], [0]);
  assert.deepEqual([...c.whisperPartners(3)], []);
  c.chooseWhisperPartner(1);
  assert.match(c.html, /startWhisper\(1,0\)/);
  const book = c.parseWhispers(c.input);
  assert.equal(book.size, 2);
  const story = book.get("0-1");
  c.player.whispers = { "0-1": { as: 0, scene: 1 } };
  assert.equal(c.whisperOffset(story, 0), 1);
  assert.equal(c.whisperOffset(story, 1), 0);
  assert.equal(c.parseWhispers(raw.replace("Partner: Kaia", "Partner: Mimi")).size, 0);
});
test("Whispers separates cues from speech and keeps headings out of messages", () => {
  const c = fixture();
  const script = Array.from(
    { length: 5 },
    (_, i) => "**Scene " + (i + 1) + " — xxxx**\n**Lyra:** *pxxx* xxx\n**Kaia:** *xxx* xxxx.",
  ).join("\n");
  const story = c.parseWhispers(script).get("0-1");
  assert.equal(story.scenes.length, 5);
  const line = story.scenes[0].lines[0];
  assert.match(c.whisperBubble(line, 0), /whisperLine outgoing/);
  assert.doesNotMatch(c.whisperBubble(line, 1), /You|Scene|xxxx/);
  assert.match(c.whisperBubble(line, 1), /class="whisperCue">pxxx<\/em><p>xxx<\/p>/);
  assert.equal(c.whisperMarkup("*xxx* <xxx>"), "<em>xxx</em> &lt;xxx&gt;");
});
test("Whispers reads consecutive pairs with pasted line breaks and a combined header", () => {
  const c = fixture();
  const script = [
    "Main: Lyra",
    "Partner: Kaia",
    "Scene 1 — xxxx",
    "Lyra: xxx",
    "Kaia: xxx",
    "",
    "Main: Vesper Partner: Slyvie",
    "",
    "Scene 1 — xxxx",
    "Vesper: *xxx* xxx",
    "Sylvie: xxx",
  ].join("\\\r\n");
  const book = c.parseWhispers(script);
  assert.equal(book.size, 2);
  assert.equal(book.get("0-1").scenes[0].lines[1].text, "xxx");
  assert.equal(book.get("2-3").scenes[0].lines[1].id, 2);
});
test("Whispers types graphemes and erases the entire misspelled word before correcting", () => {
  const c = fixture();
  assert.deepEqual(
    [...c.whisperKeys("xxx", () => 0.049)],
    ["x", "x", "e", null, null, null, "x", "x", "x"],
  );
  assert.deepEqual([...c.whisperKeys("xxx 👋🏽", () => 0.05)], ["x", "x", "x", " ", "👋🏽"]);
});
test("Whispers gives each sentence a separate 15% roll and four equal outcomes", () => {
  const c = fixture();
  const item = { id: 0, text: "*xxx* xxx. xxx!" };
  [";)", ":)", "<3", ";<3"].forEach((face, i) => {
    const rolls = [0.15, 0.05, 0.149, i / 4, 0.05],
      marks = [];
    const reply = c.whisperReply(item, marks, () => rolls.shift());
    assert.equal(reply.text, item.text + " " + face);
    assert.equal(c.whisperReply(item, marks, () => 1).text, reply.text);
    assert.equal(rolls.length, 0);
  });
});
test("Whispers refreshes appended pairs and additional scripts on reopen", async () => {
  const c = fixture();
  const raw = "Main: Lyra Partner: Kaia\nScene 1 — xxxx\nLyra: xxx\nKaia: xxx";
  let input = raw;
  c.fetch = async () => ({ ok: true, text: async () => input });
  vm.runInContext("panel=(title,html,key)=>{modal=key}", c);
  await c.openWhispers();
  assert.equal(vm.runInContext("whisperBook.size", c), 1);
  input += "\n" + raw.replaceAll("Kaia", "Sylvie") + "\n" + raw;
  await c.openWhispers();
  assert.equal(vm.runInContext("whisperBook.size", c), 2);
  assert.equal(vm.runInContext("whisperBook.get('0-1').scenes.length", c), 2);
});
test("Whispers stretches at most one vowel per sentence and preserves saved choices", () => {
  const c = fixture(),
    marks = [],
    rolls = [0.15, 0.049, 0.75, 0.15, 0.05, 0.01, 0, 0.01, 0];
  const item = { id: 0, text: "*aaa* xa xe! xi xo? xu." };
  const result = c.whisperReply(item, marks, () => rolls.shift());
  assert.equal(result.text, "*aaa* xa xeee! xi xo? xuuu. ;)");
  assert.equal(c.whisperReply(item, JSON.parse(JSON.stringify(marks)), () => 1).text, result.text);
  assert.equal(c.whisperReply(item, [-1, 0, -1]).text, "*aaa* xa xe! xi xo? ;) xu.");
});
test("Whispers normalizes dashes for both speakers after parsing the heading", () => {
  const c = fixture();
  const story = c.parseWhispers("Scene 1 — xxxx\nLyra: *xxx—xxx* xxx — Xxx\nKaia: xxx!—xxx").get("0-1");
  assert.equal(story.scenes[0].lines[0].text, "*xxx, xxx* xxx. Xxx");
  assert.equal(story.scenes[0].lines[1].text, "xxx! xxx");
});

test("Whispers stretches consonants and vowels in either speaker's messages", () => {
  const c = fixture();
  for (const id of [0, 1]) {
    const item = { id, text: "*xxx* xx xa. xa xx!" };
    const rolls = [0.15, 0.049, 0, 0.149, 0, 0.049, 0];
    const result = c.whisperReply(item, [], () => rolls.shift());
    assert.equal(result.text, "*xxx* xxxx xa. xaaa xx! ;)");
    assert.equal(result.id, id);
    assert.equal(c.whisperReply(item, [{ face: -1, stretch: 0 }, -1]).text, "*xxx* xx xaaa. xa xx!");
  }
});

test("Auto rotates a rested League team and restores the strongest roster on defeat", () => {
  const c = fixture(), s = c.player;
  vm.runInContext("inLeague=true;s.auto=true;Math.random=()=>.5", c);
  s.lv.fill(1);
  s.energy.fill(1);
  s.energy[2] = 0;
  s.team = [0,1,3];
  c.planTrio(false);
  const best = [...s.team].sort();
  s.rotation = { captain:s.team[0], party:[...s.team], win:true, turn:1 };
  c.planTrio();
  assert.notEqual(s.team[0],s.rotation.captain);
  assert.ok(!s.team.includes(2));
  assert.notDeepEqual([...s.team].sort(),best);
  s.rotation = { captain:s.team[0], party:[...s.team], win:false, turn:2 };
  vm.runInContext("Math.random=()=>0", c);
  c.planTrio();
  assert.notEqual(s.team[0],s.rotation.captain);
  assert.deepEqual([...s.team].sort(),best);
});

test("Tournament Auto rotates the captain once and can bench her when recovering", () => {
  const c = fixture();
  vm.runInContext(`s.auto=true;inWar=true;Math.random=()=>0;
    war={round:2,rotation:{captain:0,party:[0,1],win:false,turn:1},
      clubs:[{leader:0,board:[0,1],tiers:{0:1,1:2,2:2,3:2},wins:0}]};
    this.club=me()`, c);
  c.fieldBest(c.club);
  assert.notEqual(c.club.leader,0);
  assert.ok(c.club.board.includes(c.club.leader));
  const plan = JSON.stringify(c.club.board);
  c.fieldBest(c.club);
  assert.equal(JSON.stringify(c.club.board),plan);
  const score = team => c.lineupValue(team,c.clubPower(c.club,team,c.club.tiers));
  assert.equal(score(c.club.board), Math.max(...[...c.lineups([0,1,2,3],2)].map(score)));
});

test("League scouting projects the same lineup the rival will deploy, without advancing the season", () => {
  const c = fixture(), s = c.player;
  const preview = c.leagueRoster(s.league.games);
  assert.equal(s.league.games,0);
  c.setLeagueRivals();
  assert.deepEqual(s.enemy,preview);
  const slots = c.arenaFormation(preview);
  assert.equal(new Set(Object.values(slots)).size,preview.length);
});

test("auto training replays offline deadlines, charges once and never renews", () => {
  const run = live => {
    const c = fixture(), s = c.player;
    vm.runInContext('modal="training";showPractice=refreshLandmarks=()=>{};Date.now=()=>1000',c);
    s.gems = 998;
    assert.equal(c.buyAutoTraining(), false);
    s.gems = 2000;
    s.gold = 100000;
    assert.equal(c.buyAutoTraining(), true);
    assert.equal(s.ground.autoUntil, 3601000);
    assert.equal(c.buyAutoTraining(), false);
    assert.equal(s.gems, 1001);
    assert.equal(s.gold, 99800);
    assert.equal(s.ground.lessons[0].id, 0);
    if (live) {
      c.settleLessons(121000);
      assert.equal(s.ground.lessons[0].id, 1);
      for (let t = 122000; t < 3601000; t += 10000) c.settleLessons(t);
    } else s.ground = JSON.parse(JSON.stringify(s.ground));
    c.settleLessons(3601000);
    assert.equal(s.ground.autoUntil, undefined);
    const paid = s.gold;
    c.settleLessons(86400000);
    assert.equal(s.ground.lessons.length, 0);
    assert.equal(s.gold, paid);
    assert.equal(s.gems, 1001);
    assert.ok(s.ground.completed > 2);
    return JSON.stringify([s.lv,s.gold,s.ground.completed]);
  };
  assert.equal(run(true), run(false));
});

test("auto training respects tuition, available slots, level cap and exact expiration", () => {
  const c = fixture(), s = c.player;
  vm.runInContext('modal="training";showPractice=refreshLandmarks=()=>{};Date.now=()=>1000',c);
  s.gems = 999;
  s.gold = 199;
  assert.equal(c.buyAutoTraining(), false);
  assert.equal(s.gems, 999);
  s.ground.level = 3;
  s.lv[2] = 40;
  s.gold = 400;
  assert.equal(c.buyAutoTraining(), true);
  assert.deepEqual(Array.from(s.ground.lessons,j=>j.id), [0,1]);
  c.settleLessons(121000);
  assert.equal(s.ground.lessons.length, 0);
  s.gold = 900;
  c.settleLessons(3601000);
  assert.equal(s.gold, 900);
});

test("permanent finishes cover castle portraits, room media and formation pieces", () => {
  const c = fixture();
  vm.runInContext('panel=(title,body)=>this.html=body;s.lv[3]=1;s.finishes={3:5};s.motion=true', c);
  c.castle();
  assert.match(c.html, /class="likeness [^"]*" data-finish="5" title="Dark Magic" data-shimmer/);
  c.room(3);
  assert.match(c.html, /class="roomMedia"[^>]*data-finish="5"/);
  assert.match(c.sprite(3), /data-finish="5"/);
  assert.doesNotMatch(c.sprite(0), /data-finish/);
  c.player.summons = { history: [{id:3, tier:2, finish:1, result:"Duplicate"}] };
  c.summonHistory();
  assert.match(c.html, /title="Handetched"/);
  assert.doesNotMatch(c.html, /Dark Magic/);
});

test("finish symbols, accessible names and previews follow each portrait without changing the save", () => {
  const c = fixture(), s = c.player;
  vm.runInContext('panel=(title,body)=>this.html=body;s.finishes={0:3};s.motion=false', c);
  s.summons = {dust:12};
  const before = JSON.stringify(s);
  const portrait = vm.runInContext("face(0)", c);
  assert.match(portrait, /aria-label="Lyra, Holographic finish"/);
  assert.match(portrait, /class="finishSeal".*lucide-gem/);
  assert.doesNotMatch(portrait, /data-shimmer/);
  assert.match(c.sprite(0), /lucide-gem/);
  assert.doesNotMatch(vm.runInContext('face(0, "", 0)', c), /data-finish|finishSeal|Holographic/);
  c.previewFinishes(0);
  const gallery = c.html.split('class="finishGallery"')[1];
  const symbols = gallery.match(/lucide-[a-z-]+/g);
  assert.equal(new Set(symbols).size, 6);
  assert.equal((gallery.match(/class="finishLabel"/g) || []).length, 6);
  assert.equal(JSON.stringify(s), before);
  const changes = [];
  c.document.querySelectorAll = () => [{toggleAttribute: (...args) => changes.push(args)}];
  c.toggleMotion();
  c.toggleMotion();
  assert.deepEqual(changes, [["data-shimmer", true], ["data-shimmer", false]]);
});

test("succession requires a Cup, protects training and resets all earned progress", () => {
  const c=fixture(true), s=c.player;
  s.team=[0,1,2];
  assert.match(c.successionBlock(),/Crown Cup/);
  s.cupCleared=true;
  s.ground.lessons.push({id:0});
  assert.match(c.successionBlock(),/training/);
  s.ground.lessons=[];
  s.finishes={1:5};
  s.variants[1]=3;
  s.ultraCopies[1]=5;
  s.summons={epic:39,ultra:199,history:[{id:2}]};
  s.crowns=3;
  s.jobs={date:1200,keys:["visit","practice","battle"],claimed:["visit"],battle:1};
  s.lastFreeDay=1200;
  assert.equal(c.successionBlock(),"");
  const next=c.successor("academy");
  assert.equal(next.reign,1);
  assert.equal(next.lv[0],1);
  assert.equal(next.lv[3],0);
  assert.deepEqual([...next.team],[0,1]);
  assert.deepEqual([...next.lv].filter(Boolean),[1,1]);
  assert.equal(next.league.qualified,false);
  for (const key of ["finishes","variants","ultraCopies","summons","crowns","friends","ground","relics"])
    assert.equal(next[key],undefined);
  assert.equal(next.jobs.battle,0);
  assert.deepEqual([...next.jobs.claimed],["visit"]);
  assert.equal(next.lastFreeDay,1200);
  assert.equal(next.cupCleared,undefined);
  assert.equal(s.lv[0],12);
  const stats=()=>vm.runInContext("stats(0)",c);
  const before=stats();
  s.reign=1;
  assert.ok(stats().hp>before.hp && stats().atk>before.atk);
  s.decree="academy";
  assert.equal(c.lessonTime(2),96000);
  s.decree="trade";
  assert.equal(c.fightReward({league:true,difficulty:1},true,false).gold,750);
});

test("petitions recur after two battles and stop when the hero plays", () => {
  const c=fixture(), s=c.player;
  c.unlockFighter(2);
  c.unlockFighter(3);
  vm.runInContext("panel=playVoice=()=>{}",c);
  const battle=()=>c.recordParticipation([0,1,2]);
  battle(); battle(); battle();
  assert.equal(c.audienceDue(),true);
  battle();
  assert.equal(c.audienceDue(),false);
  battle();
  assert.equal(c.audienceDue(),true);
  assert.equal(s.friends[3].appeals,2);
  c.recordParticipation([0,1,3]);
  assert.equal(c.audienceDue(),false);
});

test("NG+ continues beyond five with starting resources and stats capped independently", () => {
  const c=fixture(), s=c.player;
  s.cupCleared=true;
  s.ledger={archive:1};
  s.jobsCompleted=8;
  s.battleSeals=3;
  for (let i=1;i<=8;i++) {
    s.reign=i-1;
    assert.equal(c.successionBlock(),"");
    const next=c.successor("trade"), step=Math.min(i,5);
    assert.equal(next.reign,i);
    assert.deepEqual([next.gold,next.gems,next.shards,next.mainEnergy],
      [12500+1250*step,1280+128*step,step>=3?3:2,20+step*2]);
    for (const key of ["ledger","jobsCompleted","battleSeals"]) assert.equal(next[key],undefined);
  }
  const capped=vm.runInContext("stats(0)",c);
  s.reign=5;
  assert.deepEqual(vm.runInContext("stats(0)",c),capped);
});
test("ledger requires progress, rejects repeat claims, and respects the energy cap", () => {
  const c=fixture(), s=c.player;
  vm.runInContext('modal="reward-roster";openLedger=refreshJobs=()=>{}',c);
  const start=s.gold;
  c.claimMilestone("roster",0,0);
  assert.equal(s.gold,start);
  c.unlockFighter(2);
  c.claimMilestone("roster",0,0);
  c.claimMilestone("roster",0,0);
  assert.equal(s.gold,start+400);
  vm.runInContext('modal="reward-archive"',c);
  s.friends[0].readVault=[true];
  s.friends[1].readVault=[true];
  s.mainEnergy=40;
  c.claimMilestone("archive",0,5);
  assert.equal(s.ledger.archive,undefined);
  s.mainEnergy=39;
  c.claimMilestone("archive",0,5);
  assert.equal(s.mainEnergy,40);
  assert.equal(s.ledger.archive,1);
  s.whispers={"0-1":{positions:{0:0},furthest:{0:1}}};
  vm.runInContext('modal="reward-voices"',c);
  c.claimMilestone("voices",0,6);
  assert.equal(s.gifts[0],1);
});

test("home keeps the division beside saved Cup progress and offers priced training", () => {
  const c = fixture(), s = c.player, elements = {};
  c.document.getElementById = id => elements[id] ??= { classList: { contains: name => name === "home" } };
  vm.runInContext("refreshLandmarks=refreshProgressBadges=()=>{}", c);
  c.landing();
  assert.match(elements.atrium.innerHTML, /Unranked.*0\/3 matches/s);
  assert.match(elements.atrium.innerHTML, /leagueHub\(\).*tournamentGate\(\).*aria-label="Quick Duel"/s);
  Object.assign(s.league, { qualified:true, games:10, wins:6, division:13 });
  vm.runInContext("war={round:4,complete:false}", c);
  c.landing();
  assert.match(elements.atrium.innerHTML, /Gold.*Crown Cup · Round 4\/7/s);
  const id = c.nextPupil(), price = c.tuition(id), gold = s.gold;
  assert.ok(elements.atrium.innerHTML.includes('pipTrain('+id+','+price+')'));
  c.pipTrain(id, price);
  assert.equal(s.gold, gold - price);
  assert.equal(s.ground.lessons[0].id, id);
  s.finishes = {0:2};
  c.landing();
  assert.match(elements.atrium.innerHTML, /class="heroArt"[^>]*Lyra, Silverlined finish[^>]*data-finish="2"/);
});

test("Town Arena offers League then Tournament and refreshes daily entry dots", () => {
  const c = fixture(), elements = {};
  c.document.getElementById = id => elements[id] ??= {};
  c.panel = (_, html) => { elements.menu = html; };
  c.townMap();
  assert.match(elements.town.innerHTML, /onclick="arenaHub\(\)"/);
  c.arenaHub();
  assert.match(elements.menu, /leagueHub\(\).*tournamentGate\(\)" disabled/s);
  Object.assign(c.player.league, { qualified:true, games:10, wins:6, division:13 });
  for (const used of [0,1,2]) {
    c.player.crownEntries = { date:vm.runInContext("summonDay()", c), used };
    c.arenaHub();
    assert.match(elements.menu, /data-tier="2">Gold/);
    assert.doesNotMatch(elements.menu, /disabled/);
    assert.equal((elements.menu.match(/class="available"/g)||[]).length, 2-used);
    assert.equal((elements.menu.match(/class="spent"/g)||[]).length, used);
  }
  c.player.crownEntries.date = "yesterday";
  assert.match(c.entryDots(), /2 of 2 entries left today/);
});

test("Coven silhouettes link to missing recruits only and keep pending packs reachable", () => {
  const c = fixture();
  vm.runInContext("panel=(title,body)=>this.html=body", c);
  c.team();
  assert.equal((c.missingFighters().match(/onclick="summon/g)||[]).length,10);
  c.unlockFighter(2);
  assert.equal((c.missingFighters().match(/onclick="summon/g)||[]).length,9);
  c.team(0);
  assert.doesNotMatch(c.html, /missingFighters/);
  c.player.pendingPack = {};
  assert.match(c.missingFighters(), /onclick="summon\(\)".*Resume pack/s);
});

test("collection shortcuts open the Ledger picker and reflect claimed rewards", () => {
  const c = fixture(), s = c.player;
  vm.runInContext("panel=(title,body,key)=>{this.html=body;modal=key};refreshJobs=()=>{}", c);
  assert.match(c.collectionMilestones(), /Recruits.*2\/3/s);
  c.unlockFighter(2);
  const action = c.collectionMilestones().match(/onclick="([^"]*ledgerPrize\('roster'\))"/)[1];
  vm.runInContext(action, c);
  assert.match(c.html, /claimMilestone\('roster',0,0\)/);
  const gold = s.gold;
  c.claimMilestone("roster",0,0);
  c.claimMilestone("roster",0,0);
  assert.equal(s.gold, gold + 400);
  assert.match(c.collectionMilestones(), /Recruits.*3\/5/s);
});

test("Harbor inquiry covers every fighter and preserves private parchment locks", () => {
  const c = fixture();
  const plates = vm.runInContext("panel=(title,body)=>this.html=body;harborPlates", c);
  const seen = new Set();
  for (const [index, plate] of plates.entries()) {
    for (const [id, k] of plate.witnesses) {
      seen.add(id);
      c.player.lv[id] = [1, 5, 12, 20][k] - 1;
      c.openPlate(index);
      assert.ok(!c.html.includes(`vaultRead(${id},${k})`));
      c.player.lv[id] = 20;
      c.openPlate(index);
      assert.ok(c.html.includes(`vaultRead(${id},${k})`));
      c.vaultRead(id, k);
      assert.ok(c.html.includes(`openPlate(${index})`));
    }
  }
  assert.equal(seen.size, 12);
});

test("New Game+ keeps permanent sleeves and the job swap limit, resets chest and trail progress", () => {
  const c = fixture(), s = c.player;
  s.sleeves = {owned:["harbor"], active:"harbor"};
  s.jobs = {date:77, keys:["archive","session","battle"], claimed:["session"], swapped:true};
  s.chests = {claimed:2};
  s.battleSeals = 4;
  s.summons = {trail:11};
  const next = c.successor("trade");
  assert.deepEqual(next.sleeves, s.sleeves);
  assert.equal(next.jobs.swapped,true);
  assert.deepEqual([...next.jobs.claimed],["session"]);
  assert.ok(!next.chests && !next.battleSeals && !next.summons?.trail);
});

test("one Ledger choice pays every unlocked tier once",()=>{
  const c=fixture(), s=c.player;
  vm.runInContext('modal="reward-all";openLedger=refreshJobs=()=>{}',c);
  s.jobsCompleted=6;
  s.crowns=1;
  const before=s.gold;
  const {tiers}=c.ledgerSelection("all");
  c.claimMilestone("all",tiers.length,0);
  c.claimMilestone("all",tiers.length,0);
  assert.equal(s.gold,before+2800);
  assert.equal(s.ledger.jobs,3);
  assert.equal(s.ledger.crowns,1);
});

test("both petition replies resume the interrupted action once",()=>{
  for(const accept of [true,false]){
    const c=fixture(), s=c.player;
    c.unlockFighter(2);
    c.unlockFighter(3);
    vm.runInContext("panel=playVoice=()=>{}",c);
    s.request=3;
    let runs=0;
    assert.ok(c.audienceDue(()=>runs++));
    c.replyRequest(3,accept,0);
    assert.equal(runs,1);
    assert.equal(s.team.includes(3),accept);
  }
});

test("five ignored appeals roll once and two completed matches silently restore access", () => {
  const c=fixture(), s=c.player;
  c.unlockFighter(2);
  c.unlockFighter(3);
  const a=s.friends[3], play=()=>c.recordParticipation([0,1,2]);
  a.appeals=4;
  s.request=3;
  vm.runInContext("Math.random=()=>0",c);
  play();
  assert.equal(c.isAway(3),false);
  a.appeals++;
  assert.deepEqual([...play()],[3]);
  assert.equal(s.request,undefined);
  assert.equal(c.substitute(0,3),false);
  assert.equal(c.canTrain(3),false);
  assert.match(c.awayLock(3),/disabled/);
  s.friends[3]=JSON.parse(JSON.stringify(a));
  play();
  assert.equal(c.isAway(3),true);
  play();
  assert.equal(c.isAway(3),false);
  assert.equal(s.friends[3].absent,0);
  assert.equal(c.substitute(0,3),true);
});

test("30 missed matches or a new block of appeals rolls at 25 percent, never every match",()=>{
  const c=fixture(), s=c.player;
  c.unlockFighter(2);
  c.unlockFighter(3);
  const a=s.friends[3], play=()=>c.recordParticipation([0,1,2]);
  a.absent=28;
  a.appeals=5;
  vm.runInContext("Math.random=()=>.25",c);
  play();
  assert.equal(c.isAway(3),false);
  vm.runInContext("Math.random=()=>.24999",c);
  play();
  assert.equal(a.away,2);
  play();play();
  a.appeals=5;
  vm.runInContext("Math.random=()=>.25",c);
  play();
  vm.runInContext("Math.random=()=>0",c);
  play();
  assert.equal(c.isAway(3),false);
  a.appeals=10;
  vm.runInContext("let rolls=[0,.9999];Math.random=()=>rolls.shift()??.99",c);
  play();
  assert.equal(a.away,5);
});

test("a suspended draft defers a departure and deployment cancels the check", () => {
  const c=fixture(), s=c.player;
  c.unlockFighter(2);
  c.unlockFighter(3);
  const a=s.friends[3];
  s.war={clubs:[{board:[0],shop:[{id:3}]}]};
  a.absent=29;
  vm.runInContext("Math.random=()=>0",c);
  c.recordParticipation(s.team);
  assert.equal(c.isAway(3),false);
  s.war=null;
  c.recordParticipation(s.team);
  assert.equal(c.isAway(3),true);
  c.recordParticipation(s.team);
  c.recordParticipation(s.team);
  a.appeals=5;
  c.recordParticipation([0,1,3]);
  assert.equal(a.appeals,undefined);
  assert.equal(a.absent,0);
});
