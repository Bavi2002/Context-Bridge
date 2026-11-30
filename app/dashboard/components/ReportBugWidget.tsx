"use client";

import { useState } from "react";
import { Bug, X, Send, CheckCircle2 } from "lucide-react";

export default function ReportBugWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [bugDescription, setBugDescription] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bugDescription.trim()) return;

    setStatus("sending");
    try {
      const res = await fetch("/api/bug-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: bugDescription }),
      });

      if (res.ok) {
        setStatus("success");
        setTimeout(() => {
          setIsOpen(false);
          setBugDescription("");
          setStatus("idle");
        }, 1800);
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: "fixed",
          bottom: 24,
          right: 24,
          width: 44,
          height: 44,
          borderRadius: 12,
          background: "#FFFFFF",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-md)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          zIndex: 999,
          color: "var(--text-secondary)",
        }}
        title="Report an Issue"
        aria-label="Report an Issue"
      >
        {isOpen ? <X size={18} /> : <Bug size={18} />}
      </button>

      {isOpen && (
        <div
          style={{
            position: "fixed",
            bottom: 80,
            right: 24,
            width: 320,
            background: "#FFFFFF",
            border: "1px solid var(--border)",
            boxShadow: "var(--shadow-lg)",
            borderRadius: 14,
            padding: 18,
            zIndex: 999,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Bug size={16} style={{ color: "var(--accent)" }} />
              <h3 style={{ fontSize: 14, fontWeight: 600 }}>Report an Issue</h3>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={() => setIsOpen(false)}
              aria-label="Close"
            >
              <X size={15} />
            </button>
          </div>
          {status === "success" ? (
            <div
              style={{
                padding: "20px 0",
                textAlign: "center",
                color: "var(--success)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 8,
                fontSize: 13.5,
                fontWeight: 500,
              }}
            >
              <CheckCircle2 size={24} />
              <span>Report submitted. Thank you.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <textarea
                className="input textarea"
                placeholder="Describe what went wrong..."
                value={bugDescription}
                onChange={(e) => setBugDescription(e.target.value)}
                style={{ minHeight: 100, marginBottom: 12, resize: "none" }}
                required
              />
              {status === "error" && (
                <p style={{ color: "var(--error)", fontSize: 12.5, marginBottom: 12 }}>
                  Failed to send report. Check SMTP configuration.
                </p>
              )}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setIsOpen(false)}
                  disabled={status === "sending"}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={status === "sending" || !bugDescription.trim()}
                >
                  <Send size={13} />
                  {status === "sending" ? "Sending..." : "Submit"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </>
  );
}
