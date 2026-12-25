/**
 * Optional read-only guard for public demo deployments.
 * Enabled only when READ_ONLY_DEMO=true in environment variables.
 */
function readOnlyGuard(req, res, next) {
  if (process.env.READ_ONLY_DEMO === 'true') {
    return res.status(403).json({
      success: false,
      message:
        'Write operations are disabled because this deployment is running in read-only portfolio demo mode.',
    });
  }
  return next();
}

/**
 * Catch-all handler for unknown /api routes.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Centralized Express error handler.
 * Maps Mongoose/Mongo errors to clean HTTP status codes without leaking internal details.
 */
function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body.',
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid student ID format.',
    });
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: details[0] || 'Invalid student input.',
      errors: details,
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A student with this roll number already exists.',
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode >= 500
      ? 'Internal server error. Please try again later.'
      : err.message;

  if (statusCode >= 500) {
    console.error('Server error:', err.message);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  readOnlyGuard,
  notFoundHandler,
  errorHandler,
};
