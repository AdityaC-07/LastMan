export function errorHandler(error, _req, res, _next) {
  const status = error.status ?? (error.code === 11000 ? 409 : 500);
  res.status(status).json({ error: status === 500 ? 'Internal server error' : error.message, ...(error.details ? { details: error.details } : {}) });
}
