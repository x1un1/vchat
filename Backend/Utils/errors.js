class ApiError extends Error {
  constructor(
    status,
    code,
    message,
    details = undefined,
  ) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const sendError = (
  res,
  status,
  code,
  message,
  details = undefined,
) => {
  const payload = {
    error: message,
    code,
  };

  if (details !== undefined) {
    payload.details = details;
  }

  return res
    .status(status)
    .json(payload);
};

const notFoundHandler = (
  req,
  res,
) =>
  sendError(
    res,
    404,
    "ROUTE_NOT_FOUND",
    "Route not found",
  );

const errorHandler = (
  error,
  req,
  res,
  next,
) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ApiError) {
    return sendError(
      res,
      error.status,
      error.code,
      error.message,
      error.details,
    );
  }

  if (
    error?.type ===
    "entity.too.large"
  ) {
    return sendError(
      res,
      413,
      "PAYLOAD_TOO_LARGE",
      "Request body is too large",
    );
  }

  if (
    error instanceof SyntaxError &&
    error.status === 400 &&
    "body" in error
  ) {
    return sendError(
      res,
      400,
      "INVALID_JSON",
      "Request body contains invalid JSON",
    );
  }

  if (
    error?.name ===
    "ValidationError"
  ) {
    const details =
      Object.fromEntries(
        Object.entries(
          error.errors ?? {},
        ).map(
          ([field, value]) => [
            field,
            value.message,
          ],
        ),
      );

    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Request validation failed",
      details,
    );
  }

  if (
    error?.name ===
    "CastError"
  ) {
    return sendError(
      res,
      400,
      "INVALID_ID",
      "Invalid identifier",
    );
  }

  if (error?.code === 11000) {
    return sendError(
      res,
      409,
      "CONFLICT",
      "Resource already exists",
    );
  }

  console.error(
    "Unhandled request error:",
    error,
  );

  return sendError(
    res,
    500,
    "INTERNAL_ERROR",
    "Internal server error",
  );
};

module.exports = {
  ApiError,
  sendError,
  notFoundHandler,
  errorHandler,
};
