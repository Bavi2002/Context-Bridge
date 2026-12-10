import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { isFirstUserAdmin } from "@/lib/admin";
import Sidebar from "./components/Sidebar";
import ReportBugWidget from "./components/ReportBugWidget";
import styles from "./dashboard.module.css";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session) {
    redirect("/auth/signin");
  }

  const isAdmin = await isFirstUserAdmin(session.user?.id);

  return (
    <div className={styles.shell}>
      <Sidebar user={session.user} isAdmin={isAdmin} />
      <main className={styles.main}>{children}</main>
      <ReportBugWidget />
    </div>
  );
}
