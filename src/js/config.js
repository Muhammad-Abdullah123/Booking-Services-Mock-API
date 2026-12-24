/**
 * Central application configuration and formatting utilities.
 * Keeping constants in one module avoids hardcoded values scattered across UI code.
 */

export const APP_CONFIG = {
  apiBasePath: '/api',
  requestTimeoutMs: 8000,
  themeStorageKey: 'ns_theme',
  currencyCode: 'PKR',
  locale: 'en-PK',
  allowedThemes: new Set(['light', 'dark']),
  allowedScenarios: new Set(['normal', 'empty', 'error']),
  toastDurationMs: 4500,
};

const pkrFormatter = new Intl.NumberFormat('en-PK', {
  maximumFractionDigits: 0,
});

export function formatPricePkr(price) {
  if (typeof price !== 'number' || !Number.isFinite(price)) {
    return 'Rate unavailable';
  }
  return `PKR ${pkrFormatter.format(price)}`;
}

export function formatDuration(durationMin) {
  if (typeof durationMin !== 'number' || !Number.isFinite(durationMin)) {
    return 'Duration TBA';
  }
  return `${durationMin} min`;
}

export function formatIsoSlot(isoString) {
  if (typeof isoString !== 'string' || isoString.trim() === '') {
    return { dateLabel: 'No slot published', timeLabel: '—', fullLabel: 'No slot published' };
  }
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp)) {
    return { dateLabel: isoString, timeLabel: 'Invalid date', fullLabel: isoString };
  }
  const dateObj = new Date(timestamp);
  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Karachi',
  }).format(dateObj);
  const timeLabel = `${new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Karachi',
  }).format(dateObj)} PKT`;

  return {
    dateLabel,
    timeLabel,
    fullLabel: `${dateLabel} · ${timeLabel}`,
  };
}
