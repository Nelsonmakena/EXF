export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  console.error("ERROR:", {
    message: err.message,
    code: err.code,
    stack: err.stack,
  });

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message;

  // PostgreSQL error handling
  if (err.code === "23505") {
    statusCode = 409;
    message = "A record with this information already exists";
  }

  if (err.code === "23503") {
    statusCode = 409;
    message = "This record is referenced by another record";
  }

  // Never expose unexpected server errors
  if (statusCode >= 500) {
    message = "Internal server error";
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}
