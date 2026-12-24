<!--
  Northstar Studio — Booking Services Mock API
  Documentation maintained in Markdown for GitHub rendering.
-->

<div align="center">

# Northstar Studio
### Service Booking Platform · Mock REST API

A responsive service-booking experience powered by a locally implemented REST API, built with semantic HTML, modern CSS, Vanilla JavaScript, and Express.

[![HTML5](https://img.shields.io/badge/HTML5-semantic-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-modern-1572B6?logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?logo=javascript&logoColor=222)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Node.js](https://img.shields.io/badge/Node.js-runtime-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-mock_API-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![License](https://img.shields.io/badge/License-not_specified-lightgrey)](#)

**[Explore the API](#-api-overview) · [Run locally](#-getting-started) · [Project structure](#-project-structure) · [Documentation](#-documentation)**

</div>

---

## ✨ Project at a glance

Northstar Studio is a responsive consulting and digital-studio booking platform created for **Web Development Internship — Task 03: Integrate Mock API**.

The application loads service data from a local Express REST API, lets visitors explore services and available time slots, and submits bookings through validated API requests. The frontend uses **pure HTML5, CSS3, and modular Vanilla ES6+ JavaScript**—no React, Angular, or Vue.

> **API scope:** The routes in this repository are locally implemented practice endpoints. They are not connected to a third-party production booking provider.

## 📚 Table of contents

<details open>
<summary><strong>Browse project documentation</strong></summary>

- [Features](#-features)
- [Technology stack](#-technology-stack)
- [Architecture and request flow](#-architecture-and-request-flow)
- [API overview](#-api-overview)
- [Getting started](#-getting-started)
- [Available scripts](#-available-scripts)
- [API testing scenarios](#-api-testing-scenarios)
- [Project structure](#-project-structure)
- [Security and reliability](#-security-and-reliability)
- [Testing and quality checks](#-testing-and-quality-checks)
- [Data and limitations](#-data-and-limitations)
- [Documentation](#-documentation)
- [Development workflow](#-development-workflow)
- [Contributing](#-contributing)
- [Author](#-author)

</details>

## 🚀 Features

### Booking experience
- Responsive studio homepage with clear typography and accessible navigation.
- Live service listing fetched from `GET /api/services`.
- Search, duration filtering, and sorting for service discovery.
- Service detail dialog with deliverables and available time-slot selection.
- Booking form with client- and server-side validation.
- Booking confirmation receipt and simulated booking history.
- Duplicate time-slot conflict handling with HTTP `409`.

### API and developer experience
- Local Express mock REST API with structured JSON responses.
- Reusable API client built with `fetch()`, `async/await`, and `AbortController` timeout handling.
- Centralized API error handling and response validation.
- API Mode selector: **Normal**, **Empty**, and **Simulate Error**.
- Read-only REST Endpoint Inspector for exploring requests and responses.
- Automated Node.js tests for core service and booking logic.

### UI, accessibility, and resilience
- Light and dark themes with system preference detection.
- Theme preference persisted using `localStorage`.
- Semantic HTML, visible focus indicators, and reduced-motion support.
- Screen-reader-friendly live notifications.
- Safe dynamic rendering through DOM APIs and `textContent`.

## 🧰 Technology stack

| Technology | Purpose |
|---|---|
| HTML5 | Semantic application structure |
| CSS3 | Responsive layouts, design tokens, and themes |
| Vanilla JavaScript (ES6+) | UI logic, modules, and API integration |
| Node.js | JavaScript runtime |
| Express | Local mock REST API and server |
| Vite | Frontend development/build tooling |
| CSV | Local synthetic service dataset |
| Node.js Test Runner | Automated unit tests |
| GitHub Actions | Continuous integration checks |

## 🏗️ Architecture and request flow

The project separates UI rendering, API communication, validation, and server-side business logic to keep the code easier to maintain.

```mermaid
flowchart TD
    A[User interaction] --> B[main.js / bookingModal.js]
    B --> C[Domain API modules]
    C --> D[httpClient.js]
    D --> E[Express REST API]
    E --> F[Service CSV and booking store]
    E --> D
    D --> G[Response validation]
    G --> H[UI components and safe DOM]
    H --> I[Updated interface / receipt]
```

### Request lifecycle

1. A visitor loads the service list, applies a filter, opens a service, or submits a booking.
2. The application controller calls `servicesApi.js` or `bookingsApi.js`.
3. The shared HTTP client sends the request with `fetch()`, `async/await`, and timeout handling.
4. The Express server validates the request and reads service data or updates its in-memory booking store.
5. The client validates the response before updating the interface.
6. Errors are normalized into clear messages and displayed through the notification system.

## 🔌 API overview

**Local base URL:** `http://localhost:3000/api`

**Content type:** `application/json`

| Method | Endpoint | Description |
|:---:|---|---|
| `GET` | `/api/services` | Retrieve services; supports search, filtering, sorting, and test scenarios |
| `GET` | `/api/services/:id` | Retrieve details and slot availability for one service |
| `GET` | `/api/bookings` | Retrieve bookings created during the current server session |
| `POST` | `/api/bookings` | Validate and create a simulated booking |

### Example requests

Retrieve services:

```bash
curl http://localhost:3000/api/services
```

Retrieve a service by ID:

```bash
curl http://localhost:3000/api/services/SVC-101
```

Retrieve booking history:

```bash
curl http://localhost:3000/api/bookings
```

Create a booking:

```bash
curl -X POST http://localhost:3000/api/bookings \
  -H "Content-Type: application/json" \
  -d '{
    "service_id": "SVC-101",
    "customer_name": "Example Customer",
    "customer_email": "customer@example.com",
    "selected_slot": "2026-12-28T10:00:00+05:00",
    "notes": ""
  }'
```

### Supported response codes

| Status | Meaning |
|:---:|---|
| `200` | Request successful |
| `201` | Booking created |
| `400` | Invalid request or validation failure |
| `404` | Resource or service not found |
| `405` | HTTP method not allowed |
| `409` | Requested slot conflicts with an existing booking |
| `415` | Unsupported content type |
| `503` | Simulated service unavailable |

For query parameters, request/response examples, validation rules, and endpoint-specific behavior, see **[API-DOCUMENTATION.md](./API-DOCUMENTATION.md)**.

## ⚙️ Getting started

Follow these steps to run the project on your local machine.

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/) (use a current LTS release)
- npm (included with Node.js)
- [Git](https://git-scm.com/)

Check your environment:

```bash
node --version
npm --version
git --version
```

### 1. Clone the repository

```bash
git clone https://github.com/Muhammad-Abdullah123/Booking-Services-Mock-API.git
cd Booking-Services-Mock-API
```

### 2. Install dependencies

```bash
npm install
```

### 3. Run automated tests

```bash
npm test
```

### 4. Start the application

```bash
npm run dev
```

Open **http://localhost:3000** in your browser.

### 5. Create a production build

```bash
npm run build
```

> Keep the development server running while using the local application. The mock API and frontend are served by the local project server.

## 📜 Available scripts

| Command | Purpose |
|---|---|
| `npm install` | Install project dependencies |
| `npm run dev` | Start the local API and frontend |
| `npm test` | Run automated Node.js tests |
| `npm run build` | Build the frontend for production |

## 🧪 API testing scenarios

Use the in-app **API Mode** selector or the `scenario` query parameter to explore different API states.

| Scenario | Example | Expected behavior |
|---|---|---|
| Normal | `/api/services?scenario=normal` | Returns available service data |
| Empty | `/api/services?scenario=empty` | Returns an empty service list |
| Error | `/api/services?scenario=error` | Simulates a `503` response |

Useful checks:
- Load the service list and inspect the network request.
- Search, filter, and sort the returned services.
- Open a service and inspect its detail request.
- Submit valid and invalid booking data.
- Try booking an already-booked slot to observe conflict handling.
- Switch to Empty and Error modes to review loading, empty, and error states.

## 📁 Project structure

```text
Booking-Services-Mock-API/
├── data/
│   └── services.csv
├── server/
│   ├── services.ts
│   └── booking.test.ts
├── src/
│   ├── js/
│   │   ├── api/
│   │   │   ├── httpClient.js
│   │   │   ├── servicesApi.js
│   │   │   └── bookingsApi.js
│   │   ├── ui/
│   │   │   ├── dom.js
│   │   │   ├── components.js
│   │   │   └── bookingModal.js
│   │   ├── config.js
│   │   ├── validators.js
│   │   ├── errorHandler.js
│   │   ├── theme.js
│   │   ├── notifications.js
│   │   └── main.js
│   └── styles/
│       ├── tokens.css
│       ├── base.css
│       └── components.css
├── index.html
├── server.ts
├── API-DOCUMENTATION.md
├── SECURITY-REVIEW.md
├── ASSUMPTIONS.md
├── TEST-REPORT.md
└── README.md
```

<details>
<summary><strong>What the main modules do</strong></summary>

| Module | Responsibility |
|---|---|
| `server.ts` | Express API and frontend server |
| `server/services.ts` | CSV parsing, schedule logic, validation, and booking store |
| `server/booking.test.ts` | Unit tests for core service and booking logic |
| `src/js/api/httpClient.js` | Shared HTTP client, timeout, and JSON handling |
| `src/js/api/servicesApi.js` | Service API functions |
| `src/js/api/bookingsApi.js` | Booking API functions |
| `src/js/validators.js` | Form and API response validation |
| `src/js/errorHandler.js` | Centralized error normalization |
| `src/js/ui/dom.js` | Safe DOM element creation |
| `src/js/ui/components.js` | Reusable UI components |
| `src/js/ui/bookingModal.js` | Service details, slot selection, form, and receipt |
| `src/js/theme.js` | Theme switching and persistence |
| `src/js/main.js` | Application state and event coordination |

</details>

## 🔐 Security and reliability

The project includes practical safeguards for a mock booking workflow:

- **Safe rendering:** dynamic text is rendered with `textContent`, rather than injecting untrusted HTML.
- **Input validation:** booking fields, service identifiers, and selected slots are validated.
- **Conflict checks:** duplicate bookings for the same service and slot are rejected.
- **Content-type checks:** booking creation expects JSON.
- **Timeout handling:** the shared HTTP client uses `AbortController`.
- **Data integrity:** malformed CSV data and invalid or duplicate service records are rejected during validation.
- **Accessible feedback:** errors and status updates are communicated through the notification interface.

> This is an educational mock API, not a production booking service. It does not provide production authentication, persistent database storage, payment processing, or deployment-grade operational controls.

## ✅ Testing and quality checks

Run the test suite:

```bash
npm test
```

Create the production frontend bundle:

```bash
npm run build
```

The project workflow also includes TypeScript checks, HTTP contract checks, and browser-level validation as documented in the repository's test report.

See **[TEST-REPORT.md](./TEST-REPORT.md)** for the recorded validation details.

## 🗂️ Data and limitations

- Service records are loaded from `data/services.csv`.
- The dataset is synthetic and intended for development and demonstration.
- Booking records are held in memory for the current server process.
- Restarting the server clears the simulated booking history.
- Date-time values use ISO 8601 with a `+05:00` offset for PKT examples.
- Prices are represented as whole-number PKR amounts in this mock project.
- The API is local to this repository and is not an external production API.

Additional implementation assumptions are listed in **[ASSUMPTIONS.md](./ASSUMPTIONS.md)**.

## 📖 Documentation

| Document | What you'll find |
|---|---|
| [API-DOCUMENTATION.md](./API-DOCUMENTATION.md) | Endpoint contracts, parameters, examples, and status codes |
| [SECURITY-REVIEW.md](./SECURITY-REVIEW.md) | Threat model and security controls |
| [ASSUMPTIONS.md](./ASSUMPTIONS.md) | Dataset details, assumptions, and limitations |
| [TEST-REPORT.md](./TEST-REPORT.md) | Recorded test and validation results |

## 🔄 Development workflow

The project was developed through a structured workflow:

1. Inspect the starter workspace and identify requirements.
2. Record assumptions and review security considerations.
3. Prepare the synthetic CSV dataset and core service logic.
4. Implement the Express mock REST API and automated tests.
5. Integrate the frontend through reusable API modules.
6. Build responsive UI states, booking interactions, and theme support.
7. Validate API behavior, tests, and browser experience.
8. Document the architecture, endpoints, assumptions, and test evidence.

## 🤝 Contributing

Contributions and constructive feedback are welcome.

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-improvement`.
3. Make focused changes and add or update tests where appropriate.
4. Run `npm test` and `npm run build`.
5. Commit your work: `git commit -m "feat: describe your improvement"`.
6. Push your branch and open a Pull Request.

Please include a clear description of the change and steps to reproduce or verify it.

## 👨‍💻 Author

**Muhammad Abdullah**  
Web Designer & Frontend Developer

- GitHub: [@Muhammad-Abdullah123](https://github.com/Muhammad-Abdullah123)
- Repository: [Booking-Services-Mock-API](https://github.com/Muhammad-Abdullah123/Booking-Services-Mock-API)

---

<div align="center">

**Built with care, clean code, and a focus on practical API integration.**

⭐ If this project helps you learn about frontend-to-API integration, consider giving the repository a star.

</div>
