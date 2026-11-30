import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { h, createDocument } from "./helpers/mini-dom.mjs";

const require = createRequire(import.meta.url);
const contentScript = require("../extension/content/content.js");
const processorMod = require("../.tmp-test/lib/ai/processor.js");
const generatorsMod = require("../.tmp-test/lib/prompts/generators.js");

test("Cycle 2.1: Multi-chunk pivot removes superseded tech stack & completed tasks from pending_tasks", () => {
  const chunk1 = processorMod.normalizeStructuredContext({
    title: "Backend Pivot",
    summary: "Started with Express.js and MongoDB.",
    technical_stack: ["Express.js", "MongoDB", "Node.js"],
    accepted_suggestions: [{ suggestion: "Use MongoDB Atlas" }],
    pending_tasks: ["Set up database connection", "Build auth endpoints"],
    completed_tasks: [],
    current_state: { phase: "Setup", progressSummary: "Initial" },
  });

  const chunk2 = processorMod.normalizeStructuredContext({
    title: "Backend Pivot",
    summary: "Switched to Fastify and PostgreSQL.",
    technical_stack: ["Fastify", "PostgreSQL", "Prisma", "Node.js"],
    rejected_options: [
      { option: "Express.js", reason: "Switched to Fastify" },
      { option: "MongoDB", reason: "Switched to PostgreSQL" },
    ],
    completed_tasks: ["Set up database connection"],
    pending_tasks: ["Write integration tests"],
    current_state: { phase: "Implementation", progressSummary: "DB connected" },
  });

  const merged = processorMod.mergeStructuredContexts([chunk1, chunk2], "Backend Pivot");

  assert.ok(!merged.technical_stack.includes("Express.js"), "Rejected Express.js should be removed from active tech stack");
  assert.ok(!merged.technical_stack.includes("MongoDB"), "Rejected MongoDB should be removed from active tech stack");
  assert.ok(merged.technical_stack.includes("Fastify"));
  assert.ok(merged.technical_stack.includes("PostgreSQL"));
  assert.ok(!merged.pending_tasks.includes("Set up database connection"), "Completed task should be removed from pending_tasks");
  assert.ok(merged.pending_tasks.includes("Build auth endpoints"));
  assert.ok(merged.pending_tasks.includes("Write integration tests"));
});

test("Cycle 2.2: ChatGPT code block header with 'Copy' button does not pollute detected language", () => {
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
          h(
            "pre",
            {},
            h("div", { class: "header" }, h("span", {}, "python"), h("button", {}, "Copy")),
            h("div", {}, h("code", { class: "hljs" }, "def hello():\n    return 42"))
          )
        )
      )
    )
  );

  const payload = contentScript.getConversationPayload(doc, "chatgpt.com");
  assert.match(payload.text, /```python\ndef hello\(\):\n    return 42\n```/);
  assert.doesNotMatch(payload.text, /```pythoncopy/i);
});

test("Cycle 2.3: Uploaded files with spaces and parentheses survive DOM extraction and transcript marker parsing", () => {
  const doc = createDocument(
    h(
      "main",
      {},
      h(
        "div",
        { "data-testid": "conversation-turn-1" },
        h("div", { "data-testid": "file-attachment" }, "Quarterly Report (Final).pdf"),
        h("img", { src: "blob:https://chatgpt.com/img1", alt: "" }),
        h("div", { "data-message-author-role": "user" }, "")
      )
    )
  );

  const payload = contentScript.getConversationPayload(doc, "chatgpt.com");
  const filenames = payload.detectedFiles.map((f) => f.filename);
  assert.ok(filenames.includes("Quarterly Report (Final).pdf"), `Got: ${JSON.stringify(filenames)}`);
  assert.ok(filenames.includes("uploaded-image-1.png"), "Image-only turn must still record uploaded image");

  const normalized = processorMod.normalizeStructuredContext({}, "File Test", undefined, payload.text);
  const parsedNames = normalized.uploaded_files.map((f) => f.filename);
  assert.ok(
    parsedNames.includes("Quarterly Report (Final).pdf"),
    `Transcript marker truncated filename: ${JSON.stringify(parsedNames)}`
  );
});

test("Cycle 2.4: Gemini retry rotates API keys on 429, falls back models on 503, repairs JSON, and rejects empty candidate responses", async () => {
  const calls = [];
  const mockFetch = async (url) => {
    calls.push(url);
    if (calls.length === 1) {
      return { ok: false, status: 429, text: async () => "rate limit" };
    }
    if (calls.length === 2) {
      return { ok: false, status: 503, text: async () => "model overloaded" };
    }
    if (calls.length === 3) {
      // Empty / safety-blocked candidate should NOT silently succeed as blank context!
      return { ok: true, json: async () => ({ candidates: [{ finishReason: "SAFETY" }] }) };
    }
    return {
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: 'Here is the JSON:\n```json\n{\n  "title": "Recovered Context",\n  "summary": "Worked after retries",\n  "requirements": ["Req A",],\n}\n```',
                },
              ],
            },
          },
        ],
      }),
    };
  };

  const processor = new processorMod.GeminiContextProcessor(["key-1", "key-2"], {
    fetchImpl: mockFetch,
    retryDelayMs: 0,
  });

  const res = await processor.analyzeConversation("User:\nNeed Req A\nAssistant:\nOkay.");
  assert.equal(calls.length, 4, `Expected 4 calls (including retry on empty candidate), got ${calls.length}`);
  assert.match(calls[1], /key=key-2/, "Should rotate to key-2 after 429");
  assert.equal(res.structured.title, "Recovered Context");
  assert.deepEqual(res.structured.requirements, ["Req A"]);
});

test("Cycle 2.5: Legacy partial DB context works safely and compact mode is materially shorter than full mode", () => {
  const legacyRaw = {
    title: "Legacy Context",
    summary: "Built a CLI tool.",
    requirements: ["Must export CSV"],
    decisions: ["Use commander.js"],
    code_snippets: [
      Array(40).fill("console.log('line of code in a big script');").join("\n"),
    ],
    // Intentionally missing project, current_state, uploaded_files, accepted_suggestions, rejected_options
  };

  const normalized = processorMod.normalizeStructuredContext(legacyRaw);
  const fullPrompt = generatorsMod.generatePromptForProvider("claude", normalized, "full");
  const balancedPrompt = generatorsMod.generatePromptForProvider("claude", normalized, "balanced");
  const compactPrompt = generatorsMod.generatePromptForProvider("claude", normalized, "compact");

  assert.match(fullPrompt.content, /Must export CSV/);
  assert.match(fullPrompt.content, /console\.log\('line of code/);
  assert.match(compactPrompt.content, /Must export CSV/);
  assert.doesNotMatch(compactPrompt.content, /console\.log\('line of code/);
  assert.ok(compactPrompt.characterCount < fullPrompt.characterCount);
  assert.ok(balancedPrompt.characterCount <= fullPrompt.characterCount);
});
