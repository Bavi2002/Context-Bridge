"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import styles from "../dashboard.module.css";
import {
  LayoutGrid,
  Layers,
  FolderGit2,
  Share2,
  Settings,
  Shield,
  LogOut,
  Plus,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: <LayoutGrid size={15} /> },
  { href: "/dashboard/contexts", label: "Contexts", icon: <Layers size={15} /> },
  { href: "/dashboard/projects", label: "Projects", icon: <FolderGit2 size={15} /> },
  { href: "/dashboard/shared", label: "Shared", icon: <Share2 size={15} /> },
  { href: "/dashboard/settings", label: "Settings", icon: <Settings size={15} /> },
];

interface SidebarProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  isAdmin?: boolean;
}

export default function Sidebar({ user, isAdmin = false }: SidebarProps) {
  const pathname = usePathname();

  const items = isAdmin
    ? [...NAV_ITEMS, { href: "/dashboard/admin", label: "Admin", icon: <Shield size={15} /> }]
    : NAV_ITEMS;

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <header className={styles.topHeader}>
      <div className={styles.topBar}>
        <div className={styles.topBarLeft}>
          <Link href="/" className={styles.brandLink}>
            <span className={styles.brandMark}>
              <Layers size={14} />
            </span>
            <span>ContextBridge</span>
          </Link>
          <span className={styles.breadcrumbSlash}>/</span>
          <span className={styles.workspaceChip} title={user.email || "Workspace"}>
            <span className={styles.workspaceDot} />
            <span>{user.name ? `${user.name.split(" ")[0]}'s Space` : "Workspace"}</span>
          </span>
        </div>

        <div className={styles.topBarRight}>
          <Link href="/dashboard/contexts/new" className="btn btn-primary btn-sm">
            <Plus size={14} />
            <span>New Context</span>
          </Link>

          <div className={styles.userAvatar} title={user.email || user.name || "Account"}>
            {user.image ? (
              <img src={user.image} alt={user.name || ""} width={30} height={30} />
            ) : (
              <span>{(user.name || user.email || "U")[0].toUpperCase()}</span>
            )}
          </div>

          <button
            id="signout-btn"
            className="btn btn-ghost btn-icon"
            onClick={() => signOut({ callbackUrl: "/" })}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>

      <div className={styles.tabRailWrap}>
        <nav className={styles.tabRail} aria-label="Workspace navigation">
          {items.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                id={`nav-${item.label.toLowerCase()}`}
                className={`${styles.tabItem} ${active ? styles.tabItemActive : ""}`}
              >
                {item.icon}
                <span>{item.label}</span>
                {active && <span className={styles.tabActiveDot} />}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
