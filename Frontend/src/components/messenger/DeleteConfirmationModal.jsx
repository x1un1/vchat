import { AlertDialog } from "radix-ui";
import { Trash2 } from "lucide-react";

import { Button } from "../ui/button";
import { Alert, AlertDescription } from "../ui/alert";

import { useDeleteMessagesMutation } from "../../queries/chatQueries";
import { useAuthUser } from "../../stores/authStore";

import {
  useClearSelection,
  useSelectedChat,
  useSelectedMessageIds,
  useSetShowDeleteConfirmation,
  useShowDeleteConfirmation,
} from "../../stores/chatStore";

const DeleteConfirmationModal = () => {
  const user = useAuthUser();
  const selectedChat = useSelectedChat();
  const showDeleteConfirmation = useShowDeleteConfirmation();
  const setShowDeleteConfirmation = useSetShowDeleteConfirmation();
  const selectedMessageIds = useSelectedMessageIds();
  const clearSelection = useClearSelection();

  const deleteMutation = useDeleteMessagesMutation(
    selectedChat?.id,
    user?.id
  );

  if (!selectedChat) return null;

  const count = selectedMessageIds.length;
  const isDeleting = deleteMutation.isPending;

  const handleOpenChange = (open) => {
    if (isDeleting) return;

    if (!open) {
      deleteMutation.reset();
    }

    setShowDeleteConfirmation(open);
  };

  const confirmDelete = async () => {
    if (isDeleting || count === 0) return;

    try {
      await deleteMutation.mutateAsync([...selectedMessageIds]);

      clearSelection();
      setShowDeleteConfirmation(false);
      deleteMutation.reset();
    } catch (error) {
      console.error("Error deleting messages:", error);
    }
  };

  return (
    <AlertDialog.Root
      open={showDeleteConfirmation}
      onOpenChange={handleOpenChange}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay
          className="fixed inset-0 z-50 bg-overlay/50"
        />

        <AlertDialog.Content
          className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xl outline-none"
          onEscapeKeyDown={(event) => {
            if (isDeleting) event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();

            const target =
              document.getElementById("delete-selected-messages") ??
              document.getElementById("chat-header");

            target?.focus({ preventScroll: true });
          }}
        >
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <Trash2 className="size-5" aria-hidden="true" />
            </span>

            <AlertDialog.Title className="text-lg font-semibold">
              {count === 1
                ? "Delete message?"
                : `Delete ${count} messages?`}
            </AlertDialog.Title>
          </div>

          <AlertDialog.Description className="mt-4 text-sm leading-relaxed text-muted-foreground">
            The selected {count === 1 ? "message will" : "messages will"} be
            permanently deleted. This action cannot be undone.
          </AlertDialog.Description>

          {deleteMutation.isError && (
            <Alert variant="destructive" className="mt-4">
              <AlertDescription>
                Couldn't delete the selected messages. Please try again.
              </AlertDescription>
            </Alert>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button
                type="button"
                variant="secondary"
                disabled={isDeleting}
              >
                Cancel
              </Button>
            </AlertDialog.Cancel>

            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting || count === 0}
              onClick={() => void confirmDelete()}
            >
              {isDeleting
                ? "Deleting..."
                : count === 1
                  ? "Delete message"
                  : "Delete messages"}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
};

export default DeleteConfirmationModal;
