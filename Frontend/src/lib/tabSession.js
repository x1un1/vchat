const TAB_ID_KEY = "vchat-tab-id";

const TAB_ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

export const createTabId = () => crypto.randomUUID();

export const setTabId = (tabId) => {
  sessionStorage.setItem(TAB_ID_KEY, tabId);

  return tabId;
};

export const getTabId = () => {
  const existing = sessionStorage.getItem(TAB_ID_KEY);

  if (existing && TAB_ID_PATTERN.test(existing)) {
    return existing;
  }

  return setTabId(createTabId());
};
