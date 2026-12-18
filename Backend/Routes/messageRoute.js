const express = require("express");
const mongoose = require("mongoose");

const Conversation = require(
  "../Models/Conversation",
);

const Message = require(
  "../Models/Message",
);

const requireAuth = require(
  "../Middleware/requireAuth",
);

const {
  validateMessageHistory,
  validateMessageCreate,
  validateBulkDelete,
} = require(
  "../Middleware/validators",
);

const {
  messageWriteLimiter,
  messageDeleteLimiter,
} = require(
  "../Middleware/rateLimits",
);

const {
  sendError,
} = require(
  "../Utils/errors",
);

const {
  getUserRoom,
} = require(
  "../Utils/socketRooms",
);

const router =
  express.Router();

const DEFAULT_MESSAGE_LIMIT =
  50;

const MAX_MESSAGE_LIMIT =
  100;

router.use(requireAuth);

const getConversationForUser =
  async (
    conversationId,
    userId,
  ) => {
    const conversation =
      await Conversation.findById(
        conversationId,
      );

    if (!conversation) {
      return {
        status: 404,

        code:
          "CONVERSATION_NOT_FOUND",

        error:
          "Conversation not found",
      };
    }

    const isParticipant =
      conversation.participants.some(
        (participantId) =>
          participantId.toString() ===
          userId,
      );

    if (!isParticipant) {
      return {
        status: 403,

        code:
          "CONVERSATION_FORBIDDEN",

        error:
          "You are not a participant in this conversation",
      };
    }

    return {
      conversation,
    };
  };

const parseMessageLimit = (
  value,
) => {
  if (value === undefined) {
    return DEFAULT_MESSAGE_LIMIT;
  }

  const parsed =
    Number(value);

  if (
    !Number.isInteger(
      parsed,
    ) ||
    parsed < 1
  ) {
    return null;
  }

  return Math.min(
    parsed,
    MAX_MESSAGE_LIMIT,
  );
};

const encodeCursor = (
  message,
) =>
  Buffer.from(
    JSON.stringify({
      timestamp:
        message.timestamp.toISOString(),

      id:
        message._id.toString(),
    }),
  ).toString(
    "base64url",
  );

const decodeCursor = (
  cursor,
) => {
  if (
    typeof cursor !==
      "string" ||
    cursor.length > 512
  ) {
    return null;
  }

  try {
    const decoded =
      JSON.parse(
        Buffer.from(
          cursor,
          "base64url",
        ).toString(
          "utf8",
        ),
      );

    const timestamp =
      new Date(
        decoded.timestamp,
      );

    if (
      Number.isNaN(
        timestamp.getTime(),
      ) ||
      !mongoose.isValidObjectId(
        decoded.id,
      )
    ) {
      return null;
    }

    return {
      timestamp,

      id:
        new mongoose.Types.ObjectId(
          decoded.id,
        ),
    };
  } catch {
    return null;
  }
};

