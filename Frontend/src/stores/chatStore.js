import { create } from "zustand";

const useChatStore = create((set) => ({
  selectedChat: null,

  participantStatus: "unknown",

  newMessage: "",

  selectedMessageIds: [],

  showDeleteConfirmation: false,

  handleChatSelect: (chat, socket) => {
    set({
      selectedChat: chat,

      participantStatus: "unknown",

      selectedMessageIds: [],

      showDeleteConfirmation: false,
    });

    if (socket?.connected) {
      socket.emit("check-status", {
        conversationId: chat.id,
      });
    }
  },

  setParticipantStatus: (participantStatus) =>
    set({
      participantStatus,
    }),

  setNewMessage: (newMessage) =>
    set((state) => ({
      newMessage:
        typeof newMessage === "function"
          ? newMessage(state.newMessage)
          : newMessage,
    })),

  toggleMessageSelection: (id) =>
    set((state) => ({
      selectedMessageIds: state.selectedMessageIds.includes(id)
        ? state.selectedMessageIds.filter((messageId) => messageId !== id)
        : [...state.selectedMessageIds, id],
    })),

  clearSelection: () =>
    set({
      selectedMessageIds: [],
    }),

  handleDeleteMessages: () =>
    set({
      showDeleteConfirmation: true,
    }),

  setShowDeleteConfirmation: (showDeleteConfirmation) =>
    set({
      showDeleteConfirmation,
    }),

  cleanup: () =>
    set({
      selectedChat: null,

      participantStatus: "unknown",

      newMessage: "",

      selectedMessageIds: [],

      showDeleteConfirmation: false,
    }),
}));

export const useSelectedChat = () =>
  useChatStore((state) => state.selectedChat);

export const useParticipantStatus = () =>
  useChatStore((state) => state.participantStatus);

export const useNewMessage = () => useChatStore((state) => state.newMessage);

export const useSelectedMessageIds = () =>
  useChatStore((state) => state.selectedMessageIds);

export const useShowDeleteConfirmation = () =>
  useChatStore((state) => state.showDeleteConfirmation);

export const useHandleChatSelect = () =>
  useChatStore((state) => state.handleChatSelect);

export const useSetParticipantStatus = () =>
  useChatStore((state) => state.setParticipantStatus);

export const useSetNewMessage = () =>
  useChatStore((state) => state.setNewMessage);

export const useToggleMessageSelection = () =>
  useChatStore((state) => state.toggleMessageSelection);

export const useClearSelection = () =>
  useChatStore((state) => state.clearSelection);

export const useHandleDeleteMessages = () =>
  useChatStore((state) => state.handleDeleteMessages);

export const useSetShowDeleteConfirmation = () =>
  useChatStore((state) => state.setShowDeleteConfirmation);

export const useChatCleanup = () => useChatStore((state) => state.cleanup);

export default useChatStore;
