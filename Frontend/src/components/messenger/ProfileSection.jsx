import { LogOut, Settings, Check } from "lucide-react";
import { Popover } from "radix-ui";

import Avatar from "../ui/Avatar";
import { Button } from "../ui/button";
import { cn } from "../../lib/utils";
import { useTheme, useSetTheme } from "../../stores/themeStore";

const THEMES = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "midnight", label: "Midnight" },
  { id: "oled", label: "OLED" },
];

const ThemePreview = ({ id }) => (
  <div
    data-theme={id}
    aria-hidden="true"
    className="flex h-16 w-full overflow-hidden rounded-md border border-border bg-background"
  >
    <div className="flex w-1/3 flex-col gap-2 border-r border-border bg-card p-1.5">
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex items-center gap-1">
          <span className="size-2 shrink-0 rounded-full bg-primary" />
          <span className="h-1 flex-1 rounded-full bg-muted-foreground/40" />
        </div>
      ))}
    </div>

    <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-1.5">
      <span className="h-2.5 w-2/3 rounded-sm bg-message-peer" />
      <span className="h-2.5 w-3/4 self-end rounded-sm bg-message-own" />
      <span className="h-2.5 w-1/2 rounded-sm bg-message-peer" />
    </div>
  </div>
);

const ProfileSection = ({ user, handleLogout }) => {
  const theme = useTheme();
  const setTheme = useSetTheme();

  return (
    <div className="shrink-0 border-b border-border p-3">
      <Popover.Root>
        <Popover.Trigger asChild>
          <button
            type="button"
            aria-label="Profile and appearance settings"
            className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Avatar
              avatar={user?.avatar}
              className="size-10"
            />

            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold">
                {user?.username}
              </div>

              <div className="text-xs text-muted-foreground">
                My account
              </div>
            </div>

            <Settings className="size-5 shrink-0 text-muted-foreground" />
          </button>
        </Popover.Trigger>

        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          aria-label="Profile settings"
          className="z-50 w-(--radix-popover-trigger-width) max-h-(--radix-popover-content-available-height) overflow-y-auto rounded-xl border border-border bg-popover text-popover-foreground shadow-lg outline-none"
        >
          <div className="border-b border-border p-4">
            <div className="truncate text-sm font-semibold">
              {user?.username}
            </div>

            <div className="mt-1 truncate text-xs text-muted-foreground">
              {user?.email}
            </div>
          </div>

          <div className="space-y-3 p-3">
            <h2 className="text-sm font-medium">
              Appearance
            </h2>

            <div className="grid grid-cols-2 gap-2">
              {THEMES.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={theme === id}
                  onClick={() => setTheme(id)}
                  className={cn(
                    "space-y-2 rounded-lg border p-2 text-left transition-colors",
                    "focus-visible:outline-2 focus-visible:outline-ring",
                    theme === id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-muted"
                  )}
                >
                  <ThemePreview id={id} />

                  <div className="flex items-center justify-between text-xs font-medium">
                    {label}

                    {theme === id && (
                      <Check className="size-3.5 text-primary" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-border p-2">
            <Button
              type="button"
              variant="ghost"
              className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={handleLogout}
            >
              <LogOut />
              Logout
            </Button>
          </div>
        </Popover.Content>
      </Popover.Root>
    </div>
  );
};

export default ProfileSection;
