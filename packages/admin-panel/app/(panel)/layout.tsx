"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSession, setSession, type AdminSession, type AdminRole } from "@/lib/admin-api";

const links: { href: string; label: string }[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/cms", label: "CMS" },
  { href: "/catalog", label: "Catalog" },
  { href: "/reports", label: "Reports" },
  { href: "/bans", label: "Bans" },
];

/** Only admin roles with catalog and moderation access can use this panel. */
const PANEL_ROLES: AdminRole[] = ["MAIN_ADMIN", "OFFICIAL"];

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setLocal] = useState<AdminSession | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const s = getSession();
    if (!s || !PANEL_ROLES.includes(s.role)) {
      setSession(null);
      router.replace("/login");
      return;
    }
    setLocal(s);
    setChecked(true);
  }, [router]);

  if (!checked || !session) return <div className="login muted">Loading...</div>;

  const logout = () => {
    setSession(null);
    router.replace("/login");
  };

  return (
    <div className="shell">
      <nav className="nav">
        <strong style={{ padding: "4px 12px 16px" }}>Lol : Voice Chat</strong>
        {links.map((l) => (
          <Link key={l.href} href={l.href} className={pathname.startsWith(l.href) ? "active" : ""}>
            {l.label}
          </Link>
        ))}
        <div className="who">
          {session.username} · {session.role.replace("_", " ").toLowerCase()}
        </div>
        <button onClick={logout}>Log out</button>
      </nav>
      <main className="main">{children}</main>
    </div>
  );
}
