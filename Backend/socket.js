const { Server } = require("socket.io");

const Conversation = require("./Models/Conversation");

const User = require("./Models/User");

const {
  normalizeTabId,
  getTokenName,
  verifyAuthToken,
} = require("./Utils/authToken");

const { getUserRoom } = require("./Utils/socketRooms");

const onlineUsers = new Map();

const parseCookies = (rawCookie) => {
  const cookies = {};

  if (!rawCookie) {
    return cookies;
  }

  for (const part of rawCookie.split(";")) {
    const separator = part.indexOf("=");

    if (separator === -1) {
      continue;
    }

    const key = part.slice(0, separator).trim();

    const value = part.slice(separator + 1).trim();

    if (!key) {
      continue;
    }

    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
  }

  return cookies;
};

const setUserStatus = async (userId, status) => {
  try {
    await User.updateOne(
      {
        _id: userId,
      },

      {
        $set: {
          status,
        },
      },
    );
  } catch (error) {
    console.error(`Failed to set ${userId} ${status}:`, error);
  }
};

const getSocketSet = (userId) => {
  let socketIds = onlineUsers.get(userId);

  if (!socketIds) {
    socketIds = new Set();

    onlineUsers.set(userId, socketIds);
  }

  return socketIds;
};

const isOnline = (userId) => (onlineUsers.get(userId)?.size ?? 0) > 0;

const allowSocketEvent = (socket, eventName, { limit, windowMs }) => {
  const now = Date.now();

  socket.data.rateBuckets ??= new Map();

  const previous = socket.data.rateBuckets.get(eventName) ?? [];

  const fresh = previous.filter((timestamp) => now - timestamp < windowMs);

  if (fresh.length >= limit) {
    socket.data.rateBuckets.set(eventName, fresh);

    return false;
  }

  fresh.push(now);

  socket.data.rateBuckets.set(eventName, fresh);

  return true;
};

const emitSocketError = (socket, code, message) => {
  socket.emit("socket-error", {
    code,
    error: message,
  });
};

const initializeSocket = (
  server,
  allowedOrigins = ["http://localhost:5173"],
) => {
  const io = new Server(server, {
    cors: {
      origin: allowedOrigins,

      methods: ["GET", "POST"],

      credentials: true,
    },

    maxHttpBufferSize: 64 * 1024,

    allowEIO3: false,
  });

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers.cookie);

      const rawTabId = socket.handshake.auth?.tabId;

      const tabId = normalizeTabId(rawTabId);

      if (rawTabId !== undefined && tabId === undefined) {
        return next(new Error("Invalid browser tab session"));
      }

      const token = cookies[getTokenName(tabId)];
      if (!token) {
        return next(new Error("Authentication required"));
      }

      const payload = verifyAuthToken(token);

      if (!payload?.sub) {
        return next(new Error("Invalid authentication session"));
      }

      const user = await User.findById(payload.sub).select("_id username");

      if (!user) {
        return next(new Error("Invalid authentication session"));
      }

      socket.data.userId = user._id.toString();

      socket.data.username = user.username;

      socket.data.tabId = tabId;

      return next();
    } catch {
      return next(new Error("Invalid authentication session"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId;

    const username = socket.data.username;

    const wasOnline = isOnline(userId);

    getSocketSet(userId).add(socket.id);

    socket.join(getUserRoom(userId));

    if (!wasOnline) {
      void setUserStatus(userId, "online");

      io.emit("user-status-update", {
        userId,
        username,
        status: "online",
      });
    }

    io.emit(
      "online-users",
      [...onlineUsers.entries()]
        .filter(([, socketIds]) => socketIds.size > 0)
        .map(([id]) => id),
    );

    socket.on("check-status", async (payload) => {
      if (
        !allowSocketEvent(socket, "check-status", {
          limit: 30,
          windowMs: 10_000,
        })
      ) {
        emitSocketError(
          socket,
          "SOCKET_RATE_LIMITED",
          "Too many status requests",
        );

        return;
      }

      const conversationId = payload?.conversationId;

      if (typeof conversationId !== "string" || !conversationId) {
        emitSocketError(
          socket,
          "INVALID_SOCKET_PAYLOAD",
          "conversationId is required",
        );

        return;
      }

      try {
        const conversation =
          await Conversation.findById(conversationId).select("participants");

        if (!conversation) {
          emitSocketError(
            socket,
            "CONVERSATION_NOT_FOUND",
            "Conversation not found",
          );

          return;
        }

        const participantIds = conversation.participants.map((participantId) =>
          participantId.toString(),
        );

        if (!participantIds.includes(userId)) {
          emitSocketError(
            socket,
            "CONVERSATION_FORBIDDEN",
            "You are not a participant in this conversation",
          );

          return;
        }

        const peerId = participantIds.find((id) => id !== userId);

        if (!peerId) {
          emitSocketError(
            socket,
            "INVALID_CONVERSATION",
            "Conversation peer could not be determined",
          );

          return;
        }

        const peer = await User.findById(peerId).select("username");

        socket.emit("status-response", {
          conversationId,

          participantId: peerId,

          participantUsername: peer?.username,

          status: isOnline(peerId) ? "online" : "offline",
        });
      } catch (error) {
        console.error("check-status error:", error);

        emitSocketError(
          socket,
          "SOCKET_INTERNAL_ERROR",
          "Unable to check participant status",
        );
      }
    });

    socket.on("disconnect", () => {
      const socketIds = onlineUsers.get(userId);

      if (!socketIds) {
        return;
      }

      socketIds.delete(socket.id);

      if (socketIds.size > 0) {
        return;
      }

      onlineUsers.delete(userId);

      void setUserStatus(userId, "offline");

      io.emit("user-status-update", {
        userId,
        username,
        status: "offline",
      });

      io.emit("online-users", [...onlineUsers.keys()]);
    });
  });

  return io;
};

module.exports = {
  initializeSocket,
  onlineUsers,
};
