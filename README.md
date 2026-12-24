<!--
  Northstar Studio — Service Booking Platform
  Documentation is kept aligned with the implemented mock API and TEST-REPORT.md.
-->

<div align="center">

# Northstar Studio
### Service Booking Platform · Mock REST API Integration

A responsive service-booking experience built with semantic HTML, modern CSS, Vanilla JavaScript, and an Express-based mock REST API.

<p>
  <a href="https://github.com/Muhammad-Abdullah123/Booking-Services-Mock-API/actions"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Muhammad-Abdullah123/Booking-Services-Mock-API/ci.yml?branch=main&style=for-the-badge&label=CI" /></a>
  <img alt="Node.js 22" src="https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img alt="Express" src="https://img.shields.io/badge/Express-4-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-Private-lightgrey?style=for-the-badge" />
</p>

[Explore the repository](https://github.com/Muhammad-Abdullah123/Booking-Services-Mock-API) · [Report an issue](https://github.com/Muhammad-Abdullah123/Booking-Services-Mock-API/issues) · [View CI workflow](https://github.com/Muhammad-Abdullah123/Booking-Services-Mock-API/actions)

</div>

---

## Contents

- [Project overview](#-project-overview)
- [Highlights](#-highlights)
- [Screens and user journey](#-screens-and-user-journey)
- [Architecture](#-architecture)
- [API reference](#-api-reference)
- [Getting started](#-getting-started)
- [Testing and quality checks](#-testing-and-quality-checks)
- [Project structure](#-project-structure)
- [Important implementation notes](#-important-implementation-notes)
- [Roadmap](#-roadmap)
- [Documentation](#-documentation)

---

## 🚀 Project overview

**Northstar Studio** is a practice service-booking platform created for a web development internship task focused on integrating a mock API.

Visitors can explore services, inspect service details, choose an available time slot, submit a booking, and review bookings created during the current server session. The interface also includes API test scenarios and a persistent light/dark theme.

The frontend is built with **semantic HTML5, CSS3, and modular Vanilla ES6+ JavaScript**. The backend is a local **Node.js + Express** mock REST API. Service data is loaded from a synthetic CSV file.

> **Scope note:** The API is a locally implemented mock service for development and learning. It is not a live third-party booking API, and bookings are stored in memory rather than a persistent database.

## ✨ Highlights

| Area | What is included |
| --- | --- |
| Service discovery | Live service listing, keyword search, duration filters, and sorting |
| Service details | Accessible dialog with service information, deliverables, and available slots |
| Booking flow | Client/server validation, slot checks, duplicate prevention, and confirmation receipt |
| Booking history | Session-based booking list with responsive table and mobile card layouts |
| API testing | Normal, empty-response, and simulated-error scenarios |
| Theme | Light/dark switch, system preference detection, and `localStorage` persistence |
| Resilience | Loading, empty, error, retry, and timeout states |
| Safer rendering | Dynamic text is rendered with `textContent` rather than injecting HTML |
| Accessibility | Semantic landmarks, keyboard-friendly dialog, focus indicators, skip link, and live regions |

## 🧭 Screens and user journey

The main user journey is:

1. Open the studio homepage and browse available services.
2. Search, filter, or sort the service list.
3. Open a service to review its details and available time slots.
4. Complete the booking form and submit the request.
5. Review the confirmation receipt and updated booking history.

### API scenario controls

The built-in API Mode selector helps exercise frontend states without changing source data:

- **Normal:** returns the available services or current session bookings.
- **Empty:** returns a successful response with an empty collection.
- **Simulate Error:** returns a simulated `503 Service Unavailable` response.

The REST Endpoint Inspector provides a read-only view of the local API routes for development and QA.

## 🏗️ Architecture

The application separates page orchestration, API communication, validation, and DOM rendering.

```mermaid
flowchart TD
    A[User interface] --> B[App controller]
    B --> C[Services API / Bookings API]
    C --> D[HTTP client]
    D --> E[Express mock REST API]
    E --> F[CSV service dataset]
    E --> G[In-memory booking store]
    C --> H[Response validation]
    H --> I[UI components]
    I --> J[Safe DOM helpers]
    J --> A
```

### Request lifecycle

<details>
<summary><strong>How a request moves through the application</strong></summary>

1. A user action is handled by `src/js/main.js` or `src/js/ui/bookingModal.js`.
2. The relevant domain client in `src/js/api/` calls the shared HTTP client.
3. The HTTP client uses `fetch()`, `async/await`, and an `AbortController` timeout.
4. The response is checked by the validation layer before it reaches the UI.
5. UI components create elements through safe DOM helpers.
6. API failures are normalized into readable messages with recovery actions.

</details>

## 🔌 API reference

**Local base URL:** `http://localhost:3000/api`  
**Content type for JSON requests:** `application/json`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/services` | List services; supports search, duration, sorting, and scenario parameters |
| `GET` | `/api/services/:id` | Retrieve one service and its slot information |
| `GET` | `/api/bookings` | Retrieve bookings created during the current server session |
| `POST` | `/api/bookings` | Validate and create a booking in the in-memory store |

### Query parameters

For `GET /api/services`:

| Parameter | Accepted values / behavior |
| --- | --- |
| `q` | Case-insensitive search text (maximum 80 characters) |
| `duration` | `all`, `short`, `standard`, or `extended` |
| `sort` | `default`, `price_asc`, `price_desc`, or `duration_asc` |
| `scenario` | `normal`, `empty`, or `error` |

The `scenario` parameter is also available on the booking routes for QA simulation.

### Example: fetch services

```bash
curl "http://localhost:3000/api/services?q=design&sort=price_asc"
```

### Example: create a booking

```bash
curl -X POST "http://localhost:3000/api/bookings" \
  -H "Content-Type: application/json" \
  -d '{
    "service_id": "SVC-101",
    "customer_name": "Example Customer",
    "customer_email": "customer@example.com",
    "selected_slot": "2026-12-28T10:00:00+05:00",
    "notes": "Please confirm the session details."
  }'
```

### Response and error behavior

| Status | Meaning |
| --- | --- |
| `200` | Successful read or empty scenario response |
| `201` | Booking created |
| `400` | Invalid input, malformed service ID, or unavailable slot |
| `404` | Service or route not found |
| `405` | Unsupported HTTP method |
| `409` | The selected service slot has already been booked |
| `415` | Request content type is not JSON |
| `503` | Simulated API failure scenario |

For full request/response examples, see [API-DOCUMENTATION.md](./API-DOCUMENTATION.md).

## 💻 Getting started

### Requirements

- Node.js **22 or later**
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Muhammad-Abdullah123/Booking-Services-Mock-API.git
cd Booking-Services-Mock-API
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the development server

```bash
npm run dev
```

Open **http://localhost:3000** in your browser.

### 4. Run quality checks

```bash
npm test
npm run lint
npm run build
```

<details>
<summary><strong>Available npm scripts</strong></summary>

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Express API with the Vite development middleware |
| `npm start` | Start the local server |
| `npm test` | Run automated unit tests |
| `npm run lint` | Run TypeScript checks (`tsc --noEmit`) |
| `npm run build` | Create the frontend production build |
| `npm run preview` | Build the frontend and start the server in production mode |
| `npm run clean` | Remove generated build output |

</details>

## 🧪 Testing and quality checks

The project uses Node's built-in test runner through `tsx`.

<details>
<summary><strong>Automated test coverage — 11 passing tests</strong></summary>

| Coverage area | Verified behavior |
| --- | --- |
| CSV data | Preserves the expected fields and blank slot values |
| Booking creation | Creates a confirmed booking and reserves its slot |
| Validation | Rejects missing or invalid booking details |
| Slot integrity | Rejects unavailable slots and duplicate bookings |
| Service lookup | Handles malformed and unknown service IDs |
| CSV parser | Supports quoted commas, escaped quotes, and multiline fields |
| CSV validation | Rejects malformed quoting, inconsistent columns, and duplicate IDs |
| Date-time validation | Rejects impossible calendar dates and invalid offsets |
| Filtering | Covers search, duration filtering, sorting, and scenario allowlisting |

**Latest recorded CI result:** 11 tests passed, 0 failed; TypeScript checks and the Vite production build succeeded on Node.js 22.24.0.

[View the recorded GitHub Actions run](https://github.com/Muhammad-Abdullah123/Booking-Services-Mock-API/actions/runs/51658680260) · [Read the detailed test report](./TEST-REPORT.md)

</details>

The test report also documents HTTP contract checks and browser validation, including responsive layout, theme persistence, and accessibility checks. These are recorded validation results, not a claim that every possible browser or production environment has been tested.

## 📁 Project structure

```text
.
├── data/
│   └── services.csv
├── server/
│   ├── booking.test.ts
│   └── services.ts
├── src/
│   ├── js/
│   │   ├── api/
│   │   │   ├── bookingsApi.js
│   │   │   ├── httpClient.js
│   │   │   └── servicesApi.js
│   │   ├── ui/
│   │   │   ├── bookingModal.js
│   │   │   ├── components.js
│   │   │   └── dom.js
│   │   ├── config.js
│   │   ├── errorHandler.js
│   │   ├── main.js
│   │   ├── notifications.js
│   │   ├── theme.js
│   │   └── validators.js
│   └── styles/
│       ├── base.css
│       ├── components.css
│       └── tokens.css
├── .github/
│   └── workflows/
│       └── ci.yml
├── index.html
├── server.ts
├── API-DOCUMENTATION.md
├── ASSUMPTIONS.md
├── SECURITY-REVIEW.md
├── TEST-REPORT.md
└── README.md
```

## 🔐 Important implementation notes

- The service CSV contains synthetic practice data.
- Booking records are kept in memory. Restarting the server clears the session's bookings.
- The API routes are proposed local mock endpoints implemented for this project; they are not connected to a production booking provider.
- The project does not currently provide production authentication, role-based authorization, or persistent database storage.
- Do not use real customer or payment information with this mock service.
- Before production use, add persistent storage, authentication and authorization, transactional slot reservation, deployment configuration, and broader integration/security testing.

## 🗺️ Roadmap

- [ ] Add a persistent database and migrations.
- [ ] Add secure authentication and role-based access control.
- [ ] Make slot reservation transactional to prevent race conditions.
- [ ] Add API schema documentation and contract tests.
- [ ] Add broader integration and browser automation coverage.
- [ ] Prepare production deployment and observability.

## 📚 Documentation

| File | Description |
| --- | --- |
| [API-DOCUMENTATION.md](./API-DOCUMENTATION.md) | Endpoint definitions, parameters, payloads, and status codes |
| [TEST-REPORT.md](./TEST-REPORT.md) | Recorded unit, HTTP, and browser test results |
| [SECURITY-REVIEW.md](./SECURITY-REVIEW.md) | Security review and implemented safeguards |
| [ASSUMPTIONS.md](./ASSUMPTIONS.md) | Dataset assumptions, provenance, and project limitations |

---

<div align="center">

**Built as a hands-on exercise in frontend architecture, REST API integration, validation, accessibility, and testing.**

[Back to top](#northstar-studio)

</div>
