import { useMemo } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import api from "../lib/api";

const MESSAGE_PAGE_SIZE = 50;

export const chatKeys = {
  root: ["chat"],

  historyRoot: ["chat", "message-history"],

  liveRoot: ["chat", "message-live"],

  conversations: (userId) => ["chat", "conversations", userId],

  history: (conversationId) => ["chat", "message-history", conversationId],

  live: (conversationId) => ["chat", "message-live", conversationId],
};

const getId = (value) => {
  const id = value?._id ?? value;

  if (!id) {
    return null;
  }

  return id.toString();
};

const compareMessages = (first, second) => {
  const timestampDifference =
    new Date(first.timestamp).getTime() - new Date(second.timestamp).getTime();

  if (timestampDifference !== 0) {
    return timestampDifference;
  }

  return String(first._id).localeCompare(String(second._id));
};

const mergeMessages = (...collections) => {
  const messagesById = new Map();

  for (const messages of collections) {
    for (const message of messages ?? []) {
      if (!message?._id) continue;

      messagesById.set(message._id.toString(), message);
    }
  }

  return [...messagesById.values()].sort(compareMessages);
};

export const formatConversation = (conversation, userId) => {
  const otherParticipant = conversation.participants?.find(
    (participant) => getId(participant) !== userId,
  );

  const messageTimestamp = conversation.lastMessage?.timestamp;

  const activityTimestamp =
    conversation.lastActivityAt ?? messageTimestamp ?? conversation.createdAt;

  return {
    id: conversation._id,

    name: otherParticipant?.username,

    avatar: otherParticipant?.avatar,

    participants: conversation.participants,

    lastMessage: conversation.lastMessage?.content || "Start a conversation",

    time: messageTimestamp
      ? new Date(messageTimestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        })
      : "",

    previewTimestamp: messageTimestamp
      ? new Date(messageTimestamp).getTime()
      : null,

    sortTimestamp: activityTimestamp
      ? new Date(activityTimestamp).getTime()
      : 0,
  };
};

const sortConversations = (conversations) =>
  [...conversations].sort(
    (first, second) => (second.sortTimestamp || 0) - (first.sortTimestamp || 0),
  );

export const useConversationsQuery = (userId) =>
  useQuery({
    queryKey: chatKeys.conversations(userId),

    enabled: Boolean(userId),

    queryFn: async ({ signal }) => {
      const { data } = await api.get("/api/conversation", {
        signal,
      });

      return sortConversations(
        data
          .map((conversation) => formatConversation(conversation, userId))
          .filter((conversation) => conversation.name),
      );
    },
  });

const fetchMessagePage = async ({ conversationId, cursor, signal }) => {
  const params = {
    limit: MESSAGE_PAGE_SIZE,
  };

  if (cursor) {
    params.before = cursor;
  }

  const { data } = await api.get(`/api/messages/${conversationId}`, {
    params,
    signal,
  });

  return data;
};

const useMessageHistoryQuery = (conversationId) =>
  useInfiniteQuery({
    queryKey: chatKeys.history(conversationId),

    enabled: Boolean(conversationId),

    initialPageParam: null,

    queryFn: ({ pageParam, signal }) =>
      fetchMessagePage({
        conversationId,
        cursor: pageParam,
        signal,
      }),

    /*
     * "next" means "next older page" for our
     * reverse-scrolling chat history.
     */
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor : undefined,

    /*
     * Socket.IO keeps an active chat fresh.
     * Reconnect explicitly invalidates it.
     */
    staleTime: Infinity,
  });

const useLiveMessagesQuery = (conversationId) =>
  useQuery({
    queryKey: chatKeys.live(conversationId),

    enabled: Boolean(conversationId),

    queryFn: async () => [],

    initialData: [],

    staleTime: Infinity,
  });

export const useMessagesQuery = (conversationId) => {
  const historyQuery = useMessageHistoryQuery(conversationId);

  const liveQuery = useLiveMessagesQuery(conversationId);

  const messages = useMemo(() => {
    /*
     * InfiniteQuery pages arrive like:
     *
     * pages[0] = newest batch
     * pages[1] = older batch
     * pages[2] = even older
     *
     * Reverse the PAGE order only.
     * Each individual page is already chronological.
     */
    const historyMessages = historyQuery.data?.pages
      ? [...historyQuery.data.pages].reverse().flatMap((page) => page.messages)
      : [];

    return mergeMessages(historyMessages, liveQuery.data);
  }, [historyQuery.data, liveQuery.data]);

  return {
    messages,

    isPending: historyQuery.isPending,

    isError: historyQuery.isError,

    error: historyQuery.error,

    isFetching: historyQuery.isFetching,

    isFetchingNextPage: historyQuery.isFetchingNextPage,

    hasNextPage: historyQuery.hasNextPage,

    fetchNextPage: historyQuery.fetchNextPage,
  };
};

