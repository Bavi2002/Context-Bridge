"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Layers,
  Share2,
  FileText,
  CheckSquare,
  Wrench,
  GitCommitHorizontal,
  Handshake,
  Ban,
  Paperclip,
  AlertCircle,
  Code2,
  Clock,
  MapPin,
  Copy,
  Check,
  ArrowLeft,
  ArrowRight,
  MessageSquare,
  Cpu,
  Sparkles,
  Terminal,
  Globe,
} from "lucide-react";
import { StructuredContext } from "@/lib/types";
import { ProviderBadge } from "@/app/dashboard/components/ProviderIcon";
import styles from "./shared.module.css";

const PROVIDERS = [
  { id: "chatgpt", name: "ChatGPT", icon: <MessageSquare size={16} /> },
  { id: "claude", name: "Claude", icon: <Cpu size={16} /> },
  { id: "gemini", name: "Gemini", icon: <Sparkles size={16} /> },
  { id: "grok", name: "Grok", icon: <Terminal size={16} /> },
  { id: "universal", name: "Universal", icon: <Globe size={16} /> },
];

interface Props {
  context: {
    id: string;
    title: string;
    structured: StructuredContext;
    tokensOriginal: number;
    tokensCompressed: number;
    sourceAI: string;
    token: string;
  };
}

