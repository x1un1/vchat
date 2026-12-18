const REQUIRED_ENV = [
  "MONGO_URI",
  "JWT_SECRET",
];

const DEFAULT_ORIGINS = [
  "http://localhost:5173",
  "https://buzz-link-azure.vercel.app",
];

const parseInteger = (
  value,
  fallback,
) => {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number(value);

  if (
    !Number.isInteger(parsed) ||
    parsed < 1
  ) {
    throw new Error(
      `Invalid integer environment value: ${value}`,
    );
  }

  return parsed;
};

const parseTrustProxy = (
  value,
) => {
  if (
    value === undefined ||
    value === "" ||
    value === "0" ||
    value === "false"
  ) {
    return false;
  }

  if (
    value === "true" ||
    value === "1"
  ) {
    return 1;
  }

  const parsed = Number(value);

  if (
    Number.isInteger(parsed) &&
    parsed >= 0
  ) {
    return parsed;
  }

  throw new Error(
    "TRUST_PROXY must be false, true, or a non-negative integer",
  );
};

const loadEnv = () => {
  const missing =
    REQUIRED_ENV.filter(
      (name) =>
        !process.env[name]?.trim(),
    );

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(
        ", ",
      )}`,
    );
  }

  const nodeEnv =
    process.env.NODE_ENV ??
    "development";

  if (
    ![
      "development",
      "test",
      "production",
    ].includes(nodeEnv)
  ) {
    throw new Error(
      `Invalid NODE_ENV: ${nodeEnv}`,
    );
  }

  if (
    nodeEnv === "production" &&
    process.env.JWT_SECRET.length <
      32
  ) {
    throw new Error(
      "JWT_SECRET must contain at least 32 characters in production",
    );
  }

  if (
    nodeEnv !== "production" &&
    process.env.JWT_SECRET.length <
      32
  ) {
    console.warn(
      "Warning: JWT_SECRET should contain at least 32 characters.",
    );
  }

  const origins =
    process.env.CLIENT_ORIGINS
      ?.split(",")
      .map((origin) =>
        origin.trim(),
      )
      .filter(Boolean);

  return {
    nodeEnv,

    port: parseInteger(
      process.env.PORT,
      6001,
    ),

    clientOrigins:
      origins?.length
        ? origins
        : DEFAULT_ORIGINS,

    trustProxy:
      parseTrustProxy(
        process.env.TRUST_PROXY,
      ),
  };
};

module.exports = {
  loadEnv,
};
