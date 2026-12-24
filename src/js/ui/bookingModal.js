/**
 * Native accessible <dialog> controller for:
 * 1. Loading & displaying service details (GET /api/services/:id)
 * 2. Selecting an open ISO 8601 date-time slot
 * 3. Validating & submitting booking requests (POST /api/bookings)
 * 4. Rendering booking confirmation receipt
 */

import { formatDuration, formatIsoSlot, formatPricePkr } from '../config.js';
import { fetchServiceById } from '../api/servicesApi.js';
import { createBooking } from '../api/bookingsApi.js';
import { normalizeError } from '../errorHandler.js';
import { validateBookingFormInput } from '../validators.js';
import { clearChildren, createEl } from './dom.js';
import { createStatePanel } from './components.js';

export function createBookingModal({ dialogEl, contentEl, notifier, onBookingSuccess, getScenario }) {
  let lastTriggerEl = null;

  function closeModal() {
    if (dialogEl && dialogEl.open) {
      dialogEl.close();
    }
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  function buildHeader(titleText, subtitleText) {
    const closeBtn = createEl('button', {
      className: 'dialog-close',
      type: 'button',
      ariaLabel: 'Close booking dialog',
      text: '×',
    });
    closeBtn.addEventListener('click', closeModal);

    return createEl('div', { className: 'dialog-header' }, [
      createEl('div', {}, [
        subtitleText
          ? createEl('p', { className: 'section-kicker', text: subtitleText })
          : null,
        createEl('h2', { className: 'dialog-title', id: 'dialog-title', text: titleText }),
      ]),
      closeBtn,
    ]);
  }

  function renderLoading(serviceId) {
    clearChildren(contentEl);
    contentEl.append(
      buildHeader('Loading service details…', `GET /api/services/${serviceId}`),
      createEl('div', { className: 'skeleton-body' }, [
        createEl('div', { className: 'skeleton-block skeleton-line medium' }),
        createEl('div', { className: 'skeleton-block skeleton-line' }),
        createEl('div', { className: 'skeleton-block skeleton-line short' }),
      ])
    );
  }

  function renderError(serviceId, errInfo) {
    clearChildren(contentEl);
    contentEl.append(
      buildHeader('Unable to load service', serviceId),
      createStatePanel({
        variant: 'error',
        title: errInfo.status === 404 ? 'Service not found' : 'API request failed',
        message: errInfo.message,
        actions: [
          {
            label: 'Retry Request',
            className: 'btn btn-primary btn-sm',
            onClick: () => openForService(serviceId),
          },
          {
            label: 'Close',
            className: 'btn btn-secondary btn-sm',
            onClick: closeModal,
          },
        ],
      })
    );
  }

  function renderConfirmation(booking) {
    const slotInfo = formatIsoSlot(booking.selected_slot);
    clearChildren(contentEl);

    const detailsList = createEl('dl', { className: 'confirmation-details' }, [
      createEl('div', {}, [
        createEl('dt', { text: 'Booking Reference' }),
        createEl('dd', { className: 'mono tabular', text: booking.booking_id }),
      ]),
      createEl('div', {}, [
        createEl('dt', { text: 'Service' }),
        createEl('dd', { text: `${booking.service_name} (${booking.service_id})` }),
      ]),
      createEl('div', {}, [
        createEl('dt', { text: 'Client Name' }),
        createEl('dd', { text: booking.customer_name }),
      ]),
      createEl('div', {}, [
        createEl('dt', { text: 'Email' }),
        createEl('dd', { text: booking.customer_email }),
      ]),
      createEl('div', {}, [
        createEl('dt', { text: 'Selected Slot' }),
        createEl('dd', { text: slotInfo.fullLabel }),
      ]),
      createEl('div', {}, [
        createEl('dt', { text: 'Session Fee' }),
        createEl('dd', {
          className: 'mono tabular',
          text: `${formatPricePkr(booking.price)} · ${formatDuration(booking.duration_min)}`,
        }),
      ]),
    ]);

    const doneBtn = createEl('button', {
      className: 'btn btn-primary',
      type: 'button',
      text: 'Done',
    });
    doneBtn.addEventListener('click', closeModal);

    const viewHistoryBtn = createEl('a', {
      className: 'btn btn-secondary',
      attrs: { href: '#bookings' },
      text: 'View Booking History',
    });
    viewHistoryBtn.addEventListener('click', closeModal);

    const nodes = [
      buildHeader('Booking confirmed', 'POST /api/bookings · 201 Created'),
      createEl('div', { className: 'confirmation-box', role: 'status' }, [
        createEl('span', { className: 'confirmation-kicker', text: 'Confirmed (Simulated Practice Record)' }),
        createEl('p', {
          text: `Your slot for ${booking.service_name} is reserved in this session's mock API memory. Slot availability and booking history have been updated.`,
        }),
      ]),
      detailsList,
    ];
    if (booking.notes) {
      nodes.push(createEl('p', { className: 'inline-note', text: `Notes recorded: ${booking.notes}` }));
    }
    nodes.push(createEl('div', { className: 'dialog-actions' }, [viewHistoryBtn, doneBtn]));
    contentEl.append(...nodes);
  }

  function renderDetailAndForm(service) {
    clearChildren(contentEl);

    const scheduleSlots = Array.isArray(service.schedule_slots) ? service.schedule_slots : [];
    const bookedSlots = Array.isArray(service.booked_slots) ? service.booked_slots : [];
    const openSlots = scheduleSlots.filter((s) => !bookedSlots.includes(s));

    let selectedSlotValue = openSlots[0] || '';

    const metaGrid = createEl('div', { className: 'dialog-meta-grid' }, [
      createEl('div', { className: 'dialog-meta-item' }, [
        createEl('span', { text: 'Duration' }),
        createEl('strong', { className: 'mono tabular', text: formatDuration(service.duration_min) }),
      ]),
      createEl('div', { className: 'dialog-meta-item' }, [
        createEl('span', { text: 'Fee (PKR)' }),
        createEl('strong', { className: 'mono tabular', text: formatPricePkr(service.price) }),
      ]),
      createEl('div', { className: 'dialog-meta-item' }, [
        createEl('span', { text: 'Service ID' }),
        createEl('strong', { className: 'mono', text: service.service_id }),
      ]),
    ]);

    const deliverablesItems = Array.isArray(service.deliverables) ? service.deliverables : [];
    const deliverablesList = createEl(
      'ul',
      { className: 'deliverables-list' },
      deliverablesItems.map((item) => createEl('li', { text: item }))
    );

    const formAlert = createEl('div', {
      className: 'form-alert',
      role: 'alert',
    });
    formAlert.hidden = true;

    const slotErrorEl = createEl('p', { className: 'field-error', id: 'err-selected_slot' });
    const slotInputHidden = createEl('input', {
      type: 'hidden',
      name: 'selected_slot',
      id: 'booking-selected-slot',
      value: selectedSlotValue,
    });

    const slotButtons = [];
    const slotGrid = createEl('div', {
      className: 'slot-grid',
      role: 'group',
      ariaLabel: 'Available date and time slots',
    });

    if (scheduleSlots.length === 0) {
      slotGrid.appendChild(
        createEl('p', {
          className: 'inline-note',
          text: 'No available slot was published for this service in the CSV dataset.',
        })
      );
    } else {
      for (const isoSlot of scheduleSlots) {
        const isBooked = bookedSlots.includes(isoSlot);
        const formatted = formatIsoSlot(isoSlot);
        const btn = createEl('button', {
          type: 'button',
          className:
            isoSlot === selectedSlotValue ? 'slot-option selected' : 'slot-option',
          disabled: isBooked,
          ariaLabel: `${formatted.fullLabel}${isBooked ? ' (Already booked)' : ''}`,
          dataset: { slot: isoSlot },
          attrs: { 'aria-pressed': String(isoSlot === selectedSlotValue) },
        }, [
          createEl('span', { className: 'slot-date', text: formatted.dateLabel }),
          createEl('span', {
            className: 'slot-time mono',
            text: isBooked ? `${formatted.timeLabel} · Booked` : formatted.timeLabel,
          }),
        ]);

        btn.addEventListener('click', () => {
          selectedSlotValue = isoSlot;
          slotInputHidden.value = isoSlot;
          slotErrorEl.textContent = '';
          for (const other of slotButtons) {
            const active = other.dataset.slot === isoSlot;
            other.classList.toggle('selected', active);
            other.setAttribute('aria-pressed', String(active));
          }
        });

        slotButtons.push(btn);
        slotGrid.appendChild(btn);
      }
    }

    const nameErrorEl = createEl('p', { className: 'field-error', id: 'err-customer_name' });
    const emailErrorEl = createEl('p', { className: 'field-error', id: 'err-customer_email' });
    const notesErrorEl = createEl('p', { className: 'field-error', id: 'err-notes' });

    const nameInput = createEl('input', {
      type: 'text',
      id: 'booking-name',
      name: 'customer_name',
      placeholder: 'e.g. Amina Tariq',
      required: true,
      attrs: { autocomplete: 'name', maxlength: '80', 'aria-describedby': 'err-customer_name' },
    });

    const emailInput = createEl('input', {
      type: 'email',
      id: 'booking-email',
      name: 'customer_email',
      placeholder: 'e.g. amina@example.com',
      required: true,
      attrs: { autocomplete: 'email', maxlength: '120', 'aria-describedby': 'err-customer_email' },
    });

    const notesInput = createEl('textarea', {
      id: 'booking-notes',
      name: 'notes',
      placeholder: 'Briefly outline your goals or questions (optional).',
      attrs: { maxlength: '400', 'aria-describedby': 'err-notes' },
    });

    const cancelBtn = createEl('button', {
      className: 'btn btn-secondary',
      type: 'button',
      text: 'Cancel',
    });
    cancelBtn.addEventListener('click', closeModal);

    const submitBtn = createEl('button', {
      className: 'btn btn-primary',
      type: 'submit',
      text: openSlots.length === 0 ? 'No Open Slots' : 'Confirm Booking',
      disabled: openSlots.length === 0,
    });

    function clearErrors() {
      formAlert.hidden = true;
      formAlert.textContent = '';
      nameErrorEl.textContent = '';
      emailErrorEl.textContent = '';
      slotErrorEl.textContent = '';
      notesErrorEl.textContent = '';
      nameInput.setAttribute('aria-invalid', 'false');
      emailInput.setAttribute('aria-invalid', 'false');
      notesInput.setAttribute('aria-invalid', 'false');
    }

    function applyFieldErrors(errors = {}) {
      if (errors.customer_name) {
        nameErrorEl.textContent = errors.customer_name;
        nameInput.setAttribute('aria-invalid', 'true');
      }
      if (errors.customer_email) {
        emailErrorEl.textContent = errors.customer_email;
        emailInput.setAttribute('aria-invalid', 'true');
      }
      if (errors.selected_slot) {
        slotErrorEl.textContent = errors.selected_slot;
      }
      if (errors.notes) {
        notesErrorEl.textContent = errors.notes;
        notesInput.setAttribute('aria-invalid', 'true');
      }
    }

    const form = createEl('form', {
      className: 'booking-form',
      attrs: { novalidate: 'novalidate' },
    }, [
      formAlert,
      createEl('div', { className: 'form-field' }, [
        createEl('label', { text: 'Choose an open date & time slot' }),
        slotGrid,
        slotInputHidden,
        slotErrorEl,
      ]),
      createEl('div', { className: 'form-row-2' }, [
        createEl('div', { className: 'form-field' }, [
          createEl('label', { for: 'booking-name', text: 'Full name' }),
          nameInput,
          nameErrorEl,
        ]),
        createEl('div', { className: 'form-field' }, [
          createEl('label', { for: 'booking-email', text: 'Email address' }),
          emailInput,
          emailErrorEl,
        ]),
      ]),
      createEl('div', { className: 'form-field' }, [
        createEl('label', { for: 'booking-notes', text: 'Project notes (optional)' }),
        notesInput,
        notesErrorEl,
      ]),
      createEl('p', {
        className: 'inline-note',
        text: `Primary CSV slot value: ${service.available_slot || '(empty — none supplied)'}`,
      }),
      createEl('div', { className: 'dialog-actions' }, [cancelBtn, submitBtn]),
    ]);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearErrors();

      const rawPayload = {
        service_id: service.service_id,
        customer_name: nameInput.value,
        customer_email: emailInput.value,
        selected_slot: slotInputHidden.value,
        notes: notesInput.value,
      };

      const check = validateBookingFormInput(rawPayload, scheduleSlots, bookedSlots);
      if (!check.valid) {
        applyFieldErrors(check.errors);
        formAlert.hidden = false;
        formAlert.textContent = 'Please correct the highlighted booking fields before submitting.';
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting…';

      try {
        const scenario = typeof getScenario === 'function' ? getScenario() : 'normal';
        const result = await createBooking(check.data, { scenario });
        renderConfirmation(result.booking);
        if (typeof onBookingSuccess === 'function') {
          await onBookingSuccess(result.booking);
        }
      } catch (err) {
        const info = normalizeError(err);
        applyFieldErrors(info.fieldErrors);
        formAlert.hidden = false;
        formAlert.textContent = info.message;
        submitBtn.disabled = false;
        submitBtn.textContent = 'Confirm Booking';
      }
    });

    contentEl.append(
      buildHeader(service.name, `${service.category} · ${service.service_id}`),
      createEl('p', { text: service.summary }),
      metaGrid,
      createEl('div', { className: 'form-field' }, [
        createEl('label', { text: 'Session deliverables' }),
        deliverablesList,
      ]),
      form
    );
  }

  async function openForService(serviceId) {
    if (!dialogEl || !contentEl) {
      return;
    }
    lastTriggerEl = document.activeElement;
    renderLoading(serviceId);
    if (!dialogEl.open) {
      dialogEl.showModal();
    }

    try {
      const scenario = typeof getScenario === 'function' ? getScenario() : 'normal';
      const { service } = await fetchServiceById(serviceId, scenario);
      renderDetailAndForm(service);
    } catch (err) {
      const info = normalizeError(err);
      renderError(serviceId, info);
    }
  }

  // Close when clicking the backdrop outside the dialog content
  if (dialogEl) {
    dialogEl.addEventListener('click', (event) => {
      if (event.target === dialogEl) {
        closeModal();
      }
    });
  }

  return { openForService, closeModal };
}
