"use client";
import { useState } from "react";
import {
  UploadedFileInfo,
  AcceptedSuggestion,
  RejectedOption,
  ContextMode,
} from "@/lib/types";
import styles from "./context.module.css";
import {
  MessageSquare,
  Cpu,
  Sparkles,
  Terminal,
  Globe,
  Copy,
  Check,
  X,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Pencil,
  Trash2,
  Plus,
  ExternalLink,
  CheckCircle2,
} from "lucide-react";

interface ContinueModalProps {
  contextId: string;
  onClose: () => void;
}

const PROVIDERS = [
  { id: "chatgpt", name: "ChatGPT", icon: <MessageSquare size={17} />, url: "https://chatgpt.com", desc: "GPT-4o, o3, GPT-4" },
  { id: "claude", name: "Claude", icon: <Cpu size={17} />, url: "https://claude.ai", desc: "Claude Sonnet, Opus, Haiku" },
  { id: "gemini", name: "Gemini", icon: <Sparkles size={17} />, url: "https://gemini.google.com", desc: "Gemini Pro, Flash" },
  { id: "grok", name: "Grok", icon: <Terminal size={17} />, url: "https://grok.com", desc: "Grok" },
  { id: "universal", name: "Universal", icon: <Globe size={17} />, url: "", desc: "Works with any AI" },
] as const;

const MODES: { id: ContextMode; label: string; desc: string }[] = [
  { id: "full", label: "Full (Lossless)", desc: "All requirements, accepted AI suggestions, code & files" },
  { id: "balanced", label: "Balanced", desc: "Full structure without empty sections" },
  { id: "compact", label: "Compact", desc: "Concise essentials for smaller context limits" },
];

