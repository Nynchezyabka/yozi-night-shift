# Stage 2 (ред. 4): one warm screen. Камбуз presses write diary records; «Иду спать» / «Доброе утро»
# open and close a sleep by taps; the radiogram comes after the morning tap; food and sleep give no research points.
import json, re
from playwright.sync_api import sync_playwright, expect

URL = "http://localhost:5173/"
OUT = "/home/user/yozi-night-shift/qa"
r = {}
errors = []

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
    r["no_separate_rhythm_screen"] = page.get_by_role("button", name="Записи ритма").count() == 0
    r["diary_on_bridge"] = page.get_by_role("heading", name="Бортовой дневник").count() == 1

    # --- Камбуз: presses are diary records, no research ---
    base_research = save(page)["progress"]["researchPoints"]
    page.get_by_role("button", name=re.compile("Камбуз Дерева")).click()
    expect(page.get_by_role("heading", name="Камбуз Дерева")).to_be_visible()
    r["galley_buttons"] = page.locator("button.recipe").count()
    page.get_by_role("button", name=re.compile("Что-то тёплое")).click()
    page.wait_for_timeout(200)
    page.get_by_role("button", name=re.compile("Перекус")).click()
    page.wait_for_timeout(200)
    page.get_by_role("button", name=re.compile("Сытная еда")).click()
    page.wait_for_timeout(200)
    page.screenshot(path=f"{OUT}/06_galley_press.png", full_page=True)
    s = save(page)
    r["meal_records_after_three_presses"] = len([e for e in s["rhythmEvents"] if e["type"] == "meal"])
    r["research_unchanged_by_food"] = s["progress"]["researchPoints"] == base_research
    page.get_by_role("button", name="← На мостик").click()

    # --- Sleep by taps ---
    page.get_by_role("button", name="Иду спать").click()
    page.wait_for_timeout(200)
    r["sleep_open_after_tap"] = len([e for e in save(page)["rhythmEvents"] if e["type"] == "sleep" and e.get("startAt") and not e.get("endAt")])
    r["tisha_asleep_class"] = page.locator(".yozi--asleep").count() > 0
    r["radiogram_queue_before_morning"] = len(save(page)["radiogramQueue"])
    page.screenshot(path=f"{OUT}/11_bridge_asleep.png", full_page=True)
    page.get_by_role("button", name="Доброе утро").click()
    page.wait_for_timeout(200)
    s = save(page)
    r["sleep_closed_after_morning"] = len([e for e in s["rhythmEvents"] if e["type"] == "sleep" and e.get("endAt")])
    r["radiogram_queued_after_morning"] = len(s["radiogramQueue"])
    r["tisha_awake_again"] = page.locator(".yozi--asleep").count() == 0

    # --- Radiogram after the morning ---
    expect(page.get_by_role("heading", name="Утренняя радиограмма")).to_be_visible()
    page.get_by_role("button", name="Прочитать радиограмму").click()
    page.wait_for_timeout(200)
    r["radiogram_read"] = page.get_by_role("status").count() > 0
    r["radiogram_queue_after_read"] = len(save(page)["radiogramQueue"])

    # --- Backfill from the diary, cancelled ---
    page.get_by_role("button", name="Добавить пропущенное").click()
    r["backfill_form_open"] = page.get_by_role("button", name="Сохранить").count() == 1
    page.get_by_role("button", name="Отмена").click()
    r["backfill_form_closed"] = page.get_by_role("button", name="Сохранить").count() == 0

    # --- Shift end: research from the shift only; no sleep record from ending the shift ---
    sleeps_before_shift = len([e for e in save(page)["rhythmEvents"] if e["type"] == "sleep"])
    page.get_by_role("button", name=re.compile("Смена")).click()
    page.get_by_role("button", name="Завершить смену").click()
    page.get_by_role("button", name="Завершить смену").click()
    expect(page.get_by_text("Звёздная карта смены №1")).to_be_visible()
    page.screenshot(path=f"{OUT}/07_watch_star_card.png", full_page=True)
    page.get_by_role("button", name="Закрыть").click()
    s = save(page)
    r["shifts_completed"] = s["progress"]["shiftsCompleted"]
    r["sleep_records_unchanged_by_shift"] = len([e for e in s["rhythmEvents"] if e["type"] == "sleep"]) == sleeps_before_shift
    page.get_by_role("button", name="← На мостик").click()

    # --- Reload keeps everything ---
    page.reload(wait_until="networkidle")
    expect(page.get_by_role("heading", name="Системы корабля")).to_be_visible()
    s = save(page)
    r["persisted_meals"] = len([e for e in s["rhythmEvents"] if e["type"] == "meal"])
    r["persisted_sleeps"] = len([e for e in s["rhythmEvents"] if e["type"] == "sleep"])
    page.screenshot(path=f"{OUT}/09_bridge_diary.png", full_page=True)

    r["horizontal_overflow_bridge"] = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    page.get_by_role("button", name=re.compile("Камбуз Дерева")).click()
    r["horizontal_overflow_galley"] = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    page.get_by_role("button", name="← На мостик").click()

    browser.close()

r["console_errors"] = errors
print(json.dumps(r, ensure_ascii=False, indent=2))
