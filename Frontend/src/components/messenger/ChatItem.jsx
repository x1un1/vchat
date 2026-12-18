import Avatar from "../ui/Avatar";
import { cn } from "../../lib/utils";

const ChatItem = ({ chat, isActive, onClick }) => (
  <button
    type="button"
    aria-current={isActive ? "true" : undefined}
    onClick={onClick}
    className={cn(
      "flex w-full items-center gap-3 rounded-lg px-3 py-3",
      "text-left transition-colors",
      "focus-visible:outline-2 focus-visible:outline-ring",
      isActive
        ? "bg-accent text-accent-foreground"
        : "hover:bg-muted"
    )}
  >
    <Avatar avatar={chat.avatar} />

    <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-semibold">
          {chat.name}
        </span>

        <span className="shrink-0 text-xs text-muted-foreground">
          {chat.time}
        </span>
      </div>

      <p className="mt-1 truncate text-sm text-muted-foreground">
        {chat.lastMessage}
      </p>
    </div>
  </button>
);

export default ChatItem;
