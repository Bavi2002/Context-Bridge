import {
  StructuredContext,
  ContextWithStats,
  AnalyzeOptions,
  DetectedFileHint,
  UploadedFileInfo,
  AcceptedSuggestion,
  RejectedOption,
  CodeSnippet,
  ContextMode,
} from "../types";

export interface ContextProcessor {
  analyzeConversation(
    rawText: string,
    title?: string,
    options?: AnalyzeOptions
  ): Promise<ContextWithStats>;
}

export interface GeminiProcessorOptions {
  models?: string[];
  groqApiKeys?: string[];
  groqModels?: string[];
  chunkSizeChars?: number;
  maxOutputTokens?: number;
  retryDelayMs?: number;
  fetchImpl?: typeof fetch;
}

export type ProcessorErrorCode =
  | "QUOTA_EXCEEDED"
  | "SERVICE_UNAVAILABLE"
  | "AUTH_ERROR"
  | "ANALYSIS_FAILED";

export class ProcessorError extends Error {
  statusCode: number;
  code: ProcessorErrorCode;

  constructor(message: string, statusCode = 500, code: ProcessorErrorCode = "ANALYSIS_FAILED") {
    super(message);
    this.name = "ProcessorError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function toUserFriendlyAnalysisError(err: unknown): ProcessorError {
  if (err instanceof ProcessorError) {
    return err;
  }
  const msg = err instanceof Error ? err.message : String(err || "");
  const lower = msg.toLowerCase();

  if (
    lower.includes("429") ||
    lower.includes("413") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("rate_limit_exceeded") ||
    lower.includes("resource_exhausted") ||
    lower.includes("too many requests") ||
    lower.includes("too large") ||
    lower.includes("tokens per minute")
  ) {
    return new ProcessorError("Quota exceeded. Please try again in a moment.", 429, "QUOTA_EXCEEDED");
  }

  if (
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("api_key_invalid") ||
    lower.includes("invalid_api_key") ||
    lower.includes("api key expired") ||
    lower.includes("key not valid") ||
    lower.includes("permission_denied")
  ) {
    return new ProcessorError(
      "AI service configuration error. Please check your API key.",
      502,
      "AUTH_ERROR"
    );
  }

  if (
    lower.includes("503") ||
    lower.includes("502") ||
    lower.includes("500") ||
    lower.includes("timeout") ||
    lower.includes("timed out") ||
    lower.includes("aborted") ||
    lower.includes("overloaded") ||
    lower.includes("fetch failed") ||
    lower.includes("econnrefused") ||
    lower.includes("enotfound")
  ) {
    return new ProcessorError(
      "AI service is temporarily busy. Please try again shortly.",
      503,
      "SERVICE_UNAVAILABLE"
    );
  }

  if (lower.includes("empty") || lower.includes("json")) {
    return new ProcessorError(
      "AI returned an incomplete response. Please try again.",
      502,
      "ANALYSIS_FAILED"
    );
  }

  if (lower.includes("404") || lower.includes("model_not_found") || lower.includes("does not exist")) {
    return new ProcessorError(
      "AI model unavailable. Please check provider model settings.",
      502,
      "AUTH_ERROR"
    );
  }

  return new ProcessorError(
    "Could not analyze conversation. Please try again.",
    500,
    "ANALYSIS_FAILED"
  );
}

const DEFAULT_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
];

const DEFAULT_GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "qwen/qwen3-32b",
  "openai/gpt-oss-20b",
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
];

const DEFAULT_CHUNK_SIZE = 25000;
const DEFAULT_MAX_OUTPUT_TOKENS = 8192;

export function estimateTokens(text: string): number {
  return Math.ceil((text || "").length / 4);
}

