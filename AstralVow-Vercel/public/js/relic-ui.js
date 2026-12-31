// The gold outlines and contrasting facets stay legible at badge size.
const relicCuts = [
  ["M32 4 55 14 51 40 43 51 32 60 21 51 13 40 9 14Z", "M32 4V60L13 40 9 14Z", "M32 14 44 27 32 47 20 27Z"],
  ["M9 52 24 34 15 34 30 20 24 16 55 6 47 36 43 29 30 49 29 41 11 58Z", "M9 52 55 6 24 16 30 20 15 34 24 34Z", "M32 23 45 15 39 28 31 32Z"],
  ["M8 57 17 40 15 29 25 15 52 5 49 21 38 27 47 26 40 36 29 39 34 42 20 45Z", "M8 57 52 5 25 15 15 29 17 40Z", "M23 26 42 13 21 36Z"],
  ["M11 7 46 10 53 24 45 42 20 59 28 40 27 29 15 23Z", "M11 7 46 10 35 24 20 59 28 40 27 29 15 23Z", "M19 13 36 15 31 23 22 20Z"],
  ["M32 58 8 35 6 21 17 12 26 16 34 4 39 17 49 12 58 22 56 35Z", "M32 58 8 35 6 21 17 12 32 30Z", "M32 47 19 31 23 25 32 30 41 25 45 31Z"],
  ["M27 12 32 4 37 12 47 19 51 36 58 45 58 49 6 49 6 45 13 36 17 19Z", "M27 12 32 4 32 49 6 49 6 45 13 36 17 19Z", "M32 18 40 28 32 38 24 28Z M26 53H38L32 60Z"],
];
function relicJewel(id) {
  const [shape, side, cut] = relicCuts[id];
  return `<svg class="relicJewel" style="color:${relics[id].color}" viewBox="0 0 64 64" aria-hidden="true" stroke-linejoin="round">
    <path d="${shape}" fill="currentColor" stroke="#ffe2a1" stroke-width="3"/>
    <path d="${side}" fill="#1b073e" opacity=".45"/>
    <path d="${cut}" fill="#fff" fill-opacity=".64" stroke="#fff9dc" stroke-width="1.6"/>
    <path fill="#fff" d="M12 4 14 11 21 13 14 15 12 22 10 15 3 13 10 11Z"/></svg>`;
}
function relicPrize(id) {
  return relics[id] ? `<span class="relicTag">${relicJewel(id)} +1 ${relics[id].name}</span>` : "";
}
function wornRelic(i) {
  return relics.findIndex((_, id) => relicCount(i, id) > 0);
}
function relicBadge(i) {
  const id = wornRelic(i);
  return id < 0 ? "" : `<span class="relicTag" title="${relics[id].name}" aria-label="${relics[id].name} level ${relicLevel(i, id)}">${relicJewel(id)} Lv ${relicLevel(i, id)}</span>`;
}
function relicLink(i) {
  if (typeof match !== "undefined" && match) return "";
  const id = i == null ? -1 : wornRelic(i);
  const stock = relics.reduce((total, _, k) => total + relicOwned(k), 0);
  return `<button class="relicLink" onclick="openRelics(${i ?? ""})">${id < 0 ? icon("gem") : relicJewel(id)}
    <b>${id < 0 ? "Relics" : relics[id].name}</b>
    <small>${id < 0 ? stock + " available · " + relicProgress() : "Equipped · Lv " + relicLevel(i, id)}</small>${icon("chevron-right")}</button>`;
}

