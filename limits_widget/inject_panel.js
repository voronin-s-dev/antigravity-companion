const fs = require('fs');
const path = require('path');
const { loadConfig } = require('../config/companion_config.js');

async function injectWidget() {
  let pkgVersion = '1.7.1';
  try {
    delete require.cache[require.resolve('../package.json')];
    pkgVersion = require('../package.json').version;
  } catch (e) {}
  const fullConfig = loadConfig();
  const diskConfig = fullConfig.limits;
  const diskBackupConfig = fullConfig.backup;
  const appData = process.env.APPDATA || path.join(process.env.USERPROFILE || 'C:\\Users\\Default', 'AppData', 'Roaming');
  const activePortFile = path.join(appData, 'Antigravity', 'DevToolsActivePort');
  if (!fs.existsSync(activePortFile)) {
    console.error('Antigravity is not running or DevToolsActivePort not found.');
    return;
  }
  const lines = fs.readFileSync(activePortFile, 'utf8').trim().split('\n');
  const port = lines[0].trim();

  const tabs = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json());
  const page = tabs.find(t => t.type === 'page' && typeof t.url === 'string' && (t.url.includes('127.0.0.1') || t.url.includes('localhost')) && !t.url.startsWith('data:'))
    || tabs.find(t => t.type === 'page' && typeof t.url === 'string' && !t.url.startsWith('data:') && !t.url.startsWith('devtools:') && !t.url.startsWith('chrome:') && !t.url.startsWith('about:'));
  if (!page) {
    console.error('Antigravity page not found');
    return;
  }

  const ws = new WebSocket(page.webSocketDebuggerUrl);

  return new Promise((resolve, reject) => {
    ws.onopen = () => {
    const injectionCode = `(() => {
      const diskConfig = ${JSON.stringify(diskConfig)};
      const diskBackupConfig = ${JSON.stringify(diskBackupConfig)};
      const COMPANION_VERSION = ${JSON.stringify('v' + pkgVersion)};
      let ls = null;
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.getItem('__agy_test__');
          ls = window.localStorage;
        }
      } catch (e) {}
      if (!ls) {
        const mem = {};
        ls = {
          getItem: (k) => (k in mem ? mem[k] : null),
          setItem: (k, v) => { mem[k] = String(v); },
          removeItem: (k) => { delete mem[k]; }
        };
      }
      const localStorage = ls;

      if (window.__agyLimitsCleanup) {
        try { window.__agyLimitsCleanup(); } catch (e) {}
      }
      const existing = document.getElementById('agy-limits-floating-panel');
      if (existing) existing.remove();
      const existingTooltip = document.getElementById('agy-limits-tooltip');
      if (existingTooltip) existingTooltip.remove();
      const existingReportModal = document.getElementById('agy-report-modal');
      if (existingReportModal) existingReportModal.remove();
      const existingSettingsModal = document.getElementById('agy-settings-modal-backdrop');
      if (existingSettingsModal) existingSettingsModal.remove();
      const existingStyles = document.getElementById('agy-companion-ux-styles');
      if (existingStyles) existingStyles.remove();

      const uxStyle = document.createElement('style');
      uxStyle.id = 'agy-companion-ux-styles';
      uxStyle.textContent = \`
        #agy-limits-floating-panel,
        #agy-limits-tooltip,
        #agy-sidebar-limits-btn,
        #agy-report-modal,
        #agy-paste-guard-toast {
          font-family: "Google Sans Flex", "Google Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif !important;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        .agy-tabular-nums {
          font-feature-settings: 'tnum' 1, 'cv05' 1 !important;
          font-variant-numeric: tabular-nums !important;
        }
        .agy-tactile-btn {
          transition: transform 0.14s cubic-bezier(0.16, 1, 0.3, 1), background 0.15s ease, opacity 0.15s ease !important;
        }
        .agy-tactile-btn:active {
          transform: scale(0.96) translateY(0.5px) !important;
        }
        .agy-pill-badge {
          transition: background 0.14s cubic-bezier(0.16, 1, 0.3, 1), transform 0.12s ease !important;
        }
        .agy-pill-badge:hover {
          background: rgba(255, 255, 255, 0.06) !important;
        }
        .agy-pill-badge:active {
          transform: scale(0.97) !important;
        }
        @keyframes agy-pulse-subtle {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.75; transform: scale(0.97); }
        }
        .agy-pulse-badge {
          animation: agy-pulse-subtle 1.8s infinite ease-in-out;
        }
        #agy-sidebar-limits-btn,
        #agy-sidebar-limits-btn * {
          -webkit-app-region: no-drag !important;
        }
        #agy-sidebar-limits-btn.agy-header-capsule {
          height: 28px !important;
          min-height: 28px !important;
          display: inline-flex !important;
          align-items: center !important;
          gap: 6px !important;
          padding: 0 10px !important;
          margin-right: 8px !important;
          border-radius: 8px !important;
          font-size: 11px !important;
          white-space: nowrap !important;
          flex-shrink: 0 !important;
          background: var(--background, rgba(255, 255, 255, 0.04)) !important;
          border: none !important;
          box-shadow: rgba(255, 255, 255, 0.067) 0px 1px 0px 0px inset, rgba(255, 255, 255, 0.06) 0px 0px 0px 1px inset, rgba(0, 0, 0, 0.3) 0px 1px 2px 0px !important;
          color: rgba(239, 239, 239, 0.9) !important;
          cursor: pointer !important;
          transition: background 0.15s ease, box-shadow 0.15s ease, transform 0.12s ease !important;
        }
        #agy-sidebar-limits-btn.agy-header-capsule:hover {
          background: rgba(255, 255, 255, 0.06) !important;
          box-shadow: rgba(255, 255, 255, 0.09) 0px 1px 0px 0px inset, rgba(255, 255, 255, 0.1) 0px 0px 0px 1px inset, rgba(0, 0, 0, 0.4) 0px 1px 3px 0px !important;
        }
        #agy-sidebar-limits-btn.agy-header-capsule:active {
          transform: scale(0.97) !important;
        }
      \`;
      document.head.appendChild(uxStyle);

      // Translations Dictionary
      const I18N = {
        ru: {
          title: 'Лимиты моделей',
          geminiGroup: 'Модели Gemini',
          claudeGroup: 'Модели Claude и GPT',
          weeklyLimit: 'Недельный лимит',
          fiveHourLimit: '5-часовой лимит',
          resetsIn: (d, h, m) => {
            if (d > 0) return \`Сброс через \${d}д \${h}ч\`;
            if (h > 0) return \`Сброс через \${h}ч \${m}м\`;
            return \`Сброс через \${m}м\`;
          },
          resetsInLive: (d, h, m, s) => {
            if (d > 0) return \`Сброс через \${d}д \${h}ч \${m}м \${s}с\`;
            if (h > 0) return \`Сброс через \${h}ч \${m}м \${s}с\`;
            return \`Сброс через \${m}м \${s}с\`;
          },
          resetsNow: 'Сброс прямо сейчас',
          intervalTitle: 'Интервал обновления',
          colorTitle: 'Оттенок и цвет',
          langTitle: 'Язык / Language',
          placementTitle: 'Режим отображения',
          placementSidebar: 'В верхней панели',
          placementFloating: 'Плавающий виджет',
          pillItemsTitle: 'Элементы в миниатюре',
          gemini5h: 'Gemini (5ч)',
          geminiWeekly: 'Gemini (нед)',
          claude5h: 'Claude (5ч)',
          claudeWeekly: 'Claude (нед)',
          badge5h: '5ч',
          badgeWeekly: 'нед',
          noItemsSelected: 'Ничего не выбрано',
          resetDefault: 'сброс',
          eyedropper: 'Пипетка',
          m1: '1 мин',
          m5: '5 мин',
          m15: '15 мин',
          off: 'Выкл',
          native: 'РОДНОЙ',
          serviceConnecting: 'Подключение к сервису...',
          serviceErr: 'Сервис недоступен',
          scaleTitle: 'Масштаб виджета',
          scaleCompact: 'Мини',
          scaleNormal: 'Обычный',
          scaleLarge: 'Крупный',
          reportBtnTitle: 'Сообщить о непереведенном элементе (Ctrl+V)',
          reportModalTitle: 'Сообщить о непереведенном элементе',
          reportModalDesc: 'Вставьте скриншот по Ctrl+V и кратко опишите проблему',
          reportPastePrompt: 'Нажмите Ctrl+V для вставки скриншота или кликните для выбора файла',
          reportCommentPlaceholder: 'Что не переведено или где это находится (например, в настройках кастомизаций)...',
          reportSendBtn: 'Создать Issue на GitHub',
          reportCancelBtn: 'Отмена',
          reportCopiedNotice: 'Скриншот скопирован в буфер обмена! Вставьте его через Ctrl+V в открывшемся GitHub Issue.',
          reportRemoveImg: 'Удалить снимок',
          soundTitle: 'Звуковые сигналы сброса',
          sound5hLabel: '5-часовой лимит',
          soundWeeklyLabel: 'Недельный лимит',
          soundTest: 'Тест',
          soundDefaultSynth: 'По умолчанию (синтез)',
          soundUpload: 'Свой звук',
          soundChange: 'Сменить',
          soundReset: 'Сбросить на стандартный',
          soundTooBig: 'Файл слишком большой (максимум 2 МБ)',
          settingsModalTitle: 'Настройки виджета лимитов',
          settingsSaveBtn: 'Сохранить',
          settingsSavedNotice: '✓ Сохранено',
          settingsCancelBtn: 'Отмена',
          previewTitle: 'Предпросмотр виджета',
          themeTitle: 'Тема и оформление',
          themeNative: 'Нативный',
          themeGraphite: 'Графит',
          themeBlue: 'Сапфир',
          themeEmerald: 'Изумруд',
          themePurple: 'Аметист',
          themeAmber: 'Янтарь',
          themeCustom: 'Свой цвет',
          tabLimits: 'Виджет',
          tabBackup: 'Резервное копирование',
          backupEnableToggle: 'Автоматическое резервное копирование',
          backupCloudTitle: 'Место сохранения (облако)',
          backupCustomPathPlaceholder: 'Свой путь к папке бэкапа...',
          backupTimeTitle: 'Время запуска',
          backupRetentionTitle: 'Срок хранения архивов',
          backupNeverDeleteLabel: 'Всегда хранить последние копии неактивных проектов',
          backupStatusTitle: 'Статус бэкапа',
          backupLastRun: 'Последний запуск',
          backupNever: 'Никогда',
          backupSuccess: 'Успешно',
          backupProjectsCount: 'Проектов',
          backupSize: 'Размер',
          backupSchedulerActive: 'Планировщик активен',
          backupSchedulerInactive: 'Планировщик отключен',
          backupRunNowBtn: 'Сделать бэкап сейчас',
          backupRunning: 'Создание архивов...',
          backupStatusRunning: 'Архивация выполняется...',
          backupStatusSuccess: 'Успешно',
          backupStatusWarning: 'С предупреждением',
          backupStatusError: 'Ошибка архивации',
          backupCompleted: '✓ Бэкап завершен!',
          backupOpenFolderBtn: 'Открыть папку',
          backupOpenLogBtn: 'Лог бэкапа'
        },
        en: {
          title: 'Model Limits',
          geminiGroup: 'Gemini Models',
          claudeGroup: 'Claude and GPT models',
          weeklyLimit: 'Weekly Limit Remaining',
          fiveHourLimit: 'Five Hour Limit Remaining',
          resetsIn: (d, h, m) => {
            if (d > 0) return \`Resets in \${d}d \${h}h\`;
            if (h > 0) return \`Resets in \${h}h \${m}m\`;
            return \`Resets in \${m}m\`;
          },
          resetsInLive: (d, h, m, s) => {
            if (d > 0) return \`Resets in \${d}d \${h}h \${m}m \${s}s\`;
            if (h > 0) return \`Resets in \${h}h \${m}m \${s}s\`;
            return \`Resets in \${m}m \${s}s\`;
          },
          resetsNow: 'Resets right now',
          intervalTitle: 'Refresh interval',
          colorTitle: 'Tint & color',
          langTitle: 'Language',
          placementTitle: 'Display mode',
          placementSidebar: 'In Top Bar (docked)',
          placementFloating: 'Floating Widget',
          pillItemsTitle: 'Miniature items',
          gemini5h: 'Gemini (5h)',
          geminiWeekly: 'Gemini (wk)',
          claude5h: 'Claude (5h)',
          claudeWeekly: 'Claude (wk)',
          badge5h: '5h',
          badgeWeekly: 'wk',
          noItemsSelected: 'No items selected',
          resetDefault: 'native',
          eyedropper: 'Eyedropper',
          m1: '1m',
          m5: '5m',
          m15: '15m',
          off: 'Off',
          native: 'NATIVE',
          serviceConnecting: 'Connecting to service...',
          serviceErr: 'Service unavailable',
          scaleTitle: 'Widget scale',
          scaleCompact: 'Mini',
          scaleNormal: 'Normal',
          scaleLarge: 'Large',
          reportBtnTitle: 'Report untranslated element (Ctrl+V)',
          reportModalTitle: 'Report untranslated element',
          reportModalDesc: 'Paste screenshot via Ctrl+V and describe the issue',
          reportPastePrompt: 'Press Ctrl+V to paste screenshot or click to choose file',
          reportCommentPlaceholder: 'What is untranslated or where is it located...',
          reportSendBtn: 'Create Issue on GitHub',
          reportCancelBtn: 'Cancel',
          reportCopiedNotice: 'Screenshot copied to clipboard! Paste it via Ctrl+V into the GitHub Issue description.',
          reportRemoveImg: 'Remove image',
          soundTitle: 'Reset sound alerts',
          sound5hLabel: '5-hour limit reset alert',
          soundWeeklyLabel: 'Weekly limit reset alert',
          soundTest: 'Test',
          soundDefaultSynth: 'Default (synthesizer)',
          soundUpload: 'Custom sound',
          soundChange: 'Change',
          soundReset: 'Reset to default',
          soundTooBig: 'File is too large (max 2 MB)',
          settingsModalTitle: 'Model Limits Settings',
          settingsSaveBtn: 'Save',
          settingsSavedNotice: '✓ Saved',
          settingsCancelBtn: 'Cancel',
          previewTitle: 'Widget preview',
          themeTitle: 'Theme & color',
          themeNative: 'Native',
          themeGraphite: 'Graphite',
          themeBlue: 'Sapphire',
          themeEmerald: 'Emerald',
          themePurple: 'Amethyst',
          themeAmber: 'Amber',
          themeCustom: 'Custom',
          tabLimits: 'Widget',
          tabBackup: 'Backup Manager',
          backupEnableToggle: 'Automatic backup',
          backupCloudTitle: 'Backup destination (Cloud)',
          backupCustomPathPlaceholder: 'Custom backup folder path...',
          backupTimeTitle: 'Scheduled time',
          backupRetentionTitle: 'Retention period',
          backupNeverDeleteLabel: 'Always keep latest copy of inactive projects',
          backupStatusTitle: 'Backup status',
          backupLastRun: 'Last run',
          backupNever: 'Never',
          backupSuccess: 'Success',
          backupProjectsCount: 'Projects',
          backupSize: 'Size',
          backupSchedulerActive: 'Scheduler active',
          backupSchedulerInactive: 'Scheduler disabled',
          backupRunNowBtn: 'Run backup now',
          backupRunning: 'Creating archives...',
          backupStatusRunning: 'Archiving in progress...',
          backupStatusSuccess: 'Success',
          backupStatusWarning: 'With warnings',
          backupStatusError: 'Backup error',
          backupCompleted: '✓ Backup completed!',
          backupOpenFolderBtn: 'Open folder',
          backupOpenLogBtn: 'Backup log'
        }
      };

      let currentLang = (diskConfig && diskConfig.lang) || localStorage.getItem('agy_lang') || localStorage.getItem('agy_limits_lang') || 'ru';
      localStorage.setItem('agy_lang', currentLang);

      function t(key, ...args) {
        const dict = I18N[currentLang] || I18N.ru;
        const val = dict[key] || I18N.en[key] || key;
        return typeof val === 'function' ? val(...args) : val;
      }

      function getQuotaService() {
        const root = document.querySelector('#root') || document.body;
        const key = Object.keys(root).find(k => k.startsWith('__reactFiber') || k.startsWith('__reactContainer'));
        if (!key) return null;
        let queue = [root[key]];
        while (queue.length > 0) {
          let node = queue.shift();
          if (!node) continue;
          if (node.memoizedProps && node.memoizedProps.value) {
            const val = node.memoizedProps.value;
            if (val.retrieveUserQuotaSummary) return val;
            if (val.core?.cloudCodeService?.retrieveUserQuotaSummary) return val.core.cloudCodeService;
          }
          if (node.child) queue.push(node.child);
          if (node.sibling) queue.push(node.sibling);
        }
        return null;
      }

      function formatReset(seconds) {
        if (!seconds) return '';
        const now = Math.floor(Date.now() / 1000);
        const diff = Math.max(0, parseInt(seconds) - now);
        const days = Math.floor(diff / 86400);
        const hours = Math.floor((diff % 86400) / 3600);
        const mins = Math.floor((diff % 3600) / 60);
        return t('resetsIn', days, hours, mins);
      }

      function formatResetLive(seconds) {
        if (!seconds) return '';
        const now = Math.floor(Date.now() / 1000);
        const diff = Math.max(0, parseInt(seconds) - now);
        if (diff === 0) return t('resetsNow');
        const days = Math.floor(diff / 86400);
        const hours = Math.floor((diff % 86400) / 3600);
        const mins = Math.floor((diff % 3600) / 60);
        const secs = diff % 60;
        return t('resetsInLive', days, hours, mins, secs);
      }

      function getColor(fraction) {
        if (fraction < 0.10) return '#ef4444';
        if (fraction < 0.25) return '#eab308';
        return '#34d399';
      }

      function hexToRgb(hex) {
        let clean = hex.replace('#', '');
        if (clean.length === 3) clean = clean.split('').map(c => c + c).join('');
        const num = parseInt(clean, 16);
        return {
          r: (num >> 16) & 255,
          g: (num >> 8) & 255,
          b: num & 255
        };
      }

      // Native Vector Icons (Anti-Emoji UI System)
      const GEAR_ICON_SVG = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle;"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
      const BELL_ICON_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle;"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
      const SPARK_ICON_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle;"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z"/></svg>';
      const MUSIC_ICON_SVG = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle;"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
      const SYNTH_ICON_SVG = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle;"><path d="M2 10v4M6 7v10M10 4v16M14 8v8M18 6v12M22 10v4"/></svg>';
      const RELOAD_ICON_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle;"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>';
      const GLOBE_ICON_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle;"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
      const SAVE_ICON_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle;"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>';
      const CHECK_ICON_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle;"><polyline points="20 6 9 17 4 12"/></svg>';
      const CLOSE_ICON_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle;"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
      const ALERT_ICON_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle; flex-shrink: 0;"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
      const CLOCK_ICON_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle; flex-shrink: 0;"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
      const CAMERA_ICON_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle; flex-shrink: 0;"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>';
      const HANDOFF_ICON_SVG = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: middle;"><path d="M5 12h14M12 5l7 7-7 7"/></svg>';

      // Live Tooltip element
      const tooltip = document.createElement('div');
      tooltip.id = 'agy-limits-tooltip';
      tooltip.style.cssText = \`
        position: fixed;
        display: none;
        opacity: 0;
        pointer-events: none;
        z-index: 10000000;
        background: rgba(18, 16, 17, 0.94);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border: 1px solid rgba(255, 255, 255, 0.08);
        box-shadow: 0 16px 36px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.04);
        border-radius: 9px;
        padding: 7px 11px;
        font-family: "Google Sans Flex", "Google Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        color: #EFEFEF;
        font-size: 11px;
        user-select: none;
        white-space: nowrap;
        transition: opacity 0.12s cubic-bezier(0.16, 1, 0.3, 1), transform 0.12s cubic-bezier(0.16, 1, 0.3, 1);
        transform: translateY(2px);
      \`;
      document.body.appendChild(tooltip);

      let tooltipTimer = null;
      let activeBadge = null;

      function updateActiveTooltip() {
        if (!activeBadge) return;
        const resetSec = activeBadge.dataset.reset;
        const title = activeBadge.dataset.title;
        const liveText = formatResetLive(resetSec);

        let etaText = '';
        if (resetSec) {
          const resetMs = parseInt(resetSec, 10) * 1000;
          if (resetMs > Date.now()) {
            const date = new Date(resetMs);
            const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const isToday = date.toDateString() === new Date().toDateString();
            if (isToday) {
              etaText = currentLang === 'ru' ? \`в \${timeStr}\` : \`at \${timeStr}\`;
            } else {
              const dayStr = date.toLocaleDateString(currentLang === 'ru' ? 'ru-RU' : 'en-US', { weekday: 'short' });
              etaText = currentLang === 'ru' ? \`\${dayStr}, в \${timeStr}\` : \`\${dayStr}, at \${timeStr}\`;
            }
          }
        }

        const fullTimeStr = liveText ? (liveText + (etaText ? \` (\${etaText})\` : '')) : t('resetsNow');

        tooltip.innerHTML = \`
          <div style="font-weight: 600; font-size: 11px; color: #f4f4f5; margin-bottom: 2px;">\${title}</div>
          <div style="font-size: 10px; color: #a1a1aa; display: flex; align-items: center; gap: 4.5px;" class="agy-tabular-nums">
            \${CLOCK_ICON_SVG}
            <span class="agy-tabular-nums">\${fullTimeStr}</span>
          </div>
        \`;
      }

      function showBadgeTooltip(badge) {
        activeBadge = badge;
        updateActiveTooltip();

        tooltip.style.display = 'block';
        badge.style.background = 'rgba(255, 255, 255, 0.12)';
        badge.style.borderColor = 'rgba(255, 255, 255, 0.2)';

        const badgeRect = badge.getBoundingClientRect();
        const tipRect = tooltip.getBoundingClientRect();

        let top = badgeRect.top - tipRect.height - 7;
        if (badgeRect.top < window.innerHeight / 2 || top < 10) {
          top = badgeRect.bottom + 8;
          tooltip.style.transform = 'translateY(-2px)';
        } else {
          tooltip.style.transform = 'translateY(0px)';
        }

        let left = badgeRect.left + (badgeRect.width - tipRect.width) / 2;
        left = Math.max(10, Math.min(window.innerWidth - tipRect.width - 10, left));

        tooltip.style.top = top + 'px';
        tooltip.style.left = left + 'px';
        tooltip.style.opacity = '1';

        if (tooltipTimer) clearInterval(tooltipTimer);
        tooltipTimer = setInterval(updateActiveTooltip, 1000);
      }

      function hideBadgeTooltip() {
        if (activeBadge) {
          activeBadge.style.background = 'rgba(255, 255, 255, 0.06)';
          activeBadge.style.borderColor = 'rgba(255, 255, 255, 0.08)';
          activeBadge = null;
        }
        if (tooltipTimer) {
          clearInterval(tooltipTimer);
          tooltipTimer = null;
        }
        tooltip.style.opacity = '0';
        setTimeout(() => {
          if (!activeBadge) tooltip.style.display = 'none';
        }, 150);
      }

      const container = document.createElement('div');
      container.id = 'agy-limits-floating-panel';

      const THEME_PRESETS = {
        native: {
          key: 'native',
          nameRu: 'Нативный',
          nameEn: 'Native',
          bg: '#121011',
          border: '1px solid rgba(255, 255, 255, 0.07)',
          boxShadow: '0 28px 72px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.05)',
          accent: '#FF2172',
          badgeBg: 'rgba(255, 255, 255, 0.06)'
        },
        graphite: {
          key: 'graphite',
          nameRu: 'Графит',
          nameEn: 'Graphite',
          bg: '#202124',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 28px 72px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.05)',
          accent: '#9aa0a6',
          badgeBg: 'rgba(255, 255, 255, 0.08)'
        },
        blue: {
          key: 'blue',
          nameRu: 'Сапфир',
          nameEn: 'Sapphire',
          bg: 'linear-gradient(145deg, #0b1329 0%, #172554 100%)',
          border: '1px solid rgba(59, 130, 246, 0.45)',
          boxShadow: '0 28px 72px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(59, 130, 246, 0.2)',
          accent: '#60a5fa',
          badgeBg: 'rgba(59, 130, 246, 0.15)'
        },
        emerald: {
          key: 'emerald',
          nameRu: 'Изумруд',
          nameEn: 'Emerald',
          bg: 'linear-gradient(145deg, #041f17 0%, #064e3b 100%)',
          border: '1px solid rgba(16, 185, 129, 0.45)',
          boxShadow: '0 28px 72px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(16, 185, 129, 0.2)',
          accent: '#34d399',
          badgeBg: 'rgba(16, 185, 129, 0.15)'
        },
        purple: {
          key: 'purple',
          nameRu: 'Аметист',
          nameEn: 'Amethyst',
          bg: 'linear-gradient(145deg, #180b2c 0%, #4c1d95 100%)',
          border: '1px solid rgba(139, 92, 246, 0.45)',
          boxShadow: '0 28px 72px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(139, 92, 246, 0.2)',
          accent: '#a78bfa',
          badgeBg: 'rgba(139, 92, 246, 0.15)'
        },
        amber: {
          key: 'amber',
          nameRu: 'Янтарь',
          nameEn: 'Amber',
          bg: 'linear-gradient(145deg, #241403 0%, #78350f 100%)',
          border: '1px solid rgba(245, 158, 11, 0.45)',
          boxShadow: '0 28px 72px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(245, 158, 11, 0.2)',
          accent: '#fbbf24',
          badgeBg: 'rgba(245, 158, 11, 0.15)'
        }
      };

      function getThemeStyle(keyOrHex) {
        if (THEME_PRESETS[keyOrHex]) return THEME_PRESETS[keyOrHex];
        const hex = (keyOrHex && keyOrHex.startsWith('#')) ? keyOrHex : '#BD9574';
        const { r, g, b } = hexToRgb(hex);
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const isLight = lum > 0.6;
        return {
          key: 'custom',
          nameRu: 'Свой цвет',
          nameEn: 'Custom',
          bg: hex,
          border: isLight ? '1px solid rgba(0, 0, 0, 0.2)' : '1px solid rgba(255, 255, 255, 0.1)',
          boxShadow: isLight ? '0 12px 32px rgba(0, 0, 0, 0.15)' : '0 28px 72px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.05)',
          accent: hex,
          color: isLight ? '#18181b' : '#EFEFEF'
        };
      }

      let currentPlacement = (diskConfig && diskConfig.placement) || localStorage.getItem('agy_limits_placement') || 'sidebar';
      let currentTint = (diskConfig && diskConfig.tint) || localStorage.getItem('agy_limits_tint') || 'native';
      let currentScale = (diskConfig && diskConfig.scale) || localStorage.getItem('agy_limits_scale') || 'normal';
      let currentIntervalMs = (diskConfig && diskConfig.intervalMs) || parseInt(localStorage.getItem('agy_limits_interval') || '15000', 10);
      let sound5hEnabled = (diskConfig && typeof diskConfig.sound5h === 'boolean') ? diskConfig.sound5h : (localStorage.getItem('agy_sound_5h') !== 'false');
      let soundWeeklyEnabled = (diskConfig && typeof diskConfig.soundWeekly === 'boolean') ? diskConfig.soundWeekly : (localStorage.getItem('agy_sound_weekly') !== 'false');
      let sound5hCustom = (diskConfig && diskConfig.sound5hCustom) || localStorage.getItem('agy_sound_5h_custom') || null;
      let sound5hCustomName = (diskConfig && diskConfig.sound5hCustomName) || localStorage.getItem('agy_sound_5h_custom_name') || '';
      let soundWeeklyCustom = (diskConfig && diskConfig.soundWeeklyCustom) || localStorage.getItem('agy_sound_weekly_custom') || null;
      let soundWeeklyCustomName = (diskConfig && diskConfig.soundWeeklyCustomName) || localStorage.getItem('agy_sound_weekly_custom_name') || '';
      let prevBucketFractions = null;

      function applyThemeColor(val, commit = true) {
        const tint = val || 'native';
        if (commit) currentTint = tint;
        const st = getThemeStyle(tint);
        container.style.background = st.bg;
        container.style.border = st.border;
        container.style.boxShadow = st.boxShadow;
        container.style.color = st.color || '#f4f4f5';
        const sbBtn = document.getElementById('agy-sidebar-limits-btn');
        if (sbBtn && sbBtn.classList.contains('agy-header-capsule')) {
          if (tint !== 'native') {
            sbBtn.style.setProperty('background', st.bg, 'important');
            sbBtn.style.setProperty('color', st.color || '#f4f4f5', 'important');
          } else {
            sbBtn.style.removeProperty('background');
            sbBtn.style.removeProperty('color');
          }
        }
      }

      async function saveAllSettingsToDisk(cfg) {
        try {
          localStorage.setItem('agy_limits_placement', currentPlacement);
          localStorage.setItem('agy_limits_tint', currentTint);
          localStorage.setItem('agy_limits_pill_items', JSON.stringify(pillItems));
          localStorage.setItem('agy_limits_scale', currentScale);
          localStorage.setItem('agy_limits_interval', String(currentIntervalMs));
          localStorage.setItem('agy_sound_5h', sound5hEnabled ? 'true' : 'false');
          localStorage.setItem('agy_sound_weekly', soundWeeklyEnabled ? 'true' : 'false');
          if (sound5hCustom) localStorage.setItem('agy_sound_5h_custom', sound5hCustom);
          else localStorage.removeItem('agy_sound_5h_custom');
          localStorage.setItem('agy_sound_5h_custom_name', sound5hCustomName || '');
          if (soundWeeklyCustom) localStorage.setItem('agy_sound_weekly_custom', soundWeeklyCustom);
          else localStorage.removeItem('agy_sound_weekly_custom');
          localStorage.setItem('agy_sound_weekly_custom_name', soundWeeklyCustomName || '');
          localStorage.setItem('agy_limits_lang', currentLang);
          localStorage.setItem('agy_lang', currentLang);
        } catch (e) {}

        const payload = {
          placement: currentPlacement,
          tint: currentTint,
          pillItems,
          scale: currentScale,
          intervalMs: currentIntervalMs,
          sound5h: sound5hEnabled,
          soundWeekly: soundWeeklyEnabled,
          sound5hCustom,
          sound5hCustomName,
          soundWeeklyCustom,
          soundWeeklyCustomName,
          lang: currentLang,
          position: (function() {
            try { return JSON.parse(localStorage.getItem('agy_limits_pos')); } catch(e){ return null; }
          })()
        };

        try {
          await fetch('http://127.0.0.1:9229/api/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
        } catch (e) {
          console.warn('[Companion Sync] HTTP server unreachable, cached in localStorage:', e.message);
        }
      }

      container.style.cssText = \`
        position: fixed;
        width: 280px;
        border-radius: 14px;
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        padding: 12px 14px;
        color: #EFEFEF;
        font-family: "Google Sans Flex", "Google Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 12px;
        z-index: 9999999;
        user-select: none;
        box-sizing: border-box;
        box-shadow: 0 28px 72px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.05);
        transition: width 0.2s cubic-bezier(0.16, 1, 0.3, 1), padding 0.2s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.15s cubic-bezier(0.16, 1, 0.3, 1), background 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      \`;

      let isCollapsed = localStorage.getItem('agy_limits_collapsed') === 'true';

      // Web Audio API Sound Synthesizer (100% offline fallback)
      function playSynthesizedSound(type) {
        try {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          if (!AudioContextClass) return;
          const ctx = new AudioContextClass();

          if (type === '5h') {
            // Pleasant ascending 2-tone chime: D5 (587.33 Hz) -> A5 (880 Hz)
            const notes = [
              { freq: 587.33, start: 0, duration: 0.15 },
              { freq: 880.00, start: 0.12, duration: 0.35 }
            ];
            notes.forEach(n => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(n.freq, ctx.currentTime + n.start);
              gain.gain.setValueAtTime(0.001, ctx.currentTime + n.start);
              gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + n.start + 0.02);
              gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + n.start + n.duration);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(ctx.currentTime + n.start);
              osc.stop(ctx.currentTime + n.start + n.duration);
            });
          } else if (type === 'weekly') {
            // Triumphant 4-note major chord arpeggio: C5 -> E5 -> G5 -> C6
            const notes = [
              { freq: 523.25, start: 0, duration: 0.2 },
              { freq: 659.25, start: 0.1, duration: 0.25 },
              { freq: 783.99, start: 0.2, duration: 0.3 },
              { freq: 1046.50, start: 0.3, duration: 0.5 }
            ];
            notes.forEach(n => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(n.freq, ctx.currentTime + n.start);
              gain.gain.setValueAtTime(0.001, ctx.currentTime + n.start);
              gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + n.start + 0.03);
              gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + n.start + n.duration);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(ctx.currentTime + n.start);
              osc.stop(ctx.currentTime + n.start + n.duration);
            });
          }
        } catch (e) {
          console.warn('[Antigravity Sound Error]', e);
        }
      }

      // Play alert: uses custom user sound if configured, otherwise synthesizer
      function playResetSound(type) {
        try {
          const customData = (type === '5h')
            ? localStorage.getItem('agy_sound_5h_custom')
            : localStorage.getItem('agy_sound_weekly_custom');

          if (customData) {
            const audio = new Audio(customData);
            audio.volume = 0.85;
            audio.play().catch(err => {
              console.warn('[Antigravity Custom Audio Error, falling back to synth]', err);
              playSynthesizedSound(type);
            });
            return;
          }
        } catch (e) {
          console.warn('[Antigravity Audio Error]', e);
        }
        playSynthesizedSound(type);
      }

      function handleSoundUpload(type, file) {
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
          alert(t('soundTooBig'));
          return;
        }
        const reader = new FileReader();
        reader.onload = (evt) => {
          try {
            const dataUrl = evt.target.result;
            if (type === '5h') {
              localStorage.setItem('agy_sound_5h_custom', dataUrl);
              localStorage.setItem('agy_sound_5h_custom_name', file.name);
            } else {
              localStorage.setItem('agy_sound_weekly_custom', dataUrl);
              localStorage.setItem('agy_sound_weekly_custom_name', file.name);
            }
            renderSettingsContent();
            updateSettingsButtons();
            playResetSound(type);
          } catch (err) {
            console.error('[Antigravity Sound Storage Error]', err);
            alert('Ошибка сохранения звука: возможно, превышен лимит localStorage.');
          }
        };
        reader.readAsDataURL(file);
      }

      function resetSoundToDefault(type) {
        if (type === '5h') {
          localStorage.removeItem('agy_sound_5h_custom');
          localStorage.removeItem('agy_sound_5h_custom_name');
        } else {
          localStorage.removeItem('agy_sound_weekly_custom');
          localStorage.removeItem('agy_sound_weekly_custom_name');
        }
        renderSettingsContent();
        updateSettingsButtons();
        playResetSound(type);
      }

      // Official Brand SVGs
      const GEMINI_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" style="display: inline-block; vertical-align: middle; flex-shrink: 0; opacity: 0.72;" title="Google Gemini"><path d="M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81" fill="currentColor"/></svg>';
      const CLAUDE_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="#D97757" style="display: inline-block; vertical-align: middle; flex-shrink: 0;" title="Claude (Anthropic)"><path d="m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z"/></svg>';

      // Miniature Pill items preferences
      const DEFAULT_PILL_ITEMS = ['gemini_5h', 'gemini_weekly', 'claude_5h', 'claude_weekly'];
      let pillItems;
      if (diskConfig && Array.isArray(diskConfig.pillItems) && diskConfig.pillItems.length > 0) {
        pillItems = diskConfig.pillItems;
      } else {
        try {
          pillItems = JSON.parse(localStorage.getItem('agy_limits_pill_items') || 'null');
          if (!Array.isArray(pillItems) || pillItems.length === 0) pillItems = DEFAULT_PILL_ITEMS;
        } catch (e) {
          pillItems = DEFAULT_PILL_ITEMS;
        }
      }

      function keyToI18n(key) {
        switch (key) {
          case 'gemini_5h': return 'gemini5h';
          case 'gemini_weekly': return 'geminiWeekly';
          case 'claude_5h': return 'claude5h';
          case 'claude_weekly': return 'claudeWeekly';
        }
        return key;
      }

      // Header
      const header = document.createElement('div');
      header.id = 'agy-panel-header';
      header.style.cssText = 'display: flex; align-items: center; justify-content: space-between; padding-bottom: 8px; margin-bottom: 9px; border-bottom: 1px solid rgba(255, 255, 255, 0.06); cursor: move;';
      header.innerHTML = \`
        <div style="display: flex; align-items: center; gap: 6px;">
          <svg style="width: 14px; height: 14px; color: #a1a1aa;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
          </svg>
          <span id="agy-title-text" style="font-weight: 500; font-size: 12.5px; color: #EFEFEF; letter-spacing: -0.1px;">\${t('title')}</span>
          <span id="agy-header-step-count" style="display: none; font-size: 9.5px; font-weight: 600; padding: 1.5px 5px; border-radius: 5px; background: rgba(255, 255, 255, 0.065); border: 1px solid rgba(255, 255, 255, 0.06); color: rgba(239, 239, 239, 0.85); margin-left: 2px;"></span>
        </div>
        <div style="display: flex; gap: 3px; align-items: center;">
          <button id="agy-report-btn" class="agy-tactile-btn" title="\${t('reportBtnTitle')}" style="background: none; border: none; color: #85858b; cursor: pointer; padding: 4px 6px; border-radius: 6px; font-size: 11px; line-height: 1; transition: background 0.12s, color 0.12s; display: flex; align-items: center; justify-content: center;">
            <svg style="width: 13px; height: 13px; pointer-events: none;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"></path>
              <circle cx="12" cy="13" r="3"></circle>
            </svg>
          </button>
          <button id="agy-gear-btn" class="agy-tactile-btn" title="Настройки" style="background: none; border: none; color: #85858b; cursor: pointer; padding: 4px 6px; border-radius: 6px; font-size: 11px; line-height: 1; transition: background 0.12s, color 0.12s; display: flex; align-items: center; justify-content: center;">
            <svg style="width: 13px; height: 13px; pointer-events: none;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
          </button>
          <button id="agy-refresh-btn" class="agy-tactile-btn" title="Обновить" style="background: none; border: none; color: #85858b; cursor: pointer; padding: 4px 6px; border-radius: 6px; font-size: 11px; line-height: 1; transition: background 0.12s, color 0.12s; display: flex; align-items: center; justify-content: center;">
            <svg style="width: 13px; height: 13px; pointer-events: none;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path>
            </svg>
          </button>
          <button id="agy-collapse-btn" class="agy-tactile-btn" title="Свернуть / Развернуть" style="background: none; border: none; color: #85858b; cursor: pointer; padding: 4px 6px; border-radius: 6px; font-size: 12px; line-height: 1; transition: background 0.12s, color 0.12s;">─</button>
          <button id="agy-close-btn" class="agy-tactile-btn" title="\${currentLang === 'ru' ? 'Скрыть (Alt+L)' : 'Hide (Alt+L)'}" aria-label="\${currentLang === 'ru' ? 'Скрыть (Alt+L)' : 'Hide (Alt+L)'}" style="background: none; border: none; color: #6b6b72; cursor: pointer; padding: 4px 6px; border-radius: 6px; font-size: 13px; line-height: 1; transition: background 0.12s, color 0.12s;">×</button>
        </div>
      \`;

      // ==========================================
      // In-Widget Settings Panel (Compact & Neat)
      // ==========================================
      const oldModalBackdrop = document.getElementById('agy-settings-modal-backdrop');
      if (oldModalBackdrop) oldModalBackdrop.remove();

      let isSettingsOpen = false;
      let wasCollapsedBeforeSettings = false;
      let draftSettings = null;
      let draftBackupSettings = null;
      let currentBackupConfig = (function() {
        try {
          const cached = localStorage.getItem('agy_backup_config');
          if (cached) {
            return Object.assign({}, diskBackupConfig || {}, JSON.parse(cached));
          }
        } catch (e) {}
        return Object.assign({}, diskBackupConfig || {});
      })();
      let activeSettingsTab = (function() {
        try { return localStorage.getItem('agy_settings_active_tab') || 'limits'; } catch(e) { return 'limits'; }
      })();
      let backupStatusData = null;
      let isBackupRunning = false;
      let backupPollInterval = null;
      let backupJustFinishedAt = 0;
      let backupCompletedNotice = null;

      async function fetchBackupStatus() {
        try {
          const res = await fetch('http://127.0.0.1:9229/api/backup/status').then(r => r.json());
          if (res && res.ok && res.status) {
            backupStatusData = res.status;
            if (res.status.isRunning) {
              isBackupRunning = true;
            } else if (isBackupRunning && !backupPollInterval) {
              isBackupRunning = false;
            }
            if (res.status.config) {
              currentBackupConfig = Object.assign({}, currentBackupConfig, res.status.config);
              try {
                localStorage.setItem('agy_backup_config', JSON.stringify(currentBackupConfig));
              } catch (e) {}
              if (draftBackupSettings) {
                draftBackupSettings.enabled = currentBackupConfig.enabled;
                draftBackupSettings.cloudProvider = currentBackupConfig.cloudProvider;
                draftBackupSettings.customPath = currentBackupConfig.customPath;
                draftBackupSettings.backupTime = currentBackupConfig.backupTime;
                draftBackupSettings.retentionDays = currentBackupConfig.retentionDays;
                draftBackupSettings.neverDeleteInactiveLastVersions = currentBackupConfig.neverDeleteInactiveLastVersions;
              }
            }
            if (activeSettingsTab === 'backup' && isSettingsOpen) {
              renderSettingsContent();
            }
          }
        } catch (e) {
          console.warn('[Backup Status] Error fetching status:', e.message);
        }
      }

      function switchLanguage(lang) {
        currentLang = lang;
        localStorage.setItem('agy_limits_lang', lang);
        localStorage.setItem('agy_lang', lang);
        window.dispatchEvent(new CustomEvent('agy-language-change', { detail: { lang } }));
        header.querySelector('#agy-title-text').textContent = isSettingsOpen ? t('settingsModalTitle') : t('title');
        const cBtn = header.querySelector('#agy-close-btn');
        if (cBtn) {
          cBtn.title = lang === 'ru' ? 'Скрыть (Alt+L)' : 'Hide (Alt+L)';
          cBtn.setAttribute('aria-label', lang === 'ru' ? 'Скрыть (Alt+L)' : 'Hide (Alt+L)');
        }
        updateSidebarButtonState(isVisible);
        updateLimits();
      }

      const settingsPanel = document.createElement('div');
      settingsPanel.id = 'agy-panel-settings';
      settingsPanel.setAttribute('role', 'dialog');
      settingsPanel.setAttribute('aria-modal', 'true');
      settingsPanel.style.cssText = \`
        display: none;
        flex-direction: column;
        gap: 8px;
        max-height: 380px;
        overflow-y: auto;
        overflow-x: hidden;
        padding-right: 2px;
        font-size: 11px;
        box-sizing: border-box;
        scrollbar-width: thin;
        scrollbar-color: rgba(255, 255, 255, 0.2) transparent;
      \`;

      function renderSettingsContent() {
        if (!draftSettings) return;
        const d = draftSettings;
        const b = draftBackupSettings || currentBackupConfig || {
          enabled: false,
          cloudProvider: 'auto',
          customPath: '',
          backupTime: '22:00',
          retentionDays: 7,
          neverDeleteInactiveLastVersions: true
        };

        const clouds = (backupStatusData && backupStatusData.clouds) || [
          { id: 'onedrive', name: 'OneDrive', available: false },
          { id: 'gdrive', name: 'Google Drive', available: false },
          { id: 'yandex', name: 'Yandex.Disk', available: false },
          { id: 'dropbox', name: 'Dropbox', available: false },
          { id: 'local', name: 'Local Fallback', available: true }
        ];

        const lastBackup = backupStatusData && backupStatusData.lastBackup;
        const isRunning = Boolean((backupStatusData && backupStatusData.isRunning) || isBackupRunning);
        const isJustFinished = Boolean(backupJustFinishedAt && (Date.now() - backupJustFinishedAt < 3500));

        let lastRunFormatted = t('backupNever');
        let statusBadgeColor = '#71717a';
        let statusBadgeIcon = '○';

        if (lastBackup && lastBackup.lastRunTime) {
          try {
            const dt = new Date(lastBackup.lastRunTime);
            const now = new Date();
            const isToday = dt.toDateString() === now.toDateString();
            const timeStr = dt.toLocaleTimeString(currentLang === 'ru' ? 'ru-RU' : 'en-US', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit'
            });

            if (isToday) {
              lastRunFormatted = (currentLang === 'ru' ? 'Сегодня, ' : 'Today, ') + timeStr;
            } else {
              const dateStr = dt.toLocaleDateString(currentLang === 'ru' ? 'ru-RU' : 'en-US', {
                day: '2-digit',
                month: '2-digit'
              });
              lastRunFormatted = dateStr + ', ' + timeStr;
            }
          } catch (e) {
            lastRunFormatted = String(lastBackup.lastRunTime);
          }

          if (isRunning) {
            statusBadgeColor = '#3b82f6';
            statusBadgeIcon = '⏳';
          } else if (lastBackup.status === 'success') {
            statusBadgeColor = '#22c55e';
            statusBadgeIcon = '✓';
          } else if (lastBackup.status === 'warning') {
            statusBadgeColor = '#eab308';
            statusBadgeIcon = '▲';
          } else {
            statusBadgeColor = '#ef4444';
            statusBadgeIcon = '✕';
          }
        } else if (isRunning) {
          statusBadgeColor = '#3b82f6';
          statusBadgeIcon = '⏳';
          lastRunFormatted = t('backupStatusRunning');
        }

        let noticeHtml = '';
        if (backupCompletedNotice) {
          noticeHtml = '<div style="margin-top: 3px; padding: 4px 6px; border-radius: 4px; font-size: 9px; background: ' + backupCompletedNotice.bg + '; border: 1px solid ' + backupCompletedNotice.border + '; color: ' + backupCompletedNotice.color + '; display: flex; align-items: center; gap: 4px; line-height: 1.3;">'
            + '<span style="font-weight: 600;">' + backupCompletedNotice.icon + '</span>'
            + '<span>' + backupCompletedNotice.text + '</span>'
            + '</div>';
        } else if (isRunning) {
          noticeHtml = '<div style="margin-top: 3px; padding: 4px 6px; border-radius: 4px; font-size: 9px; background: rgba(59, 130, 246, 0.1); border: 1px solid rgba(59, 130, 246, 0.25); color: #93c5fd; display: flex; align-items: center; gap: 4px; line-height: 1.3;">'
            + '<span>⏳</span>'
            + '<span>' + (currentLang === 'ru' ? 'Идет сканирование и архивация проектов...' : 'Scanning and compressing projects...') + '</span>'
            + '</div>';
        }

        let runBtnText = t('backupRunNowBtn');
        let runBtnBg = 'rgba(37,99,235,0.2)';
        let runBtnBorder = 'rgba(37,99,235,0.5)';
        let runBtnColor = '#93c5fd';

        if (isJustFinished) {
          runBtnText = t('backupCompleted');
          runBtnBg = 'rgba(34,197,94,0.25)';
          runBtnBorder = 'rgba(34,197,94,0.55)';
          runBtnColor = '#86efac';
        } else if (isRunning) {
          runBtnText = t('backupRunning');
          runBtnBg = 'rgba(255,255,255,0.06)';
          runBtnBorder = 'rgba(255,255,255,0.15)';
          runBtnColor = '#a1a1aa';
        }

        const projectsCount = (lastBackup && (lastBackup.projectsProcessed !== undefined ? lastBackup.projectsProcessed : lastBackup.archivesCreated)) || (diskBackupConfig && diskBackupConfig.lastBackupCount) || 0;
        const totalBytes = (lastBackup && lastBackup.totalSizeBytes) || 0;
        let sizeText = '0 MB';
        if (totalBytes > 0) {
          sizeText = (totalBytes / (1024 * 1024)).toFixed(1) + ' MB';
        } else if (diskBackupConfig && diskBackupConfig.lastBackupSizeMb) {
          sizeText = diskBackupConfig.lastBackupSizeMb + ' MB';
        }

        const schedStatusActive = Boolean(b.enabled && (!backupStatusData || !backupStatusData.scheduler || backupStatusData.scheduler.exists));
        const schedStatusText = schedStatusActive ? t('backupSchedulerActive') : t('backupSchedulerInactive');

        settingsPanel.innerHTML = \`
          <!-- Settings Flyout Tabs -->
          <div style="display: flex; gap: 4px; padding-bottom: 6px; border-bottom: 1px solid rgba(255,255,255,0.08); margin-bottom: 6px;">
            <button id="agy-tab-limits" class="agy-tactile-btn" style="flex: 1; padding: 4px 6px; border-radius: 5px; font-size: 10px; font-weight: \${activeSettingsTab === 'limits' ? '600' : '400'}; background: \${activeSettingsTab === 'limits' ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.03)'}; border: 1px solid \${activeSettingsTab === 'limits' ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.06)'}; color: \${activeSettingsTab === 'limits' ? '#fff' : '#a1a1aa'}; cursor: pointer; text-align: center;">
              \${t('tabLimits')}
            </button>
            <button id="agy-tab-backup" class="agy-tactile-btn" style="flex: 1; padding: 4px 6px; border-radius: 5px; font-size: 10px; font-weight: \${activeSettingsTab === 'backup' ? '600' : '400'}; background: \${activeSettingsTab === 'backup' ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.03)'}; border: 1px solid \${activeSettingsTab === 'backup' ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.06)'}; color: \${activeSettingsTab === 'backup' ? '#fff' : '#a1a1aa'}; cursor: pointer; text-align: center;">
              \${t('tabBackup')}
            </button>
          </div>

          \${activeSettingsTab === 'limits' ? \`
          <!-- Section 1: Themes & Colors -->
          <div>
            <div style="color: #a1a1aa; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px; margin-bottom: 5px;">\${t('themeTitle')}</div>
            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-bottom: 6px;">
              \${Object.values(THEME_PRESETS).map(p => {
                const isSel = d.tint === p.key;
                return \`
                  <button class="agy-theme-preset-btn agy-tactile-btn" data-key="\${p.key}" style="padding: 4px 6px; border-radius: 5px; font-size: 10px; cursor: pointer; text-align: left; display: flex; align-items: center; justify-content: space-between; background: \${isSel ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.03)'}; border: 1px solid \${isSel ? (p.accent || '#fff') : 'rgba(255,255,255,0.08)'}; color: \${isSel ? '#fff' : '#a1a1aa'};">
                    <span style="display: flex; align-items: center; gap: 5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                      <span style="width: 8px; height: 8px; border-radius: 50%; background: \${p.accent}; display: inline-block; flex-shrink: 0;"></span>
                      <span>\${currentLang === 'ru' ? p.nameRu : p.nameEn}</span>
                    </span>
                    \${isSel ? '<span style="color: #22c55e; display: inline-flex; align-items: center;">' + CHECK_ICON_SVG + '</span>' : ''}
                  </button>
                \`;
              }).join('')}
            </div>

            <!-- Custom Color / Eyedropper -->
            <div id="agy-settings-custom-color-row" style="display: flex; align-items: center; justify-content: space-between; padding: 4px 6px; background: \${d.tint.startsWith('#') ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.02)'}; border: 1px solid \${d.tint.startsWith('#') ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.06)'}; border-radius: 5px; transition: all 0.12s;">
              <span style="color: \${d.tint.startsWith('#') ? '#fff' : '#71717a'}; font-size: 10px; display: flex; align-items: center; gap: 4px;">
                <span>\${t('themeCustom')}:</span>
                \${d.tint.startsWith('#') ? '<span style="color: #22c55e; display: inline-flex; align-items: center;">' + CHECK_ICON_SVG + '</span>' : ''}
              </span>
              <div style="display: flex; align-items: center; gap: 5px;">
                <div style="position: relative; width: 18px; height: 18px; border-radius: 3px; overflow: hidden; border: 1px solid \${d.tint.startsWith('#') ? d.tint : 'rgba(255,255,255,0.2)'}; cursor: pointer;">
                  <input type="color" id="agy-settings-color-picker" value="\${d.tint.startsWith('#') ? d.tint : '#BD9574'}" style="position: absolute; top: -6px; left: -6px; width: 32px; height: 32px; cursor: pointer; border: none; background: transparent;">
                </div>
                <button id="agy-settings-eyedropper-btn" class="agy-tactile-btn" style="display: flex; align-items: center; gap: 3px; padding: 2px 5px; border-radius: 3px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.09); color: #d4d4d8; font-size: 9.5px; cursor: pointer;">
                  <svg style="width: 10px; height: 10px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m2 22 1-1h3l9-9"></path><path d="M3 21v-3l9-9"></path><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1 3 3l-3.8 3.8a2.1 2.1 0 1 1-3-3l.4-.4"></path></svg>
                  <span>\${t('eyedropper')}</span>
                </button>
                <span id="agy-settings-hex-label" class="agy-tabular-nums" style="font-family: monospace; font-size: 9.5px; font-weight: \${d.tint.startsWith('#') ? '600' : '400'}; color: \${d.tint.startsWith('#') ? '#fff' : '#a1a1aa'};">\${d.tint.startsWith('#') ? d.tint.toUpperCase() : (currentLang === 'ru' ? 'Пресет' : 'Preset')}</span>
              </div>
            </div>
          </div>

          <!-- Section: Placement -->
          <div>
            <div style="color: #a1a1aa; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px; margin-bottom: 5px;">\${t('placementTitle')}</div>
            <div style="display: flex; gap: 4px;">
              <button class="agy-settings-placement-btn agy-tactile-btn" data-placement="sidebar" style="flex: 1; padding: 4px 6px; border-radius: 4px; font-size: 10px; cursor: pointer; text-align: center; background: \${(d.placement || 'sidebar') === 'sidebar' ? 'rgba(37,99,235,0.18)' : 'rgba(255,255,255,0.02)'}; border: 1px solid \${(d.placement || 'sidebar') === 'sidebar' ? '#2563eb' : 'rgba(255,255,255,0.06)'}; color: \${(d.placement || 'sidebar') === 'sidebar' ? '#93c5fd' : '#a1a1aa'};">
                \${t('placementSidebar')}
              </button>
              <button class="agy-settings-placement-btn agy-tactile-btn" data-placement="floating" style="flex: 1; padding: 4px 6px; border-radius: 4px; font-size: 10px; cursor: pointer; text-align: center; background: \${d.placement === 'floating' ? 'rgba(37,99,235,0.18)' : 'rgba(255,255,255,0.02)'}; border: 1px solid \${d.placement === 'floating' ? '#2563eb' : 'rgba(255,255,255,0.06)'}; color: \${d.placement === 'floating' ? '#93c5fd' : '#a1a1aa'};">
                \${t('placementFloating')}
              </button>
            </div>
          </div>

          <!-- Section 2: Pill Items Selection -->
          <div>
            <div style="color: #a1a1aa; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px; margin-bottom: 5px;">\${t('pillItemsTitle')}</div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px;">
              \${['gemini_5h', 'gemini_weekly', 'claude_5h', 'claude_weekly'].map(key => {
                const isSel = d.pillItems.includes(key);
                const label = t(keyToI18n(key));
                return \`
                  <button class="agy-settings-pill-btn agy-tactile-btn" data-key="\${key}" style="padding: 4px 6px; border-radius: 4px; font-size: 10px; cursor: pointer; text-align: left; display: flex; align-items: center; justify-content: space-between; background: \${isSel ? 'rgba(255,255,255,0.11)' : 'rgba(255,255,255,0.02)'}; border: 1px solid \${isSel ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.06)'}; color: \${isSel ? '#fff' : '#71717a'};">
                    <span>\${label}</span>
                    <span style="color: \${isSel ? '#22c55e' : '#52525b'}; font-weight: 700; font-size: 10px; display: inline-flex; align-items: center;">\${isSel ? CHECK_ICON_SVG : '+'}</span>
                  </button>
                \`;
              }).join('')}
            </div>
          </div>

          <!-- Section 3: Refresh Interval -->
          <div>
            <div style="color: #a1a1aa; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px; margin-bottom: 5px;">\${t('intervalTitle')}</div>
            <div style="display: flex; gap: 3px;">
              \${[{ ms: 15000, l: '15s' }, { ms: 60000, l: t('m1') }, { ms: 300000, l: t('m5') }, { ms: 900000, l: t('m15') }, { ms: 0, l: t('off') }].map(item => {
                const isSel = d.intervalMs === item.ms;
                return \`<button class="agy-settings-int-btn" data-ms="\${item.ms}" style="flex: 1; padding: 4px 2px; border-radius: 4px; font-size: 9.5px; cursor: pointer; background: \${isSel ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.03)'}; border: 1px solid \${isSel ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.06)'}; color: \${isSel ? '#fff' : '#85858b'}; font-weight: \${isSel ? '600' : '400'};">\${item.l}</button>\`;
              }).join('')}
            </div>
          </div>

          <!-- Section 4: Sound Alerts -->
          <div>
            <div style="color: #a1a1aa; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px; margin-bottom: 5px;">\${t('soundTitle')}</div>
            <div style="display: flex; flex-direction: column; gap: 5px;">
              <!-- 5h limit sound -->
              <div style="background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06); border-radius: 5px; padding: 5px 7px;">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 3px;">
                  <label style="display: flex; align-items: center; gap: 5px; cursor: pointer; font-size: 10.5px; color: #d4d4d8;">
                    <input type="checkbox" id="agy-settings-sound-5h" \${d.sound5h ? 'checked' : ''} style="cursor: pointer; accent-color: #22c55e;">
                    <span style="font-weight: 500;">\${t('sound5hLabel')}</span>
                  </label>
                  <button id="agy-settings-sound-5h-test" class="agy-tactile-btn" title="\${t('soundTest')}" style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); color: #e4e4e7; border-radius: 4px; padding: 1px 6px; font-size: 9.5px; cursor: pointer; display: flex; align-items: center; gap: 3.5px;">
                    <span>\${BELL_ICON_SVG}</span><span>\${t('soundTest')}</span>
                  </button>
                </div>
                <div style="display: flex; align-items: center; justify-content: space-between; font-size: 9px; padding-left: 17px;">
                  <input type="file" id="agy-settings-sound-5h-file" accept="audio/*" style="display: none;">
                  <span title="\${d.sound5hCustomName || t('soundDefaultSynth')}" style="color: #8a8784; max-width: 140px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px;">
                    \${d.sound5hCustomName ? (MUSIC_ICON_SVG + ' ' + d.sound5hCustomName) : (SYNTH_ICON_SVG + ' ' + t('soundDefaultSynth'))}
                  </span>
                  <div style="display: flex; align-items: center; gap: 3px;">
                    <button id="agy-settings-sound-5h-upload-btn" class="agy-tactile-btn" style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: #a1a1aa; border-radius: 3px; padding: 1px 5px; font-size: 9px; cursor: pointer;">
                      \${d.sound5hCustomName ? t('soundChange') : t('soundUpload')}
                    </button>
                    \${d.sound5hCustomName ? '<button id="agy-settings-sound-5h-reset-btn" class="agy-tactile-btn" title="' + t('soundReset') + '" style="background: none; border: none; color: #f87171; font-size: 10px; cursor: pointer; padding: 0 2px; display: inline-flex; align-items: center;">' + CLOSE_ICON_SVG + '</button>' : ''}
                  </div>
                </div>
              </div>

              <!-- Weekly limit sound -->
              <div style="background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06); border-radius: 5px; padding: 5px 7px;">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 3px;">
                  <label style="display: flex; align-items: center; gap: 5px; cursor: pointer; font-size: 10.5px; color: #d4d4d8;">
                    <input type="checkbox" id="agy-settings-sound-weekly" \${d.soundWeekly ? 'checked' : ''} style="cursor: pointer; accent-color: #22c55e;">
                    <span style="font-weight: 500;">\${t('soundWeeklyLabel')}</span>
                  </label>
                  <button id="agy-settings-sound-weekly-test" class="agy-tactile-btn" title="\${t('soundTest')}" style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); color: #e4e4e7; border-radius: 4px; padding: 1px 6px; font-size: 9.5px; cursor: pointer; display: flex; align-items: center; gap: 3.5px;">
                    <span>\${SPARK_ICON_SVG}</span><span>\${t('soundTest')}</span>
                  </button>
                </div>
                <div style="display: flex; align-items: center; justify-content: space-between; font-size: 9px; padding-left: 17px;">
                  <input type="file" id="agy-settings-sound-weekly-file" accept="audio/*" style="display: none;">
                  <span title="\${d.soundWeeklyCustomName || t('soundDefaultSynth')}" style="color: #8a8784; max-width: 140px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px;">
                    \${d.soundWeeklyCustomName ? (MUSIC_ICON_SVG + ' ' + d.soundWeeklyCustomName) : (SYNTH_ICON_SVG + ' ' + t('soundDefaultSynth'))}
                  </span>
                  <div style="display: flex; align-items: center; gap: 3px;">
                    <button id="agy-settings-sound-weekly-upload-btn" class="agy-tactile-btn" style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.08); color: #a1a1aa; border-radius: 3px; padding: 1px 5px; font-size: 9px; cursor: pointer;">
                      \${d.soundWeeklyCustomName ? t('soundChange') : t('soundUpload')}
                    </button>
                    \${d.soundWeeklyCustomName ? '<button id="agy-settings-sound-weekly-reset-btn" class="agy-tactile-btn" title="' + t('soundReset') + '" style="background: none; border: none; color: #f87171; font-size: 10px; cursor: pointer; padding: 0 2px; display: inline-flex; align-items: center;">' + CLOSE_ICON_SVG + '</button>' : ''}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Section 5: Language Switcher -->
          <div style="display: flex; align-items: center; justify-content: space-between; padding-top: 4px; border-top: 1px solid rgba(255,255,255,0.06);">
            <span style="color: #a1a1aa; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px;">\${t('langTitle')}</span>
            <div style="display: flex; gap: 2px;">
              <button id="agy-settings-lang-ru" style="padding: 2px 7px; border-radius: 3px; font-size: 9.5px; font-weight: \${d.lang === 'ru' ? '600' : '400'}; background: \${d.lang === 'ru' ? 'rgba(255,255,255,0.14)' : 'transparent'}; border: 1px solid \${d.lang === 'ru' ? 'rgba(255,255,255,0.2)' : 'transparent'}; color: \${d.lang === 'ru' ? '#fff' : '#85858b'}; cursor: pointer;">RU</button>
              <button id="agy-settings-lang-en" style="padding: 2px 7px; border-radius: 3px; font-size: 9.5px; font-weight: \${d.lang === 'en' ? '600' : '400'}; background: \${d.lang === 'en' ? 'rgba(255,255,255,0.14)' : 'transparent'}; border: 1px solid \${d.lang === 'en' ? 'rgba(255,255,255,0.2)' : 'transparent'}; color: \${d.lang === 'en' ? '#fff' : '#85858b'}; cursor: pointer;">EN</button>
            </div>
          </div>

          <!-- Section 6: Service Controls & Updates -->
          <div style="padding-top: 5px; border-top: 1px solid rgba(255,255,255,0.06); display: flex; flex-direction: column; gap: 4px;">
            <div style="display: flex; align-items: center; justify-content: space-between;">
              <span style="color: #a1a1aa; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px;">\${currentLang === 'ru' ? 'Управление и обновления' : 'Controls & Updates'}</span>
              <span id="agy-settings-version-badge" style="font-size: 9px; color: \${window.__agyUpdateState && window.__agyUpdateState.hasAppUpdate ? '#fda4af' : '#22c55e'};">● \${COMPANION_VERSION}\${window.__agyUpdateState && window.__agyUpdateState.hasAppUpdate ? ' → v' + window.__agyUpdateState.latestVersion : ''}</span>
            </div>
            <div style="display: flex; gap: 4px;">
              <button id="agy-settings-reload-btn" class="agy-tactile-btn" style="flex: 1; display: flex; align-items: center; justify-content: center; gap: 4px; padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); color: #d4d4d8; font-size: 9.5px; cursor: pointer;">
                <span style="display: inline-flex; align-items: center;">\${RELOAD_ICON_SVG}</span>
                <span>\${currentLang === 'ru' ? 'Перезагрузить UI' : 'Hot Reload'}</span>
              </button>
              <button id="agy-settings-check-update-btn" class="agy-tactile-btn" style="flex: 1; display: flex; align-items: center; justify-content: center; gap: 4px; padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); color: #d4d4d8; font-size: 9.5px; cursor: pointer;">
                <span style="display: inline-flex; align-items: center;">\${GLOBE_ICON_SVG}</span>
                <span>\${currentLang === 'ru' ? 'Обновления' : 'Updates'}</span>
              </button>
            </div>
            <div id="agy-settings-update-msg" style="display: \${window.__agyUpdateState && window.__agyUpdateState.hasAppUpdate ? 'block' : 'none'}; font-size: 9.5px; padding: 2px 4px; border-radius: 3px; margin-top: 1px; text-align: center; \${window.__agyUpdateState && window.__agyUpdateState.hasAppUpdate ? 'background: rgba(244, 63, 94, 0.16); color: #fda4af;' : ''}">\${window.__agyUpdateState && window.__agyUpdateState.hasAppUpdate ? (currentLang === 'ru' ? 'Доступна новая версия v' + window.__agyUpdateState.latestVersion : 'Update available: v' + window.__agyUpdateState.latestVersion) : ''}</div>
          </div>
          \` : \`
          <!-- Tab 2: Backup Manager Section -->
          <div id="agy-backup-panel-tab-content" style="display: flex; flex-direction: column; gap: 8px;">
            <!-- Auto-backup toggle switch -->
            <div style="display: flex; align-items: center; justify-content: space-between; padding: 6px 8px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); border-radius: 6px;">
              <span style="font-size: 10px; font-weight: 500; color: #f4f4f5;">\${t('backupEnableToggle')}</span>
              <button id="agy-backup-enable-toggle" class="agy-tactile-btn" style="width: 34px; height: 18px; border-radius: 10px; background: \${b.enabled ? '#22c55e' : 'rgba(255,255,255,0.15)'}; position: relative; border: none; cursor: pointer; transition: background 0.2s;">
                <span style="position: absolute; top: 2px; left: \${b.enabled ? '18px' : '2px'}; width: 14px; height: 14px; border-radius: 50%; background: #ffffff; transition: left 0.2s; box-shadow: 0 1px 2px rgba(0,0,0,0.3);"></span>
              </button>
            </div>

            <!-- Cloud destination selector -->
            <div style="display: flex; flex-direction: column; gap: 4px;">
              <div style="color: #a1a1aa; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px;">\${t('backupCloudTitle')}</div>
              <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                <button class="agy-backup-cloud-btn agy-tactile-btn" data-cloud="auto" style="padding: 3px 6px; border-radius: 4px; font-size: 9.5px; cursor: pointer; background: \${b.cloudProvider === 'auto' ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.03)'}; border: 1px solid \${b.cloudProvider === 'auto' ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.07)'}; color: \${b.cloudProvider === 'auto' ? '#fff' : '#a1a1aa'};">
                  <span>\${currentLang === 'ru' ? 'Авто' : 'Auto'}</span>
                </button>
                \${clouds.map(c => {
                  const isSel = b.cloudProvider === c.id;
                  const statusColor = c.available ? '#22c55e' : '#71717a';
                  return \`
                    <button class="agy-backup-cloud-btn agy-tactile-btn" data-cloud="\${c.id}" style="display: flex; align-items: center; gap: 4px; padding: 3px 6px; border-radius: 4px; font-size: 9.5px; cursor: pointer; background: \${isSel ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.03)'}; border: 1px solid \${isSel ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.07)'}; color: \${isSel ? '#fff' : (c.available ? '#d4d4d8' : '#71717a')};">
                      <span style="width: 5px; height: 5px; border-radius: 50%; background: \${statusColor};"></span>
                      <span>\${c.name}</span>
                    </button>
                  \`;
                }).join('')}
              </div>
              <input type="text" id="agy-backup-custom-path" value="\${b.customPath || ''}" placeholder="\${t('backupCustomPathPlaceholder')}" style="width: 100%; box-sizing: border-box; padding: 4px 6px; font-size: 9.5px; background: rgba(0,0,0,0.25); border: 1px solid \${b.cloudProvider === 'custom' ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.08)'}; border-radius: 4px; color: #fff; outline: none; margin-top: 2px;">
            </div>

            <!-- Scheduled time & Retention days -->
            <div style="display: flex; gap: 8px;">
              <div style="flex: 1; display: flex; flex-direction: column; gap: 4px;">
                <div style="color: #a1a1aa; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px;">\${t('backupTimeTitle')}</div>
                <input type="time" id="agy-backup-time" value="\${b.backupTime || '22:00'}" style="padding: 3px 6px; font-size: 10px; background: rgba(0,0,0,0.25); border: 1px solid rgba(255,255,255,0.08); border-radius: 4px; color: #fff; outline: none;">
              </div>
              <div style="flex: 1; display: flex; flex-direction: column; gap: 4px;">
                <div style="color: #a1a1aa; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px;">\${t('backupRetentionTitle')}</div>
                <div style="display: flex; gap: 3px;">
                  \${[7, 14, 30].map(days => {
                    const isSel = Number(b.retentionDays) === days;
                    return \`
                      <button class="agy-backup-retention-btn agy-tactile-btn" data-days="\${days}" style="flex: 1; padding: 3px 0; border-radius: 4px; font-size: 9.5px; text-align: center; cursor: pointer; background: \${isSel ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.03)'}; border: 1px solid \${isSel ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.07)'}; color: \${isSel ? '#fff' : '#a1a1aa'};">
                        \${days}\${currentLang === 'ru' ? ' дн' : 'd'}
                      </button>
                    \`;
                  }).join('')}
                </div>
              </div>
            </div>

            <!-- Zero-loss checkbox -->
            <label style="display: flex; align-items: center; gap: 6px; cursor: pointer; font-size: 9.5px; color: #d4d4d8; padding: 2px 0;">
              <input type="checkbox" id="agy-backup-never-delete" \${b.neverDeleteInactiveLastVersions ? 'checked' : ''} style="cursor: pointer; accent-color: #22c55e;">
              <span>\${t('backupNeverDeleteLabel')}</span>
            </label>

            <!-- Status card -->
            <div style="padding: 6px 8px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); border-radius: 6px; display: flex; flex-direction: column; gap: 4px;">
              <div style="display: flex; align-items: center; justify-content: space-between;">
                <span style="color: #a1a1aa; font-size: 9.5px; font-weight: 600; letter-spacing: 0.5px;">\${t('backupStatusTitle')}</span>
                <span style="font-size: 9px; color: \${schedStatusActive ? '#22c55e' : '#71717a'}; display: flex; align-items: center; gap: 3px;">
                  <span>\${schedStatusActive ? '●' : '○'}</span>
                  <span>\${schedStatusText}</span>
                </span>
              </div>
              <div style="display: flex; align-items: center; justify-content: space-between; font-size: 9.5px;">
                <span style="color: #a1a1aa;">\${t('backupLastRun')}:</span>
                <span style="display: flex; align-items: center; gap: 4px; color: \${statusBadgeColor}; font-weight: 500;">
                  <span>\${statusBadgeIcon}</span>
                  <span>\${lastRunFormatted}</span>
                </span>
              </div>
              <div style="display: flex; align-items: center; justify-content: space-between; font-size: 9.5px;">
                <span style="color: #a1a1aa;">\${t('backupProjectsCount')} / \${t('backupSize')}:</span>
                <span style="color: #f4f4f5;">\${projectsCount} / \${sizeText}</span>
              </div>
              \${noticeHtml}
            </div>

            <!-- Action buttons -->
            <div style="display: flex; flex-direction: column; gap: 4px;">
              <button id="agy-backup-run-now" class="agy-tactile-btn" \${isRunning ? 'disabled' : ''} style="width: 100%; padding: 5px 8px; border-radius: 4px; background: \${runBtnBg}; border: 1px solid \${runBtnBorder}; color: \${runBtnColor}; font-size: 10px; font-weight: 500; cursor: \${isRunning ? 'wait' : 'pointer'}; display: flex; align-items: center; justify-content: center; gap: 5px; transition: all 0.2s;">
                <span>\${runBtnText}</span>
              </button>
              <div style="display: flex; gap: 4px;">
                <button id="agy-backup-open-folder" class="agy-tactile-btn" style="flex: 1; padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); color: #d4d4d8; font-size: 9.5px; cursor: pointer; text-align: center;">
                  \${t('backupOpenFolderBtn')}
                </button>
                <button id="agy-backup-open-log" class="agy-tactile-btn" style="flex: 1; padding: 4px 6px; border-radius: 4px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.09); color: #d4d4d8; font-size: 9.5px; cursor: pointer; text-align: center;">
                  \${t('backupOpenLogBtn')}
                </button>
              </div>
            </div>
          </div>
          \`}

          <!-- Footer Actions -->
          <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px; padding-top: 6px; border-top: 1px solid rgba(255, 255, 255, 0.08); margin-top: 2px;">
            <button id="agy-settings-cancel-btn" class="agy-tactile-btn" aria-label="\${t('settingsCancelBtn')}" style="padding: 4px 10px; border-radius: 5px; font-size: 10.5px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); color: #a1a1aa; cursor: pointer;">
              \${t('settingsCancelBtn')}
            </button>
            <button id="agy-settings-save-btn" class="agy-tactile-btn" style="padding: 4px 14px; border-radius: 5px; font-size: 10.5px; font-weight: 600; background: #2563eb; border: 1px solid rgba(255,255,255,0.2); color: #ffffff; cursor: pointer; display: flex; align-items: center; gap: 4.5px; box-shadow: 0 1px 3px rgba(0,0,0,0.2);">
              <span id="agy-settings-save-icon" style="display: inline-flex; align-items: center;">\${SAVE_ICON_SVG}</span>
              <span id="agy-settings-save-text">\${t('settingsSaveBtn')}</span>
            </button>
          </div>
        \`;

        // Bind event listeners inside settingsPanel:
        const tabLimitsBtn = settingsPanel.querySelector('#agy-tab-limits');
        if (tabLimitsBtn) {
          tabLimitsBtn.addEventListener('click', () => {
            activeSettingsTab = 'limits';
            try { localStorage.setItem('agy_settings_active_tab', 'limits'); } catch (e) {}
            renderSettingsContent();
          });
        }
        const tabBackupBtn = settingsPanel.querySelector('#agy-tab-backup');
        if (tabBackupBtn) {
          tabBackupBtn.addEventListener('click', () => {
            activeSettingsTab = 'backup';
            try { localStorage.setItem('agy_settings_active_tab', 'backup'); } catch (e) {}
            renderSettingsContent();
            fetchBackupStatus();
          });
        }

        const cancelBtn = settingsPanel.querySelector('#agy-settings-cancel-btn');
        if (cancelBtn) {
          cancelBtn.addEventListener('click', () => closeSettings(true));
        }

        const saveBtn = settingsPanel.querySelector('#agy-settings-save-btn');
        if (saveBtn) {
          saveBtn.addEventListener('click', async () => {
            currentPlacement = d.placement || currentPlacement;
            currentTint = d.tint;
            pillItems = [...d.pillItems];
            currentScale = d.scale;
            currentIntervalMs = d.intervalMs;
            sound5hEnabled = d.sound5h;
            soundWeeklyEnabled = d.soundWeekly;
            sound5hCustom = d.sound5hCustom;
            sound5hCustomName = d.sound5hCustomName;
            soundWeeklyCustom = d.soundWeeklyCustom;
            soundWeeklyCustomName = d.soundWeeklyCustomName;

            if (d.lang !== currentLang) {
              switchLanguage(d.lang);
            }

            applyThemeColor(currentTint);
            setupInterval(currentIntervalMs);
            updateLimits();
            applyCollapseState();
            renderSidebarButtonContent();

            // Extract live DOM input values for backup if active
            if (draftBackupSettings) {
              const customPathInput = settingsPanel.querySelector('#agy-backup-custom-path');
              if (customPathInput) draftBackupSettings.customPath = customPathInput.value;

              const timeInput = settingsPanel.querySelector('#agy-backup-time');
              if (timeInput) draftBackupSettings.backupTime = timeInput.value;

              const neverDeleteCb = settingsPanel.querySelector('#agy-backup-never-delete');
              if (neverDeleteCb) draftBackupSettings.neverDeleteInactiveLastVersions = neverDeleteCb.checked;

              currentBackupConfig = Object.assign({}, draftBackupSettings);
              try {
                localStorage.setItem('agy_backup_config', JSON.stringify(currentBackupConfig));
              } catch (e) {}
            }

            saveBtn.style.background = '#16a34a';
            saveBtn.querySelector('#agy-settings-save-icon').innerHTML = CHECK_ICON_SVG;
            saveBtn.querySelector('#agy-settings-save-text').textContent = t('settingsSavedNotice');

            await saveAllSettingsToDisk(d);

            if (draftBackupSettings) {
              try {
                const bRes = await fetch('http://127.0.0.1:9229/api/backup/save', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(draftBackupSettings)
                }).then(r => r.json());

                if (bRes && bRes.ok && bRes.status) {
                  backupStatusData = bRes.status;
                  if (bRes.status.config) {
                    currentBackupConfig = Object.assign({}, bRes.status.config);
                    draftBackupSettings = Object.assign({}, currentBackupConfig);
                    try {
                      localStorage.setItem('agy_backup_config', JSON.stringify(currentBackupConfig));
                    } catch (e) {}
                  }
                }
              } catch (e) {
                console.warn('[Backup Sync] Failed to save backup settings:', e.message);
              }
            }

            if (activeSettingsTab === 'backup') {
              renderSettingsContent();
              const refreshedSaveBtn = settingsPanel.querySelector('#agy-settings-save-btn');
              if (refreshedSaveBtn) {
                refreshedSaveBtn.style.background = '#16a34a';
                refreshedSaveBtn.querySelector('#agy-settings-save-icon').innerHTML = CHECK_ICON_SVG;
                refreshedSaveBtn.querySelector('#agy-settings-save-text').textContent = t('settingsSavedNotice');
                setTimeout(() => {
                  refreshedSaveBtn.style.background = '#2563eb';
                  const textSpan = refreshedSaveBtn.querySelector('#agy-settings-save-text');
                  if (textSpan) textSpan.textContent = t('settingsSaveBtn');
                  const iconSpan = refreshedSaveBtn.querySelector('#agy-settings-save-icon');
                  if (iconSpan) iconSpan.innerHTML = SAVE_ICON_SVG;
                }, 1500);
              }
            } else {
              setTimeout(() => {
                closeSettings(false);
              }, 600);
            }
          });
        }

        if (activeSettingsTab === 'backup') {
          const backupToggle = settingsPanel.querySelector('#agy-backup-enable-toggle');
          if (backupToggle) {
            backupToggle.addEventListener('click', () => {
              b.enabled = !b.enabled;
              renderSettingsContent();
            });
          }

          settingsPanel.querySelectorAll('.agy-backup-cloud-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              b.cloudProvider = btn.dataset.cloud;
              renderSettingsContent();
            });
          });

          const customPathInput = settingsPanel.querySelector('#agy-backup-custom-path');
          if (customPathInput) {
            customPathInput.addEventListener('input', (e) => {
              b.customPath = e.target.value;
            });
          }

          const timeInput = settingsPanel.querySelector('#agy-backup-time');
          if (timeInput) {
            timeInput.addEventListener('change', (e) => {
              b.backupTime = e.target.value;
            });
            timeInput.addEventListener('input', (e) => {
              b.backupTime = e.target.value;
            });
          }

          settingsPanel.querySelectorAll('.agy-backup-retention-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              b.retentionDays = Number(btn.dataset.days);
              renderSettingsContent();
            });
          });

          const neverDeleteCb = settingsPanel.querySelector('#agy-backup-never-delete');
          if (neverDeleteCb) {
            neverDeleteCb.addEventListener('change', (e) => {
              b.neverDeleteInactiveLastVersions = e.target.checked;
            });
          }

          const runNowBtn = settingsPanel.querySelector('#agy-backup-run-now');
          if (runNowBtn) {
            runNowBtn.addEventListener('click', async () => {
              if (isBackupRunning) return;
              isBackupRunning = true;
              backupCompletedNotice = null;
              renderSettingsContent();

              const prevLastRunTime = (backupStatusData && backupStatusData.lastBackup && backupStatusData.lastBackup.lastRunTime) || null;

              try {
                await fetch('http://127.0.0.1:9229/api/backup/run', { method: 'POST' });
              } catch (e) {
                console.warn('[Backup Run] Error:', e.message);
              }

              if (backupPollInterval) clearInterval(backupPollInterval);

              let attempts = 0;
              const maxAttempts = 60;

              backupPollInterval = setInterval(async () => {
                attempts++;
                try {
                  const res = await fetch('http://127.0.0.1:9229/api/backup/status').then(r => r.json());
                  if (res && res.ok && res.status) {
                    backupStatusData = res.status;
                    const isStillRunning = Boolean(res.status.isRunning);
                    const newLastRunTime = (res.status.lastBackup && res.status.lastBackup.lastRunTime) || null;
                    const hasNewRun = newLastRunTime && newLastRunTime !== prevLastRunTime;

                    if (!isStillRunning && (hasNewRun || attempts > 6)) {
                      clearInterval(backupPollInterval);
                      backupPollInterval = null;
                      isBackupRunning = false;

                      const lb = res.status.lastBackup;
                      if (lb) {
                        const created = lb.archivesCreated || 0;
                        const skipped = lb.archivesSkipped || 0;
                        const errorsCount = (lb.errors && lb.errors.length) || 0;

                        if (errorsCount > 0) {
                          backupCompletedNotice = {
                            bg: 'rgba(239, 68, 68, 0.12)',
                            border: 'rgba(239, 68, 68, 0.3)',
                            color: '#fca5a5',
                            icon: '✕',
                            text: (currentLang === 'ru' ? 'Ошибка: ' : 'Error: ') + (lb.errors[0] || t('backupStatusError'))
                          };
                        } else if (created > 0) {
                          backupCompletedNotice = {
                            bg: 'rgba(34, 197, 94, 0.12)',
                            border: 'rgba(34, 197, 94, 0.3)',
                            color: '#86efac',
                            icon: '✓',
                            text: currentLang === 'ru'
                              ? ('Создано новых архивов: ' + created + ', без изменений: ' + skipped)
                              : ('New archives created: ' + created + ', unchanged: ' + skipped)
                          };
                        } else {
                          backupCompletedNotice = {
                            bg: 'rgba(34, 197, 94, 0.12)',
                            border: 'rgba(34, 197, 94, 0.3)',
                            color: '#86efac',
                            icon: '✓',
                            text: currentLang === 'ru'
                              ? ('Все ' + (lb.projectsProcessed || skipped) + ' проектов актуальны (без изменений)')
                              : ('All ' + (lb.projectsProcessed || skipped) + ' projects are up-to-date')
                          };
                        }
                      }

                      backupJustFinishedAt = Date.now();
                      if (activeSettingsTab === 'backup' && isSettingsOpen) {
                        renderSettingsContent();
                      }

                      setTimeout(() => {
                        backupJustFinishedAt = 0;
                        if (activeSettingsTab === 'backup' && isSettingsOpen) {
                          renderSettingsContent();
                        }
                      }, 3500);

                      return;
                    }
                  }
                } catch (e) {
                  console.warn('[Backup Poll] Error:', e.message);
                }

                if (attempts >= maxAttempts) {
                  clearInterval(backupPollInterval);
                  backupPollInterval = null;
                  isBackupRunning = false;
                  if (activeSettingsTab === 'backup' && isSettingsOpen) {
                    renderSettingsContent();
                  }
                } else {
                  if (activeSettingsTab === 'backup' && isSettingsOpen) {
                    renderSettingsContent();
                  }
                }
              }, 800);
            });
          }

          const openFolderBtn = settingsPanel.querySelector('#agy-backup-open-folder');
          if (openFolderBtn) {
            openFolderBtn.addEventListener('click', async () => {
              try {
                await fetch('http://127.0.0.1:9229/api/backup/open-folder', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ folderPath: b.customPath || '' })
                });
              } catch (e) {}
            });
          }

          const openLogBtn = settingsPanel.querySelector('#agy-backup-open-log');
          if (openLogBtn) {
            openLogBtn.addEventListener('click', async () => {
              try {
                await fetch('http://127.0.0.1:9229/api/backup/open-log', { method: 'POST' });
              } catch (e) {}
            });
          }
        }

        // Placement mode buttons
        settingsPanel.querySelectorAll('.agy-settings-placement-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            d.placement = btn.dataset.placement;
            renderSettingsContent();
          });
        });

        // Theme presets
        settingsPanel.querySelectorAll('.agy-theme-preset-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            d.tint = btn.dataset.key;
            applyThemeColor(d.tint, false);
            renderSettingsContent();
          });
        });

        // Color picker
        const colorPicker = settingsPanel.querySelector('#agy-settings-color-picker');
        if (colorPicker) {
          colorPicker.addEventListener('input', (e) => {
            d.tint = e.target.value;
            applyThemeColor(d.tint, false);
            const hexLbl = settingsPanel.querySelector('#agy-settings-hex-label');
            if (hexLbl) hexLbl.textContent = d.tint.toUpperCase();
          });
          colorPicker.addEventListener('change', () => {
            renderSettingsContent();
          });
        }

        // Eyedropper
        const eyedropperBtn = settingsPanel.querySelector('#agy-settings-eyedropper-btn');
        if (eyedropperBtn) {
          eyedropperBtn.addEventListener('click', async () => {
            if ('EyeDropper' in window) {
              try {
                const ed = new window.EyeDropper();
                const res = await ed.open();
                if (res && res.sRGBHex) {
                  d.tint = res.sRGBHex;
                  applyThemeColor(d.tint, false);
                  renderSettingsContent();
                }
              } catch (e) {}
            } else if (colorPicker) {
              colorPicker.click();
            }
          });
        }

        // Pill items
        settingsPanel.querySelectorAll('.agy-settings-pill-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const key = btn.dataset.key;
            const idx = d.pillItems.indexOf(key);
            if (idx >= 0) {
              if (d.pillItems.length > 1) d.pillItems.splice(idx, 1);
            } else {
              d.pillItems.push(key);
            }
            renderSettingsContent();
          });
        });



        // Interval
        settingsPanel.querySelectorAll('.agy-settings-int-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            d.intervalMs = parseInt(btn.dataset.ms, 10);
            renderSettingsContent();
          });
        });

        // Sound toggles
        const s5hCb = settingsPanel.querySelector('#agy-settings-sound-5h');
        if (s5hCb) s5hCb.addEventListener('change', (e) => { d.sound5h = e.target.checked; });
        const sWkCb = settingsPanel.querySelector('#agy-settings-sound-weekly');
        if (sWkCb) sWkCb.addEventListener('change', (e) => { d.soundWeekly = e.target.checked; });

        // Sound tests
        const s5hTest = settingsPanel.querySelector('#agy-settings-sound-5h-test');
        if (s5hTest) {
          s5hTest.addEventListener('click', (e) => {
            e.stopPropagation();
            playResetSound('5h', d.sound5hCustom);
          });
        }
        const sWkTest = settingsPanel.querySelector('#agy-settings-sound-weekly-test');
        if (sWkTest) {
          sWkTest.addEventListener('click', (e) => {
            e.stopPropagation();
            playResetSound('weekly', d.soundWeeklyCustom);
          });
        }

        // Sound upload 5h
        const s5hUpBtn = settingsPanel.querySelector('#agy-settings-sound-5h-upload-btn');
        const s5hFile = settingsPanel.querySelector('#agy-settings-sound-5h-file');
        if (s5hUpBtn && s5hFile) {
          s5hUpBtn.addEventListener('click', () => s5hFile.click());
          s5hFile.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (file) {
              if (file.size > 2 * 1024 * 1024) {
                alert(t('soundTooBig'));
                return;
              }
              const reader = new FileReader();
              reader.onload = (evt) => {
                d.sound5hCustom = evt.target.result;
                d.sound5hCustomName = file.name;
                renderSettingsContent();
                playResetSound('5h', d.sound5hCustom);
              };
              reader.readAsDataURL(file);
            }
          });
        }

        // Sound reset 5h
        const s5hResetBtn = settingsPanel.querySelector('#agy-settings-sound-5h-reset-btn');
        if (s5hResetBtn) {
          s5hResetBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            d.sound5hCustom = null;
            d.sound5hCustomName = '';
            renderSettingsContent();
            playResetSound('5h', null);
          });
        }

        // Sound upload weekly
        const sWkUpBtn = settingsPanel.querySelector('#agy-settings-sound-weekly-upload-btn');
        const sWkFile = settingsPanel.querySelector('#agy-settings-sound-weekly-file');
        if (sWkUpBtn && sWkFile) {
          sWkUpBtn.addEventListener('click', () => sWkFile.click());
          sWkFile.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (file) {
              if (file.size > 2 * 1024 * 1024) {
                alert(t('soundTooBig'));
                return;
              }
              const reader = new FileReader();
              reader.onload = (evt) => {
                d.soundWeeklyCustom = evt.target.result;
                d.soundWeeklyCustomName = file.name;
                renderSettingsContent();
                playResetSound('weekly', d.soundWeeklyCustom);
              };
              reader.readAsDataURL(file);
            }
          });
        }

        // Sound reset weekly
        const sWkResetBtn = settingsPanel.querySelector('#agy-settings-sound-weekly-reset-btn');
        if (sWkResetBtn) {
          sWkResetBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            d.soundWeeklyCustom = null;
            d.soundWeeklyCustomName = '';
            renderSettingsContent();
            playResetSound('weekly', null);
          });
        }

        // Language buttons
        const ruBtn = settingsPanel.querySelector('#agy-settings-lang-ru');
        const enBtn = settingsPanel.querySelector('#agy-settings-lang-en');
        if (ruBtn) {
          ruBtn.addEventListener('click', () => {
            d.lang = 'ru';
            currentLang = 'ru';
            renderSettingsContent();
          });
        }
        if (enBtn) {
          enBtn.addEventListener('click', () => {
            d.lang = 'en';
            currentLang = 'en';
            renderSettingsContent();
          });
        }

        // Section 6: Hot-Reload and Update buttons
        const reloadBtn = settingsPanel.querySelector('#agy-settings-reload-btn');
        const updateMsg = settingsPanel.querySelector('#agy-settings-update-msg');
        if (reloadBtn) {
          reloadBtn.addEventListener('click', async () => {
            reloadBtn.style.opacity = '0.5';
            if (updateMsg) {
              updateMsg.style.display = 'block';
              updateMsg.style.background = 'rgba(59, 130, 246, 0.15)';
              updateMsg.style.color = '#93c5fd';
              updateMsg.textContent = currentLang === 'ru' ? 'Перезагрузка...' : 'Reloading...';
            }
            try {
              const res = await fetch('http://127.0.0.1:9229/api/reload', { method: 'POST', signal: AbortSignal.timeout(3000) });
              const data = await res.json();
              if (updateMsg) {
                updateMsg.style.background = 'rgba(34, 197, 94, 0.15)';
                updateMsg.style.color = '#86efac';
                updateMsg.textContent = currentLang === 'ru' ? '✓ UI обновлен!' : '✓ UI reloaded!';
              }
            } catch (err) {
              if (updateMsg) {
                updateMsg.style.background = 'rgba(239, 68, 68, 0.15)';
                updateMsg.style.color = '#fca5a5';
                updateMsg.textContent = currentLang === 'ru' ? 'Служба офлайн' : 'Service offline';
              }
            } finally {
              reloadBtn.style.opacity = '1';
              setTimeout(() => { if (updateMsg) updateMsg.style.display = 'none'; }, 2500);
            }
          });
        }

        const checkUpdateBtn = settingsPanel.querySelector('#agy-settings-check-update-btn');
        if (checkUpdateBtn) {
          checkUpdateBtn.addEventListener('click', async () => {
            checkUpdateBtn.style.opacity = '0.5';
            if (updateMsg) {
              updateMsg.style.display = 'block';
              updateMsg.style.background = 'rgba(59, 130, 246, 0.15)';
              updateMsg.style.color = '#93c5fd';
              updateMsg.textContent = currentLang === 'ru' ? 'Проверка GitHub...' : 'Checking GitHub...';
            }
            try {
              const res = await fetch('http://127.0.0.1:9229/api/check-update', { method: 'POST', signal: AbortSignal.timeout(8000) });
              const data = await res.json();
              const versionBadge = settingsPanel.querySelector('#agy-settings-version-badge');
              if (data.locked) {
                if (updateMsg) {
                  updateMsg.style.background = 'rgba(234, 179, 8, 0.15)';
                  updateMsg.style.color = '#fde047';
                  updateMsg.textContent = currentLang === 'ru' ? 'Заморожено (.lock_updates)' : 'Frozen (.lock_updates)';
                }
              } else if (data.hasAppUpdate) {
                if (updateMsg) {
                  updateMsg.style.background = 'rgba(59, 130, 246, 0.15)';
                  updateMsg.style.color = '#93c5fd';
                  updateMsg.textContent = currentLang === 'ru' ? \`Загрузка v\${data.remoteVersion} с GitHub...\` : \`Downloading v\${data.remoteVersion}...\`;
                }
                const applyRes = await fetch('http://127.0.0.1:9229/api/apply-app-update', { method: 'POST', signal: AbortSignal.timeout(60000) });
                const applyData = await applyRes.json();
                if (updateMsg) {
                  if (applyData.ok) {
                    const newVer = applyData.newVersion || data.remoteVersion;
                    updateMsg.style.background = 'rgba(34, 197, 94, 0.15)';
                    updateMsg.style.color = '#86efac';
                    updateMsg.textContent = currentLang === 'ru' ? \`✓ Обновлено до v\${newVer}! Перезапустите UI\` : \`✓ Updated to v\${newVer}! Reload UI\`;
                    if (versionBadge) {
                      versionBadge.textContent = \`● v\${newVer}\`;
                    }
                  } else {
                    updateMsg.style.background = 'rgba(239, 68, 68, 0.15)';
                    updateMsg.style.color = '#fca5a5';
                    updateMsg.textContent = applyData.error || (currentLang === 'ru' ? 'Ошибка обновления' : 'Update failed');
                  }
                }
              } else if (data.hasDictUpdate) {
                if (updateMsg) {
                  updateMsg.style.background = 'rgba(59, 130, 246, 0.15)';
                  updateMsg.style.color = '#93c5fd';
                  updateMsg.textContent = currentLang === 'ru' ? 'Обновление словаря...' : 'Updating dictionary...';
                }
                const applyRes = await fetch('http://127.0.0.1:9229/api/apply-update', { method: 'POST', signal: AbortSignal.timeout(15000) });
                const applyData = await applyRes.json();
                if (updateMsg) {
                  if (applyData.ok) {
                    updateMsg.style.background = 'rgba(34, 197, 94, 0.15)';
                    updateMsg.style.color = '#86efac';
                    const words = applyData.terms || data.remoteTerms || data.localTerms;
                    updateMsg.textContent = currentLang === 'ru' ? \`✓ Словарь обновлён (\${words} сл.)\` : \`✓ Dictionary updated (\${words} terms)\`;
                  } else {
                    updateMsg.style.background = 'rgba(239, 68, 68, 0.15)';
                    updateMsg.style.color = '#fca5a5';
                    updateMsg.textContent = applyData.error || (currentLang === 'ru' ? 'Ошибка обновления' : 'Update failed');
                  }
                }
              } else {
                if (updateMsg) {
                  updateMsg.style.background = 'rgba(34, 197, 94, 0.15)';
                  updateMsg.style.color = '#86efac';
                  const curVer = data.currentVersion || COMPANION_VERSION.replace(/^v/, '');
                  updateMsg.textContent = currentLang === 'ru' ? \`✓ Всё актуально (v\${curVer}, \${data.localTerms} сл.)\` : \`✓ Up to date (v\${curVer}, \${data.localTerms} terms)\`;
                }
              }
            } catch (err) {
              if (updateMsg) {
                updateMsg.style.background = 'rgba(239, 68, 68, 0.15)';
                updateMsg.style.color = '#fca5a5';
                updateMsg.textContent = currentLang === 'ru' ? 'Служба офлайн' : 'Service offline';
              }
            } finally {
              checkUpdateBtn.style.opacity = '1';
              setTimeout(() => { if (updateMsg) updateMsg.style.display = 'none'; }, 4500);
            }
          });
        }
      }

      function openSettings() {
        if (isSettingsOpen) {
          closeSettings(true);
          return;
        }
        wasCollapsedBeforeSettings = isCollapsed;
        isCollapsed = false;
        isSettingsOpen = true;

        activeSettingsTab = (function() {
          try { return localStorage.getItem('agy_settings_active_tab') || 'limits'; } catch(e) { return 'limits'; }
        })();
        draftSettings = {
          placement: currentPlacement,
          tint: currentTint,
          pillItems: [...pillItems],
          scale: currentScale,
          intervalMs: currentIntervalMs,
          sound5h: sound5hEnabled,
          soundWeekly: soundWeeklyEnabled,
          sound5hCustom: sound5hCustom,
          sound5hCustomName: sound5hCustomName,
          soundWeeklyCustom: soundWeeklyCustom,
          soundWeeklyCustomName: soundWeeklyCustomName,
          lang: currentLang
        };

        draftBackupSettings = {
          enabled: (currentBackupConfig && currentBackupConfig.enabled !== undefined) ? currentBackupConfig.enabled : false,
          cloudProvider: (currentBackupConfig && currentBackupConfig.cloudProvider) || 'auto',
          customPath: (currentBackupConfig && currentBackupConfig.customPath) || '',
          backupTime: (currentBackupConfig && currentBackupConfig.backupTime) || '22:00',
          retentionDays: (currentBackupConfig && currentBackupConfig.retentionDays !== undefined) ? currentBackupConfig.retentionDays : 7,
          neverDeleteInactiveLastVersions: (currentBackupConfig && currentBackupConfig.neverDeleteInactiveLastVersions !== undefined) ? currentBackupConfig.neverDeleteInactiveLastVersions : true
        };
        fetchBackupStatus();

        renderSettingsContent();
        applyCollapseState();

        const gearBtn = header.querySelector('#agy-gear-btn');
        if (gearBtn) {
          gearBtn.style.color = '#fff';
          gearBtn.style.background = 'rgba(255, 255, 255, 0.15)';
        }
        const titleText = header.querySelector('#agy-title-text');
        if (titleText) {
          titleText.textContent = t('settingsModalTitle');
        }
        const reportBtn = header.querySelector('#agy-report-btn');
        if (reportBtn) reportBtn.style.display = 'none';
        const refreshBtn = header.querySelector('#agy-refresh-btn');
        if (refreshBtn) refreshBtn.style.display = 'none';
      }

      function closeSettings(shouldRevert = true) {
        if (!isSettingsOpen) return;
        isSettingsOpen = false;

        if (shouldRevert) {
          applyThemeColor(currentTint, true);
        }

        const gearBtn = header.querySelector('#agy-gear-btn');
        if (gearBtn) {
          gearBtn.style.color = '#85858b';
          gearBtn.style.background = 'none';
        }
        const titleText = header.querySelector('#agy-title-text');
        if (titleText) {
          titleText.textContent = t('title');
        }
        const reportBtn = header.querySelector('#agy-report-btn');
        if (reportBtn) reportBtn.style.display = 'flex';
        const refreshBtn = header.querySelector('#agy-refresh-btn');
        if (refreshBtn) refreshBtn.style.display = 'flex';

        if (wasCollapsedBeforeSettings && shouldRevert) {
          isCollapsed = true;
        } else if (!shouldRevert) {
          isCollapsed = false;
        }
        applyCollapseState();
      }

      const content = document.createElement('div');
      content.id = 'agy-panel-content';

      const pillSummary = document.createElement('div');
      pillSummary.id = 'agy-panel-pill';
      pillSummary.style.cssText = 'display: none; align-items: center; gap: 6px; font-size: 11px; cursor: pointer; padding: 2px 0;';
      pillSummary.innerHTML = \`<span style="color: #a1a1aa; font-size: 10px; display: inline-flex; align-items: center; gap: 4px;"><span class="agy-pulse-badge" style="display: inline-block; width: 5px; height: 5px; border-radius: 50%; background: #eab308;"></span><span>\${t('serviceConnecting')}</span></span>\`;

      container.appendChild(header);
      container.appendChild(content);
      container.appendChild(settingsPanel);
      container.appendChild(pillSummary);
      document.body.appendChild(container);

      // Apply initial theme
      applyThemeColor(currentTint);

      // Responsive Anchored Positioning System
      function getViewportBounds() {
        const winW = window.visualViewport ? window.visualViewport.width : window.innerWidth;
        const winH = window.visualViewport ? window.visualViewport.height : window.innerHeight;
        return {
          winW: Math.max(200, Math.round(winW || window.innerWidth || 1000)),
          winH: Math.max(150, Math.round(winH || window.innerHeight || 700))
        };
      }

      function applySavedPosition() {
        let saved = null;
        if (diskConfig && diskConfig.position) {
          saved = diskConfig.position;
        } else {
          try {
            saved = JSON.parse(localStorage.getItem('agy_limits_pos') || 'null');
          } catch (e) {}
        }

        const { winW, winH } = getViewportBounds();

        if (!saved) {
          container.style.left = 'auto';
          container.style.right = '28px';
          container.style.top = 'auto';
          container.style.bottom = '45px';
          return;
        }

        // Migrate legacy { left, top }
        if (saved.anchorX === undefined && saved.left !== undefined) {
          const isRight = saved.left > (winW / 2);
          const approxW = container.offsetWidth || (isCollapsed ? 175 : 270);
          const approxH = container.offsetHeight || (isCollapsed ? 32 : 200);

          saved = {
            anchorX: isRight ? 'right' : 'left',
            distX: isRight ? Math.max(6, winW - saved.left - approxW) : Math.max(6, saved.left),
            anchorY: (saved.top > winH / 2) ? 'bottom' : 'top',
            distY: (saved.top > winH / 2) ? Math.max(6, winH - saved.top - approxH) : Math.max(6, saved.top)
          };
          try {
            localStorage.setItem('agy_limits_pos', JSON.stringify(saved));
          } catch (e) {}
        }

        const approxW = container.offsetWidth || (isCollapsed ? 175 : 270);
        const approxH = container.offsetHeight || (isCollapsed ? 32 : 200);

        const maxDistX = Math.max(6, winW - approxW - 6);
        const maxDistY = Math.max(6, winH - approxH - 6);

        const distX = Math.min(Math.max(6, saved.distX !== undefined ? saved.distX : 28), maxDistX);
        const distY = Math.min(Math.max(6, saved.distY !== undefined ? saved.distY : 45), maxDistY);

        container.style.left = saved.anchorX === 'left' ? (distX + 'px') : 'auto';
        container.style.right = saved.anchorX === 'right' ? (distX + 'px') : 'auto';
        container.style.top = saved.anchorY === 'top' ? (distY + 'px') : 'auto';
        container.style.bottom = saved.anchorY === 'bottom' ? (distY + 'px') : 'auto';
      }

      function clampToViewport() {
        if (isDragging) return;
        const { winW, winH } = getViewportBounds();
        const rect = container.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const pad = 6;
        let left = rect.left;
        let top = rect.top;
        let adjusted = false;

        if (rect.right > winW - pad) {
          left = Math.max(pad, winW - rect.width - pad);
          adjusted = true;
        }
        if (left < pad) {
          left = pad;
          adjusted = true;
        }
        if (rect.bottom > winH - pad) {
          top = Math.max(pad, winH - rect.height - pad);
          adjusted = true;
        }
        if (top < pad) {
          top = pad;
          adjusted = true;
        }

        if (adjusted) {
          const isRight = (left + rect.width / 2) > (winW / 2);
          const isBottom = (top + rect.height / 2) > (winH / 2);

          if (isRight) {
            container.style.right = Math.max(pad, Math.round(winW - left - rect.width)) + 'px';
            container.style.left = 'auto';
          } else {
            container.style.left = Math.round(left) + 'px';
            container.style.right = 'auto';
          }

          if (isBottom) {
            container.style.bottom = Math.max(pad, Math.round(winH - top - rect.height)) + 'px';
            container.style.top = 'auto';
          } else {
            container.style.top = Math.round(top) + 'px';
            container.style.bottom = 'auto';
          }

          saveCurrentPosition();
        }
      }

      function saveCurrentPosition() {
        const { winW, winH } = getViewportBounds();
        const rect = container.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const isRight = (rect.left + rect.width / 2) > (winW / 2);
        const anchorX = isRight ? 'right' : 'left';
        const distX = isRight
          ? Math.max(6, Math.min(winW - rect.width - 6, Math.round(winW - rect.right)))
          : Math.max(6, Math.min(winW - rect.width - 6, Math.round(rect.left)));

        const isBottom = (rect.top + rect.height / 2) > (winH / 2);
        const anchorY = isBottom ? 'bottom' : 'top';
        const distY = isBottom
          ? Math.max(6, Math.min(winH - rect.height - 6, Math.round(winH - rect.bottom)))
          : Math.max(6, Math.min(winH - rect.height - 6, Math.round(rect.top)));

        const pos = { anchorX, distX, anchorY, distY };
        try {
          localStorage.setItem('agy_limits_pos', JSON.stringify(pos));
          fetch('http://127.0.0.1:9229/api/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ position: pos })
          }).catch(() => {});
        } catch (e) {}

        container.style.left = anchorX === 'left' ? (distX + 'px') : 'auto';
        container.style.right = anchorX === 'right' ? (distX + 'px') : 'auto';
        container.style.top = anchorY === 'top' ? (distY + 'px') : 'auto';
        container.style.bottom = anchorY === 'bottom' ? (distY + 'px') : 'auto';
      }

      // Drag logic
      let isDragging = false;
      let hasDragged = false;
      let startX, startY, startLeft, startTop;

      function handleDragStart(e) {
        if (e.target.closest('button') || e.target.closest('input')) return;
        isDragging = true;
        hasDragged = false;
        startX = e.clientX;
        startY = e.clientY;
        const rect = container.getBoundingClientRect();
        startLeft = rect.left;
        startTop = rect.top;
        container.style.bottom = 'auto';
        container.style.right = 'auto';
        container.style.left = startLeft + 'px';
        container.style.top = startTop + 'px';
      }

      header.addEventListener('mousedown', handleDragStart);
      pillSummary.addEventListener('mousedown', handleDragStart);

      function handleMouseMove(e) {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
          hasDragged = true;
        }
        const { winW, winH } = getViewportBounds();
        const maxLeft = Math.max(6, winW - container.offsetWidth - 6);
        const maxTop = Math.max(6, winH - container.offsetHeight - 6);
        const newLeft = Math.max(6, Math.min(maxLeft, startLeft + dx));
        const newTop = Math.max(6, Math.min(maxTop, startTop + dy));
        container.style.left = newLeft + 'px';
        container.style.top = newTop + 'px';
        container.style.right = 'auto';
        container.style.bottom = 'auto';
      }

      function handleMouseUp() {
        if (isDragging) {
          isDragging = false;
          saveCurrentPosition();
        }
      }

      function onViewportResize() {
        hideBadgeTooltip();
        applySavedPosition();
        clampToViewport();
      }

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('resize', onViewportResize);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', onViewportResize);
      }

      // Visibility and Sidebar Integration
      let isVisible = localStorage.getItem('agy_limits_visible') !== 'false';
      let lastGeminiPillItems = [];
      let lastClaudePillItems = [];
      let hasLoadedQuota = false;
      let initRetryCount = 0;
      const MAX_INIT_RETRIES = 25;
      let initRetryTimer = null;
      let isUpdatingLimits = false;

      function toggleLimitsWidget(forceState) {
        isVisible = forceState !== undefined ? forceState : !isVisible;
        try {
          localStorage.setItem('agy_limits_visible', isVisible ? 'true' : 'false');
        } catch (e) {}

        if (isVisible) {
          container.style.display = isCollapsed ? 'flex' : 'block';
          applyCollapseState();
          clampToViewport();
          container.style.opacity = '1';
        } else {
          if (isSettingsOpen) {
            closeSettings(true);
          }
          hideBadgeTooltip();
          container.style.opacity = '0';
          setTimeout(() => {
            if (!isVisible) {
              container.style.display = 'none';
            }
          }, 150);
        }

        updateSidebarButtonState(isVisible);
      }

      function renderSidebarButtonContent() {
        const btn = document.getElementById('agy-sidebar-limits-btn');
        if (!btn) return;

        const updState = window.__agyUpdateState;
        const updateBadgeHtml = (updState && updState.hasAppUpdate && updState.latestVersion)
          ? '<span id="agy-update-badge" role="button" tabindex="0" title="' + (currentLang === 'ru' ? 'Доступно обновление v' + updState.latestVersion + ' — нажмите, чтобы открыть настройки' : 'Update v' + updState.latestVersion + ' available — click to open settings') + '" style="display: inline-flex; align-items: center; background: rgba(244, 63, 94, 0.16); color: #fda4af; border: 1px solid rgba(244, 63, 94, 0.35); border-radius: 999px; font-size: 10px; font-weight: 600; padding: 1px 6px; line-height: 1.2; white-space: nowrap; flex-shrink: 0; cursor: pointer;">↓ v' + updState.latestVersion + '</span>'
          : '';

        if (currentPlacement === 'floating') {
          btn.style.height = '';
          btn.style.minHeight = '';
          btn.style.padding = '';
          btn.title = currentLang === 'ru' ? 'Лимиты моделей (Alt+L)' : 'Model Limits (Alt+L)';
          const label = currentLang === 'ru' ? 'Лимиты моделей' : 'Model Limits';
          const iconColor = isVisible ? '#22c55e' : '#71717a';
          const dotColor = isVisible ? '#22c55e' : '#52525b';
          btn.innerHTML = '<span class="shrink-0 flex items-center agy-sidebar-icon" style="color: ' + iconColor + '; transition: color 0.15s ease;">' +
            '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="m12 14 4-4"/>' +
              '<path d="M3.34 19a10 10 0 1 1 17.32 0"/>' +
            '</svg>' +
          '</span>' +
          '<span class="truncate text-sm agy-sidebar-text" style="flex: 1; text-align: left;">' + label + '</span>' +
          updateBadgeHtml +
          '<span class="agy-sidebar-dot" style="width: 5px; height: 5px; border-radius: 50%; background: ' + dotColor + '; margin-right: 2px; transition: all 0.2s ease;"></span>' +
          '<span style="font-size: 10px; color: #71717a; padding: 1px 4px; border-radius: 3px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.07); line-height: 1;">Alt+L</span>';
        } else {
          // Docked Sidebar Placement Mode
          btn.title = currentLang === 'ru' ? 'Лимиты моделей (нажмите для подробностей)' : 'Model Limits (click for details)';

          const hasGemini = lastGeminiPillItems && lastGeminiPillItems.length > 0;
          const hasClaude = lastClaudePillItems && lastClaudePillItems.length > 0;
          const isHeaderCapsule = btn.classList.contains('agy-header-capsule');
          const isTwoLines = !isHeaderCapsule && hasGemini && hasClaude;

          if (isTwoLines) {
            btn.style.height = 'auto';
            btn.style.minHeight = '42px';
            btn.style.padding = '4px 8px';

            btn.innerHTML = '<div style="display: flex; align-items: center; justify-content: space-between; width: 100%; min-width: 0; gap: 6px;">' +
              '<div style="display: flex; flex-direction: column; gap: 3px; flex: 1; min-width: 0;">' +
                '<div style="display: flex; align-items: center; gap: 6px; min-width: 0;">' +
                  '<span style="display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; flex-shrink: 0;">' + GEMINI_ICON_SVG + '</span>' +
                  '<div style="display: flex; align-items: center; gap: 3px; flex: 1; min-width: 0;">' +
                    lastGeminiPillItems.join('') +
                  '</div>' +
                '</div>' +
                '<div style="display: flex; align-items: center; gap: 6px; min-width: 0;">' +
                  '<span style="display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; flex-shrink: 0;">' + CLAUDE_ICON_SVG + '</span>' +
                  '<div style="display: flex; align-items: center; gap: 3px; flex: 1; min-width: 0;">' +
                    lastClaudePillItems.join('') +
                  '</div>' +
                '</div>' +
              '</div>' +
              '<div style="display: flex; align-items: center; justify-content: center; flex-shrink: 0; gap: 4px;">' +
                updateBadgeHtml +
                '<span class="agy-sidebar-steps agy-tabular-nums" style="font-size: 10px; font-weight: 500; padding: 0 2px 0 8px; border-left: 1px solid rgba(255,255,255,0.08); color: rgba(255,255,255,0.58); line-height: 1.2;"></span>' +
                '<span class="agy-sidebar-gear-btn agy-tactile-btn" title="' + (t('settingsModalTitle') || 'Настройки') + '" style="cursor: pointer; color: rgba(255,255,255,0.5); padding: 2px 4px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center; transition: color 0.15s, background 0.15s;">' + GEAR_ICON_SVG + '</span>' +
              '</div>' +
            '</div>';
          } else {
            btn.style.height = '';
            btn.style.minHeight = '';
            btn.style.padding = '';

            let singleHtml = '';
            if (isHeaderCapsule && (hasGemini || hasClaude)) {
              const parts = [];
              if (hasGemini) {
                parts.push('<div style="display: inline-flex; align-items: center; gap: 4px;">' +
                  '<span style="display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px; flex-shrink: 0;">' + GEMINI_ICON_SVG + '</span>' +
                  '<div style="display: inline-flex; align-items: center; gap: 3px;">' + lastGeminiPillItems.join('') + '</div>' +
                '</div>');
              }
              if (hasClaude) {
                parts.push('<div style="display: inline-flex; align-items: center; gap: 4px;">' +
                  '<span style="display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px; flex-shrink: 0;">' + CLAUDE_ICON_SVG + '</span>' +
                  '<div style="display: inline-flex; align-items: center; gap: 3px;">' + lastClaudePillItems.join('') + '</div>' +
                '</div>');
              }
              singleHtml = '<div style="display: inline-flex; align-items: center; gap: 7px;">' + parts.join('<span style="width: 1px; height: 12px; background: rgba(255,255,255,0.08); flex-shrink: 0;"></span>') + '</div>';
            } else if (hasGemini) {
              singleHtml = '<div style="display: inline-flex; align-items: center; gap: 6px; flex: 1; min-width: 0;">' +
                '<span style="display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; flex-shrink: 0;">' + GEMINI_ICON_SVG + '</span>' +
                '<div style="display: inline-flex; align-items: center; gap: 3px;">' +
                  lastGeminiPillItems.join('') +
                '</div>' +
              '</div>';
            } else if (hasClaude) {
              singleHtml = '<div style="display: inline-flex; align-items: center; gap: 6px; flex: 1; min-width: 0;">' +
                '<span style="display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; flex-shrink: 0;">' + CLAUDE_ICON_SVG + '</span>' +
                '<div style="display: inline-flex; align-items: center; gap: 3px;">' +
                  lastClaudePillItems.join('') +
                '</div>' +
              '</div>';
            } else {
              const statusLabel = !hasLoadedQuota ? t('serviceConnecting') : t('title');
              singleHtml = '<span style="font-size: 11px; color: #71717a; display: inline-flex; align-items: center; gap: 5px;">' +
                (!hasLoadedQuota ? '<span class="agy-pulse-badge" style="display: inline-block; width: 5px; height: 5px; border-radius: 50%; background: #eab308;"></span>' : '') +
                statusLabel +
              '</span>';
            }

            btn.innerHTML = '<div style="display: flex; align-items: center; justify-content: space-between; width: 100%; min-width: 0; gap: 6px;">' +
              '<div class="agy-sidebar-metrics-area" style="display: flex; align-items: center; min-width: 0; overflow: hidden; flex: 1;">' +
                singleHtml +
              '</div>' +
              '<div style="display: flex; align-items: center; flex-shrink: 0; gap: 4px;">' +
                updateBadgeHtml +
                '<span class="agy-sidebar-steps agy-tabular-nums" style="font-size: 10px; font-weight: 500; padding: 0 2px 0 8px; border-left: 1px solid rgba(255,255,255,0.08); color: rgba(255,255,255,0.58); line-height: 1.2;"></span>' +
                '<span class="agy-sidebar-gear-btn agy-tactile-btn" title="' + (t('settingsModalTitle') || 'Настройки') + '" style="cursor: pointer; color: rgba(255,255,255,0.5); padding: 2px 4px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center; transition: color 0.15s, background 0.15s;">' + GEAR_ICON_SVG + '</span>' +
              '</div>' +
            '</div>';
          }
        }

        const updBadge = btn.querySelector('#agy-update-badge');
        if (updBadge) {
          const openUpdateSettings = (e) => {
            e.stopPropagation();
            e.preventDefault();
            try { localStorage.setItem('agy_settings_active_tab', 'limits'); } catch (err) {}
            if (currentPlacement === 'sidebar') {
              isCollapsed = false;
              applyCollapseState();
            } else if (!isVisible) {
              toggleLimitsWidget();
            }
            if (!isSettingsOpen) {
              openSettings();
            }
            setTimeout(() => {
              const sp = document.getElementById('agy-panel-settings');
              const target = sp && (sp.querySelector('#agy-settings-check-update-btn') || sp.querySelector('#agy-settings-version-badge'));
              if (target && typeof target.scrollIntoView === 'function') {
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            }, 60);
          };
          updBadge.addEventListener('click', openUpdateSettings);
          updBadge.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') openUpdateSettings(e);
          });
        }

        const gear = btn.querySelector('.agy-sidebar-gear-btn');
        if (gear) {
          gear.addEventListener('mouseenter', () => { gear.style.color = 'rgba(255,255,255,0.9)'; gear.style.background = 'rgba(255,255,255,0.08)'; });
          gear.addEventListener('mouseleave', () => { gear.style.color = 'rgba(255,255,255,0.5)'; gear.style.background = 'transparent'; });
          gear.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            openSettings();
          });
        }

        btn.querySelectorAll('.agy-pill-badge').forEach(badge => {
          badge.addEventListener('mouseenter', (e) => {
            e.stopPropagation();
            showBadgeTooltip(badge);
          });
          badge.addEventListener('mouseleave', (e) => {
            e.stopPropagation();
            hideBadgeTooltip();
          });
          badge.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              if (activeBadge === badge) {
                hideBadgeTooltip();
              } else {
                showBadgeTooltip(badge);
              }
            }
          });
        });
      }

      function updateSidebarButtonState(visible) {
        if (currentPlacement === 'sidebar') {
          renderSidebarButtonContent();
          return;
        }
        const btn = document.getElementById('agy-sidebar-limits-btn');
        if (!btn) return;
        const iconSpan = btn.querySelector('.agy-sidebar-icon');
        const dotSpan = btn.querySelector('.agy-sidebar-dot');
        const textSpan = btn.querySelector('.agy-sidebar-text');

        const expectedText = currentLang === 'ru' ? 'Лимиты моделей' : 'Model Limits';
        if (textSpan && textSpan.textContent !== expectedText) {
          textSpan.textContent = expectedText;
        }

        const expectedColor = visible ? '#22c55e' : '#71717a';
        if (iconSpan && iconSpan.style.color !== expectedColor) {
          iconSpan.style.color = expectedColor;
        }

        const expectedDotBg = visible ? '#22c55e' : '#52525b';
        if (dotSpan && dotSpan.style.background !== expectedDotBg) {
          dotSpan.style.background = expectedDotBg;
          dotSpan.style.boxShadow = visible ? '0 0 6px rgba(34, 197, 94, 0.5)' : 'none';
        }
      }

      function ensureSidebarButton() {
        const capsule = document.getElementById('ag-usage-monitor-capsule');
        const rightHeader = document.querySelector('div.agy-layout-vars.flex.items-center.justify-end.shrink-0');
        const settingsBtn = document.querySelector('[data-testid="settings-button"]');

        let targetParent = null;
        let anchorNode = null;
        let isHeaderMount = false;

        if (capsule && capsule.parentElement) {
          targetParent = capsule.parentElement;
          anchorNode = capsule;
          isHeaderMount = true;
        } else if (rightHeader) {
          targetParent = rightHeader;
          anchorNode = rightHeader.querySelector('div.flex.items-center.gap-1') || rightHeader.firstElementChild;
          isHeaderMount = true;
        } else if (settingsBtn && settingsBtn.parentElement) {
          targetParent = settingsBtn.parentElement;
          anchorNode = settingsBtn;
        }

        if (!targetParent) return;

        let btn = document.getElementById('agy-sidebar-limits-btn');
        if (btn && btn.parentElement === targetParent &&
            btn.classList.contains('agy-header-capsule') === isHeaderMount &&
            (!anchorNode || btn.nextElementSibling === anchorNode)) {
          return;
        }
        if (btn) btn.remove();

        btn = document.createElement('button');
        btn.id = 'agy-sidebar-limits-btn';
        if (isHeaderMount) {
          btn.className = 'agy-header-capsule';
          btn.style.position = 'relative';
          if (currentTint && currentTint !== 'native') {
            const st = getThemeStyle(currentTint);
            btn.style.setProperty('background', st.bg, 'important');
            btn.style.setProperty('color', st.color || '#f4f4f5', 'important');
          }
        } else {
          const cleanedClasses = (settingsBtn && settingsBtn.className ? settingsBtn.className : '')
            .split(/\s+/)
            .filter(c => c && c !== 'flex-grow' && c !== 'grow' && c !== 'w-full')
            .join(' ');
          btn.className = (cleanedClasses ? cleanedClasses + ' ' : '') + 'shrink-0';
          btn.style.position = 'relative';
          btn.style.width = 'auto';
          btn.style.minWidth = '0';
          btn.style.paddingLeft = '8px';
          btn.style.paddingRight = '8px';
        }

        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (currentPlacement === 'sidebar') {
            if (isSettingsOpen) {
              closeSettings(true);
              return;
            }
            if (container.style.display !== 'none' && !isCollapsed) {
              container.style.display = 'none';
              isCollapsed = true;
            } else {
              isCollapsed = false;
              applyCollapseState();
              updateLimits();
            }
          } else {
            toggleLimitsWidget();
          }
        });

        targetParent.insertBefore(btn, anchorNode || null);
        renderSidebarButtonContent();
      }

      const sidebarInterval = setInterval(ensureSidebarButton, 2000);

      function handleKeyDown(e) {
        if (e.key === 'Escape' && isSettingsOpen) {
          e.preventDefault();
          e.stopPropagation();
          closeSettings(true);
          return;
        }
        if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyL' || e.key === 'l' || e.key === 'L' || e.key === 'д' || e.key === 'Д')) {
          e.preventDefault();
          e.stopPropagation();
          if (currentPlacement === 'sidebar') {
            if (container.style.display !== 'none' && !isCollapsed) {
              if (isSettingsOpen) closeSettings(true);
              isCollapsed = true;
              container.style.display = 'none';
            } else {
              isCollapsed = false;
              applyCollapseState();
              updateLimits();
            }
          } else {
            toggleLimitsWidget();
          }
        }
      }
      window.addEventListener('keydown', handleKeyDown, true);
      document.addEventListener('keydown', handleKeyDown, true);

      function handleOutsideClick(e) {
        if (currentPlacement === 'sidebar' && container.style.display !== 'none') {
          const sbBtn = document.getElementById('agy-sidebar-limits-btn');
          if (container.contains(e.target) || (sbBtn && sbBtn.contains(e.target))) {
            return;
          }
          const rm = document.getElementById('agy-report-modal');
          if (rm && rm.contains(e.target)) return;

          if (isSettingsOpen) {
            closeSettings(true);
          }
          isCollapsed = true;
          container.style.display = 'none';
        }
      }
      document.addEventListener('mousedown', handleOutsideClick);

      applySavedPosition();
      clampToViewport();
      if (!isVisible) {
        container.style.display = 'none';
        container.style.opacity = '0';
      } else {
        container.style.opacity = '1';
      }
      ensureSidebarButton();

      // Header button hovers
      header.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('mouseenter', () => {
          btn.style.color = '#fff';
          btn.style.background = 'rgba(255,255,255,0.07)';
        });
        btn.addEventListener('mouseleave', () => {
          btn.style.color = btn.id === 'agy-close-btn' ? '#6b6b72' : '#85858b';
          btn.style.background = 'none';
        });
      });

      // Feedback & Bug Reporting Modal
      const reportModal = document.createElement('div');
      reportModal.id = 'agy-report-modal';
      reportModal.setAttribute('role', 'dialog');
      reportModal.setAttribute('aria-modal', 'true');
      reportModal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0, 0, 0, 0.75); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); display: none; align-items: center; justify-content: center; z-index: 10000002; font-family: "Google Sans Flex", "Google Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;';

      let reportPastedImage = null;

      function renderReportModal() {
        reportModal.innerHTML = \`
          <div style="background: #121011; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 14px; width: 440px; max-width: 92vw; box-shadow: 0 32px 80px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.05); color: #EFEFEF; padding: 18px 20px; box-sizing: border-box; display: flex; flex-direction: column; gap: 12px;">
            <!-- Header -->
            <div style="display: flex; align-items: flex-start; justify-content: space-between;">
              <div>
                <div style="font-weight: 600; font-size: 13px; color: #f4f4f5; display: flex; align-items: center; gap: 6px;">
                  <span style="display: inline-flex; align-items: center;">\${CAMERA_ICON_SVG}</span>
                  <span>\${t('reportModalTitle')}</span>
                </div>
                <div style="font-size: 11px; color: #a1a1aa; margin-top: 2px;">\${t('reportModalDesc')}</div>
              </div>
              <button id="agy-report-close-btn" class="agy-tactile-btn" aria-label="\${t('reportCancelBtn')}" style="background: none; border: none; color: #71717a; cursor: pointer; padding: 2px 4px; display: inline-flex; align-items: center; border-radius: 4px;">\${CLOSE_ICON_SVG}</button>
            </div>

            <!-- Paste / Drop Area -->
            <div id="agy-paste-dropzone" style="border: 1.5px dashed rgba(255, 255, 255, 0.18); border-radius: 8px; padding: 12px; text-align: center; background: rgba(255, 255, 255, 0.02); cursor: pointer; transition: all 0.15s ease; position: relative;">
              <input type="file" id="agy-report-file-input" accept="image/*" style="display: none;">
              <div id="agy-paste-prompt" style="display: \${reportPastedImage ? 'none' : 'flex'}; flex-direction: column; align-items: center; gap: 6px;">
                <svg style="width: 24px; height: 24px; color: #71717a;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="18" height="18" x="3" y="3" rx="2" ry="2"></rect>
                  <circle cx="9" cy="9" r="2"></circle>
                  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path>
                </svg>
                <div style="font-size: 11px; color: #d4d4d8; font-weight: 500;">\${t('reportPastePrompt')}</div>
                <div style="font-size: 10px; color: #71717a;">Win + Shift + S → Ctrl + V</div>
              </div>
              <div id="agy-preview-container" style="display: \${reportPastedImage ? 'flex' : 'none'}; flex-direction: column; align-items: center; gap: 8px;">
                <img id="agy-report-preview-img" src="\${reportPastedImage || ''}" style="max-height: 150px; max-width: 100%; border-radius: 6px; border: 1px solid rgba(255, 255, 255, 0.1); object-fit: contain; background: #18181b;">
                <button id="agy-remove-img-btn" style="background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3); color: #f87171; border-radius: 4px; padding: 2px 8px; font-size: 10px; cursor: pointer;">\${t('reportRemoveImg')}</button>
              </div>
            </div>

            <!-- Comment Input -->
            <div>
              <div style="font-size: 10px; color: #a1a1aa; margin-bottom: 4px; font-weight: 500;">Комментарий / Comment</div>
              <textarea id="agy-report-comment" placeholder="\${t('reportCommentPlaceholder')}" style="width: 100%; height: 60px; background: rgba(0, 0, 0, 0.35); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 6px; color: #f4f4f5; font-size: 11px; padding: 7px 9px; box-sizing: border-box; resize: none; font-family: inherit;"></textarea>
            </div>

            <!-- Toast / Status info -->
            <div id="agy-report-status" style="display: none; font-size: 10.5px; padding: 6px 9px; border-radius: 6px; background: rgba(34, 197, 94, 0.12); border: 1px solid rgba(34, 197, 94, 0.25); color: #4ade80;"></div>

            <!-- Buttons -->
            <div style="display: flex; justify-content: flex-end; gap: 6px; margin-top: 2px;">
              <button id="agy-report-cancel-btn" style="background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.08); color: #a1a1aa; border-radius: 6px; padding: 6px 12px; font-size: 11px; cursor: pointer;">\${t('reportCancelBtn')}</button>
              <button id="agy-report-submit-btn" style="background: #238636; border: 1px solid rgba(255, 255, 255, 0.15); color: #fff; border-radius: 6px; padding: 6px 14px; font-size: 11px; font-weight: 500; cursor: pointer; display: flex; align-items: center; gap: 6px;">
                <span>\${t('reportSendBtn')}</span>
                <span style="opacity: 0.7;">↗</span>
              </button>
            </div>
          </div>
        \`;

        const closeBtn = reportModal.querySelector('#agy-report-close-btn');
        const cancelBtn = reportModal.querySelector('#agy-report-cancel-btn');
        const submitBtn = reportModal.querySelector('#agy-report-submit-btn');
        const dropzone = reportModal.querySelector('#agy-paste-dropzone');
        const fileInput = reportModal.querySelector('#agy-report-file-input');
        const removeImgBtn = reportModal.querySelector('#agy-remove-img-btn');

        closeBtn.addEventListener('click', closeReportModal);
        cancelBtn.addEventListener('click', closeReportModal);

        dropzone.addEventListener('click', (e) => {
          if (e.target !== removeImgBtn && !reportPastedImage) {
            fileInput.click();
          }
        });

        fileInput.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (file) handleImageFile(file);
        });

        if (removeImgBtn) {
          removeImgBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            reportPastedImage = null;
            renderReportModal();
          });
        }

        submitBtn.addEventListener('click', handleReportSubmit);
      }

      function handleImageFile(file) {
        if (!file || !file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
          reportPastedImage = evt.target.result;
          renderReportModal();
        };
        reader.readAsDataURL(file);
      }

      function handleGlobalPaste(e) {
        if (reportModal.style.display !== 'flex') return;
        const items = (e.clipboardData || e.originalEvent?.clipboardData)?.items;
        if (!items) return;
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf('image') !== -1) {
            const blob = items[i].getAsFile();
            handleImageFile(blob);
            break;
          }
        }
      }

      window.addEventListener('paste', handleGlobalPaste);

      function handleReportSubmit() {
        const commentInput = reportModal.querySelector('#agy-report-comment');
        const statusDiv = reportModal.querySelector('#agy-report-status');
        const comment = commentInput ? commentInput.value.trim() : '';

        const title = '[i18n] ' + (currentLang === 'ru' ? 'Непереведенный элемент: ' : 'Untranslated element: ') + (comment ? comment.slice(0, 45) : 'Antigravity UI');
        const bodyLines = [
          '### ' + (currentLang === 'ru' ? 'Описание непереведенного элемента' : 'Description of untranslated element'),
          comment || (currentLang === 'ru' ? 'Обнаружен непереведенный элемент в интерфейсе Antigravity.' : 'Untranslated element detected in Antigravity UI.'),
          '',
          '### ' + (currentLang === 'ru' ? 'Скриншот' : 'Screenshot'),
          reportPastedImage ? '*(Вставьте скриншот из буфера обмена через Ctrl+V ниже / Paste screenshot below)*' : '*(Скриншот не прикреплен / No screenshot attached)*',
          '',
          '### ' + (currentLang === 'ru' ? 'Окружение' : 'Environment'),
          '- Antigravity Companion: ' + COMPANION_VERSION,
          '- ' + (currentLang === 'ru' ? 'Язык' : 'Language') + ': ' + currentLang.toUpperCase(),
          '- ' + (currentLang === 'ru' ? 'Разрешение экрана' : 'Screen resolution') + ': ' + window.innerWidth + 'x' + window.innerHeight,
          '- ' + (currentLang === 'ru' ? 'Время' : 'Date') + ': ' + new Date().toLocaleString()
        ];

        const issueUrl = 'https://github.com/voronin-s-dev/antigravity-companion/issues/new?title=' +
          encodeURIComponent(title) +
          '&body=' + encodeURIComponent(bodyLines.join(String.fromCharCode(10)));

        if (statusDiv) {
          statusDiv.style.display = 'block';
          statusDiv.textContent = t('reportCopiedNotice');
        }

        window.open(issueUrl, '_blank');

        setTimeout(() => {
          closeReportModal();
        }, 2200);
      }

      function openReportModal() {
        renderReportModal();
        reportModal.style.display = 'flex';
      }

      function closeReportModal() {
        reportModal.style.display = 'none';
        reportPastedImage = null;
      }

      reportModal.addEventListener('click', (e) => {
        if (e.target === reportModal) closeReportModal();
      });

      document.body.appendChild(reportModal);

      const reportBtn = header.querySelector('#agy-report-btn');
      const gearBtn = header.querySelector('#agy-gear-btn');
      const refreshBtn = header.querySelector('#agy-refresh-btn');
      const collapseBtn = header.querySelector('#agy-collapse-btn');
      const closeBtn = header.querySelector('#agy-close-btn');

      if (reportBtn) {
        reportBtn.addEventListener('click', () => {
          openReportModal();
        });
      }

      gearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isSettingsOpen) {
          closeSettings(true);
        } else {
          openSettings();
        }
      });

      function applyCollapseState() {
        hideBadgeTooltip();

        if (currentPlacement === 'sidebar') {
          pillSummary.style.display = 'none';

          if (isSettingsOpen || (!isCollapsed && isVisible)) {
            header.style.display = 'flex';
            content.style.display = isSettingsOpen ? 'none' : 'block';
            settingsPanel.style.display = isSettingsOpen ? 'flex' : 'none';
            const panelWidth = isSettingsOpen ? 285 : 270;
            container.style.position = 'fixed';
            container.style.zIndex = '10000001';
            container.style.width = panelWidth + 'px';
            container.style.padding = '10px 12px';
            container.style.display = 'block';
            container.style.cursor = 'default';

            const sbBtn = document.getElementById('agy-sidebar-limits-btn');
            if (sbBtn) {
              const rect = sbBtn.getBoundingClientRect();
              const winW = window.innerWidth;
              const winH = window.innerHeight;
              if (rect.top < winH / 2) {
                container.style.top = Math.max(8, Math.round(rect.bottom + 8)) + 'px';
                container.style.bottom = 'auto';
              } else {
                container.style.bottom = Math.max(8, Math.round(winH - rect.top + 8)) + 'px';
                container.style.top = 'auto';
              }
              if (rect.left > winW / 2) {
                const rightDist = Math.max(8, Math.min(winW - panelWidth - 8, Math.round(winW - rect.right)));
                container.style.right = rightDist + 'px';
                container.style.left = 'auto';
              } else {
                const leftDist = Math.max(8, Math.min(winW - panelWidth - 8, Math.round(rect.left)));
                container.style.left = leftDist + 'px';
                container.style.right = 'auto';
              }
            } else {
              container.style.left = '12px';
              container.style.bottom = '52px';
              container.style.top = 'auto';
              container.style.right = 'auto';
            }
          } else {
            container.style.display = 'none';
          }
          return;
        }

        if (!isVisible) {
          container.style.display = 'none';
          return;
        }
        applySavedPosition();

        if (isSettingsOpen) {
          header.style.display = 'flex';
          content.style.display = 'none';
          settingsPanel.style.display = 'flex';
          pillSummary.style.display = 'none';

          container.style.width = '265px';
          container.style.padding = '8px 10px';
          container.style.fontSize = '11px';

          container.style.cursor = 'default';
          container.style.display = 'block';
        } else if (isCollapsed) {
          header.style.display = 'none';
          content.style.display = 'none';
          settingsPanel.style.display = 'none';
          pillSummary.style.display = 'flex';
          container.style.width = 'auto';

          container.style.padding = '3px 7px';
          container.style.fontSize = '10.5px';
          pillSummary.style.gap = '4px';

          container.style.cursor = 'move';
          container.style.display = 'flex';
        } else {
          header.style.display = 'flex';
          content.style.display = 'block';
          settingsPanel.style.display = 'none';
          pillSummary.style.display = 'none';

          container.style.width = '240px';
          container.style.padding = '8px 10px';
          container.style.fontSize = '11px';

          container.style.cursor = 'default';
          container.style.display = 'block';
        }
        localStorage.setItem('agy_limits_collapsed', isCollapsed ? 'true' : 'false');
        requestAnimationFrame(() => {
          clampToViewport();
        });
      }

      collapseBtn.addEventListener('click', () => {
        if (isSettingsOpen) closeSettings(true);
        isCollapsed = true;
        applyCollapseState();
      });

      pillSummary.addEventListener('click', (e) => {
        if (hasDragged) return;
        if (e.target.closest('.agy-pill-gear-btn')) return;
        isCollapsed = false;
        applyCollapseState();
      });

      closeBtn.addEventListener('click', () => {
        if (isSettingsOpen) closeSettings(true);
        if (currentPlacement === 'sidebar') {
          isCollapsed = true;
          applyCollapseState();
        } else {
          toggleLimitsWidget(false);
        }
      });

      function setupInterval(ms) {
        if (window.__agyLimitsInterval) clearInterval(window.__agyLimitsInterval);
        if (window.__agyUpdateCheckTimeout) clearTimeout(window.__agyUpdateCheckTimeout);
        if (window.__agyUpdateCheckInterval) clearInterval(window.__agyUpdateCheckInterval);
        if (ms > 0) {
          window.__agyLimitsInterval = setInterval(() => updateLimits(false), ms);
        }
      }

      function renderCircleRing(fraction, color) {
        const r = 9;
        const circ = 2 * Math.PI * r;
        const offset = Math.max(0, circ - fraction * circ);
        return \`
          <div style="position: relative; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
            <svg viewBox="0 0 24 24" style="width: 100%; height: 100%; transform: rotate(-90deg);">
              <circle cx="12" cy="12" r="\${r}" fill="transparent" stroke="rgba(255,255,255,0.12)" stroke-width="2.8"></circle>
              <circle cx="12" cy="12" r="\${r}" fill="transparent" stroke="\${color}" stroke-width="2.8" stroke-dasharray="\${circ.toFixed(2)}" stroke-dashoffset="\${offset.toFixed(2)}" stroke-linecap="round" style="transition: stroke-dashoffset 0.3s ease;"></circle>
            </svg>
          </div>
        \`;
      }

      async function updateLimits(isManual = false) {
        if (isUpdatingLimits) return;
        isUpdatingLimits = true;

        if (isManual) {
          initRetryCount = 0;
          if (initRetryTimer) {
            clearTimeout(initRetryTimer);
            initRetryTimer = null;
          }
        }

        // Spin ONLY the SVG inside refresh button (hover box remains stationary)
        const refreshSvg = refreshBtn.querySelector('svg');
        if (refreshSvg) {
          refreshSvg.style.transformOrigin = 'center center';
          refreshSvg.style.transition = 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)';
          refreshSvg.style.transform = 'rotate(360deg)';
          setTimeout(() => {
            refreshSvg.style.transition = 'none';
            refreshSvg.style.transform = 'rotate(0deg)';
          }, 450);
        }

        if (!hasLoadedQuota && (!content.innerHTML || content.innerHTML.trim() === '')) {
          content.innerHTML = \`<div style="color: #a1a1aa; font-size: 11px; padding: 6px 8px; display: flex; align-items: center; gap: 6px;"><span class="agy-pulse-badge" style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #eab308;"></span><span>\${t('serviceConnecting')}</span></div>\`;
        }

        function scheduleInitRetry() {
          if (!hasLoadedQuota && initRetryCount < MAX_INIT_RETRIES) {
            initRetryCount++;
            const delay = Math.min(2500, 800 + initRetryCount * 100);
            if (initRetryTimer) clearTimeout(initRetryTimer);
            initRetryTimer = setTimeout(() => {
              initRetryTimer = null;
              updateLimits(false);
            }, delay);
            return true;
          }
          return false;
        }

        try {
          const service = getQuotaService();
          if (!service) {
            if (scheduleInitRetry()) {
              return;
            }
            content.innerHTML = \`<div style="color: #ef4444; padding: 4px;">\${t('serviceErr')}</div>\`;
            return;
          }

          const res = await service.retrieveUserQuotaSummary();
          const groups = res?.response?.groups || [];

          if (groups.length === 0) {
            if (scheduleInitRetry()) {
              return;
            }
          }

          hasLoadedQuota = true;
          initRetryCount = 0;
          if (initRetryTimer) {
            clearTimeout(initRetryTimer);
            initRetryTimer = null;
          }

          let html = '';
          const geminiPillItems = [];
          const claudePillItems = [];
          const currentFractions = {};

          for (let i = 0; i < groups.length; i++) {
            const grp = groups[i];
            const isGemini = grp.displayName?.toLowerCase().includes('gemini');
            const grpTitle = currentLang === 'ru' 
              ? (isGemini ? t('geminiGroup') : t('claudeGroup'))
              : (grp.displayName || (isGemini ? t('geminiGroup') : t('claudeGroup')));

            if (i > 0) {
              html += '<div style="height: 1px; background: rgba(255, 255, 255, 0.06); margin: 6px 0;"></div>';
            }

            const grpIcon = isGemini ? GEMINI_ICON_SVG : CLAUDE_ICON_SVG;
            html += \`<div style="margin-bottom: 2px;">
              <div style="padding: 2px 2px 4px 2px; font-size: 11px; font-weight: 500; color: #a1a1aa; letter-spacing: 0.1px; display: flex; align-items: center; gap: 5px;">
                \${grpIcon}
                <span>\${grpTitle}</span>
              </div>\`;

            for (const b of (grp.buckets || [])) {
              const fraction = b.remaining?.value ?? (typeof b.remainingFraction === 'number' ? b.remainingFraction : 1);
              const pct = Math.round(fraction * 100);
              const reset = formatReset(b.resetTime?.seconds);
              const color = getColor(fraction);
              const is5h = b.bucketId?.includes('5h') || b.displayName?.toLowerCase().includes('five');
              
              const label = currentLang === 'ru'
                ? (is5h ? t('fiveHourLimit') : t('weeklyLimit'))
                : (b.displayName || (is5h ? t('fiveHourLimit') : t('weeklyLimit')));

              const itemKey = (isGemini ? 'gemini_' : 'claude_') + (is5h ? '5h' : 'weekly');
              currentFractions[itemKey] = fraction;
              if (pillItems.includes(itemKey)) {
                const badgeLabel = is5h ? t('badge5h') : t('badgeWeekly');
                const groupShort = isGemini ? 'Gemini' : 'Claude';
                const fullMetricTitle = \`\${groupShort}: \${label}\`;
                const resetSec = b.resetTime?.seconds || '';

                const pctColor = fraction < 0.25 ? color : 'rgb(229, 229, 229)';
                const badgeItem = \`
                  <span class="agy-pill-badge agy-tabular-nums" role="button" tabindex="0" data-reset="\${resetSec}" data-title="\${fullMetricTitle}" style="display: inline-flex; align-items: baseline; justify-content: center; gap: 3px; padding: 1.5px 4px; border-radius: 5px; cursor: pointer; background: transparent; border: none; transition: all 0.14s ease;">
                    <span style="width: 5px; height: 5px; border-radius: 50%; background: \${color}; flex-shrink: 0; align-self: center; opacity: 0.9; pointer-events: none;"></span>
                    <b style="color: \${pctColor}; font-weight: 600; font-size: 11.5px; letter-spacing: -0.2px; pointer-events: none;" class="agy-tabular-nums">\${pct}%</b>
                    <span style="font-size: 9.5px; color: rgba(229, 229, 229, 0.55); font-weight: 500; pointer-events: none;">\${badgeLabel}</span>
                  </span>
                \`;
                if (isGemini) geminiPillItems.push(badgeItem);
                else claudePillItems.push(badgeItem);
              }

              html += \`
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 3px 2px; border-radius: 4px; transition: background 0.1s;">
                  <div style="line-height: 1.25;">
                    <div style="font-size: 11.5px; color: #ffffff; font-weight: 400;">\${label}</div>
                    \${reset ? \`<div style="font-size: 10px; color: #8a8784; margin-top: 1px;" class="agy-tabular-nums">\${reset}</div>\` : ''}
                  </div>
                  <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                    <span style="font-weight: 600; font-size: 12px; color: #ffffff; min-width: 32px; text-align: right;" class="agy-tabular-nums">\${pct}%</span>
                    \${renderCircleRing(fraction, color)}
                  </div>
                </div>
              \`;
            }
            html += '</div>';
          }

          // Detect limit resets (transition from < 100% to 100%)
          let shouldPlay5h = false;
          let shouldPlayWeekly = false;
          if (prevBucketFractions !== null) {
            for (const [key, prevFrac] of Object.entries(prevBucketFractions)) {
              const newFrac = currentFractions[key];
              if (newFrac !== undefined && prevFrac < 0.999 && newFrac >= 0.999) {
                if (key.endsWith('5h') && sound5hEnabled) shouldPlay5h = true;
                if (key.endsWith('weekly') && soundWeeklyEnabled) shouldPlayWeekly = true;
              }
            }
          }
          prevBucketFractions = currentFractions;

          if (shouldPlayWeekly) {
            playResetSound('weekly');
          } else if (shouldPlay5h) {
            playResetSound('5h');
          }

          let pillHtml = '';
          if (geminiPillItems.length > 0 && claudePillItems.length > 0) {
            pillHtml += \`
              <div style="display: flex; flex-direction: column; gap: 2.5px;">
                <div style="display: flex; align-items: center; gap: 5px;">
                  <span style="display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; flex-shrink: 0;">\${GEMINI_ICON_SVG}</span>
                  <div style="display: flex; align-items: center; gap: 2.5px;">
                    \${geminiPillItems.join('')}
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 5px;">
                  <span style="display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; flex-shrink: 0;">\${CLAUDE_ICON_SVG}</span>
                  <div style="display: flex; align-items: center; gap: 2.5px;">
                    \${claudePillItems.join('')}
                  </div>
                </div>
              </div>
            \`;
          } else if (geminiPillItems.length > 0) {
            pillHtml += \`
              <div style="display: inline-flex; align-items: center; gap: 5px;">
                <span style="display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; flex-shrink: 0;">\${GEMINI_ICON_SVG}</span>
                <div style="display: flex; align-items: center; gap: 2.5px;">
                  \${geminiPillItems.join('')}
                </div>
              </div>
            \`;
          } else if (claudePillItems.length > 0) {
            pillHtml += \`
              <div style="display: inline-flex; align-items: center; gap: 5px;">
                <span style="display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; flex-shrink: 0;">\${CLAUDE_ICON_SVG}</span>
                <div style="display: inline-flex; align-items: center; gap: 2.5px;">
                  \${claudePillItems.join('')}
                </div>
              </div>
            \`;
          }
          if (!pillHtml) {
            pillHtml = \`<span style="color: #8a8784; font-size: 10.5px;">\${t('noItemsSelected')}</span>\`;
          }

          content.innerHTML = html;
          pillSummary.innerHTML = pillHtml + \`
            <span class="agy-pill-steps agy-tabular-nums" style="font-size: 9.5px; font-weight: 600; padding: 1.5px 5px; border-radius: 5px; background: rgba(255,255,255,0.065); border: 1px solid rgba(255,255,255,0.06); color: rgba(239,239,239,0.85); margin-left: 4px; display: inline-flex; align-items: center;"></span>
            <span class="agy-pill-gear-btn agy-tactile-btn" title="\${t('settingsModalTitle') || 'Настройки'}" style="cursor: pointer; opacity: 0.65; margin-left: 4px; padding: 1px 4px; border-radius: 5px; background: rgba(255,255,255,0.06); display: inline-flex; align-items: center; justify-content: center; transition: opacity 0.15s, background 0.15s;">\${GEAR_ICON_SVG}</span>
            <span title="Развернуть" style="color: #8a8784; font-size: 9px; margin-left: 4px; padding: 1px 3px; border-radius: 4px; background: rgba(255,255,255,0.05); display: inline-flex; align-items: center;">▲</span>
          \`;

          lastGeminiPillItems = geminiPillItems;
          lastClaudePillItems = claudePillItems;
          renderSidebarButtonContent();
          updateSessionStepDisplays();

          const pGear = pillSummary.querySelector('.agy-pill-gear-btn');
          if (pGear) {
            pGear.addEventListener('mouseenter', () => { pGear.style.opacity = '1'; pGear.style.background = 'rgba(255,255,255,0.15)'; });
            pGear.addEventListener('mouseleave', () => { pGear.style.opacity = '0.65'; pGear.style.background = 'rgba(255,255,255,0.06)'; });
            pGear.addEventListener('click', (e) => {
              e.stopPropagation();
              openSettings();
            });
          }

          // Bind live tooltips for each badge
          pillSummary.querySelectorAll('.agy-pill-badge').forEach(badge => {
            badge.addEventListener('mouseenter', (e) => {
              e.stopPropagation();
              showBadgeTooltip(badge);
            });
            badge.addEventListener('mouseleave', (e) => {
              e.stopPropagation();
              hideBadgeTooltip();
            });
            badge.addEventListener('keydown', (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                if (activeBadge === badge) {
                  hideBadgeTooltip();
                } else {
                  showBadgeTooltip(badge);
                }
              }
            });
          });

          applyCollapseState();
        } catch (e) {
          if (scheduleInitRetry()) {
            return;
          }
          if (hasLoadedQuota) {
            console.warn('[Companion Limits] Transient quota fetch error:', e.message);
          } else {
            content.innerHTML = \`<div style="color: #ef4444; font-size: 10px; padding: 4px;">\${t('serviceErr')}: \${e.message}</div>\`;
          }
        } finally {
          isUpdatingLimits = false;
        }
      }

      let currentSessionConvId = null;
      let lastKnownStepCount = 1;

      function getSessionStepCount() {
        // 1. Поиск канонического массива turns в React Fiber активного диалога (запросы пользователя)
        try {
          const candidates = [
            document.querySelector('[data-testid="autoscroll-viewport"]'),
            document.querySelector('[data-testid="user-input-step"]'),
            document.querySelector('button.sr-only'),
            document.querySelector('[data-testid="conversation-view"]')
          ];
          for (const el of candidates) {
            if (!el) continue;
            const key = Object.keys(el).find(k => k.startsWith('__reactFiber'));
            if (!key) continue;
            let f = el[key];
            while (f) {
              const p = f.memoizedProps;
              if (p) {
                const convId = p.conversationId || p.trajectorySlice?.conversationId;
                if (Array.isArray(p.turns) && p.turns.length > 0) {
                  if (convId && convId !== currentSessionConvId) {
                    currentSessionConvId = convId;
                    lastKnownStepCount = p.turns.length;
                  } else {
                    lastKnownStepCount = Math.max(lastKnownStepCount, p.turns.length);
                  }
                  return lastKnownStepCount;
                }
              }
              f = f.return;
            }
          }
        } catch (e) {}

        // 2. Резервный подсчет по DOM-узлам сообщений пользователя
        const userSteps = document.querySelectorAll('[data-testid="user-input-step"]').length;
        if (userSteps > 0) {
          lastKnownStepCount = userSteps;
          return lastKnownStepCount;
        }

        return lastKnownStepCount || 1;
      }

      function updateSessionStepDisplays() {
        const steps = getSessionStepCount();
        const color = steps >= 35 ? '#ef4444' : (steps >= 25 ? '#f59e0b' : '#9ca3af');
        const text = \`\${currentLang === 'ru' ? 'Шаг' : 'Step'} \${steps}/40\`;
        const tipTitle = currentLang === 'ru'
          ? \`Текущая сессия: \${steps} запросов из 40 рекомендованных. Нажмите, чтобы скопировать команду /handoff для перехода в свежий диалог.\`
          : \`Current session: \${steps} of 40 recommended turns. Click to copy /handoff command to start a fresh chat.\`;

        function styleStepBadge(el) {
          if (!el) return;
          el.textContent = text;
          el.style.color = color;
          el.title = tipTitle;
          el.style.cursor = 'pointer';
          if (steps >= 35) {
            el.classList.add('agy-pulse-badge');
            el.style.borderColor = 'rgba(239, 68, 68, 0.4)';
            el.style.background = 'rgba(239, 68, 68, 0.12)';
          } else if (steps >= 25) {
            el.classList.remove('agy-pulse-badge');
            el.style.borderColor = 'rgba(245, 158, 11, 0.3)';
            el.style.background = 'rgba(245, 158, 11, 0.1)';
          } else {
            el.classList.remove('agy-pulse-badge');
            el.style.borderColor = 'rgba(255, 255, 255, 0.08)';
            el.style.background = 'rgba(255, 255, 255, 0.06)';
          }
          if (!el.__agyHandled) {
            el.__agyHandled = true;
            el.addEventListener('click', (e) => {
              e.stopPropagation();
              e.preventDefault();
              try {
                navigator.clipboard.writeText('/handoff');
                const orig = el.textContent;
                el.textContent = '✓ /handoff';
                setTimeout(() => { el.textContent = orig; }, 1600);
              } catch (err) {}
            });
          }
        }

        const headerSteps = header.querySelector('#agy-header-step-count');
        if (headerSteps) {
          headerSteps.style.display = 'inline-block';
          styleStepBadge(headerSteps);
        }

        const sbSteps = document.querySelector('.agy-sidebar-steps');
        if (sbSteps) {
          styleStepBadge(sbSteps);
        }

        const pillSteps = pillSummary.querySelector('.agy-pill-steps');
        if (pillSteps) {
          styleStepBadge(pillSteps);
        }
      }

      const sessionStepInterval = setInterval(updateSessionStepDisplays, 1000);

      // Мгновенная реакция при переключении бесед в сайдбаре
      function handleConversationSwitchTrigger() {
        setTimeout(updateSessionStepDisplays, 150);
        setTimeout(updateSessionStepDisplays, 600);
      }
      document.addEventListener('click', (e) => {
        if (e.target.closest('[data-testid*="conversation"]')) {
          handleConversationSwitchTrigger();
        }
      }, true);
      window.addEventListener('popstate', handleConversationSwitchTrigger, true);

      // Pre-flight Paste Guard (Clipboard Bloat Check)
      let pasteToastTimer = null;
      function showPasteGuardToast(lines, tokens) {
        let toast = document.getElementById('agy-paste-guard-toast');
        if (!toast) {
          toast = document.createElement('div');
          toast.id = 'agy-paste-guard-toast';
          toast.style.cssText = \`
            position: fixed;
            z-index: 10000000;
            background: rgba(26, 23, 19, 0.94);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid rgba(245, 158, 11, 0.35);
            box-shadow: 0 16px 36px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(245, 158, 11, 0.2);
            border-radius: 9px;
            padding: 7px 12px;
            color: #fbbf24;
            font-size: 11px;
            font-family: "Google Sans Flex", "Google Sans", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            display: flex;
            align-items: center;
            gap: 8px;
            opacity: 0;
            transform: translateY(4px);
            transition: opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1), transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
            pointer-events: auto;
            max-width: 90vw;
          \`;
          document.body.appendChild(toast);
        }

        const box = document.querySelector('[data-testid="agent-input-box"]');
        if (box) {
          const r = box.getBoundingClientRect();
          const bottom = Math.max(10, Math.round(window.innerHeight - r.top + 8));
          const left = Math.round(r.left + r.width / 2);
          toast.style.bottom = bottom + 'px';
          toast.style.left = left + 'px';
          toast.style.transform = 'translateX(-50%) translateY(0px)';
        } else {
          toast.style.bottom = '80px';
          toast.style.left = '50%';
          toast.style.transform = 'translateX(-50%) translateY(0px)';
        }

        const msgText = currentLang === 'ru'
          ? \`Вставка <span class="agy-tabular-nums" style="font-weight: 600; color: #fde68a;">\${lines}</span> строк (~ <span class="agy-tabular-nums" style="font-weight: 600; color: #fde68a;">\${tokens.toLocaleString()}</span> токенов). Экономнее сохранить текст в файл и дать агенту ссылку.\`
          : \`Pasting <span class="agy-tabular-nums" style="font-weight: 600; color: #fde68a;">\${lines}</span> lines (~ <span class="agy-tabular-nums" style="font-weight: 600; color: #fde68a;">\${tokens.toLocaleString()}</span> tokens). Consider saving to a file to preserve context.\`;

        toast.innerHTML = \`
          <span style="display: inline-flex; align-items: center;">\${ALERT_ICON_SVG}</span>
          <span>\${msgText}</span>
          <button id="agy-toast-close" class="agy-tactile-btn" style="background: none; border: none; color: #a1a1aa; cursor: pointer; padding: 2px 4px; display: inline-flex; align-items: center; border-radius: 3px;">\${CLOSE_ICON_SVG}</button>
        \`;

        const closeBtn = toast.querySelector('#agy-toast-close');
        if (closeBtn) {
          closeBtn.addEventListener('click', () => {
            toast.style.opacity = '0';
            setTimeout(() => { if (toast.parentElement) toast.remove(); }, 200);
          });
        }

        toast.style.display = 'flex';
        requestAnimationFrame(() => {
          toast.style.opacity = '1';
          toast.style.transform = 'translateX(-50%) translateY(0px)';
        });

        if (pasteToastTimer) clearTimeout(pasteToastTimer);
        pasteToastTimer = setTimeout(() => {
          toast.style.opacity = '0';
          setTimeout(() => { if (toast.parentElement) toast.remove(); }, 200);
        }, 7000);
      }

      function handleInputPaste(e) {
        const box = document.querySelector('[data-testid="agent-input-box"]');
        if (!box) return;
        const active = document.activeElement;
        if (!box.contains(active) && active !== box) return;

        const clip = e.clipboardData || window.clipboardData;
        const clipText = clip ? (clip.getData('text/plain') || clip.getData('text')) : '';
        if (!clipText) return;

        const lines = clipText.split(String.fromCharCode(10)).length;
        const chars = clipText.length;
        if (chars > 1200 || lines > 35) {
          const estTokens = Math.round(chars / 3.5);
          showPasteGuardToast(lines, estTokens);
        }
      }
      window.addEventListener('paste', handleInputPaste, true);

      refreshBtn.addEventListener('click', () => updateLimits(true));

      function handleWindowFocus() {
        if (!hasLoadedQuota) {
          updateLimits(false);
        }
      }
      window.addEventListener('focus', handleWindowFocus);

      async function checkCompanionUpdateBackground() {
        try {
          const res = await fetch('http://127.0.0.1:9229/api/check-update', {
            method: 'POST',
            signal: AbortSignal.timeout(8000)
          });
          if (!res.ok) return;
          const data = await res.json();
          const hasAppUpdate = !!(data && !data.locked && data.hasAppUpdate && data.remoteVersion);
          window.__agyLatestVersion = hasAppUpdate ? data.remoteVersion : null;
          window.__agyUpdateState = {
            hasAppUpdate: hasAppUpdate,
            latestVersion: (data && data.remoteVersion) || null,
            hasDictUpdate: !!(data && !data.locked && data.hasDictUpdate),
            remoteTerms: (data && data.remoteTerms) || null,
            locked: !!(data && data.locked)
          };
          renderSidebarButtonContent();
          if (isSettingsOpen) {
            const sp = document.getElementById('agy-panel-settings');
            if (sp) {
              const vBadge = sp.querySelector('#agy-settings-version-badge');
              const uMsg = sp.querySelector('#agy-settings-update-msg');
              if (hasAppUpdate) {
                if (vBadge) {
                  vBadge.style.color = '#fda4af';
                  vBadge.textContent = '● ' + COMPANION_VERSION + ' → v' + data.remoteVersion;
                }
                if (uMsg) {
                  uMsg.style.display = 'block';
                  uMsg.style.background = 'rgba(244, 63, 94, 0.16)';
                  uMsg.style.color = '#fda4af';
                  uMsg.textContent = currentLang === 'ru'
                    ? 'Доступна новая версия v' + data.remoteVersion
                    : 'Update available: v' + data.remoteVersion;
                }
              }
            }
          }
        } catch (e) {}
      }

      updateLimits(false);
      setupInterval(currentIntervalMs);
      fetchBackupStatus();
      if (window.__agyUpdateCheckTimeout) clearTimeout(window.__agyUpdateCheckTimeout);
      if (window.__agyUpdateCheckInterval) clearInterval(window.__agyUpdateCheckInterval);
      window.__agyUpdateCheckTimeout = setTimeout(checkCompanionUpdateBackground, 3000);
      window.__agyUpdateCheckInterval = setInterval(checkCompanionUpdateBackground, 60 * 60 * 1000);

      window.__agyLimitsCleanup = () => {
        if (initRetryTimer) clearTimeout(initRetryTimer);
        window.removeEventListener('focus', handleWindowFocus);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        window.removeEventListener('resize', onViewportResize);
        window.removeEventListener('keydown', handleKeyDown, true);
        document.removeEventListener('keydown', handleKeyDown, true);
        document.removeEventListener('mousedown', handleOutsideClick);
        if (window.visualViewport) {
          window.visualViewport.removeEventListener('resize', onViewportResize);
        }
        if (sidebarInterval) clearInterval(sidebarInterval);
        const sbBtn = document.getElementById('agy-sidebar-limits-btn');
        if (sbBtn) sbBtn.remove();
        if (tooltipTimer) clearInterval(tooltipTimer);
        if (window.__agyLimitsInterval) clearInterval(window.__agyLimitsInterval);
        if (window.__agyUpdateCheckTimeout) clearTimeout(window.__agyUpdateCheckTimeout);
        if (window.__agyUpdateCheckInterval) clearInterval(window.__agyUpdateCheckInterval);
        if (sessionStepInterval) clearInterval(sessionStepInterval);
        if (backupPollInterval) clearInterval(backupPollInterval);
        window.removeEventListener('paste', handleInputPaste, true);
        const pgt = document.getElementById('agy-paste-guard-toast');
        if (pgt) pgt.remove();
        const p = document.getElementById('agy-limits-floating-panel');
        if (p) p.remove();
        const t = document.getElementById('agy-limits-tooltip');
        if (t) t.remove();
        const smb = document.getElementById('agy-settings-modal-backdrop');
        if (smb) smb.remove();
        const sp = document.getElementById('agy-panel-settings');
        if (sp) sp.remove();
        window.removeEventListener('paste', handleGlobalPaste);
        const rm = document.getElementById('agy-report-modal');
        if (rm) rm.remove();
        const st = document.getElementById('agy-companion-ux-styles');
        if (st) st.remove();
      };

      return { status: 'responsive_positioning_and_cleanup_ready' };
    })()`;

    ws.send(JSON.stringify({
      id: 1,
      method: 'Runtime.evaluate',
      params: { expression: injectionCode, returnByValue: true }
    }));
  };

  ws.onmessage = (evt) => {
    const msg = JSON.parse(evt.data);
    if (msg.id === 1) {
      if (msg.result?.exceptionDetails) {
        console.error('[Antigravity Limits Widget] Evaluation Error:', msg.result.exceptionDetails);
        ws.close();
        reject(new Error(msg.result.exceptionDetails.text || 'CDP Evaluation Error'));
      } else {
        console.log('[Antigravity Limits Widget] Injected successfully:', msg.result?.result?.value);
        ws.close();
        resolve(msg.result?.result?.value);
      }
    }
  };

  ws.onerror = (err) => {
    reject(err);
  };
});
}

module.exports = { injectWidget };

if (require.main === module) {
  injectWidget().catch(console.error);
}