function buildExtractionPrompt(
  mode: ContextMode,
  detectedFiles?: DetectedFileHint[],
  chunkInfo?: { index: number; total: number }
): string {
  const fileHintsBlock =
    detectedFiles && detectedFiles.length > 0
      ? `\nDETECTED UPLOADED/ATTACHED FILES FROM CHAT UI (verify and include ALL of these in "uploaded_files"):\n${detectedFiles
          .map(
            (f) =>
              `- ${f.filename}${f.fileType ? ` (${f.fileType})` : ""}${
                f.role ? ` [uploaded by ${f.role}]` : ""
              }${f.note ? `: ${f.note}` : ""}`
          )
          .join("\n")}\n`
      : "";

  const chunkNotice =
    chunkInfo && chunkInfo.total > 1
      ? `\nNOTE: This is chunk ${chunkInfo.index} of ${chunkInfo.total} of a longer conversation. Extract ALL details present in this chunk thoroughly so nothing from this part of the conversation is lost.\n`
      : "";

  const detailDirective =
    mode === "compact"
      ? "Be concise while preserving every critical requirement, accepted decision, rejected option, uploaded file, current state, and open issue."
      : "Be EXHAUSTIVE and LOSSLESS. Preserve exact requirements, exact numbers, file paths, API routes, schemas, constraints, error messages, and final code snippets WITHOUT altering or diluting the user's meaning.";

  return `You are an expert AI context archivist. Your job is to analyze an AI conversation and extract a complete, lossless, structured handoff so a brand-new AI chat can seamlessly continue the work with ZERO lost context.
${chunkNotice}${fileHintsBlock}
CRITICAL EXTRACTION RULES:
1. ${detailDirective}
2. USER REQUIREMENTS: Extract EVERY explicit requirement, rule, specification, and goal stated by the user. Preserve exact terms, values, and constraints verbatim where precision matters.
3. AI SUGGESTIONS ACCEPTED BY USER: Look carefully for places where the AI proposed an approach, architecture, library, UI idea, or fix and the user agreed/accepted ("yes", "sounds good", "let's do that", "go ahead with option 2", etc.). Record BOTH what the AI suggested AND any modifications or conditions the user added.
4. REJECTED OR SUPERSEDED OPTIONS: If the user rejected an AI suggestion ("don't use Firebase", "no Tailwind", "skip X") OR changed their mind later in the chat (e.g., started with MongoDB, then switched to PostgreSQL), record the rejected/replaced approach in "rejected_options" so the next AI does NOT re-suggest or revert to it.
5. UPLOADED FILES & ATTACHMENTS: Identify ANY file, document, PDF, spreadsheet, CSV, image, screenshot, or dataset that the user uploaded/attached in the conversation (e.g., "[User Uploaded File: ...]", "I uploaded schema.sql", "Looking at the PDF you attached..."). For each uploaded file, summarize everything extracted or discussed from it in "extractedSummary", set "reuploadRequired": true for user-uploaded files (since a new AI chat will not automatically have the raw file), and add a helpful "reuploadNote".
6. CODE SNIPPETS & COMMANDS: Preserve final, authoritative code blocks, SQL schemas, configs, and CLI commands cleanly in "code_snippets". If code was later revised/fixed in the chat, include the latest authoritative version.
7. CHRONOLOGICAL ACCURACY: Reflect the FINAL state of decisions at the end of the conversation in "current_state", "last_user_request", and "last_assistant_response".
8. NO FABRICATION: Only include facts, files, code, and decisions actually present in the conversation.

Return ONLY valid JSON with EXACTLY this structure (no markdown wrappers, no commentary):

{
  "title": "Short descriptive title for this conversation/project",
  "summary": "Clear 2-4 sentence summary covering the overall goal, what was accomplished, and where things currently stand",
  "project": {
    "name": "Project or topic name",
    "description": "What the project/task is",
    "goal": "The main objective",
    "type": "Optional category e.g. Web App, Chrome Extension, Research, Debugging"
  },
  "requirements": ["Explicit requirements, specifications, and constraints stated by the user"],
  "accepted_suggestions": [
    {
      "suggestion": "What the AI proposed that the user accepted",
      "acceptedDetails": "Exact scope, parameters, or tweaks agreed upon",
      "rationale": "Why it was accepted (if stated)"
    }
  ],
  "rejected_options": [
    {
      "option": "Approach, tool, or suggestion that was rejected or superseded",
      "reason": "Why it was rejected or what replaced it"
    }
  ],
  "technical_stack": ["Exact technologies, frameworks, libraries, versions, and tools in use"],
  "decisions": ["Finalized architectural, design, and workflow decisions currently in effect"],
  "user_preferences": ["User preferences, coding style rules, tone, formatting, or strict 'do not' rules"],
  "important_facts": ["Exact facts, constants, URLs, schema details, edge cases, error messages, and environment details"],
  "current_state": {
    "phase": "Current phase/stage of the work",
    "lastCompletedTask": "The last thing completed",
    "progressSummary": "Detailed summary of where the work stopped"
  },
  "open_issues": ["Unresolved bugs, errors, blockers, or open questions"],
  "completed_tasks": ["Tasks, steps, or features already completed"],
  "pending_tasks": ["Remaining tasks or next steps to execute"],
  "files": ["Codebase file paths or documents referenced (not user uploads already in uploaded_files unless also a repo path)"],
  "uploaded_files": [
    {
      "filename": "Exact filename e.g. architecture.pdf",
      "fileType": "e.g. pdf, csv, image, sql, code, document",
      "uploadedBy": "user",
      "purpose": "Why this file was uploaded",
      "extractedSummary": "Key contents, data, schema, findings, or metrics read from this file during the chat",
      "reuploadRequired": true,
      "reuploadNote": "Note on what the user should re-upload if the new AI needs raw access"
    }
  ],
  "code_snippets": [
    {
      "code": "Full authoritative code snippet, schema, config, or command",
      "language": "Language e.g. typescript, python, sql, bash",
      "filename": "Filename or path if known",
      "description": "What this code/command is for and whether it is final or in-progress"
    }
  ],
  "last_user_request": "Exact or faithful statement of the final user message/request",
  "last_assistant_response": "Accurate summary of the assistant's final response and any proposed next step"
}

CONVERSATION TO ANALYZE:
`;
}