function openRelics(i = s.team[0], selected) {
  if (match) return;
  const active = inWar && war ? me().board : s.team;
  const roster = [...new Set([...active, ...ids.filter((k) => relicUnlocked(k) || wornRelic(k) >= 0)])];
  if (!roster.includes(i)) i = roster[0];
  const worn = wornRelic(i);
  const first = relics.findIndex((_, k) => relicOwned(k) > 0);
  const id = selected ?? relicOwner().relicFocus ?? (worn >= 0 ? worn : Math.max(0, first));
  const item = relics[id];
  const count = relicCount(i, id);
  const level = relicLevel(i, id);
  const rates = item.rates.map((v, k) => k + 1 === (level || 1) ? `<em>${v}</em>` : v);
  const effect = item.description.replace(item.rates.join("/"), rates.join("/"));
  const previous = modal === "relics" ? $("panel").scrollTop : 0;
  const options = roster.map((k) => {
    const gear = wornRelic(k);
    return `<option value="${k}" ${i === k ? "selected" : ""}>${heroes[k].name} · ${gear < 0 ? "Empty" : relics[gear].name + " Lv " + relicLevel(k, gear)}</option>`;
  }).join("");
  const choices = relics.map((r, k) => `<button class="relicChoice" data-blocked="${!!relicRestriction(i,k)}" aria-pressed="${id === k}" style="--gem:${r.color}" onclick="openRelics(${i},${k})">
    ${relicJewel(k)}<span>${r.name}</span><small>${worn === k ? "Lv " + relicLevel(i, k) + " · " : ""}${relicOwned(k)} in bag</small></button>`).join("");
  const blocked = relicRestriction(i,id);
  const action = blocked ? `<small>${blocked}</small>` : worn >= 0 && (worn !== id || !relicUnlocked(i))
    ? `<button class="btn" onclick="changeRelic(${i},${worn},true,${id})">Remove ${relics[worn].name} ×${relicCount(i, worn)}</button>`
    : `${count ? `<button class="btn" onclick="changeRelic(${i},${id},true)">Remove ×${count}</button>` : ""}
       ${level < 3 ? `<button class="btn gold" onclick="changeRelic(${i},${id})" ${relicOwned(id) ? "" : "disabled"}>${count ? "Add copy" : "Equip"}</button>` : ""}`;
  panel("Relics", `<section class="relicCase" data-fighter="${i}">
    <label>${face(i)}<select aria-label="Choose fighter" onchange="openRelics(+this.value)">${options}</select></label>
    <div class="relicShelf">${choices}</div>
    <div class="relicDetail" style="--gem:${item.color}" aria-live="polite">
      <strong>${item.name}</strong>
      <small>${level === 3 ? "Max level" : count ? count + "/" + (count === 1 ? 2 : 6) + " to Lv " + (level + 1) : "Lv 1 preview"}</small>
      <p>${effect}</p>
      <div class="relicActions">${action}</div>
    </div>
    <strong>${relicProgress()}</strong>
    ${!inWar || war.round + (2 - (war.relicMisses || 0)) <= 6 ?
      `<button class="btn" onclick="setRelicFocus(${i},${id})">${relicOwner().relicFocus===id ? "Clear target" : "Target "+item.name}</button>
      <small>After two misses, the next drop is guaranteed. Choose its type here. An earlier random drop resets the count.</small>` : ""}
    <small>Equip one type per fighter. Stack 1, 2 or 6 copies for levels 1, 2 or 3. Removing a relic returns every copy.</small>
    <small>${inWar ? "Crown relics expire at the end of this tournament." : "League relics expire after five matches. Next match " + ((s.relicGames || 0)+1) + "/5."} Base drop chance 35% · No drops in the Cup final.</small>
  </section>`, "relics", () => openRelics(i, id));
  $("panel").scrollTop = previous;
}
function changeRelic(i, id, remove = false, selected = id) {
  if (modal !== "relics" || match) return;
  if (!(remove ? unequipRelic(i, id) : equipRelic(i, id))) return;
  if (inWar && war) paintWar();
  else render();
  openRelics(i, selected);
  chime(remove ? [660, 440] : [440, 660, 990]);
}

