const fs = require('fs');
const path = require('path');
const vm = require('vm');

function testFileSyntax(filePath) {
  const code = fs.readFileSync(filePath, 'utf8');
  try {
    new vm.Script(code, { filename: path.basename(filePath) });
  } catch (err) {
    throw new Error(`Синтаксическая ошибка в ${filePath}: ${err.message}`);
  }
}

function testInjectionCodeExtraction() {
  // 1. Проверяем код инъекции translation_engine.js
  const enginePath = path.resolve(__dirname, '../localization/translation_engine.js');
  testFileSyntax(enginePath);

  // 2. Проверяем ключевые модули сервиса
  const criticalFiles = [
    '../bin/antigravity_companion.js',
    '../bin/companion_server.js',
    '../bin/cdp_doctor.js',
    '../bin/doctor.js',
    '../config/companion_config.js',
    '../localization/inject_translator.js',
    '../limits_widget/inject_panel.js'
  ];

  for (const rel of criticalFiles) {
    const fullPath = path.resolve(__dirname, rel);
    if (fs.existsSync(fullPath)) {
      testFileSyntax(fullPath);
    }
  }

  // 3. Извлекаем и компилируем точный браузерный пейлоад inject_panel.js
  const injectPanelPath = path.resolve(__dirname, '../limits_widget/inject_panel.js');
  const panelSource = fs.readFileSync(injectPanelPath, 'utf8');
  
  const startMarker = 'const injectionCode = `';
  const endMarker = '})()`';
  const startIdx = panelSource.indexOf(startMarker);
  const endIdx = panelSource.indexOf(endMarker, startIdx);

  if (startIdx !== -1 && endIdx !== -1) {
    const templateExpr = panelSource.substring(
      startIdx + 'const injectionCode = '.length,
      endIdx + endMarker.length
    );
    try {
      // Вычисляем шаблонную строку так же, как это делает Node.js в рантайме
      const evaluatedPayload = vm.runInNewContext(templateExpr, {
        diskConfig: { intervalMs: 60000, tint: 'native' },
        diskBackupConfig: { enabled: true, cloudProvider: 'auto', customPath: '', backupTime: '22:00', retentionDays: 7, neverDeleteInactiveLastVersions: true },
        pkgVersion: '1.4.0'
      });
      // Проверяем полученный JavaScript-код на синтаксические ошибки в браузере
      new vm.Script(evaluatedPayload, { filename: 'browser_limits_injected.js' });
    } catch (e) {
      throw new Error(`Синтаксическая ошибка в браузере (inject_panel): ${e.message}`);
    }
  } else {
    throw new Error('Не удалось обнаружить границы injectionCode в inject_panel.js');
  }
}

function testProjectIsolationGuard() {
  const engineSource = fs.readFileSync(path.resolve(__dirname, '../localization/translation_engine.js'), 'utf8');
  if (!engineSource.includes('[data-testid="project-header"]')) {
    throw new Error('Безопасность нарушена: project-header отсутствует в EXCLUDED_SELECTORS translation_engine.js!');
  }
  if (!engineSource.includes('[data-project-card]')) {
    throw new Error('Безопасность нарушена: data-project-card отсутствует в EXCLUDED_SELECTORS translation_engine.js!');
  }
  if (!engineSource.includes('[data-testid="project-selector-item"]')) {
    throw new Error('Безопасность нарушена: project-selector-item отсутствует в EXCLUDED_SELECTORS translation_engine.js!');
  }
  if (!engineSource.includes('[data-project-name]')) {
    throw new Error('Безопасность нарушена: data-project-name отсутствует в EXCLUDED_SELECTORS translation_engine.js!');
  }
  if (!engineSource.includes('[data-testid="project-selector-trigger"]')) {
    throw new Error('Безопасность нарушена: project-selector-trigger отсутствует в проверках translation_engine.js!');
  }
  if (!engineSource.includes('[data-testid="breadcrumb-segment"]')) {
    throw new Error('Безопасность нарушена: breadcrumb-segment отсутствует в EXCLUDED_SELECTORS translation_engine.js!');
  }
  if (!engineSource.includes('settings-nav-item-')) {
    throw new Error('Безопасность нарушена: settings-nav-item отсутствует в проверках translation_engine.js!');
  }
  if (!engineSource.includes('restoreProjectNames') || !engineSource.includes('restoreProjectHeaders')) {
    throw new Error('Отсутствует функция самовосстановления restoreProjectNames в translation_engine.js!');
  }
}

