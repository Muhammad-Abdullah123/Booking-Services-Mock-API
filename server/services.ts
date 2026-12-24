/**
 * Pure server-side CSV parsing, service schedule modeling, and booking validation.
 *
 * Kept decoupled from Express so every rule can be verified directly with `node:test`.
 * All exact assignment field names (`service_id`, `name`, `duration_min`, `price`,
 * `available_slot`) are preserved without silently mutating units or missing values.
 */

export interface ServiceRecord {
  service_id: string;
  name: string;
  duration_min: number | null;
  price: number | null;
  available_slot: string;
}

export interface ServiceMeta {
  category: string;
  summary: string;
  deliverables: string[];
  image_url: string | null;
  motif: 'strategy' | 'ux' | 'architecture' | 'performance' | 'api' | 'conversion';
  /** Proposed mock schedule extensions beyond the single CSV `available_slot` value. */
  extra_slots: string[];
}

export interface ServiceView extends ServiceRecord {
  category: string;
  summary: string;
  deliverables: string[];
  image_url: string | null;
  motif: ServiceMeta['motif'];
  schedule_slots: string[];
  booked_slots: string[];
  open_slot_count: number;
  slot_missing: boolean;
}

export interface BookingRecord {
  booking_id: string;
  service_id: string;
  service_name: string;
  duration_min: number | null;
  price: number | null;
  customer_name: string;
  customer_email: string;
  selected_slot: string;
  notes: string;
  status: 'confirmed';
  created_at: string;
}

export interface ValidationFailure {
  ok: false;
  status: number;
  code: string;
  message: string;
  fieldErrors: Record<string, string>;
}

export interface ValidationSuccess {
  ok: true;
  data: {
    service: ServiceRecord;
    customer_name: string;
    customer_email: string;
    selected_slot: string;
    notes: string;
  };
}

export type BookingValidationResult = ValidationSuccess | ValidationFailure;
export type ScenarioMode = 'normal' | 'empty' | 'error';

export const REQUIRED_CSV_FIELDS = [
  'service_id',
  'name',
  'duration_min',
  'price',
  'available_slot',
] as const;

export const SERVICE_ID_REGEX = /^SVC-\d{3}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/;

export function isValidIsoDateTime(value: string): boolean {
  if (!ISO_DATETIME_REGEX.test(value)) return false;

  const parts = /^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(Z|[+-]([0-9]{2}):([0-9]{2}))$/.exec(value);
  if (!parts) return false;

  const [, year, month, day, hour, minute, second, zone, offsetHour, offsetMinute] = parts;
  const date = new Date(0);
  date.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
  date.setUTCHours(Number(hour), Number(minute), Number(second), 0);

  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day) ||
    Number(hour) > 23 ||
    Number(minute) > 59 ||
    Number(second) > 59
  ) return false;

  if (zone !== 'Z') {
    const hours = Number(offsetHour);
    const minutes = Number(offsetMinute);
    if (hours > 14 || minutes > 59 || (hours === 14 && minutes !== 0)) return false;
  }

  return true;
}

const ALLOWED_SCENARIOS = new Set<ScenarioMode>(['normal', 'empty', 'error']);

