import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Layers, Plus, Clock, ArrowUpRight } from "lucide-react";
import { ProviderBadge, ProviderGlyph } from "../components/ProviderIcon";
import styles from "../dashboard.module.css";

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

export default async function ContextsPage() {
  const session = await auth();
  const contexts = await prisma.context.findMany({
    where: { userId: session!.user!.id! },
    orderBy: { updatedAt: "desc" },
    include: {
      conversation: { select: { sourceAI: true } },
      project: { select: { name: true } },
    },
  });

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.pageEyebrow}>PORTABLE MEMORY</div>
          <h1 className={styles.pageTitle}>Contexts</h1>
          <p className={styles.pageSubtitle}>
            {contexts.length} saved context{contexts.length !== 1 ? "s" : ""} ready for cross-model handoff.
          </p>
        </div>
        <Link href="/dashboard/contexts/new" id="new-context-btn" className="btn btn-primary btn-sm">
          <Plus size={15} />
          New Context
        </Link>
      </div>

      <div className={styles.pageContent}>
        {contexts.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyStateIconWrap}>
              <Layers size={22} />
            </div>
            <h3 className={styles.emptyStateTitle}>No contexts yet</h3>
            <p className={styles.emptyStateText}>
              Import your first AI conversation to extract requirements, accepted suggestions, decisions, and code.
            </p>
            <Link href="/dashboard/contexts/new" className="btn btn-primary btn-sm">
              <Plus size={15} />
              Create your first context
            </Link>
          </div>
        ) : (
          <div className={styles.ledgerCard}>
            <div className={styles.ledgerHeader}>
              <span className={styles.ledgerTitle}>All Context Snapshots</span>
              <span className="mono" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                {contexts.length} TOTAL
              </span>
            </div>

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
                    id={`context-${ctx.id}`}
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
                          {ctx.tokensOriginal > 0 && (
                            <span className="mono" style={{ fontSize: 11 }}>
                              {ctx.tokensOriginal.toLocaleString()} → {ctx.tokensCompressed.toLocaleString()} tok
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className={styles.ledgerRowRight}>
                      {comprPct > 0 && <span className={styles.ledgerMetricTag}>-{comprPct}%</span>}
                      <span className={styles.ledgerTime}>
                        <Clock size={11} style={{ display: "inline", verticalAlign: "-1px", marginRight: 4 }} />
                        {timeAgo(ctx.updatedAt)}
                      </span>
                      <ArrowUpRight size={15} color="#737373" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
