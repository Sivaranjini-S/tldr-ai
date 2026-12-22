"use client";

import { useState } from "react";
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Hammer,
  Trash2,
  Target,
} from "lucide-react";
import { DAILY_DROPS, type DailyDrop } from "@/lib/dailyDrops";
import {
  ROLE_META,
  type JdGapResult,
  type LearningItem,
  type UserProfile,
} from "@/lib/types";

interface JdGapViewProps {
  items: LearningItem[];
  checks: JdGapResult[];
  profile: UserProfile;
  dropLoadingId: string | null;
  onSaveCheck: (result: JdGapResult) => void;
  onDeleteCheck: (id: string) => void;
  onOpenVaultItem: (id: string) => void;
  onBreakDownDrop: (drop: DailyDrop) => void;
}

export function JdGapView({
  items,
  checks,
  profile,
  dropLoadingId,
  onSaveCheck,
  onDeleteCheck,
  onOpenVaultItem,
  onBreakDownDrop,
}: JdGapViewProps) {
  const [jdText, setJdText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeId, setActiveId] = useState<string | null>(checks[0]?.id ?? null);

  const activeCheck =
    checks.find((c) => c.id === activeId) || checks[0] || null;

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (jdText.trim().length < 40) {
      setError("Paste a few lines from the job description so we can spot real gaps.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/jd-gap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jdText: jdText.trim(),
          role: profile.role,
          libraryItems: items.map((i) => ({
            id: i.id,
            title: i.title,
            topic: i.topic,
            tldr: i.tldr,
            completed: i.completed,
          })),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        result?: JdGapResult;
        error?: string;
      };

      if (!res.ok || !json.result) {
        setError(json.error || "Couldn't analyze that JD. Try again.");
        setLoading(false);
        return;
      }

      onSaveCheck(json.result);
      setActiveId(json.result.id);
      setJdText("");
    } catch {
      setError("Network error. Make sure your local server is running.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Paste Box */}
      <section className="apple-card animate-fade-up rounded-3xl p-5 sm:p-6">
        <div className="mb-4">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
            <Target className="h-3.5 w-3.5" />
            JD Gap Check
          </div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[var(--text)]">
            Find out what to learn next
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
            Paste any AI job description. We compare it against your saved Vault digests to show what you already know, your exact gaps, and one weekend proof project.
          </p>
        </div>

        <form onSubmit={handleAnalyze} className="space-y-3">
          <textarea
            value={jdText}
            onChange={(e) => {
              setJdText(e.target.value);
              setError("");
            }}
            rows={4}
            placeholder="Paste the job description or key responsibilities here..."
            className="w-full resize-none rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 text-[13.5px] leading-relaxed text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
          />

          {error && (
            <div className="flex items-start gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-[12px] text-red-700 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11.5px] text-[var(--text-secondary)]">
              Checking against <strong className="font-medium text-[var(--text)]">{items.length}</strong>{" "}
              saved {items.length === 1 ? "digest" : "digests"} ·{" "}
              {ROLE_META[profile.role].shortLabel} lens
            </span>
            <button
              type="submit"
              disabled={loading}
              className="flex h-10 items-center gap-2 rounded-full bg-[var(--accent)] px-5 text-[13px] font-medium text-white transition-transform active:scale-[0.98] hover:opacity-90 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Spotting gaps...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Run Gap Check
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Saved check pills */}
      {checks.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {checks.map((c) => {
            const selected = activeCheck?.id === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setActiveId(c.id)}
                className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                  selected
                    ? "bg-[var(--text)] text-[var(--bg)]"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                }`}
              >
                {c.roleTitle} · {c.readinessScore}%
              </button>
            );
          })}
        </div>
      )}

      {/* Active Result */}
      {activeCheck && (
        <div className="animate-fade-up space-y-4">
          {/* Snapshot */}
          <section className="apple-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Readiness Snapshot
              </p>
              <h2 className="mt-1 text-[20px] font-semibold tracking-tight text-[var(--text)]">
                {activeCheck.roleTitle}
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                {activeCheck.summary}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-[var(--accent-soft)]">
                <span className="text-[20px] font-semibold leading-none text-[var(--accent)]">
                  {activeCheck.readinessScore}%
                </span>
                <span className="mt-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                  ready
                </span>
              </div>
              <button
                onClick={() => onDeleteCheck(activeCheck.id)}
                aria-label="Delete gap check"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] text-[var(--text-secondary)] hover:border-red-500/40 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </section>

          {/* Covered + Gaps */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Already covered */}
            <section className="apple-card rounded-3xl p-5">
              <h3 className="mb-3 flex items-center gap-2 text-[14px] font-semibold text-[var(--text)]">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Already in your Vault ({activeCheck.covered.length})
              </h3>
              {activeCheck.covered.length === 0 ? (
                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  No matching digests saved yet. Break down a couple of gaps below and run this check again to watch your readiness climb.
                </p>
              ) : (
                <ul className="space-y-3">
                  {activeCheck.covered.map((c, idx) => (
                    <li
                      key={`${c.skill}-${idx}`}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5"
                    >
                      <p className="text-[13.5px] font-semibold text-[var(--text)]">
                        {c.skill}
                      </p>
                      {c.note && (
                        <p className="mt-1 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                          {c.note}
                        </p>
                      )}
                      {c.matchedItemIds.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {c.matchedItemIds.map((id) => {
                            const found = items.find((i) => i.id === id);
                            if (!found) return null;
                            return (
                              <button
                                key={id}
                                onClick={() => onOpenVaultItem(id)}
                                className="rounded-full bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                              >
                                {found.title}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Gaps */}
            <section className="apple-card rounded-3xl p-5">
              <h3 className="mb-3 flex items-center gap-2 text-[14px] font-semibold text-[var(--text)]">
                <AlertCircle className="h-4 w-4 text-amber-500" />
                What to learn next ({activeCheck.gaps.length})
              </h3>
              <ul className="space-y-3">
                {activeCheck.gaps.map((g, idx) => {
                  const matchedDrop = g.matchedDropId
                    ? DAILY_DROPS.find((d) => d.id === g.matchedDropId)
                    : undefined;
                  const alreadySavedDrop = matchedDrop
                    ? items.find((i) => i.url === matchedDrop.url)
                    : undefined;
                  const isDropBusy = Boolean(
                    matchedDrop && dropLoadingId === matchedDrop.id
                  );

                  return (
                    <li
                      key={`${g.skill}-${idx}`}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[13.5px] font-semibold text-[var(--text)]">
                          {g.skill}
                        </p>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            g.priority === "high"
                              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              : "bg-[var(--surface)] text-[var(--text-secondary)]"
                          }`}
                        >
                          {g.priority}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                        {g.whyNeeded}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {matchedDrop ? (
                          alreadySavedDrop ? (
                            <button
                              onClick={() => onOpenVaultItem(alreadySavedDrop.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 cursor-pointer"
                            >
                              Open digest
                            </button>
                          ) : (
                            <button
                              onClick={() => onBreakDownDrop(matchedDrop)}
                              disabled={isDropBusy}
                              className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-1 text-[11px] font-medium text-white hover:opacity-90 cursor-pointer disabled:opacity-60"
                            >
                              {isDropBusy ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Sparkles className="h-3 w-3" />
                              )}
                              Break down Drop
                            </button>
                          )
                        ) : null}

                        <a
                          href={`https://www.google.com/search?q=${encodeURIComponent(g.searchQuery)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)]"
                        >
                          Find guide
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          {/* Weekend Proof Project */}
          {activeCheck.projectIdea?.title && (
            <section className="apple-card rounded-3xl p-5 sm:p-6">
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                <Hammer className="h-3.5 w-3.5" />
                1 Weekend Proof Project
              </p>
              <h3 className="text-[17px] font-semibold text-[var(--text)]">
                {activeCheck.projectIdea.title}
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                {activeCheck.projectIdea.pitch}
              </p>
              {activeCheck.projectIdea.steps.length > 0 && (
                <ol className="mt-3 space-y-2">
                  {activeCheck.projectIdea.steps.map((step, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-[13.5px] text-[var(--text)]"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[11px] font-semibold text-[var(--text-secondary)]">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
