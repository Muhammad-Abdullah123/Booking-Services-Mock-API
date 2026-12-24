# Validation & Test Report

**Project:** Northstar Studio — Service Booking Platform (Task 03: Integrate Mock API)  
**Environment:** Local preview server (`http://localhost:3000`), Node.js `v22.24.0`, headless Chromium (`playwright-cli`), `node:test` via `tsx`.  
**Note:** Every result below reflects commands and browser interactions actually executed in this environment.

---

## 1. Automated Unit Tests (`npm test`)

| # | Test Case | Result |
|---|---|---|
| 1 | Parses synthetic CSV preserving exact 5 field names | Pass |
| 2 | Preserves blank `available_slot` without silently inventing a value | Pass |
| 3 | Normal booking creates confirmed record and marks slot reserved | Pass |
| 4 | Missing/empty required input returns `400` with `fieldErrors` | Pass |
| 5 | Invalid or unavailable booking slot returns `400` | Pass |
| 6 | Duplicate booking for same service and slot returns `409 Conflict` | Pass |
| 7 | Malformed service ID rejected and unknown ID returns `404` | Pass |
| 8 | CSV parser supports quoted commas, escaped quotes, and multiline fields | Pass |\n| 9 | CSV parser rejects malformed quotes, inconsistent columns, and duplicate IDs | Pass |\n| 10 | ISO date-time validation rejects impossible calendar dates and offsets | Pass |\n| 11 | Search filter, duration filter, sorting, and scenario allowlist | Pass |

**Latest GitHub Actions Summary:** `11 tests, 11 pass, 0 fail` on Node.js 22.24.0. TypeScript checks (`tsc --noEmit`) and the Vite production build also completed successfully.\n\n**CI Run:** https://github.com/Muhammad-Abdullah123/Booking-Services-Mock-API/actions/runs/51658680260

---

## 2. End-to-End & HTTP Contract Validation Matrix

| Test ID | Input / Action | Expected Result | Observed Result | Status | Evidence |
|---|---|---|---|---|---|
| **TEST 1** | Normal booking (`SVC-101`, `Amina Tariq`, `amina@example.com`, `2026-12-28T10:00:00+05:00`) via UI & `POST /api/bookings` | `201 Created`, confirmation receipt displayed, slot marked reserved, history table updated | Returned `HTTP 201`, booking ID `BK-2026-1001`, slot updated in `/api/services/SVC-101` (`booked_slots` contains slot, `open_slot_count: 2`), history table displays row | **Pass** | Unit test 3, `curl` `T-POST-NORMAL`, Playwright snapshot & confirmation screenshot |
| **TEST 2** | Submit booking form with empty name/email/slot (UI + `POST /api/bookings`) | Blocked client-side with accessible inline errors; server rejects with `400 VALIDATION_ERROR` and `fieldErrors` | UI rendered `alert` + inline errors (`Full name is required.`, `Email address is required.`); `curl` returned `HTTP 400` with `fieldErrors` for name, email, and slot | **Pass** | Unit test 4, `curl` `T-POST-EMPTY`, Playwright modal snapshot |
| **TEST 3** | Submit undeclared/past slot `2026-01-01T09:00:00+05:00` and malformed string `'tomorrow afternoon'` | Rejected with `400` (`VALIDATION_ERROR` / `SLOT_UNAVAILABLE`) | `curl` returned `HTTP 400` `SLOT_UNAVAILABLE`; unit test confirmed malformed format returns `400 VALIDATION_ERROR` | **Pass** | Unit test 5, `curl` `T-POST-UNAVAILABLE-SLOT` |
| **TEST 4** | Select `API Mode: Simulate Error` / `GET /api/services?scenario=error` | Server returns `503`; UI displays accessible error panel with Retry & recovery buttons | `curl` returned `HTTP 503` `SIMULATED_API_ERROR`; browser rendered `"Unable to load services"` with `"Retry"` and `"Switch to Normal Mode"` buttons | **Pass** | `curl` `T-GET-ERROR-SCENARIO`, Playwright DOM eval |
| **TEST 5** | Select `API Mode: Empty` / `GET /api/services?scenario=empty` | Server returns `200` with `services: []`; UI shows clean empty state | `curl` returned `HTTP 200` `{"count":0,"services":[]}`; browser rendered `"API returned no services"` with `"Restore Normal API Mode"` button | **Pass** | `curl` `T-GET-EMPTY-SCENARIO`, Playwright DOM eval |
| **TEST 6** | Second `POST /api/bookings` for `SVC-101` + already-booked slot `2026-12-28T10:00:00+05:00` | Server rejects with `409 Conflict` `DUPLICATE_BOOKING` | `curl` returned `HTTP 409` `DUPLICATE_BOOKING` (`"This slot is already reserved."`) | **Pass** | Unit test 6, `curl` `T-POST-DUPLICATE` |
| **TEST 7** | `GET /api/services/bad-id` and `GET /api/services/SVC-999` | `400 INVALID_SERVICE_ID` for malformed ID; `404 SERVICE_NOT_FOUND` for unknown ID | `curl` returned `HTTP 400` for `bad-id` and `HTTP 404` for `SVC-999` | **Pass** | Unit test 7, `curl` `T-GET-SERVICE-BAD` & `T-GET-SERVICE-404` |
| **TEST 8** | Click theme toggle (`light` → `dark`), reload browser page | `data-theme="dark"` and `localStorage.ns_theme === "dark"` persist immediately on reload | Evaluated `dark\|dark` immediately after `reload()`; light/dark contrast verified in screenshots | **Pass** | Playwright eval + `.playwright-cli/r1-dark-services.png` |
| **TEST 9** | Resize viewport to mobile `390×844` | Zero horizontal overflow (`scrollWidth <= innerWidth`), header height `<= 15%` viewport, clean mobile nav & cards | Measured `scrollWidth: 390, innerWidth: 390, headerHeight: 63` (7.5% of viewport height) | **Pass** | Playwright eval + `.playwright-cli/r1-mobile.png` |
| **TEST 10** | Accessibility snapshot & keyboard/ARIA structure | Skip link, semantic `<header>/<main>/<footer>/<nav>/<dialog>`, accessible button labels, `aria-invalid`, `aria-live`, `aria-pressed` | Accessibility tree exposes labeled buttons, searchbox, comboboxes, group roles, live regions, dialog alert, and zero unnamed interactive controls | **Pass** | Playwright accessibility snapshot |

### Additional Protocol Checks
- `DELETE /api/services` → `HTTP 405 METHOD_NOT_ALLOWED` (Pass)
- `POST /api/bookings` with `Content-Type: text/plain` → `HTTP 415 UNSUPPORTED_MEDIA_TYPE` (Pass)
- Build & type check (`vite build` + `tsc --noEmit`) → Succeeded with 0 errors (Pass)

---

## 3. Defects Found & Fixed During Testing

1. **Unit test expectation on `'api'` search** — Updated test assertion in `server/booking.test.ts` after verifying `SVC-103` legitimately matched `'api'` in its summary text alongside `SVC-105`.
2. **Dimmed background toast behind native `<dialog>`** — Removed duplicate background toast calls inside `bookingModal.js` so confirmation and validation feedback live cleanly inside the top-layer modal, and capped visible page toasts at 2.
3. **Literal `"null"` rendered when optional project notes were blank** — Replaced conditional `null` argument inside `contentEl.append(...)` in `bookingModal.js` with an explicit `if (booking.notes)` append check.
