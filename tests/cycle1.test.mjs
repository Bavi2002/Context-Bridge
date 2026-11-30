import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { h, createDocument } from "./helpers/mini-dom.mjs";

const require = createRequire(import.meta.url);
const contentScript = require("../extension/content/content.js");
const processorMod = require("../.tmp-test/lib/ai/processor.js");
const generatorsMod = require("../.tmp-test/lib/prompts/generators.js");

test("Cycle 1.1: Gemini DOM extracts each turn once with accurate User/Assistant roles and fenced code", () => {
  const doc = createDocument(
    h(
      "div",
      { class: "conversation-container" },
      h(
        "user-query",
        {},
        h("div", { class: "message-content" }, h("p", {}, "Design a PostgreSQL schema for invoices with SLA < 200ms."))
      ),
      h(
        "model-response",
        {},
        h(
          "div",
          { class: "message-content" },
          h("p", {}, "Here is the indexed schema:"),
          h(
            "div",
            { class: "code-block" },
            h("div", {}, "sql"),
            h("button", { "aria-label": "Copy code" }, "Copy code"),
            h("pre", {}, h("code", { class: "language-sql" }, "CREATE TABLE invoices (\n  id UUID PRIMARY KEY\n);"))
          ),
          h("button", { "aria-label": "Good response" }, "Good response")
        )
      )
    )
  );

  const payload = contentScript.getConversationPayload(doc, "gemini.google.com");

  assert.equal(payload.sourceAI, "gemini");
  assert.equal(payload.messageCount, 2, "Must not double-count nested .message-content");
  assert.match(payload.text, /^User:\nDesign a PostgreSQL schema/m);
  assert.match(payload.text, /\nAssistant:\nHere is the indexed schema:/m);
  assert.match(payload.text, /```sql\nCREATE TABLE invoices \(\n  id UUID PRIMARY KEY\n\);\n```/);
  assert.doesNotMatch(payload.text, /Copy code/);
  assert.doesNotMatch(payload.text, /Good response/);
});

test("Cycle 1.2: ChatGPT DOM detects uploaded files (PDF/CSV/image) without flagging UI avatars", () => {
  const doc = createDocument(
    h(
      "main",
      {},
      h(
        "div",
        { "data-testid": "conversation-turn-1" },
        h("img", { src: "/avatars/user.png", alt: "User avatar", class: "avatar" }),
        h("div", { "data-testid": "file-attachment" }, "db_schema.sql"),
        h("div", { "data-testid": "file-attachment" }, "sales_q3.csv"),
        h("img", { src: "blob:https://chatgpt.com/123", alt: "wireframe.png" }),
        h(
          "div",
          { "data-message-author-role": "user" },
          h("p", {}, "Use these two files and the wireframe to build the API.")
        )
      ),
      h(
        "div",
        { "data-testid": "conversation-turn-2" },
        h(
          "div",
          { "data-message-author-role": "assistant" },
          h("p", {}, "I reviewed db_schema.sql and sales_q3.csv. Should we use Prisma + BullMQ?"),
          h("button", { "data-testid": "copy-turn-action-button" }, "Copy")
        )
      )
    )
  );

  const payload = contentScript.getConversationPayload(doc, "chatgpt.com");

  assert.equal(payload.sourceAI, "chatgpt");
  assert.equal(payload.messageCount, 2);
  const filenames = payload.detectedFiles.map((f) => f.filename);
  assert.deepEqual(filenames, ["db_schema.sql", "sales_q3.csv", "wireframe.png"]);
  assert.ok(!filenames.some((f) => f.toLowerCase().includes("avatar")), "Must ignore UI avatars");
  assert.match(payload.text, /\[User Uploaded File: db_schema\.sql \(sql\)\]/);
  assert.match(payload.text, /\[User Uploaded File: sales_q3\.csv \(csv\)\]/);
  assert.match(payload.text, /\[User Uploaded File: wireframe\.png \(png\)\]/);
});

test("Cycle 1.3: Claude DOM extracts turns once, preserves artifacts, and captures uploaded PDF", () => {
  const doc = createDocument(
    h(
      "main",
      {},
      h(
        "div",
        { "data-testid": "human-turn" },
        h("div", { "data-testid": "file-thumbnail" }, "architecture_v2.pdf"),
        h("div", { "data-testid": "user-message" }, h("p", {}, "Review our architecture PDF and list risks."))
      ),
      h(
        "div",
        { "data-testid": "ai-turn" },
        h(
          "div",
          { class: "font-claude-response" },
          h("p", {}, "Main risk is synchronous PDF parsing on request thread."),
          h("div", { "data-testid": "artifact-card" }, "Async Queue Design")
        )
      )
    )
  );

  const payload = contentScript.getConversationPayload(doc, "claude.ai");

  assert.equal(payload.messageCount, 2, "Must deduplicate nested human-turn + user-message");
  assert.equal(payload.detectedFiles.length, 1);
  assert.equal(payload.detectedFiles[0].filename, "architecture_v2.pdf");
  assert.match(payload.text, /\[Claude Artifact: Async Queue Design\]/);
  assert.match(payload.text, /User:\n\[User Uploaded File: architecture_v2\.pdf \(pdf\)\]/);
});

