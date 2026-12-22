"use client";

import { useRef, useState } from "react";
import {
  Plus,
  Sun,
  Moon,
  BookOpen,
  Layers,
  Archive,
  Download,
  Upload,
  MoreHorizontal,
  Compass,
  Target,
} from "lucide-react";
import { ROLE_META, PACE_META, type UserProfile } from "@/lib/types";

export type NavTab = "library" | "revise" | "jd" | "archive";

interface HeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenAdd: () => void;
  onOpenProfile: () => void;
  profile: UserProfile;
  resolvedTheme: "light" | "dark";
  onToggleTheme: () => void;
  reviewCount: number;
  onExport: () => void;
  onImport: (file: File) => void;
}

export function Header({
  activeTab,
  onTabChange,
  onOpenAdd,
  onOpenProfile,
  profile,
  resolvedTheme,
  onToggleTheme,
  reviewCount,
  onExport,
  onImport,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const navItems: Array<{ id: NavTab; label: string; icon: typeof BookOpen; badge?: number }> = [
    { id: "library", label: "Library", icon: BookOpen },
    { id: "revise", label: "Revise", icon: Layers, badge: reviewCount || undefined },
    { id: "jd", label: "JD Check", icon: Target },
    { id: "archive", label: "Archive", icon: Archive },
  ];

  return (
    <header className="apple-glass sticky top-0 z-30 w-full">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <button
          onClick={() => onTabChange("library")}
          className="flex items-center gap-2 text-left transition-opacity hover:opacity-80 cursor-pointer"
        >
          <span className="text-[19px] font-semibold tracking-tight text-[var(--text)]">
            tldr<span className="text-[var(--accent)]">.ai</span>
          </span>
        </button>

        {/* Center Segmented Nav */}
        <nav className="hidden items-center rounded-full border border-[var(--border)] bg-[var(--surface-muted)] p-1 sm:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all cursor-pointer ${
                  active
                    ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                    : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                {item.label}
                {item.badge ? (
                  <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-semibold text-white">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenProfile}
            title="Change your learning goal and pace"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text)] md:flex cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{ROLE_META[profile.role].shortLabel}</span>
            <span className="opacity-50">·</span>
            <span>{PACE_META[profile.pace].label.replace(" read", "").replace(" skim", "").replace(" deep dive", "")}</span>
          </button>

          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Backup options"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text)] cursor-pointer"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="apple-card absolute right-0 top-11 z-20 w-44 overflow-hidden rounded-2xl p-1.5 shadow-lg">
                  <button
                    onClick={() => {
                      onExport();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                    Export backup
                  </button>
                  <button
                    onClick={() => {
                      fileInputRef.current?.click();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                    Import backup
                  </button>
                </div>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImport(file);
                e.target.value = "";
              }}
            />
          </div>

          <button
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition-colors hover:text-[var(--text)] cursor-pointer"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            onClick={onOpenAdd}
            className="flex h-9 items-center gap-1.5 rounded-full bg-[var(--text)] px-4 text-[13px] font-medium text-[var(--bg)] transition-transform active:scale-[0.98] hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-4 w-4" strokeWidth={2.25} />
            <span>Add Link</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex items-center justify-center gap-1 border-t border-[var(--border)] px-4 py-2 sm:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-[12px] font-medium transition-all ${
                active
                  ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
              {item.badge ? (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-semibold text-white">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </header>
  );
}
