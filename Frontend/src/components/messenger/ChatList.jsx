import { useAuthUser } from "../../stores/authStore";
import { useHandleChatSelect, useSelectedChat } from "../../stores/chatStore";
import { useSocket } from "../../stores/socketStore";
import { useConversationsQuery } from "../../queries/chatQueries";

import EmptyState from "../ui/EmptyState";
import LoadingSpinner from "../ui/LoadingSpinner";
import ChatItem from "./ChatItem";

const ChatList = ({ onChatSelect }) => {
  const selectedChat = useSelectedChat();
  const user = useAuthUser();

  const socket = useSocket();

  const handleChatSelect = useHandleChatSelect();

  const {
    data: chats = [],
    isPending,
    isError,
  } = useConversationsQuery(user?.id);

  if (isPending) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto bg-card p-2 scrollbar">
        <LoadingSpinner message="Loading chats..." />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto bg-card p-2 scrollbar">
        <EmptyState
          title="Couldn't Load Chats"
          description="The conversation list could not be loaded."
        />
      </div>
    );
  }

  if (chats.length === 0) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto bg-card p-2 scrollbar">
        <EmptyState
          title="No Chats Available"
          description="Search for a user above to start a conversation."
        />
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-card p-2 scrollbar">
      {chats.map((chat) => (
        <ChatItem
          key={chat.id}
          chat={chat}
          isActive={selectedChat?.id === chat.id}
          onClick={() => {
            handleChatSelect(chat, socket);
            onChatSelect?.();
          }}
        />
      ))}
    </div>
  );
};

export default ChatList;