const SERVICE_METADATA: Record<string, ServiceMeta> = {
  'SVC-101': {
    category: 'Brand Strategy',
    summary:
      'Focused executive session aligning positioning, audience differentiation, and launch messaging across digital touchpoints.',
    deliverables: [
      'Positioning gap summary',
      'Messaging hierarchy notes',
      '90-day priority roadmap',
    ],
    image_url: '/src/assets/images/service_strategy_audit_1798140787466.jpg',
    motif: 'strategy',
    extra_slots: [
      '2026-12-28T16:00:00+05:00',
      '2026-12-31T11:00:00+05:00',
    ],
  },
  'SVC-102': {
    category: 'Product Design',
    summary:
      'Structured interface walkthrough pinpointing navigation friction, visual hierarchy gaps, and responsive layout issues.',
    deliverables: [
      'Annotated screen findings',
      'Mobile usability checklist',
      'Quick-win layout recommendations',
    ],
    image_url: '/src/assets/images/service_ux_review_1798140787564.jpg',
    motif: 'ux',
    extra_slots: [
      '2026-12-29T10:00:00+05:00',
      '2026-12-31T14:30:00+05:00',
    ],
  },
  'SVC-103': {
    category: 'Engineering',
    summary:
      'Deep technical consultation covering modular frontend architecture, state boundaries, API contracts, and deployment hygiene.',
    deliverables: [
      'System boundary review',
      'Data flow & contract notes',
      'Risk & maintainability checklist',
    ],
    image_url: '/src/assets/images/service_engineering_arch_1798140787562.jpg',
    motif: 'architecture',
    extra_slots: [
      '2026-12-30T13:00:00+05:00',
      '2027-01-02T11:30:00+05:00',
    ],
  },
  'SVC-104': {
    category: 'Quality & Speed',
    summary:
      'Diagnostic review of load performance, keyboard navigation, color contrast, and screen-reader semantics across key journeys.',
    deliverables: [
      'Contrast & focus audit',
      'Semantic HTML action list',
      'Asset loading recommendations',
    ],
    image_url: '/src/assets/images/service_performance_audit_1798141450880.jpg',
    motif: 'performance',
    extra_slots: [
      '2026-12-31T16:00:00+05:00',
      '2027-01-02T15:00:00+05:00',
    ],
  },
  'SVC-105': {
    category: 'API Workshop',
    summary:
      'Hands-on working session designing REST endpoints, fetch error handling, schema validation, and empty/loading UI states.',
    deliverables: [
      'REST endpoint specification',
      'Validation rule matrix',
      'Test case starter sheet',
    ],
    image_url: '/src/assets/images/service_api_workshop_1798141449659.jpg',
    motif: 'api',
    extra_slots: [
      '2027-01-02T10:00:00+05:00',
      '2027-01-04T11:00:00+05:00',
    ],
  },
  'SVC-106': {
    category: 'Growth & Copy',
    summary:
      'Practical critique of landing copy, call-to-action clarity, form friction, and trust cues to turn visits into completed bookings.',
    deliverables: [
      'Headline & CTA rewrite options',
      'Booking form friction audit',
      'Prioritized experiment queue',
    ],
    image_url: '/src/assets/images/service_conversion_clinic_1798141452624.jpg',
    motif: 'conversion',
    extra_slots: [
      '2027-01-03T12:00:00+05:00',
      '2027-01-04T15:30:00+05:00',
    ],
  },
};

/**
 * Parse RFC 4180-style CSV records, including escaped quotes and quoted
 * fields that contain commas or line breaks. Invalid quote sequences fail
 * fast instead of silently shifting columns.
 */
export function parseCsvRecords(csvText: string): string[][] {
  const input = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let quoteClosed = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];

    if (inQuotes) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
          quoteClosed = true;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (quoteClosed && char !== ',' && char !== '\r' && char !== '\n' && char !== ' ' && char !== '\t') {
      throw new Error('Invalid CSV: unexpected character after a closing quote.');
    }

    if (char === '"' && field.trim() === '' && !quoteClosed) {
      field = '';
      inQuotes = true;
    } else if (char === '"' && !quoteClosed) {
      throw new Error('Invalid CSV: quote found inside an unquoted field.');
    } else if (char === ',') {
      row.push(field.trim());
      field = '';
      quoteClosed = false;
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[index + 1] === '\n') index += 1;
      row.push(field.trim());
      if (row.some((value) => value !== '') || field !== '') rows.push(row);
      row = [];
      field = '';
      quoteClosed = false;
    } else {
      field += char;
    }
  }

  if (inQuotes) {
    throw new Error('Invalid CSV: quoted field was not closed.');
  }

  if (row.length > 0 || field.length > 0 || quoteClosed) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows;
}

/** Backward-compatible helper for a single physical CSV line. */
export function parseCsvLine(line: string): string[] {
  const rows = parseCsvRecords(line);
  return rows[0] ?? [];
}

export function parseServicesCsv(csvText: string): ServiceRecord[] {
  const rows = parseCsvRecords(csvText);
  if (rows.length === 0) return [];

  const headers = rows[0];
  if (new Set(headers).size !== headers.length) {
    throw new Error('Invalid CSV: duplicate column names are not allowed.');
  }

  for (const field of REQUIRED_CSV_FIELDS) {
    if (!headers.includes(field)) {
      throw new Error(`Missing required CSV column: ${field}`);
    }
  }

  const idx = {
    service_id: headers.indexOf('service_id'),
    name: headers.indexOf('name'),
    duration_min: headers.indexOf('duration_min'),
    price: headers.indexOf('price'),
    available_slot: headers.indexOf('available_slot'),
  };

  const records: ServiceRecord[] = [];
  const seenIds = new Set<string>();

  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const cols = rows[rowIndex];
    if (cols.every((value) => value === '') && cols.length === 1) continue;

    if (cols.length !== headers.length) {
      throw new Error(
        `Invalid CSV row ${rowIndex + 1}: expected ${headers.length} columns, received ${cols.length}.`
      );
    }

    const serviceId = cols[idx.service_id];
    const name = cols[idx.name];
    const rawDuration = cols[idx.duration_min];
    const rawPrice = cols[idx.price];
    const availableSlot = cols[idx.available_slot];

    if (!serviceId || !name) {
      throw new Error(`Invalid CSV row ${rowIndex + 1}: service_id and name are required.`);
    }
    if (seenIds.has(serviceId)) {
      throw new Error(`Invalid CSV row ${rowIndex + 1}: duplicate service_id "${serviceId}".`);
    }
    seenIds.add(serviceId);

    const parseOptionalNonNegativeInteger = (raw: string, fieldName: string): number | null => {
      if (raw === '') return null;
      const value = Number(raw);
      if (!Number.isSafeInteger(value) || value < 0) {
        throw new Error(`Invalid CSV row ${rowIndex + 1}: ${fieldName} must be a non-negative integer or blank.`);
      }
      return value;
    };

    records.push({
      service_id: serviceId,
      name,
      duration_min: parseOptionalNonNegativeInteger(rawDuration, 'duration_min'),
      price: parseOptionalNonNegativeInteger(rawPrice, 'price'),
      available_slot: availableSlot,
    });
  }

  return records;
}

