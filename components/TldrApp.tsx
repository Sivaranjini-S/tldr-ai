"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Sparkles,
  CheckCircle2,
  Clock,
  Archive,
  RotateCcw,
} from "lucide-react";
import type {
  AppData,
  JdGapResult,
  LearningItem,
  ResourceType,
  SummarizeResponse,
  UserProfile,
} from "@/lib/types";
import {
  EMPTY_DATA,
  exportAppData,
  loadAppData,
  saveAppData,
} from "@/lib/storage";
import {
  DAILY_DROPS,
  getTodaysDropIndex,
  type DailyDrop,
} from "@/lib/dailyDrops";
import { todayKey } from "@/lib/url";
import { Header, type NavTab } from "./Header";
import { StreakSidebar } from "./StreakSidebar";
import { AddLinkModal } from "./AddLinkModal";
import { FocusDrawer } from "./FocusDrawer";
import { ReviseView } from "./ReviseView";
import { ResourceBadge } from "./ResourceBadge";
import { DailyDropCard } from "./DailyDropCard";
import { GoalOnboardingModal } from "./GoalOnboardingModal";
import { JdGapView } from "./JdGapView";

export function TldrApp() {
  const [hydrated, setHydrated] = useState(false);
  const [data, setData] = useState<AppData>(EMPTY_DATA);
  const [activeTab, setActiveTab] = useState<NavTab>("library");
  const [typeFilter, setTypeFilter] = useState<"all" | ResourceType>("all");
  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [addOpen, setAddOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dropIndex, setDropIndex] = useState(0);
  const [dropLoading, setDropLoading] = useState(false);
  const [dropLoadingId, setDropLoadingId] = useState<string | null>(null);
  const [dropError, setDropError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [systemDark, setSystemDark] = useState(false);

  // Hydrate from localStorage on client
  useEffect(() => {
    const stored = loadAppData();
    setData(stored);
    setDropIndex(getTodaysDropIndex(new Date()));
    if (!stored.profile.onboarded) {
      setProfileOpen(true);
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", listener);
    setHydrated(true);
    return () => mq.removeEventListener("change", listener);
  }, []);

  // Persist changes
  useEffect(() => {
    if (!hydrated) return;
    saveAppData(data);
  }, [data, hydrated]);

  const resolvedTheme: "light" | "dark" =
    data.theme === "system" ? (systemDark ? "dark" : "light") : data.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [resolvedTheme]);

  const activeItems = useMemo(
    () => data.items.filter((i) => !i.archived),
    [data.items]
  );

  const archivedItems = useMemo(
    () => data.items.filter((i) => i.archived),
    [data.items]
  );

  const existingTopics = useMemo(() => {
    const set = new Set<string>();
    data.items.forEach((i) => {
      if (i.topic) set.add(i.topic);
    });
    return Array.from(set).sort();
  }, [data.items]);

  const filteredItems = useMemo(() => {
    return activeItems.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (topicFilter !== "all" && item.topic !== topicFilter) return false;
      return true;
    });
  }, [activeItems, typeFilter, topicFilter]);

  const reviewCount = useMemo(() => {
    return activeItems.reduce(
      (sum, item) =>
        sum + item.flashcards.filter((c) => c.status !== "mastered").length,
      0
    );
  }, [activeItems]);

  const selectedItem = useMemo(
    () => data.items.find((i) => i.id === selectedId) || null,
    [data.items, selectedId]
  );

  function logTodayStreak(prevDates: string[]): string[] {
    const today = todayKey();
    if (prevDates.includes(today)) return prevDates;
    return [...prevDates, today];
  }

  function handleSaveItem(item: LearningItem) {
    setData((prev) => ({
      ...prev,
      items: [item, ...prev.items],
    }));
    setActiveTab("library");
    setSelectedId(item.id);
  }

  function handleToggleComplete(id: string) {
    setData((prev) => {
      let becameComplete = false;
      const items = prev.items.map((item) => {
        if (item.id !== id) return item;
        const next = !item.completed;
        if (next) becameComplete = true;
        return {
          ...item,
          completed: next,
          completedAt: next ? new Date().toISOString() : undefined,
        };
      });
      return {
        ...prev,
        items,
        streakDates: becameComplete
          ? logTodayStreak(prev.streakDates)
          : prev.streakDates,
      };
    });
  }

  function handleToggleArchive(id: string) {
    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, archived: !item.archived } : item
      ),
    }));
  }

  function handleDelete(id: string) {
    setData((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }));
  }

  function handleRateCard(
    itemId: string,
    cardId: string,
    status: "review" | "mastered"
  ) {
    setData((prev) => ({
      ...prev,
      streakDates: logTodayStreak(prev.streakDates),
      items: prev.items.map((item) => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          flashcards: item.flashcards.map((c) =>
            c.id === cardId ? { ...c, status } : c
          ),
        };
      }),
    }));
  }

  function handleAddGoal(text: string) {
    setData((prev) => ({
      ...prev,
      goals: [
        ...prev.goals,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          text,
          done: false,
          dateKey: todayKey(),
        },
      ],
    }));
  }

  function handleToggleGoal(id: string) {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, done: !g.done } : g)),
    }));
  }

  function handleDeleteGoal(id: string) {
    setData((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  }

  function handleSaveProfile(profile: UserProfile) {
    setData((prev) => ({
      ...prev,
      profile,
    }));
  }

  const currentDrop = DAILY_DROPS[dropIndex % DAILY_DROPS.length];
  const existingDropItem = useMemo(
    () => data.items.find((i) => i.url === currentDrop.url) || null,
    [data.items, currentDrop.url]
  );

  async function handleBreakDownDrop(drop: DailyDrop) {
    setDropError("");
    setDropLoading(true);
    setDropLoadingId(drop.id);
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: drop.url,
          topic: drop.topic,
          customTitle: drop.title,
          role: data.profile.role,
          pace: data.profile.pace,
        }),
      });
      const json = (await res.json()) as SummarizeResponse;

      if (json.needsFallback) {
        setDropError(
          json.reason || "This source blocked auto-read. Try adding it with pasted text."
        );
        setDropLoading(false);
        return;
      }

      if (!res.ok || !json.item) {
        setDropError(json.error || "Couldn't break down this drop. Check your GEMINI_API_KEY.");
        setDropLoading(false);
        return;
      }

      const newItem: LearningItem = {
        ...json.item,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        completed: false,
        archived: false,
      };
      handleSaveItem(newItem);
    } catch {
      setDropError("Network error. Make sure your local server is running.");
    } finally {
      setDropLoading(false);
      setDropLoadingId(null);
    }
  }

  function handleSaveJdCheck(result: JdGapResult) {
    setData((prev) => ({
      ...prev,
      jdChecks: [result, ...(prev.jdChecks ?? [])],
    }));
  }

  function handleDeleteJdCheck(id: string) {
    setData((prev) => ({
      ...prev,
      jdChecks: (prev.jdChecks ?? []).filter((c) => c.id !== id),
    }));
  }

  function handleImport(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppData>;
        if (!Array.isArray(parsed.items)) return;
        setData({
          items: parsed.items,
          goals: Array.isArray(parsed.goals) ? parsed.goals : [],
          streakDates: Array.isArray(parsed.streakDates) ? parsed.streakDates : [],
          theme:
            parsed.theme === "light" ||
              parsed.theme === "dark" ||
              parsed.theme === "system"
              ? parsed.theme
              : data.theme,
          profile: parsed.profile ?? data.profile,
          jdChecks: Array.isArray(parsed.jdChecks)
            ? parsed.jdChecks
            : (data.jdChecks ?? []),
        });
      } catch {
        // Ignore invalid backup files silently
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenAdd={() => setAddOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
        profile={data.profile}
        resolvedTheme={resolvedTheme}
        onToggleTheme={() =>
          setData((prev) => ({
            ...prev,
            theme: resolvedTheme === "dark" ? "light" : "dark",
          }))
        }
        reviewCount={reviewCount}
        onExport={() => exportAppData(data)}
        onImport={handleImport}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row">
        {/* Main Column */}
        <div className="min-w-0 flex-1">
          {activeTab === "revise" ? (
            <ReviseView items={activeItems} onRateCard={handleRateCard} />
          ) : activeTab === "jd" ? (
            <JdGapView
              items={activeItems}
              checks={data.jdChecks ?? []}
              profile={data.profile}
              dropLoadingId={dropLoadingId}
              onSaveCheck={handleSaveJdCheck}
              onDeleteCheck={handleDeleteJdCheck}
              onOpenVaultItem={(id) => setSelectedId(id)}
              onBreakDownDrop={handleBreakDownDrop}
            />
          ) : activeTab === "archive" ? (
            <section>
              <div className="mb-6">
                <h1 className="text-[24px] font-semibold tracking-tight text-[var(--text)]">
                  Archive
                </h1>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  Finished links tucked out of sight. Restore them anytime.
                </p>
              </div>
              {archivedItems.length === 0 ? (
                <div className="apple-card flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
                  <Archive className="mb-3 h-7 w-7 text-[var(--text-secondary)]" />
                  <p className="text-[15px] font-medium text-[var(--text)]">
                    Nothing archived yet
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {archivedItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className="apple-card group flex cursor-pointer flex-col justify-between rounded-3xl p-5 transition-all hover:border-[var(--border-strong)]"
                    >
                      <div>
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                          <ResourceBadge type={item.type} />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleArchive(item.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Restore
                          </button>
                        </div>
                        <h3 className="text-[16px] font-semibold leading-snug text-[var(--text)]">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-[13px] text-[var(--text-secondary)]">
                          {item.tldr}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <section>
              {hydrated && (
                <DailyDropCard
                  drop={currentDrop}
                  alreadySaved={Boolean(existingDropItem)}
                  loading={dropLoading}
                  error={dropError}
                  profile={data.profile}
                  onBreakDown={handleBreakDownDrop}
                  onNextDrop={() => {
                    setDropError("");
                    setDropIndex((i) => (i + 1) % DAILY_DROPS.length);
                  }}
                  onOpenExisting={() => {
                    if (existingDropItem) setSelectedId(existingDropItem.id);
                  }}
                />
              )}

              {activeItems.length === 0 ? (
                <div className="apple-card animate-fade-up flex flex-col items-center justify-center rounded-[32px] px-6 py-20 text-center">
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Sparkles className="h-7 w-7" strokeWidth={1.8} />
                  </div>
                  <h1 className="text-[28px] font-semibold tracking-tight text-[var(--text)] sm:text-[32px]">
                    Learn AI, minus the fluff.
                  </h1>
                  <p className="mt-2.5 max-w-md text-[15px] leading-relaxed text-[var(--text-secondary)]">
                    Drop any article, YouTube video, Short, Reel, or X post.{" "}
                    <span className="font-medium text-[var(--text)]">tldr.ai</span>{" "}
                    turns it into plain-English bullets, an everyday analogy, and flip-cards.
                  </p>
                  <button
                    onClick={() => setAddOpen(true)}
                    className="mt-7 flex h-11 items-center gap-2 rounded-full bg-[var(--text)] px-6 text-[14px] font-medium text-[var(--bg)] transition-transform active:scale-[0.98] hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.25} />
                    Drop your first link
                  </button>
                </div>
              ) : (
                <>
                  {/* Library Header + Filters */}
                  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h1 className="text-[26px] font-semibold tracking-tight text-[var(--text)]">
                        Library
                      </h1>
                      <p className="text-[13px] text-[var(--text-secondary)]">
                        {activeItems.filter((i) => i.completed).length} of{" "}
                        {activeItems.length} learned
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: "all", label: "All" },
                          { id: "article", label: "Articles" },
                          { id: "youtube", label: "Videos" },
                          { id: "short", label: "Shorts" },
                          { id: "reel", label: "Reels" },
                          { id: "x", label: "X" },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setTypeFilter(f.id)}
                          className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer ${typeFilter === f.id
                              ? "bg-[var(--text)] text-[var(--bg)]"
                              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                            }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Topic filter pills */}
                  {existingTopics.length > 1 && (
                    <div className="mb-4 flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => setTopicFilter("all")}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${topicFilter === "all"
                            ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                          }`}
                      >
                        All topics
                      </button>
                      {existingTopics.map((t) => (
                        <button
                          key={t}
                          onClick={() => setTopicFilter(t)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${topicFilter === t
                              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                            }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Cards Grid */}
                  {filteredItems.length === 0 ? (
                    <div className="apple-card rounded-3xl px-6 py-12 text-center text-[14px] text-[var(--text-secondary)]">
                      No links match that filter yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      {filteredItems.map((item) => (
                        <article
                          key={item.id}
                          onClick={() => setSelectedId(item.id)}
                          className="apple-card animate-fade-up group flex cursor-pointer flex-col justify-between rounded-3xl p-5 transition-all hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
                        >
                          <div>
                            <div className="mb-3 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <ResourceBadge type={item.type} />
                                <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                                  {item.topic}
                                </span>
                              </div>
                              {item.completed && (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                              )}
                            </div>

                            <h3 className="text-[16px] font-semibold leading-snug tracking-tight text-[var(--text)]">
                              {item.title}
                            </h3>
                            <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                              {item.tldr}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-[11px] text-[var(--text-secondary)]">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {item.estimatedTime}
                            </span>
                            <span>
                              {item.bullets.length} takeaways ·{" "}
                              {item.flashcards.length} cards
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </section>
          )}
        </div>

        {/* Minimal Right Sidebar */}
        <StreakSidebar
          streakDates={data.streakDates}
          goals={data.goals}
          onAddGoal={handleAddGoal}
          onToggleGoal={handleToggleGoal}
          onDeleteGoal={handleDeleteGoal}
        />
      </main>

      <footer className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 pb-8 pt-2 text-[12px] text-[var(--text-secondary)] sm:px-6">
        <span>tldr.ai — Personal learning vault</span>
        <span>Free-tier powered · Stored locally</span>
      </footer>

      <AddLinkModal
        open={addOpen}
        existingTopics={existingTopics}
        profile={data.profile}
        onClose={() => setAddOpen(false)}
        onSaveItem={handleSaveItem}
      />

      <GoalOnboardingModal
        open={profileOpen}
        profile={data.profile}
        onSave={handleSaveProfile}
        onClose={() => setProfileOpen(false)}
      />

      <FocusDrawer
        item={selectedItem}
        onClose={() => setSelectedId(null)}
        onToggleComplete={handleToggleComplete}
        onToggleArchive={handleToggleArchive}
        onDelete={handleDelete}
      />
    </div>
  );
}
