# Environment — Йози: Ночная смена

VERIFIED: no

## Installed
| tool | version | why |
|---|---|---|
| Godot Linux x86_64 | 4.8.stable.official.6b1d9928d | ~/.local/bin/godot; --version выполнен успешно |
| Web export templates | 4.8.stable | web_nothreads_debug.zip и web_nothreads_release.zip; установка завершилась успешно, экспорт ещё не проверен |
| uv / uvx | переносимый GitHub release; точную версию записать при следующей проверке | ~/.local/bin/; изолированные инструменты Python |
| gdtoolkit | 4.8.0 | gdlint --version выполнен успешно; проверка проекта ещё не запускалась |
| GUT | 9.6.1 | game/addons/gut; скачан, выполнение ещё не разрешено, совместимость с Godot 4.8 не проверена |
| Godot AI | 4.6.8 | game/addons/godot_ai; MIT; скачан, выполнение ещё не разрешено |

## Agent integrations
- Godot AI: плагин указан в game/project.godot, но редактор не запускался; MCP не зарегистрирован и реальный вызов не проверен.
- GDScript LSP: предоставляется редактором, сейчас не запущен.
- Дополнительный Godot skill/plugin: не установлен; официальность и совместимость не проверены.
- git-lfs отсутствует; Homebrew отсутствует и не нужен для переносимого движка Linux. Gate envcheck остаётся открытым, скрипт не изменялся.

## Commands
RUN: pending — сначала разрешение на выполнение внешних дополнений и реальная проверка
TEST: pending — GUT установлен, запуск заблокирован автоматическим режимом
BUILD: pending — Web preset подготовлен, экспорт не запускался
CAPTURE: pending — game/tools/capture.gd скопирован из шаблона, кадры ещё не получены
EDITOR: pending — редактор с Godot AI ещё не запускался

## Pitfalls
- Автоматический режим заблокировал первый запуск Godot import + GUT из-за выполнения скачанных дополнений. Не повторять обходным способом; дождаться явного разрешения пользователя на GUT и Godot AI.
- Следующая проверка после разрешения: `godot --headless --path game --import`, затем `godot --headless --path game -s addons/gut/gut_cmdln.gd -gdir=res://tests -gexit`.
- Новый проект в game/; прежняя веб-реализация не менялась. Фон hello — прежний концепт с явной подписью, не готовый игровой экран.
- Ещё не проверены: графический вывод WSL, импорт, GUT, lint/format, web export, browser runtime, capture, MCP и LSP. Пользователь ещё не видел работающий Godot-проект.
