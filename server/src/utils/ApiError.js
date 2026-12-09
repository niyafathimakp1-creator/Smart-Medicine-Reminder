/** Error type that carries an HTTP status code and optional field errors. */
export class ApiError extends Error {
  constructor(statusCode, message, options = {}) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.fieldErrors = options.fieldErrors ?? null;
    this.code = options.code ?? null;
    Error.captureStackTrace?.(this, ApiError);
  }

  static badRequest(message, fieldErrors) {
    return new ApiError(400, message, { fieldErrors });
  }

  static unauthorized(message = 'You are not signed in.') {
    return new ApiError(401, message);
  }

  static forbidden(message = 'You do not have access to this resource.') {
    return new ApiError(403, message);
  }

  static notFound(message = 'Resource not found.') {
    return new ApiError(404, message);
  }

  static conflict(message, fieldErrors) {
    return new ApiError(409, message, { fieldErrors });
  }

  static unprocessable(message, fieldErrors) {
    return new ApiError(422, message, { fieldErrors });
  }
}
