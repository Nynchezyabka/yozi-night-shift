import json, re
from playwright.sync_api import sync_playwright, expect

URL = "http://localhost:5173/"
OUT = "/home/user/yozi-night-shift/qa"
r = {}
errors = []

POINTS = {
    "Дрейфующий сад": ["Осмотреть листву у входа", "Осмотреть капли на ветке", "Просканировать корень-компас"],
    "Маяк тишины": ["Осмотреть фонарь на опоре", "Прочитать табличку у двери", "Просканировать камень у пирса"],
    "Спираль из инея": ["Осмотреть цветок в инее", "Записать звук из кристалла", "Записать страницы атласа"],
}

def save(page):
    return json.loads(page.evaluate("localStorage.getItem('yozi-night-shift/save')") or "{}")

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True)
    page = ctx.new_page()
    page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

    page.goto(URL, wait_until="networkidle")
    page.get_by_role("button", name="Пропустить").click()
    page.get_by_role("button", name="На мостик").click()
    expect(page.get_by_role("heading", name="Системы корабля")).to_be_visible()

    # Excursion is now open from the bridge.
    r["excursion_enabled"] = page.get_by_role("button", name=re.compile("Экскурсия")).is_enabled()
    page.get_by_role("button", name=re.compile("Экскурсия")).click()
    expect(page.get_by_text("Сектор: Сектор Мягкой Коры").first).to_be_visible()
    r["map_points_listed"] = all(page.get_by_role("button", name=re.compile(name)).count() > 0 for name in POINTS)
    page.screenshot(path=f"{OUT}/09_map_start.png", full_page=True)

    # Scene objects are hidden until landing.
    page.get_by_role("button", name=re.compile("Дрейфующий сад")).click()
    r["scene_hidden_before_landing"] = page.get_by_text("Сначала высадись на точку").is_visible()
    page.get_by_role("button", name="Высадиться").click()
    expect(page.get_by_role("button", name="Осмотреть листву у входа")).to_be_visible()
    r["scene_visible_after_landing"] = True
    r["visited_saved"] = any("journal-location-loc-drift-garden" == e["id"] for e in save(page)["journalEntries"])

    # First find: reward, artifact chip, journal.
    page.wait_for_timeout(750)
    page.get_by_role("button", name="Осмотреть листву у входа").click()
    expect(page.get_by_text("Прогресс исследований +1")).to_be_visible()
    expect(page.get_by_text("Найдена находка: Светящийся лист")).to_be_visible()
    s = save(page)
    r["artifact_in_inventory"] = "artifact-art-glow-leaf" in s["inventory"]
    r["research_after_first_find"] = s["progress"]["researchPoints"]
    r["found_button_disabled"] = page.get_by_role("button", name=re.compile("Уже найдено: Светящийся лист")).is_disabled()
    page.screenshot(path=f"{OUT}/10_map_found.png", full_page=True)

    # Repeat press on the found object must not pay again.
    page.wait_for_timeout(750)
    r["repeat_press_blocked"] = page.get_by_role("button", name=re.compile("Уже найдено")).count() == 1

    # Collect the rest of the sector through the UI.
    for point, labels in POINTS.items():
        page.get_by_role("button", name=re.compile(point)).click()
        page.get_by_role("button", name="Высадиться").click()
        for label in labels:
            page.wait_for_timeout(750)
            btn = page.get_by_role("button", name=label)
            if btn.count() == 0:  # already found earlier in this run
                continue
            btn.click()
    r["sector_reward_chip_seen"] = page.get_by_text("Прогресс исследований +3").count() > 0

    s = save(page)
    artifacts_found = [i for i in s["inventory"] if i.startswith("artifact-")]
    r["artifacts_found_total"] = len(artifacts_found)
    r["sector_key_held"] = "key-soft-bark" in s["inventory"]
    r["research_after_sector"] = s["progress"]["researchPoints"]
    r["expected_research"] = 9 + 2
    r["journal_sector_entry"] = any(e["id"] == "journal-sector-sector-soft-bark" for e in s["journalEntries"])

    # Journal: artifacts tab, places tab, records tab.
    page.get_by_role("button", name="← На мостик").click()
    page.get_by_role("button", name="Каталог", exact=True).click()
    expect(page.get_by_text("Найдено 9 из 11")).to_be_visible()
    r["journal_shows_all_found"] = True
    page.screenshot(path=f"{OUT}/11_journal_artifacts.png", full_page=True)
    page.get_by_role("button", name="Места").click()
    r["journal_places_count"] = page.locator("li.artifact").count()
    page.get_by_role("button", name="Записи").click()
    r["journal_records_has_sector"] = page.get_by_text("Сектор изучен: Сектор Мягкой Коры").count() > 0

    # Persistence after reload.
    page.reload(wait_until="networkidle")
    expect(page.get_by_role("heading", name="Системы корабля")).to_be_visible()
    s = save(page)
    r["persist_research"] = s["progress"]["researchPoints"]
    r["persist_artifacts"] = len([i for i in s["inventory"] if i.startswith("artifact-")])
    page.get_by_role("button", name=re.compile("Экскурсия")).click()
    r["sector2_open_after_key"] = page.get_by_text("Открыт ключом").count() > 0
    r["sector2_locked_text_gone"] = page.get_by_text("Закрыт.").count() == 0
    overflow = page.evaluate("""() => { const vw = window.innerWidth; const bad = []; document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect(); if (r.right > vw + 1) bad.push((el.tagName + ' ' + (el.className.baseVal ?? el.className) + ' ' + (el.textContent||'').trim().slice(0,40))); }); return bad.slice(0, 8); }""")
    r["overflow_elements"] = overflow
    r["horizontal_overflow_map"] = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    page.screenshot(path=f"{OUT}/12_map_complete.png", full_page=True)

    browser.close()

r["console_errors"] = errors
print(json.dumps(r, ensure_ascii=False, indent=2))
