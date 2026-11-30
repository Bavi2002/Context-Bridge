import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { FolderGit2, Clock } from "lucide-react";
import styles from "../dashboard.module.css";
import CreateProjectButton from "./components/CreateProjectButton";

function timeAgo(date: Date): string {
  const diff = Date.now() - new Date(date).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(date).toLocaleDateString();
}

export default async function ProjectsPage() {
  const session = await auth();
  const projects = await prisma.project.findMany({
    where: { userId: session!.user!.id! },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { conversations: true, contexts: true } },
    },
  });

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Projects</h1>
          <p className={styles.pageSubtitle}>
            Organize related AI contexts and conversations under shared initiatives.
          </p>
        </div>
        <CreateProjectButton />
      </div>

      <div className={styles.pageContent}>
        <div className={styles.contextList}>
          {projects.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyStateIconWrap}>
                <FolderGit2 size={24} />
              </div>
              <h3 className={styles.emptyStateTitle}>No projects yet</h3>
              <p className={styles.emptyStateText}>
                Projects help you group multiple conversation handoffs around a single product or workflow.
              </p>
              <CreateProjectButton isFirst={true} />
            </div>
          ) : (
            projects.map((project) => (
              <div
                key={project.id}
                id={`project-${project.id}`}
                className={styles.contextCard}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className={styles.statIconWrap} style={{ width: 32, height: 32, borderRadius: 8 }}>
                    <FolderGit2 size={15} />
                  </span>
                  <div className={styles.contextCardTitle}>{project.name}</div>
                </div>
                {project.description && (
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                    {project.description}
                  </p>
                )}
                <div className={styles.contextCardMeta}>
                  <span className="badge badge-neutral">
                    {project._count.conversations} conversation{project._count.conversations !== 1 ? "s" : ""}
                  </span>
                  <span className="badge badge-accent">
                    {project._count.contexts} context{project._count.contexts !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className={styles.contextCardFooter}>
                  <span className={styles.contextCardTime}>
                    <Clock size={12} />
                    Last updated {timeAgo(project.updatedAt)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
