// Browser transport only. Neither local progression nor replay playback can
// decide an online match. Disabled entirely for static/solo installations.
if (globalThis.ASTRAL_ONLINE === true) globalThis.onlineArena = (() => {
  const labels = {league:"Online League", cup:"Online Cup", story:"Cloud save"};
  let user, mode = "league", team = [0,1,2], generation = 0, poll;
  let pendingWrite, syncTimer, paused = false, syncState = "Local";
  const safe = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const linkKey = "astral-link";
  async function api(path, data, method = data ? "POST" : "GET") {
    const res = await fetch("/api/" + path, {
      method, credentials:"same-origin", cache:"no-store", signal:AbortSignal.timeout(12000),
      ...(data && {headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}),
    });
    const json = await res.json().catch(()=>null);
    if (!res.ok || !json) {
      const error = new Error(json?.error || "Server unavailable");
      error.status = res.status;
      throw error;
    }
    return json;
  }
  function verify(accountId, expected = user.id) {
    if (accountId !== expected) throw Error("Account changed. Reopen the online menu.");
  }
  function homeButtons() {
    return `<button onclick="onlineArena.open('league')">${icon("shield")} League<span class="leagueLP">Online</span></button>
      <button onclick="onlineArena.open('cup')">${icon("trophy")} Tournament<span class="leagueLP">8 players</span></button>
      <button onclick="onlineArena.solo()">${icon("swords")} Solo</button>`;
  }
  function hub() {
    panel("Arena", `<div class="netLobby">${homeButtons()}${btn("Cloud save","onlineArena.open('story')")}</div>`, "netHub", hub);
  }
  function solo() {
    panel("Solo practice", `<div class="netLobby"><small>Story progress · No online LP</small>
      ${btn("League practice","leagueHub()")}${btn("Cup practice","tournamentGate()")}${btn("Quick Duel","openDuel()")}
      ${btn("Story","openCampaign()",true)}${btn("Castle stories","castle()")}</div>`, "solo", solo);
  }
  function active(n) { return n===generation && modal==="online"; }
  function show(body) {
    panel(labels[mode], `<div class="netLobby">${body}<small id="netError" role="alert"></small></div>`, "online", ()=>open(mode));
  }
  function fail(error,n) {
    if (!active(n)) return;
    if (error.status === 401) return login();
    show(`<p>${safe(error.message)}</p>${btn("Reconnect","onlineArena.open()",true)}${btn("Solo practice","onlineArena.solo()")}`);
  }
  function login() {
    user = null;
    show(`<form class="netLogin">
      <label>Username<input name="username" autocomplete="username" pattern="[a-zA-Z0-9_]{3,20}" minlength="3" maxlength="20" placeholder="3–20 letters, numbers or _" required></label>
      <label>Password<input name="password" autocomplete="current-password" type="password" minlength="10" maxlength="128" placeholder="10+ characters" required></label>
      <div><button class="btn gold" value="login">Sign in</button><button class="btn" value="register">Register</button></div></form>
      ${btn("Play solo","onlineArena.solo()")}`);
    const n = generation;
    $("panel").querySelector(".netLogin").onsubmit = async e => {
      e.preventDefault();
      const form = e.currentTarget;
      if (form.inert) return;
      form.inert = true;
      try {
        await api(e.submitter?.value || "login", Object.fromEntries(new FormData(form)));
        if (active(n)) open();
      } catch (error) {
        form.inert = false;
        if (active(n)) $("netError").textContent = error.message;
      }
    };
  }
  function identity() {
    return `<div class="netHead"><b>${safe(user.username)}</b><span>${safe(user.divisionName)} · ${user.lp} LP</span></div>`;
  }
  async function open(tab = mode) {
    if (match || inWar || inLeague || !Object.hasOwn(labels,tab)) return;
    clearTimeout(poll);
    mode = tab;
    const n = ++generation;
    show('<p role="status">Connecting…</p>');
    try {
      const account = await api("me");
      if (!active(n)) return;
      if (storyLink && account.id !== storyLink.id) {
        show(`<p>This tab belongs to another story. Switch to your local guest save first.</p>${btn("Switch to guest","onlineArena.detach()")}`);
        return;
      }
      if (user?.id !== account.id) team = [0,1,2];
      user = account;
      if (mode==="story") return await story(n);
      await refresh(n);
    } catch (e) { fail(e,n); }
  }
  function lineup() {
    const cup = mode==="cup";
    show(`${identity()}
      <small>${cup ? "8 players · 7 rounds · Level 1 · "+user.crowns+" crowns" : `Level ${user.level} · Mastery ${user.mastery} · ${user.wins}/${user.games} wins`}</small>
      <div class="netTeam">${ids.map(id=>{
        const order=team.indexOf(id);
        return `<button aria-pressed="${order>=0}" onclick="onlineArena.select(${id})">${face(id,"",0)}
          ${heroes[id].name}${order>=0?`<b>${order===0?"★":order+1}</b>`:""}</button>`;
      }).join("")}</div>
      <small>Choose 3 fighters · First pick leads ★<br>Server auto-battles · Story upgrades stay in solo.</small>
      <button class="btn gold" onclick="onlineArena.action('queue')" ${team.length===3?"":"disabled"}>Find ${cup?"7 rivals":"rival"} · ${team.length}/3</button>
      <div class="netLinks">${btn("Cloud save","onlineArena.open('story')")}${btn("Sign out","onlineArena.logout()")}</div>`);
  }
  function select(id) {
    if (team.includes(id)) team = team.filter(i=>i!==id);
    else if (team.length<3) team.push(id);
    else { $("netError").textContent="Remove a selected fighter first."; return; }
    lineup();
  }
  async function action(path) {
    const n = ++generation;
    clearTimeout(poll);
    const data = path==="queue" ? {team,mode} : {};
    show('<p role="status">Updating…</p>');
    try {
      await api(path,{accountId:user.id,...data});
      if (active(n)) open();
    } catch (e) { fail(e,n); }
  }
  async function refresh(n,previous) {
    if (!active(n)) return;
    if (document.hidden) {
      poll=setTimeout(()=>refresh(n,previous),2000);
      return;
    }
    try {
      const query = previous?.replay ? "?" + new URLSearchParams({matchId:previous.matchId,round:previous.round}) : "";
      const game = await api("play"+query);
      if (!active(n)) return;
      verify(game.accountId);
      if (game.status==="idle") return lineup();
      mode=game.mode;
      const changed = !previous || previous.matchId!==game.matchId || previous.round!==game.round;
      if (!changed && !game.replay) game.replay=previous.replay;
      if (game.status==="queued") {
        if (previous?.status!=="queued") show(`${identity()}<b role="status">Searching for ${mode==="cup"?"7 players":"a rival"}…</b>
          <small>${game.power} team power · Matching similar LP and strength<br>Keep this screen open while searching.</small>
          ${btn("Cancel search","onlineArena.action('cancel')")}`);
      } else if (game.status==="preparing") {
        if (previous?.status!=="preparing") show("<p>Preparing the arena…</p>");
      } else if (changed || game.status!==previous.status) {
        if (game.status==="finished") {
          const updated = await api("me");
          if (!active(n)) return;
          verify(updated.id);
          user=updated;
        }
        watch(game);
      }
      if (game.status!=="finished") poll=setTimeout(()=>refresh(n,game),2000);
    } catch (error) { fail(error,n); }
  }
  function watch(game) {
    const finished = game.status==="finished";
    const table = game.rounds>1 ? `<ol class="netRanks">${game.standings.map(row=>
      `<li ${row.id===user.id?'aria-current="true"':""}>${safe(row.username)}<span>${row.wins} W</span></li>`).join("")}</ol>` : "";
    const rank = game.standings?.findIndex(row=>row.id===user.id) ?? -1;
    const outcome = game.rounds>1 ? "Cup · #"+(rank+1) : game.won ? "Victory" : "Defeat";
    show(`${identity()}
      <b role="status">${finished ? outcome : "Round "+game.round+"/"+game.rounds} · vs ${safe(game.opponent)}</b>
      <small>${fmt(game.power)} vs ${fmt(game.rivalPower)} power · Rival ${safe(game.rivalDivision)} ${game.rivalLP} LP</small>
      <div id="netStage" role="img" aria-label="Server battle"></div>
      <div class="netLinks"><span id="netClock"></span><button id="netReplay" class="btn" hidden>Replay</button>
      ${finished ? btn("Done","onlineArena.action('dismiss')",true):""}</div>${table}`);
    const stage=$("netStage"), timer=$("netClock"), replayButton=$("netReplay");
    const moving = s.motion && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const {frames,durationMs}=game.replay;
    const portraits=frames[0].units.map(u=>{
      const node=document.createElement("div");
      node.className="netUnit" + (+u.side===game.you?"":" rival");
      node.innerHTML=face(u.id,"",0)+"<i></i>";
      stage.append(node);
      return node;
    });
    function play(offset) {
      replayButton.hidden=true;
      const start=performance.now()-offset;
      let index=0;
      function tick() {
        if (!stage.isConnected) return;
        const t=Math.min(durationMs,performance.now()-start)/1000;
        while(index+1<frames.length && frames[index+1].t<=t) index++;
        const a=frames[index], b=frames[index+1] || a;
        const ratio = moving && b!==a ? (t-a.t)/(b.t-a.t) : 0;
        a.units.forEach((u,i)=>{
          const node=portraits[i], next=b.units[i];
          const x=u.x+(next.x-u.x)*ratio, y=u.y+(next.y-u.y)*ratio;
          node.style.left=(game.you===1?100-x:x)+"%";
          node.style.top=(y/60*100)+"%";
          node.style.opacity=u.hp?1:0.15;
          node.lastElementChild.style.setProperty("--hp",100*u.hp/u.max+"%");
        });
        timer.textContent=Math.ceil(t)+"s";
        if (t*1000<durationMs && index+1<frames.length) requestAnimationFrame(tick);
        else replayButton.hidden=!finished;
      }
      tick();
    }
    replayButton.onclick=()=>play(0);
    play(finished?durationMs:game.elapsedMs);
  }

  // A cloud link is explicit and per tab. Revision checks always use the
  // last accepted version, so stale tabs cannot silently replace newer saves.
  function syncLabel(text) {
    syncState=text;
    if ($("netSync")) $("netSync").textContent=text;
  }
  function saved() {
    if (!storyLink || paused || resettingSave) return;
    syncLabel("Pending");
    // Repeated gameplay saves must not postpone synchronization indefinitely.
    syncTimer ??= setTimeout(flush,2500);
  }
  async function upload(accountId, revision, save) {
    const result=await api("story",{accountId,revision,save},"PUT");
    if (!Number.isInteger(result.revision)) throw Error("Missing revision");
    return result.revision;
  }
  async function flush() {
    syncTimer=null;
    if (!storyLink || paused || resettingSave) return;
    if (pendingWrite) return saved();
    try {
      pendingWrite=upload(storyLink.id,storyLink.revision,s);
      const revision=await pendingWrite;
      if (resettingSave) return;
      storyLink.revision=revision;
      sessionStorage.setItem(linkKey,JSON.stringify(storyLink));
      syncLabel(syncTimer ? "Pending" : "Synced · "+revision);
    } catch (error) {
      paused=error.status===409 || error.status===403 || error.status===401;
      syncLabel(paused?"Sync paused · review saves":"Local · retry on reconnect");
      if (paused) toast("Sync paused · Menu → Cloud save");
    } finally {
      pendingWrite=null;
    }
  }
  async function story(n) {
    if (pendingWrite) await pendingWrite.catch(()=>{});
    if (syncTimer) { clearTimeout(syncTimer); await flush(); }
    const cloud=await api("story");
    if (!active(n)) return;
    verify(cloud.accountId);
    if (storyLink && storyLink.revision!==cloud.revision) {
      paused=true;
      syncLabel("Sync paused · cloud changed");
    }
    function summary(save) {
      return save ? safe(save.teamName || "Coven")+" · "+Number(save.wins || 0)+" wins" : "Empty";
    }
    show(`${identity()}<div class="netStory">
      <b>Here · ${summary(s)}</b><small id="netSync">${syncState}</small>
      <b>Cloud · ${summary(cloud.save)}</b><small>Revision ${cloud.revision}</small></div>
      <small>Choose which story to keep. Linking turns on autosave in this tab. Your guest slot stays separate.</small>
      <button class="btn gold" id="netUpload">Use this story</button>
      ${cloud.save ? '<button class="btn" id="netRestore">Use cloud story</button>' : ""}
      ${storyLink ? btn("Return to guest","onlineArena.detach()") : ""}
      ${btn("Sign out","onlineArena.logout()")}`);
    async function choose(local) {
      const text=local?"Replace the online story with this save?":"Replace this account’s device copy with the cloud story?";
      if (!confirm(text)) return;
      paused=true;
      show("<p>Linking story…</p>");
      try {
        const revision=local ? await upload(user.id,cloud.revision,s) : cloud.revision;
        if (!active(n)) return;
        const save=local ? s : cloud.save;
        if (!Array.isArray(save?.lv) || !Array.isArray(save?.team)) throw Error("Invalid story");
        localStorage.setItem("astral-vow-1:"+user.id,JSON.stringify(save));
        sessionStorage.setItem(linkKey,JSON.stringify({id:user.id,revision}));
        resettingSave=true;
        location.reload();
      } catch(error) { fail(error,n); }
    }
    $("netUpload").onclick=()=>choose(true);
    if (cloud.save) $("netRestore").onclick=()=>choose(false);
  }
  function detach() {
    if (!confirm("Return to guest? Unsynced changes stay on this device.")) return;
    resettingSave=true;
    sessionStorage.removeItem(linkKey);
    location.reload();
  }
  async function logout() {
    if (storyLink && !confirm("Sign out and remove this account’s local story? Unsynced changes will be lost.")) return;
    const n=++generation;
    clearTimeout(syncTimer);
    syncTimer=null;
    try {
      if (pendingWrite) await pendingWrite.catch(()=>{});
      await api("logout",{accountId:user.id});
      sessionStorage.removeItem(linkKey);
      resettingSave=true;
      localStorage.removeItem("astral-vow-1:"+user.id);
      location.reload();
    } catch(error) { fail(error,n); }
  }
  window.addEventListener("online",saved);
  return {homeButtons, hub, solo, open, select, action, saved, logout, detach};
})();
