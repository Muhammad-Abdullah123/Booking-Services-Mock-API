/**
 * Main application entry point (Vanilla ES6+ modules — zero frontend framework).
 * Connects configuration, theme management, notifications, mock REST API modules,
 * search/filter/sort state, QA scenario toggles, and accessible UI rendering.
 */

import { initThemeManager } from './theme.js';
import { createNotifier } from './notifications.js';
import { fetchServices } from './api/servicesApi.js';
import { fetchBookings } from './api/bookingsApi.js';
import { requestJson } from './api/httpClient.js';
import { normalizeError } from './errorHandler.js';
import { clearChildren, createEl } from './ui/dom.js';
import {
  createServiceCard,
  createServiceSkeletonCard,
  createStatePanel,
  createBookingsView,
} from './ui/components.js';
import { createBookingModal } from './ui/bookingModal.js';

const state = {
  search: '',
  duration: 'all',
  sort: 'default',
  scenario: 'normal',
  services: [],
  bookings: [],
};

const els = {
  themeToggle: document.getElementById('theme-toggle'),
  mobileMenuToggle: document.getElementById('mobile-menu-toggle'),
  mobileNav: document.getElementById('mobile-nav'),
  headerBookBtn: document.getElementById('header-book-btn'),
  metricServices: document.getElementById('metric-services'),
  metricBookings: document.getElementById('metric-bookings'),
  servicesCount: document.getElementById('services-count'),
  servicesGrid: document.getElementById('services-grid'),
  searchInput: document.getElementById('service-search'),
  durationButtons: Array.from(document.querySelectorAll('.seg-btn[data-duration]')),
  sortSelect: document.getElementById('service-sort'),
  scenarioSelect: document.getElementById('api-scenario'),
  bookingsContainer: document.getElementById('bookings-container'),
  refreshBookingsBtn: document.getElementById('refresh-bookings-btn'),
  apiPreviewUrl: document.getElementById('api-preview-url'),
  apiPreviewStatus: document.getElementById('api-preview-status'),
  apiPreviewBody: document.getElementById('api-preview-body'),
  inspectButtons: Array.from(document.querySelectorAll('.endpoint-inspect-btn')),
  bookingDialog: document.getElementById('booking-dialog'),
  dialogContent: document.getElementById('dialog-content'),
  toastRegion: document.getElementById('toast-region'),
};

const notifier = createNotifier(els.toastRegion);
initThemeManager(els.themeToggle);

const bookingModal = createBookingModal({
  dialogEl: els.bookingDialog,
  contentEl: els.dialogContent,
  notifier,
  getScenario: () => state.scenario,
  onBookingSuccess: async () => {
    await Promise.all([loadServices(), loadBookings()]);
  },
});

function renderServicesLoading() {
  els.servicesGrid.setAttribute('aria-busy', 'true');
  els.servicesCount.textContent = 'Loading services…';
  clearChildren(els.servicesGrid);
  for (let i = 0; i < 6; i += 1) {
    els.servicesGrid.appendChild(createServiceSkeletonCard());
  }
}

async function loadServices() {
  renderServicesLoading();

  try {
    const result = await fetchServices({
      q: state.search,
      duration: state.duration,
      sort: state.sort,
      scenario: state.scenario,
    });

    state.services = result.services;
    els.servicesGrid.setAttribute('aria-busy', 'false');
    clearChildren(els.servicesGrid);

    const total = typeof result.raw.total === 'number' ? result.raw.total : result.services.length;
    if (state.scenario === 'normal' && state.search === '' && state.duration === 'all') {
      els.metricServices.textContent = String(total);
    }

    if (result.services.length === 0) {
      els.servicesCount.textContent = '0 services shown';
      const isFiltered = state.search !== '' || state.duration !== 'all';
      const actions = [];

      if (isFiltered) {
        actions.push({
          label: 'Clear Filters',
          className: 'btn btn-primary btn-sm',
          onClick: resetFilters,
        });
      }
      if (state.scenario === 'empty') {
        actions.push({
          label: 'Restore Normal API Mode',
          className: 'btn btn-primary btn-sm',
          onClick: () => setScenario('normal'),
        });
      }

      els.servicesGrid.appendChild(
        createStatePanel({
          title: state.scenario === 'empty' ? 'API returned no services' : 'No matching services found',
          message:
            state.scenario === 'empty'
              ? 'Simulated empty response active (GET /api/services?scenario=empty returned 0 records).'
              : 'Try broadening your search keyword or switching the duration filter to All.',
          actions,
        })
      );
      return;
    }

    els.servicesCount.textContent = `${result.services.length} ${result.services.length === 1 ? 'service' : 'services'}`;
    for (const service of result.services) {
      els.servicesGrid.appendChild(
        createServiceCard(service, (serviceId) => bookingModal.openForService(serviceId))
      );
    }
  } catch (err) {
    const info = normalizeError(err);
    els.servicesGrid.setAttribute('aria-busy', 'false');
    els.servicesCount.textContent = 'Error loading services';
    clearChildren(els.servicesGrid);

    const actions = [
      {
        label: 'Retry',
        className: 'btn btn-primary btn-sm',
        onClick: loadServices,
      },
    ];
    if (state.scenario === 'error') {
      actions.push({
        label: 'Switch to Normal Mode',
        className: 'btn btn-secondary btn-sm',
        onClick: () => setScenario('normal'),
      });
    }

    els.servicesGrid.appendChild(
      createStatePanel({
        variant: 'error',
        title: 'Unable to load services',
        message: info.message,
        actions,
      })
    );
  }
}

function renderBookingsLoading() {
  els.bookingsContainer.setAttribute('aria-busy', 'true');
  clearChildren(els.bookingsContainer);
  els.bookingsContainer.appendChild(
    createEl('div', { className: 'state-panel' }, [
      createEl('p', { text: 'Loading simulated booking history…' }),
    ])
  );
}

