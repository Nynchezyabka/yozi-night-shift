# Environment — research (2027-01-02)

## Findings
- GitHub latest release API подтверждает Godot 4.8-stable, Linux x86_64 archive 66 987 858 bytes; стандартные export templates 1 351 038 273 bytes. Не .NET.
- Среда Linux/WSL2, DISPLAY=:0 и Wayland заданы; графический запуск ещё не проверен. Homebrew отсутствует, для portable Godot не нужен.
- hi-godot/godot-ai latest: v4.6.8, release plugin package; требует отдельной проверки README и конфигурации после установки. MCP ещё не подключён.
- bitwes/Gut latest: v9.6.1; совместимость с Godot 4.8 НЕ подтверждена, проверить импорт и запуск, не заявлять готовой заранее.
- Python 3.14.4 доступен, pip/uv отсутствуют. Установить переносимый uv, gdtoolkit в изолированное окружение.
- Нативные Linux node/npm не обнаружены; Windows npm в PATH не считать Linux-инструментом. Для browser capture подобрать отдельный локальный комплект.
- Скрипт envcheck требует brew независимо от Linux: не подменять проверку и не ставить фиктивную команду. Если это единственный остаточный пункт — явно заблокировать gate с причиной.

## What this changes
- Установка Godot и uv в пользовательский каталог без sudo; архивы — каждый в отдельном новом временном каталоге, Python для чтения архивов с -I.
- Новый проект в game/, старую веб-реализацию не перезаписывать.
- Экспорт Compatibility, web non-threaded; совпадение версии engine/templates обязательно.
- MCP и захват кадра считаются рабочими только после реального вызова/просмотра изображения. Тестовые дополнения — инструменты, не повод писать UI-тесты.
- Версии библиотек, лицензии и ограничения фиксировать по факту установки. Ничего не публиковать.

## Sources
- https://api.github.com/repos/godotengine/godot/releases/latest
- https://github.com/godotengine/godot/releases/tag/4.8-stable
- https://api.github.com/repos/hi-godot/godot-ai/releases/latest
- https://github.com/hi-godot/godot-ai/releases/tag/v4.6.8
- https://api.github.com/repos/bitwes/Gut/releases/latest
- https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html
- https://docs.astral.sh/uv/getting-started/installation/
