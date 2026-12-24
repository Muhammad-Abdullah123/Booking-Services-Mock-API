/**
 * Mock Bookings REST API module.
 * Proposed endpoints:
 * - GET /api/bookings
 * - POST /api/bookings
 */

import { requestJson } from './httpClient.js';
import {
  validateBookingsResponse,
  validateBookingCreatedResponse,
} from '../validators.js';

export async function fetchBookings({ scenario = 'normal' } = {}) {
  const suffix = scenario && scenario !== 'normal' ? `?scenario=${encodeURIComponent(scenario)}` : '';
  const { data, status } = await requestJson(`/bookings${suffix}`);
  const bookings = validateBookingsResponse(data);
  return { bookings, raw: data, status, count: bookings.length };
}

export async function createBooking(payload, { scenario = 'normal' } = {}) {
  const suffix = scenario && scenario !== 'normal' ? `?scenario=${encodeURIComponent(scenario)}` : '';
  const { data, status } = await requestJson(`/bookings${suffix}`, {
    method: 'POST',
    body: payload,
  });
  const booking = validateBookingCreatedResponse(data);
  return { booking, raw: data, status };
}
