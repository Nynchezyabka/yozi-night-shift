# Йози: Ночная смена

Одиночная уютная sci-fi игра о ночном офицере корабля-Дерева. Мобильный веб, без backend, сохранение в браузере.

## Команды

```bash
npm install
npm run dev        # разработка: http://localhost:5173
npm run typecheck  # проверка типов
npm run test       # юнит-тесты логики
npm run build      # продакшен-сборка в dist/
```

## Деплой на Layero (из GitHub)

Проект — SPA на Vite. Layero определяет фреймворк автоматически.

1. Создать репозиторий на GitHub и отправить `main`.
2. В Layero: New project → Connect GitHub → выбрать репозиторий.
3. Настройки сборки: Framework `Vite`, Build command `npm run build`, Output `dist`.
4. Каждый push в `main` публикует production; другие ветки получают preview.

## Документация

Проектные документы (концепция, GDD, системы, интерфейс, технические требования, план) и журнал решений: `DECISIONS.md`.
