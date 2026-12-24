# Mock REST API Documentation

> **Important Distinction:** No API endpoints were supplied with the project workspace. Every route below is a **proposed local mock REST endpoint** implemented in `server.ts` to fulfill Task 03.

**Base URL (local preview):** `http://localhost:3000/api`  
**Content Type:** `application/json`  
**Currency Assumption:** `PKR` (whole integer amounts)  
**Date-Time Format:** ISO 8601 with `+05:00` offset (PKT)

---

## 1. `GET /api/services`

Returns all consulting and digital studio services loaded from `data/services.csv`.

### Optional Query Parameters
- `q` — Case-insensitive substring search (max 80 chars).
- `duration` — `all` | `short` (`<= 60 min`) | `standard` (`61–90 min`) | `extended` (`> 90 min`).
- `sort` — `default` | `price_asc` | `price_desc` | `duration_asc`.
- `scenario` — Testing hook: `normal` (default) | `empty` (returns `[]`) | `error` (returns `503`).

### Response `200 OK`
```json
{
  "source": "proposed_mock_api",
  "scenario": "normal",
  "currency": "PKR",
  "count": 6,
  "total": 6,
  "services": [
    {
      "service_id": "SVC-101",
      "name": "Brand Strategy & Positioning Audit",
      "duration_min": 90,
      "price": 28000,
      "available_slot": "2026-12-28T10:00:00+05:00",
      "category": "Brand Strategy",
      "summary": "Focused executive session aligning positioning...",
      "deliverables": ["Positioning gap summary", "Messaging hierarchy notes", "90-day priority roadmap"],
      "image_url": "/src/assets/images/service_strategy_audit_1798140787466.jpg",
      "motif": "strategy",
      "schedule_slots": [
        "2026-12-28T10:00:00+05:00",
        "2026-12-28T16:00:00+05:00",
        "2026-12-31T11:00:00+05:00"
      ],
      "booked_slots": [],
      "open_slot_count": 3,
      "slot_missing": false
    }
  ]
}
```

### Error Responses
- `405 Method Not Allowed` — Non-`GET` HTTP method.
- `503 Service Unavailable` — When `?scenario=error` is requested.

---

## 2. `GET /api/services/:id`

Returns full detail and slot availability for a single service matching `SVC-000`.

### Error Responses
- `400 Bad Request` — Malformed ID (e.g., `bad-id`).
- `404 Not Found` — Valid format but unknown service ID (e.g., `SVC-999`).
- `405 Method Not Allowed` — Non-`GET` HTTP method.
- `503 Service Unavailable` — When `?scenario=error` is requested.

---

## 3. `GET /api/bookings`

Returns simulated bookings created in the current server session (newest first).

### Optional Query Parameters
- `scenario` — `normal` (default) | `empty` | `error`.

### Response `200 OK`
```json
{
  "source": "proposed_mock_api",
  "scenario": "normal",
  "currency": "PKR",
  "count": 1,
  "bookings": [
    {
      "booking_id": "BK-2026-1001",
      "service_id": "SVC-101",
      "service_name": "Brand Strategy & Positioning Audit",
      "duration_min": 90,
      "price": 28000,
      "customer_name": "Amina Tariq",
      "customer_email": "amina@example.com",
      "selected_slot": "2026-12-28T10:00:00+05:00",
      "notes": "",
      "status": "confirmed",
      "created_at": "2026-12-24T19:38:57.016Z"
    }
  ]
}
```

---

## 4. `POST /api/bookings`

Creates a simulated confirmed booking after server-side validation and conflict checking.

### Required Request Header
`Content-Type: application/json`

### Request Body
```json
{
  "service_id": "SVC-101",
  "customer_name": "Amina Tariq",
  "customer_email": "amina@example.com",
  "selected_slot": "2026-12-28T10:00:00+05:00",
  "notes": "Optional short note (max 400 chars)."
}
```

### Status Codes
- `201 Created` — Booking saved in memory; returns `{ source, message, booking }`.
- `400 Bad Request` — Missing/empty fields, invalid email, malformed JSON, or slot not published for that service.
- `404 Not Found` — Unknown `service_id`.
- `405 Method Not Allowed` — Unsupported HTTP method.
- `409 Conflict` — Duplicate booking for the same `service_id` and `selected_slot`.
- `415 Unsupported Media Type` — Request `Content-Type` is not `application/json`.
- `503 Service Unavailable` — When `?scenario=error` is active.