export function getPublishedSlots(service: ServiceRecord): string[] {
  const meta = SERVICE_METADATA[service.service_id];
  const slots: string[] = [];

  if (service.available_slot && service.available_slot.trim().length > 0) {
    slots.push(service.available_slot.trim());
  }

  if (meta) {
    for (const extra of meta.extra_slots) {
      if (!slots.includes(extra)) {
        slots.push(extra);
      }
    }
  }

  return slots;
}

export function buildServiceView(
  service: ServiceRecord,
  bookings: BookingRecord[]
): ServiceView {
  const meta = SERVICE_METADATA[service.service_id] ?? {
    category: 'Consulting',
    summary: 'Advisory session tailored to your project requirements.',
    deliverables: ['Written summary notes', 'Recommended next steps'],
    image_url: null,
    motif: 'strategy' as const,
    extra_slots: [],
  };

  const scheduleSlots = getPublishedSlots(service);
  const bookedSlots = bookings
    .filter((b) => b.service_id === service.service_id && b.status === 'confirmed')
    .map((b) => b.selected_slot);

  const openCount = scheduleSlots.filter((slot) => !bookedSlots.includes(slot)).length;

  return {
    service_id: service.service_id,
    name: service.name,
    duration_min: service.duration_min,
    price: service.price,
    available_slot: service.available_slot,
    category: meta.category,
    summary: meta.summary,
    deliverables: meta.deliverables,
    image_url: meta.image_url,
    motif: meta.motif,
    schedule_slots: scheduleSlots,
    booked_slots: bookedSlots,
    open_slot_count: openCount,
    slot_missing: service.available_slot.trim() === '',
  };
}

export function validateScenario(raw: unknown): ScenarioMode {
  if (typeof raw !== 'string') {
    return 'normal';
  }
  const normalized = raw.trim().toLowerCase() as ScenarioMode;
  return ALLOWED_SCENARIOS.has(normalized) ? normalized : 'normal';
}

export function validateServiceId(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim().toUpperCase();
  return SERVICE_ID_REGEX.test(trimmed) ? trimmed : null;
}

export function filterAndSortServices(
  services: ServiceView[],
  queryRaw: unknown,
  durationRaw: unknown,
  sortRaw: unknown
): ServiceView[] {
  const query =
    typeof queryRaw === 'string' ? queryRaw.trim().slice(0, 80).toLowerCase() : '';
  const durationFilter = typeof durationRaw === 'string' ? durationRaw.trim() : 'all';
  const sort = typeof sortRaw === 'string' ? sortRaw.trim() : 'default';

  const filtered = services.filter((service) => {
    const matchesQuery =
      query === '' ||
      service.name.toLowerCase().includes(query) ||
      service.service_id.toLowerCase().includes(query) ||
      service.category.toLowerCase().includes(query) ||
      service.summary.toLowerCase().includes(query);

    if (!matchesQuery) {
      return false;
    }

    if (durationFilter === 'short') {
      return service.duration_min !== null && service.duration_min <= 60;
    }
    if (durationFilter === 'standard') {
      return (
        service.duration_min !== null &&
        service.duration_min > 60 &&
        service.duration_min <= 90
      );
    }
    if (durationFilter === 'extended') {
      return service.duration_min !== null && service.duration_min > 90;
    }
    return true;
  });

  const sorted = [...filtered];
  if (sort === 'price_asc') {
    sorted.sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
  } else if (sort === 'price_desc') {
    sorted.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  } else if (sort === 'duration_asc') {
    sorted.sort(
      (a, b) =>
        (a.duration_min ?? Number.MAX_SAFE_INTEGER) -
        (b.duration_min ?? Number.MAX_SAFE_INTEGER)
    );
  }

  return sorted;
}

