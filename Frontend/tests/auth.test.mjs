import assert from "node:assert/strict";
import { test, before, after, beforeEach } from "node:test";
import { createServer } from "vite";

let vite;
let auth;
let chat;
let api;
let queryClient;

let originalGet;
let originalPost;

before(async () => {
  vite = await createServer({
    configFile: false,
    optimizeDeps: {
      noDiscovery: true,
      include: [],
    },
    appType: "custom",
    server: {
      middlewareMode: true,
      hmr: false,
      watch: null,
    },
  });

  auth = (
    await vite.ssrLoadModule("/src/stores/authStore.js")
  ).default;

  chat = (
    await vite.ssrLoadModule("/src/stores/chatStore.js")
  ).default;

  api = (
    await vite.ssrLoadModule("/src/lib/api.js")
  ).default;

  queryClient = (
    await vite.ssrLoadModule("/src/lib/queryClient.js")
  ).default;

  originalGet = api.get;
  originalPost = api.post;
});

beforeEach(() => {
  auth.setState({
    user: null,
    initialized: false,
    initializing: false,
  });

  chat.getState().cleanup();
  queryClient.clear();

  api.get = originalGet;
  api.post = originalPost;
});

after(async () => {
  queryClient?.clear();
  await vite?.close();
});

test("restoring a valid session completes initialization", async () => {
  const user = { id: "user-a", username: "Alice" };

  api.get = async () => ({
    data: { user },
  });

  await auth.getState().initializeAuth();

  assert.deepEqual(auth.getState().user, user);
  assert.equal(auth.getState().initialized, true);
  assert.equal(auth.getState().initializing, false);
});

test("failed session restoration completes initialization", async () => {
  api.get = async () => {
    throw new Error("Unauthorized");
  };

  await auth.getState().initializeAuth();

  assert.equal(auth.getState().user, null);
  assert.equal(auth.getState().initialized, true);
  assert.equal(auth.getState().initializing, false);
});

test("concurrent initialization avoids duplicate requests", async () => {
  let requests = 0;

  api.get = async () => {
    requests++;
    return { data: { user: null } };
  };

  await Promise.all([
    auth.getState().initializeAuth(),
    auth.getState().initializeAuth(),
  ]);

  assert.equal(requests, 1);
  assert.equal(auth.getState().initialized, true);
});

test("logout clears conversation state and cached data", async () => {
  auth.setState({
    user: { id: "user-a" },
    initialized: true,
  });

  chat.setState({
    selectedChat: { id: "conversation-a" },
    participantStatus: "online",
    newMessage: "Unsent message",
    selectedMessageIds: ["message-a"],
    showDeleteConfirmation: true,
  });

  queryClient.setQueryData(["test-private-data"], ["private"]);

  api.post = async () => ({ data: { success: true } });

  await auth.getState().logout();

  assert.equal(auth.getState().user, null);
  assert.equal(auth.getState().initialized, true);
  assert.equal(auth.getState().initializing, false);

  assert.equal(chat.getState().selectedChat, null);
  assert.equal(chat.getState().newMessage, "");
  assert.equal(chat.getState().participantStatus, "unknown");
  assert.deepEqual(chat.getState().selectedMessageIds, []);
  assert.equal(chat.getState().showDeleteConfirmation, false);

  assert.equal(
    queryClient.getQueryData(["test-private-data"]),
    undefined
  );
});

test("selecting a conversation requests presence on a connected socket", () => {
  const emitted = [];

  const socket = {
    connected: true,
    emit: (...args) => emitted.push(args),
  };

  chat.getState().handleChatSelect(
    { id: "conversation-a" },
    socket
  );

  assert.deepEqual(emitted, [
    ["check-status", { conversationId: "conversation-a" }],
  ]);

  assert.equal(chat.getState().participantStatus, "unknown");
});

test("disconnected sockets do not queue stale presence requests", () => {
  const socket = {
    connected: false,
    emit: () => assert.fail("Unexpected presence request"),
  };

  chat.getState().handleChatSelect(
    { id: "conversation-a" },
    socket
  );

  assert.equal(chat.getState().participantStatus, "unknown");
});
