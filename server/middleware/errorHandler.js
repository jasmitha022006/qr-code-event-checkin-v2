// Catches errors from async controllers so we don't repeat try/catch everywhere
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const notFound = (req, res) => res.status(404).json({ message: `Route ${req.originalUrl} not found` });

const errorHandler = (err, req, res, next) => {
  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0];
    return res.status(409).json({ message: `Duplicate value for field: ${field}` });
  }
  // Mongoose validation error
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  }
  console.error(err.stack);
  res.status(err.statusCode || 500).json({ message: err.message || 'Server error' });
};

module.exports = { asyncHandler, notFound, errorHandler };
