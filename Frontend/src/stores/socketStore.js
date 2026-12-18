import { io } from "socket.io-client";
import { create } from "zustand";

import queryClient from "../lib/queryClient";
import {
  appendLiveMessage,
  chatKeys,
  reconcileMessageCaches,
  removeMessagesFromCaches,
  updateConversationPreview,
} from "../queries/chatQueries";
import useAuthStore from "./authStore";
import useChatStore from "./chatStore";
import { getTabId } from "../lib/tabSession";

const backendUrl = import.meta.env.VITE_BACKEND_URL;

let socket = null;

const getParticipantId = (participant) =>
  String(participant?._id ?? participant?.id ?? participant ?? "");

const chatContainsUser = (chat, userId) =>
  chat.participants?.some(
    (participant) => getParticipantId(participant) === String(userId),
  ) ?? false;

const useSocketStore = create((set) => ({
  socket: null,

  initializeSocket: () => {
    if (socket) return;

    socket = io(backendUrl, {
      withCredentials: true,

      transports: ["websocket"],
      autoConnect: false,

      auth: {
        tabId: getTabId(),
      },
    });

    set({
      socket,
    });

    socket.on("connect", () => {
      console.log("Socket connected:", socket.id);

      const userId = useAuthStore.getState().user?.id;

      const conversationId = useChatStore.getState().selectedChat?.id;

      if (userId) {
        void queryClient.invalidateQueries({
          queryKey: chatKeys.conversations(userId),
        });
      }

      if (conversationId) {
        socket.emit("check-status", {
          conversationId,
        });
      }

      // Reconcile every cached conversation after a connection gap.
      void reconcileMessageCaches(queryClient);
    });

    socket.on("disconnect", (reason) => {
      useChatStore.getState().setParticipantStatus("unknown");
      console.log("Socket disconnected:", reason);
    });

    socket.on("connect_error", (error) => {
      useChatStore.getState().setParticipantStatus("unknown");
      console.error("Socket connection failed:", error.message);
    });

    socket.on("socket-error", (error) => {
      console.warn("Socket event rejected:", error);
    });

    socket.on("message-created", ({ conversationId, message, lastMessage }) => {
      const userId = useAuthStore.getState().user?.id;

      appendLiveMessage(queryClient, conversationId, message);

      updateConversationPreview(
        queryClient,
        userId,
        conversationId,
        lastMessage,
      );
    });

    socket.on("messages-deleted", ({ conversationId, messageIds }) => {
      const userId = useAuthStore.getState().user?.id;

      void removeMessagesFromCaches(
        queryClient,
        conversationId,
        messageIds,
      ).finally(() => {
        if (!userId) return;

        void queryClient.invalidateQueries({
          queryKey: chatKeys.conversations(userId),
        });
      });
    });

    socket.on("status-response", ({ conversationId, status }) => {
      const chatStore = useChatStore.getState();

      if (chatStore.selectedChat?.id === conversationId) {
        chatStore.setParticipantStatus(status);
      }
    });

    socket.on("user-status-update", ({ userId, status }) => {
      const currentUserId = useAuthStore.getState().user?.id;

      if (!userId || userId === currentUserId) {
        return;
      }

      const chatStore = useChatStore.getState();

      if (
        chatStore.selectedChat &&
        chatContainsUser(chatStore.selectedChat, userId)
      ) {
        chatStore.setParticipantStatus(status);
      }

      if (!currentUserId) {
        return;
      }

      queryClient.setQueryData(
        chatKeys.conversations(currentUserId),
        (chats) =>
          chats?.map((chat) =>
            chatContainsUser(chat, userId)
              ? {
                  ...chat,
                  status,
                }
              : chat,
          ),
      );
    });

    // Register every event handler before connecting.
    socket.connect();
  },

  disconnectSocket: () => {
    if (!socket) return;

    socket.removeAllListeners();
    socket.disconnect();

    socket = null;

    useChatStore.getState().setParticipantStatus("unknown");

    set({
      socket: null,
    });
  },
}));

export const useSocket = () => useSocketStore((state) => state.socket);

export const useInitializeSocket = () =>
  useSocketStore((state) => state.initializeSocket);

export const useDisconnectSocket = () =>
  useSocketStore((state) => state.disconnectSocket);

export default useSocketStore;
