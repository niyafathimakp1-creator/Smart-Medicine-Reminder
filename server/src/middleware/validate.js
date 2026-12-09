import { ApiError } from '../utils/ApiError.js';

const sourceFor = (req, part) => {
  switch (part) {
    case 'query':
      return req.query;
    case 'body':
    default:
      return req.body;
  }
};

/**
 * Validate a request section against a Zod schema.
 * Replaces the section with the parsed/sanitized value so controllers only
 * ever see validated data (no extra keys, correct types).
 */
export function validate(schema, part = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(sourceFor(req, part));
    if (!result.success) {
      const fieldErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path.length ? issue.path.join('.') : 'form';
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      return next(ApiError.unprocessable('Please check the highlighted fields and try again.', fieldErrors));
    }
    if (part === 'query') {
      // Express 4 exposes req.query as a getter on newer versions; assign a
      // parsed copy in a way that works across minor versions.
      Object.defineProperty(req, 'query', { value: result.data, writable: true, configurable: true });
    } else {
      req.body = result.data;
    }
    return next();
  };
}
