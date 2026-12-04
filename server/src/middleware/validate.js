const ApiError = require('../utils/ApiError');

/**
 * validate({ body, query, params }) runs zod schemas BEFORE the controller.
 * Parsed (cleaned, type-converted, unknown-fields-stripped) values are stored in req.valid,
 * so controllers only ever see data that passed validation.
 * WHY req.valid? In Express 5 req.query is read-only, and keeping the raw input separate
 * makes it obvious which values have been checked.
 */
function validate(schemas) {
  return (req, _res, next) => {
    req.valid = req.valid || {};
    for (const source of ['params', 'query', 'body']) {
      if (!schemas[source]) continue;
      const result = schemas[source].safeParse(req[source] ?? {});
      if (!result.success) {
        const errors = result.error.issues.map((issue) => ({
          field: issue.path.join('.') || source,
          message: issue.message,
        }));
        throw ApiError.badRequest('Please check the highlighted fields', errors);
      }
      req.valid[source] = result.data;
    }
    next();
  };
}

module.exports = validate;
