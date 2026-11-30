export type AIProvider = "chatgpt" | "claude" | "gemini" | "grok" | "other";

export type ContextMode = "full" | "balanced" | "compact";

export interface ProjectInfo {
  name: string;
  description: string;
  goal: string;
  type?: string;
}

export interface CurrentState {
  phase: string;
  lastCompletedTask?: string;
  progressSummary: string;
}

export interface CodeSnippet {
  code: string;
  language?: string;
  filename?: string;
  description?: string;
}

export interface UploadedFileInfo {
  filename: string;
  fileType?: string;
  uploadedBy?: "user" | "assistant";
  purpose?: string;
  extractedSummary: string;
  reuploadRequired: boolean;
  reuploadNote?: string;
}

export interface AcceptedSuggestion {
  suggestion: string;
  acceptedDetails?: string;
  rationale?: string;
}

export interface RejectedOption {
  option: string;
  reason?: string;
}

export interface DetectedFileHint {
  filename: string;
  fileType?: string;
  role?: "user" | "assistant";
  note?: string;
}

export interface AnalyzeOptions {
  mode?: ContextMode;
  detectedFiles?: DetectedFileHint[];
}

export interface StructuredContext {
  title: string;
  summary: string;
  project: ProjectInfo;
  requirements: string[];
  accepted_suggestions?: AcceptedSuggestion[];
  rejected_options?: RejectedOption[];
  technical_stack: string[];
  decisions: string[];
  user_preferences: string[];
  important_facts: string[];
  current_state: CurrentState;
  open_issues: string[];
  completed_tasks: string[];
  pending_tasks: string[];
  files: string[];
  uploaded_files?: UploadedFileInfo[];
  code_snippets: (string | CodeSnippet)[];
  last_user_request: string;
  last_assistant_response: string;
}

export interface TokenStats {
  tokensOriginal: number;
  tokensCompressed: number;
  compressionPercent: number;
}

export interface ContextWithStats {
  structured: StructuredContext;
  stats: TokenStats;
}

export interface GeneratedPrompt {
  provider: AIProvider | "universal";
  mode?: ContextMode;
  title: string;
  content: string;
  characterCount: number;
  estimatedTokens: number;
  reuploadFiles?: UploadedFileInfo[];
}
