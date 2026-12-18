const {
  createServer,
} = require("http");

const cookieParser = require(
  "cookie-parser",
);

const cors = require("cors");
const express = require("express");
const helmet = require("helmet");

require("dotenv").config();

const {
  loadEnv,
} = require("./Utils/env");

const config = loadEnv();

const connectDB = require(
  "./db",
);

const {
  initializeSocket,
} = require("./socket");

const authRoute = require(
  "./Routes/authRoute",
);

const conversationRoute = require(
  "./Routes/conversationRoute",
);

const messageRoute = require(
  "./Routes/messageRoute",
);

const userRoute = require(
  "./Routes/userRoute",
);

const {
  generalApiLimiter,
} = require(
  "./Middleware/rateLimits",
);

const {
  ApiError,
  notFoundHandler,
  errorHandler,
} = require(
  "./Utils/errors",
);

const app =
  express();

const server =
  createServer(app);

if (
  config.trustProxy !==
  false
) {
  app.set(
    "trust proxy",
    config.trustProxy,
  );
}

app.disable(
  "x-powered-by",
);

const corsOptions = {
  origin(
    origin,
    callback,
  ) {
    if (
      !origin ||
      config.clientOrigins.includes(
        origin,
      )
    ) {
      return callback(
        null,
        true,
      );
    }

    return callback(
      new ApiError(
        403,
        "CORS_DENIED",
        "Origin is not allowed",
      ),
    );
  },

  credentials: true,

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],
};

app.use(
  helmet(),
);

app.use(
  cors(
    corsOptions,
  ),
);

app.use(
  cookieParser(),
);

app.use(
  express.json({
    limit: "16kb",
  }),
);

app.get(
  "/health",
  (
    req,
    res,
  ) => {
    return res
      .status(200)
      .json({
        status: "ok",
      });
  },
);

app.use(
  "/api",
  generalApiLimiter,
);

app.use(
  "/auth",
  authRoute,
);

app.use(
  "/api/user",
  userRoute,
);

app.use(
  "/api/conversation",
  conversationRoute,
);

app.use(
  "/api/messages",
  messageRoute,
);

const io =
  initializeSocket(
    server,
    config.clientOrigins,
  );

app.set(
  "io",
  io,
);

app.use(
  notFoundHandler,
);

app.use(
  errorHandler,
);

const start = async () => {
  await connectDB();

  server.listen(
    config.port,
    () => {
      console.log(
        `VChat backend listening on port ${config.port}`,
      );
    },
  );
};

start().catch(
  (error) => {
    console.error(
      "Failed to start backend:",
      error,
    );

    process.exit(1);
  },
);