function arenaStash(layout) {
  return `<div class="arenaStash stash-${layout}" aria-label="Relic stash">
    <strong>Stash<br><small>${inWar ? "Cup" : ((s.relicGames || 0)+1)+"/5"}</small></strong>${relics.map((r,k)=>{
      const count=relicOwned(k);
      return `<button data-gem="${k}" title="${r.name} · ${r.description}" aria-label="${r.name}, ${count} in stash" ${count?"":"disabled"}>
        ${relicJewel(k)}<b>${count||""}</b></button>`;
    }).join("")}</div>`;
}
function dropReason(id,item) {
  if(!relicUnlocked(id)) return "Unavailable";
  const worn=wornRelic(id);
  if(worn>=0 && worn!==item) return "Already equipped";
  if(relicCount(id,item)>=6) return "Max level";
  return relicRestriction(id,item);
}
function applyArenaRelic(id,item) {
  if ((!inWar && !inLeague) || dropReason(id,item)) return false;
  const m=match;
  if(!m) {
    if(!planTeam().includes(id) && !(inWar && me().tiers[id])) return false;
    if(!equipRelic(id,item)) return false;
    delay=0;
    redrawPlan();
  } else {
    if(!(m.league || m.war) || m.result || m.paused || m.powScene) return false;
    const u=m.fighters.find(f=>!f.side && f.id===id && f.hp>0);
    if(!u || !stackRelic(id,item)) return false;
    const prior=u.gear, gear=arenaRelics(m,u);
    // Never refresh absorbed shields, echo counters or a spent rescue.
    u.shield+=Math.round(u.max*gear.barrier)-Math.round(u.max*prior.barrier);
    gear.hits=prior.hits;
    if(u.rescueSpent) gear.rescue=0;
    u.gear=gear;
    relicNotice(m,u,item);
    const frame=$("live").querySelector(".arenaFrame");
    frame.querySelectorAll(".arenaStash").forEach(tray=>{
      const slot=tray.querySelector('[data-gem="'+item+'"]'), count=relicOwned(item);
      slot.disabled=!count;
      slot.querySelector("b").textContent=count||"";
      slot.setAttribute("aria-label",relics[item].name+", "+count+" in stash");
    });
  }
  chime([466,698,932]);
  toast(heroes[id].name+" · "+relics[item].name+" Lv "+relicLevel(id,item));
  return true;
}
// Pause for a keyboard or tap selection. Dragging still works in real time.
function chooseRelicTarget(item) {
  if (!match || match.paused || match.result || match.powScene || match.trackRelic || !relicOwned(item)) return;
  const choices = match.fighters.filter(f => !f.side && f.hp > 0).map(f => {
    const reason = dropReason(f.id, item);
    return `<button class="btn" ${reason ? "disabled" : ""} onclick="giveBattleRelic(${f.id},${item})">
      ${heroes[f.id].name} · ${reason || (relicCount(f.id, item) ? "Add copy" : "Equip")}</button>`;
  });
  match.paused = true;
  panel(relics[item].name, `<p>${relics[item].description}</p>
    <small>Battle paused · Choose a fighter to use one copy and resume.</small>
    ${choices.join("")}${btn("Cancel and resume", "closePanel()")}`, "battleRelic");
}
function giveBattleRelic(id, item) {
  if (!match?.paused || modal !== "battleRelic") return;
  closePanel();
  if (!applyArenaRelic(id, item)) toast("Relic unavailable");
}
function bindArenaStash(frame) {
  if(!frame) return;
  for(const tray of frame.querySelectorAll(".arenaStash")) {
    let drag=null;
    function move(e) {
      if(!drag || drag.pointer!==e.pointerId) return;
      const {ghost,targets,item}=drag;
      ghost.style.left=e.clientX+"px";
      ghost.style.top=e.clientY+"px";
      let closest=null, distance=Infinity;
      for(const t of targets) {
        const d=Math.hypot(e.clientX-t.x,e.clientY-t.y);
        if(!t.marker.hidden && d<t.radius && d<distance) { closest=t;distance=d; }
      }
      for(const t of targets) t.marker.classList.toggle("aimed",t===closest);
      drag.target=closest;
      drag.hint.textContent=closest ?
        heroes[closest.id].name+" · "+(closest.reason||relics[item].name) :
        relics[item].name+" · Drag to a lit fighter";
    }
    function release(e) {
      if(!drag || e.pointerId!=null && e.pointerId!==drag.pointer) return;
      const {target,targets,ghost,hint,item,m,startX,startY}=drag;
      drag=null;
      window.removeEventListener("blur",release);
      if(m) delete m.trackRelic;
      else draggingFormation=false;
      ghost.remove();
      hint.remove();
      for(const t of targets) t.marker.remove();
      if(e.type!=="pointerup" || m!==match || !tray.isConnected) return;
      if(!target) {
        if(Math.hypot(e.clientX-startX,e.clientY-startY)>8) toast("Drop onto an allied fighter");
        else if(!m) openRelics(planTeam()[0],item);
        else chooseRelicTarget(item);
      } else if(target.reason) toast(target.reason);
      else applyArenaRelic(target.id,item);
    }
    tray.oncontextmenu=e=>e.preventDefault();
    tray.onpointerdown=e=>{
      const b=e.target.closest("[data-gem]");
      if(!b || b.disabled || e.button!==0 || !e.isPrimary || drag || match?.trackRelic || match?.result || match?.paused || match?.powScene) return;
      e.preventDefault();
      tray.setPointerCapture(e.pointerId);
      const item=+b.dataset.gem, targets=[], m=match;
      function target(id,x,y,radius) {
        const marker=document.createElement("div"), reason=dropReason(id,item);
        marker.className="relicAim"+(reason?" denied":"");
        marker.style.cssText=`left:${x}px;top:${y}px;width:${radius*1.7}px`;
        marker.textContent=reason?"×":"+";
        document.body.append(marker);
        targets.push({id,x,y,radius,reason,marker});
      }
      if(m) {
        for(const d of m.actors.values()) if(!d.u.side && d.u.hp>0) {
          target(d.u.id,0,0,Math.max(32,d.z*.57));
          targets.at(-1).actor=d;
        }
        m.trackRelic=()=>{
          if(m.result || m.paused || m.powScene) return release({type:"cancel"});
          const box=m.ctx.canvas.getBoundingClientRect();
          for(const t of targets) {
            const d=t.actor;
            t.marker.hidden=d.u.hp<=0;
            t.x=box.left+d.px;
            t.y=box.top+d.py-.43*d.z;
            t.marker.style.left=t.x+"px";
            t.marker.style.top=t.y+"px";
          }
        };
        m.trackRelic();
      } else {
        draggingFormation=true;
        for(const piece of frame.querySelectorAll(".pieceSlot,[data-reserve]")) {
          const rect=(piece.querySelector(".miniature")||piece).getBoundingClientRect();
          target(+(piece.dataset.id??piece.dataset.reserve),rect.left+rect.width/2,rect.top+rect.height/2,Math.max(24,rect.width*.61));
        }
      }
      const ghost=document.createElement("div"),hint=document.createElement("div");
      ghost.className="gemDrag";
      ghost.innerHTML=relicJewel(item);
      hint.className="relicHint";
      document.body.append(ghost,hint);
      drag={pointer:e.pointerId,startX:e.clientX,startY:e.clientY,item,ghost,hint,targets,m};
      window.addEventListener("blur",release);
      move(e);
    };
    tray.onpointermove=move;
    tray.onpointerup=e=>{move(e);release(e)};
    tray.onpointercancel=tray.onlostpointercapture=release;
    tray.onclick=e=>{
      const b=e.target.closest("[data-gem]");
      if (e.detail || !b || b.disabled) return;
      if (match) chooseRelicTarget(+b.dataset.gem);
      else openRelics(planTeam()[0],+b.dataset.gem);
    };
  }
}
function showArenaDrop(item) {
  const tray=Array.from($("live").querySelectorAll(".arenaStash")).find(el=>el.offsetWidth);
  if(!tray) return;
  const slot=tray.querySelector('[data-gem="'+item+'"]'),box=slot.getBoundingClientRect();
  const gem=document.createElement("div");
  gem.className="gemDrag prizeGem";
  gem.innerHTML=relicJewel(item);
  tray.closest(".arenaFrame").append(gem);
  const x=box.left+box.width/2-innerWidth/2,y=box.top+box.height/2-innerHeight*.43;
  if(s.motion) gem.animate([
    {transform:"translateY(-100px) scale(.3)",opacity:0},
    {transform:"translateY(0) scale(1.5)",opacity:1,offset:.32},
    {transform:"scale(1.2)",offset:.55},
    {transform:`translate(${x}px,${y}px) scale(.5)`}
  ],{duration:950,fill:"forwards"}).onfinish=()=>gem.remove();
  else gem.remove();
  slot.disabled=false;
  slot.querySelector("b").textContent=inLeague && s.relicGames===4 ? 1 : relicOwned(item)+1;
  slot.classList.add("newGem");
  chime([660,880,1320]);
}
const tagGems=[];
function drawRelicTag(c,id,width) {
  const slot=relicInventory().equipped[id];
  if(!slot) return;
  const k=slot.item;
  const paths=tagGems[k]??=relicCuts[k].map(d=>new Path2D(d));
  c.save();
  c.translate(width-2,-14);
  c.fillStyle="#0b1029";
  c.beginPath();c.roundRect(0,0,19,26,4);c.fill();
  c.save();c.translate(1,0);c.scale(.26,.26);
  c.fillStyle=relics[k].color;c.fill(paths[0]);
  c.fillStyle="#12053288";c.fill(paths[1]);
  c.fillStyle="#fff";c.fill(paths[2]);c.restore();
  c.font="10px heavy";c.fillStyle="#fff2b8";
  c.fillText("L"+relicLevel(id,k),9,24);
  c.restore();
}

