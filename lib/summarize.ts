import type { LearningItem, SummarizeResponse, UserProfile } from "./types";

export function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface SummarizeRequest {
  url: string;
  rawText?: string;
  topic?: string;
  customTitle?: string;
}

export type SummarizeResult =
  | { kind: "item"; item: LearningItem }
  /** The page could not be read, so the reader has to paste its text. */
  | { kind: "paste"; reason: string; suggestedTitle?: string }
  | { kind: "error"; message: string };

export async function summarize(
  request: SummarizeRequest,
  profile: UserProfile
): Promise<SummarizeResult> {
  try {
    const res = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...request, role: profile.role, pace: profile.pace }),
    });
    const data = (await res.json()) as SummarizeResponse;

    if (data.needsFallback) {
      return {
        kind: "paste",
        reason:
          data.reason ||
          "Couldn't read that link automatically. Paste the text below and we'll break it down.",
        suggestedTitle: data.suggestedTitle,
      };
    }
    if (!res.ok || !data.item) {
      return {
        kind: "error",
        message: data.error || "Couldn't break down that link. Try again.",
      };
    }
    return {
      kind: "item",
      item: {
        ...data.item,
        id: newId(),
        createdAt: new Date().toISOString(),
        completed: false,
        archived: false,
      },
    };
  } catch {
    return {
      kind: "error",
      message: "Network error. Make sure your local server is running.",
    };
  }
}
