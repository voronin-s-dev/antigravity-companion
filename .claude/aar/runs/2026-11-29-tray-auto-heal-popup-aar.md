# Ведомость разбора (AAR): Авто-перезапуск разворачивал Antigravity из трея

- **Дата**: 2026-11-29
- **Режим**: Режим 2 (мета — ошибку нашёл пользователь)
- **Симптом**: После закрытия окна Antigravity остаётся в трее, а через ~5 минут (или 15 секунд при недавнем рестарте) сам разворачивается обратно.

## Ход разбора (шаги 1–8)

1. **Шаг 1 (Было ли уже)**: В `aar-log.md` по направлению `H` уже есть 4 записи (`2026-11-18` ×2, `2026-11-20`, `2026-11-26`), включая способ `величина мерится заменителем`.
2. **Шаг 2 (Факты)**:
   - **Что сдано**: `selfHealUnshimmedHost()` в [bin/antigravity_companion.js](file:///c:/Antigravity%20projects/antigravity-companion/bin/antigravity_companion.js) должен перезапускать Antigravity только если IDE запущена без `--remote-debugging-port=0`.
   - **Что оказалось на деле**: по `companion.log` (`22:51:40Z` закрытие окна -> `22:58:11Z` Auto-Heal; `23:03:08Z` закрытие -> `23:08:14Z` Auto-Heal) при сворачивании окна в трей `isConnected` становится `false`, а `isAntigravityRunning()` остаётся `true`, из-за чего `selfHealUnshimmedHost()` срабатывал и заново открывал окно.
   - **Где именно**: [bin/antigravity_companion.js](file:///c:/Antigravity%20projects/antigravity-companion/bin/antigravity_companion.js) (`selfHealUnshimmedHost` и `tryConnect`).
3. **Шаг 3 (Чего не хватило)**: **Вида проверки нет** — нет теста на состояние «IDE в трее (CDP-порт жив, но `page`-окон 0)».
4. **Шаг 4 (Класс или единичный случай)**: **Класс** — проверка отсутствия подключения (`!isConnected`) использовалась как заменитель проверки отсутствия самого CDP-порта у процесса.
5. **Шаг 5 (Способ работы)**: **«Величина мерится заменителем»** — вместо проверки доступности CDP-порта (`http://127.0.0.1:<port>/json`) проверялось наличие активного WebSocket к `page`-окну (`isConnected`). Повтор в журнале: `2026-10-29 | antigravity-companion` (строка 15), `2026-11-05 | antigravity-companion` (строка 64).
6. **Шаг 6 (Направление проверки)**: Направление `H` (`Запуск и аргументы хоста Antigravity`) в [checks-map.md](file:///c:/Antigravity%20projects/antigravity-companion/.claude/aar/checks-map.md) не покрывало сценарий «IDE в трее без открытых окон».
7. **Шаг 7 (Ступень исправлений)**: **Ступень 1 (автоматика)**:
   - В `tryConnect()` фиксируется `lastCdpHttpOkAt = Date.now()` при успешном ответе `http://127.0.0.1:${port}/json` (даже если открытых `page`-окон 0).
   - `selfHealUnshimmedHost()` не срабатывает, если `Date.now() - lastCdpHttpOkAt < 30000`.
   - В [test/supervisor_lifecycle.test.js](file:///c:/Antigravity%20projects/antigravity-companion/test/supervisor_lifecycle.test.js) добавлена проверка инварианта `lastCdpHttpOkAt`.
8. **Шаг 8 (Журнал)**: Записана строка в `C:\Users\voron\.gemini\antigravity\aar-log.md`.
