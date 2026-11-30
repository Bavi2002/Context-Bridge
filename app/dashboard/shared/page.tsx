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

  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Shared Contexts</h1>
          <p className={styles.pageSubtitle}>
            Manage public links for sharing portable AI context snapshots.
          </p>
        </div>
      </div>

      <div className={styles.pageContent}>
        {sharedContexts.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyStateIconWrap}>
              <Share2 size={24} />
            </div>
            <h3 className={styles.emptyStateTitle}>No shared contexts</h3>
            <p className={styles.emptyStateText}>
              Share any saved context from the viewer to generate a clean, read-only handoff link.
            </p>
            <Link href="/dashboard/contexts" className="btn btn-primary">
              <Layers size={15} />
              Browse contexts
            </Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {sharedContexts.map((sc) => (
              <div
                key={sc.id}
                className="card"
                style={{
                  padding: "16px 20px",
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>
                    {sc.context.title}
                  </div>
                  <div
                    className="mono"
                    style={{
                      fontSize: 12.5,
                      color: "var(--text-muted)",
                      wordBreak: "break-all",
                    }}
                  >
                    {baseUrl}/shared/{sc.token}
                  </div>
                </div>
                <span className="badge badge-neutral">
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
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
