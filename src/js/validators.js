/**
 * Client-side input validation and mock API response schema validation.
 * Mirrors server-side checks for instant UX feedback while still treating
 * the server as the final authority.
 */

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const SERVICE_ID_REGEX = /^SVC-\d{3}$/;
export const ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/;

export function isValidServiceRecord(item) {
  if (!item || typeof item !== 'object') {
    return false;
  }
  return (
    typeof item.service_id === 'string' &&
    typeof item.name === 'string' &&
    (item.duration_min === null || typeof item.duration_min === 'number') &&
    (item.price === null || typeof item.price === 'number') &&
    typeof item.available_slot === 'string'
  );
}

export function validateServicesResponse(payload) {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.services)) {
    throw new Error('Unexpected response format from services endpoint.');
  }
  const validServices = payload.services.filter(isValidServiceRecord);
  if (validServices.length !== payload.services.length) {
    throw new Error('One or more service records failed schema validation.');
  }
  return validServices;
}

export function validateServiceDetailResponse(payload) {
  if (!payload || typeof payload !== 'object' || !isValidServiceRecord(payload.service)) {
    throw new Error('Unexpected response format from service detail endpoint.');
  }
  return payload.service;
}

export function isValidBookingRecord(item) {
  if (!item || typeof item !== 'object') {
    return false;
  }
  return (
    typeof item.booking_id === 'string' &&
    typeof item.service_id === 'string' &&
    typeof item.service_name === 'string' &&
    typeof item.customer_name === 'string' &&
    typeof item.selected_slot === 'string'
  );
}

export function validateBookingsResponse(payload) {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.bookings)) {
    throw new Error('Unexpected response format from bookings endpoint.');
  }
  const validBookings = payload.bookings.filter(isValidBookingRecord);
  if (validBookings.length !== payload.bookings.length) {
    throw new Error('One or more booking records failed schema validation.');
  }
  return validBookings;
}

export function validateBookingCreatedResponse(payload) {
  if (!payload || typeof payload !== 'object' || !isValidBookingRecord(payload.booking)) {
    throw new Error('Unexpected confirmation response from bookings endpoint.');
  }
  return payload.booking;
}

export function validateBookingFormInput(raw, availableSlots = [], bookedSlots = []) {
  const errors = {};
  const serviceId = typeof raw.service_id === 'string' ? raw.service_id.trim().toUpperCase() : '';
  const customerName = typeof raw.customer_name === 'string' ? raw.customer_name.trim() : '';
  const customerEmail =
    typeof raw.customer_email === 'string' ? raw.customer_email.trim().toLowerCase() : '';
  const selectedSlot = typeof raw.selected_slot === 'string' ? raw.selected_slot.trim() : '';
  const notes = typeof raw.notes === 'string' ? raw.notes.trim() : '';

  if (!SERVICE_ID_REGEX.test(serviceId)) {
    errors.service_id = 'Please select a valid service.';
  }

  if (!customerName) {
    errors.customer_name = 'Full name is required.';
  } else if (customerName.length < 2) {
    errors.customer_name = 'Please enter at least 2 characters.';
  } else if (customerName.length > 80) {
    errors.customer_name = 'Name must be 80 characters or fewer.';
  }

  if (!customerEmail) {
    errors.customer_email = 'Email address is required.';
  } else if (customerEmail.length > 120 || !EMAIL_REGEX.test(customerEmail)) {
    errors.customer_email = 'Please enter a valid email address.';
  }

  if (!selectedSlot) {
    errors.selected_slot = 'Please choose an open date and time slot.';
  } else if (!ISO_DATETIME_REGEX.test(selectedSlot) || Number.isNaN(Date.parse(selectedSlot))) {
    errors.selected_slot = 'Selected slot must be a valid ISO date-time.';
  } else if (availableSlots.length > 0 && !availableSlots.includes(selectedSlot)) {
    errors.selected_slot = 'Choose one of the available slots listed for this service.';
  } else if (bookedSlots.includes(selectedSlot)) {
    errors.selected_slot = 'This slot has already been booked. Choose another slot.';
  }

  if (notes.length > 400) {
    errors.notes = 'Project notes must be 400 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      service_id: serviceId,
      customer_name: customerName,
      customer_email: customerEmail,
      selected_slot: selectedSlot,
      notes,
    },
  };
}
