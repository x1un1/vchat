import { create } from "zustand";

import api from "../lib/api";
import queryClient from "../lib/queryClient";
import useChatStore from "./chatStore";

import { createTabId, setTabId } from "../lib/tabSession";

const useAuthStore = create((set, get) => ({
  user: null,
  initialized: false,
  initializing: false,

  register: async (account) => {
    try {
      const response = await api.post("/auth/register", account);

      return response.data.success
        ? {
            success: true,
            data: response.data,
          }
        : {
            success: false,
            message: "Registration failed.",
          };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.error || "Registration failed.",
      };
    }
  },

  login: async (credentials) => {
    try {
      const nextTabId = createTabId();

      const response = await api.post("/auth/login", credentials, {
        headers: {
          "X-VChat-Tab": nextTabId,
        },
      });
      if (!response.data.success) {
        return {
          success: false,
          message: "Login failed.",
        };
      }
      setTabId(nextTabId);

      useChatStore.getState().cleanup();
      queryClient.clear();

      set({
        user: response.data.user,
        initialized: true,
        initializing: false,
      });

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.error || "Login failed.",
      };
    }
  },

  initializeAuth: async () => {
    const { initialized, initializing } = get();

    if (initialized || initializing) {
      return;
    }

    set({ initializing: true });

    let user = null;

    try {
      const response = await api.get("/auth/me");
      user = response.data.user;
    } catch {
      // No authenticated session could be restored.
    } finally {
      // Do not overwrite a newer successful login or logout.
      if (get().initializing) {
        set({
          user,
          initialized: true,
          initializing: false,
        });
      }
    }
  },

  logout: async () => {
    try {
      await api.post("/auth/logout");
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      useChatStore.getState().cleanup();
      queryClient.clear();

      set({
        user: null,
        initialized: true,
        initializing: false,
      });
    }
  },
}));

export const useAuthUser = () => useAuthStore((state) => state.user);

export const useAuthInitialized = () =>
  useAuthStore((state) => state.initialized);

export const useAuthInitializing = () =>
  useAuthStore((state) => state.initializing);

export const useRegister = () => useAuthStore((state) => state.register);

export const useLogin = () => useAuthStore((state) => state.login);

export const useLogout = () => useAuthStore((state) => state.logout);

export const useInitializeAuth = () =>
  useAuthStore((state) => state.initializeAuth);

export default useAuthStore;
