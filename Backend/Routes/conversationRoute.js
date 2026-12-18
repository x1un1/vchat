const express = require("express");

const Conversation = require(
  "../Models/Conversation",
);

const User = require(
  "../Models/User",
);

const requireAuth = require(
  "../Middleware/requireAuth",
);

const {
  validateConversationCreate,
} = require(
  "../Middleware/validators",
);

const {
  conversationCreateLimiter,
} = require(
  "../Middleware/rateLimits",
);

const {
  sendError,
} = require(
  "../Utils/errors",
);

const router =
  express.Router();

router.use(requireAuth);

const populateConversation =
  async (conversation) => {
    await conversation.populate(
      [
        {
          path:
            "participants",

          select:
            "username avatar status",
        },

        {
          path:
            "lastMessage.sender",

          select:
            "username avatar",
        },
      ],
    );

    return conversation;
  };

router.get(
  "/",
  async (
    req,
    res,
    next,
  ) => {
    try {
      const conversations =
        await Conversation.find({
          participants:
            req.auth.userId,
        })
          .populate(
            "participants",
            "username avatar status",
          )
          .populate(
            "lastMessage.sender",
            "username avatar",
          )
          .sort({
            lastActivityAt: -1,
            _id: -1,
          });

      return res
        .status(200)
        .json(
          conversations,
        );
    } catch (error) {
      return next(error);
    }
  },
);

router.post(
  "/",
  conversationCreateLimiter,
  validateConversationCreate,
  async (
    req,
    res,
    next,
  ) => {
    try {
      const {
        participantId,
      } = req.body;

      const participant =
        await User.findById(
          participantId,
        ).select("_id");

      if (!participant) {
        return sendError(
          res,
          404,
          "USER_NOT_FOUND",
          "Participant not found",
        );
      }

      const directKey =
        Conversation.buildDirectKey(
          req.auth.userId,
          participantId,
        );

      let conversation =
        await Conversation.findOne({
          directKey,
        });

      let created = false;

      if (!conversation) {
        try {
          conversation =
            await Conversation.create(
              {
                participants: [
                  req.auth
                    .userId,

                  participantId,
                ],
              },
            );

          created = true;
        } catch (error) {
          if (
            error?.code !==
            11000
          ) {
            throw error;
          }

          conversation =
            await Conversation.findOne(
              {
                directKey,
              },
            );
        }
      }

      if (!conversation) {
        throw new Error(
          "Failed to create conversation",
        );
      }

      await populateConversation(
        conversation,
      );

      return res
        .status(
          created
            ? 201
            : 200,
        )
        .json(
          conversation,
        );
    } catch (error) {
      return next(error);
    }
  },
);

module.exports = router;
