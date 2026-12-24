import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  parseServicesCsv,
  createBookingStore,
  filterAndSortServices,
  validateServiceId,
  validateScenario,
} from './services.ts';

const sampleCsv = fs.readFileSync(path.resolve('data/services.csv'), 'utf8');

test('parses synthetic CSV preserving exact 5 required field names', () => {
  const services = parseServicesCsv(sampleCsv);
  assert.equal(services.length, 6);
  const first = services[0];
  assert.equal(first.service_id, 'SVC-101');
  assert.equal(first.name, 'Brand Strategy & Positioning Audit');
  assert.equal(first.duration_min, 90);
  assert.equal(first.price, 28000);
  assert.equal(first.available_slot, '2026-12-28T10:00:00+05:00');
});


test('CSV parser supports quoted commas, escaped quotes, and multiline fields', () => {
  const csv = [
    'service_id,name,duration_min,price,available_slot',
    'SVC-901,"Strategy, Research",45,12000,',
    'SVC-902,"A ""quoted"" service",60,15000,',
    'SVC-903,"Line one',
    'line two",75,18000,',
  ].join('\n');
  const services = parseServicesCsv(csv);
  assert.equal(services[0].name, 'Strategy, Research');
  assert.equal(services[1].name, 'A "quoted" service');
  assert.equal(services[2].name, 'Line one\nline two');
});

test('CSV parser rejects malformed quotes, inconsistent columns, and duplicate IDs', () => {
  assert.throws(() => parseServicesCsv(
    'service_id,name,duration_min,price,available_slot\nSVC-901,"Unclosed,45,12000,'
  ), /quoted field was not closed/);

  assert.throws(() => parseServicesCsv(
    'service_id,name,duration_min,price,available_slot\nSVC-901,Too few,45'
  ), /expected 5 columns/);

  assert.throws(() => parseServicesCsv([
    'service_id,name,duration_min,price,available_slot',
    'SVC-901,First,45,12000,',
    'SVC-901,Second,60,15000,',
  ].join('\n')), /duplicate service_id/);
});

test('preserves blank available_slot without silently inventing a value', () => {
  const csvWithMissing = [
    'service_id,name,duration_min,price,available_slot',
    'SVC-999,Discovery Session,45,12000,',
  ].join('\n');
  const services = parseServicesCsv(csvWithMissing);
  assert.equal(services.length, 1);
  assert.equal(services[0].available_slot, '');
});

test('TEST 1: normal booking creates confirmed record and marks slot reserved', () => {
  const store = createBookingStore(parseServicesCsv(sampleCsv));
  const result = store.createBooking({
    service_id: 'SVC-101',
    customer_name: 'Amina Tariq',
    customer_email: 'amina@example.com',
    selected_slot: '2026-12-28T10:00:00+05:00',
    notes: 'Preparing product launch positioning.',
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.match(result.booking.booking_id, new RegExp('^BK-' + new Date().getFullYear() + '-1001$'));
    assert.equal(result.booking.price, 28000);
    assert.equal(result.booking.status, 'confirmed');
  }

  const updated = store.getServiceById('SVC-101');
  assert.ok(updated);
  assert.ok(updated.booked_slots.includes('2026-12-28T10:00:00+05:00'));
  assert.equal(store.getBookings().length, 1);
});

test('TEST 2: missing or empty required input returns 400 validation errors', () => {
  const store = createBookingStore(parseServicesCsv(sampleCsv));
  const result = store.createBooking({
    service_id: 'SVC-102',
    customer_name: '   ',
    customer_email: 'not-an-email',
    selected_slot: '',
  });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.status, 400);
    assert.ok(result.fieldErrors.customer_name);
    assert.ok(result.fieldErrors.customer_email);
    assert.ok(result.fieldErrors.selected_slot);
  }
});

test('TEST 3: invalid or unavailable booking slot is rejected with 400', () => {
  const store = createBookingStore(parseServicesCsv(sampleCsv));
  const badFormat = store.createBooking({
    service_id: 'SVC-102',
    customer_name: 'Bilal Ahmed',
    customer_email: 'bilal@example.com',
    selected_slot: 'tomorrow afternoon',
  });
  assert.equal(badFormat.ok, false);
  if (!badFormat.ok) {
    assert.equal(badFormat.status, 400);
    assert.equal(badFormat.code, 'VALIDATION_ERROR');
  }

  const undeclaredSlot = store.createBooking({
    service_id: 'SVC-102',
    customer_name: 'Bilal Ahmed',
    customer_email: 'bilal@example.com',
    selected_slot: '2026-01-15T09:00:00+05:00',
  });
  assert.equal(undeclaredSlot.ok, false);
  if (!undeclaredSlot.ok) {
    assert.equal(undeclaredSlot.status, 400);
    assert.equal(undeclaredSlot.code, 'SLOT_UNAVAILABLE');
  }
});

test('ISO date-time validation rejects impossible calendar dates and offsets', () => {
  const store = createBookingStore(parseServicesCsv(sampleCsv));
  const result = store.createBooking({
    service_id: 'SVC-101',
    customer_name: 'Test User',
    customer_email: 'test@example.com',
    selected_slot: '2026-02-30T10:00:00+05:00',
  });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.code, 'VALIDATION_ERROR');
    assert.ok(result.fieldErrors.selected_slot);
  }
});

test('duplicate booking for the same service and slot returns 409 conflict', () => {
  const store = createBookingStore(parseServicesCsv(sampleCsv));
  const payload = {
    service_id: 'SVC-103',
    customer_name: 'Hassan Raza',
    customer_email: 'hassan@example.com',
    selected_slot: '2026-12-29T11:00:00+05:00',
  };

  const first = store.createBooking(payload);
  assert.equal(first.ok, true);

  const second = store.createBooking({
    ...payload,
    customer_name: 'Sara Khan',
    customer_email: 'sara@example.com',
  });
  assert.equal(second.ok, false);
  if (!second.ok) {
    assert.equal(second.status, 409);
    assert.equal(second.code, 'DUPLICATE_BOOKING');
  }
});

test('service ID validation rejects malformed IDs and unknown records return 404', () => {
  assert.equal(validateServiceId('svc-101'), 'SVC-101');
  assert.equal(validateServiceId('../etc/passwd'), null);

  const store = createBookingStore(parseServicesCsv(sampleCsv));
  const unknown = store.createBooking({
    service_id: 'SVC-888',
    customer_name: 'Zainab Ali',
    customer_email: 'zainab@example.com',
    selected_slot: '2026-12-28T10:00:00+05:00',
  });
  assert.equal(unknown.ok, false);
  if (!unknown.ok) {
    assert.equal(unknown.status, 404);
    assert.equal(unknown.code, 'SERVICE_NOT_FOUND');
  }
});

test('search filter, duration filter, sorting, and scenario allowlist behave safely', () => {
  const store = createBookingStore(parseServicesCsv(sampleCsv));
  const all = store.getServices();

  const apiMatches = filterAndSortServices(all, 'api', 'all', 'default');
  assert.ok(apiMatches.some((service) => service.service_id === 'SVC-105'));

  const exactIdMatches = filterAndSortServices(all, 'SVC-105', 'all', 'default');
  assert.equal(exactIdMatches.length, 1);
  assert.equal(exactIdMatches[0].service_id, 'SVC-105');

  const shortSorted = filterAndSortServices(all, '', 'short', 'price_asc');
  assert.equal(shortSorted[0].service_id, 'SVC-106');

  assert.equal(validateScenario('error'), 'error');
  assert.equal(validateScenario('DROP TABLE'), 'normal');
});
