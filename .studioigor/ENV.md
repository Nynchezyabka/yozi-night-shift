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
| Godot AI | 4.6.8 | редактор и MCP подключены, реальный вызов проверен; телеметрия отключена |
| Git LFS | 3.8.1 | установлен пользователем в ~/.local/bin, настроен локально для репозитория |

## Agent integrations
- Godot AI: редактор запущен с GODOT_AI_DISABLE_TELEMETRY=1, MCP зарегистрирован локально с --disable-telemetry; `claude mcp list` показывает Connected, реальный вызов `scene_get_hierarchy` вернул 7 узлов без ошибки. Инструменты в текущей CLI-сессии могут потребовать переподключения.
- GDScript LSP: редактор слушает 127.0.0.1:6005 (проверено ss). Godot AI слушает локальные HTTP 8642 и WebSocket 9500; лог подтверждает аутентификацию редактора и отключённую телеметрию.
- Дополнительный Godot skill/plugin: не установлен; официальность и совместимость не проверены.
- Git LFS 3.8.1 установлен и проверен. Homebrew отсутствует и не нужен для переносимого движка Linux; envcheck ошибочно требует brew и ищет шаблоны в macOS-пути. Linux web templates фактически установлены в ~/.local/share/godot/export_templates/4.8.stable и проверены экспортом.

## Commands
RUN: python3 -m http.server 8780 --bind 127.0.0.1 --directory /home/natasha/projects/yozi-night-shift/build/web
TEST: godot --headless --path /home/natasha/projects/yozi-night-shift/game -s addons/gut/gut_cmdln.gd -gdir=res://tests -gexit
BUILD: python3 -I /home/natasha/projects/yozi-night-shift/game/tools/build_web.py --out /home/natasha/projects/yozi-night-shift/build/web-$(date +%s%N)
CAPTURE: sh /home/natasha/projects/yozi-night-shift/game/tools/godot_wsl_audio.sh --path /home/natasha/projects/yozi-night-shift/game --resolution 1280x720 --fixed-fps 60 --script res://tools/capture.gd -- --out /home/natasha/projects/yozi-night-shift/.studioigor/captures/hello --duration 2 --every 1
EDITOR: GODOT_AI_DISABLE_TELEMETRY=1 sh /home/natasha/projects/yozi-night-shift/game/tools/godot_wsl_audio.sh --editor --path /home/natasha/projects/yozi-night-shift/game

## Pitfalls
- RUN раздаёт прежнюю сборку build/web на http://localhost:8780/index.html; BUILD создаёт отдельную папку и не обновляет build/web. Для просмотра новой сборки укажи её выведенный путь в --directory. Пользователь подтвердил запуск и управление в первой и изолированной повторной сборках.
- Пользователь разрешил GUT/Godot AI (DECISIONS #15) и вручную выполнил импорт и GUT через !. Автоматический режим ранее блокировал эти команды; при повторной блокировке не обходить её.
- Native capture: 1280×720, два кадра, ошибок скриптов нет; frame_000.png просмотрен. Фон — прежний концепт с явной подписью, не готовый игровой экран.
- WSL использует Mesa llvmpipe (software), замер короткого capture около 17 fps не является оценкой браузерной производительности.
- Системные libasound и libpulse отсутствуют. Библиотеки Ubuntu и зависимости сохранены из официальных пакетов в ~/.local/opt/yozi-wsl-audio; game/tools/godot_wsl_audio.sh добавляет их в LD_LIBRARY_PATH только запущенному Godot. Проверено: PulseAudio context ready, RDPSink, 2 канала, выход 0. Реальное звучание на устройстве пользователь ещё не подтверждал. Открытый ранее редактор остаётся с dummy audio до перезапуска. Предупреждение V-Sync не помешало кадрам.
- Ещё не проверены: слышимость реального звука пользователем и функциональный запрос к LSP (порт слушает). Пользователь подтвердил браузерную сцену и ввод; MCP-вызов сцены успешен.
