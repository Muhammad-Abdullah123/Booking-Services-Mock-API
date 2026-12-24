/**
 * Accessible toast notification manager.
 * Uses safe textContent DOM construction so user-supplied strings are never parsed as HTML.
 */

import { APP_CONFIG } from './config.js';
import { createEl } from './ui/dom.js';

export function createNotifier(regionEl) {
  function show(message, variant = 'info') {
    if (!regionEl || typeof message !== 'string') {
      return;
    }

    const safeVariant =
      variant === 'success' || variant === 'error' ? variant : 'info';

    const toast = createEl('div', {
      className: `toast toast-${safeVariant}`,
      role: safeVariant === 'error' ? 'alert' : 'status',
    });

    while (regionEl.children.length >= 2) {
      regionEl.removeChild(regionEl.firstChild);
    }

    const text = createEl('span', { text: message });
    const dismissBtn = createEl('button', {
      className: 'toast-dismiss',
      type: 'button',
      ariaLabel: 'Dismiss notification',
      text: '×',
    });

    const remove = () => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    };

    dismissBtn.addEventListener('click', remove);
    toast.append(text, dismissBtn);
    regionEl.appendChild(toast);

    window.setTimeout(remove, APP_CONFIG.toastDurationMs);
  }

  return {
    info: (msg) => show(msg, 'info'),
    success: (msg) => show(msg, 'success'),
    error: (msg) => show(msg, 'error'),
  };
}
