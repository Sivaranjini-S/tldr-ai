import { NextResponse } from "next/server";
import { YoutubeTranscript } from "youtube-transcript";
import {
  detectResourceType,
  extractDomain,
  extractYouTubeId,
} from "@/lib/url";
import {
  PACE_META,
  ROLE_META,
  type DailyPace,
  type LearnerRole,
  type ResourceType,
} from "@/lib/types";

export const maxDuration = 30;

const MAX_SOURCE_CHARS = 24000;

interface GeminiBreakdown {
  title: string;
  estimatedTime: string;
  tldr: string;
  bullets: string[];
  analogy: string;
  whyItMatters: string;
  suggestedTopic: string;
  flashcards: Array<{ question: string; answer: string }>;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function extractArticleText(html: string): { title: string; text: string } {
  const titleMatch =
    html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1].trim()) : "";

  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<header[\s\S]*?<\/header>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<aside[\s\S]*?<\/aside>/gi, " ")
    .replace(/<\/?(p|div|li|h[1-6]|br|tr|blockquote)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  const text = decodeHtmlEntities(cleaned)
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();

  return { title, text };
}

async function fetchYouTubeMeta(url: string): Promise<string> {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    const res = await fetch(oembedUrl, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return "";
    const json = (await res.json()) as { title?: string };
    return json.title?.trim() || "";
  } catch {
    return "";
  }
}

async function fetchSourceContent(
  url: string,
  type: ResourceType
): Promise<
  | { ok: true; title: string; text: string }
  | { ok: false; reason: string; suggestedTitle: string }
