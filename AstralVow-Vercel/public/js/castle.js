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
            heroes[i].race +
            "</small></span>" +
            bar(i) +
            (heirlooms(i)
              ? '<span class="relicCount">' + icon("sparkles") + heirlooms(i) + "</span>"
              : "") +
            "</button>",
        )
        .join("") +
      "</div><small>Each perfect story earns a keepsake. Each keepsake adds 3% to her HP and attack.<br>Daily visit +3 bond · Battle together +1 · Benched −2 per battle if recruited · Away −3 per day</small>",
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
  a.visit = a.decay = now();
  save();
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
    body += '<p class="voice">“' + (msg || j.hello) + "”</p>" + profileNotes(i);
    body +=
      '<div class="sceneLinks">' +
      j.stories
        .map((st, k) => {
          let best = a.records[k],
            locked = k === 1 && a.records[0] < 0,
            playing = !!a.sessions[k];
          let subtitle = locked
            ? "Finish the first story"
            : playing
              ? "Continue · " + a.sessions[k].answers.length + " of 3 replies"
              : best === 3
                ? st.relic + " · +3% HP & ATK"
                : best === -1
                  ? "3 decisions · Tap to talk"
                  : "Best " + best + "/3 · Try again";
          return (
            "<button " +
            (locked ? "disabled" : "") +
            ' class="chapter ' +
            (best === 3 ? "full" : "") +
            '" onclick="talk(' +
            i +
            "," +
            k +
            ')"><span>' +
            (locked ? icon("lock") : best === 3 ? icon("sparkles") : "0" + (k + 1)) +
            "</span><div><b>" +
            st.name +
            "</b><small>" +
            subtitle +
            "</small></div>" +
            icon("chevron-right") +
            "</button>"
          );
        })
        .join("") +
      "</div>";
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
function talk(i, k = 0) {
  let a = s.friends[i];
  if (k === 1 && a.records[0] < 0) return;
  a.sessions[k] ??= { answers: [], choices: shuffle([0, 1, 2]), heard: false };
  save();
  conversation(i, k);
}
function conversation(i, k) {
  let a = s.friends[i],
    v = a.sessions[k],
    st = journals[i].stories[k];
  if (!v) return room(i);
  let step = v.answers.length - (v.heard ? 1 : 0),
    data = st.steps[step],
    hit = v.answers[step] === 0;
  let dots = st.steps
    .map(
      (_, n) =>
        '<i class="' +
        (n < v.answers.length ? (v.answers[n] === 0 ? "right" : "miss") : n === step ? "now" : "") +
        '"></i>',
    )
    .join("");
  let body =
    identity(i, true) + '<div class="stepper">' + dots + "<small>" + (step + 1) + " / 3</small></div>";
  body +=
    '<div class="dialog"><small>' +
    heroes[i].name +
    "</small><p>“" +
    data[v.heard ? (hit ? 4 : 5) : 0] +
    "”</p></div>";
  if (!v.heard) {
    body +=
      '<div class="answers">' +
      v.choices
        .map(
          (x, n) =>
            '<button onclick="replyTo(' +
            i +
            "," +
            k +
            "," +
            step +
            "," +
            x +
            ')"><span>' +
            "ABC"[n] +
            "</span>" +
            data[1 + x] +
            "</button>",
        )
        .join("") +
      "</div>";
  } else {
    body +=
      '<div class="response ' +
      (hit ? "yes" : "") +
      '">' +
      icon(hit ? "heart" : "messages-square") +
      "<div><small>" +
      (hit ? "You understood her" : "A different take") +
      "</small><p>" +
      data[v.answers[step] + 1] +
      "</p></div></div>" +
      btn(
        step === 2 ? "Finish story" : "Continue " + icon("chevron-right"),
        "nextLine(" + i + "," + k + "," + step + ")",
        true,
      );
  }
  body +=
    '<div class="row">' + btn("Back to room", "room(" + i + ")") + "<small>Progress saved</small></div>";
  panel(st.name, body, "room");
}
function replyTo(i, k, step, x) {
  let a = s.friends[i],
    v = a.sessions[k];
  if (!v || v.heard || v.answers.length !== step || !v.choices.includes(x)) return;
  v.answers.push(x);
  v.heard = true;
  save();
  if (x === 0) {
    chime([523, 659, 880]);
    sample("bloom", 0.56, 1.65);
  } else tone(329, 0.17, "triangle", 0.05, 294);
  conversation(i, k);
  if (!x && s.motion) {
    let r = document.querySelector(".response").getBoundingClientRect();
    burst(r.x + 28, r.y + r.height / 2, "#ff9fcd", 8);
  }
}
function nextLine(i, k, step) {
  let a = s.friends[i],
    v = a.sessions[k];
  if (!v || !v.heard || step !== v.answers.length - 1) return;
  if (step < 2) {
    v.heard = false;
    v.choices = shuffle([0, 1, 2]);
    save();
    return conversation(i, k);
  }
  let score = v.answers.filter((x) => !x).length,
    before = a.records[k],
    gain = Math.max(0, score - Math.max(0, before));
  let first = score === 3 && before < 3,
    st = journals[i].stories[k],
    items = [];
  a.sessions[k] = null;
  a.records[k] = Math.max(score, before);
  if (gain) {
    let hearts = bond(i, gain * 4 + (first ? 4 : 0));
    s.gold += gain * 180;
    s.gems += gain * 15;
    if (hearts) items.push("+" + hearts + " bond");
    items.push("+" + gain * 180 + " gold", "+" + gain * 15 + " crystals");
  }
  if (first) {
    s.shards++;
    items.push("+1 rune");
  }
  save();
  render();
  let body =
    identity(i, true) +
    '<h3 class="storyTitle">' +
    score +
    " / 3 · " +
    (score === 3
      ? "Perfect understanding"
      : score === 2
        ? "Almost there"
        : score === 1
          ? "A promising start"
          : "A second chance") +
    "</h3>";
  if (first || score === 3) body += '<p class="voice">“' + st.end + "”</p>";
  if (score === 3)
    body +=
      '<div class="relic">' +
      icon("sparkles") +
      "<div><small>" +
      (first ? "Keepsake earned" : "Keepsake collected") +
      "</small><h3>" +
      st.relic +
      "</h3><p>Permanent +3% HP and attack for " +
      heroes[i].name +
      "</p></div></div>";
  else
    body +=
      '<div class="lessons">' +
      st.steps
        .map((row, n) =>
          v.answers[n] === 0 ? "" : "<p>" + icon("messages-square") + " " + row[5] + "</p>",
        )
        .join("") +
      "</div>";
  body +=
    '<div class="prizeList">' +
    items.map((x) => "<b>" + x + "</b>").join("") +
    "</div><small>" +
    (score === 3
      ? "Best score saved. Replays are just for the story."
      : "Improve your best score for new rewards. A perfect story earns a permanent keepsake and a rune.") +
    '</small><div class="row">' +
    btn("Back to room", "room(" + i + ")") +
    (score < 3
      ? btn("Try again", "talk(" + i + "," + k + ")", true)
      : !k
        ? btn("Next story", "talk(" + i + ",1)", true)
        : btn("All rooms", "castle()", true)) +
    "</div>";
  panel(st.name, body, "room");
  if (first) {
    chime([523, 659, 784, 1047, 1319]);
    let r = document.querySelector(".relic").getBoundingClientRect();
    burst(r.x + r.width / 2, r.y + 15, "#ffdc8c", 18);
  } else if (gain) chime([659, 880, 1047]);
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