function dedupeStrings(items: unknown[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of items) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
}

function normalizeAcceptedSuggestions(raw: unknown): AcceptedSuggestion[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: AcceptedSuggestion[] = [];
  for (const item of raw) {
    let entry: AcceptedSuggestion | null = null;
    if (typeof item === "string" && item.trim()) {
      entry = { suggestion: item.trim() };
    } else if (item && typeof item === "object") {
      const obj = item as Record<string, unknown>;
      const suggestion = asString(obj.suggestion || obj.title || obj.proposal);
      if (suggestion) {
        entry = {
          suggestion,
          ...(asString(obj.acceptedDetails || obj.details) && {
            acceptedDetails: asString(obj.acceptedDetails || obj.details),
          }),
          ...(asString(obj.rationale || obj.reason) && {
            rationale: asString(obj.rationale || obj.reason),
          }),
        };
      }
    }
    if (entry) {
      const key = entry.suggestion.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(entry);
      }
    }
  }
  return out;
}

function normalizeRejectedOptions(raw: unknown): RejectedOption[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: RejectedOption[] = [];
  for (const item of raw) {
    let entry: RejectedOption | null = null;
    if (typeof item === "string" && item.trim()) {
      entry = { option: item.trim() };
    } else if (item && typeof item === "object") {
      const obj = item as Record<string, unknown>;
      const option = asString(obj.option || obj.rejected || obj.name);
      if (option) {
        entry = {
          option,
          ...(asString(obj.reason || obj.rationale) && {
            reason: asString(obj.reason || obj.rationale),
          }),
        };
      }
    }
    if (entry) {
      const key = entry.option.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(entry);
      }
    }
  }
  return out;
}

function inferFileType(filename: string): string | undefined {
  const match = filename.toLowerCase().match(/\.([a-z0-9]{1,8})$/);
  return match ? match[1] : undefined;
}

function normalizeUploadedFiles(
  raw: unknown,
  detectedFiles?: DetectedFileHint[],
  rawText?: string
): UploadedFileInfo[] {
  const byName = new Map<string, UploadedFileInfo>();

  const upsert = (file: UploadedFileInfo) => {
    const key = file.filename.trim().toLowerCase();
    if (!key) return;
    const existing = byName.get(key);
    if (!existing) {
      byName.set(key, file);
    } else {
      byName.set(key, {
        filename: existing.filename || file.filename,
        fileType: existing.fileType || file.fileType,
        uploadedBy: existing.uploadedBy || file.uploadedBy || "user",
        purpose: existing.purpose || file.purpose,
        extractedSummary:
          existing.extractedSummary.length >= file.extractedSummary.length
            ? existing.extractedSummary
            : file.extractedSummary,
        reuploadRequired: existing.reuploadRequired || file.reuploadRequired,
        reuploadNote: existing.reuploadNote || file.reuploadNote,
      });
    }
  };

  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === "string" && item.trim()) {
        const filename = item.trim();
        upsert({
          filename,
          fileType: inferFileType(filename),
          uploadedBy: "user",
          extractedSummary: "Referenced as an uploaded file in the previous conversation.",
          reuploadRequired: true,
          reuploadNote: `Re-upload "${filename}" in the new chat if the AI needs its full raw content.`,
        });
      } else if (item && typeof item === "object") {
        const obj = item as Record<string, unknown>;
        const filename = asString(obj.filename || obj.name || obj.file);
        if (filename) {
          const uploadedBy =
            obj.uploadedBy === "assistant" ? "assistant" : "user";
          const reuploadRequired =
            typeof obj.reuploadRequired === "boolean"
              ? obj.reuploadRequired
              : uploadedBy === "user";
          upsert({
            filename,
            fileType: asString(obj.fileType || obj.type) || inferFileType(filename),
            uploadedBy,
            ...(asString(obj.purpose) && { purpose: asString(obj.purpose) }),
            extractedSummary: asString(
              obj.extractedSummary || obj.summary || obj.description,
              "Uploaded during the previous conversation."
            ),
            reuploadRequired,
            ...(asString(obj.reuploadNote)
              ? { reuploadNote: asString(obj.reuploadNote) }
              : reuploadRequired
              ? {
                  reuploadNote: `Re-upload "${filename}" to the new chat so the AI can inspect its full contents.`,
                }
              : {}),
          });
        }
      }
    }
  }

  // Merge explicitly detected UI files from extension / user input
  if (detectedFiles) {
    for (const hint of detectedFiles) {
      const filename = hint.filename?.trim();
      if (!filename) continue;
      upsert({
        filename,
        fileType: hint.fileType || inferFileType(filename),
        uploadedBy: hint.role || "user",
        extractedSummary:
          hint.note ||
          "Detected as an attached/uploaded file in the original AI chat UI.",
        reuploadRequired: (hint.role || "user") === "user",
        reuploadNote: `Re-upload "${filename}" to the new chat if further analysis of this file is needed.`,
      });
    }
  }

  // Scan rawText for standardized attachment markers e.g. [User Uploaded File: Quarterly Report (Final).pdf (pdf)]
  if (rawText) {
    const markerRegex = /\[(?:User\s+)?(?:Uploaded\s+File|Attachment):\s*(.+?)(?:\s*\(([a-z0-9_-]{1,16})\))?\]/gi;
    let match: RegExpExecArray | null;
    while ((match = markerRegex.exec(rawText)) !== null) {
      const filename = match[1].trim();
      const fileType = match[2]?.trim() || inferFileType(filename);
      if (filename) {
        upsert({
          filename,
          fileType,
          uploadedBy: "user",
          extractedSummary: "Attached in the previous conversation transcript.",
          reuploadRequired: true,
          reuploadNote: `Re-upload "${filename}" in the new chat so the AI has access to the file.`,
        });
      }
    }
  }

  return Array.from(byName.values());
}

