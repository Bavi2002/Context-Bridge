import Link from "next/link";
import type { Metadata } from "next";
import { Layers, Scale } from "lucide-react";
import styles from "../legal.module.css";

export const metadata: Metadata = {
  title: "Terms and Conditions — ContextBridge",
  description: "Terms and Conditions governing use of the ContextBridge web application and Chrome extension.",
};

export default function TermsPage() {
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
            <Link href="/privacy" className={styles.navLink}>Privacy</Link>
            <Link href="/cookies" className={styles.navLink}>Cookies</Link>
            <Link href="/auth/signin" className="btn btn-primary btn-sm">Sign in</Link>
          </div>
        </div>
      </nav>

      <main className={styles.container}>
        <div className={styles.headerCard}>
          <div className={styles.badgeRow}>
            <Scale size={13} />
            Terms of Service
          </div>
          <h1 className={styles.title}>Terms and Conditions</h1>
          <p className={styles.updated}>Last updated: November 2026 · ContextBridge Web App &amp; Chrome Extension</p>
        </div>

        <div className={styles.sections}>
          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>1. Acceptance of Terms</h2>
            <p className={styles.paragraph}>
              By installing the ContextBridge Chrome extension or using the ContextBridge web application, you agree to be bound by these Terms and Conditions, our{" "}
              <Link href="/privacy" className={styles.contactLink}>Privacy Policy</Link>, and our{" "}
              <Link href="/cookies" className={styles.contactLink}>Cookie Policy</Link>. If you do not agree, please discontinue use and uninstall the extension.
            </p>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>2. Description of Service &amp; Independence</h2>
            <p className={styles.paragraph}>
              ContextBridge provides tools to extract, structure, edit, and transfer AI conversation context across supported platforms (ChatGPT, Claude, Gemini, and Grok). ContextBridge is an independent utility and is not affiliated with, endorsed by, or sponsored by OpenAI, Anthropic, Google, or xAI.
            </p>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>3. User Responsibilities &amp; Uploaded Files</h2>
            <ul className={styles.list}>
              <li>You retain ownership of the conversation transcripts and structured contexts you save.</li>
              <li>You are responsible for ensuring you have the right to copy, process, and transfer any content or file references included in your chats, and for avoiding unlawful or abusive material.</li>
              <li>Because third-party AI chat providers do not allow automatic cross-session binary file transfer, ContextBridge records file names and summaries so you can manually re-upload original files into your new AI chat when required.</li>
              <li>Always review generated continuation prompts before sending, especially when working with sensitive or production code.</li>
            </ul>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>4. Availability &amp; Third-Party Changes</h2>
            <p className={styles.paragraph}>
              Supported AI websites frequently update their web interfaces, and third-party AI APIs may experience rate limits or downtime. While we maintain fallback extraction and retry mechanisms, ContextBridge is provided &ldquo;as is&rdquo; without warranties of uninterrupted availability.
            </p>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>5. Limitation of Liability</h2>
            <p className={styles.paragraph}>
              To the maximum extent permitted by law, ContextBridge and its maintainers shall not be liable for any indirect, incidental, or consequential damages resulting from data loss, AI output inaccuracies, or third-party service interruptions.
            </p>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>6. Contact Us</h2>
            <p className={styles.paragraph}>
              For questions, support, or legal notices regarding these Terms and Conditions, contact:{" "}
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
