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
    check_relics(page)
    assert not errors, errors
    browser.close()
