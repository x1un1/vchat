const mongoose = require("mongoose");

const {
  getTabIdFromRequest,
  getTokenName,
  verifyAuthToken,
  clearAuthCookie,
} = require("../Utils/authToken");

const { sendError } = require("../Utils/errors");

const requireAuth = (req, res, next) => {
  const tabId = getTabIdFromRequest(req);

  if (tabId === undefined) {
    return sendError(
      res,
      400,
      "INVALID_TAB_SESSION",
      "Invalid browser tab session",
    );
  }

  const tokenName = getTokenName(tabId);

  const token = req.cookies?.[tokenName];

  if (!token) {
    return sendError(res, 401, "AUTH_REQUIRED", "Authentication required");
  }

  try {
    const payload = verifyAuthToken(token);

    if (!payload?.sub || !mongoose.isValidObjectId(payload.sub)) {
      clearAuthCookie(res, tabId);

      return sendError(
        res,
        401,
        "INVALID_SESSION",
        "Invalid authentication session",
      );
    }

    req.auth = {
      userId: payload.sub.toString(),

      tabId,
    };

    return next();
  } catch {
    clearAuthCookie(res, tabId);

    return sendError(
      res,
      401,
      "INVALID_SESSION",
      "Invalid or expired authentication session",
    );
  }
};

module.exports = requireAuth;
