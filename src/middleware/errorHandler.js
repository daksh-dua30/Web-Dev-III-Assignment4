/**
 * Handles requests to undefined routes.
 */
function notFoundHandler(req, res) {
  return res.status(404).json({ message: 'Route not found' });
}

/**
 * Centralized Express error handler that returns safe JSON responses without stack traces.
 */
function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON payload' });
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: details.join('; ') });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid ID format' });
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'Field';
    return res.status(409).json({ message: `${duplicateField} already exists` });
  }

  if (err.statusCode && err.statusCode >= 400 && err.statusCode < 500) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  console.error('[error]', err.message);
  return res.status(500).json({ message: 'Internal server error' });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
