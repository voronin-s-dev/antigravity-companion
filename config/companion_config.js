/**
 * Antigravity Companion: Configuration Manager
 * Управляет общим файлом настроек %APPDATA%\AntigravityCompanion\config.json
 */

const fs = require('fs');
const path = require('path');

const DEFAULT_CONFIG = {
  localization: {
    enabled: true, // true: supplemental translation for strings missed by native Antigravity i18n
    collectUntranslated: false // false: disable runtime capture & queue auto-sync
  },
  limits: {
    enabled: true, // 'auto' (skip if usage-monitor plugin installed) | true | false
    placement: 'sidebar', // 'sidebar' | 'floating'
    tint: 'native', // 'native' | 'graphite' | 'blue' | 'emerald' | 'purple' | 'amber' | hex (#rrggbb)
    pillItems: ['gemini_5h', 'gemini_weekly', 'claude_5h', 'claude_weekly'],
    scale: 'compact', // mini / compact
    intervalMs: 15000,
    sound5h: true,
    soundWeekly: true,
    sound5hCustom: null,
    sound5hCustomName: '',
    soundWeeklyCustom: null,
    soundWeeklyCustomName: '',
    lang: 'ru',
    position: null // { anchorX, anchorY, distX, distY }
  },
  backup: {
    enabled: false,
    cloudProvider: 'auto',
    customPath: '',
    backupTime: '22:00',
    retentionDays: 7,
    neverDeleteInactiveLastVersions: true,
    lastBackupTime: null,
    lastBackupStatus: null,
    lastBackupCount: 0,
    lastBackupSizeMb: 0
  }
};

function getConfigDir() {
  const appData = process.env.APPDATA || path.join(process.env.USERPROFILE || 'C:\\Users\\Default', 'AppData', 'Roaming');
  const dir = path.join(appData, 'AntigravityCompanion');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function getConfigPath() {
  return path.join(getConfigDir(), 'config.json');
}

function loadConfig() {
  const file = getConfigPath();
  if (fs.existsSync(file)) {
    try {
      const raw = fs.readFileSync(file, 'utf8');
      const parsed = JSON.parse(raw);
      return {
        localization: { ...DEFAULT_CONFIG.localization, ...(parsed.localization || {}) },
        limits: { ...DEFAULT_CONFIG.limits, ...(parsed.limits || {}) },
        backup: { ...DEFAULT_CONFIG.backup, ...(parsed.backup || {}) }
      };
    } catch (e) {
      console.error('[Config] Ошибка чтения config.json, используются параметры по умолчанию:', e.message);
    }
  }
  return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
}

function saveConfig(newConfig = {}) {
  const file = getConfigPath();
  const current = loadConfig();
  let localizationUpdate = {};
  let limitsUpdate = {};
  let backupUpdate = {};

  if (newConfig.localization !== undefined || newConfig.limits !== undefined || newConfig.backup !== undefined) {
    localizationUpdate = newConfig.localization || {};
    limitsUpdate = newConfig.limits || {};
    backupUpdate = newConfig.backup || {};
  } else {
    // Backwards compatibility if passed flat limits config
    limitsUpdate = newConfig;
  }

  const merged = {
    localization: {
      ...current.localization,
      ...localizationUpdate
    },
    limits: {
      ...current.limits,
      ...limitsUpdate
    },
    backup: {
      ...current.backup,
      ...backupUpdate
    }
  };
  fs.writeFileSync(file, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}

module.exports = {
  DEFAULT_CONFIG,
  getConfigDir,
  getConfigPath,
  loadConfig,
  saveConfig
};