function sealPanel(earned = 0) {
  const balance = s.battleSeals || 0;
  const available = balance >= sealCost;
  const note = earned === 2 ? "+2 · Captain swap" : earned ? "+1 · Match complete" : "All battle modes";
  const tip = s.sealCaptain == null ? "Finish a match for 1 seal." :
    "Earn 1 per match. Field a different captain than "+heroes[s.sealCaptain].name+" for +1.";
  return `<section class="battleSeals" aria-live="polite">
    <div><b>Battle seals · ${balance}</b><span>${note}</span></div>
    <progress max="${sealCost}" value="${Math.min(balance,sealCost)}" aria-label="Progress toward a prize"></progress>
    <small>${tip}</small>
    <small>${available ? "Spend 5 seals on one reward" : (sealCost-balance)+" more to choose a reward"}</small>
    <div>${sealPrizes.map((p,i)=>`<button ${available ? "" : "disabled"} onclick="claimSeals(this,${i},${balance})">${p.label}</button>`).join("")}</div>
  </section>`;
}
function claimSeals(button,index,balance) {
  if (!button.isConnected || !exchangeSeals(index,balance)) return;
  if (modal === "league") leagueHub();
  else {
    const summary = button.closest(".leagueExtra")?.querySelector("summary");
    if (summary) summary.textContent = "Rewards & relics · " + s.battleSeals + " seals";
    button.closest(".battleSeals").outerHTML = sealPanel();
  }
  toast("+"+sealPrizes[index].label+" · Battle seals");
  chime([523,659,784]);
}
function relicProgress() {
  const owner = relicOwner();
  if (owner.round === 7) return "Final round · No drops";
  const misses = owner.relicMisses || 0;
  const focus = relics[owner.relicFocus]?.name || "Relic";
  if (owner !== s && owner.round + (2 - misses) > 6) return "35% drop chance";
  return misses === 2 ? focus+" guaranteed next" : "Drop within "+(3-misses)+" fights"+(owner.relicFocus != null ? " · Target "+focus : "");
}
function setRelicFocus(i,id) {
  if (match || modal !== "relics" || !relics[id]) return;
  const owner = relicOwner();
  if (owner.relicFocus === id) delete owner.relicFocus;
  else owner.relicFocus=id;
  save();
  openRelics(i,id);
}
