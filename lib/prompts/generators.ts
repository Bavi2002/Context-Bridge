import {
  StructuredContext,
  GeneratedPrompt,
  AIProvider,
  ContextMode,
  UploadedFileInfo,
  AcceptedSuggestion,
  RejectedOption,
  CodeSnippet,
} from "../types";

function safeArray<T>(val: T[] | undefined | null): T[] {
  return Array.isArray(val) ? val : [];
}

function formatList(items: string[], prefix = "•"): string {
  const clean = safeArray(items).filter((i) => typeof i === "string" && i.trim());
  if (clean.length === 0) return "  None specified";
  return clean.map((item) => `  ${prefix} ${item.trim()}`).join("\n");
}

export function getReuploadFiles(context: StructuredContext): UploadedFileInfo[] {
  return safeArray(context?.uploaded_files).filter(
    (f) => f && f.filename && f.reuploadRequired !== false
  );
}

function formatUploadedFilesSection(
  files: UploadedFileInfo[],
  mode: ContextMode
): string {
  if (files.length === 0) return "";
  const lines = files.map((f, i) => {
    const typeTag = f.fileType ? ` (${f.fileType})` : "";
    const status = f.reuploadRequired
      ? "[ACTION: User should re-upload in new chat if raw access needed]"
      : "[Reference]";
    const parts = [`  ${i + 1}. ${f.filename}${typeTag} ${status}`];
    if (f.purpose) parts.push(`     Purpose: ${f.purpose}`);
    if (f.extractedSummary) {
      const summary =
        mode === "compact" && f.extractedSummary.length > 240
          ? `${f.extractedSummary.slice(0, 237)}...`
          : f.extractedSummary;
      parts.push(`     Known Contents / Findings: ${summary}`);
    }
    if (f.reuploadNote && mode !== "compact") {
      parts.push(`     Re-upload Note: ${f.reuploadNote}`);
    }
    return parts.join("\n");
  });

  return `UPLOADED FILES FROM PREVIOUS CHAT (RE-UPLOAD CHECK)
---------------------------------------------------
IMPORTANT FOR NEXT AI: The user uploaded/attached the following file(s) in the previous chat.
They are NOT automatically attached to this new session. Use the extracted contents below, and
if you need the raw/untruncated file to proceed accurately, ask or wait for the user to re-upload it
before guessing missing details.
${lines.join("\n")}`;
}

function formatAcceptedSuggestions(items: AcceptedSuggestion[]): string {
  if (items.length === 0) return "  None documented";
  return items
    .map((item, i) => {
      let line = `  ${i + 1}. Accepted: ${item.suggestion}`;
      if (item.acceptedDetails) line += `\n     Agreed Details: ${item.acceptedDetails}`;
      if (item.rationale) line += `\n     Rationale: ${item.rationale}`;
      return line;
    })
    .join("\n");
}

function formatRejectedOptions(items: RejectedOption[]): string {
  if (items.length === 0) return "  None documented";
  return items
    .map((item, i) => {
      let line = `  ${i + 1}. DO NOT USE / Rejected: ${item.option}`;
      if (item.reason) line += ` — Reason: ${item.reason}`;
      return line;
    })
    .join("\n");
}

function formatCodeSnippets(
  items: (string | CodeSnippet)[],
  mode: ContextMode
): string {
  const clean = safeArray(items)
    .map((item): CodeSnippet => (typeof item === "string" ? { code: item } : item))
    .filter((s) => s && typeof s.code === "string" && s.code.trim());

  if (clean.length === 0) return "";

  if (mode === "compact") {
    return clean
      .map((s, i) => {
        const label = s.filename || s.language || `Snippet ${i + 1}`;
        const desc = s.description ? ` — ${s.description}` : "";
        return `  • ${label}${desc} (${s.code.split("\n").length} lines)`;
      })
      .join("\n");
  }

  return clean
    .map((s, i) => {
      const headerParts = [`[${i + 1}]`];
      if (s.filename) headerParts.push(s.filename);
      if (s.language) headerParts.push(`(${s.language})`);
      if (s.description) headerParts.push(`— ${s.description}`);
      const fenceLang = s.language || "";
      return `${headerParts.join(" ")}\n\`\`\`${fenceLang}\n${s.code.trimEnd()}\n\`\`\``;
    })
    .join("\n\n");
}

