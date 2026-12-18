import { useEffect } from "react";
import { useLocation } from "react-router";

import {
  useAuthInitialized,
  useAuthUser,
  useInitializeAuth,
} from "./stores/authStore";
import {
  useDisconnectSocket,
  useInitializeSocket,
} from "./stores/socketStore";

const SocketManager = () => {
  const location = useLocation();

  const user = useAuthUser();
  const authInitialized = useAuthInitialized();
  const initializeAuth = useInitializeAuth();

  const initializeSocket = useInitializeSocket();
  const disconnectSocket = useDisconnectSocket();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  const userId = user?.id;
  const isChatRoute = location.pathname === "/chat";

  useEffect(() => {
    if (!authInitialized || !isChatRoute || !userId) {
      return;
    }

    initializeSocket();

    return () => {
      disconnectSocket();
    };
  }, [
    authInitialized,
    isChatRoute,
    userId,
    initializeSocket,
    disconnectSocket,
  ]);

  return null;
};

export default SocketManager;
