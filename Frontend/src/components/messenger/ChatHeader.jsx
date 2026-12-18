import { ArrowLeft } from "lucide-react";

import Avatar from "../ui/Avatar";
import { Button } from "../ui/button";

import {
  useClearSelection,
  useHandleDeleteMessages,
  useParticipantStatus,
  useSelectedChat,
  useSelectedMessageIds,
} from "../../stores/chatStore";

const ChatHeader = ({ onBack }) => {
  const selectedChat = useSelectedChat();
  const participantStatus = useParticipantStatus();
  const selectedMessageIds = useSelectedMessageIds();
  const handleDeleteMessages = useHandleDeleteMessages();
  const clearSelection = useClearSelection();

  if (!selectedChat) return null;

  return (
    <header
      id="chat-header"
      tabIndex={-1}
      className="z-10 shrink-0 border-b bg-card text-card-foreground"
    >
      <div className="flex min-h-16 items-center gap-3 px-3 py-2 md:px-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          aria-label="Back to conversations"
          onClick={onBack}
        >
          <ArrowLeft />
        </Button>

        <Avatar
          avatar={selectedChat.avatar}
          className="size-10"
        />

        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">
            {selectedChat.name}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {participantStatus === "online" && (
              <span className="size-2 rounded-full bg-success" />
            )}

            {participantStatus === "online"
              ? "Online"
              : participantStatus === "offline"
                ? "Offline"
                : "Status unavailable"}
          </div>
        </div>
      </div>

      {selectedMessageIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2">
          <span className="text-sm text-muted-foreground">
            {selectedMessageIds.length} selected
          </span>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={clearSelection}
            >
              Cancel
            </Button>

            <Button
              type="button"
              id="delete-selected-messages"
              variant="destructive"
              size="sm"
              onClick={handleDeleteMessages}
            >
              Delete
            </Button>
          </div>
        </div>
      )}
    </header>
  );
};

export default ChatHeader;
