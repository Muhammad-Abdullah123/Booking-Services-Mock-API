# Pre-Implementation Security Review

**Project:** Northstar Studio — Service Booking Platform (Task 03: Integrate Mock API)  
**Review Stage:** Pre-Implementation Assessment (completed before UI and API coding)  
**Scope:** Simulated frontend + local Express mock REST API using synthetic practice data only.

> **Important Notice:** This review documents practical security controls designed for an educational, simulated mock API project. It does not constitute formal security certification or a penetration test of a production system.

---

## 1. Threat Model & Entry Points

| Entry Point | Trust Level | Potential Risk | Control Applied |
|---|---|---|---|
| `GET /api/services` (`?q=`, `?scenario=`) | Untrusted query params | Unexpected input types, oversized search query, unvalidated scenario mode | Type-check query strings, clamp search length (`<= 80` chars), allowlist scenario values (`normal`, `empty`, `error`) |
| `GET /api/services/:id` | Untrusted route param | Malformed ID format, path traversal attempts, enumeration errors | Strict pattern allowlist (`/^SVC-\d{3}$/`), lookup against in-memory CSV `Map` only (never filesystem paths) |
| `POST /api/bookings` | Untrusted JSON body | Missing fields, wrong types, injection strings, duplicate booking, unavailable slot, oversized payloads | Enforce JSON content-type, Express JSON body limit (`16kb`), strict field allowlist & type checks, server-side slot & duplicate validation |
| `GET /api/bookings` (`?scenario=`) | Untrusted query param | Scenario abuse or unhandled errors | Allowlist scenario values; return sanitized JSON records only |
| Booking form inputs (browser) | Untrusted user text | Cross-site scripting via names/notes, malformed emails, accidental double-submit | Strict `textContent` DOM rendering (no HTML injection), client + server validation, submit button disabled while request is pending |
| `localStorage` (`ns_theme`) | Browser-editable storage | Corrupted or unexpected values, blocked storage in restricted browsers | Store only `'light'` or `'dark'`; wrap reads/writes in `try/catch`; ignore any value outside the allowlist |

---

## 2. Security Checklist Review

| Review Category | Assessment & Risk Level | Mitigation Implemented |
|---|---|---|
| **Sensitive Information Exposure** | Low (if synthetic only) | Only synthetic consulting/studio data is used. No real customer names, emails, addresses, phone numbers, or production endpoints are stored or queried. |
| **Hardcoded Credentials / Secrets** | High if violated | Zero API keys, passwords, tokens, or payment secrets exist anywhere in client or server code. `.env.example` contains placeholders only and is unused by mock routes. |
| **Unsafe API Requests** | Medium | Frontend uses same-origin relative URLs (`/api/services`, `/api/bookings`) with `fetch()`, `AbortController` timeouts, `Content-Type: application/json`, and strict response schema validation before rendering. No external URLs are fetched from user input. |
| **Input Validation** | High | Every required field is validated on both client and server: trimmed string lengths, email format regex, exact `service_id` allowlist match, and exact `selected_slot` match against published ISO slots. |
| **Cross-Site Scripting (XSS)** | High | All dynamic UI content—including service names, user names, notes, booking IDs, search queries, and error messages—is rendered strictly through `document.createElement` and `textContent` inside `src/js/ui/dom.js`. `innerHTML`, `outerHTML`, and `document.write` are never used with dynamic content. |
| **Unsafe HTML Rendering** | High | Static layout markup lives in `index.html`; dynamic components are assembled with safe DOM helper functions (`createEl`) that reject unsafe URL schemes and treat all text strictly as text nodes. |
| **LocalStorage Usage** | Low–Medium | `localStorage` is restricted strictly to the non-sensitive theme preference key (`ns_theme`: `'light'` or `'dark'`). Bookings, customer names, and emails are never written to `localStorage` or `sessionStorage`. |
| **Error Information Disclosure** | Medium | Express error middleware catches malformed JSON and unexpected errors and returns clean, generic JSON messages (e.g., `"Unable to process the request."`) with zero stack traces, file paths, or server internals. |
| **Dependency Risks** | Low | The frontend uses zero third-party UI frameworks or runtime libraries (pure HTML5, CSS3, ES6+ JS). The server uses only Express and dotenv already supplied in the starter workspace. |
| **Data Privacy** | Low (simulated) | Simulated booking records live strictly in server process memory for the current session and reset on server restart. The UI clearly labels bookings as simulated practice records. |
| **Endpoint & Method Restrictions** | Medium | Only required mock routes (`GET /api/services`, `GET /api/services/:id`, `GET /api/bookings`, `POST /api/bookings`) are registered. Unknown `/api/*` paths return JSON `404`; unsupported HTTP methods on registered routes return JSON `405` with an `Allow` header. Security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`) are set on API responses. |

---

## 3. Pre-Implementation Gate Decision

All high- and medium-priority risks listed above are addressed by design before coding begins:
1. Same-origin Express mock API only—no external payment or real customer data access.
2. Strict dual-layer validation (client UX + authoritative server checks).
3. Safe DOM builders forbidding raw HTML injection.
4. `localStorage` limited exclusively to theme preference (`light` / `dark`).
5. Clean JSON error handling with zero stack-trace leakage.
6. Explicit separation of synthetic practice data and proposed mock endpoints from any assignment-supplied resources.

**Gate Status:** Cleared to proceed to Phase 4 (Design Tokens & UI Shell) and Phases 6–8 (Mock API & Integration).
