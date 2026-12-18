import { useEffect, useState } from "react";
import { Search, X, LoaderCircle } from "lucide-react";

import Avatar from "../ui/Avatar";
import { Input } from "../ui/input";
import { Button } from "../ui/button";

import api from "../../lib/api";

import {
  formatConversation,
  useCreateConversationMutation,
} from "../../queries/chatQueries";

import { useAuthUser } from "../../stores/authStore";
import { useHandleChatSelect } from "../../stores/chatStore";
import { useSocket } from "../../stores/socketStore";

const SearchSection = ({ onChatSelect }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [status, setStatus] = useState("idle");

  const user = useAuthUser();
  const socket = useSocket();
  const handleChatSelect = useHandleChatSelect();

  const createConversation = useCreateConversationMutation(
    user?.id
  );

  const query = searchQuery.trim();

  useEffect(() => {
    if (!query) return;

    const controller = new AbortController();

    const timeoutId = setTimeout(async () => {
      try {
        const { data } = await api.get("/api/user/search", {
          params: { q: query },
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setSearchResults(data);
        setStatus("success");
      } catch {
        if (controller.signal.aborted) return;

        setSearchResults([]);
        setStatus("error");
      }
    }, 300);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [query]);

  const updateSearch = (value) => {
    setSearchQuery(value);

    if (value.trim() === query) return;

    setSearchResults([]);
    setStatus(value.trim() ? "loading" : "idle");
  };

  const handleSelectUser = async (selectedUser) => {
    if (createConversation.isPending) return;

    try {
      const conversation =
        await createConversation.mutateAsync(selectedUser._id);

      const chat = formatConversation(conversation, user.id);

      handleChatSelect(chat, socket);

      updateSearch("");
      onChatSelect?.();
    } catch (error) {
      console.error("Error creating conversation:", error);
      setStatus("create-error");
    }
  };

  return (
    <section className="shrink-0 border-b border-border p-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />

        <Input
          type="search"
          aria-label="Search users"
          placeholder="Search users..."
          value={searchQuery}
          disabled={createConversation.isPending}
          onChange={(event) => updateSearch(event.target.value)}
          className="h-10 pr-10 pl-9 [&::-webkit-search-cancel-button]:appearance-none"
        />

        {searchQuery && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Clear search"
            disabled={createConversation.isPending}
            onClick={() => updateSearch("")}
            className="absolute top-1/2 right-1 -translate-y-1/2"
          >
            <X />
          </Button>
        )}
      </div>

      {query && (
        <div className="mt-3 max-h-[35dvh] overflow-y-auto scrollbar">
          {status === "loading" && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 p-4 text-sm text-muted-foreground"
            >
              <LoaderCircle className="size-4 animate-spin" />
              Searching...
            </div>
          )}

          {status === "error" && (
            <p role="alert" className="p-3 text-center text-sm text-destructive">
              Couldn't search users.
            </p>
          )}

          {status === "create-error" && (
            <p role="alert" className="p-3 text-center text-sm text-destructive">
              Couldn't open conversation. Try again.
            </p>
          )}

          {status === "success" && searchResults.length === 0 && (
            <p role="status" className="p-3 text-center text-sm text-muted-foreground">
              No users found.
            </p>
          )}

          {searchResults.map((result) => (
            <button
              key={result._id}
              type="button"
              disabled={createConversation.isPending}
              onClick={() => void handleSelectUser(result)}
              className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
            >
              <Avatar
                avatar={result.avatar}
                className="size-9"
              />

              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {result.username}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

export default SearchSection;
