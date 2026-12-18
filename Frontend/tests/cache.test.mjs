import assert from "node:assert/strict";
import { test, before, after, beforeEach } from "node:test";
import { InfiniteQueryObserver } from "@tanstack/react-query";
import { createServer } from "vite";

let vite;
let client;
let queries;

const message = (id, timestamp = "2026-12-04T10:00:00Z") => ({
  _id: id,
  content: `Message ${id}`,
  timestamp,
});

const history = (messages) => ({
  pages: [
    {
      messages,
      hasMore: false,
      nextCursor: null,
    },
  ],
  pageParams: [null],
});

before(async () => {
  vite = await createServer({
    configFile: false,
    appType: "custom",
    cacheDir: "node_modules/.vite-tests/cache",
    optimizeDeps: {
      noDiscovery: true,
      include: [],
    },
    server: {
      middlewareMode: true,
      hmr: false,
      watch: null,
    },
  });

  client = (
    await vite.ssrLoadModule("/src/lib/queryClient.js")
  ).default;

  queries = await vite.ssrLoadModule(
    "/src/queries/chatQueries.js"
  );
});

beforeEach(() => {
  client.clear();
});

after(async () => {
  client?.clear();
  await vite?.close();
});

test("duplicate message events do not duplicate messages", () => {
  const { appendLiveMessage, chatKeys } = queries;

  appendLiveMessage(client, "chat-a", message("m1"));
  appendLiveMessage(client, "chat-a", message("m1"));

  assert.equal(
    client.getQueryData(chatKeys.live("chat-a")).length,
    1
  );
});

test("deletion removes messages from both caches", async () => {
  const { chatKeys, removeMessagesFromCaches } = queries;

  client.setQueryData(
    chatKeys.history("chat-a"),
    history([message("m1"), message("m2")])
  );

  client.setQueryData(
    chatKeys.live("chat-a"),
    [message("m2"), message("m3")]
  );

  await removeMessagesFromCaches(
    client,
    "chat-a",
    ["m2"]
  );

  assert.deepEqual(
    client.getQueryData(chatKeys.history("chat-a"))
      .pages[0].messages.map((m) => m._id),
    ["m1"]
  );

  assert.deepEqual(
    client.getQueryData(chatKeys.live("chat-a"))
      .map((m) => m._id),
    ["m3"]
  );
});

test("reconnection invalidates every cached history", async () => {
  const { chatKeys, reconcileMessageCaches } = queries;

  for (const id of ["chat-a", "chat-b"]) {
    client.setQueryData(
      chatKeys.history(id),
      history([message("m1")])
    );

    client.setQueryData(
      chatKeys.live(id),
      [message("stale")]
    );
  }

  await reconcileMessageCaches(client);

  for (const id of ["chat-a", "chat-b"]) {
    assert.equal(
      client.getQueryState(chatKeys.history(id)).isInvalidated,
      true
    );

    assert.deepEqual(
      client.getQueryData(chatKeys.live(id)),
      []
    );
  }
});

test("active history is refreshed from authoritative server data", async () => {
  const { chatKeys, reconcileMessageCaches } = queries;
  const key = chatKeys.history("chat-a");

  client.setQueryData(
    key,
    history([message("m1"), message("deleted")])
  );

  client.setQueryData(
    chatKeys.live("chat-a"),
    [message("deleted")]
  );

  const observer = new InfiniteQueryObserver(client, {
    queryKey: key,
    queryFn: async () => history([message("m1")]).pages[0],
    initialPageParam: null,
    getNextPageParam: () => undefined,
    staleTime: Infinity,
    retry: false,
  });

  const unsubscribe = observer.subscribe(() => {});

  try {
    await reconcileMessageCaches(client);

    assert.deepEqual(
      client.getQueryData(key).pages[0].messages.map(
        (m) => m._id
      ),
      ["m1"]
    );

    assert.deepEqual(
      client.getQueryData(chatKeys.live("chat-a")),
      []
    );
  } finally {
    unsubscribe();
  }
});

test("new socket events survive reconnection reconciliation", async () => {
  const {
    chatKeys,
    appendLiveMessage,
    reconcileMessageCaches,
  } = queries;

  client.setQueryData(
    chatKeys.live("chat-a"),
    [message("old")]
  );

  const reconciliation = reconcileMessageCaches(client);

  appendLiveMessage(
    client,
    "chat-a",
    message("new")
  );

  await reconciliation;

  assert.deepEqual(
    client.getQueryData(chatKeys.live("chat-a"))
      .map((m) => m._id),
    ["new"]
  );
});

test("older message responses cannot overwrite newer previews", () => {
  const { chatKeys, updateConversationPreview } = queries;
  const key = chatKeys.conversations("user-a");

  client.setQueryData(key, [
    {
      id: "chat-a",
      lastMessage: "Initial message",
      sortTimestamp: 0,
      previewTimestamp: null,
    },
  ]);

  updateConversationPreview(
    client,
    "user-a",
    "chat-a",
    {
      content: "Newer message",
      timestamp: "2026-12-04T10:02:00Z",
    }
  );

  updateConversationPreview(
    client,
    "user-a",
    "chat-a",
    {
      content: "Older message",
      timestamp: "2026-12-04T10:01:00Z",
    }
  );

  assert.equal(
    client.getQueryData(key)[0].lastMessage,
    "Newer message"
  );
});