function buildBaseContext(
  context: StructuredContext,
  mode: ContextMode = "full"
): string {
  const uploadedFiles = safeArray(context.uploaded_files);
  const acceptedSuggestions = safeArray(context.accepted_suggestions);
  const rejectedOptions = safeArray(context.rejected_options);
  const requirements = safeArray(context.requirements);
  const techStack = safeArray(context.technical_stack);
  const decisions = safeArray(context.decisions);
  const preferences = safeArray(context.user_preferences);
  const facts = safeArray(context.important_facts);
  const completedTasks = safeArray(context.completed_tasks);
  const pendingTasks = safeArray(context.pending_tasks);
  const openIssues = safeArray(context.open_issues);
  const files = safeArray(context.files);
  const snippets = safeArray(context.code_snippets);

  const sections: string[] = [];

  sections.push(
    `PROJECT
-------
Name: ${context.project?.name || context.title || "Untitled Project"}
Description: ${context.project?.description || context.summary || "See summary"}
Goal: ${context.project?.goal || "See summary and requirements below"}`
  );

  if (context.summary) {
    sections.push(`SUMMARY\n-------\n${context.summary}`);
  }

  const uploadedBlock = formatUploadedFilesSection(uploadedFiles, mode);
  if (uploadedBlock) {
    sections.push(uploadedBlock);
  }

  sections.push(
    `USER REQUIREMENTS (PRESERVE EXACTLY)
------------------------------------
${formatList(requirements, "✓")}`
  );

  if (acceptedSuggestions.length > 0 || mode === "full") {
    sections.push(
      `AI SUGGESTIONS ACCEPTED BY USER
-------------------------------
${formatAcceptedSuggestions(acceptedSuggestions)}`
    );
  }

  if (rejectedOptions.length > 0 || mode === "full") {
    sections.push(
      `REJECTED OR SUPERSEDED OPTIONS (DO NOT RE-SUGGEST)
--------------------------------------------------
${formatRejectedOptions(rejectedOptions)}`
    );
  }

  if (techStack.length > 0 || mode === "full") {
    sections.push(
      `TECHNICAL STACK
---------------
${formatList(techStack)}`
    );
  }

  sections.push(
    `FINALIZED DECISIONS
-------------------
${
  decisions.length > 0
    ? decisions.map((d, i) => `  ${i + 1}. ${d}`).join("\n")
    : "  None documented"
}`
  );

  if (preferences.length > 0 || mode === "full") {
    sections.push(
      `USER PREFERENCES & CONSTRAINTS
------------------------------
${formatList(preferences)}`
    );
  }

  if (facts.length > 0 || mode === "full") {
    sections.push(
      `IMPORTANT FACTS & EXACT SPECIFICATIONS
--------------------------------------
${formatList(facts)}`
    );
  }

  sections.push(
    `CURRENT STATE
-------------
Phase: ${context.current_state?.phase || "In progress"}
Progress: ${context.current_state?.progressSummary || context.summary || "See above"}
Last completed: ${context.current_state?.lastCompletedTask || "Not specified"}`
  );

  if (completedTasks.length > 0 || mode === "full") {
    sections.push(
      `COMPLETED TASKS
---------------
${formatList(completedTasks, "✓")}`
    );
  }

  sections.push(
    `PENDING TASKS
-------------
${formatList(pendingTasks, "○")}`
  );

  if (openIssues.length > 0 || mode === "full") {
    sections.push(
      `OPEN ISSUES & BLOCKERS
----------------------
${formatList(openIssues, "⚠")}`
    );
  }

  if (files.length > 0) {
    sections.push(
      `REFERENCED FILES & PATHS
------------------------
${formatList(files)}`
    );
  }

  const codeBlock = formatCodeSnippets(snippets, mode);
  if (codeBlock) {
    sections.push(
      `AUTHORITATIVE CODE SNIPPETS & COMMANDS
--------------------------------------
${codeBlock}`
    );
  }

  sections.push(
    `LAST USER REQUEST
-----------------
${context.last_user_request || "See pending tasks above"}`
  );

  if (mode !== "compact" || context.last_assistant_response) {
    sections.push(
      `PREVIOUS ASSISTANT RESPONSE SUMMARY
-----------------------------------
${context.last_assistant_response || "See current state above"}`
    );
  }

  return sections.join("\n\n").trim();
}

