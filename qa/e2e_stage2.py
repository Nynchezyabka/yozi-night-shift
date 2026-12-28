# Stage 2 acceptance (08 v0.3): real events and game actions are separate; several meals per day are kept;
# a sleep record does not come from ending a shift; skipped days create no negative change.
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
    r["bridge_has_rhythm_entry"] = page.get_by_role("button", name="Записи ритма").count() == 1

    # --- Камбуз Дерева: four actions, reward once per shift, each first use journaled ---
    page.get_by_role("button", name=re.compile("Камбуз Дерева")).click()
    expect(page.get_by_role("heading", name="Камбуз Дерева")).to_be_visible()
    r["galley_action_count"] = page.locator("button.recipe").count()
    page.get_by_role("button", name=re.compile("Что-то тёплое")).click()
    expect(page.get_by_text("Прогресс исследований +1")).to_be_visible()
    page.screenshot(path=f"{OUT}/06_galley_reward.png", full_page=True)
    for _ in range(3):
        page.get_by_role("button", name=re.compile("Что-то тёплое")).click()
        page.wait_for_timeout(300)
    s = save(page)
    r["research_after_repeat_galley"] = s["progress"]["researchPoints"]
    r["journal_after_repeat_galley"] = len(s["journalEntries"])
    r["galley_wrote_no_rhythm_record"] = len(s["rhythmEvents"]) == 0
    page.get_by_role("button", name=re.compile("Быстрый перекус")).click()
    page.wait_for_timeout(200)
    r["journal_after_second_item"] = len(save(page)["journalEntries"])
    page.get_by_role("button", name="← На мостик").click()

    # --- Бортовой журнал ритма: several meals + a sleep record; no evaluations ---
    page.get_by_role("button", name="Записи ритма").click()
    expect(page.get_by_role("heading", name="Бортовой журнал ритма")).to_be_visible()
    page.get_by_role("button", name="Еда", exact=True).click()
    page.get_by_role("button", name="Сохранить").click()
    page.wait_for_timeout(200)
    page.get_by_role("button", name="Сохранить").click()
    page.wait_for_timeout(200)
    page.get_by_role("button", name="Сон", exact=True).click()
    page.get_by_label("Начало сна (необязательно)").fill("2026-12-26T22:00")
    page.get_by_label("Конец сна (необязательно)").fill("2026-12-27T06:30")
    page.get_by_role("button", name="Сохранить").click()
    page.wait_for_timeout(200)
    s = save(page)
    r["meal_records_saved"] = len([e for e in s["rhythmEvents"] if e["type"] == "meal"])
    r["sleep_records_saved"] = len([e for e in s["rhythmEvents"] if e["type"] == "sleep"])
    r["radiogram_queued_after_sleep"] = len(s["radiogramQueue"])
    r["shift_unchanged_by_rhythm"] = s["currentShiftId"] == "shift-0001"
    r["no_score_words_in_rhythm"] = page.locator("main, body").first.inner_text().lower().find("оценк") == -1
    page.screenshot(path=f"{OUT}/09_rhythm_journal.png", full_page=True)

    # Edit the first meal, then delete the sleep record.
    page.get_by_role("button", name="Изменить").first.click()
    expect(page.get_by_role("heading", name="Изменить запись")).to_be_visible()
    page.get_by_role("button", name="Отмена").click()
    # Delete only the sleep record we added with the range: it must also drop its radiogram.
    sleep_items = page.locator("li", has_text="Сон ·")
    before_sleep = len(save(page)["radiogramQueue"])
    r["sleep_items_listed"] = sleep_items.count()
    sleep_items.first.get_by_role("button", name="Удалить").click()
    page.get_by_role("button", name="Точно удалить?").click()
    page.wait_for_timeout(200)
    r["radiogram_removed_with_sleep"] = len(save(page)["radiogramQueue"]) == before_sleep - 1
    page.get_by_role("button", name="Сон", exact=True).click()
    page.get_by_label("Начало сна (необязательно)").fill("2026-12-26T22:00")
    page.get_by_label("Конец сна (необязательно)").fill("2026-12-27T06:30")
    page.get_by_role("button", name="Сохранить").click()
    page.wait_for_timeout(200)
    page.get_by_role("button", name="← На мостик").click()

    # --- Утренняя радиограмма ---
    expect(page.get_by_role("heading", name="Утренняя радиограмма")).to_be_visible()
    page.get_by_role("button", name="Прочитать радиограмму").click()
    page.wait_for_timeout(200)
    r["radiogram_read"] = page.get_by_role("status").count() > 0
    r["radiogram_queue_after_read"] = len(save(page)["radiogramQueue"])

    # --- Shift end: star card, no sleep record ---
    page.get_by_role("button", name=re.compile("Вахта")).click()
    page.get_by_role("button", name="Сдать вахту").click()
    page.get_by_role("button", name="Передать вахту").click()
    expect(page.get_by_text("Звёздная карта смены №1")).to_be_visible()
    page.screenshot(path=f"{OUT}/07_watch_star_card.png", full_page=True)
    page.get_by_role("button", name="Закрыть").click()
    s = save(page)
    r["shifts_completed"] = s["progress"]["shiftsCompleted"]
    r["sleep_records_after_shift_end"] = len([e for e in s["rhythmEvents"] if e["type"] == "sleep"])
    page.get_by_role("button", name="← На мостик").click()
    expect(page.get_by_text("Смена №2")).to_be_visible()

    # --- Skipped days: a reload after a long gap changes no progress ---
    before = save(page)["progress"]
    page.evaluate("""() => {
      const s = JSON.parse(localStorage.getItem('yozi-night-shift/save'));
      s.lastSeenAt = '2020-01-01T00:00:00.000Z';
      localStorage.setItem('yozi-night-shift/save', JSON.stringify(s));
    }""")
    page.reload(wait_until="networkidle")
    expect(page.get_by_role("heading", name="Системы корабля")).to_be_visible()
    r["gap_changes_no_progress"] = save(page)["progress"] == before
    r["persisted_research_after_reload"] = save(page)["progress"]["researchPoints"]

    r["horizontal_overflow_galley"] = None
    page.get_by_role("button", name=re.compile("Камбуз Дерева")).click()
    r["horizontal_overflow_galley"] = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    page.get_by_role("button", name="← На мостик").click()
    page.get_by_role("button", name="Записи ритма").click()
    r["horizontal_overflow_rhythm"] = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    page.screenshot(path=f"{OUT}/10_rhythm_mobile.png", full_page=True)

    browser.close()

r["console_errors"] = errors
print(json.dumps(r, ensure_ascii=False, indent=2))
