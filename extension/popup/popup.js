const APP_URL = "https://context-bridge-blue.vercel.app";

const SUPPORTED_SITES = {
  "chatgpt.com": { name: "ChatGPT", key: "chatgpt", url: "https://chatgpt.com" },
  "claude.ai": { name: "Claude", key: "claude", url: "https://claude.ai" },
  "gemini.google.com": { name: "Gemini", key: "gemini", url: "https://gemini.google.com" },
  "grok.com": { name: "Grok", key: "grok", url: "https://grok.com" },
};

let currentContextId = null;
let currentMode = "full";
let currentReuploadFiles = [];

function showElement(id, display = "block") {
  document.getElementById(id).style.display = display;
}

function hideElement(id) {
  document.getElementById(id).style.display = "none";
}

function hideAllStates() {
  ["not-supported", "no-auth", "ready-state", "saved-state", "error-banner"].forEach(
    (id) => hideElement(id)
  );
}

function showError(msg) {
  document.getElementById("error-text").textContent = msg;
  showElement("error-banner", "flex");
}

function clearError() {
  hideElement("error-banner");
}

async function getConversationFromTab(tabId) {
  let response = null;
  try {
    response = await chrome.tabs.sendMessage(tabId, { action: "getConversation" });
  } catch {}

  if (response && response.version === "0.2.0" && response.text && response.text.trim().length >= 10) {
    return response;
  }

  // Re-inject latest content script and invoke directly to bypass any stale listener
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["content/content.js"],
  });
  const [execResult] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => window.ContextBridgeContent?.getConversationPayload?.() || null,
  });
  if (execResult?.result?.text) {
    return execResult.result;
  }

  try {
    return await chrome.tabs.sendMessage(tabId, { action: "getConversation" });
  } catch {
    return response;
  }
}

async function fetchGeneratedPrompt(contextId, provider, mode) {
  const res = await fetch(`${APP_URL}/api/contexts/${contextId}/generate-prompt`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ provider, mode }),
  });
  if (!res.ok) {
    throw new Error("Failed to generate continuation prompt.");
  }
  const data = await res.json();
  return data.prompt;
}

function renderReuploadWarning(files) {
  const listEl = document.getElementById("reupload-file-list");
  listEl.innerHTML = "";
  if (!Array.isArray(files) || files.length === 0) {
    hideElement("reupload-warning");
    return;
  }
  files.forEach((f) => {
    const li = document.createElement("li");
    const name = typeof f === "string" ? f : f.filename;
    const type = typeof f === "object" && f.fileType ? ` (${f.fileType})` : "";
    li.textContent = `${name}${type}`;
    listEl.appendChild(li);
  });
  showElement("reupload-warning", "flex");
}

async function init() {
  hideAllStates();

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let siteEntry = null;
  try {
    const url = new URL(tab?.url || "");
    siteEntry = Object.entries(SUPPORTED_SITES).find(([host]) =>
      url.hostname.includes(host)
    )?.[1];
  } catch {}

  if (!siteEntry) {
    showElement("not-supported");
    return;
  }

  document.getElementById("site-badge").textContent = siteEntry.name;
  document.getElementById("target-ai").value = siteEntry.key;

  try {
    const res = await fetch(`${APP_URL}/api/auth/session`, { credentials: "include" });
    if (!res.ok) {
      showElement("no-auth");
      return;
    }
    const session = await res.json();
    if (!session || !session.user) {
      showElement("no-auth");
      return;
    }
  } catch {
    showError("Cannot connect to ContextBridge service. Please check your internet connection.");
    showElement("no-auth");
    return;
  }

  try {
    const preview = await getConversationFromTab(tab.id);
    if (preview?.text) {
      const fileCount = preview.detectedFiles?.length || 0;
      const msgCount = preview.messageCount || 0;
      const fileText = fileCount > 0 ? ` · ${fileCount} file${fileCount > 1 ? "s" : ""} detected` : "";
      document.getElementById("detected-summary").textContent =
        `${msgCount} turn${msgCount !== 1 ? "s" : ""} (${preview.charCount.toLocaleString()} chars)${fileText}`;
    } else {
      document.getElementById("detected-summary").textContent = "Ready (new or empty chat)";
    }
  } catch {
    document.getElementById("detected-summary").textContent = "AI page ready";
  }

  const { lastContextId } = await chrome.storage.local.get("lastContextId");
  if (lastContextId) {
    currentContextId = lastContextId;
    showElement("quick-paste-wrap");
  } else {
    hideElement("quick-paste-wrap");
  }

  showElement("ready-state");
}

document.getElementById("open-dashboard-btn").addEventListener("click", () => {
  chrome.tabs.create({ url: `${APP_URL}/dashboard` });
});

document.getElementById("signin-btn").addEventListener("click", () => {
  chrome.tabs.create({ url: `${APP_URL}/auth/signin` });
});

