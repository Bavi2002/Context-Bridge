import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { h, createDocument } from "./helpers/mini-dom.mjs";

const require = createRequire(import.meta.url);
const contentScript = require("../extension/content/content.js");
const processorMod = require("../.tmp-test/lib/ai/processor.js");
const generatorsMod = require("../.tmp-test/lib/prompts/generators.js");

function encodeUtf8Base64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return encodeURIComponent(btoa(binary));
}

test("Cycle 3.1: Provider detection, chat input lookup, and UTF-8 prompt decoding round-trip cleanly", () => {
  assert.equal(contentScript.detectProviderFromHostname("chatgpt.com"), "chatgpt");
  assert.equal(contentScript.detectProviderFromHostname("claude.ai"), "claude");
  assert.equal(contentScript.detectProviderFromHostname("gemini.google.com"), "gemini");
  assert.equal(contentScript.detectProviderFromHostname("grok.com"), "grok");

  const chatgptDoc = createDocument(h("div", {}, h("div", { id: "prompt-textarea", contenteditable: "true" })));
  const claudeDoc = createDocument(h("div", {}, h("div", { class: "ProseMirror", contenteditable: "true" })));
  const geminiDoc = createDocument(h("div", {}, h("rich-textarea", {}, h("div", { contenteditable: "true" }))));
  const grokDoc = createDocument(h("div", {}, h("textarea", { placeholder: "Ask anything" })));

  assert.ok(contentScript.findChatInputElement("chatgpt.com", chatgptDoc));
  assert.ok(contentScript.findChatInputElement("claude.ai", claudeDoc));
  assert.ok(contentScript.findChatInputElement("gemini.google.com", geminiDoc));
  assert.ok(contentScript.findChatInputElement("grok.com", grokDoc));

  const original = "Continue from → Phase 2 ⚠️ `npm run build` & 日本語 & $HOME";
  const encoded = encodeUtf8Base64(original);
  const decoded = contentScript.decodeBase64Utf8(encoded);
  assert.equal(decoded, original);
});

test("Cycle 3.2: Markdown tables, numbered lists, bullet lists, and inline code are preserved", () => {
  const doc = createDocument(
    h(
      "main",
      {},
      h(
        "div",
        { "data-testid": "conversation-turn-1" },
        h(
          "div",
          { "data-message-author-role": "assistant" },
          h("h2", {}, "Architecture Comparison"),
          h(
            "table",
            {},
            h("tr", {}, h("th", {}, "Option"), h("th", {}, "Latency")),
            h("tr", {}, h("td", {}, "PostgreSQL"), h("td", {}, "12ms"))
          ),
          h("ol", {}, h("li", {}, "Run ", h("code", {}, "npx prisma migrate")), h("li", {}, "Start worker"))
        )
      )
    )
  );

  const payload = contentScript.getConversationPayload(doc, "chatgpt.com");
  assert.match(payload.text, /## Architecture Comparison/);
  assert.match(payload.text, /\| Option \| Latency \|\n\| --- \| --- \|\n\| PostgreSQL \| 12ms \|/);
  assert.match(payload.text, /1\. Run `npx prisma migrate`/);
  assert.match(payload.text, /2\. Start worker/);
});

test("Cycle 3.3: Gemini 400 responseMimeType rejection retries cleanly without responseMimeType", async () => {
  const bodies = [];
  const mockFetch = async (_url, init) => {
    const parsedBody = JSON.parse(init.body);
    bodies.push(parsedBody);
    if (bodies.length === 1) {
      return {
        ok: false,
        status: 400,
        text: async () => "Invalid JSON payload: responseMimeType is not supported",
      };
    }
    return {
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    title: "Fallback Success",
                    summary: "Succeeded without responseMimeType",
                    requirements: ["Keep exact schema"],
                  }),
                },
              ],
            },
          },
        ],
      }),
    };
  };

  const processor = new processorMod.GeminiContextProcessor(["key-1"], {
    fetchImpl: mockFetch,
    retryDelayMs: 0,
  });

  const res = await processor.analyzeConversation("User:\nKeep exact schema.\nAssistant:\nDone.");
  assert.equal(bodies.length, 2);
  assert.equal(bodies[0].generationConfig.responseMimeType, "application/json");
  assert.equal(bodies[1].generationConfig.responseMimeType, undefined);
  assert.equal(res.structured.title, "Fallback Success");
});