> {
  if (type === "x") {
    return {
      ok: false,
      suggestedTitle: "",
      reason:
        "X / Twitter blocks automatic reading. Paste the post or thread text below and we'll break it down for you.",
    };
  }

  if (type === "reel") {
    return {
      ok: false,
      suggestedTitle: "",
      reason:
        "Instagram blocks automatic reading. Paste the Reel caption or notes below and we'll break it down for you.",
    };
  }

  if (type === "youtube" || type === "short") {
    const videoId = extractYouTubeId(url);
    const title = await fetchYouTubeMeta(url);
    if (!videoId) {
      return {
        ok: false,
        suggestedTitle: title,
        reason: "Couldn't read that YouTube video ID. Double-check the URL or paste notes below.",
      };
    }

    try {
      const segments = await YoutubeTranscript.fetchTranscript(videoId);
      const text = segments
        .map((s) => s.text)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      if (text.length < 60) {
        return {
          ok: false,
          suggestedTitle: title,
          reason:
            "This video doesn't have usable captions. Paste the description or transcript below and we'll break it down.",
        };
      }
      return { ok: true, title, text };
    } catch {
      return {
        ok: false,
        suggestedTitle: title,
        reason:
          "Captions aren't available for this video. Paste the description or key notes below and we'll break it down.",
      };
    }
  }

  // Article / blog
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      return {
        ok: false,
        suggestedTitle: "",
        reason: `This site blocked automatic reading (status ${res.status}). Paste the article text below and we'll break it down.`,
      };
    }

    const html = await res.text();
    const { title, text } = extractArticleText(html);

    if (text.length < 180) {
      return {
        ok: false,
        suggestedTitle: title,
        reason:
          "This page didn't share enough readable text (it may be paywalled or JS-only). Paste the text below and we'll break it down.",
      };
    }

    return { ok: true, title, text };
  } catch {
    return {
      ok: false,
      suggestedTitle: "",
      reason:
        "Couldn't fetch that page automatically. Paste the article text below and we'll break it down.",
    };
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      url?: string;
      rawText?: string;
      topic?: string;
      customTitle?: string;
      role?: LearnerRole;
      pace?: DailyPace;
    };

    const rawUrl = (body.url || "").trim();
    const pastedText = (body.rawText || "").trim();
    const chosenTopic = (body.topic || "").trim();
    const customTitle = (body.customTitle || "").trim();
    const role: LearnerRole =
      body.role && body.role in ROLE_META ? body.role : "builder";
    const pace: DailyPace =
      body.pace && body.pace in PACE_META ? body.pace : "5m";
    const roleMeta = ROLE_META[role];
    const paceMeta = PACE_META[pace];

    if (!rawUrl && !pastedText) {
      return NextResponse.json(
        { error: "Please paste a link to break down." },
        { status: 400 }
      );
    }

    if (rawUrl) {
      try {
        new URL(rawUrl);
      } catch {
        return NextResponse.json(
          { error: "That doesn't look like a valid URL. Make sure it starts with https://" },
          { status: 400 }
        );
      }
    }

    const type: ResourceType = rawUrl ? detectResourceType(rawUrl) : "article";
    const domain = rawUrl ? extractDomain(rawUrl) : "note";

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === "your_free_gemini_api_key_here") {
      return NextResponse.json(
        {
          missingApiKey: true,
          error:
            "Add your free Gemini API key to .env.local (GEMINI_API_KEY=...) and restart npm run dev. Get one free at aistudio.google.com/apikey.",
        },
        { status: 400 }
      );
    }

    let sourceTitle = customTitle;
    let sourceText = pastedText;

    if (!sourceText) {
      const fetched = await fetchSourceContent(rawUrl, type);
      if (!fetched.ok) {
        return NextResponse.json({
          needsFallback: true,
          reason: fetched.reason,
          type,
          domain,
          suggestedTitle: customTitle || fetched.suggestedTitle,
        });
      }
      sourceTitle = customTitle || fetched.title;
      sourceText = fetched.text;
    }

    const trimmedSource = sourceText.slice(0, MAX_SOURCE_CHARS);
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";

    const prompt = `You are a brilliant, patient teacher explaining AI & software concepts to a smart learner who wants to master building AI systems—and who has a short attention span.

Learner profile:
- Role: ${roleMeta.label} (${roleMeta.description})
- Reading pace: ${paceMeta.label}
- Perspective for "whyItMatters": ${roleMeta.lensHint}

Turn the content below into a super crisp, scannable, plain-English breakdown tailored to this learner.
Rules:
- Zero unnecessary jargon. If you MUST mention a technical term (like RAG, MCP, API, tokens), immediately translate it in plain everyday words.
- ${paceMeta.bulletInstruction} No filler like "This article discusses...".
- Make the analogy vivid and relatable to real life.
- Create 2 sharp flip-card Q&As focused on understanding/trade-offs (not trivia).
- Return ONLY valid JSON matching this exact schema:
{
  "title": "Clean, punchy title (max 70 chars)",
  "estimatedTime": "e.g. '${pace === "2m" ? "2 min skim" : pace === "10m" ? "6 min deep dive" : "3 min read"}'",
  "tldr": "One crystal-clear plain-English sentence summarizing the whole idea.",
  "bullets": ["Point 1", "Point 2", "Point 3"],
  "analogy": "One short everyday analogy that makes this click instantly.",
  "whyItMatters": "1-2 short sentences written directly for a ${roleMeta.label}: ${roleMeta.lensHint}",
  "suggestedTopic": "Short 1-2 word category name (e.g. Agents, RAG, Memory, Evals, Costs, Security, Tools)",
  "flashcards": [
    { "question": "Short concept question?", "answer": "Short plain-English answer." },
    { "question": "Short trade-off or 'when to use' question?", "answer": "Short plain-English answer." }
  ]
}

Source type: ${type}
Source URL: ${rawUrl || "pasted text"}
Source title hint: ${sourceTitle || "none"}

Content:
${trimmedSource}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(25000),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      console.error("Gemini API error:", geminiRes.status, errText);
      return NextResponse.json(
        {
          error:
            geminiRes.status === 429
              ? "Free tier rate limit hit—wait a few seconds and try again."
              : `Gemini returned an error (${geminiRes.status}). Check your GEMINI_API_KEY and GEMINI_MODEL in .env.local.`,
        },
        { status: 502 }
      );
    }

    const geminiJson = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawOutput = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawOutput) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    const cleanedJson = rawOutput
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const parsed = JSON.parse(cleanedJson) as Partial<GeminiBreakdown>;

    const flashcards = Array.isArray(parsed.flashcards)
      ? parsed.flashcards
          .filter((c) => c && typeof c.question === "string" && typeof c.answer === "string")
          .slice(0, 3)
          .map((c, idx) => ({
            id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            question: c.question.trim(),
            answer: c.answer.trim(),
            status: "new" as const,
          }))
      : [];

    const bullets = Array.isArray(parsed.bullets)
      ? parsed.bullets.filter((b): b is string => typeof b === "string" && b.trim().length > 0).slice(0, 6)
      : [];

    return NextResponse.json({
      ok: true,
      item: {
        url: rawUrl || "",
        domain,
        type,
        title: customTitle || parsed.title?.trim() || sourceTitle || "Untitled Note",
        topic: chosenTopic || parsed.suggestedTopic?.trim() || "General",
        estimatedTime: parsed.estimatedTime?.trim() || "1 min skim",
        tldr: parsed.tldr?.trim() || "",
        bullets,
        analogy: parsed.analogy?.trim() || "",
        whyItMatters: parsed.whyItMatters?.trim() || "",
        tailoredFor: role,
        flashcards,
      },
    });
  } catch (err) {
    console.error("Summarize route error:", err);
    return NextResponse.json(
      { error: "Something went wrong while breaking down this link. Please try again." },
      { status: 500 }
    );
  }
}