function testSkillCommandIsolationGuard() {
  const engineSource = fs.readFileSync(path.resolve(__dirname, '../localization/translation_engine.js'), 'utf8');
  if (!engineSource.includes('[data-testid="menu-option-label"]')) {
    throw new Error('Безопасность нарушена: menu-option-label отсутствует в EXCLUDED_SELECTORS translation_engine.js!');
  }
  if (!engineSource.includes('[data-testid="hover-card-title"]')) {
    throw new Error('Безопасность нарушена: hover-card-title отсутствует в EXCLUDED_SELECTORS translation_engine.js!');
  }
  const excludedMatch = engineSource.match(/const EXCLUDED_SELECTORS = \[([\s\S]*?)\]\.join/);
  if (!excludedMatch) {
    throw new Error('Не найден блок EXCLUDED_SELECTORS в translation_engine.js!');
  }
  const excludedBlock = excludedMatch[1];
  for (const cls of ["'.prose'", "'.leading-relaxed.select-text.break-words'", "'.animate-markdown'"]) {
    if (excludedBlock.includes(cls)) {
      throw new Error(`Регрессия: ${cls} не должен безусловно блокироваться в EXCLUDED_SELECTORS (используйте inConversation)!`);
    }
  }
  if (!engineSource.includes("node.closest('.prose, .leading-relaxed.select-text.break-words, .animate-markdown') && inConversation")) {
    throw new Error('Отсутствует защита inConversation для .prose / .animate-markdown в isExcluded()!');
  }
}

function testStartupRetryGuard() {
  const panelSource = fs.readFileSync(path.resolve(__dirname, '../limits_widget/inject_panel.js'), 'utf8');
  if (!panelSource.includes('scheduleInitRetry')) {
    throw new Error('Отсутствует механизм scheduleInitRetry в inject_panel.js!');
  }
  if (!panelSource.includes('hasLoadedQuota')) {
    throw new Error('Отсутствует флаг hasLoadedQuota в inject_panel.js!');
  }
  if (!panelSource.includes('serviceConnecting')) {
    throw new Error('Отсутствует статус serviceConnecting в inject_panel.js!');
  }
}

function testStepCounterIntegrity() {
  const panelSource = fs.readFileSync(path.resolve(__dirname, '../limits_widget/inject_panel.js'), 'utf8');
  if (panelSource.includes('Math.ceil(totalMessages / 2)')) {
    throw new Error('Обнаружен устаревший баг подсчета шагов: Math.ceil(totalMessages / 2) приводит к скачку до 100+ шагов!');
  }
  if (!panelSource.includes('p.turns') || !panelSource.includes('autoscroll-viewport')) {
    throw new Error('Отсутствует канонический подсчет ходов диалога через turns в React Fiber!');
  }
}

function testBackupPanelSyntaxGuard() {
  const panelSource = fs.readFileSync(path.resolve(__dirname, '../limits_widget/inject_panel.js'), 'utf8');
  if (!panelSource.includes('agy-tab-backup')) {
    throw new Error('Отсутствует селектор agy-tab-backup в inject_panel.js!');
  }
  if (!panelSource.includes('agy-backup-enable-toggle')) {
    throw new Error('Отсутствует селектор agy-backup-enable-toggle в inject_panel.js!');
  }
  if (!panelSource.includes('agy-backup-panel-tab-content')) {
    throw new Error('Отсутствует селектор agy-backup-panel-tab-content в inject_panel.js!');
  }
  if (!panelSource.includes('backupPollInterval')) {
    throw new Error('Отсутствует реактивный цикл поллинга статуса бэкапа (backupPollInterval) в inject_panel.js!');
  }
  if (!panelSource.includes('backupCompletedNotice')) {
    throw new Error('Отсутствует баннер обратной связи о завершении бэкапа (backupCompletedNotice) в inject_panel.js!');
  }
  if (!panelSource.includes("second: '2-digit'")) {
    throw new Error('Отсутствует отображение секунд в таймштампе бэкапа (second: 2-digit) в inject_panel.js!');
  }
}


