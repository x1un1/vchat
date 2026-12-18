const mongoose = require("mongoose");

const getParticipantId = (participant) => {
  if (!participant) return null;

  return (participant._id ?? participant).toString();
};

const buildDirectKey = (firstParticipant, secondParticipant) => {
  const participantIds = [
    getParticipantId(firstParticipant),
    getParticipantId(secondParticipant),
  ];

  if (participantIds.some((participantId) => !participantId)) {
    throw new Error("Both participant IDs are required");
  }

  return participantIds.sort().join(":");
};

const lastMessageSchema = new mongoose.Schema(
  {
    message: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },

    content: {
      type: String,
      default: "",
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    timestamp: {
      type: Date,
      default: null,
    },
  },
  {
    _id: false,
  },
);

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
      ],

      required: true,

      immutable: true,

      validate: {
        validator(participants) {
          if (!Array.isArray(participants) || participants.length !== 2) {
            return false;
          }

          const participantIds = participants
            .map(getParticipantId)
            .filter(Boolean);

          return (
            participantIds.length === 2 && new Set(participantIds).size === 2
          );
        },

        message:
          "A direct conversation must contain exactly two different participants",
      },
    },

    directKey: {
      type: String,
      required: true,
      immutable: true,
    },

    lastMessage: {
      type: lastMessageSchema,

      default: () => ({
        message: null,
        content: "",
        sender: null,
        timestamp: null,
      }),
    },

    lastActivityAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

conversationSchema.pre("validate", function () {
  if (!this.isNew) return;

  if (this.participants?.length === 2) {
    this.directKey = buildDirectKey(this.participants[0], this.participants[1]);
  }
});

conversationSchema.index(
  {
    directKey: 1,
  },
  {
    unique: true,
  },
);

conversationSchema.index({
  participants: 1,
  lastActivityAt: -1,
});

conversationSchema.statics.buildDirectKey = buildDirectKey;

module.exports = mongoose.model("Conversation", conversationSchema);