export default function SharedContextClient({ context }: Props) {
  const { structured: ctx } = context;
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const compressionPercent = context.tokensOriginal > 0
    ? Math.max(0, Math.round(((context.tokensOriginal - context.tokensCompressed) / context.tokensOriginal) * 100))
    : 0;

  async function handleGenerate(providerId: string) {
    setGeneratingFor(providerId);
    setPrompt(null);
    try {
      const res = await fetch(`/api/shared/${context.token}/prompt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: providerId, mode: "full" }),
      });
      const data = await res.json();
      setPrompt(data.prompt?.content || "");
    } catch {
      setPrompt("Error generating prompt.");
    }
  }

  async function handleCopy() {
    if (!prompt) return;
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className={styles.page}>
      <nav className={styles.nav}>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoMark}>
            <Layers size={15} />
          </span>
          ContextBridge
        </Link>
        <Link href="/auth/signup" className="btn btn-primary btn-sm">
          Create Account
        </Link>
      </nav>

      <div className={styles.container}>
        <div className={styles.sharedBadge}>
          <Share2 size={12} />
          Shared Context
        </div>

        <h1 className={styles.title}>{context.title}</h1>

        <div className={styles.meta}>
          <ProviderBadge provider={context.sourceAI} />
          {compressionPercent > 0 && (
            <span className="badge badge-success">{compressionPercent}% compressed</span>
          )}
        </div>

        {/* Summary */}
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <FileText size={15} className={styles.sectionIcon} />
            Summary
          </h2>
          <p className={styles.sectionText}>{ctx.summary}</p>
        </div>

        <div className={styles.grid}>
          <div>
            {ctx.requirements?.length > 0 && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <CheckSquare size={15} className={styles.sectionIcon} />
                  Requirements
                </h2>
                <ul className={styles.list}>
                  {ctx.requirements.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            )}

            {ctx.technical_stack?.length > 0 && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <Wrench size={15} className={styles.sectionIcon} />
                  Technical Stack
                </h2>
                <div className={styles.chips}>
                  {ctx.technical_stack.map((t, i) => (
                    <span key={i} className="badge badge-accent">{t}</span>
                  ))}
                </div>
              </div>
            )}

            {ctx.decisions?.length > 0 && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <GitCommitHorizontal size={15} className={styles.sectionIcon} />
                  Decisions
                </h2>
                <ol className={styles.list}>
                  {ctx.decisions.map((d, i) => <li key={i}>{d}</li>)}
                </ol>
              </div>
            )}

            {ctx.accepted_suggestions && ctx.accepted_suggestions.length > 0 && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <Handshake size={15} className={styles.sectionIcon} />
                  Accepted AI Suggestions
                </h2>
                <ul className={styles.list}>
                  {ctx.accepted_suggestions.map((s, i) => (
                    <li key={i}>
                      <strong>{s.suggestion}</strong>
                      {s.acceptedDetails ? ` — ${s.acceptedDetails}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {ctx.rejected_options && ctx.rejected_options.length > 0 && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <Ban size={15} className={styles.sectionIcon} />
                  Rejected Options
                </h2>
                <ul className={styles.list}>
                  {ctx.rejected_options.map((r, i) => (
                    <li key={i}>
                      {r.option}{r.reason ? ` (${r.reason})` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div>
            {ctx.uploaded_files && ctx.uploaded_files.length > 0 && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <Paperclip size={15} className={styles.sectionIcon} />
                  Uploaded Files (Re-upload in New Chat)
                </h2>
                <ul className={styles.list}>
                  {ctx.uploaded_files.map((f, i) => (
                    <li key={i}>
                      <strong>{f.filename}</strong>{f.fileType ? ` (${f.fileType})` : ""}: {f.extractedSummary}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {ctx.open_issues?.length > 0 && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <AlertCircle size={15} className={styles.sectionIcon} />
                  Open Issues
                </h2>
                <ul className={styles.list}>
                  {ctx.open_issues.map((iss, i) => <li key={i}>{iss}</li>)}
                </ul>
              </div>
            )}

            {ctx.code_snippets?.length > 0 && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <Code2 size={15} className={styles.sectionIcon} />
                  Code Snippets
                </h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {ctx.code_snippets.map((rawItem, i) => {
                    const item = typeof rawItem === "string"
                      ? { code: rawItem }
                      : (rawItem as { code: string; language?: string; filename?: string; description?: string });
                    return (
                      <div key={i} className={styles.snippetCard}>
                        <div className={styles.snippetHeader}>
                          {item.filename && <span className="mono">{item.filename}</span>}
                          {item.language && <span className="badge badge-neutral">{item.language}</span>}
                          {!item.filename && !item.language && <span>Code Snippet</span>}
                        </div>
                        {item.description && (
                          <p style={{ fontSize: 12, color: "var(--text-secondary)", padding: "8px 12px 0" }}>
                            {item.description}
                          </p>
                        )}
                        <pre className={styles.snippetPre}>
                          <code>{item.code}</code>
                        </pre>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {ctx.pending_tasks?.length > 0 && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <Clock size={15} className={styles.sectionIcon} />
                  Pending Tasks
                </h2>
                <ul className={styles.list}>
                  {ctx.pending_tasks.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              </div>
            )}

            {ctx.current_state && (
              <div className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <MapPin size={15} className={styles.sectionIcon} />
                  Current State
                </h2>
                <p className={styles.sectionText}>{ctx.current_state.progressSummary}</p>
              </div>
            )}
          </div>
        </div>

        {/* Continue with AI */}
        <div className={styles.continueSection}>
          <h2 className={styles.continueSectionTitle}>Continue with AI</h2>
          <p className={styles.continueSectionSub}>
            Select a target AI to generate a ready-to-paste continuation prompt.
          </p>

          {!prompt ? (
            <div className={styles.providerGrid}>
              {PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  id={`shared-continue-${p.id}`}
                  className={styles.providerBtn}
                  onClick={() => handleGenerate(p.id)}
                  disabled={generatingFor !== null}
                >
                  <span className={styles.providerIcon}>{p.icon}</span>
                  <span style={{ flex: 1 }}>{p.name}</span>
                  {generatingFor === p.id ? (
                    <span className="spinner spinner-dark" style={{ width: 14, height: 14 }} />
                  ) : (
                    <ArrowRight size={15} style={{ color: "var(--text-muted)" }} />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className={styles.promptSection}>
              <div className={styles.promptBox}>
                <pre className={styles.promptText}>{prompt}</pre>
              </div>
              <div className={styles.promptActions}>
                <button id="copy-shared-prompt" className="btn btn-primary" onClick={handleCopy}>
                  {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy Prompt</>}
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => { setPrompt(null); setGeneratingFor(null); }}
                >
                  <ArrowLeft size={14} />
                  Choose another AI
                </button>
              </div>
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <p>Want to save and bridge your own AI contexts?</p>
          <Link href="/auth/signup" className="btn btn-primary">
            Get ContextBridge for free
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
