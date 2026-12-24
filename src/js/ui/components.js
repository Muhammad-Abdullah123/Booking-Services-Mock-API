/**
 * Reusable pure UI component builders for services, skeletons, booking history,
 * empty states, and error recovery panels.
 */

import { formatDuration, formatIsoSlot, formatPricePkr } from '../config.js';
import { createEl, createSvgGraphic, isSafeAssetUrl } from './dom.js';

const MOTIF_SHAPES = {
  performance: [
    { tag: 'path', attrs: { d: 'M12 20a8 8 0 1 1 8-8' } },
    { tag: 'path', attrs: { d: 'M12 12l4-4' } },
    { tag: 'circle', attrs: { cx: '12', cy: '12', r: '2' } },
    { tag: 'path', attrs: { d: 'M4 20h16' } },
  ],
  api: [
    { tag: 'rect', attrs: { x: '3', y: '5', width: '7', height: '14', rx: '1.5' } },
    { tag: 'rect', attrs: { x: '14', y: '5', width: '7', height: '14', rx: '1.5' } },
    { tag: 'path', attrs: { d: 'M10 9h4M10 15h4' } },
  ],
  conversion: [
    { tag: 'path', attrs: { d: 'M3 5h18l-7 8v5l-4 2v-7L3 5z' } },
  ],
  strategy: [
    { tag: 'rect', attrs: { x: '4', y: '4', width: '16', height: '16', rx: '2' } },
    { tag: 'path', attrs: { d: 'M8 10h8M8 14h5' } },
  ],
};

function createServiceMedia(service) {
  const wrapper = createEl('div', { className: 'service-media' });

  if (isSafeAssetUrl(service.image_url)) {
    const img = createEl('img', {
      attrs: {
        src: service.image_url,
        alt: `${service.name} studio consultation visual`,
        referrerpolicy: 'no-referrer',
        loading: 'lazy',
      },
    });
    const fallback = createEl('div', { className: 'media-fallback', attrs: { 'aria-hidden': 'true' } }, [
      createEl('span', { text: service.category || 'Northstar Studio' }),
    ]);
    img.addEventListener('error', () => {
      img.style.display = 'none';
    });
    wrapper.append(img, fallback);
    return wrapper;
  }

  const shapes = MOTIF_SHAPES[service.motif] || MOTIF_SHAPES.strategy;
  const motif = createEl('div', { className: 'service-motif', attrs: { 'aria-hidden': 'true' } }, [
    createEl('span', { className: 'service-motif-label', text: `${service.service_id} · ${service.category}` }),
    createSvgGraphic(64, 64, '0 0 24 24', shapes, 'service-motif-svg'),
  ]);
  wrapper.appendChild(motif);
  return wrapper;
}

export function createServiceCard(service, onSelectService) {
  const openCount = typeof service.open_slot_count === 'number' ? service.open_slot_count : 0;
  const slotStatusText = service.slot_missing && openCount === 0
    ? 'No slot published'
    : openCount === 0
      ? 'Fully booked'
      : `${openCount} open ${openCount === 1 ? 'slot' : 'slots'}`;

  const metaLine = createEl('div', { className: 'service-meta-line' }, [
    createEl('span', { text: service.category || 'Consulting' }),
    createEl('span', { text: '·', attrs: { 'aria-hidden': 'true' } }),
    createEl('span', { className: 'mono tabular', text: formatDuration(service.duration_min) }),
    createEl('span', { text: '·', attrs: { 'aria-hidden': 'true' } }),
    createEl('span', { className: 'mono', text: service.service_id }),
  ]);

  const title = createEl('h3', { className: 'service-title', text: service.name });
  const summary = createEl('p', { className: 'service-summary', text: service.summary });

  const actionBtn = createEl('button', {
    className: 'btn btn-secondary btn-sm',
    type: 'button',
    text: openCount === 0 ? 'View Details' : 'View & Book',
    ariaLabel: `View details and book ${service.name}`,
  });
  actionBtn.addEventListener('click', () => onSelectService(service.service_id));

  const footer = createEl('div', { className: 'service-footer' }, [
    createEl('div', { className: 'service-price-block' }, [
      createEl('span', { className: 'service-price mono tabular', text: formatPricePkr(service.price) }),
      createEl('span', { className: 'service-slot-hint', text: slotStatusText }),
    ]),
    actionBtn,
  ]);

  const body = createEl('div', { className: 'service-body' }, [metaLine, title, summary, footer]);
  return createEl('article', { className: 'service-card' }, [createServiceMedia(service), body]);
}