function testDynamicTokensLocalization() {
  const enginePath = path.resolve(__dirname, '../localization/translation_engine.js');
  const dictPath = path.resolve(__dirname, '../localization/dictionary_ru.json');
  const engineSource = fs.readFileSync(enginePath, 'utf8');
  const dict = JSON.parse(fs.readFileSync(dictPath, 'utf8'));

  const sandbox = {
    window: {
      __agyDictRu: dict,
      addEventListener: () => {},
      removeEventListener: () => {},
      location: { href: 'http://localhost' }
    },
    document: {
      title: 'Antigravity',
      body: { appendChild: () => {} },
      createElement: () => ({ style: {} }),
      querySelectorAll: () => [],
      querySelector: () => null,
      addEventListener: () => {},
      removeEventListener: () => {}
    },
    console,
    Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 },
    MutationObserver: class { observe() {} disconnect() {} }
  };
  sandbox.window.window = sandbox.window;
  sandbox.window.document = sandbox.document;

  vm.createContext(sandbox);
  vm.runInContext(engineSource, sandbox);

  const translate = sandbox.window.__agyTranslateText;
  if (typeof translate !== 'function') {
    throw new Error('window.__agyTranslateText не экспортирован в translation_engine.js!');
  }

  const p1 = translate('Resets in 3d 8h');
  const p2 = translate('Resets in 2h 47m');
  const p3 = translate('Sonnet 5.5 is now available on paid Pro and Ultra plans. Third-party model access will no longer be available on your current plan starting on November 18, 2026.');
  const p4 = translate('3d 8h');
  const p5 = translate('just now');
  const p6 = translate('5m ago');
  const p7 = translate('2h ago');
  const p8 = translate('1d ago');

  if (!p1 || !p1.includes('3 д 8 ч')) {
    throw new Error(`Ошибка локализации относительного времени "Resets in 3d 8h": результат "${p1}"`);
  }
  if (!p2 || !p2.includes('2 ч 47 мин')) {
    throw new Error(`Ошибка локализации относительного времени "Resets in 2h 47m": результат "${p2}"`);
  }
  if (!p3 || !p3.includes('18 ноября 2026 г.')) {
    throw new Error(`Ошибка локализации динамической даты: результат "${p3}"`);
  }
  if (!p4 || p4 !== '3 д 8 ч') {
    throw new Error(`Ошибка локализации одиночного токена "3d 8h": результат "${p4}"`);
  }
  if (!p5 || p5 !== 'только что') {
    throw new Error(`Ошибка локализации относительного времени "just now": результат "${p5}"`);
  }
  if (!p6 || !p6.includes('5 мин. назад')) {
    throw new Error(`Ошибка локализации относительного времени "5m ago": результат "${p6}"`);
  }
  if (!p7 || !p7.includes('2 ч. назад')) {
    throw new Error(`Ошибка локализации относительного времени "2h ago": результат "${p7}"`);
  }
  if (!p8 || !p8.includes('1 дн. назад')) {
    throw new Error(`Ошибка локализации относительного времени "1d ago": результат "${p8}"`);
  }

  const p9 = translate('Managed by the Daily Focus (12:30 Briefing) automation');
  const p10 = translate('Open Subagent: Engine & CDP Auditor');
  const p11 = translate('Turn 100 of 100');
  const p12 = translate('4/4 steps. Show plan');
  if (p9 !== 'Управляется автоматизацией Daily Focus (12:30 Briefing)') {
    throw new Error(`Ошибка локализации статуса автоматизации: "${p9}"`);
  }
  if (p10 !== 'Открыть субагент: Engine & CDP Auditor') {
    throw new Error(`Ошибка локализации кнопки субагента: "${p10}"`);
  }
  if (p11 !== 'Ход 100 из 100') {
    throw new Error(`Ошибка локализации счетчика ходов: "${p11}"`);
  }
  if (p12 !== 'Шагов: 4/4. Показать план') {
    throw new Error(`Ошибка локализации плашки шагов: "${p12}"`);
  }

  // Verify overlay/tooltip/multi-target engine invariants
  if (!engineSource.includes('OVERLAY_CONTAINER_SELECTORS') || !engineSource.includes('data-tooltip-content')) {
    throw new Error('Отсутствуют исправления OVERLAY_CONTAINER_SELECTORS или data-tooltip-content в translation_engine.js');
  }
  if (!engineSource.includes("querySelectorAll('[data-tooltip-id]')")) {
    throw new Error('translateReactTooltipRegistry должен обходить все [data-tooltip-id] триггеры');
  }
  const injectTranslatorSrc = fs.readFileSync(path.resolve(__dirname, '../localization/inject_translator.js'), 'utf8');
  if (!injectTranslatorSrc.includes('isInjectableTarget')) {
    throw new Error('inject_translator.js должен поддерживать мультитаргетную инъекцию (page + iframe + webview)');
  }
}

module.exports = { testFileSyntax, testInjectionCodeExtraction, testProjectIsolationGuard, testSkillCommandIsolationGuard, testStartupRetryGuard, testStepCounterIntegrity, testBackupPanelSyntaxGuard, testDynamicTokensLocalization };

if (require.main === module) {
  try {
    testInjectionCodeExtraction();
    testProjectIsolationGuard();
    testSkillCommandIsolationGuard();
    testStartupRetryGuard();
    testStepCounterIntegrity();
    testBackupPanelSyntaxGuard();
    testDynamicTokensLocalization();
    console.log('✓ Синтаксис всех скриптов, изоляция проектов, команд скилов, авто-ретрай лимитов, счетчик шагов и панель бэкапа корректны!');
  } catch (e) {
    console.error('✗ Ошибка синтаксиса:', e.message);
    process.exit(1);
  }
}
