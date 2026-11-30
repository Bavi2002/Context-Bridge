/**
 * ContextBridge Content Script
 * Extracts structured conversation turns, code blocks, and uploaded file attachments
 * from ChatGPT, Claude, Gemini, and Grok, and handles prompt auto-paste handoff.
 */
(function (root) {
  const FILE_EXT_REGEX =
    /\b([A-Za-z0-9_.-][A-Za-z0-9_. ()-]{0,120}\.(?:pdf|csv|xlsx|xls|docx|doc|pptx|ppt|txt|md|json|ya?ml|xml|sql|py|js|jsx|ts|tsx|java|go|rs|cpp|c|h|html|css|scss|zip|tar|gz|png|jpg|jpeg|webp|svg|log|env|sh))\b/i;

  const UI_CHROME_LABELS = new Set([
    "copy",
    "copy code",
    "copied!",
    "edit",
    "regenerate",
    "read aloud",
    "good response",
    "bad response",
    "share",
    "like",
    "dislike",
    "retry",
    "show thinking",
    "hide thinking",
  ]);

  function filterTopLevelElements(elements) {
    const arr = Array.from(elements || []);
    return arr.filter(
      (el) => !arr.some((other) => other !== el && typeof other.contains === "function" && other.contains(el))
    );
  }

  function inferExtension(filename) {
    const m = String(filename || "").toLowerCase().match(/\.([a-z0-9]{1,8})$/);
    return m ? m[1] : undefined;
  }

  function isLikelyUiIcon(imgEl) {
    const alt = (imgEl.getAttribute?.("alt") || "").toLowerCase();
    const src = (imgEl.getAttribute?.("src") || "").toLowerCase();
    const cls = (imgEl.className || "").toString().toLowerCase();
    if (
      alt.includes("avatar") ||
      alt.includes("profile") ||
      alt.includes("logo") ||
      alt.includes("icon") ||
      cls.includes("avatar") ||
      cls.includes("icon") ||
      src.includes("avatar") ||
      src.startsWith("data:image/svg")
    ) {
      return true;
    }
    return false;
  }

  function extractTurnAttachments(turnEl, role) {
    if (!turnEl || typeof turnEl.querySelectorAll !== "function") return [];
    const seen = new Set();
    const attachments = [];

    const addAttachment = (filename, fileType, note) => {
      const cleanName = String(filename || "").trim();
      if (!cleanName) return;
      const key = cleanName.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      attachments.push({
        filename: cleanName,
        fileType: fileType || inferExtension(cleanName) || "file",
        role: role === "User" ? "user" : "assistant",
        ...(note ? { note } : {}),
      });
    };

    const selectors = [
      "[data-testid*='attachment']",
      "[data-testid*='file']",
      "[data-test-id*='file']",
      "[data-testid*='document']",
      "[class*='attachment']",
      "[class*='file-chip']",
      "[class*='file-preview']",
      "[class*='file-card']",
      "a[download]",
    ];

    const candidates = turnEl.querySelectorAll(selectors.join(", "));
    candidates.forEach((node) => {
      const textSources = [
        node.getAttribute?.("download"),
        node.getAttribute?.("title"),
        node.getAttribute?.("aria-label"),
        node.getAttribute?.("data-filename"),
        node.innerText || node.textContent || "",
      ].filter(Boolean);

      for (const src of textSources) {
        const match = String(src).match(FILE_EXT_REGEX);
        if (match) {
          addAttachment(match[1], inferExtension(match[1]));
          return;
        }
      }

      // Fallback if explicitly marked as attachment/file container with short label
      const fallbackText = (node.innerText || node.textContent || "").trim().split("\n")[0]?.trim();
      if (fallbackText && fallbackText.length <= 100 && !UI_CHROME_LABELS.has(fallbackText.toLowerCase())) {
        addAttachment(fallbackText, "attachment");
      }
    });

    // Check uploaded images in user turns (or explicit uploaded image containers)
    if (role === "User") {
      const imgs = turnEl.querySelectorAll("img");
      let imageIndex = 1;
      imgs.forEach((img) => {
        if (isLikelyUiIcon(img)) return;
        const alt = (img.getAttribute?.("alt") || "").trim();
        const src = (img.getAttribute?.("src") || "").trim();
        const altMatch = alt.match(FILE_EXT_REGEX);
        const srcMatch = src.match(FILE_EXT_REGEX);
        if (altMatch) {
          addAttachment(altMatch[1], inferExtension(altMatch[1]), "Uploaded image");
        } else if (srcMatch) {
          addAttachment(srcMatch[1], inferExtension(srcMatch[1]), "Uploaded image");
        } else if (alt && alt.toLowerCase() !== "uploaded image") {
          addAttachment(alt, "image", "Uploaded image");
        } else {
          addAttachment(`uploaded-image-${imageIndex++}.png`, "image", "Uploaded image in chat");
        }
      });
    }

    return attachments;
  }

  function isSkippableUiElement(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toLowerCase();
    if (tag === "svg" || tag === "path" || tag === "style" || tag === "script" || tag === "noscript") {
      return true;
    }

    const testId = (el.getAttribute?.("data-testid") || "").toLowerCase();
    if (
      testId.includes("copy") ||
      testId.includes("feedback") ||
      testId.includes("thumb") ||
      testId.includes("action-bar") ||
      testId.includes("attachment") ||
      testId.includes("file-thumbnail")
    ) {
      return true;
    }

    if (tag === "button") {
      const label = (el.innerText || el.textContent || el.getAttribute?.("aria-label") || "")
        .trim()
        .toLowerCase();
      if (!label || UI_CHROME_LABELS.has(label) || label.length <= 24) {
        return true;
      }
    }

    const ariaHidden = el.getAttribute?.("aria-hidden");
    if (ariaHidden === "true" && tag !== "pre" && tag !== "code") {
      const txt = (el.innerText || el.textContent || "").trim();
      if (txt.length < 30 && !el.querySelector?.("pre, code, p")) {
        return true;
      }
    }

    return false;
  }

  function extractHeaderLabelWithoutButtons(el) {
    if (!el) return "";
    if (el.nodeType === 3) return el.nodeValue ?? el.textContent ?? "";
    if (el.nodeType !== 1) return "";
    const tag = el.tagName.toLowerCase();
    if (tag === "button" || tag === "svg" || tag === "path") return "";
    if (el.childNodes && el.childNodes.length > 0) {
      return Array.from(el.childNodes).map(extractHeaderLabelWithoutButtons).join(" ");
    }
    return el.innerText ?? el.textContent ?? "";
  }

  function detectCodeLanguage(preEl, codeEl) {
    const classes = `${codeEl?.className || ""} ${preEl?.className || ""}`;
    const langMatch = classes.match(/(?:language-|lang-)([a-z0-9_+-]+)/i);
    if (langMatch) return langMatch[1].toLowerCase();

    // Check ChatGPT / Claude header sibling inside <pre> or parent wrapper
    const prev = preEl?.previousElementSibling;
    if (prev) {
      const headerText = extractHeaderLabelWithoutButtons(prev)
        .trim()
        .split(/\s+/)[0]
        ?.toLowerCase();
      if (headerText && /^[a-z0-9+#-]{1,20}$/.test(headerText) && !UI_CHROME_LABELS.has(headerText)) {
        return headerText;
      }
    }

    // Check first line inside <pre> if it's just language + Copy / Copy code button
    const firstChild = preEl?.firstElementChild;
    if (firstChild && firstChild !== codeEl && firstChild.tagName?.toLowerCase() !== "code") {
      const t = extractHeaderLabelWithoutButtons(firstChild)
        .replace(/copy code|copy/gi, "")
        .trim()
        .split(/\s+/)[0]
        ?.toLowerCase();
      if (t && /^[a-z0-9+#-]{1,20}$/.test(t) && !UI_CHROME_LABELS.has(t)) return t;
    }

    return "";
  }

  function serializeTable(tableEl) {
    const rows = Array.from(tableEl.querySelectorAll?.("tr") || []);
    if (rows.length === 0) return "";
    const lines = rows.map((row) => {
      const cells = Array.from(row.querySelectorAll?.("th, td") || []);
      return `| ${cells.map((c) => (c.innerText || c.textContent || "").trim().replace(/\s+/g, " ")).join(" | ")} |`;
    });
    if (lines.length > 1) {
      const colCount = (rows[0].querySelectorAll?.("th, td") || []).length || 1;
      const sep = `| ${Array(colCount).fill("---").join(" | ")} |`;
      lines.splice(1, 0, sep);
    }
    return `\n${lines.join("\n")}\n`;
  }

  function serializeNodeToMarkdown(node) {
    if (!node) return "";
    if (node.nodeType === 3) {
      return node.nodeValue ?? node.textContent ?? "";
    }
    if (node.nodeType !== 1) return "";

    if (isSkippableUiElement(node)) return "";

    const tag = node.tagName.toLowerCase();

    if (tag === "br") return "\n";
    if (tag === "hr") return "\n---\n";

    if (tag === "pre") {
      const codeEl = node.querySelector?.("code") || node;
      const lang = detectCodeLanguage(node, codeEl);
      const codeText = (codeEl.textContent ?? codeEl.innerText ?? "").replace(/\n+$/, "");
      if (!codeText.trim()) return "";
      return `\n\`\`\`${lang}\n${codeText}\n\`\`\`\n`;
    }

    if (tag === "code") {
      const inline = (node.textContent ?? node.innerText ?? "").trim();
      return inline ? `\`${inline}\`` : "";
    }

    if (tag === "table") {
      return serializeTable(node);
    }

    const shadowChildren =
      node.shadowRoot && node.shadowRoot.childNodes && node.shadowRoot.childNodes.length > 0
        ? Array.from(node.shadowRoot.childNodes)
        : [];
    const lightChildren =
      node.childNodes && node.childNodes.length > 0 ? Array.from(node.childNodes) : [];
    const childNodes = shadowChildren.length > 0 ? shadowChildren : lightChildren;
    const inner =
      childNodes.length > 0
        ? childNodes.map(serializeNodeToMarkdown).join("")
        : node.innerText ?? node.textContent ?? "";

    if (!inner.trim()) return "";

    if (/^h[1-6]$/.test(tag)) {
      const level = "#".repeat(Number(tag[1]));
      return `\n${level} ${inner.trim()}\n`;
    }

    if (tag === "li") {
      const parentTag = node.parentElement?.tagName?.toLowerCase();
      if (parentTag === "ol") {
        const siblings = Array.from(node.parentElement?.children || []).filter(
          (c) => c.tagName?.toLowerCase() === "li"
        );
        const idx = Math.max(1, siblings.indexOf(node) + 1);
        return `${idx}. ${inner.trim()}\n`;
      }
      return `- ${inner.trim()}\n`;
    }

    if (tag === "ul" || tag === "ol") {
      return `\n${inner.trim()}\n`;
    }

    if (tag === "blockquote") {
      const quoted = inner
        .trim()
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n");
      return `\n${quoted}\n`;
    }

    if (tag === "strong" || tag === "b") return `**${inner.trim()}**`;
    if (tag === "em" || tag === "i") return `*${inner.trim()}*`;

    if (tag === "p" || tag === "div" || tag === "section" || tag === "article") {
      return `\n${inner.trim()}\n`;
    }

    return inner;
  }

  function cleanMarkdownText(raw) {
    return String(raw || "")
      .replace(/\r\n/g, "\n")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function extractMessageMarkdown(el) {
    if (!el) return "";
    const serialized = serializeNodeToMarkdown(el);
    const cleaned = cleanMarkdownText(serialized);
    const rawInner = cleanMarkdownText(el.innerText || el.textContent || "");
    if (cleaned.length >= 10 || cleaned.length >= rawInner.length) {
      return cleaned;
    }
    return rawInner;
  }

  function buildConversationPayload(turns, sourceAI) {
    const detectedFilesMap = new Map();
    const formattedTurns = [];

    turns.forEach((turn, idx) => {
      const role = turn.role === "User" ? "User" : "Assistant";
      const attachments = Array.isArray(turn.attachments) ? turn.attachments : [];
      attachments.forEach((att) => {
        const key = att.filename.toLowerCase();
        if (!detectedFilesMap.has(key)) {
          detectedFilesMap.set(key, { ...att, turnIndex: idx + 1 });
        }
      });

      const attachmentLines = attachments.map(
        (att) =>
          `[${att.role === "user" ? "User Uploaded File" : "Attachment"}: ${att.filename}${
            att.fileType ? ` (${att.fileType})` : ""
          }]`
      );

      const bodyParts = [];
      if (attachmentLines.length > 0) bodyParts.push(attachmentLines.join("\n"));
      if (turn.text) bodyParts.push(turn.text);

      const combined = bodyParts.join("\n").trim();
      if (combined) {
        formattedTurns.push(`${role}:\n${combined}`);
      }
    });

    const text = formattedTurns.join("\n\n");
    return {
      version: "0.2.0",
      text,
      charCount: text.length,
      messageCount: formattedTurns.length,
      sourceAI,
      detectedFiles: Array.from(detectedFilesMap.values()),
    };
  }

  function extractReadableFallback(doc, sourceAI) {
    const candidates = [
      doc.querySelector?.("main"),
      doc.querySelector?.("[role='main']"),
      doc.querySelector?.("chat-window"),
      doc.querySelector?.("infinite-scroller"),
      doc.querySelector?.(".conversation-container"),
      doc.querySelector?.("#thread"),
    ].filter(Boolean);

    for (const container of candidates) {
      const text = extractMessageMarkdown(container);
      if (text && text.length >= 15) {
        return {
          version: "0.2.0",
          text,
          charCount: text.length,
          messageCount: 1,
          sourceAI,
          detectedFiles: extractTurnAttachments(container, "User"),
        };
      }
    }

    // Last resort: scan direct body content excluding nav/aside/sidebar/header/footer
    const body = doc.body;
    if (!body) return buildConversationPayload([], sourceAI);

    const blocks = [];
    const skipTags = new Set(["nav", "aside", "header", "footer", "script", "style", "noscript"]);
    const walkBody = (el) => {
      if (!el) return;
      if (el.nodeType === 3) {
        const t = (el.nodeValue || "").trim();
        if (t) blocks.push(t);
        return;
      }
      if (el.nodeType !== 1) return;
      const tag = (el.tagName || "").toLowerCase();
      if (skipTags.has(tag)) return;
      const role = (el.getAttribute?.("role") || "").toLowerCase();
      const testId = (el.getAttribute?.("data-testid") || "").toLowerCase();
      const cls = (el.className || "").toString().toLowerCase();
      if (
        role === "navigation" ||
        role === "complementary" ||
        testId.includes("sidebar") ||
        cls.includes("sidebar")
      ) {
        return;
      }
      const children = Array.from(el.children || []);
      if (children.length === 0 || tag === "main" || tag === "article") {
        const md = extractMessageMarkdown(el);
        if (md) blocks.push(md);
      } else {
        children.forEach(walkBody);
      }
    };

    Array.from(body.children || []).forEach(walkBody);
    const fallbackText = cleanMarkdownText(blocks.join("\n\n")) || cleanMarkdownText(body.innerText || body.textContent || "");
    return {
      version: "0.2.0",
      text: fallbackText,
      charCount: fallbackText.length,
      messageCount: fallbackText ? 1 : 0,
      sourceAI,
      detectedFiles: extractTurnAttachments(body, "User"),
    };
  }

  function getChatGPTConversation(doc = document) {
    const turnContainers = filterTopLevelElements(
      doc.querySelectorAll("[data-testid^='conversation-turn'], article[data-turn], article[data-testid*='turn']")
    );

    if (turnContainers.length > 0) {
      const turns = turnContainers
        .map((turnEl, idx) => {
          const roleEl = turnEl.querySelector?.("[data-message-author-role], [data-turn]");
          const rawRole =
            turnEl.getAttribute?.("data-turn") ||
            roleEl?.getAttribute?.("data-message-author-role") ||
            roleEl?.getAttribute?.("data-turn");
          let role = rawRole === "user" ? "User" : rawRole === "assistant" ? "Assistant" : null;
          if (!role) {
            const headText = (turnEl.innerText || turnEl.textContent || "").slice(0, 60).toLowerCase();
            if (headText.includes("you said")) role = "User";
            else if (headText.includes("chatgpt said")) role = "Assistant";
            else role = idx % 2 === 0 ? "User" : "Assistant";
          }
          const attachments = extractTurnAttachments(turnEl, role);
          const roleText = roleEl ? extractMessageMarkdown(roleEl) : "";
          const text = roleText || extractMessageMarkdown(turnEl);
          return { role, text, attachments };
        })
        .filter((t) => t.text || t.attachments.length > 0);

      if (turns.length > 0) {
        return buildConversationPayload(turns, "chatgpt");
      }
    }

    const messages = filterTopLevelElements(
      doc.querySelectorAll("[data-message-author-role], [data-turn='user'], [data-turn='assistant'], main article")
    );
    if (messages.length > 0) {
      const turns = messages
        .map((msg, idx) => {
          const rawRole = msg.getAttribute?.("data-message-author-role") || msg.getAttribute?.("data-turn");
          const role =
            rawRole === "user"
              ? "User"
              : rawRole === "assistant"
              ? "Assistant"
              : idx % 2 === 0
              ? "User"
              : "Assistant";
          const attachments = extractTurnAttachments(msg, role);
          const text = extractMessageMarkdown(msg);
          return { role, text, attachments };
        })
        .filter((t) => t.text || t.attachments.length > 0);

      if (turns.length > 0) {
        return buildConversationPayload(turns, "chatgpt");
      }
    }

    return extractReadableFallback(doc, "chatgpt");
  }

  function getClaudeConversation(doc = document) {
    let messages = filterTopLevelElements(
      doc.querySelectorAll(
        "[data-testid='human-turn'], [data-testid='ai-turn'], [data-testid='user-message'], [data-testid='assistant-message'], .font-claude-response, .font-claude-message, .font-user-message"
      )
    );

    if (messages.length === 0) {
      messages = filterTopLevelElements(
        doc.querySelectorAll("[data-test-render-count], [data-is-streaming]")
      );
    }

    if (messages.length === 0) {
      return extractReadableFallback(doc, "claude");
    }

    const turns = messages
      .map((msg, idx) => {
        const testId = (msg.getAttribute?.("data-testid") || "").toLowerCase();
        const cls = (msg.className || "").toString().toLowerCase();
        const isHuman =
          testId === "human-turn" ||
          testId === "user-message" ||
          cls.includes("font-user-message") ||
          Boolean(msg.closest?.("[data-testid='human-turn'], [data-testid='user-message']")) ||
          Boolean(msg.querySelector?.("[data-testid='user-message']"));
        const isAssistant =
          testId === "ai-turn" ||
          testId === "assistant-message" ||
          cls.includes("font-claude") ||
          msg.getAttribute?.("data-is-streaming") !== null;
        const role = isHuman ? "User" : isAssistant ? "Assistant" : idx % 2 === 0 ? "User" : "Assistant";
        const turnRoot = msg.closest?.("[data-testid='human-turn'], [data-testid='ai-turn'], [data-test-render-count]") || msg;
        const attachments = extractTurnAttachments(turnRoot, role);
        let text = extractMessageMarkdown(msg);

        // Include artifact cards if referenced in turn
        const artifacts = turnRoot.querySelectorAll?.("[data-testid*='artifact'], [class*='artifact-block']");
        if (artifacts && artifacts.length > 0) {
          const artifactLabels = Array.from(artifacts)
            .map((a) => (a.innerText || a.textContent || "").trim().split("\n")[0])
            .filter(Boolean)
            .map((title) => `[Claude Artifact: ${title}]`);
          if (artifactLabels.length > 0) {
            text = `${text}\n${artifactLabels.join("\n")}`.trim();
          }
        }

        return { role, text, attachments };
      })
      .filter((t) => t.text || t.attachments.length > 0);

    return turns.length > 0 ? buildConversationPayload(turns, "claude") : extractReadableFallback(doc, "claude");
  }

  function getGeminiConversation(doc = document) {
    // Query top-level Gemini message tags first to avoid matching nested .message-content twice
    let messages = filterTopLevelElements(doc.querySelectorAll("user-query, model-response"));

    if (messages.length === 0) {
      messages = filterTopLevelElements(
        doc.querySelectorAll(
          "user-query-content, model-response-text, .user-query-container, .response-container, .conversation-container .message-content, message-content"
        )
      );
    }

    if (messages.length === 0) {
      return extractReadableFallback(doc, "gemini");
    }

    const turns = messages
      .map((msg) => {
        const tag = (msg.tagName || "").toLowerCase();
        let role = "User";
        if (
          tag === "model-response" ||
          tag === "model-response-text" ||
          msg.closest?.("model-response")
        ) {
          role = "Assistant";
        } else if (
          tag === "user-query" ||
          tag === "user-query-content" ||
          msg.closest?.("user-query")
        ) {
          role = "User";
        } else {
          const cls = (msg.className || "").toString().toLowerCase();
          if (cls.includes("model") || cls.includes("response") || cls.includes("assistant")) {
            role = "Assistant";
          }
        }
        const attachments = extractTurnAttachments(msg, role);
        const text = extractMessageMarkdown(msg);
        return { role, text, attachments };
      })
      .filter((t) => t.text || t.attachments.length > 0);

    return turns.length > 0 ? buildConversationPayload(turns, "gemini") : extractReadableFallback(doc, "gemini");
  }

  function getGrokConversation(doc = document) {
    const messageElements = filterTopLevelElements(
      doc.querySelectorAll(
        "[data-testid*='message'], [data-testid*='turn'], [class*='message-bubble'], [class*='conversation'] [class*='message']"
      )
    );

    if (messageElements.length === 0) {
      return extractReadableFallback(doc, "grok");
    }

    const turns = messageElements
      .map((el, index) => {
        const meta = `${el.getAttribute?.("data-message-author-role") || ""} ${
          el.getAttribute?.("data-testid") || ""
        } ${el.className || ""}`.toLowerCase();

        let role;
        if (meta.includes("user") || meta.includes("human") || meta.includes("items-end") || meta.includes("justify-end")) {
          role = "User";
        } else if (meta.includes("assistant") || meta.includes("grok") || meta.includes("model") || meta.includes("bot")) {
          role = "Assistant";
        } else {
          role = index % 2 === 0 ? "User" : "Assistant";
        }

        const attachments = extractTurnAttachments(el, role);
        const text = extractMessageMarkdown(el);
        return { role, text, attachments };
      })
      .filter((t) => t.text || t.attachments.length > 0);

    return turns.length > 0 ? buildConversationPayload(turns, "grok") : extractReadableFallback(doc, "grok");
  }

  function detectProviderFromHostname(hostname) {
    const h = String(hostname || "").toLowerCase();
    if (h.includes("chatgpt.com") || h.includes("openai.com")) return "chatgpt";
    if (h.includes("claude.ai")) return "claude";
    if (h.includes("gemini.google.com")) return "gemini";
    if (h.includes("grok.com")) return "grok";
    return "other";
  }

  function getConversationPayload(doc = document, hostname = window.location.hostname) {
    const provider = detectProviderFromHostname(hostname);
    try {
      let payload;
      if (provider === "chatgpt") payload = getChatGPTConversation(doc);
      else if (provider === "claude") payload = getClaudeConversation(doc);
      else if (provider === "gemini") payload = getGeminiConversation(doc);
      else if (provider === "grok") payload = getGrokConversation(doc);
      else payload = extractReadableFallback(doc, provider);

      if (!payload?.text || payload.text.trim().length < 20) {
        const fallback = extractReadableFallback(doc, provider);
        if (fallback.text && fallback.text.length > (payload?.text?.length || 0)) {
          return fallback;
        }
      }
      return payload;
    } catch (err) {
      console.error("ContextBridge: Error reading conversation", err);
    }
    return buildConversationPayload([], provider);
  }

  function getConversationText() {
    return getConversationPayload().text;
  }

  function decodeBase64Utf8(encoded) {
    const base64 = decodeURIComponent(encoded);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function findChatInputElement(hostname = window.location.hostname, doc = document) {
    const provider = detectProviderFromHostname(hostname);
    const selectorsByProvider = {
      chatgpt: [
        "#prompt-textarea",
        "div.ProseMirror[contenteditable='true']",
        "textarea[data-id]",
        "textarea",
      ],
      claude: [
        "div.ProseMirror[contenteditable='true']",
        "fieldset div[contenteditable='true']",
        "div[contenteditable='true']",
      ],
      gemini: [
        "rich-textarea div[contenteditable='true']",
        ".ql-editor[contenteditable='true']",
        "div[contenteditable='true'][role='textbox']",
        ".textarea-container textarea",
        "textarea",
      ],
      grok: [
        "textarea[placeholder]",
        "textarea",
        "div[contenteditable='true']",
      ],
      other: ["textarea", "div[contenteditable='true']"],
    };

    const list = selectorsByProvider[provider] || selectorsByProvider.other;
    for (const sel of list) {
      const el = doc.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  function insertPromptIntoInput(inputEl, promptText) {
    if (!inputEl || !promptText) return false;
    inputEl.focus();

    const tag = (inputEl.tagName || "").toLowerCase();
    if (tag === "textarea" || tag === "input") {
      const proto = tag === "textarea" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
      if (descriptor && descriptor.set) {
        descriptor.set.call(inputEl, promptText);
      } else {
        inputEl.value = promptText;
      }
      inputEl.dispatchEvent(new Event("input", { bubbles: true }));
      inputEl.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }

    // Contenteditable editors (ProseMirror, Quill, Lexical)
    try {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(inputEl);
      selection.removeAllRanges();
      selection.addRange(range);
    } catch {}

    // Try execCommand first
    let inserted = false;
    try {
      inserted = document.execCommand("insertText", false, promptText);
    } catch {}

    // Verify it actually took effect
    if (!inserted || !(inputEl.textContent || "").trim()) {
      // Fallback: populate paragraph nodes and fire InputEvent
      inputEl.textContent = "";
      const lines = promptText.split("\n");
      lines.forEach((line) => {
        const p = document.createElement("p");
        if (line) {
          p.textContent = line;
        } else {
          p.appendChild(document.createElement("br"));
        }
        inputEl.appendChild(p);
      });
      inputEl.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: promptText }));
      inputEl.dispatchEvent(new Event("change", { bubbles: true }));
    }

    return true;
  }

  function showToast(message, subMessage) {
    try {
      const existing = document.getElementById("contextbridge-toast");
      if (existing) existing.remove();

      const toast = document.createElement("div");
      toast.id = "contextbridge-toast";
      toast.style.cssText = [
        "position:fixed",
        "bottom:20px",
        "right:20px",
        "z-index:2147483647",
        "max-width:360px",
        "background:#FFFFFF",
        "color:#0A0A0A",
        "padding:12px 16px",
        "border-radius:8px",
        "border:1px solid #0A0A0A",
        "box-shadow:0 12px 30px rgba(0,0,0,0.12)",
        "font-family:-apple-system,BlinkMacSystemFont,Inter,sans-serif",
        "font-size:13px",
        "line-height:1.45",
      ].join(";");

      const titleEl = document.createElement("div");
      titleEl.style.cssText = "font-weight:700;color:#0A0A0A;margin-bottom:4px;display:flex;justify-content:space-between;align-items:center;gap:12px;";
      titleEl.textContent = "ContextBridge";

      const closeBtn = document.createElement("button");
      closeBtn.textContent = "Close";
      closeBtn.style.cssText = "background:#FAFAFA;border:1px solid #E5E5E5;border-radius:5px;color:#525252;cursor:pointer;font-size:11px;font-weight:600;padding:2px 7px;";
      closeBtn.onclick = () => toast.remove();
      titleEl.appendChild(closeBtn);

      const msgEl = document.createElement("div");
      msgEl.textContent = message;

      toast.appendChild(titleEl);
      toast.appendChild(msgEl);

      if (subMessage) {
        const subEl = document.createElement("div");
        subEl.style.cssText = "margin-top:8px;padding:7px 9px;border-radius:6px;background:rgba(217,72,15,0.07);border:1px solid rgba(217,72,15,0.3);border-left:3px solid #D9480F;color:#0A0A0A;font-size:12px;font-weight:500;";
        subEl.textContent = subMessage;
        toast.appendChild(subEl);
      }

      document.body.appendChild(toast);
      setTimeout(() => {
        if (toast.parentNode) toast.remove();
      }, 12000);
    } catch {}
  }

  function waitForInputAndInsert(promptText, reuploadFiles) {
    const reuploadNotice =
      Array.isArray(reuploadFiles) && reuploadFiles.length > 0
        ? `Remember to re-upload: ${reuploadFiles.map((f) => f.filename || f).join(", ")}`
        : "";

    const tryInsert = () => {
      const inputEl = findChatInputElement();
      if (!inputEl) return false;
      const ok = insertPromptIntoInput(inputEl, promptText);
      if (ok) {
        showToast("Handoff prompt pasted into chat box. Review & send!", reuploadNotice);
      }
      return ok;
    };

    if (tryInsert()) return;

    let done = false;
    const observer = new MutationObserver(() => {
      if (done) return;
      if (tryInsert()) {
        done = true;
        observer.disconnect();
      }
    });

    observer.observe(document.documentElement || document.body, {
      childList: true,
      subtree: true,
    });

    setTimeout(() => {
      if (!done) {
        observer.disconnect();
        showToast(
          "Chat input wasn't ready for auto-paste. Please paste from clipboard (Ctrl+V / Cmd+V).",
          reuploadNotice
        );
      }
    }, 15000);
  }

  async function handleAutoPaste() {
    if (typeof window === "undefined") return;
    const urlParams = new URLSearchParams(window.location.search);
    const transferId = urlParams.get("cb_transfer");
    const encodedPrompt = urlParams.get("cb_prompt");
    const clipboardFlag = urlParams.get("cb_clipboard");

    if (!transferId && !encodedPrompt && !clipboardFlag) return;

    // Clean query string without losing pathname
    try {
      const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
      window.history.replaceState({ path: newUrl }, "", newUrl);
    } catch {}

    if (transferId && typeof chrome !== "undefined" && chrome.storage?.local) {
      try {
        const key = `cb_transfer_${transferId}`;
        const stored = await chrome.storage.local.get(key);
        const payload = stored[key];
        await chrome.storage.local.remove(key);
        if (payload?.prompt) {
          waitForInputAndInsert(payload.prompt, payload.reuploadFiles);
          return;
        }
      } catch (err) {
        console.error("ContextBridge: Failed to load transfer payload", err);
      }
    }

    if (encodedPrompt) {
      try {
        const promptText = decodeBase64Utf8(encodedPrompt);
        waitForInputAndInsert(promptText);
        return;
      } catch (err) {
        console.error("ContextBridge: Failed to decode cb_prompt", err);
      }
    }

    if (clipboardFlag) {
      showToast(
        "Full handoff prompt is copied to your clipboard — press Ctrl+V (or Cmd+V) in the chat box to paste.",
        "If your previous chat had uploaded files, attach them before sending."
      );
    }
  }

  if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
      if (request.action === "getConversation") {
        const payload = getConversationPayload();
        sendResponse(payload);
      } else if (request.action === "pastePrompt" && request.prompt) {
        const inputEl = findChatInputElement();
        if (inputEl && insertPromptIntoInput(inputEl, request.prompt)) {
          const reuploadNotice =
            Array.isArray(request.reuploadFiles) && request.reuploadFiles.length > 0
              ? `Remember to re-upload: ${request.reuploadFiles.map((f) => f.filename || f).join(", ")}`
              : "";
          showToast("Handoff prompt pasted into this chat!", reuploadNotice);
          sendResponse({ ok: true });
        } else {
          sendResponse({ ok: false, error: "Could not locate chat input box on this page." });
        }
      }
      return true;
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "complete" || document.readyState === "interactive") {
      handleAutoPaste();
    } else {
      document.addEventListener("DOMContentLoaded", handleAutoPaste);
    }
  }

  const exported = {
    filterTopLevelElements,
    extractTurnAttachments,
    serializeNodeToMarkdown,
    getChatGPTConversation,
    getClaudeConversation,
    getGeminiConversation,
    getGrokConversation,
    getConversationPayload,
    getConversationText,
    detectProviderFromHostname,
    findChatInputElement,
    decodeBase64Utf8,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  } else {
    root.ContextBridgeContent = exported;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
