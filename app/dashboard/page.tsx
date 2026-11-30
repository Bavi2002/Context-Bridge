import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  Layers,
  MessageSquareText,
  Share2,
  FolderGit2,
  Plus,
  ArrowRight,
  Clock,
} from "lucide-react";
import { ProviderBadge } from "./components/ProviderIcon";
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
      take: 8,
      include: {
        conversation: { select: { sourceAI: true } },
        project: { select: { name: true } },
      },
    }),
    prisma.context.count({ where: { userId } }),
    prisma.project.count({ where: { userId } }),
    prisma.sharedContext.count({ where: { userId } }),
  ]);

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const firstName = session!.user?.name?.split(" ")[0] || "there";

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>
            {greeting()}, {firstName}
          </h1>
          <p className={styles.pageSubtitle}>
            Manage extracted AI conversations and transfer complete context seamlessly.
          </p>
        </div>
        <Link href="/dashboard/contexts/new" id="new-context-btn" className="btn btn-primary">
          <Plus size={16} />
          New Context
        </Link>
      </div>

      <div className={styles.pageContent}>
        {/* Stats */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div>
              <div className={styles.statValue}>{totalContextsCount}</div>
              <div className={styles.statLabel}>Total Contexts</div>
            </div>
            <div className={styles.statIconWrap}>
              <Layers size={18} />
            </div>
          </div>

          <div className={styles.statCard}>
            <div>
              <div className={styles.statValue}>{totalContextsCount}</div>
              <div className={styles.statLabel}>Saved Conversations</div>
            </div>
            <div className={styles.statIconWrap}>
              <MessageSquareText size={18} />
            </div>
          </div>

          <div className={styles.statCard}>
            <div>
              <div className={styles.statValue}>{sharedCount}</div>
              <div className={styles.statLabel}>Shared Links</div>
            </div>
            <div className={styles.statIconWrap}>
              <Share2 size={18} />
            </div>
          </div>

          <div className={styles.statCard}>
            <div>
              <div className={styles.statValue}>{projectCount}</div>
              <div className={styles.statLabel}>Projects</div>
            </div>
            <div className={styles.statIconWrap}>
              <FolderGit2 size={18} />
            </div>
          </div>
        </div>

        {/* Recent Contexts */}
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Recent Contexts</h2>
          <Link href="/dashboard/contexts" className="btn btn-ghost btn-sm">
            View all
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className={styles.contextList}>
          {contexts.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyStateIconWrap}>
                <Layers size={24} />
              </div>
              <h3 className={styles.emptyStateTitle}>No contexts yet</h3>
              <p className={styles.emptyStateText}>
                Capture a conversation via the Chrome extension or paste a chat transcript to create your first portable context.
              </p>
              <Link href="/dashboard/contexts/new" className="btn btn-primary">
                <Plus size={16} />
                Create your first context
              </Link>
            </div>
          ) : (
            contexts.map((ctx) => {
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
                  className={styles.contextCard}
                >
                  <div className={styles.contextCardTitle}>{ctx.title}</div>
                  <div className={styles.contextCardMeta}>
                    <ProviderBadge provider={sourceAI} />
                    {ctx.project && <span className="badge badge-accent">{ctx.project.name}</span>}
                    <span className="badge badge-neutral">v{ctx.currentVersion}</span>
                    {comprPct > 0 && <span className="badge badge-success">{comprPct}% compressed</span>}
                  </div>
                  <div className={styles.contextCardFooter}>
                    <span className={styles.contextCardTime}>
                      <Clock size={12} />
                      Updated {timeAgo(ctx.updatedAt)}
                    </span>
                    <ArrowRight size={14} />
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
