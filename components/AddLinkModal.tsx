"use client";

import { useState } from "react";
import { X, Sparkles, Loader2, Link2, AlertCircle } from "lucide-react";
import type { LearningItem, SummarizeResponse, UserProfile } from "@/lib/types";
import { ROLE_META, PACE_META } from "@/lib/types";
import { detectResourceType } from "@/lib/url";
import { ResourceBadge } from "./ResourceBadge";

interface AddLinkModalProps {
  open: boolean;
  existingTopics: string[];
  profile: UserProfile;
  onClose: () => void;
  onSaveItem: (item: LearningItem) => void;
}

export function AddLinkModal({
  open,
  existingTopics,
  profile,
  onClose,
  onSaveItem,
}: AddLinkModalProps) {
  const [url, setUrl] = useState("");
  const [topic, setTopic] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [rawText, setRawText] = useState("");
  const [needsFallback, setNeedsFallback] = useState(false);
  const [fallbackReason, setFallbackReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const trimmedUrl = url.trim();
  const looksLikeUrl =
    trimmedUrl.startsWith("http://") || trimmedUrl.startsWith("https://");
  const detectedType = looksLikeUrl ? detectResourceType(trimmedUrl) : null;

  function resetAndClose() {
    setUrl("");
    setTopic("");
    setCustomTitle("");
    setRawText("");
    setNeedsFallback(false);
    setFallbackReason("");
    setError("");
    setLoading(false);
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!trimmedUrl && !rawText.trim()) {
      setError("Paste a link to get started.");
      return;
    }

    if (needsFallback && !rawText.trim()) {
      setError("Paste the text or caption so tldr.ai can break it down.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: trimmedUrl,
          rawText: rawText.trim() || undefined,
          topic: topic.trim() || undefined,
          customTitle: customTitle.trim() || undefined,
          role: profile.role,
          pace: profile.pace,
        }),
      });

      const data = (await res.json()) as SummarizeResponse;

      if (data.needsFallback) {
        setNeedsFallback(true);
        setFallbackReason(
          data.reason ||
            "Couldn't read that link automatically. Paste the text below and we'll break it down."
        );
        if (data.suggestedTitle && !customTitle) {
          setCustomTitle(data.suggestedTitle);
        }
        setLoading(false);
        return;
      }

      if (!res.ok || !data.item) {
        setError(data.error || "Couldn't break down that link. Try again.");
        setLoading(false);
        return;
      }

      const newItem: LearningItem = {
        ...data.item,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        completed: false,
        archived: false,
      };

      onSaveItem(newItem);
      resetAndClose();
    } catch {
      setError("Network error. Make sure your local server is running.");
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => !loading && resetAndClose()}
      />

      <div className="apple-card animate-fade-up relative z-10 w-full max-w-lg rounded-3xl p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-semibold tracking-tight text-[var(--text)]">
              Add a link
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
              Tailored for{" "}
              <span className="font-medium text-[var(--text)]">
                {ROLE_META[profile.role].shortLabel}
              </span>{" "}
              · {PACE_META[profile.pace].label}.
            </p>
          </div>
          <button
            onClick={() => !loading && resetAndClose()}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* URL */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                Link URL
              </label>
              {detectedType && <ResourceBadge type={detectedType} />}
            </div>
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setNeedsFallback(false);
                  setFallbackReason("");
                  setError("");
                }}
                placeholder="https://..."
                autoFocus
                className="h-11 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] pl-10 pr-4 text-[14px] text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          {/* Topic (optional) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                Topic <span className="font-normal opacity-70">(optional)</span>
              </label>
              <input
                type="text"
                list="tldr-topics"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Auto-detect"
                className="h-10 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 text-[13px] text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
              />
              {existingTopics.length > 0 && (
                <datalist id="tldr-topics">
                  {existingTopics.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                Title <span className="font-normal opacity-70">(optional)</span>
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Auto-detect"
                className="h-10 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 text-[13px] text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          {/* Smart fallback for Reels / X / Paywalled pages */}
          {needsFallback && (
            <div className="animate-fade-up rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5">
              <div className="mb-2 flex items-start gap-2 text-[12px] leading-relaxed text-amber-800 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{fallbackReason}</span>
              </div>
              <textarea
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  setError("");
                }}
                rows={4}
                placeholder="Paste the caption, thread, or article text here..."
                className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-[13px] text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-[12px] leading-relaxed text-red-700 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={resetAndClose}
              disabled={loading}
              className="h-10 rounded-full px-4 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex h-10 items-center gap-2 rounded-full bg-[var(--accent)] px-5 text-[13px] font-medium text-white transition-transform active:scale-[0.98] hover:opacity-90 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Breaking it down...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Break it down
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
