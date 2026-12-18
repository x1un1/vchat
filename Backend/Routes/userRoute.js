const express = require("express");

const {
  search,
} = require(
  "../Controllers/userController",
);

const requireAuth = require(
  "../Middleware/requireAuth",
);

const {
  validateSearch,
} = require(
  "../Middleware/validators",
);

const {
  searchLimiter,
} = require(
  "../Middleware/rateLimits",
);

const router =
  express.Router();

router.use(requireAuth);

router.get(
  "/search",
  searchLimiter,
  validateSearch,
  search,
);

module.exports = router;
