const ApiError = require('../utils/ApiError');

// Unified error response schema (presentation "Issues Resolved" slide):
// { error: CODE, message, details }. Solver/business failures must surface
// as 4xx, never 500 (SRS BR-03).
module.exports = function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.code, message: err.message, details: err.details });
  }
  console.error(err);
  return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'An unexpected error occurred.', details: {} });
};
