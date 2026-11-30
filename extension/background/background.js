// ContextBridge Extension Background Service Worker
// Handles extension installation and badge updates

const SUPPORTED_HOSTNAMES = ["chatgpt.com", "claude.ai", "gemini.google.com", "grok.com"];

function updateBadgeForTab(tabId, rawUrl) {
  if (!rawUrl) return;
  try {
    const url = new URL(rawUrl);
    const supported = SUPPORTED_HOSTNAMES.some((h) => url.hostname.includes(h));
    chrome.action.setBadgeText({ text: supported ? "✓" : "", tabId });
  } catch {}
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.action.setBadgeBackgroundColor({ color: "#2563EB" });
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    updateBadgeForTab(tabId, tab.url);
  } catch {}
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete" || !tab.url) return;
  updateBadgeForTab(tabId, tab.url);
});
