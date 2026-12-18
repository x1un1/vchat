import { Send } from "lucide-react";

import { Button } from "../ui/button";
import { Input } from "../ui/input";

import { useSendMessageMutation } from "../../queries/chatQueries";
import { useAuthUser } from "../../stores/authStore";

import {
  useNewMessage,
  useSelectedChat,
  useSetNewMessage,
} from "../../stores/chatStore";

const MessageInput = () => {
  const selectedChat = useSelectedChat();
  const user = useAuthUser();
  const newMessage = useNewMessage();
  const setNewMessage = useSetNewMessage();

  const sendMessageMutation = useSendMessageMutation(
    selectedChat?.id,
    user?.id
  );

  if (!selectedChat) return null;

  const sendMessage = async () => {
    const content = newMessage.trim();

    if (!content) return;

    setNewMessage("");

    try {
      await sendMessageMutation.mutateAsync(content);
    } catch (error) {
      console.error("Message failed:", error);

      setNewMessage((current) => current || content);
    }
  };

  const handleKeyDown = (event) => {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  };

  return (
    <footer className="shrink-0 border-t bg-card px-3 py-3 md:px-4">
      <div className="flex items-center gap-2 rounded-xl border border-input bg-background p-1.5 focus-within:border-ring">
        <Input
          type="text"
          aria-label="Message"
          placeholder="Write a message..."
          value={newMessage}
          onChange={(event) =>
            setNewMessage(event.target.value)
          }
          onKeyDown={handleKeyDown}
          className="h-10 min-w-0 flex-1 border-0 bg-transparent px-3 shadow-none focus-visible:ring-0"
        />

        <Button
          type="button"
          size="icon-lg"
          aria-label="Send message"
          title="Send message"
          disabled={!newMessage.trim()}
          onClick={() => void sendMessage()}
          className="rounded-lg"
        >
          <Send aria-hidden="true" />
        </Button>
      </div>
    </footer>
  );
};

export default MessageInput;
