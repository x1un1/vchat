import { useState } from "react";

import ChatHeader from "../components/messenger/ChatHeader";
import ChatList from "../components/messenger/ChatList";
import DeleteConfirmationModal from "../components/messenger/DeleteConfirmationModal";
import MessageInput from "../components/messenger/MessageInput";
import MessageList from "../components/messenger/MessageList";
import ProfileSection from "../components/messenger/ProfileSection";
import SearchSection from "../components/messenger/SearchSection";
import EmptyState from "../components/ui/EmptyState";

import useAuthRedirect from "../hooks/useAuthRedirect";
import { cn } from "../lib/utils";

import {
  useAuthInitialized,
  useAuthUser,
  useLogout,
} from "../stores/authStore";

import {
  useSelectedChat,
} from "../stores/chatStore";

const MessengerLayout = () => {
  const user = useAuthUser();
  const authInitialized = useAuthInitialized();
  const logout = useLogout();

  const selectedChat = useSelectedChat();

  const [showMobileList, setShowMobileList] = useState(false);

  useAuthRedirect(user, authInitialized);

  const showConversation = Boolean(selectedChat) && !showMobileList;

  const handleLogout = async () => {
    await logout();
  };

  if (!authInitialized) {
    return (
      <div className="flex h-dvh items-center justify-center bg-background text-sm text-muted-foreground" role="status">
        Loading...
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="relative flex h-dvh overflow-hidden bg-background">
      <aside
        className={cn(
          "absolute inset-0 flex min-h-0 w-full flex-col bg-card",
          "md:static md:visible md:w-72 md:shrink-0 md:border-r",
          "lg:w-80",
          showConversation ? "invisible" : "visible"
        )}
      >
        <ProfileSection
          user={user}
          handleLogout={handleLogout}
        />

        <SearchSection
          onChatSelect={() => setShowMobileList(false)}
        />

        <div className="shrink-0 px-4 pt-4 pb-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Conversations
          </h2>
        </div>

        <ChatList
          onChatSelect={() => setShowMobileList(false)}
        />
      </aside>

      <main
        className={cn(
          "absolute inset-0 flex min-h-0 min-w-0 flex-1 flex-col bg-background",
          "md:static md:visible",
          showConversation ? "visible" : "invisible"
        )}
      >
        {selectedChat ? (
          <>
            <ChatHeader
              onBack={() => setShowMobileList(true)}
            />

            <MessageList />

            <MessageInput />
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState />
          </div>
        )}

        <DeleteConfirmationModal />
      </main>
    </div>
  );
};

export default MessengerLayout;