export const reconcileMessageCaches = (queryClient) => {
  const historyFilter = {
    queryKey: chatKeys.historyRoot,
  };

  // Cancel requests that may contain pre-reconnection data.
  void queryClient.cancelQueries(historyFilter);

  // The server is authoritative after a connection gap.
  // Clear synchronously so subsequent socket events are retained.
  queryClient.setQueriesData(
    { queryKey: chatKeys.liveRoot },
    () => [],
  );

  // Refresh active history and mark inactive history stale.
  return queryClient.invalidateQueries({
    ...historyFilter,
    refetchType: "active",
  });
};

export const appendLiveMessage = (queryClient, conversationId, message) => {
  queryClient.setQueryData(chatKeys.live(conversationId), (current = []) =>
    mergeMessages(current, [message]),
  );
};

export const removeMessagesFromCaches = async (
  queryClient,
  conversationId,
  messageIds,
) => {
  const deletedIds = new Set(messageIds.map(String));

  /*
   * If an older-page request is running,
   * abort it first so a stale response can't
   * resurrect a deleted message.
   *
   * Our Axios queryFn receives TanStack's
   * AbortSignal above.
   */
  await queryClient.cancelQueries({
    queryKey: chatKeys.history(conversationId),
    exact: true,
  });

  queryClient.setQueryData(chatKeys.history(conversationId), (current) => {
    if (!current) {
      return current;
    }

    return {
      ...current,

      pages: current.pages.map((page) => ({
        ...page,

        messages: page.messages.filter(
          (message) => !deletedIds.has(String(message._id)),
        ),
      })),
    };
  });

  queryClient.setQueryData(chatKeys.live(conversationId), (current = []) =>
    current.filter((message) => !deletedIds.has(String(message._id))),
  );
};

export const updateConversationPreview = (
  queryClient,
  userId,
  conversationId,
  lastMessage,
) => {
  if (!userId) return;

  const key = chatKeys.conversations(userId);

  const current = queryClient.getQueryData(key);

  if (
    !Array.isArray(current) ||
    !current.some((chat) => chat.id === conversationId)
  ) {
    void queryClient.invalidateQueries({
      queryKey: key,
    });

    return;
  }

  const timestamp = new Date(lastMessage.timestamp);
  const timestampMs = timestamp.getTime();

  if (!Number.isFinite(timestampMs)) return;

  queryClient.setQueryData(key, (chats = []) =>
    sortConversations(
      chats.map((chat) =>
        chat.id === conversationId &&
        (chat.previewTimestamp == null ||
          timestampMs >= chat.previewTimestamp)
          ? {
              ...chat,

              lastMessage: lastMessage.content,

              time: timestamp.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              }),

              previewTimestamp: timestampMs,
              sortTimestamp: timestampMs,
            }
          : chat,
      ),
    ),
  );
};

const upsertConversation = (queryClient, userId, rawConversation) => {
  if (!userId) return;

  const conversation = formatConversation(rawConversation, userId);

  queryClient.setQueryData(chatKeys.conversations(userId), (current = []) => {
    const withoutExisting = current.filter(
      (chat) => chat.id !== conversation.id,
    );

    return sortConversations([conversation, ...withoutExisting]);
  });
};

export const useCreateConversationMutation = (userId) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (participantId) => {
      const { data } = await api.post("/api/conversation", {
        participantId,
      });

      return data;
    },

    onSuccess: (conversation) => {
      upsertConversation(queryClient, userId, conversation);
    },
  });
};

export const useSendMessageMutation = (conversationId, userId) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (content) => {
      const { data } = await api.post("/api/messages", {
        conversationId,
        content,
      });

      return data;
    },

    onSuccess: (message) => {
      /*
       * Sender also receives the Socket.IO
       * event. appendLiveMessage dedupes by ID,
       * so whichever arrives first wins safely.
       */
      appendLiveMessage(queryClient, conversationId, message);

      updateConversationPreview(queryClient, userId, conversationId, {
        content: message.content,

        timestamp: message.timestamp,
      });
    },
  });
};

export const useDeleteMessagesMutation = (conversationId, userId) => {
  const queryClient = useQueryClient();

  return useMutation({
    onMutate: async () => {
      await queryClient.cancelQueries({
        queryKey: chatKeys.history(conversationId),
        exact: true,
      });
    },

    mutationFn: async (messageIds) => {
      const { data } = await api.delete("/api/messages/bulk-delete", {
        data: {
          messageIds,
        },
      });

      return data;
    },

    onSuccess: async (_response, messageIds) => {
      await removeMessagesFromCaches(queryClient, conversationId, messageIds);

      if (userId) {
        await queryClient.invalidateQueries({
          queryKey: chatKeys.conversations(userId),
        });
      }
    },
  });
};
