/**
 * Theme management module.
 * - Detects system preference on first visit.
 * - Persists strictly 'light' or 'dark' in localStorage.
 * - Guards against blocked storage environments.
 */

import { APP_CONFIG } from './config.js';

function readSavedTheme() {
  try {
    const value = window.localStorage.getItem(APP_CONFIG.themeStorageKey);
    return APP_CONFIG.allowedThemes.has(value) ? value : null;
  } catch {
    return null;
  }
}

function saveTheme(theme) {
  try {
    if (APP_CONFIG.allowedThemes.has(theme)) {
      window.localStorage.setItem(APP_CONFIG.themeStorageKey, theme);
    }
  } catch {
    // Ignore storage failures in privacy-restricted contexts
  }
}

function detectSystemTheme() {
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

export function applyTheme(theme, buttonEl) {
  const safeTheme = APP_CONFIG.allowedThemes.has(theme) ? theme : 'dark';
  document.documentElement.dataset.theme = safeTheme;
  document.documentElement.style.colorScheme = safeTheme;

  if (buttonEl) {
    const isLight = safeTheme === 'light';
    buttonEl.setAttribute('aria-pressed', String(isLight));
    buttonEl.setAttribute(
      'aria-label',
      isLight ? 'Switch to dark theme' : 'Switch to light theme'
    );
    buttonEl.setAttribute(
      'title',
      isLight ? 'Switch to dark theme' : 'Switch to light theme'
    );
  }
}

export function initThemeManager(buttonEl) {
  const initialTheme = readSavedTheme() || detectSystemTheme();
  applyTheme(initialTheme, buttonEl);

  if (buttonEl) {
    buttonEl.addEventListener('click', () => {
      const current = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
      const next = current === 'light' ? 'dark' : 'light';
      applyTheme(next, buttonEl);
      saveTheme(next);
    });
  }

  // Respect live OS preference changes when the user has not saved a manual override
  if (window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const handleChange = (event) => {
      if (!readSavedTheme()) {
        applyTheme(event.matches ? 'light' : 'dark', buttonEl);
      }
    };
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', handleChange);
    }
  }
}
