import Link from "next/link";
import {
  Layers,
  ArrowUpRight,
  ArrowRight,
  FileWarning,
  Paperclip,
  Check,
  ShieldCheck,
  Terminal,
  Download,
} from "lucide-react";

const EXTENSION_STORE_URL =
  "https://chromewebstore.google.com/detail/eommepjlmfikcglmimhbllkohlhphndj?utm_source=item-share-cb";
import styles from "./landing.module.css";

const PRESERVED_FIELDS = [
  { label: "User Requirements", tag: "EXACT" },
  { label: "Accepted AI Suggestions", tag: "VERIFIED" },
  { label: "Rejected Paths", tag: "EXCLUDED" },
  { label: "Code & Schemas", tag: "LATEST" },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Capture active session",
    desc: "Trigger ContextBridge from the Chrome extension inside ChatGPT, Claude, Gemini, or Grok — or import any exported transcript in the workspace.",
  },
  {
    num: "02",
    title: "Reconcile decisions & files",
    desc: "Long multi-turn threads are analyzed chronologically so superseded pivots drop away while settled architecture, code, and uploaded files stay intact.",
  },
  {
    num: "03",
    title: "Resume on any model",
    desc: "Open your destination AI and auto-paste the compact continuation prompt, complete with a checklist of files that need to be re-attached.",
  },
];