test("Cycle 1.4: Grok DOM distinguishes User vs Assistant turns and avoids nested duplication", () => {
  const doc = createDocument(
    h(
      "main",
      {},
      h(
        "div",
        { class: "conversation" },
        h("div", { class: "message items-end user-bubble" }, h("p", {}, "Build a rate limiter in Go.")),
        h(
          "div",
          { class: "message items-start assistant-bubble" },
          h("div", { class: "message-inner" }, h("pre", {}, h("code", { class: "language-go" }, "func Allow() bool { return true }")))
        )
      )
    )
  );

  const payload = contentScript.getConversationPayload(doc, "grok.com");
  assert.equal(payload.messageCount, 2);
  assert.match(payload.text, /^User:\nBuild a rate limiter in Go\./);
  assert.match(payload.text, /\nAssistant:\n```go\nfunc Allow\(\) bool \{ return true \}\n```/);
});

test("Cycle 1.5: End-to-end extraction + prompt generation preserves requirements, accepted AI suggestions, rejected options, uploaded files, and code snippets", async () => {
  const sampleConversation = `User:
[User Uploaded File: db_schema.sql (sql)]
[User Uploaded File: invoice_sample.pdf (pdf)]
I need an invoice processing API. Exact requirements:
1. Endpoint must be POST /api/v2/invoices
2. Response SLA < 200ms
3. Must support an offline retry queue.

Assistant:
I suggest two approaches:
1) Firebase Cloud Functions with Firestore
2) PostgreSQL + Redis BullMQ with 3 retries

User:
Do NOT use Firebase — too much vendor lock-in.
Yes, let's go with your PostgreSQL + Redis BullMQ suggestion, except set max retries to 5 and add a dead-letter queue.

Assistant:
Agreed! Here is the final worker config:
\`\`\`typescript
export const queueConfig = { maxRetries: 5, deadLetterQueue: "invoices_dlq" };
\`\`\`
Next we need to implement the webhook signature verifier.`;

  const mockGeminiPayload = {
    title: "Invoice Processing API",
    summary: "Designing a low-latency invoice processing API using PostgreSQL and Redis BullMQ.",
    project: { name: "Invoice API", description: "Async invoice processor", goal: "Process invoices under 200ms SLA" },
    requirements: [
      "Endpoint must be POST /api/v2/invoices",
      "Response SLA < 200ms",
      "Must support an offline retry queue",
    ],
    accepted_suggestions: [
      {
        suggestion: "Use PostgreSQL + Redis BullMQ for async job processing",
        acceptedDetails: "User accepted with maxRetries set to 5 and a dead-letter queue (invoices_dlq)",
        rationale: "Avoids vendor lock-in and meets < 200ms SLA",
      },
    ],
    rejected_options: [
      {
        option: "Firebase Cloud Functions with Firestore",
        reason: "User explicitly rejected due to vendor lock-in",
      },
    ],
    technical_stack: ["PostgreSQL", "Redis", "BullMQ", "TypeScript"],
    decisions: ["Use POST /api/v2/invoices with BullMQ queue (maxRetries: 5, DLQ: invoices_dlq)"],
    user_preferences: ["No Firebase or vendor lock-in"],
    important_facts: ["SLA target < 200ms", "DLQ name: invoices_dlq"],
    current_state: {
      phase: "Implementation",
      lastCompletedTask: "Finalized BullMQ queue configuration",
      progressSummary: "Queue config written; next step is webhook signature verifier.",
    },
    open_issues: ["Webhook signature verification not implemented yet"],
    completed_tasks: ["Finalized schema and BullMQ worker config"],
    pending_tasks: ["Implement webhook signature verifier"],
    files: ["src/worker/queue.ts"],
    uploaded_files: [
      {
        filename: "db_schema.sql",
        fileType: "sql",
        uploadedBy: "user",
        purpose: "Database table definitions",
        extractedSummary: "Defines invoices and line_items tables.",
        reuploadRequired: true,
        reuploadNote: "Re-upload db_schema.sql if column alterations are needed.",
      },
    ],
    code_snippets: [
      {
        code: 'export const queueConfig = { maxRetries: 5, deadLetterQueue: "invoices_dlq" };',
        language: "typescript",
        filename: "src/worker/queue.ts",
        description: "Finalized BullMQ queue configuration",
      },
    ],
    last_user_request: "Yes, go with PostgreSQL + Redis BullMQ with 5 retries and a dead-letter queue.",
    last_assistant_response: "Provided finalized queueConfig and queued webhook signature verifier next.",
  };

  const mockFetch = async () => ({
    ok: true,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(mockGeminiPayload) }] } }],
    }),
  });

  const processor = new processorMod.GeminiContextProcessor(["fake-key"], {
    fetchImpl: mockFetch,
    retryDelayMs: 0,
  });

  // Note: invoice_sample.pdf is intentionally omitted from mockGeminiPayload.uploaded_files
  // to test that our processor guarantees zero uploaded files are dropped!
  const result = await processor.analyzeConversation(sampleConversation, "Invoice API", {
    mode: "full",
    detectedFiles: [
      { filename: "db_schema.sql", fileType: "sql", role: "user" },
      { filename: "invoice_sample.pdf", fileType: "pdf", role: "user" },
    ],
  });

  assert.equal(result.structured.uploaded_files.length, 2, "Must preserve both detected uploaded files");
  assert.ok(result.structured.uploaded_files.some((f) => f.filename === "invoice_sample.pdf"));

  for (const provider of ["chatgpt", "claude", "gemini", "grok", "universal"]) {
    const generated = generatorsMod.generatePromptForProvider(provider, result.structured, "full");
    assert.match(generated.content, /POST \/api\/v2\/invoices/);
    assert.match(generated.content, /Response SLA < 200ms/);
    assert.match(generated.content, /maxRetries set to 5/);
    assert.match(generated.content, /Firebase Cloud Functions/);
    assert.match(generated.content, /db_schema\.sql/);
    assert.match(generated.content, /invoice_sample\.pdf/);
    assert.match(generated.content, /export const queueConfig = \{ maxRetries: 5, deadLetterQueue: "invoices_dlq" \};/);
    assert.equal(generated.reuploadFiles.length, 2);
  }
});

