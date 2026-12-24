# Northstar Studio — Service Booking Platform

A responsive, accessible consulting and digital studio service booking platform built for **Web Development Internship — Task 03: Integrate Mock API**.

The frontend uses **pure semantic HTML5, modern CSS3, and modular Vanilla ES6+ JavaScript** (no React, Angular, or Vue) paired with a local **Express mock REST API** serving synthetic practice data from `data/services.csv`.

---

## Features

- Professional studio homepage with clear typography and responsive layout.
- Live service listing loaded via `fetch()` (`GET /api/services`) with search, duration filtering, and sorting.
- Service detail modal (`GET /api/services/:id`) with deliverables, exact raw CSV slot info, and interactive ISO 8601 time-slot selection.
- Validated booking form (`POST /api/bookings`) with inline field-level error handling, duplicate-slot conflict checks (`409`), and structured booking confirmation receipts.
- Simulated booking history (`GET /api/bookings`) with responsive desktop table / mobile stacked cards and live updates after booking.
- Built-in **API Mode** selector (`Normal`, `Empty`, `Simulate Error`) plus live read-only **REST Endpoint Inspector** for transparent QA testing.
- Instant **Light / Dark theme switcher** with system preference detection, `localStorage` persistence (`ns_theme`), and an anti-flash head bootstrap script.
- Safe DOM rendering (`textContent` only — zero dynamic HTML injection).

---

## Architecture & Key Modules

| Path | Responsibility |
|---|---|
| `data/services.csv` | Synthetic practice dataset preserving exact 5 fields (`service_id`, `name`, `duration_min`, `price`, `available_slot`) |
| `server/services.ts` | Pure CSV parser, schedule builder, allowlist validators, and in-memory booking store |
| `server/booking.test.ts` | Automated `node:test` unit tests covering CSV, missing slots, validation, conflicts, and filters |
| `server.ts` | Express mock REST API (`/api/*`) + Vite/static frontend server on port `3000` |
| `index.html` | Semantic HTML5 layout shell + anti-flash theme script |
| `src/styles/tokens.css` | Dual-theme CSS custom properties (midnight navy/black dark + clean white/soft-grey light) |
| `src/styles/base.css` | Reset, typography scale, focus indicators, reduced-motion rules, skip link |
| `src/styles/components.css` | Header, hero, toolbar, cards, skeletons, table/cards, modal dialog, toast styles |
| `src/js/config.js` | Shared constants, PKR currency formatter, ISO date-time (`PKT`) formatter |
| `src/js/validators.js` | Client-side booking form checks and API response schema validation |
| `src/js/errorHandler.js` | `ApiError` class and centralized user-safe error normalization |
| `src/js/theme.js` | Accessible light/dark theme switcher with OS detection and safe `localStorage` handling |
| `src/js/notifications.js` | `aria-live` toast notification manager capped at 2 active messages |
| `src/js/api/httpClient.js` | Reusable `fetch()` + `async/await` wrapper with `AbortController` timeout |
| `src/js/api/servicesApi.js` | Service endpoint client (`GET /api/services`, `GET /api/services/:id`) |
| `src/js/api/bookingsApi.js` | Booking endpoint client (`GET /api/bookings`, `POST /api/bookings`) |
| `src/js/ui/dom.js` | Safe DOM element factories (`textContent` only + URL allowlist) |
| `src/js/ui/components.js` | Reusable card, skeleton, state panel, and booking history builders |
| `src/js/ui/bookingModal.js` | Native accessible `<dialog>` service detail, slot selector, booking form, and receipt |
| `src/js/main.js` | App controller wiring state, filters, QA scenario mode, and UI updates |

---

## Original-to-Output Workflow

1. **Workspace inspection** — Verified starter template; documented missing assignment CSV/brief in `ASSUMPTIONS.md`.
2. **Pre-implementation security review** — Authored `SECURITY-REVIEW.md` before coding UI/API routes.
3. **Dataset & pure logic** — Created `data/services.csv`, pure `server/services.ts`, and `server/booking.test.ts` (`8/8` passing).
4. **Mock REST API** — Built `server.ts` exposing proposed `/api/services`, `/api/services/:id`, and `/api/bookings` endpoints with HTTP status codes (`200`, `201`, `400`, `404`, `405`, `409`, `415`, `503`).
5. **Frontend & themes** — Built modular Vanilla ES6+ UI, semantic HTML5 shell, and dual-theme CSS token system.
6. **Validation & polish** — Ran unit tests, live `curl` HTTP contract checks, and headless Chromium visual/accessibility checks; resolved empty-notes `"null"` display and modal toast stacking.
7. **Documentation** — Completed `SECURITY-REVIEW.md`, `ASSUMPTIONS.md`, `API-DOCUMENTATION.md`, `TEST-REPORT.md`, and `README.md`.

---

## Data Integrity & Continuous Integration

The mock API validates the source dataset before exposing it:
- CSV parsing supports quoted commas, escaped quotes, and multiline values.
- Malformed quoting, inconsistent column counts, duplicate service IDs, and invalid numeric values fail with a clear startup error.
- Booking date-times are checked against real calendar dates and valid ISO 8601 timezone offsets.
- Booking IDs use the current calendar year instead of a hardcoded year.

GitHub Actions runs the unit tests, TypeScript checks, and production frontend build on pushes to `main`, `fix/**`, and `quality/**`, and on pull requests targeting `main`.

## Running & Testing Locally

```bash
# Install dependencies (if needed)
npm install

# Run automated unit tests
npm test

# Start the Express mock API + frontend on http://localhost:3000
npm run dev

# Build production bundle
npm run build
```

---

## Learning Guide: How API Requests Flow

1. User interacts with the page (load, search, filter, open service, submit booking).
2. `src/js/main.js` or `bookingModal.js` calls a domain module (`servicesApi.js` / `bookingsApi.js`).
3. That module delegates to `httpClient.js`, which runs `fetch()` with `async/await`, a timeout guard, and safe JSON parsing.
4. `validators.js` verifies the returned JSON matches expected fields before passing data to `components.js`.
5. `dom.js` writes every dynamic value using `textContent` so untrusted text can never run as HTML/script.
6. On failure (`400`, `404`, `409`, `503`, or timeout), `errorHandler.js` converts the error into a friendly message rendered with a retry action.

---

## Related Documentation

- `SECURITY-REVIEW.md` — Threat model and pre-implementation security controls.
- `ASSUMPTIONS.md` — Dataset provenance, exact field names, PKR/ISO assumptions, and limitations.
- `API-DOCUMENTATION.md` — Full proposed REST endpoint contracts and examples.
- `TEST-REPORT.md` — Observed automated, HTTP, and browser validation evidence.
