const mongoose = require("mongoose");

const {
  sendError,
} = require("../Utils/errors");

const USERNAME_PATTERN =
  /^[A-Za-z0-9_.-]+$/;

const EMAIL_PATTERN =
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validationError = (
  res,
  message,
  details = undefined,
) =>
  sendError(
    res,
    400,
    "VALIDATION_ERROR",
    message,
    details,
  );

const validateRegister = (
  req,
  res,
  next,
) => {
  const username =
    typeof req.body?.username ===
    "string"
      ? req.body.username.trim()
      : "";

  const email =
    typeof req.body?.email ===
    "string"
      ? req.body.email
          .trim()
          .toLowerCase()
      : "";

  const password =
    typeof req.body?.password ===
    "string"
      ? req.body.password
      : "";

  if (
    username.length < 3 ||
    username.length > 32
  ) {
    return validationError(
      res,
      "Username must contain between 3 and 32 characters",
    );
  }

  if (
    !USERNAME_PATTERN.test(
      username,
    )
  ) {
    return validationError(
      res,
      "Username may contain only letters, numbers, dots, underscores, and hyphens",
    );
  }

  if (
    email.length > 254 ||
    !EMAIL_PATTERN.test(email)
  ) {
    return validationError(
      res,
      "A valid email address is required",
    );
  }

  if (
    password.length < 8 ||
    password.length > 128
  ) {
    return validationError(
      res,
      "Password must contain between 8 and 128 characters",
    );
  }

  req.body = {
    username,
    email,
    password,
  };

  return next();
};

const validateLogin = (
  req,
  res,
  next,
) => {
  const email =
    typeof req.body?.email ===
    "string"
      ? req.body.email
          .trim()
          .toLowerCase()
      : "";

  const password =
    typeof req.body?.password ===
    "string"
      ? req.body.password
      : "";

  if (
    !email ||
    !password ||
    email.length > 254
  ) {
    return validationError(
      res,
      "Email and password are required",
    );
  }

  req.body = {
    email,
    password,
  };

  return next();
};

const validateSearch = (
  req,
  res,
  next,
) => {
  const query =
    typeof req.query.q ===
    "string"
      ? req.query.q.trim()
      : "";

  if (
    query.length < 1 ||
    query.length > 50
  ) {
    return validationError(
      res,
      "Search query must contain between 1 and 50 characters",
    );
  }

  if (
    /[\u0000-\u001F\u007F]/.test(
      query,
    )
  ) {
    return validationError(
      res,
      "Search query contains invalid characters",
    );
  }

  req.query.q = query;

  return next();
};

const validateConversationCreate =
  (
    req,
    res,
    next,
  ) => {
    const participantId =
      req.body?.participantId;

    if (
      !mongoose.isValidObjectId(
        participantId,
      )
    ) {
      return validationError(
        res,
        "participantId must be a valid user ID",
      );
    }

    if (
      participantId.toString() ===
      req.auth.userId
    ) {
      return validationError(
        res,
        "You cannot create a direct conversation with yourself",
      );
    }

    req.body = {
      participantId:
        participantId.toString(),
    };

    return next();
  };

const validateMessageHistory =
  (
    req,
    res,
    next,
  ) => {
    if (
      !mongoose.isValidObjectId(
        req.params.conversationId,
      )
    ) {
      return validationError(
        res,
        "conversationId must be valid",
      );
    }

    if (
      req.query.limit !==
      undefined
    ) {
      const limit = Number(
        req.query.limit,
      );

      if (
        !Number.isInteger(
          limit,
        ) ||
        limit < 1
      ) {
        return validationError(
          res,
          "limit must be a positive integer",
        );
      }
    }

    if (
      req.query.before !==
        undefined &&
      (typeof req.query.before !==
        "string" ||
        req.query.before.length >
          512)
    ) {
      return validationError(
        res,
        "Invalid message cursor",
      );
    }

    return next();
  };

const validateMessageCreate =
  (
    req,
    res,
    next,
  ) => {
    const conversationId =
      req.body?.conversationId;

    const content =
      typeof req.body?.content ===
      "string"
        ? req.body.content.trim()
        : "";

    if (
      !mongoose.isValidObjectId(
        conversationId,
      )
    ) {
      return validationError(
        res,
        "conversationId must be valid",
      );
    }

    if (
      content.length < 1 ||
      content.length > 4000
    ) {
      return validationError(
        res,
        "Message must contain between 1 and 4000 characters",
      );
    }

    req.body = {
      conversationId:
        conversationId.toString(),

      content,
    };

    return next();
  };

const validateBulkDelete =
  (
    req,
    res,
    next,
  ) => {
    if (
      !Array.isArray(
        req.body?.messageIds,
      )
    ) {
      return validationError(
        res,
        "messageIds must be an array",
      );
    }

    const messageIds = [
      ...new Set(
        req.body.messageIds.map(
          (id) => String(id),
        ),
      ),
    ];

    if (
      messageIds.length < 1 ||
      messageIds.length > 100
    ) {
      return validationError(
        res,
        "You may delete between 1 and 100 messages at once",
      );
    }

    if (
      messageIds.some(
        (id) =>
          !mongoose.isValidObjectId(
            id,
          ),
      )
    ) {
      return validationError(
        res,
        "One or more message IDs are invalid",
      );
    }

    req.body = {
      messageIds,
    };

    return next();
  };

module.exports = {
  validateRegister,
  validateLogin,
  validateSearch,
  validateConversationCreate,
  validateMessageHistory,
  validateMessageCreate,
  validateBulkDelete,
};
