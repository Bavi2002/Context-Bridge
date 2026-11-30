"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import styles from "../dashboard.module.css";
import {
  LayoutDashboard,
  Layers,
  FolderGit2,
  Share2,
  Settings,
  LogOut,
  Plus,
  Menu,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard size={17} /> },
  { href: "/dashboard/contexts", label: "Contexts", icon: <Layers size={17} /> },
  { href: "/dashboard/projects", label: "Projects", icon: <FolderGit2 size={17} /> },
  { href: "/dashboard/shared", label: "Shared", icon: <Share2 size={17} /> },
  { href: "/dashboard/settings", label: "Settings", icon: <Settings size={17} /> },
];

interface SidebarProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <>
      {/* Mobile Header */}
      <div className={styles.mobileBar}>
        <Link href="/dashboard" className={styles.sidebarLogo} style={{ marginBottom: 0, padding: 0 }}>
          <span className={styles.sidebarLogoMark}>
            <Layers size={16} />
          </span>
          <span>ContextBridge</span>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Link href="/dashboard/contexts/new" className="btn btn-primary btn-sm">
            <Plus size={14} />
            New
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className={styles.mobileDrawer}>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`${styles.sidebarNavItem} ${isActive(item.href) ? styles.sidebarNavItemActive : ""}`}
            >
              <span className={styles.sidebarNavIcon}>{item.icon}</span>
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            className={styles.sidebarNavItem}
            onClick={() => signOut({ callbackUrl: "/" })}
            style={{ background: "transparent", textAlign: "left", cursor: "pointer" }}
          >
            <span className={styles.sidebarNavIcon}><LogOut size={17} /></span>
            Sign out
          </button>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarTop}>
          <Link href="/" className={styles.sidebarLogo}>
            <span className={styles.sidebarLogoMark}>
              <Layers size={16} />
            </span>
            <span>ContextBridge</span>
          </Link>

          <Link href="/dashboard/contexts/new" className={`btn btn-primary ${styles.sidebarNewBtn}`}>
            <Plus size={16} />
            New Context
          </Link>

          <div className={styles.sidebarNavLabel}>Workspace</div>
          <nav className={styles.sidebarNav}>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                id={`nav-${item.label.toLowerCase()}`}
                className={`${styles.sidebarNavItem} ${isActive(item.href) ? styles.sidebarNavItemActive : ""}`}
              >
                <span className={styles.sidebarNavIcon}>{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className={styles.sidebarUser}>
          <div className={styles.sidebarUserAvatar}>
            {user.image ? (
              <img src={user.image} alt={user.name || ""} width={34} height={34} />
            ) : (
              <span>{(user.name || user.email || "U")[0].toUpperCase()}</span>
            )}
          </div>
          <div className={styles.sidebarUserInfo}>
            <div className={styles.sidebarUserName}>{user.name || "User"}</div>
            <div className={styles.sidebarUserEmail}>{user.email}</div>
          </div>
          <button
            id="signout-btn"
            className={`btn btn-ghost btn-icon ${styles.sidebarSignOut}`}
            onClick={() => signOut({ callbackUrl: "/" })}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>
    </>
  );
}
