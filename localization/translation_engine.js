/**
 * Antigravity High-Fidelity UI Translation Engine (Safe Edition)
 * 
 * - React-safe Virtual DOM protection (no node replacement, only textValue)
 * - Strict content isolation: never touches user chat (.prose), code blocks, or terminal
 * - Full self-mutation guard: isInternalMutating prevents any observer recursion
 * - childList-only subtree observation with requestAnimationFrame debounce
 * - Bidirectional translation dictionary with reverse map for instant zero-reload RU <-> EN switching
 */

(function() {
  if (typeof window !== 'undefined' && window.__agyTranslatorCleanup) {
    try { window.__agyTranslatorCleanup(); } catch (e) {}
  }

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

  let currentLang = localStorage.getItem('agy_lang') || 'ru';
  let isInternalMutating = false;

  const STANDARD_SETTINGS_SCREENS = new Set([
    'settings-nav-item-General',
    'settings-nav-item-App',
    'settings-nav-item-Appearance',
    'settings-nav-item-Voice',
    'settings-nav-item-Notifications',
    'settings-nav-item-Models',
    'settings-nav-item-Permissions',
    'settings-nav-item-Browser',
    'settings-nav-item-Customizations',
    'settings-nav-item-Credentials',
    'settings-nav-item-Developer',
    'settings-nav-item-Tab',
    'settings-nav-item-Editor',
    'settings-nav-item-Shortcuts',
    'settings-nav-item-Account',
    'settings-nav-item-Provide Feedback',
    'settings-nav-item-Conversations'
  ]);

  const EXCLUDED_SELECTORS = [
    'script',
    'style',
    'noscript',
    'pre',
    'code',
    '.monaco-editor',
    '.xterm',
    'textarea',
    '[contenteditable="true"]',
    '[data-lexical-editor]',
    '[role="log"]',
    '#agy-limits-floating-panel',
    '.font-mono',
    '[data-testid="conversation-row-sidebar"] span.truncate',
    '[data-testid="project-header"]',
    '[data-project-card]',
    '[data-project-label]',
    '[data-project-name]',
    '[data-testid="project-selector-item"]',
    '[data-testid="breadcrumb-segment"]',
    '[data-testid*="project-name"]',
    '[data-testid*="project-title"]',
    '[data-testid*="workspace-name"]',
    '[data-testid*="workspace-title"]',
    '.flex.items-center.gap-2.h-7:has(button[aria-label*="name" i], button[aria-label*="имя" i], button[aria-label*="проекта" i])',
    '[data-testid*="file-tree"]',
    '[data-testid*="file-node"]',
    '[data-testid*="explorer-item"]',
    '[data-testid*="tab-label"]',
    '.monaco-list-row',
    '[data-testid="user-message-bubble"]',
    '.agy-user-bubble-frame',
    '.markdown-alert',
    '[data-testid="menu-option-label"]',
    '[data-testid="hover-card-title"]',
    '[data-testid="menu-option-trailing-label"]',
    '#typeahead-menu li.item > span.text'
  ].join(', ');

  const EXCLUDED_ATTR_SELECTORS = [
    'script',
    'style',
    'noscript',
    '#agy-limits-floating-panel',
    '.monaco-editor',
    '.xterm'
  ].join(', ');

  const HARD_EXCLUDED_SELECTORS = [
    'head',
    'script',
    'style',
    'noscript',
    'pre',
    'code',
    '.monaco-editor',
    '.xterm',
    'textarea',
    '[contenteditable="true"]',
    '[data-lexical-editor]',
    '#agy-limits-floating-panel',
    '.font-mono'
  ].join(', ');

  const OVERLAY_CONTAINER_SELECTORS = [
    '[data-testid="toast-notification"]',
    '[data-testid="toast-permission"]',
    '.toast-viewport',
    '.compact-tooltip',
    '[role="tooltip"]',
    '[role="dialog"]',
    '[role="alertdialog"]',
    '[data-base-ui-portal]',
    '[data-radix-popper-content-wrapper]'
  ].join(', ');

  const CHAT_PRIVATE_SELECTORS = [
    '.chat-message',
    '.user-message',
    '.agent-message',
    '[data-testid="planner-response-text"]',
    '[data-testid="user-message-bubble"]',
    '.agy-user-bubble-frame',
    '[data-mention-menu]',
    '#typeahead-menu'
  ].join(', ');

  const IDENTITY_AND_CHAT_EXCLUDED_SELECTORS = [
    '[data-testid="conversation-row-sidebar"] span.truncate',
    '[data-testid="project-header"]',
    '[data-project-card]',
    '[data-project-label]',
    '[data-project-name]',
    '[data-testid="project-selector-item"]',
    '[data-testid="breadcrumb-segment"]',
    '[data-testid*="project-name"]',
    '[data-testid*="project-title"]',
    '[data-testid*="workspace-name"]',
    '[data-testid*="workspace-title"]',
    '.flex.items-center.gap-2.h-7:has(button[aria-label*="name" i], button[aria-label*="имя" i], button[aria-label*="проекта" i])',
    '[data-testid*="file-tree"]',
    '[data-testid*="file-node"]',
    '[data-testid*="explorer-item"]',
    '[role="region"][aria-label="Explorer"]',
    '[role="region"][aria-label="Просмотр файлов"]',
    '[data-testid*="tab-label"]',
    '.monaco-list-row',
    '[data-testid="user-message-bubble"]',
    '.agy-user-bubble-frame',
    '[data-testid="step-plan-item"]',
    '[data-testid="menu-option-label"]',
    '[data-testid="hover-card-title"]',
    '[data-testid="menu-option-trailing-label"]',
    '#typeahead-menu li.item > span.text'
  ].join(', ');

  function isExcluded(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    try {
      // Служебные плашки действий сообщений и таймстампы никогда не исключаются (кроме кода внутри них)
      if (node.closest('[data-testid="user-message-actions"], [data-tooltip-id^="timestamp-"]')) {
        return !!(node.matches(HARD_EXCLUDED_SELECTORS) || node.closest(HARD_EXCLUDED_SELECTORS));
      }

      if (node.matches(HARD_EXCLUDED_SELECTORS) || node.closest(HARD_EXCLUDED_SELECTORS)) return true;
      if (node.closest('[data-testid="breadcrumb-segment"]')) {
        const bText = (node.textContent || '').trim();
        if (bText === 'Customizations' || bText === 'Customization' || bText === 'Кастомизация') return false;
      }
      if (node.closest('[data-testid="project-header-machine"]')) return false;
      if (node.matches(IDENTITY_AND_CHAT_EXCLUDED_SELECTORS) || node.closest(IDENTITY_AND_CHAT_EXCLUDED_SELECTORS)) return true;

      const sysOverlay = node.closest(OVERLAY_CONTAINER_SELECTORS);
      const inPrivateChat = !!node.closest(CHAT_PRIVATE_SELECTORS);
      const inConversation = !!node.closest('[data-testid="conversation-view"], [data-testid="planner-response-text"], [data-testid="user-message-bubble"], .chat-message, .user-message, .agent-message, [data-testid*="message"]');
      if (node.closest('.prose, .leading-relaxed.select-text.break-words, .animate-markdown') && inConversation) return true;
      if (!(sysOverlay && !inPrivateChat)) {
        if (node.matches(EXCLUDED_SELECTORS)) return true;
        if (node.closest(EXCLUDED_SELECTORS)) return true;
      }

      const trigger = node.closest('[data-testid="project-selector-trigger"]');
      if (trigger) {
        const text = (node.textContent || '').trim();
        if (text === 'No project' || text === 'Без проекта') return false;
        return true;
      }
      const settingsNavBtn = node.closest('button[data-testid^="settings-nav-item-"]');
      if (settingsNavBtn) {
        const tid = settingsNavBtn.getAttribute('data-testid');
        if (tid && !STANDARD_SETTINGS_SCREENS.has(tid)) {
          return true;
        }
      }
      const projectHeader = node.closest('.flex.items-center.gap-2.h-7');
      if (projectHeader && projectHeader.querySelector('button[aria-label*="name" i], button[aria-label*="имя" i], button[aria-label*="проекта" i]')) {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function isAttrExcluded(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return true;
    try {
      if (node.matches(EXCLUDED_ATTR_SELECTORS)) return true;
      if (node.closest(EXCLUDED_ATTR_SELECTORS)) return true;
    } catch (e) {}
    return false;
  }

  let cachedRev = null;
  function getReverseMap() {
    if (cachedRev) return cachedRev;
    const dict = window.__agyDictRu;
    if (!dict) return {};
    cachedRev = {};
    if (dict.exact) {
      for (const [en, ru] of Object.entries(dict.exact)) {
        cachedRev[ru] = en;
      }
    }
    if (dict.attributes) {
      for (const [en, ru] of Object.entries(dict.attributes)) {
        cachedRev[ru] = en;
      }
    }
    return cachedRev;
  }

  const MONTH_NAMES_RU = {
    january: 'января', february: 'февраля', march: 'марта', april: 'апреля',
    may: 'мая', june: 'июня', july: 'июля', august: 'августа',
    september: 'сентября', october: 'октября', november: 'ноября', december: 'декабря',
    jan: 'янв.', feb: 'февр.', mar: 'мар.', apr: 'апр.', jun: 'июн.',
    jul: 'июл.', aug: 'авг.', sep: 'сент.', oct: 'окт.', nov: 'нояб.', dec: 'дек.'
  };

  function formatDateTokens(str) {
    if (!str || typeof str !== 'string') return str;
    return str.replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(\d{4}))?\b(\.)?/gi, (m, mon, day, yr, dot) => {
      const ruMon = MONTH_NAMES_RU[mon.toLowerCase()] || mon;
      if (yr) {
        return `${day} ${ruMon} ${yr} г.`;
      }
      return `${day} ${ruMon}${dot || ''}`;
    });
  }

  function formatTimeTokens(str) {
    if (!str || typeof str !== 'string') return str;
    return str
      .replace(/^just now$/i, 'только что')
      .replace(/(\d+)\s*days?\s+ago/gi, '$1 дн. назад')
      .replace(/(\d+)\s*hours?\s+ago/gi, '$1 ч. назад')
      .replace(/(\d+)\s*minutes?\s+ago/gi, '$1 мин. назад')
      .replace(/(\d+)\s*seconds?\s+ago/gi, '$1 сек. назад')
      .replace(/(\d+)\s*weeks?\s+ago/gi, '$1 нед. назад')
      .replace(/(\d+)\s*months?\s+ago/gi, '$1 мес. назад')
      .replace(/(\d+)\s*years?\s+ago/gi, '$1 г. назад')
      .replace(/(\d+)\s*mo\s+ago/gi, '$1 мес. назад')
      .replace(/(\d+)\s*y\s+ago/gi, '$1 г. назад')
      .replace(/(\d+)\s*w\s+ago/gi, '$1 нед. назад')
      .replace(/(\d+)\s*d\s+ago/gi, '$1 дн. назад')
      .replace(/(\d+)\s*h\s+ago/gi, '$1 ч. назад')
      .replace(/(\d+)\s*m\s+ago/gi, '$1 мин. назад')
      .replace(/(\d+)\s*s\s+ago/gi, '$1 сек. назад')
      .replace(/(\d+)\s*days?/gi, '$1 дн.')
      .replace(/(\d+)\s*hours?/gi, '$1 ч.')
      .replace(/(\d+)\s*minutes?/gi, '$1 мин.')
      .replace(/(\d+)\s*seconds?/gi, '$1 сек.')
      .replace(/(\d+)\s*d(?=[,\s]|$)/gi, '$1 д')
      .replace(/(\d+)\s*h(?=[,\s]|$)/gi, '$1 ч')
      .replace(/(\d+)\s*m(?=[,\s]|$)/gi, '$1 мин')
      .replace(/(\d+)\s*s(?=[,\s]|$)/gi, '$1 с');
  }

  function formatDynamicTokens(str) {
    if (!str || typeof str !== 'string') return str;
    return formatDateTokens(formatTimeTokens(str));
  }

  function translateTrajectorySummary(raw) {
    if (!raw || typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;

    if (trimmed === 'Working') return 'В работе';
    if (trimmed === 'Done') return 'Готово';
    if (trimmed === 'Exploring') return 'Изучение';
    if (trimmed === 'Explored') return 'Изучено';

    const parts = trimmed.split(',').map(s => s.trim());
    const translatedParts = [];

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isFirst = (i === 0);
      let trans = null;

      // 1. Exploring / Explored clauses
      if (/^exploring$/i.test(part)) {
        trans = isFirst ? 'Изучение' : 'изучение';
      } else if (/^explored$/i.test(part)) {
        trans = isFirst ? 'Изучено' : 'изучено';
      } else if (/^exploring\s+files?$/i.test(part)) {
        trans = isFirst ? 'Изучение файлов' : 'изучение файлов';
      } else if (/^explored\s+file$/i.test(part)) {
        trans = isFirst ? 'Изучен файл' : 'изучен файл';
      } else if (/^explored\s+files$/i.test(part)) {
        trans = isFirst ? 'Изучены файлы' : 'изучены файлы';
      } else if (/^exploring\s+artifacts?$/i.test(part)) {
        trans = isFirst ? 'Изучение артефактов' : 'изучение артефактов';
      } else if (/^explored\s+artifact$/i.test(part)) {
        trans = isFirst ? 'Изучен артефакт' : 'изучен артефакт';
      } else if (/^explored\s+artifacts$/i.test(part)) {
        trans = isFirst ? 'Изучены артефакты' : 'изучены артефакты';
      } else if (/^exploring\s+(\d+)\s+files?$/i.test(part)) {
        const n = part.match(/\d+/)[0];
        trans = isFirst ? `Изучение файлов (${n})` : `изучение файлов (${n})`;
      } else if (/^explored\s+(\d+)\s+files?$/i.test(part)) {
        const n = part.match(/\d+/)[0];
        trans = isFirst ? `Изучено файлов: ${n}` : `изучено файлов: ${n}`;
      } else if (/^(\d+)\s+files?$/i.test(part)) {
        const n = part.match(/\d+/)[0];
        trans = n === '1' ? '1 файл' : `файлов: ${n}`;
      } else if (/^(\d+)\s+folders?$/i.test(part)) {
        const n = part.match(/\d+/)[0];
        trans = n === '1' ? '1 папка' : `папок: ${n}`;
      } else if (/^(\d+)\s+tasks?$/i.test(part)) {
        const n = part.match(/\d+/)[0];
        trans = n === '1' ? '1 задача' : `задач: ${n}`;
      } else if (/^(\d+)\s+searches?$/i.test(part)) {
        const n = part.match(/\d+/)[0];
        trans = n === '1' ? '1 поиск' : `поисков: ${n}`;
      } else if (/^(\d+)\s+pages?$/i.test(part)) {
        const n = part.match(/\d+/)[0];
        trans = n === '1' ? '1 страница' : `страниц: ${n}`;
      } else if (/^(\d+)\s+artifacts?$/i.test(part)) {
        const n = part.match(/\d+/)[0];
        trans = n === '1' ? '1 артефакт' : `артефактов: ${n}`;

      // 2. Running / Ran clauses
      } else if (/^running\s+command$/i.test(part)) {
        trans = isFirst ? 'Запуск команды' : 'запуск команды';
      } else if (/^running\s+commands$/i.test(part)) {
        trans = isFirst ? 'Запуск команд' : 'запуск команд';
      } else if (/^ran\s+command$/i.test(part)) {
        trans = isFirst ? 'Выполнена команда' : 'выполнена команда';
      } else if (/^ran\s+commands$/i.test(part)) {
        trans = isFirst ? 'Выполнены команды' : 'выполнены команды';
      } else if (/^(running|ran)\s+(\d+)\s+commands?$/i.test(part)) {
        const mCmd = part.match(/^(running|ran)\s+(\d+)\s+commands?$/i);
        const isPast = mCmd[1].toLowerCase() === 'ran';
        const n = mCmd[2];
        trans = isPast
          ? (isFirst ? `Выполнено команд: ${n}` : `выполнено команд: ${n}`)
          : (isFirst ? `Запуск команд (${n})` : `запуск команд (${n})`);
      } else if (/^running\s+(.+)$/i.test(part)) {
        const cmdName = part.match(/^running\s+(.+)$/i)[1];
        trans = isFirst ? `Запуск: ${cmdName}` : `запуск: ${cmdName}`;
      } else if (/^ran\s+(.+)$/i.test(part)) {
        const cmdName = part.match(/^ran\s+(.+)$/i)[1];
        trans = isFirst ? `Выполнено: ${cmdName}` : `выполнено: ${cmdName}`;

      // 3. Editing / Edited clauses
      } else if (/^editing\s+files?$/i.test(part)) {
        trans = isFirst ? 'Редактирование файла' : 'редактирование файла';
      } else if (/^edited\s+file$/i.test(part)) {
        trans = isFirst ? 'Отредактирован файл' : 'отредактирован файл';
      } else if (/^edited\s+files$/i.test(part)) {
        trans = isFirst ? 'Отредактированы файлы' : 'отредактированы файлы';
      } else if (/^editing\s+artifacts?$/i.test(part)) {
        trans = isFirst ? 'Редактирование артефакта' : 'редактирование артефакта';
      } else if (/^edited\s+artifact$/i.test(part)) {
        trans = isFirst ? 'Отредактирован артефакт' : 'отредактирован артефакт';
      } else if (/^edited\s+artifacts$/i.test(part)) {
        trans = isFirst ? 'Отредактированы артефакты' : 'отредактированы артефакты';
      } else if (/^editing\s+(\d+)\s+files?$/i.test(part)) {
        const n = part.match(/\d+/)[0];
        trans = isFirst ? `Редактирование файлов (${n})` : `редактирование файлов (${n})`;
      } else if (/^edited\s+(\d+)\s+files?$/i.test(part)) {
        const n = part.match(/\d+/)[0];
        trans = isFirst ? `Отредактировано файлов: ${n}` : `отредактировано файлов: ${n}`;
      }

      if (trans) {
        translatedParts.push(trans);
      } else {
        return null;
      }
    }

    if (translatedParts.length === 0) return null;
    return translatedParts.join(', ');
  }

  // Runtime Miss Collector: тихо буферизует и отправляет пропущенные английские фразы на companion_server
  const unhandledBuffer = new Set();
  let unhandledFlushTimer = null;

  function isPrivateContainer(domNode) {
    if (!domNode) return false;
    const el = domNode.nodeType === 1 ? domNode : domNode.parentElement;
    if (!el) return false;
    // Технический код, инпуты и редактор всегда исключаются
    if (el.closest('textarea, input, pre, code, .monaco-editor, .xterm, [contenteditable="true"], [data-lexical-editor], .font-mono, #agy-limits-floating-panel')) return true;
    // Служебные плашки действий сообщений и таймстампы всегда публичны
    if (el.closest('[data-testid="user-message-actions"], [data-tooltip-id^="timestamp-"]')) return false;
    // 0. Меню автодополнения слэш-команд и навыков:
    if (el.closest('#typeahead-menu, [id^="typeahead-item"], [data-testid^="menu-option-"], [data-mention-menu], [role="listbox"]')) return true;
    // Системные тосты и тултипы (не внутри переписки) всегда собираются в очередь
    if (el.closest('[data-testid="toast-notification"], [data-testid="toast-permission"], .toast-viewport, .compact-tooltip, [role="tooltip"]') &&
        !el.closest('.chat-message, .user-message, .agent-message, [data-testid="planner-response-text"], [data-testid="user-message-bubble"]')) {
      return false;
    }
    // 2. Исключаем приватные названия бесед в сайдбаре, имена папок проектов, блоки текста чата (.md-divider-spacing, .select-text) и одноразовые подписи шагов тулов
    if (el.closest('[data-testid="conversation-row-sidebar"], [data-testid*="conversation-title"], [data-testid*="conversation-item"], [data-testid*="thread"], [data-testid*="session"], [data-testid="lifted-context-menu-trigger"], [data-testid="planner-response-text"], [data-testid*="user-input"], [data-testid$="-step"], [data-testid="step-plan-item"], [data-testid="tool-group-collapsible"], .shimmer-text-content, .shimmer-text-mask')) return true;
    if (el.closest('.md-divider-spacing, .chat-message, .conversation-item, .conversation-title, .user-message, .agent-message, .thread-item, [data-testid*="message"]')) return true;
    const inConversation = !!el.closest('[data-testid="conversation-view"], [data-testid="planner-response-text"], [data-testid="user-message-bubble"], .chat-message, .user-message, .agent-message, [data-testid*="message"]');
    if (el.closest('.select-text, .prose, .markdown') && inConversation) return true;
    // 3. Исключаем карточки и заголовки проектов, имена файлов и веток пользователя, выбор проектов, хлебные крошки и проекты в настройках
    if (el.closest('[data-testid="project-header-machine"]')) return false;
    if (el.closest('[data-testid="project-header"], [data-project-card], [data-project-label], [data-project-name], [data-testid="project-selector-item"], [data-testid="project-selector-trigger"], [data-testid="breadcrumb-segment"], [data-testid*="project-name"], [data-testid*="project-title"], [data-testid*="workspace-name"], [data-testid*="workspace-title"], [data-testid*="file-tree"], [data-testid*="file-node"], [data-testid*="explorer-item"], [role="region"][aria-label="Explorer"], [role="region"][aria-label="Просмотр файлов"], .monaco-list-row, .flex.items-center.gap-2.h-7:has(button[aria-label*="name" i], button[aria-label*="имя" i], button[aria-label*="проекта" i])')) return true;
    const sNavBtn = el.closest('button[data-testid^="settings-nav-item-"]');
    if (sNavBtn && !STANDARD_SETTINGS_SCREENS.has(sNavBtn.getAttribute('data-testid'))) return true;
    // 4. Остальные элементы (включая системные плейсхолдеры сайдбара вроде "No conversations yet", модалки, тосты и настройки) разрешены
    return false;
  }

  function reportUntranslatedString(raw, domNode) {
    if (domNode && isPrivateContainer(domNode)) return;
    if (!raw || typeof raw !== 'string') return;
    let str = raw.replace(/\s+/g, ' ').trim();
    if (str.startsWith(': ')) str = str.slice(2).trim();
    if (str.length < 2 || str.length > 2000) return;
    if (/[а-яА-ЯёЁ]/.test(str)) return;
    if (!/^[A-Za-z0-9\s:_\-.,!?()'"/%\`\[\]\u2026\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2190-\u2193+&=@*#\u2318\u2325\u21E7\u2303]+$/.test(str)) return;
    if (/^(https?:\/\/|file:\/\/|\/|[A-Za-z]:\\)/i.test(str)) return;
    if (/^[0-9+\-.,:;!?()\/\\%\s\u2026\u2013\u2014]+$/.test(str)) return;
    if (/\.(png|jpg|jpeg|gif|svg|webp|ico|css|js|ts|tsx|jsx|json|md|py|sh|ps1|exe|dll)$/i.test(str)) return;
    if (/^(Ctrl|Alt|Shift|Cmd|Meta|Enter|Esc|Space|Tab|\+)+/i.test(str)) return;
    if (/^#[0-9a-fA-F]{3,8}$/.test(str)) return;
    if (!/\s/.test(str) && /(Error|Proto|Descriptor|Options|Field|Feature|Enum)$/i.test(str)) return;
    // Исключить обрезанные осколки слов (с дефисом на конце/начале, обрывки предложений после подсветки поиска)
    if (/^[a-z0-9]+-$/i.test(str) || /^-[a-z0-9]+/i.test(str)) return;
    if (/^[a-z]{1,4}[,.]/.test(str)) return;
    if (str.length <= 3 && !/^[A-Z0-9]+$/.test(str)) return;
    if (['goal', 'btw', 'self', 'plan', 'browser', 'schedule', 'automation', 'find-skills'].includes(str)) return;
    // Исключить токены и секреты (Telegram, Google, OpenAI, GitHub, AWS, Slack, etc.)
    if (/\b\d{8,10}:[A-Za-z0-9_-]{35}\b/.test(str)) return;
    if (/\b(AIza[0-9A-Za-z-_]{35}|ghp_[a-zA-Z0-9]{36}|github_pat_[a-zA-Z0-9_]{82})\b/.test(str)) return;
    if (/\b(sk-[a-zA-Z0-9]{32,64}|sk-ant-[a-zA-Z0-9_-]{32,64})\b/.test(str)) return;
    if (/\b(AKIA|ASIA)[0-9A-Z]{16}\b/.test(str)) return;
    if (/\bxox[baprs]-[0-9a-zA-Z-]{10,48}\b/.test(str)) return;
    if (/^[a-f0-9]{32,64}$/i.test(str)) return;

    unhandledBuffer.add(str);

    if (!unhandledFlushTimer) {
      unhandledFlushTimer = setTimeout(flushUnhandledStrings, 4000);
    }
  }

  function flushUnhandledStrings() {
    unhandledFlushTimer = null;
    if (unhandledBuffer.size === 0) return;

    const list = Array.from(unhandledBuffer);
    unhandledBuffer.clear();

    try {
      fetch('http://127.0.0.1:9229/api/collect-untranslated', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ strings: list }),
        keepalive: true
      }).catch(() => {});
    } catch (e) {}
  }

  function getTranslation(rawText) {
    if (!rawText || !window.__agyDictRu) return null;
    const trimmed = rawText.trim();
    if (!trimmed || trimmed.length < 2 || /^\d+$/.test(trimmed)) return null;

    const dict = window.__agyDictRu;

    // 1. Exact match
    if (dict.exact && dict.exact[trimmed]) {
      const match = dict.exact[trimmed];
      const leading = /^[.,;:!?)]/.test(match) ? '' : rawText.match(/^\s*/)[0];
      const trailing = rawText.match(/\s*$/)[0];
      return leading + match + trailing;
    }

    // 1b. Ellipsis variant fallback (… vs ...)
    if (dict.exact) {
      if (trimmed.includes('\u2026')) {
        const alt = trimmed.replace(/\u2026/g, '...');
        if (dict.exact[alt]) {
          const match = dict.exact[alt];
          const leading = /^[.,;:!?)]/.test(match) ? '' : rawText.match(/^\s*/)[0];
          const trailing = rawText.match(/\s*$/)[0];
          return leading + match + trailing;
        }
      } else if (trimmed.includes('...')) {
        const alt = trimmed.replace(/\.{3}/g, '\u2026');
        if (dict.exact[alt]) {
          const match = dict.exact[alt];
          const leading = /^[.,;:!?)]/.test(match) ? '' : rawText.match(/^\s*/)[0];
          const trailing = rawText.match(/\s*$/)[0];
          return leading + match + trailing;
        }
      }
    }

    // 1c. Whitespace-normalized & leading ": " fallback (for inline markdown after <code>)
    if (dict.exact) {
      const norm = trimmed.replace(/\s+/g, ' ');
      if (norm !== trimmed && dict.exact[norm]) {
        const match = dict.exact[norm];
        const leading = /^[.,;:!?)]/.test(match) ? '' : rawText.match(/^\s*/)[0];
        const trailing = rawText.match(/\s*$/)[0];
        return leading + match + trailing;
      }
      if (norm.startsWith(': ')) {
        const inner = norm.slice(2).trim();
        if (dict.exact[inner]) {
          const trailing = rawText.match(/\s*$/)[0];
          return ': ' + dict.exact[inner] + trailing;
        }
      }
    }

    // 2. Trajectory summary special handler
    const trajTr = translateTrajectorySummary(trimmed);
    if (trajTr) {
      const leading = rawText.match(/^\s*/)[0];
      const trailing = rawText.match(/\s*$/)[0];
      return leading + trajTr + trailing;
    }

    // 3. Pattern match (Safe compilation guard)
    if (dict.patterns && dict.patterns.length) {
      for (const p of dict.patterns) {
        if (p._invalid) continue;
        if (!p._compiled) {
          try {
            p._compiled = new RegExp(p.regex);
          } catch (e) {
            p._invalid = true;
            continue;
          }
        }
        try {
          if (p._compiled.test(trimmed)) {
            const replacement = p.replace !== undefined ? p.replace : p.replacement;
            if (replacement === undefined) continue;
            let replaced = trimmed.replace(p._compiled, replacement);
            replaced = formatDynamicTokens(replaced);
            const leading = /^[.,;:!?)]/.test(replaced) ? '' : rawText.match(/^\s*/)[0];
            const trailing = rawText.match(/\s*$/)[0];
            return leading + replaced + trailing;
          }
        } catch (e) {
          p._invalid = true;
        }
      }
    }

    // 4. Standalone dynamic tokens (relative duration e.g. "3d 8h" or date e.g. "November 18, 2026")
    const formattedDynamic = formatDynamicTokens(trimmed);
    if (formattedDynamic !== trimmed) {
      const leading = /^[.,;:!?)]/.test(formattedDynamic) ? '' : rawText.match(/^\s*/)[0];
      const trailing = rawText.match(/\s*$/)[0];
      return leading + formattedDynamic + trailing;
    }

    return null;
  }

  function translateTextNode(node, lang) {
    if (!node || node.nodeType !== Node.TEXT_NODE) return;
    const parent = node.parentElement;
    if (!parent || isExcluded(parent)) return;

    const rev = getReverseMap();
    const trimmedVal = node.nodeValue.trim();

    if (rev[trimmedVal]) {
      const leading = node.nodeValue.match(/^\s*/)[0];
      const trailing = node.nodeValue.match(/\s*$/)[0];
      node.__agy_orig = leading + rev[trimmedVal] + trailing;
    } else if (node.__agy_orig === undefined || (node.nodeValue !== node.__agy_last_translated && !rev[trimmedVal])) {
      node.__agy_orig = node.nodeValue;
    }

    if (lang === 'ru') {
      // Special handler for React Fragment: ["Thinking for ", number, "s"]
      if (trimmedVal === 'Thinking for') {
        const next = node.nextSibling;
        if (next && next.nodeType === Node.TEXT_NODE) {
          const nextNext = next.nextSibling;
          if (nextNext && nextNext.nodeType === Node.TEXT_NODE && nextNext.nodeValue.trim() === 's') {
            try {
              isInternalMutating = true;
              node.nodeValue = 'Размышление (';
              node.__agy_last_translated = node.nodeValue;
              nextNext.nodeValue = ' с)';
              nextNext.__agy_last_translated = nextNext.nodeValue;
              return;
            } finally {
              isInternalMutating = false;
            }
          }
        }
      }

      // Special handler for NUX callout paragraphs with inline SVGs
      if (trimmedVal === 'Search conversations with') {
        const nextSvg = node.nextSibling;
        if (nextSvg && nextSvg.nodeType === Node.ELEMENT_NODE) {
          const nextText = nextSvg.nextSibling;
          if (nextText && nextText.nodeType === Node.TEXT_NODE && nextText.nodeValue.includes('in the top left.')) {
            try {
              isInternalMutating = true;
              node.nodeValue = 'Поиск по диалогам через ';
              node.__agy_last_translated = node.nodeValue;
              nextText.nodeValue = ' вверху слева.';
              nextText.__agy_last_translated = nextText.nodeValue;
              return;
            } finally {
              isInternalMutating = false;
            }
          }
        }
      }

      if (trimmedVal === 'View archived in the sidebar (') {
        let cur = node.nextSibling;
        let sawElem = false;
        for (let step = 0; step < 4 && cur; step++) {
          if (cur.nodeType === Node.ELEMENT_NODE) {
            sawElem = true;
          } else if (sawElem && cur.nodeType === Node.TEXT_NODE) {
            const nt = cur.nodeValue || '';
            if (nt.includes('Customize Sidebar).')) {
              try {
                isInternalMutating = true;
                node.nodeValue = 'Просмотр архива в боковой панели (';
                node.__agy_last_translated = node.nodeValue;
                cur.nodeValue = ' Настроить боковую панель).';
                cur.__agy_last_translated = cur.nodeValue;
                return;
              } finally {
                isInternalMutating = false;
              }
            } else if (nt.includes('menu).')) {
              try {
                isInternalMutating = true;
                node.nodeValue = 'Просмотр архива в боковой панели (меню ';
                node.__agy_last_translated = node.nodeValue;
                cur.nodeValue = ').';
                cur.__agy_last_translated = cur.nodeValue;
                return;
              } finally {
                isInternalMutating = false;
              }
            }
          }
          cur = cur.nextSibling;
        }
      }

      const tr = getTranslation(node.__agy_orig);
      if (tr && tr !== node.nodeValue) {
        try {
          isInternalMutating = true;
          if (/^[.,;:!?)]/.test(tr)) {
            const prev = node.previousSibling;
            if (prev && prev.nodeType === Node.TEXT_NODE && /^\s+$/.test(prev.nodeValue)) {
              if (prev.__agy_orig === undefined) prev.__agy_orig = prev.nodeValue;
              prev.nodeValue = '';
            }
          }
          node.nodeValue = tr;
          node.__agy_last_translated = tr;
        } finally {
          isInternalMutating = false;
        }
      } else if (!tr && node.__agy_orig) {
        reportUntranslatedString(node.__agy_orig, node);
      }
    } else {
      if (trimmedVal === 'Размышление (') {
        const next = node.nextSibling;
        if (next && next.nodeType === Node.TEXT_NODE) {
          const nextNext = next.nextSibling;
          if (nextNext && nextNext.nodeType === Node.TEXT_NODE && nextNext.nodeValue.trim() === 'с)') {
            try {
              isInternalMutating = true;
              node.nodeValue = 'Thinking for ';
              node.__agy_last_translated = node.nodeValue;
              nextNext.nodeValue = 's';
              nextNext.__agy_last_translated = nextNext.nodeValue;
              return;
            } finally {
              isInternalMutating = false;
            }
          }
        }
      }

      if (trimmedVal === 'Поиск по диалогам через') {
        const nextSvg = node.nextSibling;
        if (nextSvg && nextSvg.nodeType === Node.ELEMENT_NODE) {
          const nextText = nextSvg.nextSibling;
          if (nextText && nextText.nodeType === Node.TEXT_NODE && nextText.nodeValue.includes('вверху слева.')) {
            try {
              isInternalMutating = true;
              node.nodeValue = 'Search conversations with ';
              node.__agy_last_translated = node.nodeValue;
              nextText.nodeValue = ' in the top left.';
              nextText.__agy_last_translated = nextText.nodeValue;
              return;
            } finally {
              isInternalMutating = false;
            }
          }
        }
      }

      if (trimmedVal === 'Просмотр архива в боковой панели (меню' || trimmedVal === 'Просмотр архива в боковой панели (') {
        let cur = node.nextSibling;
        let sawElem = false;
        for (let step = 0; step < 4 && cur; step++) {
          if (cur.nodeType === Node.ELEMENT_NODE) {
            sawElem = true;
          } else if (sawElem && cur.nodeType === Node.TEXT_NODE) {
            const nt = cur.nodeValue || '';
            if (nt.includes('Настроить боковую панель).')) {
              try {
                isInternalMutating = true;
                node.nodeValue = 'View archived in the sidebar (';
                node.__agy_last_translated = node.nodeValue;
                cur.nodeValue = ' Customize Sidebar).';
                cur.__agy_last_translated = cur.nodeValue;
                return;
              } finally {
                isInternalMutating = false;
              }
            } else if (nt.includes(').')) {
              try {
                isInternalMutating = true;
                node.nodeValue = 'View archived in the sidebar (';
                node.__agy_last_translated = node.nodeValue;
                cur.nodeValue = ' menu).';
                cur.__agy_last_translated = cur.nodeValue;
                return;
              } finally {
                isInternalMutating = false;
              }
            }
          }
          cur = cur.nextSibling;
        }
      }

      if (node.__agy_orig !== undefined && node.nodeValue !== node.__agy_orig) {
        try {
          isInternalMutating = true;
          const prev = node.previousSibling;
          if (prev && prev.nodeType === Node.TEXT_NODE && prev.__agy_orig !== undefined) {
            prev.nodeValue = prev.__agy_orig;
          }
          node.nodeValue = node.__agy_orig;
          node.__agy_last_translated = node.__agy_orig;
        } finally {
          isInternalMutating = false;
        }
      }
    }
  }

  const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label', 'aria-description', 'data-tooltip-content', 'data-tooltip', 'alt'];
  const TRANSLATABLE_ATTR_SELECTOR = '[placeholder], [title], [aria-label], [aria-description], [data-tooltip-content], [data-tooltip], [alt]';

  function translateAttributes(el, lang) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || isAttrExcluded(el)) return;

    const dict = window.__agyDictRu || {};
    const rev = getReverseMap();

    for (const attr of TRANSLATABLE_ATTRS) {
      const val = el.getAttribute(attr);
      if (!val) continue;

      const cacheProp = '__agy_orig_' + attr;
      const lastProp = '__agy_last_' + attr;
      const trimmedVal = val.trim();
      if (rev[trimmedVal]) {
        el[cacheProp] = rev[trimmedVal];
      } else if (el[cacheProp] === undefined || (el[lastProp] !== undefined && val !== el[lastProp])) {
        el[cacheProp] = val;
      }

      if (lang === 'ru') {
        let tr = (dict.attributes && dict.attributes[el[cacheProp]]) ||
                 (dict.exact && dict.exact[el[cacheProp]]) ||
                 getTranslation(el[cacheProp]);
        if (tr && tr !== val) {
          try {
            isInternalMutating = true;
            el.setAttribute(attr, tr);
            el[lastProp] = tr;
          } finally {
            isInternalMutating = false;
          }
        } else if (!tr && el[cacheProp]) {
          reportUntranslatedString(el[cacheProp], el);
        }
      } else {
        if (el[cacheProp] !== undefined && val !== el[cacheProp]) {
          try {
            isInternalMutating = true;
            el.setAttribute(attr, el[cacheProp]);
            el[lastProp] = el[cacheProp];
          } finally {
            isInternalMutating = false;
          }
        }
      }
    }
  }

  function translateReactTooltipRegistry() {
    if (currentLang !== 'ru' || !window.__agyDictRu) return;
    try {
      const triggers = document.querySelectorAll('[data-tooltip-id]');
      if (!triggers.length) return;

      const visitedFibers = new WeakSet();
      const visitedRegistries = new WeakSet();

      function translateTooltipText(str) {
        const rep = getTranslation(str);
        if (rep) return rep;
        reportUntranslatedString(str);
        return null;
      }

      function walkProps(n) {
        if (!n) return;
        if (Array.isArray(n)) {
          for (let i = 0; i < n.length; i++) {
            if (typeof n[i] === 'string') {
              const rep = translateTooltipText(n[i]);
              if (rep) {
                try { n[i] = rep; } catch (e) {}
              }
            } else if (n[i] && typeof n[i] === 'object') {
              walkProps(n[i]);
            }
          }
        } else if (typeof n === 'object') {
          if (n.props && n.props.children) {
            if (typeof n.props.children === 'string') {
              const rep = translateTooltipText(n.props.children);
              if (rep) {
                try {
                  if (!Object.isFrozen(n.props)) n.props.children = rep;
                } catch (e) {}
              }
            } else {
              walkProps(n.props.children);
            }
          }
        }
      }

      function translateEntryBody(container, key, body) {
        if (typeof body === 'string') {
          const rep = translateTooltipText(body);
          if (rep) {
            try { container[key] = rep; } catch (e) {}
          }
        } else {
          walkProps(body);
        }
      }

      for (let idx = 0; idx < triggers.length; idx++) {
        const trigger = triggers[idx];
        const fKey = Object.getOwnPropertyNames(trigger).find(k => k.startsWith('__reactFiber'));
        if (!fKey) continue;
        let fiber = trigger[fKey];

        while (fiber && !visitedFibers.has(fiber)) {
          visitedFibers.add(fiber);

          if (fiber.memoizedProps && typeof fiber.memoizedProps === 'object') {
            if (fiber.memoizedProps.body != null) {
              if (typeof fiber.memoizedProps.body === 'string') {
                translateTooltipText(fiber.memoizedProps.body);
              } else {
                walkProps(fiber.memoizedProps.body);
              }
            }
            if (typeof fiber.memoizedProps.content === 'string') {
              translateTooltipText(fiber.memoizedProps.content);
            }
          }

          let h = fiber.memoizedState;
          while (h) {
            if (h.memoizedState && typeof h.memoizedState === 'object' && 'current' in h.memoizedState) {
              const cur = h.memoizedState.current;
              if (cur && typeof cur === 'object' && !Array.isArray(cur) && !visitedRegistries.has(cur)) {
                const entries = Object.entries(cur);
                if (entries.some(([, v]) => v && typeof v === 'object' && 'body' in v)) {
                  visitedRegistries.add(cur);
                  for (const [, v] of entries) {
                    if (v && v.body) {
                      translateEntryBody(v, 'body', v.body);
                    }
                  }
                }
              }
            }
            h = h.next;
          }
          fiber = fiber.return;
        }
      }
    } catch (e) {}
  }

  function walkAndTranslate(root, lang) {
    if (!root || !root.ownerDocument) return;

    if (root.nodeType === Node.TEXT_NODE) {
      const p = root.parentElement;
      if (!p || !isExcluded(p)) {
        translateTextNode(root, lang);
      }
      return;
    }

    if (root.nodeType === Node.ELEMENT_NODE) {
      if (!isAttrExcluded(root)) {
        translateAttributes(root, lang);
      }
      if (isExcluded(root)) return;
      if (root.shadowRoot) {
        observeShadowRoot(root.shadowRoot);
        walkAndTranslate(root.shadowRoot, lang);
      }
      if (root.tagName === 'IFRAME') {
        try {
          if (root.contentDocument && root.contentDocument.body) {
            walkAndTranslate(root.contentDocument.body, lang);
          }
        } catch (e) {}
      }
    }

    const doc = root.nodeType === Node.DOCUMENT_FRAGMENT_NODE ? root.ownerDocument : root.ownerDocument;
    const walker = (doc || document).createTreeWalker(
      root,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const p = node.parentElement;
          if (!p || isExcluded(p)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    let curr;
    while (curr = walker.nextNode()) {
      translateTextNode(curr, lang);
    }

    if (root.querySelectorAll) {
      const elementsWithAttrs = root.querySelectorAll(TRANSLATABLE_ATTR_SELECTOR);
      for (let i = 0; i < elementsWithAttrs.length; i++) {
        if (!isAttrExcluded(elementsWithAttrs[i])) {
          translateAttributes(elementsWithAttrs[i], lang);
        }
      }
      const shadowOrFrameHosts = root.querySelectorAll('*');
      for (let i = 0; i < shadowOrFrameHosts.length; i++) {
        const host = shadowOrFrameHosts[i];
        if (host.shadowRoot) {
          observeShadowRoot(host.shadowRoot);
          walkAndTranslate(host.shadowRoot, lang);
        }
        if (host.tagName === 'IFRAME') {
          try {
            if (host.contentDocument && host.contentDocument.body) {
              walkAndTranslate(host.contentDocument.body, lang);
            }
          } catch (e) {}
        }
      }
    }
  }

  // Batch queue for MutationObserver
  let scheduledNodes = new Set();
  let rafId = null;
  let lastTooltipSyncTs = 0;
  const observedShadowRoots = new WeakSet();
  const OBSERVER_CONFIG = {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: TRANSLATABLE_ATTRS
  };

  function observeShadowRoot(sr) {
    if (!sr || !window.__agyTranslatorObserver || observedShadowRoots.has(sr)) return;
    try {
      observedShadowRoots.add(sr);
      window.__agyTranslatorObserver.observe(sr, OBSERVER_CONFIG);
    } catch (e) {}
  }

  function processBatch() {
    rafId = null;
    const nodes = Array.from(scheduledNodes);
    scheduledNodes.clear();

    let needsTooltipSync = false;

    for (const node of nodes) {
      if (node && node.isConnected) {
        if (node.nodeType === Node.ELEMENT_NODE &&
            ((node.hasAttribute && node.hasAttribute('data-tooltip-id')) ||
             (node.querySelector && node.querySelector('[data-tooltip-id]')))) {
          needsTooltipSync = true;
        }
        walkAndTranslate(node, currentLang);
      }
    }
    const now = Date.now();
    if (needsTooltipSync || now - lastTooltipSyncTs > 500) {
      lastTooltipSyncTs = now;
      translateReactTooltipRegistry();
    }
    restoreProjectNames();
  }

  function queueNode(node) {
    scheduledNodes.add(node);
    if (!rafId) {
      rafId = requestAnimationFrame(processBatch);
    }
  }

  if (window.__agyTranslatorObserver) {
    window.__agyTranslatorObserver.disconnect();
  }

  const observer = new MutationObserver((mutations) => {
    if (isInternalMutating) return;

    for (const mut of mutations) {
      if (mut.type === 'childList') {
        for (let i = 0; i < mut.addedNodes.length; i++) {
          const added = mut.addedNodes[i];
          if (added.nodeType === Node.ELEMENT_NODE) {
            queueNode(added);
          } else if (added.nodeType === Node.TEXT_NODE) {
            queueNode(added.parentElement || document.body);
          }
        }
      } else if (mut.type === 'characterData') {
        if (mut.target && mut.target.nodeType === Node.TEXT_NODE) {
          queueNode(mut.target.parentElement || document.body);
        }
      } else if (mut.type === 'attributes') {
        if (mut.target && mut.target.nodeType === Node.ELEMENT_NODE && !isAttrExcluded(mut.target)) {
          translateAttributes(mut.target, currentLang);
        }
      }
    }
  });

  observer.observe(document.documentElement || document.body, OBSERVER_CONFIG);

  window.__agyTranslatorObserver = observer;
  try {
    document.querySelectorAll('*').forEach((el) => {
      if (el.shadowRoot) observeShadowRoot(el.shadowRoot);
    });
  } catch (e) {}
  window.__agyTranslatorActive = true;
  window.__agyTranslateText = getTranslation;

  // Self-healing: гарантирует, что пользовательские имена проектов и рабочих областей не изменяются
  function restoreProjectNames() {
    try {
      // 1. Заголовки проектов в сайдбаре
      const pHeaders = document.querySelectorAll('[data-testid="project-header"], [data-project-card], [data-project-label]');
      for (const ph of pHeaders) {
        const origLabel = ph.getAttribute('data-project-label');
        const span = ph.querySelector('span.truncate') || ph.querySelector('.truncate');
        if (span && span.firstChild) {
          if (span.firstChild.__agy_orig) {
            span.firstChild.nodeValue = span.firstChild.__agy_orig;
          } else if (origLabel && span.textContent !== origLabel) {
            span.textContent = origLabel;
          }
        }
      }

      // 2. Элементы выпадающего меню выбора проекта (project-selector-item)
      const pItems = document.querySelectorAll('[data-testid="project-selector-item"], [data-project-name]');
      for (const pi of pItems) {
        const origName = pi.getAttribute('data-project-name');
        if (!origName) continue;
        const span = pi.querySelector('span.truncate') || pi.querySelector('.truncate') || pi.querySelector('[title]');
        if (span) {
          if (span.firstChild && span.firstChild.__agy_orig) {
            span.firstChild.nodeValue = span.firstChild.__agy_orig;
          } else if (span.textContent !== origName) {
            span.textContent = origName;
          }
        }
      }

      // 3. Кнопка-триггер текущего проекта в шапке
      const pTrigger = document.querySelector('[data-testid="project-selector-trigger"]');
      if (pTrigger) {
        const span = pTrigger.querySelector('span.truncate') || pTrigger.querySelector('.truncate');
        if (span && span.firstChild && span.firstChild.__agy_orig) {
          const orig = span.firstChild.__agy_orig.trim();
          if (orig !== 'No project' && orig !== 'Без проекта') {
            span.firstChild.nodeValue = span.firstChild.__agy_orig;
          }
        }
      }

      // 4. Сегменты хлебных крошек
      const pBreadcrumbs = document.querySelectorAll('[data-testid="breadcrumb-segment"]');
      for (const pb of pBreadcrumbs) {
        const span = pb.querySelector('span.truncate') || pb.querySelector('.truncate');
        if (span && span.firstChild && span.firstChild.__agy_orig) {
          if (span.firstChild.__agy_orig === 'Customizations' || span.firstChild.__agy_orig === 'Customization') continue;
          span.firstChild.nodeValue = span.firstChild.__agy_orig;
        }
      }

      // 5. Элементы списка проектов в окне настроек (Settings Modal)
      const sItems = document.querySelectorAll('button[data-testid^="settings-nav-item-"]');
      for (const si of sItems) {
        const tid = si.getAttribute('data-testid');
        if (tid && !STANDARD_SETTINGS_SCREENS.has(tid)) {
          const origName = tid.replace(/^settings-nav-item-/, '');
          const span = si.querySelector('span.truncate') || si.querySelector('.truncate');
          if (span && span.firstChild) {
            if (span.firstChild.__agy_orig) {
              span.firstChild.nodeValue = span.firstChild.__agy_orig;
            } else if (origName && span.textContent !== origName) {
              span.textContent = origName;
            }
          }
        }
      }

      // 6. Заголовок выбранного проекта в окне настроек
      const sHeading = document.querySelector('.flex.items-center.gap-2.h-7:has(button[aria-label*="name" i], button[aria-label*="имя" i], button[aria-label*="название" i], button[aria-label*="проекта" i])');
      if (sHeading) {
        const span = sHeading.querySelector('span.truncate') || sHeading.querySelector('.truncate');
        if (span && span.firstChild) {
          if (span.firstChild.__agy_orig) {
            span.firstChild.nodeValue = span.firstChild.__agy_orig;
          } else {
            const activeNav = document.querySelector('button[data-testid^="settings-nav-item-"].bg-sidebar-secondary');
            const activeTid = activeNav?.getAttribute('data-testid');
            if (activeTid && !STANDARD_SETTINGS_SCREENS.has(activeTid)) {
              const origName = activeTid.replace(/^settings-nav-item-/, '');
              if (span.textContent !== origName) {
                span.textContent = origName;
              }
            }
          }
        }
      }
    } catch (e) {}
  }
  const restoreProjectHeaders = restoreProjectNames;

  // Global Language Switcher API
  window.setAgyLanguage = function(lang) {
    if (lang !== 'ru' && lang !== 'en') return;
    currentLang = lang;
    localStorage.setItem('agy_lang', lang);
    localStorage.setItem('agy_limits_lang', lang);
    console.log(`[Antigravity Translator] Language switched to: ${lang.toUpperCase()}`);
    translateReactTooltipRegistry();
    walkAndTranslate(document.documentElement || document.body, currentLang);
    restoreProjectHeaders();
  };

  window.__agyTranslatorRefresh = function() {
    cachedRev = null;
    translateReactTooltipRegistry();
    walkAndTranslate(document.documentElement || document.body, currentLang);
    restoreProjectHeaders();
  };

  window.__agyLangChangeHandler = function(e) {
    if (e.detail && e.detail.lang) {
      window.setAgyLanguage(e.detail.lang);
    }
  };
  window.addEventListener('agy-language-change', window.__agyLangChangeHandler);

  // Dynamic Tooltip Interceptor
  window.__agyPointerEnterHandler = function(e) {
    if (e.target && e.target.nodeType === Node.ELEMENT_NODE) {
      if (e.target.closest && e.target.closest('[data-tooltip-id]')) {
        translateReactTooltipRegistry();
      }
    }
  };
  document.addEventListener('pointerenter', window.__agyPointerEnterHandler, true);

  window.__agyMouseOverHandler = function(e) {
    if (e.target && e.target.nodeType === Node.ELEMENT_NODE) {
      if (e.target.closest && (e.target.closest('[data-tooltip-id]') || e.target.closest('.compact-tooltip, [role="tooltip"], [data-base-ui-portal], [data-radix-popper-content-wrapper]'))) {
        translateReactTooltipRegistry();
        const tip = e.target.closest('.compact-tooltip, [role="tooltip"], [data-base-ui-portal], [data-radix-popper-content-wrapper]');
        if (tip) walkAndTranslate(tip, currentLang);
      }
    }
  };
  document.addEventListener('mouseover', window.__agyMouseOverHandler, true);

  // Native & Custom Context Menu Interceptor (Capture Phase)
  function getTranslatedLabel(label) {
    if (!label || typeof label !== 'string') return label;
    const trimmed = label.trim();
    if (!trimmed) return label;
    const dict = window.__agyDictRu;
    if (!dict) return label;
    if (dict.exact && dict.exact[trimmed]) return dict.exact[trimmed];
    if (dict.attributes && dict.attributes[trimmed]) return dict.attributes[trimmed];
    const tr = getTranslation(trimmed);
    if (tr) return tr;

    // Резервный поиск без учета регистра для меню (например, "Open In" vs "Open in")
    if (dict.exact) {
      const lower = trimmed.toLowerCase();
      for (const [k, v] of Object.entries(dict.exact)) {
        if (k.toLowerCase() === lower) return v;
      }
    }

    reportUntranslatedString(trimmed);
    return label;
  }

  function buildNativeMenuTemplate(items, clickMap, prefix = 'cmi') {
    if (!Array.isArray(items)) return [];
    return items
      .filter(item => item && ((typeof item.label === 'string' && item.label.trim().length > 0) || item.type === 'separator'))
      .map((item, idx) => {
        const id = item.id || `${prefix}-${idx}`;
        const onClick = item.onClick || item.click;
        if (onClick) {
          clickMap.set(id, onClick);
        }
        const entry = {
          id,
          label: item.type === 'separator' ? undefined : getTranslatedLabel(item.label),
          type: item.type === 'separator' ? 'separator' : (item.type === 'submenu' || (item.items && item.items.length > 0)) ? 'submenu' : 'normal',
          disabled: item.type === 'label' ? true : (item.disabled ?? (item.enabled !== undefined ? !item.enabled : false)),
          accelerator: item.accelerator
        };
        if (item.items && item.items.length > 0) {
          entry.submenu = buildNativeMenuTemplate(item.items, clickMap, `${id}-sub`);
        }
        return entry;
      });
  }

  if (window.__agyContextMenuHandler) {
    window.removeEventListener('contextmenu', window.__agyContextMenuHandler, true);
  }

  window.__agyContextMenuHandler = function(event) {
    if (currentLang !== 'ru' || !window.__agyDictRu) return;
    if (event.defaultPrevented) return;

    const targetEl = event.target;
    if (!targetEl || typeof targetEl.closest !== 'function') return;

    // Skip input fields, textareas, and code editors that manage their own context menus
    if (targetEl.closest('input, textarea, .monaco-editor, .xterm')) return;

    let el = targetEl;
    let foundItems = null;

    while (el && el !== document.body && el !== document.documentElement) {
      const fKey = Object.getOwnPropertyNames(el).find(k => k.startsWith('__reactFiber'));
      if (fKey) {
        let curr = el[fKey];
        while (curr) {
          if (curr.memoizedProps && curr.memoizedProps.items) {
            try {
              const raw = typeof curr.memoizedProps.items === 'function'
                ? curr.memoizedProps.items()
                : curr.memoizedProps.items;
              if (Array.isArray(raw) && raw.length > 0) {
                // Строгая валидация: меню ДОЛЖНО содержать реальные пункты со строковым свойством label или разделители!
                // Это предотвращает ложный захват списков slash-команд (WorkflowSpec) и других React-коллекций.
                const valid = raw.filter(item => item && (
                  (typeof item.label === 'string' && item.label.trim().length > 0) ||
                  item.type === 'separator'
                ));
                if (valid.length > 0) {
                  foundItems = valid;
                  break;
                }
              }
            } catch (e) {}
          }
          curr = curr.return;
        }
      }
      if (foundItems) break;
      el = el.parentElement;
    }

    if (!foundItems || foundItems.length === 0 || !window.electronNative?.showContextMenu) return;

    const clickMap = new Map();
    const template = buildNativeMenuTemplate(foundItems, clickMap);
    if (!template || template.length === 0) return;

    // Меню должно содержать хотя бы один реальный пункт с непустой строковой меткой (не только разделители)
    const hasRealItems = template.some(item => item.type !== 'separator' && typeof item.label === 'string' && item.label.trim().length > 0);
    if (!hasRealItems) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    window.electronNative.showContextMenu(template).then(clickedId => {
      if (clickedId && clickMap.has(clickedId)) {
        try {
          clickMap.get(clickedId)();
        } catch (err) {
          console.error('[Companion] Error in context menu click handler:', err);
        }
      }
    }).catch(err => {
      console.warn('[Companion] Failed to display native context menu:', err);
    });
  };

  window.addEventListener('contextmenu', window.__agyContextMenuHandler, true);

  window.__agyTranslatorCleanup = function() {
    if (window.__agyTranslatorObserver) {
      try { window.__agyTranslatorObserver.disconnect(); } catch (e) {}
      window.__agyTranslatorObserver = null;
    }
    if (window.__agyContextMenuHandler) {
      try { window.removeEventListener('contextmenu', window.__agyContextMenuHandler, true); } catch (e) {}
    }
    if (window.__agyLangChangeHandler) {
      try { window.removeEventListener('agy-language-change', window.__agyLangChangeHandler); } catch (e) {}
    }
    if (window.__agyPointerEnterHandler) {
      try { document.removeEventListener('pointerenter', window.__agyPointerEnterHandler, true); } catch (e) {}
    }
    if (window.__agyMouseOverHandler) {
      try { document.removeEventListener('mouseover', window.__agyMouseOverHandler, true); } catch (e) {}
    }
    if (rafId) {
      try { cancelAnimationFrame(rafId); } catch (e) {}
      rafId = null;
    }
    if (scheduledNodes) {
      scheduledNodes.clear();
    }
  };

  // Initial translation run
  translateReactTooltipRegistry();
  walkAndTranslate(document.documentElement || document.body, currentLang);
  restoreProjectHeaders();
  console.log(`[Antigravity Translator] Engine initialized successfully. Active: ${currentLang.toUpperCase()}`);
})();
