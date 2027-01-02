"""Exercise an installed demo in a disposable browser, including actual offline reloads."""
from pathlib import Path
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright

url = argv[1] if len(argv) > 1 else "http://127.0.0.1:8314/"
captures = Path(argv[2]) if len(argv) > 2 else None
if captures:
    captures.mkdir(exist_ok=True, parents=True)


def opening(page):
    # Use a real fresh save first. Resizing must preserve the current slide.
    assert page.evaluate("modal==='prologue' && s.team.join(',')==='0,1'")
    page.evaluate("""async () => {
      const art = new Image();
      art.src = "assets/archive/arrival.webp";
      await art.decode();
    }""")
    for i in range(4):
        for w, h in [(320,568), (375,812), (740,360), (1024,768), (1280,720), (1920,1080)]:
            page.set_viewport_size({"width":w,"height":h})
            assert page.evaluate("""() => {
              const sheet=$("panel");
              const r=sheet.getBoundingClientRect();
              const next=$("arrivalNext").getBoundingClientRect();
              return sheet.scrollWidth<=sheet.clientWidth+1 && next.bottom<=r.bottom+1 &&
                document.elementFromPoint(next.x+10,next.y+10)?.closest("button")===$("arrivalNext");
            }"""), (i,w,h,page.evaluate("[$('panel').scrollHeight,$('panel').clientHeight]"))
            if captures and w in [320,740,1920]:
                page.wait_for_timeout(480)
                page.screenshot(path=str(captures/f"opening-{w}-{i}.jpg"),quality=93)
        assert page.locator(".arrival h3").inner_text().strip().lower() == ("kaia" if i%2==0 else "lyra")
        if i==1:
            page.get_by_label("Previous scene").click()
            assert "1 / 4" in page.locator(".arrivalChapter").inner_text()
            page.locator("#arrivalNext").click()
        page.locator("#arrivalNext").click()
    assert page.evaluate("modal==='guide0' && dailyReady() && !s.summons?.history?.length")
    page.fill("#covenName","Dawn Watch")
    page.locator(".lessonName button").click()
    page.locator(".practicePair button").first.click()
    page.locator('[onclick="welcome(2)"]').click()
    page.locator('[onclick="guideSummon()"]').click()
    assert page.locator("#guideReward").is_visible()
    page.evaluate("closePanel();settings()")
    page.locator('button[onclick="prologue(0,true)"]').click()
    page.get_by_label("Skip prologue").click()
    assert page.evaluate("modal==='settings'")


def offline(page):
    page.wait_for_function("navigator.serviceWorker.controller && demoStatus.includes('ready')",timeout=120000)
    page.context.set_offline(True)
    page.reload()
    page.wait_for_function("artReady")
    assert page.evaluate("""!modal && !globalThis.onlineArena && ASTRAL_ONLINE===false &&
        ASTRAL_DEMO && s.teamName==="Dawn Watch" && !dailyReady() && s.summons.history.length===1""")
    print("Cached assets",page.evaluate("""async () => {
      const keys=await caches.keys();
      const cache=await caches.open(keys.find(k=>k.startsWith("astral-vow-public-")));
      const files=await cache.keys();
      const paths=files.map(r=>new URL(r.url).pathname);
      const ctx=new AudioContext();
      const clips=paths.filter(p=>p.endsWith(".mp3"));
      for(const path of clips) {
        const res=await fetch(path);
        const buffer=await ctx.decodeAudioData(await res.arrayBuffer());
        if(!buffer.duration) throw Error(path);
      }
      await ctx.close();
      return [paths.length,clips.length];
    }"""))
    page.evaluate("openWhispers()")
    page.wait_for_function("!!whisperBook")
    page.evaluate("closePanel();settings()")
    page.locator("#arena-3d").click()
    page.evaluate("closePanel();openCampaign();readChapter(0);playChapter(0)")
    page.wait_for_function("match?.in3D && match.t>.25",timeout=20000)
    page.evaluate("Promise.all(Object.values(arenaRigs).map(r=>r.load()))")
    page.keyboard.press("Escape")
    assert page.evaluate("match.paused")
    page.keyboard.press("Escape")
    assert page.evaluate("!match.paused")
    page.reload()
    page.wait_for_function("artReady")
    assert page.evaluate("!modal && s.arenaView==='3d' && s.summons.history.length===1")


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which("chromium"),args=["--enable-unsafe-swiftshader"])
    page=browser.new_page()
    page.set_default_timeout(12000)
    errors=[]
    page.on("pageerror",lambda err: errors.append(str(err)))
    page.on("requestfailed",lambda req: errors.append(req.url) if req.failure!="net::ERR_ABORTED" else None)
    page.on("response",lambda res: errors.append(res.url) if res.status>=400 else None)
    page.on("request",lambda req: errors.append(req.url) if "/api/" in req.url else None)
    page.goto(url)
    opening(page)
    offline(page)
    assert not errors,errors
    browser.close()
    print("Fresh save, four scenes, replay, tutorial, offline media, 3D and reload passed.")
