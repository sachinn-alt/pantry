import { AppError } from '../utils/AppError.js';

/**
 * Validates params, query, and body against Zod schemas and writes parsed data to req.validated.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    try {
      const validated = {};

      if (schemas.params) validated.params = schemas.params.parse(req.params);
      if (schemas.query) validated.query = schemas.query.parse(req.query);
      if (schemas.body) validated.body = schemas.body.parse(req.body);

      req.validated = {
        ...(req.validated ?? {}),
        ...validated,
      };
      next();
    } catch (error) {
      if (error?.name === 'ZodError') {
        const details = error.errors.map((issue) => ({
          field: issue.path.join('.') || 'request',
          message: issue.message,
        }));
        return next(new AppError('Request validation failed', 400, 'VALIDATION_ERROR', details));
      }
      return next(error);
    }
  };
}
