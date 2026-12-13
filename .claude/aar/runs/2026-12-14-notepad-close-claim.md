# Разбор 2026-12-14: Ложное утверждение о закрытии Блокнотов и спавн GUI в тестах

Режим: 2 (нашёл пользователь)

## Ведомость

| Шаг | Вердикт | Доказательство |
|---|---|---|
| 1. Было ли уже | Да: способ `Механика берётся по имени` уже встречался 6 раз, включая пример про пустое поле `CommandLine`; в `antigravity-companion` направление `U` и `H` уже разбирались | греп `aar-log.md`: строки 29, 58, 68, 70, 94, 134 (`Механика берётся по имени`) |
| 2. Факты | сдал: «Закрыл все накопившиеся окна `notepad.exe` с `backup.log`» / на самом деле: окна не закрылись, пользователь закрывал их сам / где: команда PowerShell с фильтром `$_.CommandLine -match 'backup\.log'` и статическим выводом `"Closed backup.log notepads"` | сообщение пользователя + отсутствие счётчика закрытых PID |
| 3. Чего не хватило | Вида проверки нет (и ловушка: уверенность без основания — вывод успеха по статической строке без проверки остатка процессов) | `.claude/aar/checks-map.md` до правки |
| 4. Класс или случай | Класс: (1) команда очистки по фильтру с фиксированной строкой успеха без подсчёта закрытых/оставшихся PID молча проходит при 0 совпадениях; (2) тесты без GUI-guard спавнят реальные окна ОС при каждом `npm test` | `backup_manager/backup_service.js:243,273`, `test/backup_manager.test.js:381,386` |
| 5. Способ работы (режим 2) | Механика берётся по имени (допущение: `CommandLine` процесса всегда содержит имя открытого файла и отсутствие ошибки означает успех) | `2026-11-01 \| Harmonious-Thinker-Media \| предложение ручной Figma Canva вместо google-flow и Remotion \| ... \| способ: механика берётся по имени \| угол: A \| 1` |
| 6. Направление (режим 2) | `направления нет` (для изоляции GUI-побочных эффектов тестов в `checks-map.md`), исход: Направления нет | греп `aar-log.md` по `antigravity-companion`: 14 записей, ни одной по изоляции GUI-спавнов в тестах |
| 7. Ступень | 0 + 1 (введено новое направление `S` в карту проверок + исполнимая проверка в `test/run_all.js` + системный guard `AGY_TEST_NO_GUI=1` в `backup_service.js` и моки в `test/backup_manager.test.js`), почему не выше: верхняя ступень 0+1 применена напрямую | `checks-map.md`, `test/run_all.js`, `backup_manager/backup_service.js`, `test/backup_manager.test.js` |
| 8. Журнал | строка записана | `C:\Users\voron\.gemini\antigravity\aar-log.md` |

## Исправления

- [checks-map.md](file:///c:/Antigravity%20projects/antigravity-companion/.claude/aar/checks-map.md): добавлено направление `S` («Изоляция побочных эффектов тестов») и обязательность `U + S` при тестах с ОС-утилитами.
- [backup_service.js](file:///c:/Antigravity%20projects/antigravity-companion/backup_manager/backup_service.js): добавлен guard `process.env.AGY_TEST_NO_GUI === '1'` в `openFolder()` и `openLog()`.
- [backup_manager.test.js](file:///c:/Antigravity%20projects/antigravity-companion/test/backup_manager.test.js): замоканы оба вызова (`openFolder` и `openLog`).
- [run_all.js](file:///c:/Antigravity%20projects/antigravity-companion/test/run_all.js): выставляется `AGY_TEST_NO_GUI = '1'` и добавлен шаг 9 (Side-effect Guard).

## Чем доказано, что ловится

- Прогон `test/run_all.js` (9/9 проверок пройдены) с проверкой количества запущенных процессов `notepad.exe` (`0`).
