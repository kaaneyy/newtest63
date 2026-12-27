function bond(i, d) {
  let a = s.friends[i],
    v = a.value;
  a.value = Math.max(0, Math.min(100, v + d));
  return a.value - v;
}
function ageBonds() {
  let changed = false;
  s.friends.forEach((a, i) => {
    let missed = Math.floor((now() - a.decay) / day);
    if (missed > 0) {
      bond(i, -3 * missed);
      a.decay += day * missed;
      changed = true;
    }
  });
  if (changed) save();
}
function bar(i) {
  let v = s.friends[i].value;
  return (
    '<span class="aff">' +
    icon("heart") +
    '<span class="meter"><i style="width:' +
    v +
    '%"></i></span>' +
    v +
    "</span>"
  );
}
const face = (i, extra = "") =>
  '<span class="likeness ' +
  extra +
  '" role="img" aria-label="' +
  heroes[i].name +
  '" style="--face:' +
  (0.45 + (i % 3) * 49.55) +
  "% " +
  (0.45 + Math.floor(i / 3) * 49.55) +
  "%;--hue7:" +
  heroes[i].color +
  '"></span>';
const heirlooms = (i) => s.friends[i].records.filter((x) => x === 3).length;
function castle() {
  ageBonds();
  let count = ids.reduce((n, i) => n + heirlooms(i), 0);
  panel(
    "Kingdom Castle",
    '<div class="row between"><strong>' +
      icon("sparkles") +
      " " +
      count +
      " / 18 keepsakes</strong>" +
      btn(icon("gift") + " Rare gifts", "shopGifts()") +
      '</div><div class="grid wings">' +
      ids
        .map(
          (i) =>
            '<button class="card roomtile" onclick="visit(' +
            i +
            ')" style="--glint:' +
            heroes[i].color +
            '">' +
            '<span class="faceSlot">' +
            face(i) +
            '</span><span class="who"><strong>' +
            heroes[i].name +
            "</strong><small>" +
            mood(i).name +
            "</small></span>" +
            bar(i) +
            (heirlooms(i)
              ? '<span class="relicCount">' + icon("sparkles") + heirlooms(i) + "</span>"
              : "") +
            "</button>",
        )
        .join("") +
      "</div><small>Conversations appear occasionally after matches or on visits. Both replies earn the same keepsake. Play twice together for Inspired. Three matches benched bring sadness, five bring anger. Visit, give a gift or deploy her to lift her spirits.</small>",
  );
}
function visit(i) {
  ageBonds();
  let a = s.friends[i],
    v = 0;
  if (now() - a.reward >= day) {
    v = bond(i, 3);
    a.reward = now();
  }
  if (now() - a.visit >= 3600000) {
    if (Math.random() < 0.56) offerMemory(i);
    a.benched = Math.max(0, (a.benched || 0) - 2);
  }
  a.visit = a.decay = now();
  save();
  render();
  room(i);
  if (v) toast("Visit · +" + v + " bond");
}
function relationship(i) {
  let v = s.friends[i].value;
  return (
    '<div class="friendship"><small>' +
    (v >= 80 ? "Kindred spirits" : v >= 55 ? "Close friends" : v >= 25 ? "Friends" : "Acquaintances") +
    "</small>" +
    bar(i) +
    "</div>"
  );
}
function identity(i, short) {
  let j = journals[i],
    h = heroes[i];
  return (
    '<div class="biocard ' +
    (short ? "miniBio" : "") +
    '" style="--glint:' +
    h.color +
    '">' +
    face(i) +
    "<section><small>" +
    h.race +
    "</small><h3>" +
    j.role +
    "</h3><p>" +
    j.temper +
    "</p>" +
    relationship(i) +
    `<small>${mood(i).name} · ${mood(i).text}</small>` +
    "</section></div>"
  );
}
function profileNotes(i) {
  let j = journals[i];
  return (
    '<div class="notes"><span>' +
    icon("heart") +
    " Loves</span><b>" +
    j.likes +
    "</b><span>" +
    icon("x") +
    " Avoids</span><b>" +
    j.dislikes +
    "</b><span>" +
    icon("gift") +
    " Favorite</span><b>" +
    gifts[friends[i][1]][1] +
    "</b></div>"
  );
}
function room(i, msg = "", mode = "") {
  let a = s.friends[i],
    j = journals[i],
    h = heroes[i];
  let giftsMode = mode === "give",
    body = identity(i, giftsMode);
  if (giftsMode) {
    body +=
      '<p class="story">Favorite gift · ' +
      gifts[friends[i][1]][1] +
      "</p>" +
      giftList(i) +
      '<div class="row">' +
      btn("Back to room", "room(" + i + ")") +
      btn("Buy rare gifts", "shopGifts(" + i + ")", true) +
      "</div>";
  } else {
    body += '<p class="voice">“' + (msg || mood(i).line || j.hello) + "”</p>" + profileNotes(i);
    body += memoryLink(i);
    body +=
      '<div class="row">' +
      btn("All rooms", "castle()") +
      btn(icon("gift") + " Give gift", "room(" + i + ",0,'give')") +
      "</div><small>" +
      h.bio +
      "</small>";
  }
  panel(h.name + " · " + friends[i][0], body, "room");
}
function mood(i) {
  const a = s.friends[i],
    n = a.benched || 0;
  if (n >= 5)
    return {
      name: "Angry",
      attack: 1.05,
      hp: 0.9,
      text: "+5% attack · −10% HP",
      line: journals[i].moods[1],
    };
  if (n >= 3 || a.value < 15)
    return { name: "Sad", attack: 0.94, hp: 1, text: "−6% attack", line: journals[i].moods[0] };
  if (a.value >= 55 || a.run >= 2) return { name: "Inspired", attack: 1.06, hp: 1, text: "+6% attack" };
  return { name: "Steady", attack: 1, hp: 1, text: "Base stats" };
}
function recordParticipation(party) {
  ids.forEach((i) => {
    if (!s.lv[i]) return;
    const a = s.friends[i],
      active = party.includes(i);
    a.benched = active ? 0 : (a.benched || 0) + 1;
    a.run = active ? (a.run || 0) + 1 : 0;
    bond(i, active ? 2 : -2);
  });
}
function offerMemory(i) {
  const a = s.friends[i];
  if (a.memory != null || (a.heardToday && now() - a.heardToday < 3600000)) return;
  const k = a.records.findIndex((r) => r !== 3);
  if (k >= 0) a.memory = k;
}
function prepareEncounter() {
  const choices = ids.filter(
    (i) =>
      s.lv[i] &&
      s.friends[i].records.some((record) => record < 3) &&
      now() - (s.friends[i].heardToday || 0) >= 3600000,
  );
  if (choices.length && !s.friends.some((a) => a.memory != null) && Math.random() < 0.48)
    offerMemory(pick(choices));
}
function encounterLink() {
  const i = s.friends.findIndex((a) => a.memory != null);
  if (i < 0) return "";
  return `<button class="encounter" onclick="visit(${i})">${face(i)} ${heroes[i].name} has a moment to talk ${icon("chevron-right")}</button>`;
}
function memoryLink(i) {
  const a = s.friends[i],
    k = a.memory;
  return (
    (k == null
      ? ""
      : btn(
          icon("messages-square") + " " + journals[i].stories[k].name,
          "conversation(" + i + "," + k + ")",
          true,
        )) +
    journals[i].stories
      .map((story, j) =>
        a.records[j] === 3
          ? btn(
              icon("sparkles") + " " + story.relic + " · Remember",
              "conversation(" + i + "," + j + ")",
            )
          : "",
      )
      .join("")
  );
}
function conversation(i, k) {
  const a = s.friends[i],
    story = journals[i].stories[k];
  if (a.memory !== k && a.records[k] !== 3) return;
  panel(
    story.name,
    identity(i, true) +
      `<p class="voice">“${story.lines[0]}”</p>` +
      [1, 3].map((x) => btn(story.lines[x], "replyTo(" + i + "," + k + "," + x + ")")).join("") +
      btn("Maybe later", "room(" + i + ")"),
    "room",
  );
}
function replyTo(i, k, x) {
  const a = s.friends[i],
    story = journals[i].stories[k];
  const fresh = a.memory === k && a.records[k] !== 3;
  if (fresh) {
    a.memory = null;
    a.heardToday = now();
    a.records[k] = 3;
    bond(i, 10);
    a.benched = 0;
    s.shards++;
    save();
    chime([440, 659, 880]);
    render();
  }
  panel(
    story.name,
    identity(i, true) +
      `<p class="voice">“${story.lines[x + 1]}”</p>` +
      (fresh
        ? `<div class="relic">${icon("sparkles")}<div><h3>${story.relic}</h3>+3% HP & attack · +1 rune</div></div>`
        : "") +
      btn("Back to room", "room(" + i + ")", true),
    "room",
  );
}
function giftList(i, shop = false) {
  return gifts
    .map(
      ([ic, n, c], j) =>
        '<div class="row item">' +
        icon(ic) +
        '<div style="flex:1"><strong>' +
        n +
        "</strong><br><small>" +
        s.gifts[j] +
        " owned</small></div>" +
        (shop
          ? btn(coin + fmt(c), "buyGift(" + j + "," + i + ")")
          : s.gifts[j]
            ? btn("Give +" + (j === friends[i][1] ? 15 : 8), "give(" + i + "," + j + ")", true)
            : "<small>None</small>") +
        "</div>",
    )
    .join("");
}
function shopGifts(i = -1) {
  panel(
    "Rare gifts",
    balance() +
      "<p>Give gifts in the castle for +8 bond, or +15 for a favorite.</p>" +
      giftList(i, true) +
      '<div class="row">' +
      btn("Store", "market()") +
      (i < 0
        ? btn("Castle", "castle()")
        : btn("Return to " + heroes[i].name, "room(" + i + ",0,'give')", true)) +
      "</div>",
  );
}
function buyGift(j, i) {
  let cost = gifts[j][2];
  if (s.gold < cost) return toast("Earn more gold in the arena");
  s.gold -= cost;
  s.gifts[j]++;
  save();
  shopGifts(i);
  chime([784, 988]);
  toast(gifts[j][1] + " acquired");
}
function give(i, j) {
  if (!s.gifts[j]) return;
  if (s.friends[i].value === 100) return toast("Bond is already full");
  let fav = j === friends[i][1],
    v = bond(i, fav ? 15 : 8);
  s.gifts[j]--;
  s.friends[i].benched = 0;
  render();
  save();
  room(i, fav ? journals[i].thanks : "You thought of me! Thank you for the gift.");
  toast("Gift given · +" + v + " bond");
  chime([440, 659, 880]);
}
function training() {
  panel(
    "Training Grounds",
    "<p>Train each recruited ally once every 24 hours for a free level. Training costs no energy.</p>" +
      ids
        .filter((i) => s.lv[i])
        .map((i) => {
          let left = Math.ceil((s.friends[i].trained + day - now()) / 3600000);
          return (
            '<div class="item row"><span class="portrait" style="width:60px">' +
            sprite(i) +
            '</span><div style="flex:1">' +
            heroes[i].name +
            " · Lv." +
            s.lv[i] +
            "<br><small>" +
            heroes[i].skill +
            "</small></div>" +
            (s.lv[i] >= 40
              ? "Max level"
              : left > 0
                ? "<small>Ready in " + left + "h</small>"
                : btn("Train +1", "train(" + i + ")", true)) +
            "</div>"
          );
        })
        .join("") +
      btn("Enhance in Coven", "team()"),
  );
}
function train(i) {
  if (s.lv[i] >= 40 || now() - s.friends[i].trained < day) return;
  s.lv[i]++;
  s.friends[i].trained = now();
  render();
  training();
  chime([392, 523, 784]);
  toast(heroes[i].name + " reached level " + s.lv[i]);
}
