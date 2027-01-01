const api = globalThis.browser || globalThis.chrome;

// Session storage survives popup closure and page reloads, but clears with the browser session.
// Removing the key on tab close ensures values are tied to live tabs, not sites.
api.tabs.onRemoved.addListener((tabId) => {
  api.storage.session.remove(`tabVolume:${tabId}`);
});

// Restore a live tab's own value after a reload.
api.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (changeInfo.status !== 'complete') return;
  const key = `tabVolume:${tabId}`;
  const stored = await api.storage.session.get(key);
  if (stored[key] === undefined) return;
  try {
    await api.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    await api.tabs.sendMessage(tabId, { type: 'SET_GAIN', gain: stored[key] / 100 });
  } catch {
    // Browser-internal and restricted pages cannot host the booster.
  }
});
