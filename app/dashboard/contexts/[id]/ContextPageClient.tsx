"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ChevronRight,
  Save,
  Check,
  Share2,
  ArrowRight,
  AlertTriangle,
  FileText,
  Paperclip,
  CheckSquare,
  Handshake,
  Ban,
  Wrench,
  GitCommitHorizontal,
  Code2,
  MapPin,
  Bookmark,
  SlidersHorizontal,
  AlertCircle,
  Clock,
  CheckCircle2,
  FolderOpen,
  MessageSquare,
  History,
  X,
  Copy,
} from "lucide-react";
import { StructuredContext } from "@/lib/types";
import { ProviderBadge } from "../../components/ProviderIcon";
import {
  ContinueModal,
  EditableList,
  CodeSnippetList,
  UploadedFileList,
  AcceptedSuggestionList,
  RejectedOptionList,
} from "./ContextComponents";
import styles from "./context.module.css";

interface ContextPageClientProps {
  context: {
    id: string;
    projectId?: string | null;
    title: string;
    structured: StructuredContext;
    tokensOriginal: number;
    tokensCompressed: number;
    currentVersion: number;
    conversation?: { sourceAI: string } | null;
    versions: { version: number; changeSummary?: string | null; createdAt: string }[];
    sharedLinks: { id: string; token: string; viewCount: number }[];
  };
  projects: { id: string; name: string }[];
}