function encodeUtf8Base64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function ContinueModal({ contextId, onClose }: ContinueModalProps) {
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [mode, setMode] = useState<ContextMode>("full");
  const [prompt, setPrompt] = useState<string | null>(null);
  const [reuploadFiles, setReuploadFiles] = useState<UploadedFileInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [openedNotice, setOpenedNotice] = useState(false);

  async function handleGenerate(providerId: string, nextMode: ContextMode = mode) {
    setSelectedProvider(providerId);
    setLoading(true);
    setPrompt(null);
    setOpenedNotice(false);
    try {
      const res = await fetch(`/api/contexts/${contextId}/generate-prompt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: providerId, mode: nextMode }),
      });
      const data = await res.json();
      setPrompt(data.prompt?.content || "");
      setReuploadFiles(data.prompt?.reuploadFiles || []);
    } catch {
      setPrompt("Error generating prompt.");
      setReuploadFiles([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!prompt) return;
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleOpenProvider(url: string) {
    if (!prompt) return;
    const encoded = encodeURIComponent(encodeUtf8Base64(prompt));
    if (encoded.length <= 1600) {
      window.open(`${url}?cb_prompt=${encoded}`, "_blank", "noopener,noreferrer");
      return;
    }
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setOpenedNotice(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {}
    window.open(`${url}?cb_clipboard=1`, "_blank", "noopener,noreferrer");
  }

  const providerUrl = PROVIDERS.find((p) => p.id === selectedProvider)?.url;

  return (
    <div className={styles.modalOverlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal} id="continue-modal">
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Continue with AI</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose} id="close-modal-btn" aria-label="Close">
            <X size={17} />
          </button>
        </div>

        {!selectedProvider ? (
          <div className={styles.providerList}>
            <div style={{ marginBottom: 10 }}>
              <label className="label" style={{ marginBottom: 6 }}>Prompt Detail Mode</label>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`btn btn-sm ${mode === m.id ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => setMode(m.id)}
                    title={m.desc}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <p className={styles.modalSubtitle}>
              Select a target AI to generate a tailored continuation prompt.
            </p>
            {PROVIDERS.map((p) => (
              <button
                key={p.id}
                id={`choose-${p.id}`}
                className={styles.providerItem}
                onClick={() => handleGenerate(p.id, mode)}
              >
                <span className={styles.providerItemIcon}>{p.icon}</span>
                <div className={styles.providerItemInfo}>
                  <div className={styles.providerItemName}>{p.name}</div>
                  <div className={styles.providerItemDesc}>{p.desc}</div>
                </div>
                <span className={styles.providerItemArrow}><ArrowRight size={16} /></span>
              </button>
            ))}
          </div>
        ) : (
          <div className={styles.promptPanel}>
            <div className={styles.promptHeader}>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => { setSelectedProvider(null); setPrompt(null); }}
                id="back-to-providers"
              >
                <ArrowLeft size={14} />
                Back
              </button>
              <span className={styles.promptProviderLabel}>
                {PROVIDERS.find((p) => p.id === selectedProvider)?.icon}
                {PROVIDERS.find((p) => p.id === selectedProvider)?.name} Prompt
              </span>
              <select
                className="input select"
                value={mode}
                onChange={(e) => {
                  const nextMode = e.target.value as ContextMode;
                  setMode(nextMode);
                  handleGenerate(selectedProvider, nextMode);
                }}
                style={{ width: "auto", marginLeft: "auto", height: 32, padding: "2px 28px 2px 10px", fontSize: 12.5 }}
              >
                {MODES.map((m) => (
                  <option key={m.id} value={m.id}>{m.label}</option>
                ))}
              </select>
            </div>

            {reuploadFiles.length > 0 && (
              <div className={styles.reuploadAlert} style={{ marginBottom: 0 }}>
                <AlertTriangle size={16} className={styles.reuploadAlertIcon} />
                <div>
                  <strong style={{ display: "block", marginBottom: 4 }}>
                    Re-upload these files in your new {PROVIDERS.find((p) => p.id === selectedProvider)?.name} chat:
                  </strong>
                  <ul style={{ margin: "0 0 0 18px", padding: 0 }}>
                    {reuploadFiles.map((f, i) => (
                      <li key={i}>
                        <strong>{f.filename}</strong>
                        {f.fileType ? ` (${f.fileType})` : ""}
                        {f.reuploadNote ? ` — ${f.reuploadNote}` : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {loading ? (
              <div className={styles.promptLoading}>
                <div className="spinner spinner-dark" />
                <span>Generating continuation prompt...</span>
              </div>
            ) : (
              <>
                <div className={styles.promptBox}>
                  <pre className={styles.promptText}>{prompt}</pre>
                </div>
                <div className={styles.promptStats}>
                  ~{Math.ceil((prompt?.length || 0) / 4).toLocaleString()} tokens
                  {" · "}
                  {(prompt?.length || 0).toLocaleString()} characters
                </div>
                <div className={styles.promptActions}>
                  <button
                    id="copy-prompt-btn"
                    className="btn btn-primary"
                    onClick={handleCopy}
                  >
                    {copied ? <><Check size={15} /> Copied</> : <><Copy size={15} /> Copy Prompt</>}
                  </button>
                  {providerUrl && (
                    <button
                      type="button"
                      id={`open-${selectedProvider}-btn`}
                      onClick={() => handleOpenProvider(providerUrl)}
                      className="btn btn-secondary"
                    >
                      Open {PROVIDERS.find((p) => p.id === selectedProvider)?.name}
                      <ExternalLink size={14} />
                    </button>
                  )}
                </div>
                {openedNotice && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "var(--success)", fontWeight: 500 }}>
                    <CheckCircle2 size={14} />
                    Full prompt copied to clipboard — press Ctrl+V (or Cmd+V) in the new chat box.
                  </div>
                )}
                <div className={styles.promptInstructions}>
                  <strong>Next steps:</strong> Paste this prompt as your first message in the new chat
                  {reuploadFiles.length > 0 ? ", and re-upload the listed file(s) alongside it." : "."}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface EditableListProps {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
}

export function EditableList({ items, onChange, placeholder = "Add item..." }: EditableListProps) {
  const [newItem, setNewItem] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");

  function handleAdd() {
    if (!newItem.trim()) return;
    onChange([...items, newItem.trim()]);
    setNewItem("");
  }

  function handleDelete(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  function startEdit(index: number) {
    setEditingIndex(index);
    setEditValue(items[index]);
  }

  function saveEdit() {
    if (editingIndex === null) return;
    const updated = [...items];
    updated[editingIndex] = editValue.trim() || items[editingIndex];
    onChange(updated);
    setEditingIndex(null);
  }

  return (
    <div className={styles.editableList}>
      {items.map((item, i) => (
        <div key={i} className={styles.editableItem}>
          {editingIndex === i ? (
            <div className={styles.editableItemEdit}>
              <input
                className="input"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); if (e.key === "Escape") setEditingIndex(null); }}
                autoFocus
              />
              <button className="btn btn-primary btn-sm" onClick={saveEdit}>Save</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingIndex(null)}>Cancel</button>
            </div>
          ) : (
            <>
              <span className={styles.editableItemText}>{item}</span>
              <div className={styles.editableItemActions}>
                <button className="btn btn-ghost btn-sm btn-icon" onClick={() => startEdit(i)} title="Edit" aria-label="Edit">
                  <Pencil size={13} />
                </button>
                <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleDelete(i)} title="Delete" aria-label="Delete" style={{ color: "var(--error)" }}>
                  <Trash2 size={13} />
                </button>
              </div>
            </>
          )}
        </div>
      ))}
      <div className={styles.editableAdd}>
        <input
          className="input"
          placeholder={placeholder}
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAdd(); } }}
        />
        <button className="btn btn-secondary btn-sm" onClick={handleAdd}>
          <Plus size={14} />
          Add
        </button>
      </div>
    </div>
  );
}

export function UploadedFileList({
  items,
  onChange,
}: {
  items: UploadedFileInfo[];
  onChange: (items: UploadedFileInfo[]) => void;
}) {
  const [newFilename, setNewFilename] = useState("");
  const [newSummary, setNewSummary] = useState("");

  function handleAdd() {
    if (!newFilename.trim()) return;
    const filename = newFilename.trim();
    const ext = filename.includes(".") ? filename.split(".").pop()?.toLowerCase() : undefined;
    onChange([
      ...items,
      {
        filename,
        fileType: ext,
        uploadedBy: "user",
        extractedSummary: newSummary.trim() || "Uploaded in previous chat.",
        reuploadRequired: true,
        reuploadNote: `Re-upload "${filename}" in the new chat if needed.`,
      },
    ]);
    setNewFilename("");
    setNewSummary("");
  }

  function handleToggleReupload(index: number) {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      reuploadRequired: !updated[index].reuploadRequired,
    };
    onChange(updated);
  }

  function handleDelete(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  return (
    <div className={styles.editableList}>
      {items.map((file, i) => (
        <div
          key={i}
          className={styles.editableItem}
          style={{ flexDirection: "column", alignItems: "stretch", padding: "10px 12px", gap: 6 }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <strong style={{ fontSize: 13 }}>{file.filename}</strong>
              {file.fileType && <span className="badge badge-neutral">{file.fileType}</span>}
              <button
                type="button"
                className={`badge ${file.reuploadRequired ? "badge-warning" : "badge-neutral"}`}
                style={{ cursor: "pointer" }}
                onClick={() => handleToggleReupload(i)}
                title="Toggle re-upload requirement"
              >
                {file.reuploadRequired ? "Re-upload in new chat" : "Reference only"}
              </button>
            </div>
            <button
              className="btn btn-ghost btn-sm btn-icon"
              onClick={() => handleDelete(i)}
              style={{ color: "var(--error)" }}
              title="Remove file"
              aria-label="Remove file"
            >
              <Trash2 size={13} />
            </button>
          </div>
          {file.extractedSummary && (
            <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.45 }}>
              {file.extractedSummary}
            </p>
          )}
        </div>
      ))}
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
        <div style={{ display: "flex", gap: 6 }}>
          <input
            className="input"
            placeholder="Filename (e.g. schema.sql, report.pdf)"
            value={newFilename}
            onChange={(e) => setNewFilename(e.target.value)}
          />
          <button className="btn btn-secondary btn-sm" onClick={handleAdd}>
            <Plus size={14} />
            Add File
          </button>
        </div>
        {newFilename.trim() && (
          <input
            className="input"
            placeholder="Summary of what was in this file..."
            value={newSummary}
            onChange={(e) => setNewSummary(e.target.value)}
          />
        )}
      </div>
    </div>
  );
}

