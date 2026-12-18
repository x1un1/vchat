const {
  rateLimit,
} = require(
  "express-rate-limit",
);

const {
  sendError,
} = require("../Utils/errors");

const createLimiter = ({
  windowMs,
  limit,
  code,
  message,
  skipSuccessfulRequests = false,
}) =>
  rateLimit({
    windowMs,
    limit,

    standardHeaders:
      "draft-8",

    legacyHeaders: false,

    skipSuccessfulRequests,

    handler: (
      req,
      res,
      next,
      options,
    ) =>
      sendError(
        res,
        options.statusCode,
        code,
        message,
      ),
  });

const generalApiLimiter =
  createLimiter({
    windowMs:
      15 * 60 * 1000,

    limit: 1000,

    code:
      "API_RATE_LIMITED",

    message:
      "Too many API requests. Please try again later.",
  });

const authLimiter =
  createLimiter({
    windowMs:
      15 * 60 * 1000,

    limit: 20,

    code:
      "AUTH_RATE_LIMITED",

    message:
      "Too many failed authentication attempts. Please try again later.",

    skipSuccessfulRequests:
      true,
  });

const searchLimiter =
  createLimiter({
    windowMs:
      60 * 1000,

    limit: 120,

    code:
      "SEARCH_RATE_LIMITED",

    message:
      "Too many search requests. Please slow down.",
  });

const conversationCreateLimiter =
  createLimiter({
    windowMs:
      10 * 60 * 1000,

    limit: 60,

    code:
      "CONVERSATION_RATE_LIMITED",

    message:
      "Too many conversation creation requests.",
  });

const messageWriteLimiter =
  createLimiter({
    windowMs:
      60 * 1000,

    limit: 240,

    code:
      "MESSAGE_RATE_LIMITED",

    message:
      "You are sending messages too quickly.",
  });

const messageDeleteLimiter =
  createLimiter({
    windowMs:
      60 * 1000,

    limit: 60,

    code:
      "DELETE_RATE_LIMITED",

    message:
      "Too many message deletion requests.",
  });

module.exports = {
  generalApiLimiter,
  authLimiter,
  searchLimiter,
  conversationCreateLimiter,
  messageWriteLimiter,
  messageDeleteLimiter,
};
