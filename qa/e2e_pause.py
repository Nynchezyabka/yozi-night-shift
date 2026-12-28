# D-099: «Пауза дневника». While paused, galley and sleep buttons react but write nothing; unpausing restores writing.
import json, re
from playwright.sync_api import sync_playwright, expect

URL = "http://localhost:5173/"
OUT = "/home/user/yozi-night-shift/qa"
r, errors = {}, []

def save(page):
    return json.loads(page.evaluate("localStorage.getItem('yozi-night-shift/save')") or "{}")

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True)
    page = ctx.new_page()
    page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.goto(URL, wait_until="networkidle")
    page.evaluate("localStorage.clear()"); page.reload(wait_until="networkidle")
    page.get_by_role("button", name="Пропустить").click()
    page.get_by_role("button", name="На мостик").click()
    expect(page.get_by_role("heading", name="Бортовой дневник")).to_be_visible()

    page.get_by_role("button", name="Пауза дневника").click()
    expect(page.get_by_text("Пауза включена")).to_be_visible()
    r["paused_flag"] = save(page)["diaryPaused"] is True
    page.get_by_role("button", name=re.compile("Камбуз Дерева")).click()
    page.get_by_role("button", name=re.compile("Что-то тёплое")).click()
    page.wait_for_timeout(200)
    r["paused_no_meal_record"] = len([e for e in save(page)["rhythmEvents"] if e["type"] == "meal"]) == 0
    page.get_by_role("button", name="← На мостик").click()
    page.get_by_role("button", name="Иду спать").click()
    page.wait_for_timeout(200)
    r["paused_no_sleep_record"] = len(save(page)["rhythmEvents"]) == 0
    page.screenshot(path=f"{OUT}/20_diary_paused.png", full_page=True)

    page.get_by_role("button", name="Снять паузу").click()
    expect(page.get_by_role("button", name="Пауза дневника")).to_be_visible()
    r["unpaused_flag"] = save(page)["diaryPaused"] is False
    page.get_by_role("button", name=re.compile("Камбуз Дерева")).click()
    page.get_by_role("button", name=re.compile("Что-то тёплое")).click()
    page.wait_for_timeout(200)
    r["unpaused_meal_recorded"] = len([e for e in save(page)["rhythmEvents"] if e["type"] == "meal"]) == 1
    r["console_errors"] = errors
    browser.close()

print(json.dumps(r, ensure_ascii=False, indent=2))