export function AcceptedSuggestionList({
  items,
  onChange,
}: {
  items: AcceptedSuggestion[];
  onChange: (items: AcceptedSuggestion[]) => void;
}) {
  const [suggestion, setSuggestion] = useState("");
  const [details, setDetails] = useState("");

  function handleAdd() {
    if (!suggestion.trim()) return;
    onChange([
      ...items,
      {
        suggestion: suggestion.trim(),
        ...(details.trim() ? { acceptedDetails: details.trim() } : {}),
      },
    ]);
    setSuggestion("");
    setDetails("");
  }

  function handleDelete(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  return (
    <div className={styles.editableList}>
      {items.map((item, i) => (
        <div
          key={i}
          className={styles.editableItem}
          style={{ flexDirection: "column", alignItems: "stretch", padding: "9px 12px", gap: 4 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 500 }}>
              <Check size={14} style={{ color: "var(--success)", flexShrink: 0 }} />
              {item.suggestion}
            </span>
            <button
              className="btn btn-ghost btn-sm btn-icon"
              onClick={() => handleDelete(i)}
              style={{ color: "var(--error)" }}
              title="Delete"
              aria-label="Delete"
            >
              <Trash2 size={13} />
            </button>
          </div>
          {item.acceptedDetails && (
            <span style={{ fontSize: 12, color: "var(--text-secondary)", paddingLeft: 20 }}>
              Agreed details: {item.acceptedDetails}
            </span>
          )}
          {item.rationale && (
            <span style={{ fontSize: 12, color: "var(--text-muted)", paddingLeft: 20 }}>
              Rationale: {item.rationale}
            </span>
          )}
        </div>
      ))}
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
        <div style={{ display: "flex", gap: 6 }}>
          <input
            className="input"
            placeholder="AI suggestion accepted by user..."
            value={suggestion}
            onChange={(e) => setSuggestion(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAdd(); } }}
          />
          <button className="btn btn-secondary btn-sm" onClick={handleAdd}>
            <Plus size={14} />
            Add
          </button>
        </div>
        {suggestion.trim() && (
          <input
            className="input"
            placeholder="Agreed scope/modifications (optional)"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
        )}
      </div>
    </div>
  );
}

