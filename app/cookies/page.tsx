import Link from "next/link";
import type { Metadata } from "next";
import { Layers, Cookie } from "lucide-react";
import styles from "../legal.module.css";

export const metadata: Metadata = {
  title: "Cookie Policy — ContextBridge",
  description: "Details about essential authentication cookies and Chrome extension local storage used by ContextBridge.",
};

export default function CookiesPage() {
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
            <Link href="/terms" className={styles.navLink}>Terms</Link>
            <Link href="/auth/signin" className="btn btn-primary btn-sm">Sign in</Link>
          </div>
        </div>
      </nav>

      <main className={styles.container}>
        <div className={styles.headerCard}>
          <div className={styles.badgeRow}>
            <Cookie size={13} />
            Cookies &amp; Local Storage Transparency
          </div>
          <h1 className={styles.title}>Cookie Policy</h1>
          <p className={styles.updated}>Last updated: November 2026 · ContextBridge uses strictly essential cookies only</p>
        </div>

        <div className={styles.sections}>
          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>1. How ContextBridge Uses Cookies</h2>
            <p className={styles.paragraph}>
              ContextBridge uses <strong>strictly necessary authentication and security cookies</strong> only. We do not use advertising cookies, behavioral tracking cookies, or third-party analytics trackers.
            </p>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>2. Essential Cookies Used on the Web App</h2>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Cookie Name</th>
                    <th>Purpose</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="mono">authjs.session-token</td>
                    <td>Maintains your signed-in session across dashboard pages and extension API requests.</td>
                    <td>Strictly Essential (HttpOnly)</td>
                  </tr>
                  <tr>
                    <td className="mono">authjs.csrf-token</td>
                    <td>Protects sign-in and authentication requests against Cross-Site Request Forgery.</td>
                    <td>Strictly Essential (HttpOnly)</td>
                  </tr>
                  <tr>
                    <td className="mono">authjs.callback-url</td>
                    <td>Redirects you back to your intended dashboard route after signing in.</td>
                    <td>Strictly Essential (HttpOnly)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>3. Chrome Extension Local Storage</h2>
            <p className={styles.paragraph}>
              The ContextBridge Chrome extension stores minimal functional state in your browser&apos;s <code>chrome.storage.local</code> area (never shared with third parties):
            </p>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Storage Key</th>
                    <th>Purpose</th>
                    <th>Retention</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="mono">appUrl</td>
                    <td>Remembers your selected ContextBridge server endpoint.</td>
                    <td>Until changed or extension removed</td>
                  </tr>
                  <tr>
                    <td className="mono">lastContextId / lastContextMode</td>
                    <td>Enables quick &ldquo;Paste Last Context&rdquo; into a newly opened AI tab.</td>
                    <td>Overwritten on next capture</td>
                  </tr>
                  <tr>
                    <td className="mono">cb_transfer_*</td>
                    <td>Temporarily holds your generated handoff prompt during auto-paste between tabs so long prompts do not appear in URLs.</td>
                    <td>Deleted immediately after auto-paste</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>4. Managing or Clearing Cookies</h2>
            <p className={styles.paragraph}>
              Because ContextBridge only sets essential authentication cookies, disabling them in your browser will prevent signing in to your dashboard or syncing from the extension. You can clear cookies anytime via Chrome Settings or by signing out from the sidebar, and you can clear extension storage by removing or resetting the extension.
            </p>
          </section>

          <section className={styles.sectionCard}>
            <h2 className={styles.sectionHeading}>5. Contact Us</h2>
            <p className={styles.paragraph}>
              Questions about this Cookie Policy? Reach out at{" "}
              <a href="mailto:sivabavithran16@gmail.com" className={styles.contactLink}>
                sivabavithran16@gmail.com
              </a>.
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