test("Cycle 1.6: Long conversation chunking splits cleanly along turn boundaries and preserves early + middle + final context", async () => {
  const turns = [];
  turns.push("User:\nRequirement R1: Must run strictly offline with SQLite encryption.");
  turns.push("Assistant:\nUnderstood, SQLCipher will be used.");
  for (let i = 1; i <= 12; i++) {
    const body = `Detailed discussion turn ${i}: `.repeat(20);
    turns.push(`User:\n${body}${i === 6 ? "\n[User Uploaded File: audit_log.csv (csv)]" : ""}`);
    turns.push(`Assistant:\nResponse ${i}: ${body}`);
  }
  turns.push("User:\nFinal request: Generate the SQLCipher migration script now.");
  turns.push("Assistant:\nReady to generate the migration script.");

  const longConv = turns.join("\n\n");
  const chunks = processorMod.splitConversationIntoChunks(longConv, 1800);

  assert.ok(chunks.length >= 3, `Expected multiple chunks, got ${chunks.length}`);
  for (const chunk of chunks) {
    assert.ok(chunk.length <= 2200, "Each chunk should stay near configured max size");
  }

  let callIdx = 0;
  const mockFetch = async () => {
    const idx = callIdx++;
    const payload =
      idx === 0
        ? {
            title: "Offline App",
            summary: "Started offline SQLite app.",
            requirements: ["Must run strictly offline with SQLite encryption"],
            technical_stack: ["SQLCipher"],
            current_state: { phase: "Early", progressSummary: "Early" },
            last_user_request: "Early req",
          }
        : idx === chunks.length - 1
        ? {
            title: "Offline App",
            summary: "Ready for migration script.",
            pending_tasks: ["Write SQLCipher migration script"],
            current_state: { phase: "Migration", progressSummary: "Final stage" },
            last_user_request: "Generate the SQLCipher migration script now.",
            last_assistant_response: "Ready to generate the migration script.",
          }
        : {
            summary: "Middle discussion.",
            important_facts: [`Middle fact from chunk ${idx}`],
            current_state: { phase: "Middle", progressSummary: "Middle" },
          };

    return {
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
      }),
    };
  };

  const processor = new processorMod.GeminiContextProcessor(["fake-key"], {
    fetchImpl: mockFetch,
    chunkSizeChars: 1800,
    retryDelayMs: 0,
  });

  const result = await processor.analyzeConversation(longConv, "Offline App");
  assert.ok(result.structured.requirements.includes("Must run strictly offline with SQLite encryption"));
  assert.ok(result.structured.uploaded_files.some((f) => f.filename === "audit_log.csv"));
  assert.equal(result.structured.current_state.phase, "Migration");
  assert.equal(result.structured.last_user_request, "Generate the SQLCipher migration script now.");
});