router.get(
  "/:conversationId",
  validateMessageHistory,
  async (
    req,
    res,
    next,
  ) => {
    try {
      const result =
        await getConversationForUser(
          req.params
            .conversationId,

          req.auth.userId,
        );

      if (result.error) {
        return sendError(
          res,
          result.status,
          result.code,
          result.error,
        );
      }

      const limit =
        parseMessageLimit(
          req.query.limit,
        );

      if (!limit) {
        return sendError(
          res,
          400,
          "INVALID_LIMIT",
          "limit must be a positive integer",
        );
      }

      let cursor = null;

      if (
        req.query.before
      ) {
        cursor =
          decodeCursor(
            req.query
              .before,
          );

        if (!cursor) {
          return sendError(
            res,
            400,
            "INVALID_CURSOR",
            "Invalid message cursor",
          );
        }
      }

      const filter = {
        conversation:
          result.conversation
            ._id,
      };

      if (cursor) {
        filter.$or = [
          {
            timestamp: {
              $lt:
                cursor.timestamp,
            },
          },

          {
            timestamp:
              cursor.timestamp,

            _id: {
              $lt:
                cursor.id,
            },
          },
        ];
      }

      const rows =
        await Message.find(
          filter,
        )
          .populate(
            "sender",
            "username avatar",
          )
          .sort({
            timestamp: -1,
            _id: -1,
          })
          .limit(
            limit + 1,
          );

      const hasMore =
        rows.length >
        limit;

      const page =
        hasMore
          ? rows.slice(
              0,
              limit,
            )
          : rows;

      const oldestMessage =
        page.at(-1);

      const nextCursor =
        hasMore &&
        oldestMessage
          ? encodeCursor(
              oldestMessage,
            )
          : null;

      page.reverse();

      return res
        .status(200)
        .json({
          messages: page,
          nextCursor,
          hasMore,
        });
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  "/",
  messageWriteLimiter,
  validateMessageCreate,
  async (
    req,
    res,
    next,
  ) => {
    try {
      const {
        conversationId,
        content,
      } = req.body;

      const result =
        await getConversationForUser(
          conversationId,
          req.auth.userId,
        );

      if (result.error) {
        return sendError(
          res,
          result.status,
          result.code,
          result.error,
        );
      }

      const {
        conversation,
      } = result;

      const savedMessage =
        await Message.create({
          conversation:
            conversation._id,

          sender:
            req.auth.userId,

          content,
        });

      await Conversation.updateOne(
        {
          _id:
            conversation._id,

          $or: [
            {
              "lastMessage.timestamp":
                null,
            },

            {
              "lastMessage.timestamp":
                {
                  $lt:
                    savedMessage.timestamp,
                },
            },

            {
              $and: [
                {
                  "lastMessage.timestamp":
                    savedMessage.timestamp,
                },

                {
                  $or: [
                    {
                      "lastMessage.message":
                        null,
                    },

                    {
                      "lastMessage.message":
                        {
                          $lt:
                            savedMessage._id,
                        },
                    },
                  ],
                },
              ],
            },
          ],
        },

        {
          $set: {
            lastMessage: {
              message:
                savedMessage._id,

              content:
                savedMessage.content,

              sender:
                savedMessage.sender,

              timestamp:
                savedMessage.timestamp,
            },

            lastActivityAt:
              savedMessage.timestamp,
          },
        },
      );

      const populatedMessage =
        await Message.findById(
          savedMessage._id,
        ).populate(
          "sender",
          "username avatar",
        );

      const io =
        req.app.get("io");

      if (io) {
        const payload = {
          conversationId:
            conversation._id.toString(),

          message:
            populatedMessage.toObject(),

          lastMessage: {
            message:
              savedMessage._id,

            content:
              savedMessage.content,

            sender:
              populatedMessage.sender,

            timestamp:
              savedMessage.timestamp,
          },
        };

        for (
          const participantId of
          conversation.participants
        ) {
          io.to(
            getUserRoom(
              participantId.toString(),
            ),
          ).emit(
            "message-created",
            payload,
          );
        }
      }

      return res
        .status(201)
        .json(
          populatedMessage,
        );
    } catch (error) {
      return next(error);
    }
  },
);

router.delete(
  "/bulk-delete",
  messageDeleteLimiter,
  validateBulkDelete,
  async (
    req,
    res,
    next,
  ) => {
    try {
      const {
        messageIds,
      } = req.body;

      const messages =
        await Message.find({
          _id: {
            $in:
              messageIds,
          },
        });

      if (
        messages.length !==
        messageIds.length
      ) {
        return sendError(
          res,
          404,
          "MESSAGE_NOT_FOUND",
          "One or more messages were not found",
        );
      }

      const ownsAllMessages =
        messages.every(
          (message) =>
            message.sender.toString() ===
            req.auth.userId,
        );

      if (
        !ownsAllMessages
      ) {
        return sendError(
          res,
          403,
          "MESSAGE_DELETE_FORBIDDEN",
          "You can only delete your own messages",
        );
      }

      const messagesByConversation =
        new Map();

      for (
        const message of
        messages
      ) {
        const conversationId =
          message.conversation.toString();

        const existing =
          messagesByConversation.get(
            conversationId,
          ) ?? [];

        existing.push(
          message,
        );

        messagesByConversation.set(
          conversationId,
          existing,
        );
      }

      const conversationIds = [
        ...messagesByConversation.keys(),
      ];

      const conversations =
        await Conversation.find(
          {
            _id: {
              $in:
                conversationIds,
            },

            participants:
              req.auth.userId,
          },
        ).select(
          "participants lastMessage createdAt",
        );

      if (
        conversations.length !==
        conversationIds.length
      ) {
        return sendError(
          res,
          403,
          "CONVERSATION_FORBIDDEN",
          "You are not authorized to modify one or more conversations",
        );
      }

      const deletionResult =
        await Message.deleteMany(
          {
            _id: {
              $in:
                messageIds,
            },

            sender:
              req.auth.userId,
          },
        );

      await Promise.all(
        conversations.map(
          async (
            conversation,
          ) => {
            const conversationId =
              conversation._id.toString();

            const deletedMessages =
              messagesByConversation.get(
                conversationId,
              ) ?? [];

            const cachedMessageId =
              conversation.lastMessage
                ?.message
                ?.toString();

            let deletedCachedMessage =
              null;

            if (
              cachedMessageId
            ) {
              deletedCachedMessage =
                deletedMessages.find(
                  (
                    message,
                  ) =>
                    message._id.toString() ===
                    cachedMessageId,
                );
            } else {
              deletedCachedMessage =
                deletedMessages.find(
                  (
                    message,
                  ) => {
                    const cachedTimestamp =
                      conversation
                        .lastMessage
                        ?.timestamp;

                    if (
                      !cachedTimestamp
                    ) {
                      return false;
                    }

                    return (
                      message.timestamp.getTime() ===
                        new Date(
                          cachedTimestamp,
                        ).getTime() &&
                      message.content ===
                        conversation
                          .lastMessage
                          ?.content &&
                      message.sender.toString() ===
                        conversation
                          .lastMessage
                          ?.sender
                          ?.toString()
                    );
                  },
                );
            }

            if (
              !deletedCachedMessage
            ) {
              return;
            }

            const latestMessage =
              await Message.findOne(
                {
                  conversation:
                    conversation._id,
                },
              ).sort({
                timestamp: -1,
                _id: -1,
              });

            const compareFilter =
              cachedMessageId
                ? {
                    _id:
                      conversation._id,

                    "lastMessage.message":
                      conversation
                        .lastMessage
                        .message,
                  }
                : {
                    _id:
                      conversation._id,

                    "lastMessage.message":
                      null,

                    "lastMessage.timestamp":
                      conversation
                        .lastMessage
                        .timestamp,

                    "lastMessage.content":
                      conversation
                        .lastMessage
                        .content,

                    "lastMessage.sender":
                      conversation
                        .lastMessage
                        .sender,
                  };

            if (
              latestMessage
            ) {
              await Conversation.updateOne(
                compareFilter,

                {
                  $set: {
                    lastMessage: {
                      message:
                        latestMessage._id,

                      content:
                        latestMessage.content,

                      sender:
                        latestMessage.sender,

                      timestamp:
                        latestMessage.timestamp,
                    },

                    lastActivityAt:
                      latestMessage.timestamp,
                  },
                },
              );

              return;
            }

            await Conversation.updateOne(
              compareFilter,

              {
                $set: {
                  lastMessage: {
                    message:
                      null,

                    content: "",

                    sender:
                      null,

                    timestamp:
                      null,
                  },

                  lastActivityAt:
                    conversation.createdAt,
                },
              },
            );
          },
        ),
      );

      const io =
        req.app.get("io");

      if (io) {
        for (
          const conversation of
          conversations
        ) {
          const conversationId =
            conversation._id.toString();

          const deletedIds =
            (
              messagesByConversation.get(
                conversationId,
              ) ?? []
            ).map(
              (
                message,
              ) =>
                message._id.toString(),
            );

          const payload = {
            conversationId,

            messageIds:
              deletedIds,
          };

          for (
            const participantId of
            conversation.participants
          ) {
            io.to(
              getUserRoom(
                participantId.toString(),
              ),
            ).emit(
              "messages-deleted",
              payload,
            );
          }
        }
      }

      return res
        .status(200)
        .json({
          deletedCount:
            deletionResult.deletedCount,

          affectedConversations:
            conversationIds,
        });
    } catch (error) {
      return next(error);
    }
  },
);

module.exports = router;
