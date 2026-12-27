const coin = '<i class="currency"></i>',
  gem = '<i class="currency crystal"></i>';
function balance() {
  return '<div class="row">' + coin + fmt(s.gold) + " &nbsp; " + gem + fmt(s.gems) + "</div>";
}
function market() {
  let items = [
    ["zap", "Moon Nectar", "Restore 1 energy to all owned fighters.", 850],
    ["sparkles", "Enhancement Rune", "Gain one level in Coven. " + s.shards + " owned.", 900],
    ["flame", "Battle Charm", "+10% HP and attack for one match. " + s.boost + " ready.", 1200],
    ["gem", "160 Crystals", "Enough for one summon.", 2000],
  ];
  panel(
    "Arcane Store",
    balance() +
      btn(icon("gift") + " Rare gifts", "shopGifts()", true) +
      items
        .map(
          ([ic, title, info, c], i) =>
            '<div class="row item">' +
            icon(ic) +
            '<div style="flex:1"><strong>' +
            title +
            "</strong><p>" +
            info +
            "</p></div>" +
            btn(coin + fmt(c), "buy(" + i + "," + c + ")") +
            "</div>",
        )
        .join("") +
      "<small>All costs are in gold earned from matches. Charms apply automatically.</small>" +
      btn("View coven", "team()"),
  );
}
function buy(i, c) {
  if (s.gold < c) return toast("Insufficient gold");
  if (!i && !s.energy.some((e) => e < 5)) return toast("Everyone is fully charged");
  s.gold -= c;
  if (!i) {
    s.energy = s.energy.map((e) => Math.min(5, e + 1));
    if (s.energy.every((e) => e === 5)) s.refill = 0;
  }
  if (i === 1) s.shards++;
  if (i === 2) s.boost++;
  if (i === 3) s.gems += 160;
  render();
  market();
  chime([720, 930]);
  toast(["Energy restored", "Rune acquired", "Charm equipped", "+160 crystals"][i]);
}
function summon(pulls = []) {
  panel(
    "Star Summon",
    balance() +
      (pulls.length
        ? '<div class="' +
          (pulls.length === 1 ? "stack center" : "grid") +
          '">' +
          pulls
            .map(
              ([i, fresh]) =>
                '<div class="center stack"><div class="' +
                (pulls.length === 1 ? "big" : "portrait") +
                '">' +
                sprite(i) +
                "</div><strong>" +
                "★".repeat(heroes[i].stars) +
                "<br>" +
                heroes[i].name +
                "</strong><small>" +
                (fresh ? "New · Lv. 11" : "+1 rune") +
                "</small></div>",
            )
            .join("") +
          "</div>"
        : '<div class="row">' +
          [7, 6, 8].map((i) => '<div class="big" style="width:30%">' + sprite(i) + "</div>").join("") +
          '</div><h3 style="text-align:center">Celestial Assembly</h3>') +
      '<div class="item center"><p>3★ 55% &nbsp; · &nbsp; 4★ 35% &nbsp; · &nbsp; 5★ 10%</p><small>Equal odds within each tier. Duplicates grant an enhancement rune.</small></div><div class="row">' +
      btn("Summon ×1 " + gem + "160", "pull(1)", true) +
      btn("Summon ×5 " + gem + "800", "pull(5)", true) +
      '</div><div class="row">' +
      btn("Market", "market()") +
      btn("Coven", "team()") +
      "</div>",
  );
}
function pull(n) {
  if (s.gems < 160 * n) return toast("Need more crystals · Visit Market");
  s.gems -= 160 * n;
  let a = [];
  while (n--) {
    let roll = Math.random(),
      stars = roll < 0.1 ? 5 : roll < 0.45 ? 4 : 3,
      i = pick(ids.filter((i) => heroes[i].stars === stars)),
      fresh = !s.lv[i];
    if (fresh) s.lv[i] = 11;
    else s.shards++;
    a.push([i, fresh]);
  }
  save();
  summon(a);
  chime([330, 494, 660, 830, 988, 1320]);
  $("panel").animate([{ filter: "brightness(3)" }, { filter: "brightness(1)" }], 500);
  burst(innerWidth / 2, innerHeight * 0.4, "#ffcf58", 16);
}
function ranks() {
  let list = bots.map((n, j) => [n, [1010, 1170, 940, 1060, 855, 1300, 1450, 965][j]]);
  list.push(["Your Coven", s.rating]);
  list.sort((a, b) => b[1] - a[1]);
  panel(
    "Arena Rankings",
    "<p>Bot league · " +
      s.wins +
      " wins / " +
      s.loss +
      " losses · Win +25 / Loss −12</p><div>" +
      list
        .map(
          ([n, v], j) =>
            '<div class="row item between ' +
            (n === "Your Coven" ? "selected" : "") +
            '"><span>' +
            (j + 1) +
            ". &nbsp; " +
            n +
            "</span><strong>" +
            fmt(v) +
            " " +
            icon("trophy") +
            "</strong></div>",
        )
        .join("") +
      "</div>",
  );
}
