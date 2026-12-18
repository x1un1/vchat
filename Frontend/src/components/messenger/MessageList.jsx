import { Button } from "../ui/button";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

import { useMessagesQuery } from "../../queries/chatQueries";
import { useAuthUser } from "../../stores/authStore";
import {
  useSelectedChat,
  useSelectedMessageIds,
  useToggleMessageSelection,
} from "../../stores/chatStore";

import EmptyConvo from "../ui/EmptyConvo";
import LoadingSpinner from "../ui/LoadingSpinner";
import Message from "./Message";

const END_THRESHOLD = 96;
const HISTORY_THRESHOLD = 180;

const MessageList = () => {
  const parentRef = useRef(null);

  const initialScrollDoneRef = useRef(false);

  const previousStateRef = useRef({
    conversationId: null,
    lastMessageId: null,
    length: 0,
  });

  const [newMessageCount, setNewMessageCount] = useState(0);

  const [isAtLatest, setIsAtLatest] = useState(true);

  const selectedChat = useSelectedChat();

  const user = useAuthUser();

  const selectedMessageIds = useSelectedMessageIds();

  const toggleMessageSelection = useToggleMessageSelection();

  const {
    messages,
    isPending,
    isError,
    hasNextPage,
    fetchNextPage,
    isFetching,
    isFetchingNextPage,
  } = useMessagesQuery(selectedChat?.id);

  const getItemKey = useCallback(
    (index) => messages[index]?._id ?? `message-${index}`,
    [messages],
  );

  const virtualizer =
    // eslint-disable-next-line react-hooks/incompatible-library
    useVirtualizer({
      count: messages.length,

      getScrollElement: () => parentRef.current,

      estimateSize: () => 88,

      getItemKey,

      anchorTo: "end",

      followOnAppend: true,

      scrollEndThreshold: END_THRESHOLD,

      overscan: 8,

      useFlushSync: false,

      onChange: (instance) => {
        const atEnd = instance.isAtEnd(END_THRESHOLD);

        setIsAtLatest(atEnd);

        if (atEnd) {
          setNewMessageCount(0);
        }
      },
    });

  const virtualItems = virtualizer.getVirtualItems();

  useLayoutEffect(() => {
    initialScrollDoneRef.current = false;

    previousStateRef.current = {
      conversationId: selectedChat?.id ?? null,

      lastMessageId: null,

      length: 0,
    };

    setNewMessageCount(0);
    setIsAtLatest(true);
  }, [selectedChat?.id]);

  useLayoutEffect(() => {
    if (isPending || messages.length === 0 || initialScrollDoneRef.current) {
      return;
    }

    virtualizer.scrollToEnd();

    initialScrollDoneRef.current = true;

    setIsAtLatest(true);
  }, [isPending, messages.length, virtualizer]);

  useEffect(() => {
    const conversationId = selectedChat?.id ?? null;

    const lastMessageId = messages.at(-1)?._id ?? null;

    const previous = previousStateRef.current;

    const appended =
      previous.conversationId === conversationId &&
      previous.lastMessageId &&
      previous.lastMessageId !== lastMessageId &&
      messages.length > previous.length;

    if (appended) {
      const atEnd = virtualizer.isAtEnd(END_THRESHOLD);

      setIsAtLatest(atEnd);

      if (atEnd) {
        setNewMessageCount(0);
      } else {
        setNewMessageCount((count) => count + 1);
      }
    }

    previousStateRef.current = {
      conversationId,
      lastMessageId,
      length: messages.length,
    };
  }, [messages, selectedChat?.id, virtualizer]);

  const loadOlder = useCallback(() => {
    if (!hasNextPage || isFetching || isFetchingNextPage) {
      return;
    }

    void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetching, isFetchingNextPage]);

  useEffect(() => {
    const element = parentRef.current;

    if (!element || !hasNextPage || isFetching || isFetchingNextPage) {
      return;
    }

    if (element.scrollHeight <= element.clientHeight + HISTORY_THRESHOLD) {
      loadOlder();
    }
  }, [hasNextPage, isFetching, isFetchingNextPage, loadOlder, messages.length]);

  const handleScroll = (event) => {
    if (event.currentTarget.scrollTop < HISTORY_THRESHOLD) {
      loadOlder();
    }
  };

  const jumpToLatest = () => {
    virtualizer.scrollToEnd({
      behavior: "smooth",
    });

    setNewMessageCount(0);
    setIsAtLatest(true);
  };

  if (isPending && messages.length === 0) {
    return <LoadingSpinner message="Loading messages..." />;
  }

  if (!selectedChat) {
    return null;
  }

  if (isError) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        Failed to load messages.
      </div>
    );
  }

  if (messages.length === 0) {
    return <EmptyConvo selectedChat={selectedChat} />;
  }

  return (
    <div className="relative flex-1 min-h-0">
      <div
        ref={parentRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto bg-background scrollbar transition-colors duration-300"
      >
        {isFetchingNextPage && (
          <div className="sticky top-2 z-30 flex justify-center pointer-events-none">
            <div className="rounded-full bg-card/95 border border-border shadow-sm px-3 py-1 text-xs text-muted-foreground">
              Loading older messages...
            </div>
          </div>
        )}

        {!hasNextPage && messages.length > 0 && (
          <div className="text-center text-xs text-muted-foreground py-3">
            Beginning of conversation
          </div>
        )}

        <div
          style={{
            height: virtualizer.getTotalSize(),

            position: "relative",

            width: "100%",
          }}
        >
          {virtualItems.map((virtualItem) => {
            const message = messages[virtualItem.index];

            if (!message) {
              return null;
            }

            /*
             * Bubble ownership:
             *
             * logged-in user's messages → RIGHT
             * other user's messages     → LEFT
             *
             * Conversation participant order
             * has absolutely nothing to do
             * with this.
             */
            const senderId =
              message.sender?._id ??
              message.senderId ??
              (typeof message.sender === "string" ? message.sender : null);

            const senderUsername =
              message.sender?.username ?? message.senderUsername ?? null;

            const currentUserId = user?.id ?? user?._id ?? null;

            const isCurrentUser =
              (senderId &&
                currentUserId &&
                String(senderId) === String(currentUserId)) ||
              (senderUsername &&
                user?.username &&
                senderUsername === user.username);

            return (
              <div
                key={virtualItem.key}
                ref={virtualizer.measureElement}
                data-index={virtualItem.index}
                style={{
                  position: "absolute",

                  top: 0,

                  left: 0,

                  width: "100%",

                  transform: `translateY(${virtualItem.start}px)`,
                }}
              >
                <div className="px-3 py-1 md:px-4">
                  <Message
                    message={message}
                    isCurrentUser={isCurrentUser}
                    isSelected={selectedMessageIds.includes(message._id)}
                    toggleMessageSelection={toggleMessageSelection}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {!isAtLatest && (
        <Button
          type="button"
          onClick={jumpToLatest}
          className="absolute bottom-4 right-5 z-40 rounded-full shadow-lg"
        >
          ↓{" "}
          {newMessageCount > 0
            ? `${newMessageCount} new ${
                newMessageCount === 1 ? "message" : "messages"
              }`
            : "Jump to latest"}
        </Button>
      )}
    </div>
  );
};

export default MessageList;