export function RejectedOptionList({
  items,
  onChange,
}: {
  items: RejectedOption[];
  onChange: (items: RejectedOption[]) => void;
}) {
  const [option, setOption] = useState("");
  const [reason, setReason] = useState("");

  function handleAdd() {
    if (!option.trim()) return;
    onChange([
      ...items,
      {
        option: option.trim(),
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      },
    ]);
    setOption("");
    setReason("");
  }

  function handleDelete(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  return (
    <div className={styles.editableList}>
      {items.map((item, i) => (
        <div
          key={i}
          className={styles.editableItem}
          style={{ flexDirection: "column", alignItems: "stretch", padding: "9px 12px", gap: 4 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 500 }}>
              <X size={14} style={{ color: "var(--error)", flexShrink: 0 }} />
              {item.option}
            </span>
            <button
              className="btn btn-ghost btn-sm btn-icon"
              onClick={() => handleDelete(i)}
              style={{ color: "var(--error)" }}
              title="Delete"
              aria-label="Delete"
            >
              <Trash2 size={13} />
            </button>
          </div>
          {item.reason && (
            <span style={{ fontSize: 12, color: "var(--text-muted)", paddingLeft: 20 }}>
              Reason: {item.reason}
            </span>
          )}
        </div>
      ))}
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
        <div style={{ display: "flex", gap: 6 }}>
          <input
            className="input"
            placeholder="Rejected or superseded option..."
            value={option}
            onChange={(e) => setOption(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAdd(); } }}
          />
          <button className="btn btn-secondary btn-sm" onClick={handleAdd}>
            <Plus size={14} />
            Add
          </button>
        </div>
        {option.trim() && (
          <input
            className="input"
            placeholder="Reason / replacement (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        )}
      </div>
    </div>
  );
}

export interface CodeSnippet {
  code: string;
  language?: string;
  filename?: string;
  description?: string;
}

interface CodeSnippetListProps {
  items: (string | CodeSnippet)[];
  onChange: (items: (string | CodeSnippet)[]) => void;
  placeholder?: string;
}

export function CodeSnippetList({ items, onChange, placeholder = "Add snippet..." }: CodeSnippetListProps) {
  const [newItem, setNewItem] = useState<CodeSnippet>({ code: "", language: "", filename: "" });
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState<CodeSnippet>({ code: "" });
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  function handleAdd() {
    if (!newItem.code.trim()) return;
    onChange([...items, { ...newItem, code: newItem.code.trim() }]);
    setNewItem({ code: "", language: "", filename: "" });
  }

  function handleDelete(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  function startEdit(index: number) {
    setEditingIndex(index);
    const item = items[index];
    setEditValue(typeof item === "string" ? { code: item } : { ...item });
  }

  function saveEdit() {
    if (editingIndex === null) return;
    const updated = [...items];
    updated[editingIndex] = {
      ...editValue,
      code:
        editValue.code.trim() ||
        (typeof items[editingIndex] === "string"
          ? (items[editingIndex] as string)
          : (items[editingIndex] as CodeSnippet).code),
    };
    onChange(updated);
    setEditingIndex(null);
  }

  async function handleCopy(text: string, index: number) {
    await navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  }

  return (
    <div className={styles.editableList} style={{ gap: 12 }}>
      {items.map((rawItem, i) => {
        const item: CodeSnippet = typeof rawItem === "string" ? { code: rawItem } : rawItem;
        return (
          <div key={i} className={styles.snippetCard}>
            {editingIndex === i ? (
              <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    className="input"
                    placeholder="Filename (e.g. app.ts)"
                    value={editValue.filename || ""}
                    onChange={(e) => setEditValue({ ...editValue, filename: e.target.value })}
                    style={{ flex: 1 }}
                  />
                  <input
                    className="input"
                    placeholder="Language (e.g. typescript)"
                    value={editValue.language || ""}
                    onChange={(e) => setEditValue({ ...editValue, language: e.target.value })}
                    style={{ width: 150 }}
                  />
                </div>
                <textarea
                  className="input textarea mono"
                  value={editValue.code}
                  onChange={(e) => setEditValue({ ...editValue, code: e.target.value })}
                  autoFocus
                  style={{ minHeight: 120, fontSize: 12.5 }}
                />
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                  <button className="btn btn-primary btn-sm" onClick={saveEdit}>Save</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditingIndex(null)}>Cancel</button>
                </div>
              </div>
            ) : (
              <div>
                <div className={styles.snippetHeader}>
                  <div className={styles.snippetMeta}>
                    {item.filename && <span className={styles.snippetFilename}>{item.filename}</span>}
                    {item.language && <span className={styles.snippetLang}>{item.language}</span>}
                    {!item.filename && !item.language && (
                      <span style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>Code Snippet</span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleCopy(item.code, i)}
                      title="Copy snippet"
                      style={{ fontSize: 12, padding: "4px 8px" }}
                    >
                      {copiedIndex === i ? (
                        <><Check size={13} style={{ color: "var(--success)" }} /> Copied</>
                      ) : (
                        <><Copy size={13} /> Copy</>
                      )}
                    </button>
                    <button
                      className="btn btn-ghost btn-sm btn-icon"
                      onClick={() => startEdit(i)}
                      title="Edit"
                      aria-label="Edit snippet"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      className="btn btn-ghost btn-sm btn-icon"
                      onClick={() => handleDelete(i)}
                      title="Delete"
                      aria-label="Delete snippet"
                      style={{ color: "var(--error)" }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <div className={styles.snippetBody}>
                  {item.description && <p className={styles.snippetDesc}>{item.description}</p>}
                  <pre className={styles.snippetPre}>
                    <code>{item.code}</code>
                  </pre>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            className="input"
            placeholder="Filename (optional)"
            value={newItem.filename || ""}
            onChange={(e) => setNewItem({ ...newItem, filename: e.target.value })}
            style={{ flex: 1 }}
          />
          <input
            className="input"
            placeholder="Language (optional)"
            value={newItem.language || ""}
            onChange={(e) => setNewItem({ ...newItem, language: e.target.value })}
            style={{ width: 150 }}
          />
        </div>
        <textarea
          className="input textarea mono"
          placeholder={placeholder}
          value={newItem.code}
          onChange={(e) => setNewItem({ ...newItem, code: e.target.value })}
          style={{ minHeight: 96, fontSize: 12.5 }}
        />
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button className="btn btn-secondary btn-sm" onClick={handleAdd}>
            <Plus size={14} />
            Add Snippet
          </button>
        </div>
      </div>
    </div>
  );
}
