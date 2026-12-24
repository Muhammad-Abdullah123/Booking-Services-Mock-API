/**
 * Shared fetch() HTTP client wrapper using async/await and AbortController timeout.
 * Validates HTTP status codes and safely parses JSON error bodies.
 */

import { APP_CONFIG } from '../config.js';
import { ApiError } from '../errorHandler.js';

export async function requestJson(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), APP_CONFIG.requestTimeoutMs);

  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  try {
    const response = await fetch(`${APP_CONFIG.apiBasePath}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
      const apiErr = data && typeof data === 'object' ? data.error : null;
      throw new ApiError({
        message:
          (apiErr && typeof apiErr.message === 'string' && apiErr.message) ||
          `Request failed with status ${response.status}.`,
        status: response.status,
        code: (apiErr && typeof apiErr.code === 'string' && apiErr.code) || 'HTTP_ERROR',
        fieldErrors:
          apiErr && apiErr.fieldErrors && typeof apiErr.fieldErrors === 'object'
            ? apiErr.fieldErrors
            : {},
      });
    }

    if (!isJson || data === null) {
      throw new ApiError({
        message: 'Server returned an unexpected non-JSON response.',
        status: response.status,
        code: 'INVALID_CONTENT_TYPE',
      });
    }

    return { data, status: response.status };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
