"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useScoreStore } from "@/lib/scoreStore";
import { cn } from "@/lib/cn";
import { Button } from "./ui";
import { Mark } from "./Logo";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
  section?: string;
}

const nav: NavItem[] = [
  { href: "/", label: "Overview", icon: <IconGrid />, section: "Monitor" },
  { href: "/claims", label: "Claims", icon: <IconShield />, section: "Monitor" },
  { href: "/categorization", label: "Categorization", icon: <IconTag />, section: "Analyze" },
  { href: "/evaluation", label: "Evaluation", icon: <IconChart />, section: "Analyze" },
  { href: "/admin", label: "Admin", icon: <IconUsers />, adminOnly: true, section: "Manage" },
  { href: "/settings", label: "Settings", icon: <IconGear />, section: "Manage" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem("mfds_nav_collapsed") === "1");
  }, []);
  const toggle = () => {
    setCollapsed((v) => {
      localStorage.setItem("mfds_nav_collapsed", v ? "0" : "1");
      return !v;
    });
  };

  const items = nav.filter((n) => !n.adminOnly || user?.role === "admin");
  const sections = [...new Set(items.map((i) => i.section))];

  return (
    <div
      className="grid min-h-screen bg-surface-muted max-lg:grid-cols-1"
      style={{ gridTemplateColumns: collapsed ? "76px 1fr" : "244px 1fr" }}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:shadow-pop"
      >
        Skip to content
      </a>

      {/* Dark left rail */}
      <aside className="sticky top-0 flex h-screen flex-col bg-sidebar text-sidebar-text max-lg:hidden">
        <div className={cn("flex items-center gap-2.5 px-4 py-5", collapsed && "justify-center px-0")}>
          <span className="grid h-9 w-11 shrink-0 place-items-center rounded-lg bg-white">
            <Mark className="h-6 w-auto" />
          </span>
          {!collapsed && (
            <div className="leading-tight">
              <p className="text-sm font-bold text-white">Minet</p>
              <p className="text-xs text-sidebar-text">Fraud Detection</p>
            </div>
          )}
        </div>

        <button
          onClick={toggle}
          className={cn(
            "mx-3 mb-2 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-sidebar-text hover:bg-sidebar-raised",
            collapsed && "justify-center px-0"
          )}
          aria-label={collapsed ? "Expand panel" : "Hide panel"}
        >
          <IconCollapse collapsed={collapsed} />
          {!collapsed && "Hide Panel"}
        </button>

        <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-2" aria-label="Primary">
          {sections.map((sec) => (
            <div key={sec} className="space-y-1">
              {!collapsed && (
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-text/60">
                  {sec}
                </p>
              )}
              {items
                .filter((i) => i.section === sec)
                .map((item) => {
                  const active =
                    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        collapsed && "justify-center px-0",
                        active
                          ? "bg-sidebar-active text-sidebar-text-active"
                          : "text-sidebar-text hover:bg-sidebar-raised hover:text-white"
                      )}
                    >
                      {active && (
                        <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r bg-brand-600" aria-hidden />
                      )}
                      <span className={cn(active ? "text-brand-600" : "")}>{item.icon}</span>
                      {!collapsed && item.label}
                    </Link>
                  );
                })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Right column */}
      <div className="flex min-w-0 flex-col">
        <Topbar />
        <MobileNav items={items} pathname={pathname} />
        <main id="main" className="min-w-0 flex-1 px-6 py-6 max-lg:px-4">
          {children}
        </main>
      </div>
    </div>
  );
}

function Topbar() {
  const router = useRouter();
  const { query, setQuery } = useScoreStore();
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-white px-4 py-3 lg:px-6">
      <div className="relative hidden min-w-0 max-w-md flex-1 sm:block">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted">
          <IconSearch />
        </span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search claims, claimants…"
          aria-label="Search claims"
          className="h-10 w-full rounded-xl bg-surface-muted pl-9 pr-3 text-sm text-ink ring-1 ring-line placeholder:text-ink-muted focus:bg-white focus:ring-2 focus:ring-brand-600"
        />
      </div>
      <div className="ml-auto flex min-w-0 items-center gap-2">
        <Button size="sm" onClick={() => router.push("/claims")} className="shrink-0 max-sm:px-3">
          <IconUpload /> <span className="max-sm:hidden">Score claims</span>
        </Button>
        <Link
          href="/settings"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-ink-soft ring-1 ring-line hover:bg-surface-muted"
          aria-label="Settings"
        >
          <IconGear />
        </Link>
        <div className="flex min-w-0 items-center gap-2.5 pl-1">
          <div className="min-w-0 text-right leading-tight max-md:hidden">
            <p className="truncate text-sm font-semibold text-ink">{user?.name ?? user?.email}</p>
            <p className="text-xs capitalize text-ink-muted">{user?.role}</p>
          </div>
          <button
            onClick={logout}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sidebar text-sm font-bold text-white"
            aria-label="Log out"
            title="Log out"
          >
            {(user?.name ?? user?.email ?? "?").slice(0, 1).toUpperCase()}
          </button>
        </div>
      </div>
    </header>
  );
}

function MobileNav({ items, pathname }: { items: NavItem[]; pathname: string }) {
  return (
    <nav className="flex items-center gap-1 overflow-x-auto border-b border-line bg-white px-4 py-2 lg:hidden" aria-label="Primary">
      {items.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium",
              active ? "bg-brand-50 text-brand-700" : "text-ink-soft"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/* --- inline icons --- */
function base(path: React.ReactNode) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {path}
    </svg>
  );
}
function IconGrid() { return base(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>); }
function IconShield() { return base(<path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />); }
function IconTag() { return base(<><path d="M3 12l9-9 9 9-9 9-9-9z" /><circle cx="12" cy="12" r="1.5" /></>); }
function IconChart() { return base(<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>); }
function IconUsers() { return base(<><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3 3-5 6-5s6 2 6 5" /><path d="M16 6a3 3 0 010 6" /></>); }
function IconGear() { return base(<><circle cx="12" cy="12" r="3" /><path d="M12 3v2M12 19v2M5 12H3M21 12h-2M6 6l1.5 1.5M18 18l-1.5-1.5M18 6l-1.5 1.5M6 18l1.5-1.5" /></>); }
function IconSearch() { return base(<><circle cx="11" cy="11" r="7" /><path d="M21 21l-4-4" /></>); }
function IconUpload() { return base(<><path d="M12 15V4m0 0L8 8m4-4l4 4" /><path d="M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3" /></>); }
function IconCollapse({ collapsed }: { collapsed: boolean }) {
  return base(collapsed ? <path d="M9 6l6 6-6 6" /> : <><path d="M15 6l-6 6 6 6" /><path d="M4 4v16" /></>);
}
