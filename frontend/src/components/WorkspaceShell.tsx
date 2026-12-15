"use client";

import Link from "next/link";
import React, { useState } from "react";
import { ThemeToggleButton } from "@/components/ThemeProvider";
import { DudeLogo } from "@/components/DudeLogo";

export interface NavItem {
  key: string;
  label: string;
  icon: string;
  group: string;
  badge?: number;
}

interface WorkspaceShellProps {
  roleLabel: string;
  userName: string;
  userSub: string;
  navItems: NavItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  onLogout: () => void;
  search?: string;
  onSearch?: (v: string) => void;
  sectionEyebrow: string;
  sectionTitle: string;
  sectionDesc: string;
  dateFilter?: string;
  onDateFilter?: (d: string) => void;
  onRefresh?: () => void;
  primaryAction?: { label: string; onClick: () => void };
  children: React.ReactNode;
}

export function WorkspaceShell({
  roleLabel,
  userName,
  userSub,
  navItems,
  activeKey,
  onSelect,
  onLogout,
  search = "",
  onSearch,
  sectionEyebrow,
  sectionTitle,
  sectionDesc,
  dateFilter = "Today",
  onDateFilter,
  onRefresh,
  primaryAction,
  children,
}: WorkspaceShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const groups = Array.from(new Set(navItems.map((n) => n.group)));

  const SidebarContent = (
    <>
      <Link href="/" className="theme-input flex items-center rounded-2xl px-3 py-2.5">
        <DudeLogo subtitle={roleLabel} />
      </Link>

      <nav className="mt-6 flex-1 space-y-5 overflow-y-auto">
        {groups.map((grp) => (
          <div key={grp}>
            <div className="theme-muted mb-1.5 px-2.5 text-[10px] font-bold uppercase tracking-widest">{grp}</div>
            <div className="space-y-1">
              {navItems
                .filter((n) => n.group === grp)
                .map((item) => {
                  const active = item.key === activeKey;
                  return (
                    <button
                      key={item.key}
                      onClick={() => {
                        onSelect(item.key);
                        setMobileNavOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                        active
                          ? "border border-cyan-500/40 bg-cyan-500/15 text-cyan-400 shadow-xs"
                          : "theme-muted hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span>{item.icon}</span>
                        <span>{item.label}</span>
                      </span>
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />}
                    </button>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-4 border-t border-[var(--border)] pt-3">
        <div className="theme-input flex items-center justify-between rounded-xl px-2.5 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-cyan-500 to-indigo-500 text-xs font-extrabold text-white">
              {userName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold">{userName}</div>
              <div className="theme-muted truncate text-[10px]">{userSub}</div>
            </div>
          </div>
          <button onClick={onLogout} title="Logout" className="theme-muted rounded-lg p-1.5 hover:text-[var(--ink)]">
            ↪
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      {/* Desktop Sidebar */}
      <aside className="theme-rail hidden w-56 shrink-0 flex-col border-r p-3.5 md:flex">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setMobileNavOpen(false)} />
          <aside className="theme-rail relative z-10 flex w-64 flex-col border-r p-4 shadow-2xl">
            <button onClick={() => setMobileNavOpen(false)} className="theme-muted self-end pb-2 text-sm">✕</button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="theme-rail sticky top-0 z-30 flex items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur-md sm:px-7">
          <div className="flex flex-1 items-center gap-2.5">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="theme-input grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm md:hidden"
              aria-label="Open menu"
            >
              ☰
            </button>
            {onSearch && (
              <div className="theme-input flex max-w-md flex-1 items-center gap-2 rounded-full px-3.5 py-2 text-xs">
                <span className="theme-muted">🔎</span>
                <input
                  value={search}
                  onChange={(e) => onSearch(e.target.value)}
                  placeholder="Search anything…"
                  className="w-full bg-transparent outline-none"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggleButton />
            <Link href="/" className="theme-input hidden rounded-full px-3.5 py-1.5 text-xs font-semibold hover:border-cyan-400 sm:inline-block">
              Website
            </Link>
            <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-cyan-500 to-indigo-500 text-xs font-extrabold text-white">
              {userName.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-7">
          <div className="mx-auto max-w-7xl">
          {onDateFilter && (
            <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1">
              {["All dates", "Today", "This week", "This Month"].map((d) => (
                <button
                  key={d}
                  onClick={() => onDateFilter(d)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    dateFilter === d
                      ? "bg-gradient-to-r from-cyan-500 to-indigo-500 text-white shadow-sm"
                      : "theme-input theme-muted hover:text-[var(--ink)]"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          )}

          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">{sectionEyebrow}</div>
              <h1 className="mt-0.5 text-xl font-extrabold tracking-tight sm:text-2xl">{sectionTitle}</h1>
              <p className="theme-muted text-xs">{sectionDesc}</p>
            </div>
            <div className="flex items-center gap-2">
              {onRefresh && (
                <button onClick={onRefresh} className="theme-input rounded-full px-3.5 py-2 text-xs font-semibold hover:border-cyan-400">
                  ↻ Refresh
                </button>
              )}
              {primaryAction && (
                <button onClick={primaryAction.onClick} className="rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-cyan-500/20">
                  {primaryAction.label}
                </button>
              )}
            </div>
          </div>

          {children}
          </div>
        </main>
      </div>
    </div>
  );
}