function normalizeCodeSnippets(raw: unknown): (string | CodeSnippet)[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: (string | CodeSnippet)[] = [];

  for (const item of raw) {
    if (typeof item === "string" && item.trim()) {
      const code = item.trim();
      const key = code;
      if (!seen.has(key)) {
        seen.add(key);
        out.push({ code });
      }
    } else if (item && typeof item === "object") {
      const obj = item as Record<string, unknown>;
      const code = typeof obj.code === "string" ? obj.code.trimEnd() : "";
      if (!code.trim()) continue;
      const snippet: CodeSnippet = {
        code,
        ...(asString(obj.language) && { language: asString(obj.language) }),
        ...(asString(obj.filename) && { filename: asString(obj.filename) }),
        ...(asString(obj.description) && { description: asString(obj.description) }),
      };
      const key = `${snippet.filename || ""}:${code.trim()}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(snippet);
      }
    }
  }
  return out;
}

export function normalizeStructuredContext(
  raw: unknown,
  fallbackTitle?: string,
  detectedFiles?: DetectedFileHint[],
  rawText?: string
): StructuredContext {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const projectObj = (
    obj.project && typeof obj.project === "object" ? obj.project : {}
  ) as Record<string, unknown>;
  const stateObj = (
    obj.current_state && typeof obj.current_state === "object" ? obj.current_state : {}
  ) as Record<string, unknown>;

  const title = asString(obj.title) || asString(fallbackTitle) || "Untitled Context";
  const summary = asString(obj.summary);

  return {
    title,
    summary,
    project: {
      name: asString(projectObj.name) || title,
      description: asString(projectObj.description) || summary,
      goal: asString(projectObj.goal),
      ...(asString(projectObj.type) && { type: asString(projectObj.type) }),
    },
    requirements: dedupeStrings(Array.isArray(obj.requirements) ? obj.requirements : []),
    accepted_suggestions: normalizeAcceptedSuggestions(obj.accepted_suggestions),
    rejected_options: normalizeRejectedOptions(obj.rejected_options),
    technical_stack: dedupeStrings(Array.isArray(obj.technical_stack) ? obj.technical_stack : []),
    decisions: dedupeStrings(Array.isArray(obj.decisions) ? obj.decisions : []),
    user_preferences: dedupeStrings(Array.isArray(obj.user_preferences) ? obj.user_preferences : []),
    important_facts: dedupeStrings(Array.isArray(obj.important_facts) ? obj.important_facts : []),
    current_state: {
      phase: asString(stateObj.phase, "In progress"),
      ...(asString(stateObj.lastCompletedTask) && {
        lastCompletedTask: asString(stateObj.lastCompletedTask),
      }),
      progressSummary: asString(stateObj.progressSummary) || summary,
    },
    open_issues: dedupeStrings(Array.isArray(obj.open_issues) ? obj.open_issues : []),
    completed_tasks: dedupeStrings(Array.isArray(obj.completed_tasks) ? obj.completed_tasks : []),
    pending_tasks: dedupeStrings(Array.isArray(obj.pending_tasks) ? obj.pending_tasks : []),
    files: dedupeStrings(Array.isArray(obj.files) ? obj.files : []),
    uploaded_files: normalizeUploadedFiles(obj.uploaded_files, detectedFiles, rawText),
    code_snippets: normalizeCodeSnippets(obj.code_snippets),
    last_user_request: asString(obj.last_user_request),
    last_assistant_response: asString(obj.last_assistant_response),
  };
}

export function parseGeminiJson(rawOutput: string): Record<string, unknown> {
  const cleaned = rawOutput
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    // Extract outermost JSON object if extra prose surrounded it
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const candidate = cleaned.slice(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(candidate) as Record<string, unknown>;
      } catch {
        // Attempt trailing-comma cleanup
        const noTrailingCommas = candidate.replace(/,\s*([}\]])/g, "$1");
        try {
          return JSON.parse(noTrailingCommas) as Record<string, unknown>;
        } catch {
          // Fall through to error
        }
      }
    }
    throw new Error("Failed to parse Gemini response as JSON");
  }
}

export function splitConversationIntoChunks(
  rawText: string,
  maxChunkChars = DEFAULT_CHUNK_SIZE
): string[] {
  const text = rawText.trim();
  if (!text) return [""];
  if (text.length <= maxChunkChars) return [text];

  // Split by turn headers while keeping the turn header attached to its body
  const turnRegex = /\n(?=(?:User|Assistant|Human|Model|ChatGPT|Claude|Gemini|Grok)\s*:)/gi;
  const segments = text.split(turnRegex);

  const chunks: string[] = [];
  let current = "";

  const pushOversizedSegment = (segment: string) => {
    const paragraphs = segment.split(/\n{2,}/);
    for (const para of paragraphs) {
      if (para.length > maxChunkChars) {
        // Hard slice on line or char boundary
        for (let i = 0; i < para.length; i += maxChunkChars) {
          chunks.push(para.slice(i, i + maxChunkChars));
        }
      } else if (current.length + para.length + 2 > maxChunkChars) {
        if (current.trim()) chunks.push(current.trim());
        current = para;
      } else {
        current = current ? `${current}\n\n${para}` : para;
      }
    }
  };

  for (const segment of segments) {
    if (segment.length > maxChunkChars) {
      if (current.trim()) {
        chunks.push(current.trim());
        current = "";
      }
      pushOversizedSegment(segment);
      continue;
    }

    if (current && current.length + segment.length + 2 > maxChunkChars) {
      chunks.push(current.trim());
      current = segment;
    } else {
      current = current ? `${current}\n${segment}` : segment;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks.length > 0 ? chunks : [text];
}

export function mergeStructuredContexts(
  chunks: StructuredContext[],
  fallbackTitle?: string,
  detectedFiles?: DetectedFileHint[],
  rawText?: string
): StructuredContext {
  if (chunks.length === 0) {
    return normalizeStructuredContext({}, fallbackTitle, detectedFiles, rawText);
  }
  if (chunks.length === 1) {
    return normalizeStructuredContext(chunks[0], fallbackTitle, detectedFiles, rawText);
  }

  const first = chunks[0];
  const last = chunks[chunks.length - 1];

  const summaries = dedupeStrings(chunks.map((c) => c.summary));
  const mergedSummary =
    summaries.length <= 2
      ? summaries.join(" ")
      : `${summaries[0]} ... ${summaries[summaries.length - 1]}`;

  const project = {
    name:
      chunks.find((c) => c.project?.name && c.project.name !== "Untitled Context")
        ?.project.name ||
      fallbackTitle ||
      first.title,
    description:
      chunks.find((c) => c.project?.description)?.project.description || mergedSummary,
    goal:
      [...chunks].reverse().find((c) => c.project?.goal)?.project.goal ||
      first.project?.goal ||
      "",
    type: chunks.find((c) => c.project?.type)?.project.type,
  };

  const mergedRaw = {
    title: fallbackTitle || first.title || last.title,
    summary: mergedSummary,
    project,
    requirements: chunks.flatMap((c) => c.requirements || []),
    accepted_suggestions: chunks.flatMap((c) => c.accepted_suggestions || []),
    rejected_options: chunks.flatMap((c) => c.rejected_options || []),
    technical_stack: chunks.flatMap((c) => c.technical_stack || []),
    decisions: chunks.flatMap((c) => c.decisions || []),
    user_preferences: chunks.flatMap((c) => c.user_preferences || []),
    important_facts: chunks.flatMap((c) => c.important_facts || []),
    current_state: last.current_state,
    open_issues: chunks.flatMap((c) => c.open_issues || []),
    completed_tasks: chunks.flatMap((c) => c.completed_tasks || []),
    pending_tasks: chunks.flatMap((c) => c.pending_tasks || []),
    files: chunks.flatMap((c) => c.files || []),
    uploaded_files: chunks.flatMap((c) => c.uploaded_files || []),
    code_snippets: chunks.flatMap((c) => c.code_snippets || []),
    last_user_request:
      [...chunks].reverse().find((c) => c.last_user_request)?.last_user_request || "",
    last_assistant_response:
      [...chunks].reverse().find((c) => c.last_assistant_response)
        ?.last_assistant_response || "",
  };

  const normalized = normalizeStructuredContext(mergedRaw, fallbackTitle, detectedFiles, rawText);

  // Reconcile pivots and completions across chunks so superseded items don't linger as active
  const rejectedLower = (normalized.rejected_options || []).map((r) => r.option.toLowerCase());
  if (rejectedLower.length > 0) {
    normalized.technical_stack = normalized.technical_stack.filter((tech) => {
      const t = tech.toLowerCase();
      return !rejectedLower.some((rej) => rej === t || rej.split(/[\s,/]+/).includes(t));
    });
    normalized.accepted_suggestions = (normalized.accepted_suggestions || []).filter((acc) => {
      const s = acc.suggestion.toLowerCase();
      return !rejectedLower.some((rej) => rej === s);
    });
  }

  const completedLower = new Set(normalized.completed_tasks.map((t) => t.toLowerCase()));
  if (completedLower.size > 0) {
    normalized.pending_tasks = normalized.pending_tasks.filter(
      (task) => !completedLower.has(task.toLowerCase())
    );
  }

  return normalized;
}

export class GeminiContextProcessor implements ContextProcessor {
  private apiKeys: string[];
  private models: string[];
  private groqApiKeys: string[];
  private groqModels: string[];
  private deadGroqModels = new Set<string>();
  private chunkSizeChars: number;
  private maxOutputTokens: number;
  private retryDelayMs: number;
  private fetchImpl: typeof fetch;

  constructor(apiKeys: string[], options: GeminiProcessorOptions = {}) {
    this.apiKeys = apiKeys.filter(Boolean);
    this.groqApiKeys = (options.groqApiKeys ?? []).filter(Boolean);
    if (this.apiKeys.length === 0 && this.groqApiKeys.length === 0) {
      throw new ProcessorError(
        "AI service configuration error. No API keys configured.",
        500,
        "AUTH_ERROR"
      );
    }
    this.models = options.models?.length ? options.models : DEFAULT_MODELS;
    this.groqModels = options.groqModels?.length ? options.groqModels : DEFAULT_GROQ_MODELS;
    this.chunkSizeChars = options.chunkSizeChars ?? DEFAULT_CHUNK_SIZE;
    this.maxOutputTokens = options.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
    this.retryDelayMs = options.retryDelayMs ?? 250;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private async callGroq(
    prompt: string,
    apiKey: string,
    model: string
  ): Promise<Record<string, unknown>> {
    const signal =
      typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(25000)
        : undefined;

    const response = await this.fetchImpl("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: Math.min(this.maxOutputTokens, 4096),
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      }),
      ...(signal ? { signal } : {}),
    });

    if (!response.ok) {
      const errText = await response.text();
      if (response.status === 429) {
        throw new Error(`Groq rate limit exceeded (429): ${errText}`);
      }
      throw new Error(`Groq API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const rawOutput = data.choices?.[0]?.message?.content || "";
    if (!String(rawOutput).trim()) {
      throw new Error("Empty Groq response");
    }
    return parseGeminiJson(String(rawOutput));
  }

  private async discoverGroqModels(apiKey: string): Promise<string[]> {
    try {
      const res = await this.fetchImpl("https://api.groq.com/openai/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!res.ok) return [];
      const data = await res.json();
      const ids: string[] = Array.isArray(data?.data)
        ? data.data
            .map((m: { id?: string }) => m?.id)
            .filter(
              (id: unknown): id is string =>
                typeof id === "string" &&
                !id.includes("whisper") &&
                !id.includes("guard") &&
                !id.includes("tts") &&
                !id.includes("safeguard")
            )
        : [];
      return ids;
    } catch {
      return [];
    }
  }

  private async extractWithGroq(
    chunkText: string,
    mode: ContextMode,
    detectedFiles?: DetectedFileHint[],
    chunkInfo?: { index: number; total: number }
  ): Promise<Record<string, unknown>> {
    // Groq free tier has tighter TPM limits (~6K-12K tokens/req), so cap chunk size if needed
    const safeChunk =
      chunkText.length > 14000 ? chunkText.slice(0, 14000) : chunkText;
    const prompt = buildExtractionPrompt(mode, detectedFiles, chunkInfo) + safeChunk;

    let lastError: Error | null = null;
    let saw404 = false;

    for (const model of this.groqModels) {
      if (this.deadGroqModels.has(model)) continue;
      for (const apiKey of this.groqApiKeys) {
        try {
          return await this.callGroq(prompt, apiKey, model);
        } catch (err: unknown) {
          lastError = err instanceof Error ? err : new Error(String(err));
          if (lastError.message.includes("(404)")) {
            saw404 = true;
            this.deadGroqModels.add(model);
            console.error(`Groq model unavailable (${model}), skipping for remaining chunks.`);
            break;
          }
          console.error(`Groq attempt failed (${model}): ${lastError.message.replace(/\s+/g, " ").slice(0, 320)}`);
        }
      }
    }

    // If configured models returned 404, query /models dynamically and try the first available chat model
    if (saw404 && this.groqApiKeys[0]) {
      const discovered = await this.discoverGroqModels(this.groqApiKeys[0]);
      const untried = discovered.filter((id) => !this.groqModels.includes(id));
      for (const model of untried.slice(0, 3)) {
        try {
          return await this.callGroq(prompt, this.groqApiKeys[0], model);
        } catch (err: unknown) {
          lastError = err instanceof Error ? err : new Error(String(err));
          console.error(`Groq discovered model failed (${model}): ${lastError.message.replace(/\s+/g, " ").slice(0, 320)}`);
        }
      }
    }

    throw lastError ?? new Error("Groq extraction failed");
  }

  private async extractSingleChunk(
    chunkText: string,
    mode: ContextMode,
    detectedFiles?: DetectedFileHint[],
    chunkInfo?: { index: number; total: number }
  ): Promise<Record<string, unknown>> {
    const prompt = buildExtractionPrompt(mode, detectedFiles, chunkInfo) + chunkText;

    // If only Groq keys are configured, go straight to Groq
    if (this.apiKeys.length === 0 && this.groqApiKeys.length > 0) {
      try {
        return await this.extractWithGroq(chunkText, mode, detectedFiles, chunkInfo);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("Context analysis internal failure (Groq):", msg);
        throw toUserFriendlyAnalysisError(err);
      }
    }

    const maxAttempts = Math.max(4, Math.min(this.apiKeys.length * 2 + this.models.length, 8));

    let lastError: Error | null = null;
    let currentKeyIndex = 0;
    let currentModelIndex = 0;
    let useJsonMimeType = true;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const apiKey = this.apiKeys[currentKeyIndex];
      const model = this.models[currentModelIndex];
      let switchedEndpoint = false;

      try {
        const generationConfig: Record<string, unknown> = {
          temperature: 0.1,
          maxOutputTokens: this.maxOutputTokens,
        };
        if (useJsonMimeType) {
          generationConfig.responseMimeType = "application/json";
        }

        const signal =
          typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
            ? AbortSignal.timeout(25000)
            : undefined;

        const response = await this.fetchImpl(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig,
            }),
            ...(signal ? { signal } : {}),
          }
        );

        if (!response.ok) {
          const errText = await response.text();

          if (response.status === 429) {
            if (this.apiKeys.length > 1) {
              currentKeyIndex = (currentKeyIndex + 1) % this.apiKeys.length;
              switchedEndpoint = true;
            }
            if (
              (this.apiKeys.length === 1 || attempt % this.apiKeys.length === 0) &&
              currentModelIndex < this.models.length - 1
            ) {
              currentModelIndex++;
              switchedEndpoint = true;
            }
            throw new Error(`Rate limit exceeded (429): ${errText}`);
          }

          if (response.status === 400 && useJsonMimeType && errText.includes("responseMimeType")) {
            useJsonMimeType = false;
            switchedEndpoint = true;
            throw new Error(`Retrying without responseMimeType: ${errText}`);
          }

          if (response.status === 400) {
            if (this.apiKeys.length > 1) {
              currentKeyIndex = (currentKeyIndex + 1) % this.apiKeys.length;
              switchedEndpoint = true;
            }
            if (currentModelIndex < this.models.length - 1) {
              currentModelIndex++;
              switchedEndpoint = true;
            }
            throw new Error(`Gemini API error (400): ${errText}`);
          }

          if (response.status >= 500 || response.status === 404) {
            if (currentModelIndex < this.models.length - 1) {
              currentModelIndex++;
              switchedEndpoint = true;
            }
            throw new Error(`Model API error (${response.status}): ${errText}`);
          }

          throw new Error(`Gemini API error (${response.status}): ${errText}`);
        }

        const data = await response.json();
        const parts = data.candidates?.[0]?.content?.parts;
        const rawOutput = Array.isArray(parts)
          ? parts.map((p: { text?: string }) => p?.text || "").join("")
          : "";
        if (!rawOutput.trim()) {
          const reason = data.candidates?.[0]?.finishReason || data.promptFeedback?.blockReason || "empty";
          throw new Error(`Empty Gemini response (${reason})`);
        }
        return parseGeminiJson(rawOutput);
      } catch (err: unknown) {
        lastError = err instanceof Error ? err : new Error(String(err));
        // Skip sleeping when immediately switching to a fresh key/model
        if (!switchedEndpoint && attempt < maxAttempts && this.retryDelayMs > 0) {
          await new Promise((resolve) =>
            setTimeout(resolve, Math.min(attempt * this.retryDelayMs, 1000))
          );
        }
      }
    }

    // Fallback to Groq if configured and Gemini exhausted/failed
    if (this.groqApiKeys.length > 0) {
      try {
        return await this.extractWithGroq(chunkText, mode, detectedFiles, chunkInfo);
      } catch (groqErr: unknown) {
        lastError = groqErr instanceof Error ? groqErr : new Error(String(groqErr));
      }
    }

    console.error("Context analysis internal failure:", lastError?.message);
    throw toUserFriendlyAnalysisError(lastError);
  }

  async analyzeConversation(
    rawText: string,
    title?: string,
    options: AnalyzeOptions = {}
  ): Promise<ContextWithStats> {
    const mode: ContextMode = options.mode ?? "full";
    const detectedFiles = options.detectedFiles;
    const tokensOriginal = estimateTokens(rawText);

    const chunks = splitConversationIntoChunks(rawText, this.chunkSizeChars);
    const extractedChunks: StructuredContext[] = new Array(chunks.length);

    // Process up to 2 chunks concurrently to cut multi-chunk latency
    const concurrency = chunks.length > 1 ? 2 : 1;
    let cursor = 0;
    const workers = Array.from({ length: concurrency }, async () => {
      while (cursor < chunks.length) {
        const idx = cursor++;
        const parsed = await this.extractSingleChunk(
          chunks[idx],
          mode,
          idx === 0 || chunks.length === 1 ? detectedFiles : undefined,
          { index: idx + 1, total: chunks.length }
        );
        extractedChunks[idx] = normalizeStructuredContext(parsed, title, undefined, chunks[idx]);
      }
    });
    await Promise.all(workers);

    const structured = mergeStructuredContexts(
      extractedChunks,
      title,
      detectedFiles,
      rawText
    );

    if (title && title.trim()) {
      structured.title = title.trim();
    }

    const contextJson = JSON.stringify(structured);
    const tokensCompressed = estimateTokens(contextJson);
    const compressionPercent =
      tokensOriginal > 0
        ? Math.max(0, Math.round(((tokensOriginal - tokensCompressed) / tokensOriginal) * 100))
        : 0;

    return {
      structured,
      stats: {
        tokensOriginal,
        tokensCompressed,
        compressionPercent,
      },
    };
  }
}

