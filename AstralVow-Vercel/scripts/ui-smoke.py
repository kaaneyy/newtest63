"""Run against a local public/ server using Python Playwright and Chromium."""
import re
from shutil import which
from sys import argv
from playwright.sync_api import sync_playwright


def check_keyboard(page):
    page.keyboard.press("Escape")
    menu = page.locator('#nav button[onclick="moreMenu()"]')
    menu.focus()
    page.keyboard.press("Enter")
    assert page.locator("header").evaluate("el => el.inert")
    assert page.evaluate("document.activeElement.id") == "panel"
    page.keyboard.press("Shift+Tab")
    assert page.evaluate("document.activeElement.textContent.trim()") == "Settings"
    page.keyboard.press("Tab")
    assert page.locator(".returnBtn:focus").count()
    page.locator('#panel button[onclick="settings()"]').click()
    page.locator('[aria-label="Motion"]').click()
    assert page.locator('[aria-label="Motion"]:focus').count()
    page.keyboard.press("Escape")
    assert page.locator('#panel button[onclick="settings()"]:focus').count()
    page.keyboard.press("Escape")
    assert menu.evaluate("el => el === document.activeElement && !el.closest('[inert]')")


def check_sheets(page):
    for size in [(320, 568), (740, 360), (1280, 800)]:
        page.set_viewport_size(dict(zip(("width", "height"), size)))
        for action in ("welcome", "moreMenu", "settings", "guide", "leagueHub", "training",
                       "team", "castle", "market", "summon", "openVault", "openDaily",
                       "openRelics", "ranks", "energyHub", "royalCouncil"):
            page.evaluate(f"closePanel(); {action}()")
            panel = page.locator("#panel")
            assert panel.is_visible(), (size, action)
            copy = panel.evaluate("""el => [el.textContent, ...Array.from(
                el.querySelectorAll("[aria-label],[title]"),
                node => [node.getAttribute("aria-label"), node.title].join(" ")
            )].join(" ")""")
            assert not re.search(r"\b(odds|chances?|probability|drop rates?)\b", copy, re.I), action
            errors = panel.evaluate("""el => {
              const {left,right} = el.getBoundingClientRect();
              return [...el.querySelectorAll("button,input,select,summary")].filter(b => {
                if (!b.checkVisibility() || b.closest("[hidden]")) return false;
                const r = b.getBoundingClientRect();
                return r.width && (r.left < left - 1 || r.right > right + 1);
              }).map(b => b.outerHTML.slice(0,100));
            }""")
            assert not errors, (size, action, errors)
        print("Checked panels at", size)


def check_archive(page):
    page.set_viewport_size({"width": 320, "height": 568})
    page.evaluate("closePanel(); openVault()")
    before = page.evaluate("s.friends.map(f => f.readVault)")
    page.locator(".plateAlbum button").first.click()
    for index in range(4):
        page.locator(".plateView nav button").nth(index).click()
        page.locator(".plateView figure img").evaluate("img => img.decode()")
        assert page.locator("#panel").evaluate("el => el.scrollWidth <= el.clientWidth")
        assert page.locator(".plateView details").count() >= 3
    page.keyboard.press("Escape")
    assert page.locator(".plateAlbum").is_visible()
    assert page.evaluate("s.friends.map(f => f.readVault)") == before


