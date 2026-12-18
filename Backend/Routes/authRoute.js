const express = require("express");

const {
  register,
  login,
  logout,
  me,
} = require(
  "../Controllers/authController",
);

const requireAuth = require(
  "../Middleware/requireAuth",
);

const {
  validateRegister,
  validateLogin,
} = require(
  "../Middleware/validators",
);

const {
  authLimiter,
} = require(
  "../Middleware/rateLimits",
);

const router =
  express.Router();

router.post(
  "/register",
  authLimiter,
  validateRegister,
  register,
);

router.post(
  "/login",
  authLimiter,
  validateLogin,
  login,
);

router.get(
  "/me",
  requireAuth,
  me,
);

router.post(
  "/logout",
  requireAuth,
  logout,
);

module.exports = router;
