import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  Layers,
  Plus,
  ArrowUpRight,
  ArrowRight,
  FileText,
  FolderPlus,
  Puzzle,
  Terminal,
} from "lucide-react";
import { ProviderBadge, ProviderGlyph } from "./components/ProviderIcon";
import styles from "./dashboard.module.css";

function timeAgo(date: Date): string {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
}

export default async function DashboardPage() {
  const session = await auth();
  const userId = session!.user!.id!;

  const [contexts, totalContextsCount, projectCount, sharedCount] = await Promise.all([
    prisma.context.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: 10,
      include: {
        conversation: { select: { sourceAI: true } },
        project: { select: { name: true } },
      },
    }),
    prisma.context.count({ where: { userId } }),
    prisma.project.count({ where: { userId } }),
    prisma.sharedContext.count({ where: { userId } }),
  ]);

  const compressionSamples = contexts
    .filter((c) => c.tokensOriginal > 0)
    .map((c) =>
      Math.max(0, Math.round(((c.tokensOriginal - c.tokensCompressed) / c.tokensOriginal) * 100))
    );

  const avgCompression =
    compressionSamples.length > 0
      ? Math.round(compressionSamples.reduce((a, b) => a + b, 0) / compressionSamples.length)
      : 0;

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const firstName = session!.user?.name?.split(" ")[0] || "there";

  return (
    <div style={{ paddingTop: 28 }}>
      <div className={styles.pageContent}>
        {/* Unified Architectural Telemetry Strip */}
        <section className={styles.telemetryFrame}>
          <div className={styles.telemetryLead}>
            <div>
              <div className={styles.pageEyebrow}>WORKSPACE OVERVIEW</div>
              <h1 className={styles.telemetryGreeting}>
                {greeting()}, {firstName}
              </h1>
              <p className={styles.telemetryDesc}>
                Extract, refine, and transfer conversation state across ChatGPT, Claude, Gemini, and Grok.
              </p>
            </div>
            <div className={styles.telemetryActions}>
              <Link href="/dashboard/contexts/new" id="new-context-btn" className="btn btn-primary btn-sm">
                <Plus size={14} />
                New Context
              </Link>
              <Link href="/dashboard/contexts" className="btn btn-secondary btn-sm">
                Browse Index
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          <div className={styles.telemetryMetric}>
            <div className={styles.telemetryLabel}>
              <span>SAVED CONTEXTS</span>
              <Layers size={13} />
            </div>
            <div className={styles.telemetryValue}>{totalContextsCount}</div>
            <div className={styles.telemetryFoot}>Portable sessions</div>
          </div>

          <div className={styles.telemetryMetric}>
            <div className={styles.telemetryLabel}>
              <span>AVG REDUCTION</span>
              <Terminal size={13} />
            </div>
            <div className={`${styles.telemetryValue} ${avgCompression > 0 ? styles.telemetryValueAccent : ""}`}>
              {avgCompression > 0 ? `${avgCompression}%` : "—"}
            </div>
            <div className={styles.telemetryFoot}>Signal vs raw chat</div>
          </div>

          <div className={styles.telemetryMetric}>
            <div className={styles.telemetryLabel}>
              <span>WORKSPACES</span>
            </div>
            <div className={styles.telemetryValue}>
              {projectCount}
              <span style={{ fontSize: 16, fontWeight: 500, color: "var(--text-muted)" }}>
                {" "}
                / {sharedCount}
              </span>
            </div>
            <div className={styles.telemetryFoot}>Projects / Shared links</div>
          </div>
        </section>

        {/* Asymmetric Split Workspace */}
        <div className={styles.overviewSplit}>
          {/* Left: Ruled Handoff Ledger */}
          <section className={styles.ledgerCard}>
            <div className={styles.ledgerHeader}>
              <span className={styles.ledgerTitle}>Recent Handoff Ledger</span>
              <Link href="/dashboard/contexts" className="btn btn-ghost btn-sm" style={{ padding: "4px 8px" }}>
                View all
                <ArrowRight size={13} />
              </Link>
            </div>

            {contexts.length === 0 ? (
              <div style={{ padding: "52px 24px", textAlign: "center" }}>
                <div className={styles.emptyStateIconWrap}>
                  <Layers size={22} />
                </div>
                <h3 className={styles.emptyStateTitle}>No contexts captured yet</h3>
                <p className={styles.emptyStateText}>
                  Capture a live thread with the Chrome extension or import a transcript to start building portable memory.
                </p>
                <Link href="/dashboard/contexts/new" className="btn btn-primary btn-sm">
                  <Plus size={14} />
                  Create First Context
                </Link>
              </div>
            ) : (
              <div>
                {contexts.map((ctx) => {
                  const sourceAI = ctx.conversation?.sourceAI || "unknown";
                  const comprPct =
                    ctx.tokensOriginal > 0
                      ? Math.max(
                          0,
                          Math.round(((ctx.tokensOriginal - ctx.tokensCompressed) / ctx.tokensOriginal) * 100)
                        )
                      : 0;
                  return (
                    <Link
                      key={ctx.id}
                      href={`/dashboard/contexts/${ctx.id}`}
                      id={`context-card-${ctx.id}`}
                      className={styles.ledgerRow}
                    >
                      <div className={styles.ledgerRowLeft}>
                        <span className={styles.ledgerGlyph}>
                          <ProviderGlyph provider={sourceAI} size={15} />
                        </span>
                        <div className={styles.ledgerRowMain}>
                          <div className={styles.ledgerRowTitle}>{ctx.title}</div>
                          <div className={styles.ledgerRowSub}>
                            <ProviderBadge provider={sourceAI} />
                            {ctx.project && <span className="badge badge-neutral">{ctx.project.name}</span>}
                            <span className="mono" style={{ fontSize: 11 }}>
                              v{ctx.currentVersion}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className={styles.ledgerRowRight}>
                        {comprPct > 0 && (
                          <span className={styles.ledgerMetricTag}>-{comprPct}%</span>
                        )}
                        <span className={styles.ledgerTime}>{timeAgo(ctx.updatedAt)}</span>
                        <ArrowUpRight size={15} color="#737373" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right: Command Rail */}
          <aside className={styles.railStack}>
            <div className={styles.darkLaunchCard}>
              <div className={styles.darkLaunchEyebrow}>
                <span className={styles.workspaceDot} />
                <span>QUICK CAPTURE</span>
              </div>
              <h2 className={styles.darkLaunchTitle}>Start a clean handoff</h2>
              <p className={styles.darkLaunchDesc}>
                Import raw transcripts or organize active streams into reusable project memory.
              </p>

              <div className={styles.darkLaunchLinks}>
                <Link href="/dashboard/contexts/new" className={styles.darkLaunchItem}>
                  <span className={styles.darkLaunchItemLeft}>
                    <FileText size={15} />
                    <span>Import or Paste Transcript</span>
                  </span>
                  <ArrowUpRight size={14} color="#D9480F" />
                </Link>
                <Link href="/dashboard/projects" className={styles.darkLaunchItem}>
                  <span className={styles.darkLaunchItemLeft}>
                    <FolderPlus size={15} />
                    <span>Manage Projects</span>
                  </span>
                  <ArrowRight size={14} color="#A3A3A3" />
                </Link>
              </div>
            </div>

            <div className={styles.hostsCard}>
              <div className={styles.hostsTitle}>
                <span>CHROME EXTENSION · MV3</span>
                <Puzzle size={13} />
              </div>
              <div className={styles.hostList}>
                {["chatgpt.com", "claude.ai", "gemini.google.com", "grok.com"].map((host) => (
                  <div key={host} className={styles.hostRow}>
                    <span>{host}</span>
                    <span className={styles.hostReady}>READY</span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 12 }}>
                <Link href="/dashboard/settings" className="btn btn-secondary btn-sm w-full">
                  Extension &amp; Privacy Settings
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
