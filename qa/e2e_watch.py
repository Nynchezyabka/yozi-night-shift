# Stage 3 (v0.3): 5-day watch. Two earlier days of warm galley stops are seeded in the save, then one press today.
# The crew screen must show the lead role and the opened phrase, with no day counts or scores.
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
    expect(page.get_by_role("heading", name="Системы корабля")).to_be_visible()

    # Seed two earlier local days with warm galley stops (game evidence, as an earlier session would have stored).
    page.evaluate("""() => {
      const k = 'yozi-night-shift/save';
      const s = JSON.parse(localStorage.getItem(k));
      for (let i = 1; i <= 2; i++) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        s.gameDays[key] = { warmStop: true, expedition: false, kinds: ['galley:warm_drink'] };
      }
      localStorage.setItem(k, JSON.stringify(s));
    }""")
    page.reload(wait_until="networkidle")
    r["no_role_before_today"] = save(page)["unlockedRoles"] == []

    page.get_by_role("button", name=re.compile("Камбуз Дерева")).click()
    page.get_by_role("button", name=re.compile("Что-то тёплое")).click()
    page.wait_for_timeout(200)
    page.get_by_role("button", name="← На мостик").click()

    s = save(page)
    r["cook_unlocked_after_three_days"] = "cook_gardener" in s["unlockedRoles"]
    r["bridge_shows_lead"] = page.get_by_text("Кулинар / Садовник").count() >= 1

    page.get_by_role("button", name=re.compile("Экипаж")).click()
    expect(page.get_by_role("heading", name="Роли Тиши")).to_be_visible()
    r["crew_lead_status"] = page.get_by_text("Сейчас ведущая").count() >= 1
    r["crew_phrase_opened"] = page.get_by_text("Чай в кружке — тоже маленький сад.").count() == 1
    body = page.inner_text("body")
    r["no_day_counts_shown"] = re.search(r"\d+\s*(дн|день|дня|дней)", body) is None
    r["no_food_counters_shown"] = re.search(r"\d+\s*(приём|еда|еды|порц|ккал)", body, re.I) is None
    page.screenshot(path=f"{OUT}/21_crew_watch.png", full_page=True)

    overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
    r["horizontal_overflow_crew"] = bool(overflow)
    r["console_errors"] = errors
    browser.close()

print(json.dumps(r, ensure_ascii=False, indent=2))
