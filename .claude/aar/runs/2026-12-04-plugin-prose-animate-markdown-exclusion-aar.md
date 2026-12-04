# Ведомость разбора (AAR): Скрытая блокировка README плагинов через .animate-markdown и .leading-relaxed

- **Дата**: 2026-12-04
- **Режим**: Режим 2 (мета — ошибку нашёл пользователь)
- **Симптом**: После коммита `6d11938` (снятие блока `.prose`) описания плагинов (`Mass Spectrometry`, `Skills`) остались на английском.

## Ход разбора (шаги 1–8)

1. **Шаг 1 (Было ли уже)**: В `aar-log.md` по проекту `antigravity-companion` уже есть записи по способу `доказательство подменено правдоподобием` (`2026-11-05` ×2, `2026-11-06`, `2026-11-18`).
2. **Шаг 2 (Факты)**:
   - **Что сдано**: в коммите `6d11938` заявлено, что `.prose` на страницах плагинов теперь переводится и захватывается.
   - **Что оказалось на деле**: на скриншоте пользователя в разделе `Mass Spectrometry` даже уже переведённые в словаре термины (`Mass Spectrometry`, `Skills`) остались на английском, а `Agent skills for MS2...` не попал в очередь.
   - **Где именно**: [localization/translation_engine.js](file:///c:/Antigravity%20projects/antigravity-companion/localization/translation_engine.js) — контейнер README плагина имел соседние классы `.leading-relaxed.select-text.break-words` и `.animate-markdown`, которые оставались в `EXCLUDED_SELECTORS`.
3. **Шаг 3 (Чего не хватило)**: **Проверка не обязана запускаться** (обязательная по `checks-map.md` проверка `C` для живого DOM плагина не была выполнена после `6d11938`) + уверенность без основания.
4. **Шаг 4 (Класс или единичный случай)**: **Класс** — при снятии исключения с одного класса контейнера не проверяются соседние классы на том же DOM-узле и нет автоматического инварианта на все связанные markdown-классы.
5. **Шаг 5 (Способ работы)**: **«Доказательство подменено правдоподобием»** (вывод о работе перевода сделан по снятию `.prose` в коде и успешному `reload`, без проверки результата на целевом DOM-блоке). Повтор в журнале: `2026-11-05 | antigravity-companion` (строка 63, 66), `2026-11-06 | antigravity-companion` (строка 69), `2026-11-18 | antigravity-companion` (строка 106).
6. **Шаг 6 (Направление проверки)**: **`C`** (`CDP-инспекция живого окна Electron`) + **`U`** (`npm test`). Карта требует `U + C` для любой правки клиентского JS, но инспекция переведённого README в `C` не запускалась.
7. **Шаг 7 (Ступень исправлений)**: **Ступень 1 (автоматика)**:
   - В [localization/translation_engine.js](file:///c:/Antigravity%20projects/antigravity-companion/localization/translation_engine.js) (коммит `158aa5a`) `.leading-relaxed.select-text.break-words` и `.animate-markdown` перенесены под `inConversation`.
   - В [test/syntax_injection.test.js](file:///c:/Antigravity%20projects/antigravity-companion/test/syntax_injection.test.js) добавлена проверка, запрещающая безусловное включение `.prose`, `.leading-relaxed.select-text.break-words` и `.animate-markdown` в `EXCLUDED_SELECTORS` и требующая `inConversation` в `isExcluded()`.
8. **Шаг 8 (Журнал)**: Записана строка в `C:\Users\voron\.gemini\antigravity\aar-log.md`.
