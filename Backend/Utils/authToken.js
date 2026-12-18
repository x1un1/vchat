const jwt = require("jsonwebtoken");

const TOKEN_NAME = "token";

const TAB_HEADER = "x-vchat-tab";

const TAB_ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

const TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

const createAuthToken = (userId) =>
  jwt.sign(
    {
      sub: userId.toString(),
    },

    process.env.JWT_SECRET,

    {
      expiresIn: "7d",
    },
  );

const normalizeTabId = (value) => {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value !== "string" || !TAB_ID_PATTERN.test(value)) {
    return undefined;
  }

  return value;
};

const getTabIdFromRequest = (req) => normalizeTabId(req.get(TAB_HEADER));

const getTokenName = (tabId) => {
  /*
   * No tab header keeps compatibility
   * with curl/tests using the original
   * single token cookie.
   */
  if (!tabId) {
    return TOKEN_NAME;
  }

  return `${TOKEN_NAME}_${tabId}`;
};

const cookieOptions = () => ({
  httpOnly: true,

  secure: process.env.NODE_ENV === "production",

  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",

  path: "/",
});

const setAuthCookie = (res, token, tabId = null) => {
  res.cookie(getTokenName(tabId), token, {
    ...cookieOptions(),
    maxAge: TOKEN_MAX_AGE,
  });
};

const clearAuthCookie = (res, tabId = null) => {
  res.clearCookie(getTokenName(tabId), cookieOptions());
};

const verifyAuthToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

module.exports = {
  TOKEN_NAME,
  TAB_HEADER,

  createAuthToken,
  verifyAuthToken,

  normalizeTabId,
  getTabIdFromRequest,
  getTokenName,

  setAuthCookie,
  clearAuthCookie,
};