function buildReuploadRule(context: StructuredContext): string {
  const reuploads = getReuploadFiles(context);
  if (reuploads.length === 0) return "";
  const names = reuploads.map((f) => f.filename).join(", ");
  return `• UPLOADED FILES: The user previously uploaded [${names}]. If raw file access is needed and the user hasn't re-attached them yet, explicitly ask the user to re-upload them before proceeding on file-dependent details.`;
}

export function generateUniversalPrompt(
  context: StructuredContext,
  mode: ContextMode = "full"
): GeneratedPrompt {
  const reuploadFiles = getReuploadFiles(context);
  const reuploadRule = buildReuploadRule(context);
  const content = `
=== CONTEXT BRIDGE — AI CONTEXT HANDOFF (${mode.toUpperCase()}) ===

You are continuing an existing AI conversation. The following is the complete,
structured handoff of everything established so far. Read every section carefully
before responding.

CRITICAL CONTINUATION RULES:
• DO NOT ask the user to re-explain anything covered below
• DO NOT alter established requirements, specs, or finalized decisions
• DO NOT re-suggest any item listed under REJECTED OR SUPERSEDED OPTIONS
• Honor all AI SUGGESTIONS ACCEPTED BY USER exactly as agreed
• Continue directly from CURRENT STATE, LAST USER REQUEST, and PENDING TASKS
${reuploadRule ? `${reuploadRule}\n` : ""}
${buildBaseContext(context, mode)}

=== END OF CONTEXT HANDOFF ===

Acknowledge briefly that you have the full context and continue from the current state (or ask if any re-uploaded files are incoming).`.trim();

  return {
    provider: "universal",
    mode,
    title: "Universal AI Context",
    content,
    characterCount: content.length,
    estimatedTokens: Math.ceil(content.length / 4),
    reuploadFiles,
  };
}

export function generateChatGPTPrompt(
  context: StructuredContext,
  mode: ContextMode = "full"
): GeneratedPrompt {
  const reuploadFiles = getReuploadFiles(context);
  const reuploadRule = buildReuploadRule(context);
  const content = `
You are continuing an existing conversation via ContextBridge (${mode.toUpperCase()} handoff).

Treat the structured context below as authoritative project memory. Nothing here
should be changed, dropped, or re-asked.

${buildBaseContext(context, mode)}

SYSTEM INSTRUCTIONS
-------------------
• Pick up from the exact CURRENT STATE and LAST USER REQUEST above
• Preserve every requirement, exact value, preference, and accepted AI suggestion
• Never propose options listed in REJECTED OR SUPERSEDED OPTIONS unless asked
• Keep all code consistent with the TECHNICAL STACK and CODE SNIPPETS above
${reuploadRule ? `${reuploadRule}\n` : ""}• In your first reply: briefly confirm the current state and either directly execute the next pending task or ask one targeted question if blocked

Begin assisting the user now.`.trim();

  return {
    provider: "chatgpt",
    mode,
    title: "ChatGPT Continuation Prompt",
    content,
    characterCount: content.length,
    estimatedTokens: Math.ceil(content.length / 4),
    reuploadFiles,
  };
}