export default function LandingPage() {
  return (
    <div className={styles.page}>
      {/* ===== Floating Command Dock Header ===== */}
      <header className={styles.nav}>
        <div className={styles.navInner}>
          <div className={styles.navLeft}>
            <Link href="/" className={styles.logo}>
              <span className={styles.logoMark}>
                <Layers size={14} />
              </span>
              <span>ContextBridge</span>
            </Link>
            <span className={styles.navStatusPill}>
              <span className={styles.navStatusDot} />
              MV3 · v0.2
            </span>
          </div>

          <nav className={styles.navLinks} aria-label="Primary navigation">
            <Link href="#architecture" className={styles.navLink}>
              <span className={styles.navLinkIndex}>01</span>
              <span>Architecture</span>
            </Link>
            <Link href="#workflow" className={styles.navLink}>
              <span className={styles.navLinkIndex}>02</span>
              <span>Workflow</span>
            </Link>
            <Link href="#security" className={styles.navLink}>
              <span className={styles.navLinkIndex}>03</span>
              <span>Privacy</span>
            </Link>
          </nav>

          <div className={styles.navActions}>
            <Link href="/auth/signin" className={styles.navSignIn}>
              Sign in
            </Link>
            <Link href="/auth/signup" className={styles.navLaunchBtn}>
              <span>Launch App</span>
              <ArrowUpRight size={14} color="#D9480F" />
            </Link>
          </div>
        </div>
      </header>

      {/* ===== Editorial Hero + Specimen ===== */}
      <section className={styles.hero}>
        <div className={styles.container}>
          <div className={styles.heroTop}>
            <div>
              <div className={styles.eyebrow}>
                <span className={styles.eyebrowSquare} />
                <span>Cross-Model Context Protocol</span>
              </div>
              <h1 className={styles.heroTitle}>
                One thread ends.
                <br />
                The work{" "}
                <span className={styles.heroHighlightWord}>continues.</span>
              </h1>
            </div>

            <div className={styles.heroAside}>
              <p className={styles.heroDesc}>
                Move live engineering conversations between ChatGPT, Claude, Gemini,
                and Grok without losing user constraints, accepted suggestions, latest
                code, or uploaded file checklists.
              </p>

              <div className={styles.heroCtaRow}>
                <a
                  href={EXTENSION_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnSolidBlack}
                >
                  <Download size={15} />
                  <span>Add Browser Extension</span>
                </a>
                <Link href="/auth/signup" className={styles.btnOutline}>
                  Open Workspace
                  <ArrowRight size={15} />
                </Link>
              </div>

              <div className={styles.modelTicker}>
                <span>CHATGPT</span>
                <span className={styles.modelSep}>/</span>
                <span>CLAUDE</span>
                <span className={styles.modelSep}>/</span>
                <span>GEMINI</span>
                <span className={styles.modelSep}>/</span>
                <span>GROK</span>
              </div>
            </div>
          </div>

          {/* Interactive-style Two-Pane Bridge Specimen */}
          <div className={styles.specimenFrame}>
            <div className={styles.specimenHeader}>
              <div className={styles.specimenHeaderLeft}>
                <span className={styles.specimenLiveDot} />
                <span>CONTEXTBRIDGE HANDOFF INSPECTOR</span>
              </div>
              <span className={styles.specimenHeaderMeta}>
                42,400 TOKENS → 7,800 TOKENS
              </span>
            </div>

            <div className={styles.specimenGrid}>
              {/* Left Pane: Source Thread */}
              <div className={styles.specimenPaneLeft}>
                <div className={styles.paneLabel}>
                  <span>01 / SOURCE TRANSCRIPT</span>
                  <span className={styles.paneTag}>ChatGPT · 38 turns</span>
                </div>

                <div className={styles.chatTurn}>
                  <span className={styles.chatRole}>User Requirement</span>
                  <p>
                    Build the webhook worker with PostgreSQL row locks. Do not add
                    Redis yet — keep deployment single-database.
                  </p>
                  <div className={styles.chatAttachment}>
                    <Paperclip size={12} />
                    <span>schema_v2.sql (uploaded)</span>
                  </div>
                </div>

                <div className={styles.chatTurn}>
                  <span className={styles.chatRole}>AI Suggestion → Accepted</span>
                  <p>
                    Use <code>SELECT ... FOR UPDATE SKIP LOCKED</code> with idempotent
                    retry keys — agreed, we implemented this in <code>worker.ts</code>.
                  </p>
                </div>

                <div className={styles.chatLimitBanner}>
                  <span>Usage limit reached on current model</span>
                  <span className={styles.mono}>LOCKED</span>
                </div>
              </div>

              {/* Right Pane: Structured Handoff Artifact */}
              <div className={styles.specimenPaneRight}>
                <div className={styles.paneLabel}>
                  <span>02 / GENERATED PROMPT ARTIFACT</span>
                  <span className={styles.paneTag}>Target: Claude / Gemini</span>
                </div>

                <div className={styles.artifactBlock}>
                  <div className={styles.artifactSection}>
                    <div className={styles.artifactKey}>[CORE GOAL &amp; CONSTRAINTS]</div>
                    <div className={styles.artifactVal}>
                      Single-DB PostgreSQL webhook worker. Redis explicitly excluded.
                    </div>
                  </div>

                  <div className={styles.artifactSection}>
                    <div className={styles.artifactKey}>[ACCEPTED ARCHITECTURE]</div>
                    <div className={styles.artifactVal}>
                      Idempotent retry keys + <code>FOR UPDATE SKIP LOCKED</code> in{" "}
                      <code>worker.ts</code>.
                    </div>
                  </div>

                  <div className={styles.artifactSection}>
                    <div className={styles.artifactKey}>[NEXT TASK]</div>
                    <div className={styles.artifactVal}>
                      Add dead-letter backoff handler and unit test coverage.
                    </div>
                  </div>
                </div>

                <div className={styles.artifactReupload}>
                  <div>
                    <div className={styles.artifactReuploadTag}>
                      <FileWarning size={13} />
                      <span>Re-upload Required in New Chat</span>
                    </div>
                    <div>Attach <strong>schema_v2.sql</strong> before sending prompt.</div>
                  </div>
                  <ArrowUpRight size={16} color="#D9480F" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Architectural 1px Bento Matrix ===== */}
      <section id="architecture" className={styles.bentoSection}>
        <div className={styles.container}>
          <div className={styles.sectionLead}>
            <h2 className={styles.sectionLeadTitle}>
              Built for precision handoffs, not generic summaries.
            </h2>
            <p className={styles.sectionLeadSub}>
              Every long conversation contains revisions, rejected drafts, code diffs,
              and attachments. Naive summarization blurs them together.
            </p>
          </div>

          <div className={styles.bentoMatrix}>
            {/* Row 1: Wide Fidelity Cell + Dark Contrast Metric Cell */}
            <div className={styles.bentoRowTop}>
              <div className={styles.bentoCell}>
                <div>
                  <div className={styles.cellIndex}>
                    <span>01 / EXTRACTION FIDELITY</span>
                    <Terminal size={14} />
                  </div>
                  <h3 className={styles.cellTitle} style={{ marginTop: 14 }}>
                    Separates settled decisions from abandoned ideas
                  </h3>
                  <p className={styles.cellDesc}>
                    Multi-pass chronological reconciliation keeps what you actually
                    agreed to build while stripping outdated trial-and-error paths.
                  </p>
                </div>

                <div className={styles.matrixTable}>
                  {PRESERVED_FIELDS.map((field) => (
                    <div key={field.label} className={styles.matrixPill}>
                      <span>{field.label}</span>
                      <span className={styles.matrixPillStatus}>{field.tag}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className={styles.bentoCellDark}>
                <div className={styles.cellIndex}>
                  <span>02 / SIGNAL DENSITY</span>
                  <span style={{ color: "#D9480F" }}>ACTIVE</span>
                </div>

                <div>
                  <div className={styles.statHero}>
                    ~85<span className={styles.statHeroAccent}>%</span>
                  </div>
                  <h3 className={styles.cellTitle} style={{ marginTop: 12 }}>
                    Smaller handoff prompts
                  </h3>
                  <p className={styles.cellDesc}>
                    Eliminate conversational filler so your destination AI starts
                    immediately at full accuracy.
                  </p>
                </div>

                <div className={styles.darkTracks}>
                  <div>
                    <div className={styles.darkTrackLabel}>
                      <span>RAW THREAD</span>
                      <span>42,000 TOKENS</span>
                    </div>
                    <div className={styles.darkTrackBar}>
                      <div className={styles.darkTrackFillMuted} />
                    </div>
                  </div>
                  <div>
                    <div className={styles.darkTrackLabel}>
                      <span style={{ color: "#FFFFFF" }}>BRIDGE ARTIFACT</span>
                      <span style={{ color: "#D9480F" }}>7,800 TOKENS</span>
                    </div>
                    <div className={styles.darkTrackBar}>
                      <div className={styles.darkTrackFillAccent} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Row 2: Three Equal Hairline Cells */}
            <div className={styles.bentoRowBottom}>
              <div className={styles.bentoCell}>
                <div className={styles.cellIndex}>
                  <span>03 / FILE GUARD</span>
                  <span className={styles.cellBadgeHighlight}>RE-UPLOAD</span>
                </div>
                <div>
                  <h3 className={styles.cellTitle}>Attachment tracking</h3>
                  <p className={styles.cellDesc}>
                    Detects user-uploaded PDFs, CSVs, logs, and images from your prior
                    session and surfaces an explicit checklist when switching chats.
                  </p>
                </div>
              </div>

              <div className={styles.bentoCell}>
                <div className={styles.cellIndex}>
                  <span>04 / EXTENSION</span>
                  <span>MV3</span>
                </div>
                <div>
                  <h3 className={styles.cellTitle}>One-click auto-paste</h3>
                  <p className={styles.cellDesc}>
                    Extracts directly from the live DOM inside ChatGPT, Claude, Gemini,
                    and Grok and injects the handoff prompt into your target tab.
                  </p>
                </div>
              </div>

              <div className={styles.bentoCell}>
                <div className={styles.cellIndex}>
                  <span>05 / WORKSPACE</span>
                  <span>SYNCED</span>
                </div>
                <div>
                  <h3 className={styles.cellTitle}>Projects &amp; versioned sharing</h3>
                  <p className={styles.cellDesc}>
                    Organize multi-session engineering threads inside Projects, edit
                    extracted rules manually, or share read-only context links.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Ruled 3-Column Workflow ===== */}
      <section id="workflow" className={styles.workflowSection}>
        <div className={styles.container}>
          <div className={styles.sectionLead}>
            <h2 className={styles.sectionLeadTitle}>Three steps from limit to live.</h2>
            <p className={styles.sectionLeadSub}>
              Zero manual re-typing. Works whether you switch providers mid-bug or hit
              a daily usage cap.
            </p>
          </div>

          <div className={styles.workflowStrip}>
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.num} className={styles.workflowStep}>
                <span className={styles.workflowNum}>STEP {step.num}</span>
                <h3 className={styles.workflowTitle}>{step.title}</h3>
                <p className={styles.workflowDesc}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Browser Extension Download Section ===== */}
      <section id="extension" className={styles.extensionSection}>
        <div className={styles.container}>
          <div className={styles.extensionFrame}>
            <div className={styles.extensionMain}>
              <div>
                <div className={styles.eyebrow} style={{ color: "#A3A3A3", marginBottom: 14 }}>
                  <span className={styles.eyebrowSquare} />
                  <span>Browser Extension · Free</span>
                </div>
                <h2 className={styles.extensionTitle}>
                  Capture &amp; auto-paste directly inside your AI tabs.
                </h2>
                <p className={styles.extensionDesc} style={{ marginTop: 12 }}>
                  Install the official ContextBridge extension to extract full conversation
                  history, track uploaded files, and paste continuation prompts in one click.
                </p>
              </div>

              <div className={styles.extensionBtnRow}>
                <a
                  href={EXTENSION_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnSolidWhite}
                >
                  <Download size={15} />
                  <span>Download from Web Store</span>
                  <ArrowUpRight size={15} color="#D9480F" />
                </a>
                <Link
                  href="/auth/signup"
                  className={styles.btnOutline}
                  style={{ background: "transparent", color: "#FFFFFF", borderColor: "#404040" }}
                >
                  Open Web Workspace
                </Link>
              </div>
            </div>

            <div className={styles.extensionMetaSide}>
              <div className={styles.extensionSpecRow}>
                <span>CHROME WEB STORE</span>
                <span className={styles.extensionSpecTag}>PUBLISHED</span>
              </div>
              <div className={styles.extensionSpecRow}>
                <span>MANIFEST V3</span>
                <span style={{ color: "#A3A3A3" }}>HTTPS-ONLY</span>
              </div>
              <div className={styles.extensionSpecRow}>
                <span>SUPPORTED SITES</span>
                <span style={{ color: "#A3A3A3" }}>4 AI APPS</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Split Privacy Statement + Onboarding CTA ===== */}
      <section id="security" className={styles.closingSection}>
        <div className={styles.container}>
          <div className={styles.closingGrid}>
            <div className={styles.closingPrivacy}>
              <div className={styles.eyebrow} style={{ marginBottom: 4 }}>
                <ShieldCheck size={14} color="#0A0A0A" />
                <span>Data &amp; Extension Security</span>
              </div>
              <h2 className={styles.closingTitle}>
                Private by architecture, minimal by permission.
              </h2>
              <p className={styles.closingDesc}>
                ContextBridge only reads conversation text when you click capture. Your
                transcripts are never used to train models and can be deleted cleanly
                from your dashboard at any time.
              </p>

              <div className={styles.privacyGridList}>
                {[
                  "Zero training on user chats",
                  "HTTPS-only MV3 permissions",
                  "Instant permanent deletion",
                  "Unpredictable share tokens",
                ].map((point) => (
                  <div key={point} className={styles.privacyItem}>
                    <Check size={14} color="#D9480F" strokeWidth={2.5} />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.closingCta}>
              <span className={`${styles.mono}`} style={{ fontSize: 11.5, color: "#737373" }}>
                READY WHEN YOU ARE
              </span>
              <h2 className={styles.closingCtaTitle}>
                Carry your full context into the next chat.
              </h2>
              <p className={styles.closingDesc}>
                Create a free account to organize projects, inspect extracted memory,
                and connect the Chrome extension.
              </p>

              <div className={styles.closingCtaButtons}>
                <Link href="/auth/signup" className={styles.btnSolidBlack}>
                  Create Free Account
                  <ArrowRight size={15} />
                </Link>
                <Link href="/auth/signin" className={styles.btnOutline}>
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Editorial Footer ===== */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerLeft}>
            <Link href="/" className={styles.logo}>
              <span className={styles.logoMark}>
                <Layers size={14} />
              </span>
              <span>ContextBridge</span>
            </Link>
            <span className={styles.footerCopy}>
              © 2026 ContextBridge. Start anywhere. Continue anywhere.
            </span>
          </div>

          <div className={styles.footerLinks}>
            <Link href="/terms" className={styles.footerLink}>
              Terms &amp; Conditions
            </Link>
            <Link href="/privacy" className={styles.footerLink}>
              Privacy Policy
            </Link>
            <Link href="/cookies" className={styles.footerLink}>
              Cookie Policy
            </Link>
            <a href="mailto:sivabavithran16@gmail.com" className={styles.footerLink}>
              sivabavithran16@gmail.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
