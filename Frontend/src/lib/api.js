import axios from "axios";

import { getTabId } from "./tabSession";

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,

  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const explicitTabId =
    config.headers?.get?.("X-VChat-Tab") ?? config.headers?.["X-VChat-Tab"];

  if (!explicitTabId) {
    config.headers["X-VChat-Tab"] = getTabId();
  }

  return config;
});

export default api;