export function generateClaudePrompt(
  context: StructuredContext,
  mode: ContextMode = "full"
): GeneratedPrompt {
  const reuploadFiles = getReuploadFiles(context);
  const reuploadRule = buildReuploadRule(context);
  const content = `
<context_handoff mode="${mode}">
This conversation is being continued from a previous AI session via ContextBridge.
Treat all requirements, accepted suggestions, rejected options, facts, and code below as authoritative.

<conversation_state>
${buildBaseContext(context, mode)}
</conversation_state>

<instructions>
- Read the full context above carefully before responding
- Continue from the current state — do not restart or re-introduce the project
- Preserve all user requirements and accepted AI suggestions without changing them
- Never re-suggest approaches marked under REJECTED OR SUPERSEDED OPTIONS
- Do not ask the user to repeat information already documented above
${reuploadRule ? `${reuploadRule.replace(/^• /, "- ")}\n` : ""}- Confirm you have the context and immediately continue with the last user request or pending tasks
</instructions>
</context_handoff>`.trim();

  return {
    provider: "claude",
    mode,
    title: "Claude Continuation Prompt",
    content,
    characterCount: content.length,
    estimatedTokens: Math.ceil(content.length / 4),
    reuploadFiles,
  };
}

export function generateGeminiPrompt(
  context: StructuredContext,
  mode: ContextMode = "full"
): GeneratedPrompt {
  const reuploadFiles = getReuploadFiles(context);
  const reuploadRule = buildReuploadRule(context);
  const content = `
[CONTEXT HANDOFF — ContextBridge (${mode.toUpperCase()})]

You are Gemini, continuing an existing AI conversation. Below is the complete
structured context extracted from the previous session. Preserve all details exactly
and pick up seamlessly from where the user left off.

${buildBaseContext(context, mode)}

[CONTINUATION GUIDELINES]
1. Do not restart or change established decisions — continue from CURRENT STATE
2. Preserve all USER REQUIREMENTS, IMPORTANT FACTS, and AI SUGGESTIONS ACCEPTED BY USER
3. Do NOT suggest anything listed under REJECTED OR SUPERSEDED OPTIONS
4. Keep code aligned with the TECHNICAL STACK and AUTHORITATIVE CODE SNIPPETS above
5. Continue smoothly from LAST USER REQUEST and move PENDING TASKS forward
${reuploadRule ? `6. ${reuploadRule.replace(/^• /, "")}\n` : ""}
Ready to continue. Please acknowledge the handoff and proceed.`.trim();

  return {
    provider: "gemini",
    mode,
    title: "Gemini Continuation Prompt",
    content,
    characterCount: content.length,
    estimatedTokens: Math.ceil(content.length / 4),
    reuploadFiles,
  };
}

export function generateGrokPrompt(
  context: StructuredContext,
  mode: ContextMode = "full"
): GeneratedPrompt {
  const reuploadFiles = getReuploadFiles(context);
  const reuploadRule = buildReuploadRule(context);
  const content = `
[AI CONTEXT HANDOFF via ContextBridge (${mode.toUpperCase()})]

Hey Grok — continuing an existing session here. Full authoritative context is below.
No need to re-explain anything; jump straight into the work.

${buildBaseContext(context, mode)}

[RULES]
- This is a direct continuation, not a fresh start
- All requirements, accepted AI suggestions, and decisions above are locked in
- Do NOT re-propose anything under REJECTED OR SUPERSEDED OPTIONS
- Pick up from CURRENT STATE and LAST USER REQUEST immediately
${reuploadRule ? `${reuploadRule.replace(/^• /, "- ")}\n` : ""}- Be direct and keep momentum going`.trim();

  return {
    provider: "grok",
    mode,
    title: "Grok Continuation Prompt",
    content,
    characterCount: content.length,
    estimatedTokens: Math.ceil(content.length / 4),
    reuploadFiles,
  };
}

export function generatePromptForProvider(
  provider: AIProvider | "universal",
  context: StructuredContext,
  mode: ContextMode = "full"
): GeneratedPrompt {
  switch (provider) {
    case "chatgpt":
      return generateChatGPTPrompt(context, mode);
    case "claude":
      return generateClaudePrompt(context, mode);
    case "gemini":
      return generateGeminiPrompt(context, mode);
    case "grok":
      return generateGrokPrompt(context, mode);
    default:
      return generateUniversalPrompt(context, mode);
  }
}

export const AI_PROVIDER_URLS: Record<string, string> = {
  chatgpt: "https://chatgpt.com",
  claude: "https://claude.ai",
  gemini: "https://gemini.google.com",
  grok: "https://grok.com",
};
