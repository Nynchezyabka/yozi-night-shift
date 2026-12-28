import json, sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:5173/"
OUT = "/home/user/yozi-night-shift/qa"
results = {}
errors = []

with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=1)
    page = ctx.new_page()
    page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))

    page.goto(URL, wait_until="networkidle")
    page.get_by_text("Дальше").wait_for(timeout=15000)
    results["intro_name_step"] = page.get_by_text("Дальше").is_visible()
    page.screenshot(path=f"{OUT}/01_intro_name.png", full_page=True)

    page.get_by_label("Имя", exact=False).fill("  Лиса  ")
    page.get_by_text("Дальше").click()
    page.get_by_text("На мостик").wait_for(timeout=5000)
    results["meet_step_reached"] = True
    page.screenshot(path=f"{OUT}/02_intro_meet.png", full_page=True)

    page.get_by_text("На мостик").click()
    page.get_by_role("heading", name="Системы корабля").wait_for(timeout=5000)
    results["bridge_reached"] = True
    results["bridge_has_nav"] = page.get_by_role("navigation", name="Основная навигация").is_visible()
    locked = page.locator("button.system:disabled").count()
    results["locked_system_buttons"] = locked
    results["journal_nav_enabled"] = page.get_by_role("button", name="Каталог").is_enabled()  # stage 3 opened it
    page.screenshot(path=f"{OUT}/03_bridge.png", full_page=True)
    overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    results["horizontal_overflow_on_390"] = overflow

    saved = page.evaluate("localStorage.getItem('yozi-night-shift/save')")
    state = json.loads(saved) if saved else {}
    results["saved_name"] = state.get("displayName")
    results["saved_onboarding"] = state.get("progress", {}).get("onboardingStep")

    # Reload: progress must survive.
    page.reload(wait_until="networkidle")
    page.get_by_role("heading", name="Системы корабля").wait_for(timeout=5000)
    results["persists_after_reload"] = True

    # Crew navigation.
    page.get_by_role("button", name="Экипаж", exact=True).click()
    page.get_by_role("heading", name="Экипаж").wait_for(timeout=5000)
    results["crew_screen_has_starter"] = page.get_by_text("Тиша").first.is_visible()
    page.screenshot(path=f"{OUT}/04_crew.png", full_page=True)

    # Reduced motion should not break layout.
    ctx2 = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    p2 = ctx2.new_page()
    p2.goto(URL, wait_until="networkidle")
    results["reduced_motion_loads"] = p2.get_by_text("Дальше").is_visible()
    ctx2.close()

    # Corrupt save → backup + recovered notice, no crash.
    ctx3 = browser.new_context(viewport={"width": 390, "height": 844})
    p3 = ctx3.new_page()
    p3.goto(URL, wait_until="networkidle")
    p3.evaluate("localStorage.setItem('yozi-night-shift/save', '{broken')")
    p3.reload(wait_until="networkidle")
    p3.get_by_text("Дальше").wait_for(timeout=5000)
    results["corrupt_save_notice_shown"] = p3.get_by_text("Архив не читался", exact=False).is_visible()
    keys = p3.evaluate("Object.keys(localStorage)")
    results["corrupt_save_backed_up"] = any(k.startswith("yozi-night-shift/backup/") for k in keys)
    p3.screenshot(path=f"{OUT}/05_corrupt_notice.png", full_page=True)
    ctx3.close()

    browser.close()

results["console_errors"] = errors
print(json.dumps(results, ensure_ascii=False, indent=2))