function parseEnvKeyList(singleKeys: Array<string | undefined>, csvKeys?: string): string[] {
  const fromCsv = (csvKeys || "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  return Array.from(new Set([...singleKeys.filter(Boolean) as string[], ...fromCsv]));
}

export function createContextProcessor(options?: GeminiProcessorOptions): ContextProcessor {
  const geminiKeys = parseEnvKeyList(
    [
      process.env.GEMINI_API_KEY,
      process.env.GEMINI_API_KEY_1,
      process.env.GEMINI_API_KEY_2,
      process.env.GEMINI_API_KEY_3,
      process.env.GEMINI_API_KEY_4,
      process.env.GEMINI_API_KEY_5,
    ],
    process.env.GEMINI_API_KEYS
  );

  const groqKeys = parseEnvKeyList(
    [
      process.env.GROQ_API_KEY,
      process.env.GROQ_API_KEY_1,
      process.env.GROQ_API_KEY_2,
      process.env.GROQ_API_KEY_3,
    ],
    process.env.GROQ_API_KEYS
  );

  if (geminiKeys.length === 0 && groqKeys.length === 0) {
    throw new ProcessorError(
      "AI service configuration error. No API keys configured.",
      500,
      "AUTH_ERROR"
    );
  }

  return new GeminiContextProcessor(geminiKeys, {
    ...options,
    groqApiKeys: options?.groqApiKeys ?? groqKeys,
  });
}
