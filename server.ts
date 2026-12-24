import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  parseServicesCsv,
  createBookingStore,
  filterAndSortServices,
  validateScenario,
  validateServiceId,
} from './server/services.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION =
  process.env.NODE_ENV === 'production' || process.argv.includes('--production');

// Load synthetic practice dataset once at startup with safe path resolution
const dataDir = path.resolve(process.cwd(), 'data');
const csvPath = path.resolve(dataDir, 'services.csv');
if (!csvPath.startsWith(dataDir + path.sep)) {
  throw new Error('Resolved CSV path is outside data directory.');
}

const rawCsv = fs.readFileSync(csvPath, 'utf8');
const initialServices = parseServicesCsv(rawCsv);
const store = createBookingStore(initialServices);

const app = express();
app.disable('x-powered-by');

// Safe baseline headers compatible with preview iframe embedding
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// Strict JSON body limit for mock API routes
app.use('/api', express.json({ limit: '16kb' }));
app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// Handle malformed JSON payloads cleanly without exposing stack traces
app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (err && typeof err === 'object' && 'status' in err && (err as { status?: number }).status === 400) {
    res.status(400).json({
      error: {
        code: 'MALFORMED_JSON',
        message: 'Request body must be valid JSON.',
      },
    });
    return;
  }
  next(err);
});

/**
 * Proposed Mock Endpoint: GET /api/services
 * Query params: q, duration, sort, scenario (normal | empty | error)
 */
app.get('/api/services', (req: Request, res: Response) => {
  const scenario = validateScenario(req.query.scenario);

  if (scenario === 'error') {
    res.status(503).json({
      error: {
        code: 'SIMULATED_API_ERROR',
        message: 'Simulated server outage: unable to load services right now.',
      },
    });
    return;
  }

  if (scenario === 'empty') {
    res.status(200).json({
      source: 'proposed_mock_api',
      scenario: 'empty',
      count: 0,
      services: [],
    });
    return;
  }

  const allServices = store.getServices();
  const filtered = filterAndSortServices(
    allServices,
    req.query.q,
    req.query.duration,
    req.query.sort
  );

  res.status(200).json({
    source: 'proposed_mock_api',
    scenario: 'normal',
    currency: 'PKR',
    count: filtered.length,
    total: allServices.length,
    services: filtered,
  });
});

app.all('/api/services', (_req: Request, res: Response) => {
  res.setHeader('Allow', 'GET');
  res.status(405).json({
    error: {
      code: 'METHOD_NOT_ALLOWED',
      message: 'Only GET is supported on /api/services.',
    },
  });
});

/**
 * Proposed Mock Endpoint: GET /api/services/:id
 */
app.get('/api/services/:id', (req: Request, res: Response) => {
  const scenario = validateScenario(req.query.scenario);
  if (scenario === 'error') {
    res.status(503).json({
      error: {
        code: 'SIMULATED_API_ERROR',
        message: 'Simulated server outage: unable to load service details.',
      },
    });
    return;
  }

  const serviceId = validateServiceId(req.params.id);
  if (!serviceId) {
    res.status(400).json({
      error: {
        code: 'INVALID_SERVICE_ID',
        message: 'Service ID must follow the format SVC-000.',
      },
    });
    return;
  }

  const service = store.getServiceById(serviceId);
  if (!service) {
    res.status(404).json({
      error: {
        code: 'SERVICE_NOT_FOUND',
        message: `No service exists with ID ${serviceId}.`,
      },
    });
    return;
  }

  res.status(200).json({
    source: 'proposed_mock_api',
    currency: 'PKR',
    service,
  });
});

app.all('/api/services/:id', (_req: Request, res: Response) => {
  res.setHeader('Allow', 'GET');
  res.status(405).json({
    error: {
      code: 'METHOD_NOT_ALLOWED',
      message: 'Only GET is supported on /api/services/:id.',
    },
  });
});

/**
 * Proposed Mock Endpoint: GET /api/bookings
 */
app.get('/api/bookings', (req: Request, res: Response) => {
  const scenario = validateScenario(req.query.scenario);

  if (scenario === 'error') {
    res.status(503).json({
      error: {
        code: 'SIMULATED_API_ERROR',
        message: 'Simulated server outage: unable to load booking history.',
      },
    });
    return;
  }

  if (scenario === 'empty') {
    res.status(200).json({
      source: 'proposed_mock_api',
      scenario: 'empty',
      count: 0,
      bookings: [],
    });
    return;
  }

  const bookings = store.getBookings();
  res.status(200).json({
    source: 'proposed_mock_api',
    scenario: 'normal',
    currency: 'PKR',
    count: bookings.length,
    bookings,
  });
});

/**
 * Proposed Mock Endpoint: POST /api/bookings
 */
app.post('/api/bookings', (req: Request, res: Response) => {
  if (!req.is('application/json')) {
    res.status(415).json({
      error: {
        code: 'UNSUPPORTED_MEDIA_TYPE',
        message: 'Content-Type must be application/json.',
      },
    });
    return;
  }

  const scenario = validateScenario(req.query.scenario);
  if (scenario === 'error') {
    res.status(503).json({
      error: {
        code: 'SIMULATED_API_ERROR',
        message: 'Simulated server outage: booking could not be submitted right now.',
      },
    });
    return;
  }

  const result = store.createBooking(req.body);
  if (!result.ok) {
    res.status(result.status).json({
      error: {
        code: result.code,
        message: result.message,
        fieldErrors: result.fieldErrors,
      },
    });
    return;
  }

  res.status(201).json({
    source: 'proposed_mock_api',
    message: 'Booking confirmed.',
    booking: result.booking,
  });
});

app.all('/api/bookings', (_req: Request, res: Response) => {
  res.setHeader('Allow', 'GET, POST');
  res.status(405).json({
    error: {
      code: 'METHOD_NOT_ALLOWED',
      message: 'Only GET and POST are supported on /api/bookings.',
    },
  });
});

// JSON 404 for unknown API paths
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested mock API endpoint does not exist.',
    },
  });
});

// Generic error handler — never leak stack traces or internal file paths
app.use((_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Unable to process the request right now.',
    },
  });
});

async function startServer() {
  if (IS_PRODUCTION) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Northstar Studio mock API & frontend ready on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
