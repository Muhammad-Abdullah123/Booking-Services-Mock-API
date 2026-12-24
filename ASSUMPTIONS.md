# Assumptions & Dataset Provenance

**Project:** Northstar Studio — Service Booking Platform (Task 03: Integrate Mock API)

---

## 1. Missing Assignment Artifacts

During Phase 1 inspection of the workspace, **no assignment brief PDF, CSV files, data dictionary, or pre-existing API endpoints were present**. Only the default starter files were included.

To keep submission compliance transparent:
- All **service data** in `data/services.csv` is **synthetic practice data** created strictly for Task 03.
- All **REST API routes** (`/api/services`, `/api/services/:id`, `/api/bookings`) are **proposed mock endpoints**, not endpoints supplied by an external assignment document.

## 2. Exact Field & Unit Preservation

| CSV Field | Assumed Type / Unit | Preservation Rule |
|---|---|---|
| `service_id` | String (`SVC-101`–`SVC-106`) | Returned identically from CSV without renaming |
| `name` | String | Returned identically from CSV without renaming |
| `duration_min` | Integer (minutes) | Stored and returned as a number; formatted as `"90 min"` in UI only |
| `price` | Integer (PKR) | Stored and returned as raw integer; formatted as `"PKR 28,000"` in UI only |
| `available_slot` | ISO 8601 string (`+05:00` PKT) | Returned verbatim from CSV, including empty string `""` if missing |

Missing or blank `available_slot` values are **never silently replaced** with invented dates. Automated unit test `preserves blank available_slot without silently inventing a value` verifies this behavior.

## 3. Proposed Studio Schedule Extensions

Each service row in `data/services.csv` contains a single `available_slot` string. To let reviewers pick between multiple open dates/times and test duplicate-booking rejection (`409 Conflict`) smoothly, `server/services.ts` defines two additional declared `extra_slots` per service exposed under the separate derived array `schedule_slots`. The original `available_slot` CSV field remains untouched in every response.

## 4. Storage & Session Scope

- Simulated bookings are stored in **server process memory** (`createBookingStore`) and reset whenever the server restarts.
- `localStorage` is reserved **exclusively** for theme preference (`ns_theme`: `'light'` or `'dark'`).
- No real customer records, login credentials, or payment gateways are used.

## 5. Limitations

- In-memory bookings are not persisted across server restarts or shared across multiple server instances.
- Authentication/role-based admin management is intentionally out of scope for this simulated booking prototype.
- Timezone display formatting targets `Asia/Karachi` (`PKT`, UTC+05:00) to align with the PKR assumption.