test("Cycle 3.4: Reference codebase files and assistant-generated files do not trigger user re-upload warnings", () => {
  const ctx = processorMod.normalizeStructuredContext({
    title: "Code Review",
    summary: "Reviewed repo files and generated a patch.",
    files: ["app/page.tsx", "lib/types.ts"],
    uploaded_files: [
      {
        filename: "generated_patch.diff",
        fileType: "diff",
        uploadedBy: "assistant",
        extractedSummary: "Patch generated by AI",
        reuploadRequired: false,
      },
      {
        filename: "error_logs.txt",
        fileType: "txt",
        uploadedBy: "user",
        extractedSummary: "Production crash logs from 14:00 UTC",
        reuploadRequired: true,
      },
    ],
    requirements: ["Fix memory leak in worker"],
  });

  const reuploads = generatorsMod.getReuploadFiles(ctx);
  assert.deepEqual(
    reuploads.map((f) => f.filename),
    ["error_logs.txt"]
  );

  const prompt = generatorsMod.generateUniversalPrompt(ctx, "full");
  assert.match(prompt.content, /error_logs\.txt/);
  assert.match(prompt.content, /app\/page\.tsx/);
  assert.doesNotMatch(prompt.content, /previously uploaded \[.*generated_patch\.diff/);
});

test("Cycle 3.5: Modern ChatGPT data-turn & article DOM + Shadow DOM + sidebar-excluding body fallback never return empty on populated pages", () => {
  // 1) ChatGPT using <article data-turn="..."> without [data-message-author-role]
  const chatgptTurnDoc = createDocument(
    h(
      "main",
      {},
      h("article", { "data-turn": "user" }, h("p", {}, "Explain why Redis streams fit this pipeline.")),
      h("article", { "data-turn": "assistant" }, h("p", {}, "Redis streams support consumer groups and ACKs."))
    )
  );
  const gptRes = contentScript.getConversationPayload(chatgptTurnDoc, "chatgpt.com");
  assert.equal(gptRes.messageCount, 2);
  assert.match(gptRes.text, /User:\nExplain why Redis streams/);
  assert.match(gptRes.text, /Assistant:\nRedis streams support consumer groups/);

  // 2) Gemini web component with shadowRoot
  const shadowHostUser = h("user-query", {});
  shadowHostUser.shadowRoot = h("div", {}, h("p", {}, "Compare Vitest vs Node test runner in detail."));
  const shadowHostModel = h("model-response", {});
  shadowHostModel.shadowRoot = h("div", {}, h("p", {}, "Node's built-in test runner needs zero extra dependencies."));
  const geminiShadowDoc = createDocument(h("div", {}, shadowHostUser, shadowHostModel));
  const gemRes = contentScript.getConversationPayload(geminiShadowDoc, "gemini.google.com");
  assert.equal(gemRes.messageCount, 2);
  assert.match(gemRes.text, /Compare Vitest vs Node test runner/);
  assert.match(gemRes.text, /zero extra dependencies/);

  // 3) Unrecognized layout fallback excluding <nav> / <aside> sidebars
  const unknownLayoutDoc = createDocument(
    h(
      "body",
      {},
      h("nav", {}, "Old Chat 1\nOld Chat 2\nSettings"),
      h("aside", { class: "sidebar" }, "Upgrade plan"),
      h("div", { class: "thread-wrapper" }, h("p", {}, "We agreed to ship v2 on Friday with PostgreSQL migrations."))
    )
  );
  const fallbackRes = contentScript.getConversationPayload(unknownLayoutDoc, "claude.ai");
  assert.match(fallbackRes.text, /We agreed to ship v2 on Friday/);
  assert.doesNotMatch(fallbackRes.text, /Old Chat 1/);
  assert.doesNotMatch(fallbackRes.text, /Upgrade plan/);
});

test("Cycle 3.6: Chrome extension manifest obeys Chrome Web Store MV3 minimum-permission and HTTPS rules", () => {
  const manifest = require("../extension/manifest.json");
  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.description.length <= 132, "CWS description must be <= 132 chars");
  assert.ok(!manifest.permissions.includes("cookies"), "Unused 'cookies' permission must not be requested");
  assert.ok(
    manifest.host_permissions.every((h) => h.startsWith("https://")),
    "Required host_permissions must be HTTPS-only for Chrome Web Store"
  );
  assert.equal(manifest.optional_host_permissions, undefined, "Localhost or optional host permissions must be removed for production CWS submission");
  assert.ok(manifest.homepage_url?.startsWith("https://"));
});

test("Cycle 3.7: Groq fallback recovers from Gemini 429 and all-exhausted 429 returns clean 'Quota exceeded' message without raw JSON", async () => {
  const urlsCalled = [];
  const groqSuccessFetch = async (url) => {
    urlsCalled.push(String(url));
    if (String(url).includes("generativelanguage.googleapis.com")) {
      return {
        ok: false,
        status: 429,
        text: async () => '{"error":{"code":429,"message":"RESOURCE_EXHAUSTED raw details"}}',
      };
    }
    if (String(url).includes("api.groq.com")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  title: "Groq Recovered Context",
                  summary: "Extracted via Groq fallback.",
                  requirements: ["Support Groq fallback"],
                }),
              },
            },
          ],
        }),
      };
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const processorWithGroq = new processorMod.GeminiContextProcessor(["gemini-key-1"], {
    groqApiKeys: ["groq-key-1"],
    models: ["gemini-2.5-flash"],
    fetchImpl: groqSuccessFetch,
    retryDelayMs: 0,
  });

  const recovered = await processorWithGroq.analyzeConversation("User:\nUse Groq fallback.\nAssistant:\nDone.");
  assert.equal(recovered.structured.title, "Groq Recovered Context");
  assert.ok(urlsCalled.some((u) => u.includes("api.groq.com")), "Should fall back to Groq on Gemini 429");

  const all429Fetch = async () => ({
    ok: false,
    status: 429,
    text: async () => '{"error":{"code":429,"message":"secret raw google payload"}}',
  });

  const exhaustedProcessor = new processorMod.GeminiContextProcessor(["gemini-key-1"], {
    groqApiKeys: ["groq-key-1"],
    models: ["gemini-2.5-flash"],
    groqModels: ["llama-3.3-70b-versatile"],
    fetchImpl: all429Fetch,
    retryDelayMs: 0,
  });

  await assert.rejects(
    () => exhaustedProcessor.analyzeConversation("User:\nHello\nAssistant:\nHi"),
    (err) => {
      assert.equal(err.statusCode, 429);
      assert.match(err.message, /Quota exceeded/i);
      assert.doesNotMatch(err.message, /RESOURCE_EXHAUSTED|secret raw google payload|\{"error"/);
      return true;
    }
  );
});