def check_summons(page):
    page.set_viewport_size({"width": 360, "height": 760})
    page.evaluate("closePanel(); welcome(1)")
    page.locator(".practicePair button").first.click()
    page.locator('[onclick="welcome(2)"]').click()
    gems = page.evaluate("s.gems")
    page.locator('button[onclick="guideSummon()"]').click()
    assert page.locator("#guideReward").is_visible()
    assert page.evaluate("!dailyReady() && !s.pendingPack") and page.evaluate("s.gems - s.summons.history.filter(c=>c.crystal).length") == gems
    page.evaluate("closePanel(); team()")
    missing = page.locator(".missingFighters button").first
    missing.click()
    page.locator('[onclick="previewFinishes()"]').click()
    assert page.locator(".finishGallery figure").count() == 6
    page.keyboard.press("Escape")
    assert page.locator("#dailyPull").is_disabled()
    page.evaluate("s.gold = 1800")
    page.locator(".sleeveLink").click()
    page.locator(".sleeveChoices button").nth(1).click()
    page.locator(".sleeveShowcase button").click()
    assert page.evaluate("s.gold === 0 && s.sleeves.active === 'harbor'")
    page.keyboard.press("Escape")
    # Open one ×10 pack, reload mid-reveal, and verify no second settlement.
    page.evaluate("""s.gems = 1600; save(); summon();
        let drawIndex=0;
        rollFinish=()=>0;
        rollCard=()=>++drawIndex===11 ? {id:1,tier:2} : {id:0,tier:1}""")
    page.locator('.drawButtons button[onclick="pull(10)"]').click()
    page.locator("#ripSeal").click()
    page.locator(".stacked").first.wait_for()
    assert 2 <= page.locator('[data-sleeve="harbor"].cardBack').count() < 11
    page.locator("#pauseHighlights").check()
    page.locator(".flipCard").first.click()
    page.wait_for_function("s.pendingPack.opened.length === 1")
    before = page.evaluate("[s.gems, s.shards, s.summons, s.lv, s.ultraCopies]")
    assert before[0] == sum(bool(card.get("crystal")) for card in before[2]["history"][:11])
    page.reload()
    page.evaluate("summon()")
    assert page.locator(".flipCard.turned").count() == 1
    assert page.locator("#pauseHighlights").is_checked()
    page.locator("#turnAll").click()
    page.locator("#packDone").wait_for()
    page.locator(".packHighlights button").first.click()
    assert sum(map(int, page.locator(".packSummary b").all_text_contents())) == 11
    assert page.evaluate("[s.gems, s.shards, s.summons, s.lv, s.ultraCopies]") == before
    page.locator("#packDone").click()
    page.locator(".collectionGoals .earned").first.click()
    page.locator(".ledgerChoices button").first.click()
    assert page.evaluate("Object.values(s.ledger).some(n => n > 0)")


def check_rewards(page):
    page.set_viewport_size({"width": 320, "height": 568})
    page.evaluate("closePanel(); s.battleSeals = 15; openDaily()")
    start = page.evaluate("s.gems")
    for n in range(3):
        page.locator(".battleChest summary").click()
        assert page.locator("#panel").evaluate("el => el.scrollWidth <= el.clientWidth")
        assert page.locator(".battleChest.gilded").count() == int(n == 2)
        page.locator(".chestChoices button").nth(1).click()
    assert page.evaluate("s.gems") == start + 96
    page.locator(".swapChoices summary").click()
    page.locator(".swapChoices button").first.click()
    page.reload()
    assert page.evaluate("s.jobs.swapped && !s.battleSeals && s.chests.claimed === 3")
    page.set_viewport_size({"width": 360, "height": 760})


def check_pip(page):
    page.set_viewport_size({"width": 320, "height": 568})
    page.evaluate("closePanel(); enterLeague(); start(); finish(true)")
    page.wait_for_function("!!match", timeout=15000)
    page.evaluate("finish(false)")
    page.mouse.click(1, 1)
    page.keyboard.press("Escape")
    assert page.locator("#pipStop button").count() == 2
    page.locator("#pipStop button").last.click()
    page.evaluate("""s.league.division=divisions.findIndex(d=>d.name==="Iron I");
                     s.league.lp=99; enterLeague(); start(); finish(true)""")
    assert page.locator("#pipTitle").inner_text() == "Promotion blocked"
    page.locator("#pipStop button").first.click()
    assert page.evaluate("s.ground.lessons.length") == 1
    page.evaluate("closePanel(); s.crownEntries={date:summonDay(),used:2}; tournamentGate()")
    assert "No more tournaments" in page.locator("#pipNote").inner_text()


def check_relics(page):
    page.evaluate("closePanel(); relicInventory().bag[0] = 1; enterLeague(); start()")
    gem = page.locator('#live [data-gem="0"]:visible').first
    gem.press("Enter")
    assert page.evaluate('match.paused && modal === "battleRelic"')
    page.keyboard.press("Escape")
    assert page.evaluate("!match.paused && relicOwned(0) === 1")
    gem.click()
    page.locator('#panel button[onclick="giveBattleRelic(0,0)"]').click()
    assert page.evaluate("!match.paused && relicOwned(0) === 0 && relicCount(0,0) === 1")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    page = browser.new_page(reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(argv[1] if len(argv) > 1 else "http://127.0.0.1:8011/")
    check_keyboard(page)
    check_sheets(page)
    check_archive(page)
    check_summons(page)
    check_rewards(page)
    check_relics(page)
    page.evaluate("localStorage.removeItem('astral-vow-1')")
    page.reload()
    check_pip(page)
    assert not errors, errors
    browser.close()
