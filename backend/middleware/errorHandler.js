function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400 && 'body' in err)) {
    return res.status(400).json({ success: false, message: 'Malformed JSON request body' });
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: errors.join(', '), errors });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    const message = field === 'email' ? 'Email already registered' : `Duplicate value for ${field}`;
    return res.status(409).json({ success: false, message });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid identifier format' });
  }

  console.error('Unhandled error:', err.message);
  return res.status(500).json({ success: false, message: 'Internal server error' });
}

module.exports = errorHandler;
