import Link from "next/link";
import type { Metadata } from "next";
import { Layers, ShieldCheck } from "lucide-react";
import styles from "../legal.module.css";

export const metadata: Metadata = {
  title: "Privacy Policy — ContextBridge",
  description: "How ContextBridge and the ContextBridge Chrome Extension collect, use, and protect your data.",
};

export default function PrivacyPage() {
  return (
    <div className={styles.page}>
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoMark}>
              <Layers size={15} />
            </span>
            ContextBridge
          </Link>
          <div className={styles.navLinks}>
            <Link href="/terms" className={styles.navLink}>Terms</Link>
            <Link href="/cookies" className={styles.navLink}>Cookies</Link>
            <Link href="/auth/signin" className="btn btn-primary btn-sm">Sign in</Link>
          </div>
        </div>
      </nav>

      <main className={styles.container}>
        <div className={styles.headerCard}>
          <div className={styles.badgeRow}>
            <ShieldCheck size={13} />
            Privacy &amp; Chrome Web Store Data Disclosure
          </div>
          <h1 className={styles.title}>Privacy Policy</h1>
          <p className={styles.updated}>Last updated: November 2026 · Applies to ContextBridge Web App &amp; Chrome Extension</p>
        </div>

        <div className={styles.sections}>
          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>1. Information We Collect</h2>
            <p className={styles.paragraph}>
              ContextBridge collects only the information needed to authenticate your account and transfer AI conversation context when you explicitly request it:
            </p>
            <ul className={styles.list}>
              <li>
                <strong>Account Information:</strong> Your name, email address, and profile avatar (when signing in via Google OAuth or email/password credentials).
              </li>
              <li>
                <strong>User-Selected Conversation Context:</strong> Conversation text, code blocks, and detected attachment filenames (not raw binary file contents) from supported AI pages (<code>chatgpt.com</code>, <code>claude.ai</code>, <code>gemini.google.com</code>, <code>grok.com</code>) strictly when you click <strong>Save &amp; Extract Context</strong> in the extension or submit text on the web dashboard.
              </li>
              <li>
                <strong>Extension Local Preferences:</strong> Temporary handoff prompt payloads and UI settings stored locally in your browser via <code>chrome.storage.local</code>.
              </li>
            </ul>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>2. Chrome Extension Permissions &amp; Limited Use</h2>
            <p className={styles.paragraph}>
              The ContextBridge Chrome Extension adheres strictly to the Chrome Web Store User Data Policy, including the Limited Use requirements:
            </p>
            <ul className={styles.list}>
              <li>
                <strong>User-Initiated Capture Only:</strong> ContextBridge does <em>not</em> scrape, monitor, or transmit browsing history or chat content in the background. Page content is only read when you open the extension popup and trigger extraction or auto-paste.
              </li>
              <li>
                <strong>Minimal Permissions:</strong> We request only <code>activeTab</code>, <code>scripting</code>, <code>storage</code>, and host access limited to the four supported AI platforms and the ContextBridge backend.
              </li>
              <li>
                <strong>No Sale or Advertising:</strong> We never sell, rent, or transfer your user data to third parties, data brokers, or advertising networks.
              </li>
            </ul>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>3. How Your Data Is Processed</h2>
            <p className={styles.paragraph}>
              When you save a conversation, the text is sent over HTTPS to the ContextBridge server and processed via the Google Gemini API solely to extract structured context (requirements, accepted AI suggestions, rejected options, code snippets, current state, and file re-upload reminders).
            </p>
            <p className={styles.paragraph}>
              We do not use your conversations to train our own AI models, and we only transmit content required to fulfill your context-handoff request.
            </p>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>4. Data Storage, Sharing &amp; Retention</h2>
            <p className={styles.paragraph}>
              Your saved conversations, structured contexts, and projects are stored in our PostgreSQL database (hosted on Neon) and scoped strictly to your authenticated user ID. Public sharing links (<code>/shared/[token]</code>) are created only when you explicitly click Share and can be deleted at any time from your dashboard.
            </p>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>5. Your Rights &amp; Data Deletion</h2>
            <p className={styles.paragraph}>
              You may view, edit, or delete any saved context, project, or shared link directly from your dashboard. To request complete account deletion or exercise any privacy right, email us at{" "}
              <a href="mailto:sivabavithran16@gmail.com" className={styles.contactLink}>
                sivabavithran16@gmail.com
              </a>.
            </p>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>6. Contact Information</h2>
            <p className={styles.paragraph}>
              If you have questions about this Privacy Policy or how ContextBridge handles browser and extension data, please contact:{" "}
              <a href="mailto:sivabavithran16@gmail.com" className={styles.contactLink}>
                sivabavithran16@gmail.com
              </a>
            </p>
          </section>
        </div>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span>© 2026 ContextBridge</span>
          <div className={styles.footerLinks}>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms &amp; Conditions</Link>
            <Link href="/cookies">Cookie Policy</Link>
            <a href="mailto:sivabavithran16@gmail.com">sivabavithran16@gmail.com</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
