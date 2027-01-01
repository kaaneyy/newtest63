// Milestones stay earned even if mood, time or the lineup changes.
const storyBonds = [40, 65];
function rememberBond(i, previous = 0) {
  const a = s.friends[i];
  a.peakBond = Math.max(previous, a.peakBond || 0, a.value);
  const next = a.records?.findIndex(r => r !== 3);
  if (a.memory == null && next >= 0 && a.peakBond >= storyBonds[next]) a.memory = next;
}
function bond(i, d) {
  let a = s.friends[i],
    v = a.value;
  a.value = Math.max(0, Math.min(100, v + d));
  rememberBond(i, v);
  return a.value - v;
}
function ageBonds() {
  let changed = false;
  s.friends.forEach((a, i) => {
    if (s.lv[i]) rememberBond(i);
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
const face = (i, extra = "", finish = s.finishes?.[i]) =>
  '<span class="likeness ' +
  extra +
  (i >= 9 ? " recruit" + i : "") +
  '"' + heroFinish(i, finish) + ' role="img" aria-label="' +
  portraitLabel(i, finish) +
  '" style="--face:' +
  (0.45 + (i % 3) * 49.55) +
  "% " +
  (0.45 + Math.floor(i / 3) * 49.55) +
  "%;--hue7:" +
  heroes[i].color +
  '">' + finishSeal(finish) + "</span>";
const heirlooms = (i) => s.friends[i].records.filter((x) => x === 3).length;
function moodBackground(i) {
  const color = heroes[i].color;
  if (!s.lv[i]) return color;
  switch (mood(i).name) {
    case "Sad":
      return `color-mix(in srgb, ${color} 32%, #06081c)`;
    case "Angry":
      return `color-mix(in srgb, ${color} 54%, #43051e)`;
    case "Inspired":
      return `color-mix(in srgb, ${color} 62%, #fff7d8)`;
    default:
      return color;
  }
}
function roomAsset(i) {
  return roomMediaIndex[heroes[i].name.toLowerCase()];
}

// Keep at most one upcoming clip warm. Don't download the whole roster.
let pendingRoomMedia = null;
function warmRoom(i) {
  if (isAway(i)) return;
  const asset = roomAsset(i);
  const url = asset?.sources[0];
  if (!url || pendingRoomMedia?.url === url || navigator.connection?.saveData) return;
  const el = document.createElement(url.endsWith(".mp4") ? "video" : "img");
  if (asset.poster) el.poster = asset.poster;
  el.preload = "auto";
  el.src = url;
  pendingRoomMedia = { url, el };
}

function castle() {
  ageBonds();
  const owned = ids.filter((i) => s.lv[i]);
  const animated = owned.filter((i) => roomAsset(i));
  if (animated.length === 1 && typeof window !== "undefined") warmRoom(animated[0]);
  let count = owned.reduce((n, i) => n + heirlooms(i), 0);
  panel(
    "Kingdom Castle",
    '<div class="row between"><strong>' +
      icon("sparkles") +
      " " +
      count +
      " / " +
      owned.reduce((n, i) => n + journals[i].stories.length, 0) +
      " keepsakes</strong>" +
      btn(icon("gift") + " Gifts", "shopGifts()") +
      "</div>" +
      vaultDoor(owned) +
      '<div class="grid wings">' +
      owned
        .map(
          (i) =>
            `<button class="card roomtile" ${awayLock(i)} onpointerenter="warmRoom(${i})" onpointerdown="warmRoom(${i})" onfocus="warmRoom(${i})" onclick="visit(` +
            i +
            ')" style="--glint:' +
            moodBackground(i) +
            '">' +
            '<span class="faceSlot">' +
            face(i) +
            '</span><span class="who"><strong>' +
            rarityName(i) +
            "</strong><small>" +
            tierOf(i).name +
            " · " +
            mood(i).name +
            "</small></span>" +
            bar(i) +
            (s.friends[i].memory != null ? '<span class="storyReady">Story ready</span>' : "") +
            (heirlooms(i)
              ? '<span class="relicCount">' + icon("sparkles") + heirlooms(i) + "</span>"
              : "") +
            "</button>",
        )
        .join("") +
      "</div>",
    "castle",
  );
}
function visit(i) {
  if (!s.lv[i] || isAway(i)) return;
  globalThis.recordDaily?.("visit", i);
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
  playVoice(i, "visit");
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
  const j = journals[i];
  const summary = short
    ? `<h3>${rarityName(i)}</h3>`
    : `<h3>${vaultLore[i].warTitle}</h3><p>${j.temper}</p>`;
  const spirit = mood(i);
  return `<div class="biocard ${short ? "miniBio" : ""}" data-fighter="${i}" style="--glint:${moodBackground(i)}">
    ${face(i)}<section>${summary}${relationship(i)}
    ${short ? "" : `<small>${spirit.name}${spirit.name === "Steady" ? "" : " · " + spirit.text}</small>`}
    ${!short && spirit.line ? `<p class="moodNote">“${spirit.line}”</p>` : ""}
    </section></div>`;
}
function profileNotes(i) {
  const j = journals[i];
  const notes = [
    ["heart", "Loves", j.likes],
    ["x", "Avoids", j.dislikes],
    ["gift", "Favorite", s.friends[i].favoriteKnown ? gifts[friends[i][1]][0] : "Undiscovered"],
  ];
  return `<div class="notes">${notes
    .map(
      ([symbol, label, value]) =>
        `<span title="${label}"><i role="img" aria-label="${label}">${icon(symbol)}</i>${value}</span>`,
    )
    .join("")}</div>`;
}

// Reserve the final footprint before measuring the room. Playback only changes opacity.
let disposeRoom = null;
function setupRoom(i, asset) {
  const panel = $("panel");
  const layout = panel.querySelector?.(".roomLayout");
  if (!layout) return;
  const about = layout.querySelector("details");
  let userChoice = false;
  const fit = () => {
    if (userChoice || !layout.isConnected) return;
    layout.classList.remove("compactRoom");
    about.open = true;
    if (panel.scrollHeight > panel.clientHeight + 1) layout.classList.add("compactRoom");
    if (panel.scrollHeight > panel.clientHeight + 1) {
      about.open = false;
      if (panel.clientHeight > 620) layout.classList.remove("compactRoom");
    }
  };
  about.querySelector("summary").addEventListener("click", () => {
    userChoice = true;
  });
  window.addEventListener("resize", fit);
  fit();
  document.fonts.ready.then(fit);
  let media, timer;
  function clearMedia() {
    clearTimeout(timer);
    if (!media) return;
    media.onerror = media.onload = media.onplaying = media.onwaiting = media.onpause = null;
    media.remove();
    media.removeAttribute("src");
    if (media.tagName === "VIDEO") media.load();
    media = null;
  }
  disposeRoom = () => {
    window.removeEventListener("resize", fit);
    clearMedia();
    disposeRoom = null;
  };
  if (!asset) return;
  const frame = layout.querySelector(".roomMedia");
  if (asset.poster) {
    const poster = new Image();
    poster.alt = "";
    poster.onerror = () => poster.remove();
    poster.src = asset.poster;
    frame.append(poster);
  }
  function attempt(index) {
    const url = asset.sources[index];
    if (!url) return;
    const video = url.endsWith(".mp4");
    const warm = pendingRoomMedia?.url === url ? pendingRoomMedia.el : null;
    if (warm) pendingRoomMedia = null;
    const el = warm || document.createElement(video ? "video" : "img");
    media = el;
    el.className = "roomClip";
    frame.append(el);
    function fail() {
      if (media !== el) return;
      clearMedia();
      attempt(index + 1);
    }
    function ready() {
      if (media !== el) return;
      clearTimeout(timer);
      if (!(video ? el.videoWidth : el.naturalWidth)) return fail();
      el.classList.add("playing");
    }
    const watchdog = () => {
      clearTimeout(timer);
      timer = setTimeout(fail, 8000);
    };
    watchdog();
    el.onerror = fail;
    if (video) {
      el.muted = true;
      el.loop = true;
      el.playsInline = true;
      el.onplaying = ready;
      el.onwaiting = watchdog;
      el.onpause = () => {
        if (!document.hidden) fail();
      };
      if (!warm) el.src = url;
      el.play().catch(fail);
    } else {
      el.alt = heroes[i].name;
      el.onload = ready;
      if (!warm) el.src = url;
      else if (el.complete) ready();
    }
  }
  attempt(0);
}
function room(i, msg = "", mode = "", reaction = "") {
  if (!s.lv[i] || isAway(i)) return;
  const j = journals[i],
    h = heroes[i];
  const giftsMode = mode === "give";
  const asset = giftsMode ? null : roomAsset(i);
  let body = identity(i, giftsMode);
  if (giftsMode) {
    body += `<p class="voice">“${giftVoices[i][0]}”</p>${giftList(i)}${btn("Shop gifts", "shopGifts(" + i + ")", true)}`;
  } else {
    body += `<p class="voice">“${msg || j.hello}”</p>` + reaction + profileNotes(i);
    body += bondPath(i) + memoryLink(i);
    body += `<details class="fighterDetails"><summary>About ${rarityName(i)} · ${tierOf(i).name} · Lv ${s.lv[i]}</summary><p>${raceTraits(i)}</p><p>${j.role} · ${h.bio}</p>${attributes(i)}</details>`;
    body +=
      '<div class="row roomActions">' +
      btn("All rooms", "castle()") +
      btn(icon("book-open") + " Vault", "vaultShelf(" + i + ")") +
      btn(icon("gift") + " Give gift", "room(" + i + ",0,'give')") +
      "</div>";
  }
  panel(
    giftsMode ? "Give a gift" : rarityName(i) + " · " + friends[i][0],
    giftsMode
      ? body
      : `<div class="roomLayout"${asset ? ` data-media="${asset.layout}"` : ""}>
    ${asset ? `<div class="roomMedia" role="img" aria-label="${portraitLabel(i)}"${heroFinish(i)}>${face(i, "", 0)}${finishSeal(s.finishes?.[i])}</div>` : ""}
    <div class="roomInfo">${body}</div></div>`,
    mode === "give" ? "bag" : "room",
    () => room(i, "", mode),
  );
  if (giftsMode) playVoice(i, "gift-hint");
  else setupRoom(i, asset);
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
// Only completed matches advance absences. One roll per newly crossed
// threshold, including when the fifth appeal and thirtieth match coincide.
function updateAbsence(i, active) {
  const a = s.friends[i];
  if (isAway(i)) {
    if (--a.away === 0) delete a.away;
    return false;
  }
  if (active) {
    a.absent = 0;
    delete a.checkAfterCup;
    delete a.appeals;
    delete a.checkedAppeals;
    return false;
  }
  a.absent = (a.absent ?? a.benched ?? 0) + 1;
  const appeals = a.appeals || 0;
  const missed = appeals >= (a.checkedAppeals || 0) + 5;
  if (!missed && a.absent % 30 !== 0 && !a.checkAfterCup) return false;
  // A pending Cup may be resumed between League games. Keep fielded
  // fighters and already offered event picks valid.
  const cup = s.war && !s.war.complete ? s.war : null;
  const club = cup?.clubs?.[0];
  if (s.team.includes(i) || club?.board?.includes(i) || club?.shop?.some(o=>o?.id===i) ||
      cup?.carousel?.choices?.some(o=>o.id===i)) {
    a.checkAfterCup = true;
    return false;
  }
  delete a.checkAfterCup;
  if (missed) a.checkedAppeals = appeals;
  if (Math.random() >= .25) return false;
  a.away = 2 + Math.floor(Math.random()*4);
  a.absent = a.benched = a.run = 0;
  delete a.appeals;
  delete a.checkedAppeals;
  if (s.request === i) {
    delete s.request;
    delete s.audienceAfter;
  }
  if (s.promised === i) delete s.promised;
  return true;
}
function recordParticipation(party) {
  const departed = [];
  ids.forEach((i) => {
    if (!s.lv[i]) return;
    const a = s.friends[i],
      active = party.includes(i);
    const absent = isAway(i);
    if (updateAbsence(i, active)) departed.push(i);
    if (absent || isAway(i)) return;
    a.benched = active ? 0 : (a.benched || 0) + 1;
    a.run = active ? (a.run || 0) + 1 : 0;
    bond(i, active ? 2 : -2);
  });
  considerRequest(party);
  return departed;
}
function offerMemory(i) {
  if (!s.lv[i] || isAway(i)) return;
  const a = s.friends[i];
  if (a.memory != null || (a.heardToday && now() - a.heardToday < 3600000)) return;
  const k = a.records.findIndex((r) => r !== 3);
  if (k >= 0) a.memory = k;
}
function prepareEncounter() {
  const choices = ids.filter(
    (i) =>
      s.lv[i] && !isAway(i) &&
      s.friends[i].records.some((record) => record < 3) &&
      now() - (s.friends[i].heardToday || 0) >= 3600000,
  );
  if (choices.length && !s.friends.some((a, i) => s.lv[i] && !isAway(i) && a.memory != null) && Math.random() < 0.48)
    offerMemory(pick(choices));
}
function encounterLink() {
  if (s.request != null) return requestLink();
  const i = s.friends.findIndex((a, i) => s.lv[i] && !isAway(i) && a.memory != null);
  if (i < 0) return "";
  return `<button class="encounter" onclick="visit(${i})">${face(i)} ${rarityName(i)} wants to talk ${icon("chevron-right")}</button>`;
}
function bondPath(i) {
  const a = s.friends[i], count = heirlooms(i);
  if (count === storyBonds.length)
    return '<small class="bondComplete">Both keepsakes · +6% HP and attack</small>';
  const goal = storyBonds[count], peak = Math.max(a.peakBond || 0, a.value);
  const story = journals[i].stories[count];
  return `<div class="bondPath"><b>${icon("sparkles")}${story.relic}</b>
    <small>+3% HP and attack · 1 rune</small>
    ${a.memory == null ? `<progress max="${goal}" value="${peak}" aria-label="Peak bond"></progress>
      <small>Best bond ${peak}/${goal} to guarantee this story. Deploy together for +2 or give a favorite gift for up to +15.</small>` : ""}
    </div>`;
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
          ? btn(icon("sparkles") + " Replay · " + story.relic, "conversation(" + i + "," + j + ")")
          : "",
      )
      .join("")
  );
}
function conversation(i, k) {
  if (!s.lv[i] || isAway(i)) return;
  const a = s.friends[i],
    story = journals[i].stories[k];
  if (a.memory !== k && a.records[k] !== 3) return;
  panel(
    story.name,
    identity(i, true) +
      `<p class="voice">“${story.lines[0]}”</p>` +
      '<div class="storyChoices">' +
      shuffle([1, 3])
        .map((x) => btn(story.lines[x], "replyTo(" + i + "," + k + "," + x + ")"))
        .join("") +
      "</div>" +
      '<button class="deferStory" onclick="room(' +
      i +
      ')">Maybe later</button>',
    "memory",
  );
  playVoice(i, "story-" + (k + 1) + "-intro");
}
function replyTo(i, k, x) {
  if (!s.lv[i] || isAway(i)) return;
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
      '<div class="row">' +
      btn(icon("book-open") + " Vault", "vaultShelf(" + i + ")") +
      btn("Back to room", "room(" + i + ")", true) +
      "</div>",
    "memory",
  );
  playVoice(i, "story-" + (k + 1) + (x === 1 ? "-reply-a" : "-reply-b"));
}
function giftList(i) {
  if (isAway(i)) return;
  const items = gifts
    .map(([name], j) =>
      !s.gifts[j]
        ? ""
        : `<button class="giveItem" onclick="give(${i},${j})">${giftArt(j)}<span><b>${name}</b><small>${s.gifts[j]} owned ${giftNote(i, j)}</small></span><strong>Give</strong></button>`,
    )
    .join("");
  return items
    ? `<small>Favorite gift · up to +15 bond</small><div class="giftBag">${items}</div>`
    : "<p>No gifts yet.</p>";
}
function giftNote(i, j) {
  if (isAway(i)) return;
  if (i < 0) return "";
  const f = s.friends[i];
  if (f.favoriteKnown && friends[i][1] === j) return " · Favorite";
  return f.rejected?.includes(j) ? " · Disliked" : "";
}
function give(i, j) {
  if (!s.lv[i] || isAway(i) || match || inWar || !s.gifts[j] || !s.friends[i]) return;
  const f = s.friends[i],
    correct = j === friends[i][1];
  if (correct && f.favoriteKnown && f.value === 100) return toast("Bond is already full");
  s.gifts[j]--;
  const discovered = f.favoriteKnown;
  let gained = 0;
  if (correct) {
    f.favoriteKnown = true;
    f.benched = 0;
    gained = bond(i, 15);
  } else {
    f.rejected ??= [];
    if (!f.rejected.includes(j)) f.rejected.push(j);
  }
  render();
  const result = correct
    ? (discovered ? "Favorite gift" : "Favorite discovered") + " · +" + gained + " bond"
    : "Bond unchanged";
  const reaction = `<div class="giftReaction ${correct ? "delighted" : ""} ${s.motion ? "reacting" : ""}" role="status">${giftArt(j)}<div><b>${gifts[j][0]}</b><small>${result}</small></div>${icon(correct ? "heart" : "x")}</div>`;
  room(i, correct ? journals[i].thanks : giftVoices[i][1], "", reaction);
  playVoice(i, "gift-received", correct ? "gift-liked" : "gift-disliked");
  if (correct) chime([440, 659, 880, 1319]);
  else chime([330, 247, 196]);
}
// A request is separate from a castle memory. Visiting or sending a gift can
// improve mood without counting as a match played.
const requests = [
  "I’ve mapped a new path through their defenses. Take me into the next fight?",
  "My sword’s sharp. I’d rather test it in the ring than polish it again. Put me in?",
  "I miss tending to the team out there. Can I come along next time?",
  "I’ve spent long enough in the wings. May I have the next entrance?",
  "I’ve been practicing a freeze that lasts a heartbeat longer. Let me try it out there?",
  "The gate can spare me for a while. Shall I carry the shield next match?",
  "I can see the whole arena from this balcony. I’d like to see it from the field again.",
  "I’ve written a new chorus for the team. Can I sing it from the front row next fight?",
  "I’ve been grounded long enough. Give me the next dive, will you?",
  "No deliveries until dusk. Put me on the ridge and I’ll pick out their hardest hitter.",
  "I hear the front line’s taking a beating. Let me stand with them this time.",
  "I traded my shift for the next match. Can I bring my kit?",
];
function considerRequest(party) {
  const round = (s.played = (s.played || 0) + 1);
  if (party.includes(s.request)) {
    delete s.request;
    delete s.audienceAfter;
  }
  if (party.includes(s.promised)) delete s.promised;
  if (s.request != null || s.promised != null || round < (s.requestAfter || 0)) return;
  const waiting = ids
    .filter((i) => s.lv[i] && !isAway(i) && s.friends[i].absent >= 3 && round >= (s.friends[i].askAfter || 0))
    .sort((i, j) => s.friends[j].absent - s.friends[i].absent);
  if (waiting.length) {
    s.request = waiting[0];
    s.requestAfter = round + 3;
  }
}
function requestLink() {
  const id = s.request;
  if (!s.lv[id]) return "";
  return `<button class="encounter callUp" onclick="readRequest()">${face(id)}<span><b>${rarityName(id)} · ${s.friends[id].absent} matches out</b><small>“Can I join your next fight?”</small></span>${icon("chevron-right")}</button>`;
}
// Interrupt only between battles. The request survives dismissal and reload.
let afterAudience;
function audienceDue(resume) {
  if (match || inWar || s.request == null || !s.lv[s.request] ||
      s.played < (s.audienceAfter || 0)) return false;
  readRequest(resume);
  return true;
}
function readRequest(resume) {
  afterAudience = resume;
  const id = s.request;
  if (!s.lv[id] || match || inWar) return;
  const friend = s.friends[id];
  if (s.played >= (s.audienceAfter || 0)) {
    friend.appeals = (friend.appeals || 0) + 1;
    s.audienceAfter = s.played + 2;
    save();
  }
  const swapOptions = s.team.includes(id)
    ? btn("Keep in lineup", "replyRequest(" + id + ",true)")
    : '<small>Who sits out next match?</small><div class="callOptions">' +
      s.team
        .map(
          (other, k) =>
            `<button onclick="replyRequest(${id},true,${k})">${face(other)}${rarityName(other)}</button>`,
        )
        .join("") +
      "</div>";
  panel(
    "Royal audience",
    `<div class="petition" data-fighter="${id}">${face(id)}
      <h2>${rarityName(id)}</h2><small>${friend.absent} matches on the sidelines</small>
      <p>Your Majesty, ${friend.appeals > 1 ? "I’m asking again. What must I do to earn my place?" : "why have you left me out of the fight?"}</p>
      <p class="voice">“${requests[id]}”</p>
      ${s.energy[id] ? swapOptions : btn("Restore stamina", "energyHub()")}
      ${btn("Ask again in two matches", "finishAudience()")}
      ${btn("Stand down for six matches", "replyRequest(" + id + ",false)")}</div>`,
    "audience",
  );
  playVoice(id, "request");
}
function replyRequest(id, accept, slot) {
  if (id !== s.request || match || inWar) return;
  if (accept) {
    if ((inLeague && !s.energy[id]) || !s.lv[id]) return;
    if (!s.team.includes(id)) {
      if (!Number.isInteger(slot) || slot < 0 || slot >= s.team.length) return;
      if (!substitute(slot, id)) return;
    }
    s.promised = id;
  }
  delete s.audienceAfter;
  s.friends[id].askAfter = s.played + 6;
  delete s.request;
  render();
  finishAudience();
  toast(accept ? heroes[id].name + " will join your lineup" : heroes[id].name + " will wait");
}

function finishAudience() {
  const resume = afterAudience;
  afterAudience = null;
  if (!resume) return gameBack();
  closePanel();
  resume();
}
