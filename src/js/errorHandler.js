/**
 * Centralized API and runtime error normalization.
 * Produces clean, user-friendly messages without exposing internal stack traces.
 */

export class ApiError extends Error {
  constructor({ message, status = 0, code = 'UNKNOWN_ERROR', fieldErrors = {} }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function normalizeError(error) {
  if (error instanceof ApiError) {
    return {
      message: error.message || 'The request could not be completed.',
      status: error.status,
      code: error.code,
      fieldErrors: error.fieldErrors || {},
    };
  }

  if (error && error.name === 'AbortError') {
    return {
      message: 'The request timed out. Please try again.',
      status: 0,
      code: 'TIMEOUT',
      fieldErrors: {},
    };
  }

  if (error instanceof TypeError) {
    return {
      message: 'Unable to reach the mock API server. Confirm the server is running and retry.',
      status: 0,
      code: 'NETWORK_ERROR',
      fieldErrors: {},
    };
  }

  return {
    message:
      error && typeof error.message === 'string' && error.message.length < 180
        ? error.message
        : 'Something went wrong while communicating with the server.',
    status: 0,
    code: 'CLIENT_ERROR',
    fieldErrors: {},
  };
}
