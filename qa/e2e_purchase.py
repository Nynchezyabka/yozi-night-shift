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

    # Collect the first sector through the UI (same route as stage 3).
    page.get_by_role("button", name=re.compile("Экскурсия")).click()
    for point, labels in POINTS.items():
        page.get_by_role("button", name=re.compile(point)).click()
        page.get_by_role("button", name="Высадиться").click()
        for label in labels:
            page.wait_for_timeout(750)
            btn = page.get_by_role("button", name=label)
            if btn.count() == 0:
                continue
            btn.click()

    s = save(page)
    r["research_before_purchase"] = s["progress"]["researchPoints"]
    r["key_held"] = "key-soft-bark" in s["inventory"]

    # Purchase panel on the map: three directions, one choice.
    expect(page.get_by_text("Покупка после сектора")).to_be_visible()
    r["purchase_panel_visible"] = True
    page.screenshot(path=f"{OUT}/13_purchase_panel.png", full_page=True)
    page.get_by_role("button", name="Отсек: читальная ниша").click()
    page.wait_for_timeout(900)

    s = save(page)
    r["research_after_purchase"] = s["progress"]["researchPoints"]
    r["purchase_recorded"] = any(a["idempotencyKey"] == "purchase:sector-soft-bark" for a in s["completedActions"])
    r["ship_feature_unlocked"] = "ship-reading-nook" in s["unlockedShipFeatures"]
    r["panel_gone_after_buy"] = page.get_by_text("Покупка после сектора").count() == 0

    # Bridge shows the bought item.
    page.get_by_role("button", name="← На мостик").click()
    r["bridge_shows_bought"] = page.get_by_text("Отсек: читальная ниша").count() > 0

    # Sleep and wake: the morning radiogram gives the beacon.
    page.get_by_role("button", name="Иду спать").click()
    page.wait_for_timeout(300)
    page.get_by_role("button", name="Доброе утро").click()
    page.wait_for_timeout(300)
    page.get_by_role("button", name="Прочитать радиограмму").click()
    page.wait_for_timeout(300)
    text = page.get_by_text(re.compile("42[.,]7")).count() > 0 and page.get_by_text(re.compile("118[.,]3")).count() > 0
    r["radiogram_has_coordinates"] = text
    page.screenshot(path=f"{OUT}/14_beacon_radiogram.png", full_page=True)

    s = save(page)
    r["beacon_sector_unlocked"] = "sector-second-orbit" in s["unlockedSectors"]

    # Beacon route appears on the map (bridge → Экскурсия).
    page.get_by_role("button", name=re.compile("Экскурсия")).click()
    r["beacon_route_visible"] = page.get_by_role("button", name=re.compile("Маяк второй орбиты")).count() > 0
    page.screenshot(path=f"{OUT}/15_map_beacon.png", full_page=True)

    # Beacon sector is playable: land, find both artifacts, catalog counts them.
    page.get_by_role("button", name=re.compile("Маяк второй орбиты")).first.click()
    page.get_by_role("button", name=re.compile(r"^1\. Маяк второй орбиты")).click()
    page.get_by_role("button", name="Высадиться").click()
    page.wait_for_timeout(750)
    page.get_by_role("button", name="Послушать сигнал маяка").click()
    page.wait_for_timeout(750)
    page.get_by_role("button", name="Проверить панель маяка").click()
    page.wait_for_timeout(900)
    s = save(page)
    r["beacon_artifacts_found"] = "artifact-art-orbit-chime" in s["inventory"] and "artifact-art-orbit-chart" in s["inventory"]
    page.get_by_role("button", name="← На мостик").click()
    page.get_by_role("button", name="Каталог", exact=True).click()
    r["catalog_all_found"] = page.get_by_text("Найдено 11 из 11").count() > 0
    page.screenshot(path=f"{OUT}/16_catalog_beacon.png", full_page=True)

    browser.close()

r["console_errors"] = errors
print(json.dumps(r, ensure_ascii=False, indent=2))