document.getElementById("save-btn").addEventListener("click", async () => {
  clearError();
  const btn = document.getElementById("save-btn");
  const mode = document.getElementById("capture-mode").value || "full";
  currentMode = mode;

  btn.innerHTML = '<span class="spinner"></span> Extracting &amp; Analyzing...';
  btn.disabled = true;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const response = await getConversationFromTab(tab.id);

    if (!response?.text || response.text.trim().length < 10) {
      showError("Could not read enough conversation text from this page.");
      btn.textContent = "Save & Extract Context";
      btn.disabled = false;
      return;
    }

    const url = new URL(tab.url);
    const matched = Object.entries(SUPPORTED_SITES).find(([host]) =>
      url.hostname.includes(host)
    )?.[1];
    const sourceAI = matched?.key || "other";
    const contextTitle = (tab.title || `${sourceAI} conversation`).slice(0, 180);

    const res = await fetch(`${APP_URL}/api/contexts/analyze`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: contextTitle,
        sourceAI,
        rawText: response.text,
        mode,
        detectedFiles: response.detectedFiles || [],
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showError(data.error || "Analysis failed. Please try again.");
      btn.textContent = "Save & Extract Context";
      btn.disabled = false;
      return;
    }

    currentContextId = data.context.id;
    const uploadedFiles = (data.context.structured?.uploaded_files || []).filter(
      (f) => f.reuploadRequired !== false
    );
    currentReuploadFiles = uploadedFiles;

    await chrome.storage.local.set({ lastContextId: currentContextId, lastContextMode: mode });

    hideAllStates();
    showElement("saved-state");
    document.getElementById("saved-context-name").textContent = data.context.title;
    renderReuploadWarning(uploadedFiles);

    btn.textContent = "Save & Extract Context";
    btn.disabled = false;
  } catch (err) {
    showError("Network or extraction error. Check your server connection.");
    btn.textContent = "Save & Extract Context";
    btn.disabled = false;
    console.error("ContextBridge save error:", err);
  }
});

document.getElementById("open-auto-paste-btn").addEventListener("click", async () => {
  clearError();
  if (!currentContextId) return;
  const target = document.getElementById("target-ai").value;
  const btn = document.getElementById("open-auto-paste-btn");
  btn.disabled = true;
  btn.textContent = "Preparing handoff...";

  try {
    const promptObj = await fetchGeneratedPrompt(currentContextId, target, currentMode);
    const targetInfo = Object.values(SUPPORTED_SITES).find((s) => s.key === target);
    const targetUrl = targetInfo?.url;

    if (!targetUrl) {
      await navigator.clipboard.writeText(promptObj.content);
      btn.textContent = "Copied Universal Prompt";
      setTimeout(() => {
        btn.textContent = "Open & Auto-Paste Prompt";
        btn.disabled = false;
      }, 2000);
      return;
    }

    const transferId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    await chrome.storage.local.set({
      [`cb_transfer_${transferId}`]: {
        prompt: promptObj.content,
        reuploadFiles: promptObj.reuploadFiles || currentReuploadFiles,
        createdAt: Date.now(),
      },
    });

    chrome.tabs.create({ url: `${targetUrl}?cb_transfer=${transferId}` });
  } catch (err) {
    showError(err.message || "Could not prepare auto-paste.");
  } finally {
    btn.disabled = false;
    btn.textContent = "Open & Auto-Paste Prompt";
  }
});

document.getElementById("copy-prompt-btn").addEventListener("click", async () => {
  clearError();
  if (!currentContextId) return;
  const target = document.getElementById("target-ai").value;
  const btn = document.getElementById("copy-prompt-btn");
  try {
    const promptObj = await fetchGeneratedPrompt(currentContextId, target, currentMode);
    await navigator.clipboard.writeText(promptObj.content);
    btn.textContent = "Copied";
    setTimeout(() => {
      btn.textContent = "Copy Prompt";
    }, 2000);
  } catch (err) {
    showError(err.message || "Copy failed.");
  }
});

async function pasteContextIntoActiveTab(contextId, mode) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = new URL(tab.url);
  const matched = Object.entries(SUPPORTED_SITES).find(([host]) =>
    url.hostname.includes(host)
  )?.[1];
  const provider = matched?.key || "universal";
  const promptObj = await fetchGeneratedPrompt(contextId, provider, mode);

  try {
    const res = await chrome.tabs.sendMessage(tab.id, {
      action: "pastePrompt",
      prompt: promptObj.content,
      reuploadFiles: promptObj.reuploadFiles || [],
    });
    if (!res?.ok) throw new Error(res?.error || "Paste failed");
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content/content.js"],
    });
    await new Promise((r) => setTimeout(r, 120));
    const res = await chrome.tabs.sendMessage(tab.id, {
      action: "pastePrompt",
      prompt: promptObj.content,
      reuploadFiles: promptObj.reuploadFiles || [],
    });
    if (!res?.ok) throw new Error(res?.error || "Could not paste into chat input");
  }
}

document.getElementById("paste-here-btn").addEventListener("click", async () => {
  clearError();
  if (!currentContextId) return;
  const btn = document.getElementById("paste-here-btn");
  try {
    await pasteContextIntoActiveTab(currentContextId, currentMode);
    btn.textContent = "Pasted";
    setTimeout(() => {
      btn.textContent = "Paste Here";
    }, 2000);
  } catch (err) {
    showError(err.message || "Could not paste here.");
  }
});

document.getElementById("paste-last-btn").addEventListener("click", async () => {
  clearError();
  const { lastContextId, lastContextMode } = await chrome.storage.local.get([
    "lastContextId",
    "lastContextMode",
  ]);
  if (!lastContextId) return;
  const btn = document.getElementById("paste-last-btn");
  btn.disabled = true;
  btn.textContent = "Pasting...";
  try {
    await pasteContextIntoActiveTab(lastContextId, lastContextMode || "full");
    btn.textContent = "Pasted Last Context";
  } catch (err) {
    showError(err.message || "Could not paste last context.");
    btn.textContent = "Paste Last Context Into This Chat";
  } finally {
    btn.disabled = false;
  }
});

document.getElementById("open-app-btn").addEventListener("click", () => {
  const url = currentContextId
    ? `${APP_URL}/dashboard/contexts/${currentContextId}`
    : `${APP_URL}/dashboard`;
  chrome.tabs.create({ url });
});

document.getElementById("save-another-btn").addEventListener("click", () => {
  init();
});

init();