export function validateBookingPayload(
  payload: unknown,
  servicesById: Map<string, ServiceRecord>,
  existingBookings: BookingRecord[]
): BookingValidationResult {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_BODY',
      message: 'Please submit a valid JSON booking request.',
      fieldErrors: {},
    };
  }

  const body = payload as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};

  const rawServiceId = body.service_id;
  const serviceId = validateServiceId(rawServiceId);
  if (!rawServiceId || typeof rawServiceId !== 'string' || rawServiceId.trim() === '') {
    fieldErrors.service_id = 'Please select a service to book.';
  } else if (!serviceId) {
    fieldErrors.service_id = 'Service ID must follow the format SVC-000.';
  }

  const service = serviceId ? servicesById.get(serviceId) : undefined;
  if (serviceId && !service) {
    return {
      ok: false,
      status: 404,
      code: 'SERVICE_NOT_FOUND',
      message: `No service was found for ID ${serviceId}.`,
      fieldErrors: {
        service_id: 'Selected service does not exist.',
      },
    };
  }

  const customerName =
    typeof body.customer_name === 'string' ? body.customer_name.trim() : '';
  if (!customerName) {
    fieldErrors.customer_name = 'Full name is required.';
  } else if (customerName.length < 2) {
    fieldErrors.customer_name = 'Please enter at least 2 characters for your name.';
  } else if (customerName.length > 80) {
    fieldErrors.customer_name = 'Name must be 80 characters or fewer.';
  }

  const customerEmail =
    typeof body.customer_email === 'string' ? body.customer_email.trim().toLowerCase() : '';
  if (!customerEmail) {
    fieldErrors.customer_email = 'Email address is required.';
  } else if (customerEmail.length > 120 || !EMAIL_REGEX.test(customerEmail)) {
    fieldErrors.customer_email = 'Please enter a valid email address.';
  }

  const selectedSlot =
    typeof body.selected_slot === 'string' ? body.selected_slot.trim() : '';
  if (!selectedSlot) {
    fieldErrors.selected_slot = 'Please choose an available date and time slot.';
  } else if (!isValidIsoDateTime(selectedSlot)) {
    fieldErrors.selected_slot = 'Selected slot must be a valid ISO 8601 date-time.';
  }

  let notes = '';
  if (body.notes !== undefined && body.notes !== null) {
    if (typeof body.notes !== 'string') {
      fieldErrors.notes = 'Project notes must be plain text.';
    } else {
      notes = body.notes.trim();
      if (notes.length > 400) {
        fieldErrors.notes = 'Project notes must be 400 characters or fewer.';
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0 || !service) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Please correct the highlighted booking fields and try again.',
      fieldErrors,
    };
  }

  const publishedSlots = getPublishedSlots(service);
  if (!publishedSlots.includes(selectedSlot)) {
    return {
      ok: false,
      status: 400,
      code: 'SLOT_UNAVAILABLE',
      message: 'That date and time slot is not available for the selected service.',
      fieldErrors: {
        selected_slot: 'Choose one of the open time slots listed for this service.',
      },
    };
  }

  const duplicate = existingBookings.find(
    (b) =>
      b.service_id === service.service_id &&
      b.selected_slot === selectedSlot &&
      b.status === 'confirmed'
  );
  if (duplicate) {
    return {
      ok: false,
      status: 409,
      code: 'DUPLICATE_BOOKING',
      message: 'This slot has already been booked. Please select another open time slot.',
      fieldErrors: {
        selected_slot: 'This slot is already reserved.',
      },
    };
  }

  return {
    ok: true,
    data: {
      service,
      customer_name: customerName,
      customer_email: customerEmail,
      selected_slot: selectedSlot,
      notes,
    },
  };
}

export function createBookingStore(initialServices: ServiceRecord[]) {
  const servicesById = new Map<string, ServiceRecord>();
  for (const service of initialServices) {
    servicesById.set(service.service_id, service);
  }

  const bookings: BookingRecord[] = [];
  let nextSequence = 1001;

  return {
    getServices(): ServiceView[] {
      return initialServices.map((service) => buildServiceView(service, bookings));
    },

    getServiceById(id: string): ServiceView | null {
      const record = servicesById.get(id);
      if (!record) {
        return null;
      }
      return buildServiceView(record, bookings);
    },

    getBookings(): BookingRecord[] {
      return [...bookings].reverse();
    },

    createBooking(payload: unknown): { ok: true; booking: BookingRecord } | ValidationFailure {
      const validation = validateBookingPayload(payload, servicesById, bookings);
      if (!validation.ok) {
        return validation;
      }

      const { service, customer_name, customer_email, selected_slot, notes } = validation.data;
      const booking: BookingRecord = {
        booking_id: `BK-${new Date().getFullYear()}-${nextSequence}`,
        service_id: service.service_id,
        service_name: service.name,
        duration_min: service.duration_min,
        price: service.price,
        customer_name,
        customer_email,
        selected_slot,
        notes,
        status: 'confirmed',
        created_at: new Date().toISOString(),
      };
      nextSequence += 1;
      bookings.push(booking);

      return { ok: true, booking };
    },
  };
}
