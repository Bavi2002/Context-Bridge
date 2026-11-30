"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  User,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Check,
  Puzzle,
  Mail,
  FileText,
  Cookie,
  Scale,
  ArrowUpRight,
} from "lucide-react";
import dashStyles from "../dashboard.module.css";
import styles from "./settings.module.css";

export default function SettingsPage() {
  const { data: session } = useSession();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const initials = (session?.user?.name || session?.user?.email || "U")
    .slice(0, 1)
    .toUpperCase();

  return (
    <div>
      <div className={dashStyles.pageHeader}>
        <div>
          <div className={dashStyles.pageEyebrow}>ACCOUNT &amp; COMPLIANCE</div>
          <h1 className={dashStyles.pageTitle}>Settings</h1>
          <p className={dashStyles.pageSubtitle}>
            Manage your account profile, AI context processing, extension setup, and privacy policies.
          </p>
        </div>
      </div>

      <div className={dashStyles.pageContent}>
        <div className={styles.grid}>
          {/* 1. Profile Card */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTitleGroup}>
                <span className={styles.cardIconWrap}>
                  <User size={16} />
                </span>
                <div>
                  <h2 className={styles.cardTitle}>Account &amp; Profile</h2>
                  <p className={styles.cardSubtitle}>Authenticated workspace identity</p>
                </div>
              </div>
              <span className="badge badge-success">
                <CheckCircle2 size={12} />
                Active
              </span>
            </div>

            <div className={styles.profileRow}>
              <div className={styles.avatar}>{initials}</div>
              <div>
                <div className={styles.profileName}>{session?.user?.name || "Workspace User"}</div>
                <div className={styles.profileEmail}>{session?.user?.email || "Signed in"}</div>
              </div>
            </div>

            <div className={styles.fieldGrid}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label">Full Name</label>
                <input
                  className="input"
                  value={session?.user?.name || ""}
                  placeholder="Not set"
                  readOnly
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="label">Email Address</label>
                <input
                  className="input"
                  value={session?.user?.email || ""}
                  placeholder="Not set"
                  readOnly
                />
              </div>
            </div>
          </section>

          {/* 2. AI Processing Card */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTitleGroup}>
                <span className={styles.cardIconWrap}>
                  <Sparkles size={16} />
                </span>
                <div>
                  <h2 className={styles.cardTitle}>AI Context Engine</h2>
                  <p className={styles.cardSubtitle}>Server-side lossless extraction</p>
                </div>
              </div>
              <span className="badge badge-accent">Gemini Active</span>
            </div>

            <p style={{ fontSize: 13.5, color: "var(--text-secondary)", marginBottom: 14, lineHeight: 1.55 }}>
              Conversations are analyzed server-side using Google Gemini with multi-chunk support. API keys remain strictly on the server and are never exposed to the browser or extension.
            </p>

            <div className={styles.featureList}>
              <div className={styles.featureItem}>
                <Check size={15} className={styles.featureItemIcon} />
                <span>Preserves exact requirements, decisions, and code blocks</span>
              </div>
              <div className={styles.featureItem}>
                <Check size={15} className={styles.featureItemIcon} />
                <span>Separates accepted AI suggestions from rejected options</span>
              </div>
              <div className={styles.featureItem}>
                <Check size={15} className={styles.featureItemIcon} />
                <span>Tracks user-uploaded files with re-upload checklists</span>
              </div>
            </div>

            <div className={styles.chipRow}>
              <span className="badge badge-neutral">Full Mode</span>
              <span className="badge badge-neutral">Balanced Mode</span>
              <span className="badge badge-neutral">Compact Mode</span>
            </div>
          </section>

          {/* 3. Privacy & Policies Card */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTitleGroup}>
                <span className={`${styles.cardIconWrap} ${styles.cardIconSuccess}`}>
                  <ShieldCheck size={16} />
                </span>
                <div>
                  <h2 className={styles.cardTitle}>Privacy, Security &amp; Legal</h2>
                  <p className={styles.cardSubtitle}>Data handling and Chrome Web Store compliance</p>
                </div>
              </div>
            </div>

            <div className={styles.featureList}>
              <div className={styles.featureItem}>
                <Check size={15} className={styles.featureItemIcon} />
                <span>Captures page context only when you click Save &amp; Extract</span>
              </div>
              <div className={styles.featureItem}>
                <Check size={15} className={styles.featureItemIcon} />
                <span>Never sold, used for advertising, or used to train AI models</span>
              </div>
            </div>

            <div className={styles.linkList}>
              <Link href="/privacy" className={styles.docLink}>
                <span className={styles.docLinkLeft}>
                  <FileText size={15} />
                  Privacy Policy
                </span>
                <ArrowUpRight size={14} />
              </Link>
              <Link href="/terms" className={styles.docLink}>
                <span className={styles.docLinkLeft}>
                  <Scale size={15} />
                  Terms &amp; Conditions
                </span>
                <ArrowUpRight size={14} />
              </Link>
              <Link href="/cookies" className={styles.docLink}>
                <span className={styles.docLinkLeft}>
                  <Cookie size={15} />
                  Cookie &amp; Storage Policy
                </span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </section>

          {/* 4. Extension & Support Card */}
          <section className={styles.card}>
            <div className={styles.cardHeader}>
              <div className={styles.cardTitleGroup}>
                <span className={styles.cardIconWrap}>
                  <Puzzle size={16} />
                </span>
                <div>
                  <h2 className={styles.cardTitle}>Chrome Extension &amp; Support</h2>
                  <p className={styles.cardSubtitle}>Supported AI platforms and contact</p>
                </div>
              </div>
              <span className="badge badge-neutral">MV3 v0.2.0</span>
            </div>

            <p style={{ fontSize: 13.5, color: "var(--text-secondary)", marginBottom: 14, lineHeight: 1.55 }}>
              The ContextBridge browser extension captures active conversations and pastes structured handoff prompts directly into your next AI session.
            </p>

            <div className={styles.chipRow} style={{ paddingTop: 0, marginBottom: 16 }}>
              <span className="badge badge-neutral">ChatGPT</span>
              <span className="badge badge-neutral">Claude</span>
              <span className="badge badge-neutral">Gemini</span>
              <span className="badge badge-neutral">Grok</span>
            </div>

            <div className={styles.linkList}>
              <a href="mailto:sivabavithran16@gmail.com" className={styles.docLink}>
                <span className={styles.docLinkLeft}>
                  <Mail size={15} />
                  Support: sivabavithran16@gmail.com
                </span>
                <ArrowUpRight size={14} />
              </a>
              <Link href="/dashboard/contexts/new" className={styles.docLink}>
                <span className={styles.docLinkLeft}>
                  <Sparkles size={15} />
                  Import a conversation manually
                </span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </section>

          {/* 5. Danger Zone (Full Span Aligned) */}
          <section className={`${styles.dangerCard} ${styles.fullSpan}`}>
            <div className={styles.dangerInfo}>
              <span className={`${styles.cardIconWrap} ${styles.cardIconDanger}`}>
                <AlertTriangle size={16} />
              </span>
              <div>
                <h2 className={styles.cardTitle} style={{ color: "var(--error)", marginBottom: 3 }}>
                  Danger Zone
                </h2>
                <p style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                  Permanently delete your account, saved conversations, contexts, projects, and shared links.
                </p>
                {confirmDelete && (
                  <p style={{ fontSize: 12.5, color: "var(--error)", marginTop: 8, fontWeight: 500 }}>
                    To verify permanent account deletion, please send a request from your registered email to{" "}
                    <a href="mailto:sivabavithran16@gmail.com" style={{ color: "var(--error)", textDecoration: "underline" }}>
                      sivabavithran16@gmail.com
                    </a>.
                  </p>
                )}
              </div>
            </div>
            <button
              id="delete-account-btn"
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => setConfirmDelete((prev) => !prev)}
            >
              {confirmDelete ? "Cancel Request" : "Delete Account & All Data"}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
