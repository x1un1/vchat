import { Check } from "lucide-react";
import { cn } from "../../lib/utils";

const Message = ({
  message,
  isCurrentUser,
  isSelected,
  toggleMessageSelection,
}) => {
  const Bubble = isCurrentUser ? "button" : "div";

  const timestamp = new Date(
    message.timestamp
  ).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div
      className={cn(
        "flex min-w-0",
        isCurrentUser ? "justify-end" : "justify-start"
      )}
    >
      <Bubble
        {...(isCurrentUser
          ? {
              type: "button",
              "aria-pressed": isSelected,
              onClick: () => toggleMessageSelection(message._id),
            }
          : {})}
        className={cn(
          "relative min-w-0 max-w-[85%] rounded-2xl px-3 py-2 text-left md:max-w-[70%]",
          isCurrentUser
            ? "cursor-pointer rounded-br-sm bg-message-own text-message-own-foreground"
            : "rounded-bl-sm bg-message-peer text-message-peer-foreground",
          isSelected &&
            "ring-2 ring-ring ring-offset-2 ring-offset-background",
          isCurrentUser &&
            "focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
        )}
      >
        {isCurrentUser && isSelected && (
          <span className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-3" aria-hidden="true" />
          </span>
        )}

        <span className="block whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
          {message.content}
        </span>

        <span className="mt-1 block text-right text-xs tabular-nums">
          {timestamp}
        </span>
      </Bubble>
    </div>
  );
};

export default Message;
