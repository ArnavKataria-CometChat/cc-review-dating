"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useAuth } from "@/lib/auth-context";
import { ROLE_LABELS } from "@/lib/types";
import { NAV, type NavItem } from "./nav-config";
import Avatar from "./Avatar";

function isActive(pathname: string, href: string): boolean {
  if (href === "/moderation") return pathname === "/moderation";
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  if (!user) return null;

  const items = NAV[user.role];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <Link href={items[0]?.href ?? "/"} className="brand">
            <span className="mark">♥</span>
            <span>Kindred</span>
          </Link>
          <div className="row">
            <span className="badge badge-rose hide-mobile">
              {ROLE_LABELS[user.role]}
            </span>
            <span className="small muted hide-mobile">{user.name}</span>
            <Avatar name={user.name} size={32} seed={user.id} />
            <button className="btn btn-ghost btn-sm" onClick={logout}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">
        <div className="container">
          <div className={items.length > 1 ? "with-side" : ""}>
            <nav className="side-nav">
              {items.map((it) => (
                <SideLink key={it.href} item={it} active={isActive(pathname, it.href)} />
              ))}
            </nav>
            <div>{children}</div>
          </div>
        </div>
      </main>

      <nav className="bottom-nav">
        <div className="bottom-nav-inner">
          {items.map((it) =>
            it.soon ? (
              <span key={it.href} className="nav-item disabled" aria-disabled="true">
                <span className="ic">{it.icon}</span>
                <span>{it.label}</span>
                <span className="soon">SOON</span>
              </span>
            ) : (
              <Link
                key={it.href}
                href={it.href}
                className={`nav-item ${isActive(pathname, it.href) ? "active" : ""}`}
              >
                <span className="ic">{it.icon}</span>
                <span>{it.label}</span>
              </Link>
            ),
          )}
        </div>
      </nav>
    </div>
  );
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  if (item.soon) {
    return (
      <span className="nav-link disabled" aria-disabled="true">
        <span>{item.icon}</span>
        <span>{item.label}</span>
        <span className="soon">SOON</span>
      </span>
    );
  }
  return (
    <Link href={item.href} className={`nav-link ${active ? "active" : ""}`}>
      <span>{item.icon}</span>
      <span>{item.label}</span>
    </Link>
  );
}
