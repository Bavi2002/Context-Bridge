import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Share2, ExternalLink, Eye, Layers } from "lucide-react";
import styles from "../dashboard.module.css";

export default async function SharedPage() {
  const session = await auth();
  const sharedContexts = await prisma.sharedContext.findMany({
    where: { userId: session!.user!.id! },
    orderBy: { createdAt: "desc" },
    include: {
      context: { select: { title: true } },
    },
  });

  const baseUrl = process.env.NEXTAUTH_URL || "https://context-bridge-blue.vercel.app";

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.pageEyebrow}>PUBLIC HANDOFFS</div>
          <h1 className={styles.pageTitle}>Shared Links</h1>
          <p className={styles.pageSubtitle}>
            Manage read-only links for sharing portable AI context snapshots with collaborators.
          </p>
        </div>
      </div>

      <div className={styles.pageContent}>
        {sharedContexts.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyStateIconWrap}>
              <Share2 size={22} />
            </div>
            <h3 className={styles.emptyStateTitle}>No shared links yet</h3>
            <p className={styles.emptyStateText}>
              Share any saved context from the editor to generate a clean, read-only handoff URL.
            </p>
            <Link href="/dashboard/contexts" className="btn btn-primary btn-sm">
              <Layers size={14} />
              Browse Contexts
            </Link>
          </div>
        ) : (
          <div className={styles.ledgerCard}>
            <div className={styles.ledgerHeader}>
              <span className={styles.ledgerTitle}>Active Share Tokens</span>
              <span className="mono" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                {sharedContexts.length} LINK{sharedContexts.length !== 1 ? "S" : ""}
              </span>
            </div>

            <div>
              {sharedContexts.map((sc) => (
                <div key={sc.id} className={styles.ledgerRow}>
                  <div className={styles.ledgerRowLeft}>
                    <span className={styles.ledgerGlyph}>
                      <Share2 size={14} />
                    </span>
                    <div className={styles.ledgerRowMain}>
                      <div className={styles.ledgerRowTitle}>{sc.context.title}</div>
                      <div
                        className="mono"
                        style={{
                          fontSize: 12,
                          color: "var(--text-muted)",
                          marginTop: 2,
                          wordBreak: "break-all",
                        }}
                      >
                        {baseUrl}/shared/{sc.token}
                      </div>
                    </div>
                  </div>

                  <div className={styles.ledgerRowRight}>
                    <span className="badge badge-neutral mono">
                      <Eye size={12} />
                      {sc.viewCount} views
                    </span>
                    <a
                      href={`/shared/${sc.token}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-sm"
                    >
                      Open
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
