# Environment — Йози: Ночная смена

VERIFIED: yes

## Installed
| tool | version | why |
|---|---|---|
| Godot Linux x86_64 | 4.8.stable.official.6b1d9928d | ~/.local/bin/godot; версия и импорт проверены |
| Web export templates | 4.8.stable | non-threaded debug/release; Web release export прошёл |
| uv / uvx | 0.14.0 | ~/.local/bin/; изолированные инструменты Python |
| gdtoolkit | 4.8.0 | gdformat --check и gdlint собственных скриптов прошли |
| GUT | 9.6.1 | game/addons/gut; пользователь запустил CLI, 1/1 тест прошёл на Godot 4.8 |
| Godot AI | 4.6.8 | game/addons/godot_ai; MIT; разрешён пользователем, редактор запущен с отключённой телеметрией; соединение пока не проверено |

## Agent integrations
- Godot AI: GODOT_AI_DISABLE_TELEMETRY=1 при запуске редактора; MCP ещё не зарегистрирован и реальный вызов не проверен.
- GDScript LSP: редактор слушает 127.0.0.1:6005 (проверено ss). Godot AI: локальные HTTP 8642 и WebSocket 9500 слушают; лог подтверждает аутентификацию редактора и отключённую телеметрию. Это ещё не реальный MCP-вызов из CLI.
- Дополнительный Godot skill/plugin: не установлен; официальность и совместимость не проверены.
- git-lfs отсутствует; Homebrew отсутствует и не нужен для переносимого движка Linux. Gate полного envcheck остаётся открытым, скрипт не изменялся.

## Commands
RUN: python3 -m http.server 8780 --bind 127.0.0.1 --directory /home/natasha/projects/yozi-night-shift/build/web
TEST: godot --headless --path /home/natasha/projects/yozi-night-shift/game -s addons/gut/gut_cmdln.gd -gdir=res://tests -gexit
BUILD: mkdir -p /home/natasha/projects/yozi-night-shift/build/web && godot --headless --path /home/natasha/projects/yozi-night-shift/game --export-release Web /home/natasha/projects/yozi-night-shift/build/web/index.html
CAPTURE: godot --path /home/natasha/projects/yozi-night-shift/game --resolution 1280x720 --fixed-fps 60 --script res://tools/capture.gd -- --out /home/natasha/projects/yozi-night-shift/.studioigor/captures/hello --duration 2 --every 1
EDITOR: GODOT_AI_DISABLE_TELEMETRY=1 godot --editor --path /home/natasha/projects/yozi-night-shift/game

## Pitfalls
- RUN поднимает локальный сервер, открыть http://localhost:8780/index.html. Перед RUN выполнить BUILD; не запускать второй сервер на том же порту. Browser runtime пока не проверен — HTTP 200 сам по себе не доказывает работу WebGL.
- Пользователь разрешил GUT/Godot AI (DECISIONS #15) и вручную выполнил импорт и GUT через !. Автоматический режим ранее блокировал эти команды; при повторной блокировке не обходить её.
- Native capture: 1280×720, два кадра, ошибок скриптов нет; frame_000.png просмотрен. Фон — прежний концепт с явной подписью, не готовый игровой экран.
- WSL использует Mesa llvmpipe (software), замер короткого capture около 17 fps не является оценкой браузерной производительности.
- В Linux отсутствуют libasound.so.2 и libpulse.so.0; Godot перешёл на dummy audio. Звук НЕ проверен. Предупреждение V-Sync не помешало кадрам.
- Ещё не проверены: browser runtime и ввод в нём, звук, MCP, LSP. Пользователь ещё не подтвердил, что видит работающую сцену.
