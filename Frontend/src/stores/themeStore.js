import { create } from "zustand";

const STORAGE_KEY = "vchat-theme";

const THEMES = new Set([
  "light",
  "dark",
  "midnight",
  "oled",
]);

const getInitialTheme = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (THEMES.has(saved)) {
      return saved;
    }
  } catch {
    // Storage may be unavailable.
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
};

const useThemeStore = create((set) => ({
  theme: getInitialTheme(),

  setTheme: (theme) => {
    if (!THEMES.has(theme)) return;

    applyTheme(theme);
    set({ theme });

    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Theme remains usable without persistence.
    }
  },
}));

export const initializeTheme = () => {
  applyTheme(useThemeStore.getState().theme);
};

export const useTheme = () =>
  useThemeStore((state) => state.theme);

export const useSetTheme = () =>
  useThemeStore((state) => state.setTheme);

export default useThemeStore;
