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

    # Fresh start: skip name, meet, bridge.
    page.goto(URL, wait_until="networkidle")
    page.get_by_role("button", name="Пропустить").click()
    page.get_by_role("button", name="На мостик").click()
    expect(page.get_by_role("heading", name="Системы корабля")).to_be_visible()

    # Holodeck and Excursion availability on the bridge.
    r["bridge_holodeck_enabled"] = page.get_by_role("button", name=re.compile("Голопалуба")).is_enabled()
    r["bridge_excursion_enabled"] = page.get_by_role("button", name=re.compile("Экскурсия")).is_enabled()  # stage 3 opened it

    # --- Replicator ---
    page.get_by_role("button", name=re.compile("Репликатор")).click()
    expect(page.get_by_role("heading", name="Репликатор")).to_be_visible()
    synth = page.get_by_role("button", name="Синтезировать")
    r["synth_disabled_without_recipe"] = synth.is_disabled()
    page.get_by_role("button", name=re.compile("Светлячковые ягоды")).click()
    synth.click()
    expect(page.get_by_text("Прогресс исследований +1")).to_be_visible()
    page.screenshot(path=f"{OUT}/06_replicator_reward.png", full_page=True)
    page.wait_for_timeout(800)  # synth animation window
    page.get_by_role("button", name=re.compile("Светлячковые ягоды")).click()
    synth.click()
    page.wait_for_timeout(800)
    s = save(page)
    r["research_after_repeat_synth"] = s["progress"]["researchPoints"]
    r["journal_after_repeat"] = len(s["journalEntries"])
    r["replicator_reaction_text_shown"] = page.locator("p.rozitta__bubble").inner_text() != ""
    page.get_by_role("button", name="← На мостик").click()

    # --- Recirculation ---
    page.get_by_role("button", name=re.compile("Рециркуляция")).click()
    refill = page.get_by_role("button", name="Пополнить бак")
    refill.click()
    expect(page.get_by_text("Прогресс исследований +1").first).to_be_visible()
    r["refill_disabled_after_use"] = page.get_by_role("button", name="Пополнить бак").is_disabled()
    r["refill_reason_shown"] = page.get_by_text("Бак на эту смену уже пополнен").count() > 0
    page.get_by_role("button", name="← На мостик").click()

    # --- Holodeck ---
    page.get_by_role("button", name=re.compile("Голопалуба")).click()
    page.get_by_role("button", name="Начать перерыв").click()
    timer = page.get_by_role("timer")
    expect(timer).to_be_visible()
    r["holodeck_timer_start"] = timer.inner_text()
    page.wait_for_timeout(1300)
    r["holodeck_timer_ticks"] = timer.inner_text()
    r["holodeck_state_unchanged"] = save(page)["progress"]["researchPoints"] == 2
    page.get_by_role("button", name="Закончить раньше").click()
    expect(page.get_by_text("Перерыв окончен", exact=False)).to_be_visible()
    page.get_by_role("button", name="Вернуться к делам").click()
    page.get_by_role("button", name="← На мостик").click()

    # --- Watch / shift end ---
    page.get_by_role("button", name=re.compile("Вахта")).click()
    page.get_by_role("button", name="Сдать вахту").click()
    page.get_by_role("button", name="Передать вахту").click()
    expect(page.get_by_text("Звёздная карта смены №1")).to_be_visible()
    page.screenshot(path=f"{OUT}/07_watch_star_card.png", full_page=True)
    page.get_by_role("button", name="Закрыть").click()
    s = save(page)
    r["shifts_completed"] = s["progress"]["shiftsCompleted"]
    r["current_shift"] = s["currentShiftId"]
    r["star_card_in_inventory"] = "star-card-0001" in s["inventory"]
    r["research_after_shift"] = s["progress"]["researchPoints"]
    page.get_by_role("button", name="← На мостик").click()
    expect(page.get_by_text("Смена №2")).to_be_visible()

    # Cancel path on the next shift must cost nothing.
    page.get_by_role("button", name=re.compile("Вахта")).click()
    page.get_by_role("button", name="Сдать вахту").click()
    page.get_by_role("button", name="Отмена").click()
    r["cancel_keeps_shift"] = save(page)["progress"]["shiftsCompleted"] == 1

    # Reload: everything persists.
    page.get_by_role("button", name="← На мостик").click()
    page.reload(wait_until="networkidle")
    expect(page.get_by_role("heading", name="Системы корабля")).to_be_visible()
    r["persisted_research_after_reload"] = save(page)["progress"]["researchPoints"]
    r["persisted_shifts_after_reload"] = save(page)["progress"]["shiftsCompleted"]
    r["bridge_shows_research"] = page.get_by_text("Исследовательский прогресс: 4").count() > 0

    r["horizontal_overflow_replicator"] = None
    page.get_by_role("button", name=re.compile("Репликатор")).click()
    r["horizontal_overflow_replicator"] = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    page.screenshot(path=f"{OUT}/08_replicator_mobile.png", full_page=True)

    browser.close()

r["console_errors"] = errors
print(json.dumps(r, ensure_ascii=False, indent=2))
