/**
 * Custom error classes for structured error handling
 * All errors extend CarrierError for consistent error handling across the service
 */

export class CarrierError extends Error {
  public readonly code: string;
  public readonly statusCode?: number;
  public readonly carrier?: string;
  public readonly originalError?: any;

  constructor(
    message: string,
    code: string,
    statusCode?: number,
    carrier?: string,
    originalError?: any
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.carrier = carrier;
    this.originalError = originalError;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      statusCode: this.statusCode,
      carrier: this.carrier,
    };
  }
}

export class AuthenticationError extends CarrierError {
  constructor(message: string, carrier?: string, originalError?: any) {
    super(message, 'AUTHENTICATION_ERROR', 401, carrier, originalError);
  }
}

export class ValidationError extends CarrierError {
  public readonly validationErrors?: any[];

  constructor(message: string, validationErrors?: any[], originalError?: any) {
    super(message, 'VALIDATION_ERROR', 400, undefined, originalError);
    this.validationErrors = validationErrors;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      validationErrors: this.validationErrors,
    };
  }
}

export class RateLimitError extends CarrierError {
  public readonly retryAfter?: number;

  constructor(
    message: string,
    carrier?: string,
    retryAfter?: number,
    originalError?: any
  ) {
    super(message, 'RATE_LIMIT_ERROR', 429, carrier, originalError);
    this.retryAfter = retryAfter;
  }

  toJSON() {
    return {
      ...super.toJSON(),
      retryAfter: this.retryAfter,
    };
  }
}

export class NetworkError extends CarrierError {
  constructor(message: string, carrier?: string, originalError?: any) {
    super(message, 'NETWORK_ERROR', 503, carrier, originalError);
  }
}

export class TimeoutError extends CarrierError {
  constructor(message: string, carrier?: string, originalError?: any) {
    super(message, 'TIMEOUT_ERROR', 408, carrier, originalError);
  }
}

export class MalformedResponseError extends CarrierError {
  constructor(message: string, carrier?: string, originalError?: any) {
    super(message, 'MALFORMED_RESPONSE_ERROR', 502, carrier, originalError);
  }
}

export class CarrierAPIError extends CarrierError {
  constructor(
    message: string,
    statusCode: number,
    carrier?: string,
    originalError?: any
  ) {
    super(message, 'CARRIER_API_ERROR', statusCode, carrier, originalError);
  }
}

export class ConfigurationError extends CarrierError {
  constructor(message: string, originalError?: any) {
    super(message, 'CONFIGURATION_ERROR', 500, undefined, originalError);
  }
}