async function loadBookings() {
  renderBookingsLoading();

  try {
    const result = await fetchBookings({ scenario: state.scenario });
    state.bookings = result.bookings;
    els.bookingsContainer.setAttribute('aria-busy', 'false');
    els.metricBookings.textContent = String(result.bookings.length);
    clearChildren(els.bookingsContainer);

    if (result.bookings.length === 0) {
      const actions = [
        {
          label: 'Browse Services',
          className: 'btn btn-primary btn-sm',
          onClick: () => {
            document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
          },
        },
      ];
      if (state.scenario === 'empty') {
        actions.push({
          label: 'Restore Normal API Mode',
          className: 'btn btn-secondary btn-sm',
          onClick: () => setScenario('normal'),
        });
      }

      els.bookingsContainer.appendChild(
        createStatePanel({
          title: state.scenario === 'empty' ? 'API returned no bookings' : 'No bookings yet',
          message:
            state.scenario === 'empty'
              ? 'Simulated empty response active (GET /api/bookings?scenario=empty returned 0 records).'
              : 'Select any consulting service above and submit a test booking to see it recorded here.',
          actions,
        })
      );
      return;
    }

    els.bookingsContainer.appendChild(createBookingsView(result.bookings));
  } catch (err) {
    const info = normalizeError(err);
    els.bookingsContainer.setAttribute('aria-busy', 'false');
    clearChildren(els.bookingsContainer);

    const actions = [
      {
        label: 'Retry',
        className: 'btn btn-primary btn-sm',
        onClick: loadBookings,
      },
    ];
    if (state.scenario === 'error') {
      actions.push({
        label: 'Switch to Normal Mode',
        className: 'btn btn-secondary btn-sm',
        onClick: () => setScenario('normal'),
      });
    }

    els.bookingsContainer.appendChild(
      createStatePanel({
        variant: 'error',
        title: 'Unable to load booking history',
        message: info.message,
        actions,
      })
    );
  }
}

async function inspectEndpoint(endpointPath) {
  const scenarioSuffix =
    state.scenario !== 'normal'
      ? `${endpointPath.includes('?') ? '&' : '?'}scenario=${encodeURIComponent(state.scenario)}`
      : '';
  const apiPath = endpointPath.replace(/^\/api/, '') + scenarioSuffix;

  els.apiPreviewUrl.textContent = `GET /api${apiPath}`;
  els.apiPreviewStatus.textContent = 'Fetching…';
  els.apiPreviewBody.textContent = 'Requesting live response from mock API…';

  try {
    const { data, status } = await requestJson(apiPath);
    els.apiPreviewStatus.textContent = `${status} OK`;
    els.apiPreviewBody.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    const info = normalizeError(err);
    els.apiPreviewStatus.textContent = info.status ? `${info.status} Error` : 'Error';
    els.apiPreviewBody.textContent = JSON.stringify(
      { error: { code: info.code, message: info.message } },
      null,
      2
    );
  }
}

function resetFilters() {
  state.search = '';
  state.duration = 'all';
  state.sort = 'default';
  els.searchInput.value = '';
  els.sortSelect.value = 'default';
  updateDurationTabs();
  loadServices();
}

function setScenario(nextScenario) {
  state.scenario = nextScenario;
  els.scenarioSelect.value = nextScenario;
  loadServices();
  loadBookings();
}

function updateDurationTabs() {
  for (const btn of els.durationButtons) {
    const active = btn.dataset.duration === state.duration;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
}

function bindEvents() {
  // Search with light debounce
  let searchTimer = null;
  els.searchInput.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => {
      state.search = els.searchInput.value;
      loadServices();
    }, 180);
  });

  // Duration segmented filter buttons
  for (const btn of els.durationButtons) {
    btn.addEventListener('click', () => {
      state.duration = btn.dataset.duration || 'all';
      updateDurationTabs();
      loadServices();
    });
  }

  // Sort dropdown
  els.sortSelect.addEventListener('change', () => {
    state.sort = els.sortSelect.value;
    loadServices();
  });

  // QA scenario toggle
  els.scenarioSelect.addEventListener('change', () => {
    const next = els.scenarioSelect.value;
    setScenario(next);
    if (next === 'error') {
      notifier.info('Simulated API error mode enabled for testing.');
    } else if (next === 'empty') {
      notifier.info('Simulated empty response mode enabled for testing.');
    } else {
      notifier.info('Mock API restored to normal mode.');
    }
  });

  // Header CTA button scrolls to services catalog
  els.headerBookBtn.addEventListener('click', () => {
    document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
  });

  // Refresh bookings button
  els.refreshBookingsBtn.addEventListener('click', async () => {
    await loadBookings();
    notifier.info('Booking history refreshed.');
  });

  // Endpoint inspector buttons
  for (const btn of els.inspectButtons) {
    btn.addEventListener('click', () => {
      const targetPath = btn.dataset.inspect;
      if (targetPath) {
        inspectEndpoint(targetPath);
      }
    });
  }

  // Mobile navigation toggle
  els.mobileMenuToggle.addEventListener('click', () => {
    const isHidden = els.mobileNav.hidden;
    els.mobileNav.hidden = !isHidden;
    els.mobileMenuToggle.setAttribute('aria-expanded', String(isHidden));
  });

  const mobileLinks = els.mobileNav.querySelectorAll('a');
  for (const link of mobileLinks) {
    link.addEventListener('click', () => {
      els.mobileNav.hidden = true;
      els.mobileMenuToggle.setAttribute('aria-expanded', 'false');
    });
  }
}

updateDurationTabs();
bindEvents();
Promise.all([loadServices(), loadBookings()]);
