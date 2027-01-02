# Assets — Йози: Ночная смена

<!-- Phase 5 (references/assets.md). -->

## Inventory
<!-- one line per asset card (references/assets.md): name · category · style · budget · source · status -->
| asset | category | style | budget | source | status |
|---|---|---|---|---|---|
| A01 · yozi | character | крупный мятный силуэт, ясное лицо | размер уточнить в кадре | собственный 2D, черновик | plan |
| A02 · cabin | environment | деревянная арка, корни, свободный центр | одна комната | собственный 2D, черновик | plan |
| A03 · space window | environment | холодный многослойный космос | один проём | собственный 2D, черновик | plan |
| A04 · sleeping nook | prop | округлая тканевая капсула | один крупный предмет | собственный 2D, черновик | plan |
| A05 · kettle and stove | props | тёплый бытовой остров, читаемые формы | два предмета | собственный 2D, черновик | plan |
| A06 · retro instrument | prop | округлый корпус и крупные ручки | один прибор | собственный 2D, черновик | plan |
| A07 · hud | UI | тёмные тёплые панели, кириллица | макет без готовых правил | собственный 2D, черновик | plan |
| A08 · signal | VFX | редкий голубой акцент и отдельная форма | одна проба | эффекты движка, черновик | plan |
| A09 · cabin ambience and interaction | SFX | тихий бытовой звук; слышимость проверить | объём уточнить | источник не выбран | plan |
| A10 · music | music | настроение и источник не выбраны | объём уточнить | источник не выбран | plan |

## Strategy by category
| category | source (pack / Blender / procedural / generation / user) | why | status |
|---|---|---|---|
| Персонажи, окружение, предметы | собственные 2D-спрайты | единая форма и палитра по art bible | предложение, не утверждено |
| UI и VFX | собственный 2D и средства Godot | читаемость кириллицы и контроль световых акцентов | предложение, не утверждено |
| Звук и музыка | источник не выбран | сначала проверить слышимость и подобрать подход | не утверждено |

## Conventions
Черновик: имена файлов ASCII без пробелов; исходники отдельно от импортируемых PNG; единый размер пикселя и nearest-фильтрация. Разрешение, точки привязки и анимация уточняются в look-dev; 3D и коллизии на этом этапе не требуются.

## Requests to the user
- none

## License registry
| asset / pack | source (URL) | license | author | path | attribution |
|---|---|---|---|---|---|
| GUT 9.6.1 (dev tool) | https://github.com/bitwes/Gut/releases/tag/v9.6.1 | MIT, LICENSE.md включён | bitwes / contributors | game/addons/gut/ | сохранить лицензию; исключён из web export |
| Godot AI 4.6.8 (dev tool) | https://github.com/hi-godot/godot-ai/releases/tag/v4.6.8 | MIT, LICENSE включён | Godot AI contributors | game/addons/godot_ai/ | сохранить лицензию; исключён из web export |
| Galley reference (hello backdrop) | design/concepts/galley-scene.png | существующий концепт проекта; временный внутренний ориентир | источник проекта; права для релиза отдельно проверить | game/assets/galley-reference.png | не новый игровой арт; финальный релиз не утверждён |