export function createServiceSkeletonCard() {
  return createEl('div', { className: 'skeleton-card', attrs: { 'aria-hidden': 'true' } }, [
    createEl('div', { className: 'skeleton-block skeleton-media' }),
    createEl('div', { className: 'skeleton-body' }, [
      createEl('div', { className: 'skeleton-block skeleton-line short' }),
      createEl('div', { className: 'skeleton-block skeleton-line title' }),
      createEl('div', { className: 'skeleton-block skeleton-line' }),
      createEl('div', { className: 'skeleton-block skeleton-line medium' }),
    ]),
  ]);
}

export function createStatePanel({ title, message, variant = 'empty', actions = [] }) {
  const panelClass =
    variant === 'error' ? 'state-panel state-panel-error' : 'state-panel';

  const children = [
    createEl('h3', { text: title }),
    createEl('p', { text: message }),
  ];

  if (actions.length > 0) {
    const actionRow = createEl('div', { className: 'state-actions' });
    for (const action of actions) {
      const btn = createEl('button', {
        className: action.className || 'btn btn-secondary btn-sm',
        type: 'button',
        text: action.label,
      });
      btn.addEventListener('click', action.onClick);
      actionRow.appendChild(btn);
    }
    children.push(actionRow);
  }

  return createEl('div', {
    className: panelClass,
    role: variant === 'error' ? 'alert' : 'status',
  }, children);
}

export function createBookingsView(bookings) {
  const fragment = document.createDocumentFragment();

  // Desktop / tablet table
  const tableWrap = createEl('div', { className: 'table-wrap' });
  const table = createEl('table', { className: 'bookings-table' });
  const thead = createEl('thead', {}, [
    createEl('tr', {}, [
      createEl('th', { text: 'Booking ID' }),
      createEl('th', { text: 'Service' }),
      createEl('th', { text: 'Client' }),
      createEl('th', { text: 'Scheduled Slot' }),
      createEl('th', { className: 'col-numeric', text: 'Duration' }),
      createEl('th', { className: 'col-numeric', text: 'Fee (PKR)' }),
      createEl('th', { text: 'Status' }),
    ]),
  ]);

  const tbody = createEl('tbody');
  for (const booking of bookings) {
    const slotInfo = formatIsoSlot(booking.selected_slot);
    tbody.appendChild(
      createEl('tr', {}, [
        createEl('td', { className: 'mono tabular', text: booking.booking_id }),
        createEl('td', {}, [
          createEl('div', { text: booking.service_name }),
          createEl('div', { className: 'inline-note mono', text: booking.service_id }),
        ]),
        createEl('td', {}, [
          createEl('div', { text: booking.customer_name }),
          createEl('div', { className: 'inline-note', text: booking.customer_email }),
        ]),
        createEl('td', {}, [
          createEl('div', { text: slotInfo.fullLabel }),
          createEl('div', { className: 'inline-note mono', text: booking.selected_slot }),
        ]),
        createEl('td', { className: 'col-numeric mono tabular', text: formatDuration(booking.duration_min) }),
        createEl('td', { className: 'col-numeric mono tabular', text: formatPricePkr(booking.price) }),
        createEl('td', { className: 'status-text-confirmed', text: 'Confirmed' }),
      ])
    );
  }
  table.append(thead, tbody);
  tableWrap.appendChild(table);

  // Mobile stacked cards
  const mobileWrap = createEl('div', { className: 'booking-cards-mobile' });
  for (const booking of bookings) {
    const slotInfo = formatIsoSlot(booking.selected_slot);
    mobileWrap.appendChild(
      createEl('article', { className: 'booking-mobile-card' }, [
        createEl('div', { className: 'booking-mobile-top' }, [
          createEl('span', { className: 'mono tabular', text: booking.booking_id }),
          createEl('span', { className: 'status-text-confirmed', text: 'Confirmed' }),
        ]),
        createEl('h3', { className: 'service-title', text: booking.service_name }),
        createEl('p', { className: 'inline-note', text: `${booking.customer_name} · ${booking.customer_email}` }),
        createEl('p', { className: 'inline-note', text: slotInfo.fullLabel }),
        createEl('p', {
          className: 'mono tabular',
          text: `${formatDuration(booking.duration_min)} · ${formatPricePkr(booking.price)}`,
        }),
      ])
    );
  }

  fragment.append(tableWrap, mobileWrap);
  return fragment;
}
