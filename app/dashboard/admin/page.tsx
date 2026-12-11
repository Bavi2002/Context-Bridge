import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isFirstUserAdmin } from "@/lib/admin";
import { redirect } from "next/navigation";
import { Users, Layers, FolderGit2, Share2, Shield } from "lucide-react";
import styles from "../dashboard.module.css";

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth/signin");
  }

  const isAdmin = await isFirstUserAdmin(session.user.id);
  if (!isAdmin) {
    redirect("/dashboard");
  }

  const [users, totalContexts, totalProjects, totalShared] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        createdAt: true,
        _count: {
          select: {
            contexts: true,
            projects: true,
            sharedContexts: true,
          },
        },
      },
    }),
    prisma.context.count(),
    prisma.project.count(),
    prisma.sharedContext.count(),
  ]);

  const firstUserId = users[0]?.id ?? null;

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <div className={styles.pageEyebrow}>SYSTEM ADMINISTRATION</div>
          <h1 className={styles.pageTitle}>Admin Console</h1>
          <p className={styles.pageSubtitle}>
            First registered user automatically holds workspace administrator access.
          </p>
        </div>
        <span className="badge badge-accent mono">
          <Shield size={12} />
          ADMIN ACCESS
        </span>
      </div>

      <div className={styles.pageContent}>
        {/* System Telemetry Strip */}
        <section className={`${styles.telemetryFrame} ${styles.telemetryFrameFour}`}>
          <div className={styles.telemetryMetric}>
            <div className={styles.telemetryLabel}>
              <span>REGISTERED USERS</span>
              <Users size={13} />
            </div>
            <div className={`${styles.telemetryValue} ${styles.telemetryValueAccent}`}>
              {users.length}
            </div>
            <div className={styles.telemetryFoot}>Total accounts</div>
          </div>

          <div className={styles.telemetryMetric}>
            <div className={styles.telemetryLabel}>
              <span>TOTAL CONTEXTS</span>
              <Layers size={13} />
            </div>
            <div className={styles.telemetryValue}>{totalContexts}</div>
            <div className={styles.telemetryFoot}>Across all users</div>
          </div>

          <div className={styles.telemetryMetric}>
            <div className={styles.telemetryLabel}>
              <span>TOTAL PROJECTS</span>
              <FolderGit2 size={13} />
            </div>
            <div className={styles.telemetryValue}>{totalProjects}</div>
            <div className={styles.telemetryFoot}>Workspace groups</div>
          </div>

          <div className={styles.telemetryMetric}>
            <div className={styles.telemetryLabel}>
              <span>SHARED LINKS</span>
              <Share2 size={13} />
            </div>
            <div className={styles.telemetryValue}>{totalShared}</div>
            <div className={styles.telemetryFoot}>Public snapshots</div>
          </div>
        </section>

        {/* Users Ledger */}
        <section className={styles.ledgerCard}>
          <div className={styles.ledgerHeader}>
            <span className={styles.ledgerTitle}>Registered Users Directory</span>
            <span className="mono" style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
              {users.length} USER{users.length !== 1 ? "S" : ""}
            </span>
          </div>

          <div>
            {users.map((user, index) => {
              const userIsAdmin = user.id === firstUserId;
              const initial = (user.name || user.email || "U").slice(0, 1).toUpperCase();
              return (
                <div key={user.id} className={styles.ledgerRow}>
                  <div className={styles.ledgerRowLeft}>
                    <div className={styles.userAvatar}>
                      {user.image ? (
                        <img src={user.image} alt={user.name || ""} width={30} height={30} />
                      ) : (
                        <span>{initial}</span>
                      )}
                    </div>
                    <div className={styles.ledgerRowMain}>
                      <div className={styles.ledgerRowTitle}>
                        {user.name || "Unnamed User"}
                      </div>
                      <div className={styles.ledgerRowSub}>
                        <span className="mono" style={{ fontSize: 11.5 }}>
                          {user.email}
                        </span>
                        <span className="mono" style={{ fontSize: 11 }}>
                          #{index + 1}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className={styles.ledgerRowRight}>
                    {userIsAdmin ? (
                      <span className={styles.ledgerMetricTag}>ADMIN</span>
                    ) : (
                      <span className="badge badge-neutral mono">USER</span>
                    )}
                    <span className="badge badge-neutral mono">
                      {user._count.contexts} ctx
                    </span>
                    <span className="badge badge-neutral mono">
                      {user._count.projects} proj
                    </span>
                    <span className={styles.ledgerTime}>
                      Joined {formatDate(user.createdAt)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
