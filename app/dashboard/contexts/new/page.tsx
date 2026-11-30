"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ChevronRight,
  ClipboardPaste,
  Upload,
  Zap,
  Search,
  Sparkles,
  Database,
  CheckCircle2,
} from "lucide-react";
import { ContextMode } from "@/lib/types";
import { ProviderGlyph } from "../../components/ProviderIcon";
import styles from "./new.module.css";

const AI_PROVIDERS = [
  { value: "chatgpt", label: "ChatGPT" },
  { value: "claude", label: "Claude" },
  { value: "gemini", label: "Gemini" },
  { value: "grok", label: "Grok" },
  { value: "other", label: "Other" },
];

const EXTRACTION_MODES: { value: ContextMode; label: string; desc: string }[] = [
  { value: "full", label: "Full (Lossless)", desc: "All requirements, accepted AI suggestions, rejected options, files & code" },
  { value: "balanced", label: "Balanced", desc: "Complete structure without boilerplate" },
  { value: "compact", label: "Compact", desc: "Concise essentials for tight token budgets" },
];

export default function NewContextPage() {
  const [title, setTitle] = useState("");
  const [sourceAI, setSourceAI] = useState("chatgpt");
  const [mode, setMode] = useState<ContextMode>("full");
  const [uploadedFilesInput, setUploadedFilesInput] = useState("");
  const [importMethod, setImportMethod] = useState<"paste" | "upload">("paste");
  const [rawText, setRawText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const charCount = rawText.length;
  const estTokens = Math.ceil(charCount / 4);

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!rawText.trim()) { setError("Please paste your conversation text."); return; }
    if (!title.trim()) { setError("Please enter a context name."); return; }
    setLoading(true);
    setError("");
    try {
      const detectedFiles = uploadedFilesInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((filename) => ({
          filename,
          role: "user" as const,
          note: "Specified by user as uploaded in the original chat.",
        }));

      const res = await fetch("/api/contexts/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          sourceAI,
          rawText,
          mode,
          ...(detectedFiles.length > 0 ? { detectedFiles } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Analysis failed."); return; }
      router.push(`/dashboard/contexts/${data.context.id}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawText(text);
    if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ""));
  }

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.breadcrumb}>
            <Link href="/dashboard">Dashboard</Link>
            <ChevronRight size={14} />
            <Link href="/dashboard/contexts">Contexts</Link>
            <ChevronRight size={14} />
            <span>New</span>
          </div>
          <h1 className={styles.pageTitle}>Create Context</h1>
          <p className={styles.pageSubtitle}>
            Import an AI conversation and extract lossless, portable context.
          </p>
        </div>
      </div>

      <div className={styles.content}>
        <form onSubmit={handleAnalyze} className={styles.form}>
          <div className={styles.formSection}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="label" htmlFor="context-title">Context Name</label>
              <input
                id="context-title"
                type="text"
                className="input"
                placeholder="e.g. Invoice API Architecture, Frontend Redesign..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={200}
              />
            </div>
          </div>

          <div className={styles.formSection}>
            <label className="label">Source AI</label>
            <div className={styles.providerGrid}>
              {AI_PROVIDERS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  id={`provider-${p.value}`}
                  className={`${styles.providerBtn} ${sourceAI === p.value ? styles.providerBtnActive : ""}`}
                  onClick={() => setSourceAI(p.value)}
                >
                  <ProviderGlyph provider={p.value} size={14} />
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.formSection}>
            <label className="label">Extraction Mode</label>
            <div className={styles.methodToggle}>
              {EXTRACTION_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  title={m.desc}
                  className={`${styles.methodBtn} ${mode === m.value ? styles.methodBtnActive : ""}`}
                  onClick={() => setMode(m.value)}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.formSection}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="label" htmlFor="uploaded-files-note">
                Files uploaded in previous chat (optional, comma-separated)
              </label>
              <input
                id="uploaded-files-note"
                type="text"
                className="input"
                placeholder="e.g. schema.sql, Q3-report.pdf, wireframe.png"
                value={uploadedFilesInput}
                onChange={(e) => setUploadedFilesInput(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.formSection}>
            <label className="label">Import Method</label>
            <div className={styles.methodToggle} style={{ marginBottom: 16 }}>
              <button
                type="button"
                id="method-paste"
                className={`${styles.methodBtn} ${importMethod === "paste" ? styles.methodBtnActive : ""}`}
                onClick={() => setImportMethod("paste")}
              >
                <ClipboardPaste size={15} />
                Paste conversation
              </button>
              <button
                type="button"
                id="method-upload"
                className={`${styles.methodBtn} ${importMethod === "upload" ? styles.methodBtnActive : ""}`}
                onClick={() => setImportMethod("upload")}
              >
                <Upload size={15} />
                Upload transcript file
              </button>
            </div>

            {importMethod === "paste" ? (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label" htmlFor="conversation-text">
                  Conversation Transcript
                  {charCount > 0 && (
                    <span className={styles.charCount}>
                      {" "}— {charCount.toLocaleString()} chars (~{estTokens.toLocaleString()} tokens)
                    </span>
                  )}
                </label>
                <textarea
                  id="conversation-text"
                  className={`input textarea ${styles.conversationArea}`}
                  placeholder={"Paste your AI conversation here...\n\nUser:\nI want to build a Next.js application...\n\nAssistant:\nSure! We can start with..."}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                />
              </div>
            ) : (
              <div>
                <div className={styles.uploadZone}>
                  <div className={styles.uploadIconWrap}>
                    <Upload size={22} />
                  </div>
                  <p className={styles.uploadText}>
                    Drop your transcript file here or click to browse
                  </p>
                  <p className={styles.uploadHint}>
                    Supports .txt, .md, and .json files
                  </p>
                  <input
                    id="file-upload"
                    type="file"
                    accept=".txt,.md,.json"
                    className={styles.uploadInput}
                    onChange={handleFileUpload}
                  />
                </div>
                {rawText && (
                  <p className={styles.uploadSuccess}>
                    <CheckCircle2 size={15} />
                    File loaded — {charCount.toLocaleString()} characters
                  </p>
                )}
              </div>
            )}
          </div>

          {error && <div className={styles.errorBanner}>{error}</div>}

          <div className={styles.formActions}>
            <Link href="/dashboard" className="btn btn-secondary">
              Cancel
            </Link>
            <button
              id="analyze-btn"
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={loading || !rawText.trim()}
            >
              {loading ? (
                <>
                  <span className="spinner" />
                  Analyzing with AI...
                </>
              ) : (
                <>
                  <Zap size={16} />
                  Analyze Context
                </>
              )}
            </button>
          </div>

          {loading && (
            <div className={styles.loadingHint}>
              <div className={styles.loadingSteps}>
                <div className={styles.loadingStep}>
                  <Search size={15} style={{ color: "var(--accent)" }} />
                  Reading full conversation and file references...
                </div>
                <div className={styles.loadingStep}>
                  <Sparkles size={15} style={{ color: "var(--accent)" }} />
                  Extracting requirements, accepted AI suggestions, and code...
                </div>
                <div className={styles.loadingStep}>
                  <Database size={15} style={{ color: "var(--accent)" }} />
                  Saving structured context snapshot...
                </div>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
