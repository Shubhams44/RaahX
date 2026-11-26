import { ZodError } from 'zod';
import ApiError from '../utils/ApiError.js';

/**
 * Validates req.body (default) or { body, query, params } against a Zod schema.
 */
const validateRequest = (schema, target = 'body') => (req, _res, next) => {
  try {
    if (target === 'all') {
      const parsed = schema.parse({
        body: req.body,
        query: req.query,
        params: req.params
      });
      if (parsed.body) req.body = parsed.body;
      if (parsed.query) req.query = parsed.query;
      if (parsed.params) req.params = parsed.params;
    } else {
      req[target] = schema.parse(req[target]);
    }
    next();
  } catch (error) {
    if (error instanceof ZodError) {
      const formattedErrors = error.issues.map((issue) => ({
        field: issue.path.join('.') || target,
        message: issue.message
      }));
      return next(new ApiError(400, 'Validation failed', formattedErrors));
    }
    return next(error);
  }
};

export default validateRequest;

