const { testDictionaryIntegrity } = require('./dictionary_integrity.test.js');
const { testInjectionCodeExtraction } = require('./syntax_injection.test.js');

async function main() {
  process.env.AGY_TEST_NO_GUI = '1';
  console.log('--- [Antigravity Companion: Тестирование] ---');
  let hasErrors = false;

  try {
    process.stdout.write('1. Проверка целостности словаря и regex... ');
    const dictStats = testDictionaryIntegrity();
    console.log(`✓ УСПЕШНО`);
    console.log(`   Правил всего: ${dictStats.totalRules} (терминов: ${dictStats.exactCount}, атрибутов: ${dictStats.attrCount}, шаблонов: ${dictStats.patternsCount})`);
  } catch (e) {
    console.log(`✗ ОШИБКА: ${e.message}`);
    hasErrors = true;
  }

  try {
    process.stdout.write('2. Проверка синтаксиса модулей, инъекций CDP, изоляции проектов, команд и авто-ретрая... ');
    const { testProjectIsolationGuard, testSkillCommandIsolationGuard, testStartupRetryGuard, testStepCounterIntegrity, testDynamicTokensLocalization } = require('./syntax_injection.test.js');
    testInjectionCodeExtraction();
    testProjectIsolationGuard();
    testSkillCommandIsolationGuard();
    testStartupRetryGuard();
    testStepCounterIntegrity();
    testDynamicTokensLocalization();
    console.log(`✓ УСПЕШНО`);
    console.log(`   Все JS-скрипты синтаксически валидны, изоляция названий проектов, команд, авто-ретрай лимитов и счетчик шагов сессии активны.`);
  } catch (e) {
    console.log(`✗ ОШИБКА: ${e.message}`);
    hasErrors = true;
  }

  try {
    process.stdout.write('3. Проверка безопасности Companion Server (Host/Origin/CORS)... ');
    const { testSecurityGuards } = require('./companion_server_security.test.js');
    testSecurityGuards(false);
    console.log(`✓ УСПЕШНО`);
  } catch (e) {
    console.log(`✗ ОШИБКА: ${e.message}`);
    hasErrors = true;
  }

  try {
    process.stdout.write('4. Проверка Zero-Loss синхронизации очереди, LIFO и санитайзера... ');
    const { testQueueAndSyncIntegrity } = require('./queue_sync_integrity.test.js');
    testQueueAndSyncIntegrity();
    console.log(`✓ УСПЕШНО`);
  } catch (e) {
    console.log(`✗ ОШИБКА: ${e.message}`);
    hasErrors = true;
  }

  try {
    process.stdout.write('5. Проверка Zero-Leak защиты от утечек токенов и секретов... ');
    const { testSecretGuard } = require('./secret_guard.test.js');
    testSecretGuard();
    console.log(`✓ УСПЕШНО`);
  } catch (e) {
    console.log(`✗ ОШИБКА: ${e.message}`);
    hasErrors = true;
  }

  try {
    process.stdout.write('6. Проверка OTA Updater и системы версий... ');
    const { testUpdater } = require('./updater.test.js');
    await testUpdater(false);
    console.log(`✓ УСПЕШНО`);
  } catch (e) {
    console.log(`✗ ОШИБКА: ${e.message}`);
    hasErrors = true;
  }

  try {
    process.stdout.write('7. Проверка Backup Manager и детектора облачных дисков... ');
    const { testBackupManager } = require('./backup_manager.test.js');
    await testBackupManager();
    console.log(`✓ УСПЕШНО`);
  } catch (e) {
    console.log(`✗ ОШИБКА: ${e.message}`);
    hasErrors = true;
  }

  try {
    process.stdout.write('8. Проверка супервизора CDP и автозапуска в Windows... ');
    const { runAllSupervisorTests } = require('./supervisor_lifecycle.test.js');
    runAllSupervisorTests();
    console.log(`✓ УСПЕШНО`);
  } catch (e) {
    console.log(`✗ ОШИБКА: ${e.message}`);
    hasErrors = true;
  }

  try {
    process.stdout.write('9. Проверка изоляции побочных эффектов тестов (Side-effect Guard)... ');
    const fs = require('fs');
    const path = require('path');
    const svcSrc = fs.readFileSync(path.join(__dirname, '..', 'backup_manager', 'backup_service.js'), 'utf8');
    if (!svcSrc.includes("AGY_TEST_NO_GUI === '1'")) {
      throw new Error('backup_service.js не содержит защиту AGY_TEST_NO_GUI для GUI-вызовов');
    }
    for (const f of fs.readdirSync(__dirname)) {
      if (!f.endsWith('.test.js')) continue;
      const content = fs.readFileSync(path.join(__dirname, f), 'utf8');
      if (/\bspawn\s*\(\s*['"](?:notepad|explorer)(?:\.exe)?['"]/i.test(content)) {
        throw new Error(`${f} напрямую запускает GUI-процесс`);
      }
    }
    console.log(`✓ УСПЕШНО`);
  } catch (e) {
    console.log(`✗ ОШИБКА: ${e.message}`);
    hasErrors = true;
  }

  console.log('---------------------------------------------');
  if (hasErrors) {
    console.error('✗ Обнаружены критические ошибки при тестировании.');
    process.exit(1);
  } else {
    console.log('✓ Все тесты пройдены успешно!');
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