export default function ContextPageClient({ context, projects }: ContextPageClientProps) {
  const [ctx, setCtx] = useState(context.structured);
  const [title, setTitle] = useState(context.title);
  const [projectId, setProjectId] = useState(context.projectId || "");
  const [showContinue, setShowContinue] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [shareToken, setShareToken] = useState(
    context.sharedLinks[0]?.token || null
  );
  const [saving, startSave] = useTransition();
  const [saved, setSaved] = useState(false);
  const router = useRouter();

  const compressionPercent = context.tokensOriginal > 0
    ? Math.max(0, Math.round(((context.tokensOriginal - context.tokensCompressed) / context.tokensOriginal) * 100))
    : 0;

  const reuploadFiles = (ctx.uploaded_files || []).filter((f) => f.reuploadRequired !== false);

  function updateCtx(updates: Partial<StructuredContext>) {
    setCtx((prev) => ({ ...prev, ...updates }));
  }

  function handleSave() {
    startSave(async () => {
      await fetch(`/api/contexts/${context.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, structured: { ...ctx }, changeSummary: "Manual edit" }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      router.refresh();
    });
  }

  async function handleAssignProject(newProjectId: string) {
    setProjectId(newProjectId);
    await fetch(`/api/contexts/${context.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: newProjectId === "" ? null : newProjectId }),
    });
    router.refresh();
  }

  async function handleShare() {
    if (shareToken) { setShowShare(true); return; }
    const res = await fetch(`/api/contexts/${context.id}/share`, { method: "POST" });
    const data = await res.json();
    setShareToken(data.token);
    setShowShare(true);
  }

  const shareUrl = shareToken
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/shared/${shareToken}`
    : null;

  return (
    <div>
      {/* Header */}
      <div className={styles.pageHeader}>
        <div className={styles.headerLeft}>
          <div className={styles.breadcrumb}>
            <Link href="/dashboard">Dashboard</Link>
            <ChevronRight size={14} />
            <Link href="/dashboard/contexts">Contexts</Link>
            <ChevronRight size={14} />
            <span className="truncate">{context.title}</span>
          </div>
          <div className={styles.titleRow}>
            <input
              className={styles.titleInput}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              id="context-title-edit"
            />
          </div>
          <div className={styles.headerMeta}>
            {context.conversation?.sourceAI && (
              <ProviderBadge provider={context.conversation.sourceAI} />
            )}
            <span className="badge badge-neutral">v{context.currentVersion}</span>
            <select
              className="input select"
              value={projectId}
              onChange={(e) => handleAssignProject(e.target.value)}
              style={{ width: "auto", padding: "3px 30px 3px 10px", height: "28px", fontSize: "12.5px" }}
            >
              <option value="">No Project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            {compressionPercent > 0 && (
              <span className="badge badge-success">{compressionPercent}% compressed</span>
            )}
            {reuploadFiles.length > 0 && (
              <span className="badge badge-warning">
                <AlertTriangle size={12} />
                {reuploadFiles.length} file{reuploadFiles.length > 1 ? "s" : ""} to re-upload
              </span>
            )}
          </div>
        </div>
        <div className={styles.headerActions}>
          <button id="save-ctx-btn" className="btn btn-secondary btn-sm" onClick={handleSave} disabled={saving}>
            {saving ? <span className="spinner spinner-dark" style={{ width: 13, height: 13 }} /> : saved ? <Check size={14} /> : <Save size={14} />}
            {saved ? "Saved" : saving ? "Saving..." : "Save Changes"}
          </button>
          <button id="share-ctx-btn" className="btn btn-secondary btn-sm" onClick={handleShare}>
            <Share2 size={14} />
            Share
          </button>
          <button id="continue-with-ai-btn" className="btn btn-primary" onClick={() => setShowContinue(true)}>
            Continue with AI
            <ArrowRight size={15} />
          </button>
        </div>
      </div>

      <div className={styles.content}>
        {reuploadFiles.length > 0 && (
          <div className={styles.reuploadAlert}>
            <AlertTriangle size={18} className={styles.reuploadAlertIcon} />
            <div>
              <strong>Uploaded Files Detected — Re-upload in your next AI chat:</strong>{" "}
              {reuploadFiles.map((f) => f.filename).join(", ")}. Key findings are preserved in the handoff prompt, and the receiving AI will prompt you if raw files are needed.
            </div>
          </div>
        )}

        {/* Token stats */}
        <div className={styles.statsRow}>
          <div className={styles.statItem}>
            <div className={styles.statVal}>{context.tokensOriginal.toLocaleString()}</div>
            <div className={styles.statLbl}>Original tokens</div>
          </div>
          <div className={styles.statArrow}>
            <ArrowRight size={18} />
          </div>
          <div className={styles.statItem}>
            <div className={`${styles.statVal} ${styles.statValGreen}`}>{context.tokensCompressed.toLocaleString()}</div>
            <div className={styles.statLbl}>Context tokens</div>
          </div>
          <div className={styles.statItem} style={{ marginLeft: "auto" }}>
            <div className={`${styles.statVal} ${styles.statValAccent}`}>{compressionPercent}%</div>
            <div className={styles.statLbl}>Compression</div>
          </div>
        </div>

        <div className={styles.grid}>
          {/* Left column */}
          <div className={styles.leftCol}>
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <FileText size={15} className={styles.sectionTitleIcon} />
                Summary
              </h2>
              <textarea
                className={`input textarea ${styles.summaryArea}`}
                value={ctx.summary}
                onChange={(e) => updateCtx({ summary: e.target.value })}
                id="edit-summary"
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <Paperclip size={15} className={styles.sectionTitleIcon} />
                Uploaded Files (Re-upload Checklist)
              </h2>
              <UploadedFileList
                items={ctx.uploaded_files || []}
                onChange={(items) => updateCtx({ uploaded_files: items })}
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <CheckSquare size={15} className={styles.sectionTitleIcon} />
                User Requirements
              </h2>
              <EditableList
                items={ctx.requirements || []}
                onChange={(items) => updateCtx({ requirements: items })}
                placeholder="Add requirement..."
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <Handshake size={15} className={styles.sectionTitleIcon} />
                AI Suggestions Accepted by User
              </h2>
              <AcceptedSuggestionList
                items={ctx.accepted_suggestions || []}
                onChange={(items) => updateCtx({ accepted_suggestions: items })}
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <Ban size={15} className={styles.sectionTitleIcon} />
                Rejected / Superseded Options
              </h2>
              <RejectedOptionList
                items={ctx.rejected_options || []}
                onChange={(items) => updateCtx({ rejected_options: items })}
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <Wrench size={15} className={styles.sectionTitleIcon} />
                Technical Stack
              </h2>
              {(ctx.technical_stack || []).length > 0 && (
                <div className={styles.chipGroup}>
                  {(ctx.technical_stack || []).map((tech, i) => (
                    <span key={i} className="badge badge-accent">{tech}</span>
                  ))}
                </div>
              )}
              <EditableList
                items={ctx.technical_stack || []}
                onChange={(items) => updateCtx({ technical_stack: items })}
                placeholder="Add technology..."
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <GitCommitHorizontal size={15} className={styles.sectionTitleIcon} />
                Finalized Decisions
              </h2>
              <EditableList
                items={ctx.decisions || []}
                onChange={(items) => updateCtx({ decisions: items })}
                placeholder="Add decision..."
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <Code2 size={15} className={styles.sectionTitleIcon} />
                Code Snippets &amp; Commands
              </h2>
              <CodeSnippetList
                items={ctx.code_snippets || []}
                onChange={(items) => updateCtx({ code_snippets: items })}
                placeholder="Add code snippet or command..."
              />
            </section>
          </div>

          {/* Right column */}
          <div className={styles.rightCol}>
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <MapPin size={15} className={styles.sectionTitleIcon} />
                Current State
              </h2>
              <div className="form-group">
                <label className="label">Phase</label>
                <input
                  className="input"
                  value={ctx.current_state?.phase || ""}
                  onChange={(e) => updateCtx({ current_state: { ...ctx.current_state, phase: e.target.value } })}
                  id="edit-phase"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label">Progress Summary</label>
                <textarea
                  className="input textarea"
                  style={{ minHeight: 88, background: "var(--bg-primary)" }}
                  value={ctx.current_state?.progressSummary || ""}
                  onChange={(e) => updateCtx({ current_state: { ...ctx.current_state, progressSummary: e.target.value } })}
                  id="edit-progress"
                />
              </div>
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <Bookmark size={15} className={styles.sectionTitleIcon} />
                Important Facts &amp; Exact Specs
              </h2>
              <EditableList
                items={ctx.important_facts || []}
                onChange={(items) => updateCtx({ important_facts: items })}
                placeholder="Add fact, constraint, URL, or exact value..."
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <SlidersHorizontal size={15} className={styles.sectionTitleIcon} />
                User Preferences &amp; Constraints
              </h2>
              <EditableList
                items={ctx.user_preferences || []}
                onChange={(items) => updateCtx({ user_preferences: items })}
                placeholder="Add preference..."
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <AlertCircle size={15} className={styles.sectionTitleIcon} />
                Open Issues
              </h2>
              <EditableList
                items={ctx.open_issues || []}
                onChange={(items) => updateCtx({ open_issues: items })}
                placeholder="Add issue..."
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <Clock size={15} className={styles.sectionTitleIcon} />
                Pending Tasks
              </h2>
              <EditableList
                items={ctx.pending_tasks || []}
                onChange={(items) => updateCtx({ pending_tasks: items })}
                placeholder="Add task..."
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <CheckCircle2 size={15} className={styles.sectionTitleIcon} />
                Completed Tasks
              </h2>
              <EditableList
                items={ctx.completed_tasks || []}
                onChange={(items) => updateCtx({ completed_tasks: items })}
                placeholder="Add completed task..."
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <FolderOpen size={15} className={styles.sectionTitleIcon} />
                Referenced Files &amp; Paths
              </h2>
              <EditableList
                items={ctx.files || []}
                onChange={(items) => updateCtx({ files: items })}
                placeholder="Add file path..."
              />
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <MessageSquare size={15} className={styles.sectionTitleIcon} />
                Last User Request
              </h2>
              <textarea
                className="input textarea"
                style={{ minHeight: 84, background: "var(--bg-primary)" }}
                value={ctx.last_user_request || ""}
                onChange={(e) => updateCtx({ last_user_request: e.target.value })}
                id="edit-last-request"
              />
            </section>

            {context.versions.length > 0 && (
              <section className={styles.section}>
                <h2 className={styles.sectionTitle}>
                  <History size={15} className={styles.sectionTitleIcon} />
                  Version History
                </h2>
                <div className={styles.versionList}>
                  {context.versions.map((v) => (
                    <div key={v.version} className={styles.versionItem}>
                      <span className="badge badge-neutral">v{v.version}</span>
                      <span className={styles.versionSummary}>{v.changeSummary || "—"}</span>
                      <span className={styles.versionDate}>
                        {new Date(v.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      {/* Continue modal */}
      {showContinue && (
        <ContinueModal contextId={context.id} onClose={() => setShowContinue(false)} />
      )}

      {/* Share modal */}
      {showShare && shareUrl && (
        <div className={styles.modalOverlay} onClick={() => setShowShare(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()} id="share-modal" style={{ maxWidth: 480 }}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Share Context</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowShare(false)} aria-label="Close">
                <X size={17} />
              </button>
            </div>
            <div style={{ padding: 24 }}>
              <p style={{ fontSize: 13.5, color: "var(--text-secondary)", marginBottom: 14 }}>
                Anyone with this link can view this structured context and generate continuation prompts.
              </p>
              <div className={styles.shareUrlBox}>
                <input
                  id="share-url-input"
                  className="input mono"
                  value={shareUrl}
                  readOnly
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                />
                <button
                  id="copy-share-url-btn"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    navigator.clipboard.writeText(shareUrl);
                    setShareCopied(true);
                    setTimeout(() => setShareCopied(false), 2000);
                  }}
                >
                  {shareCopied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
