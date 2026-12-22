import { NextResponse } from "next/server";
import { DAILY_DROPS } from "@/lib/dailyDrops";
import { ROLE_META, type LearnerRole, type JdGapResult } from "@/lib/types";

export const maxDuration = 30;

interface LibrarySummaryItem {
  id: string;
  title: string;
  topic: string;
  tldr: string;
  completed: boolean;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      jdText?: string;
      role?: LearnerRole;
      libraryItems?: LibrarySummaryItem[];
    };

    const jdText = (body.jdText || "").trim();
    if (jdText.length < 40) {
      return NextResponse.json(
        { error: "Paste a fuller job description (at least a few lines) so we can spot real skill gaps." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === "your_free_gemini_api_key_here") {
      return NextResponse.json(
        {
          error:
            "Add your free Gemini API key to .env.local (GEMINI_API_KEY=...) and restart npm run dev.",
        },
        { status: 400 }
      );
    }

    const role: LearnerRole =
      body.role && body.role in ROLE_META ? body.role : "builder";
    const roleMeta = ROLE_META[role];
    const library = Array.isArray(body.libraryItems) ? body.libraryItems.slice(0, 60) : [];

    const vaultText =
      library.length === 0
        ? "The learner's Vault is currently EMPTY (no saved digests yet)."
        : library
            .map(
              (item) =>
                `- ID: ${item.id} | Topic: ${item.topic} | Completed: ${item.completed ? "yes" : "no"} | Title: ${item.title} | Summary: ${item.tldr}`
            )
            .join("\n");

    const dropsText = DAILY_DROPS.map(
      (d) => `- ID: ${d.id} | Topic: ${d.topic} | Title: ${d.title} | Focus: ${d.hook}`
    ).join("\n");

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";

    const prompt = `You are a sharp, encouraging career & AI systems coach helping a ${roleMeta.label} evaluate their readiness against a real job description.

Compare the Job Description against the learner's saved Vault digests and produce a concise, plain-English **JD Gap Check**.

Rules:
- Be honest and practical—zero fluff, zero jargon without plain-English explanation.
- Only include AI/systems/product skills that actually appear in the JD.
- In "covered", match ONLY to real IDs from the learner's Vault below. If the Vault is empty or doesn't cover a skill, leave "covered" empty and put those skills in "gaps".
- In "gaps", list 3 to 6 concrete skills to learn next, ordered by priority ("high" first). If one of the Curated Drops directly helps close a gap, put its exact ID in "matchedDropId"; otherwise omit or leave it empty.
- Include a crisp "searchQuery" (plain Google/YouTube query for beginners) for every gap.
- Suggest ONE tiny, realistic weekend proof project tailored specifically to THIS JD (not generic advice like "build a chatbot").
- Return ONLY valid JSON matching this exact schema:
{
  "roleTitle": "Short job title from the JD",
  "readinessScore": 45,
  "summary": "One crisp plain-English sentence on where the learner stands today.",
  "covered": [
    {
      "skill": "Short skill name",
      "matchedItemIds": ["exact-id-from-vault"],
      "note": "One short line on how their saved digest helps."
    }
  ],
  "gaps": [
    {
      "skill": "Short skill name",
      "priority": "high",
      "whyNeeded": "One short plain-English line on why this JD cares about it.",
      "suggestedTopic": "Short 1-2 word topic",
      "matchedDropId": "",
      "searchQuery": "plain english tutorial query"
    }
  ],
  "projectIdea": {
    "title": "Short project name",
    "pitch": "One sentence explaining what it proves in an interview.",
    "steps": ["Step 1", "Step 2", "Step 3"]
  }
}

Curated Drops available (use exact IDs only if clearly relevant):
${dropsText}

Learner's Vault digests:
${vaultText}

Job Description:
${jdText.slice(0, 16000)}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(25000),
      }
    );

    if (!geminiRes.ok) {
      return NextResponse.json(
        {
          error:
            geminiRes.status === 429
              ? "Free tier rate limit hit—wait a few seconds and try again."
              : `Gemini returned an error (${geminiRes.status}). Check your GEMINI_API_KEY in .env.local.`,
        },
        { status: 502 }
      );
    }

    const geminiJson = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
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

    const parsed = JSON.parse(cleanedJson) as Partial<JdGapResult>;
    const validItemIds = new Set(library.map((i) => i.id));
    const validDropIds = new Set(DAILY_DROPS.map((d) => d.id));

    const result: JdGapResult = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      roleTitle: parsed.roleTitle?.trim() || "Target AI Role",
      jdSnippet: jdText.slice(0, 140),
      readinessScore: Math.max(
        0,
        Math.min(100, Math.round(Number(parsed.readinessScore) || 0))
      ),
      summary: parsed.summary?.trim() || "",
      covered: Array.isArray(parsed.covered)
        ? parsed.covered
            .filter((c) => c && typeof c.skill === "string")
            .map((c) => ({
              skill: c.skill.trim(),
              matchedItemIds: Array.isArray(c.matchedItemIds)
                ? c.matchedItemIds.filter((id) => validItemIds.has(id))
                : [],
              note: typeof c.note === "string" ? c.note.trim() : "",
            }))
        : [],
      gaps: Array.isArray(parsed.gaps)
        ? parsed.gaps
            .filter((g) => g && typeof g.skill === "string")
            .slice(0, 6)
            .map((g) => ({
              skill: g.skill.trim(),
              priority: g.priority === "high" ? "high" : "medium",
              whyNeeded: typeof g.whyNeeded === "string" ? g.whyNeeded.trim() : "",
              suggestedTopic:
                typeof g.suggestedTopic === "string" ? g.suggestedTopic.trim() : "AI",
              matchedDropId:
                g.matchedDropId && validDropIds.has(g.matchedDropId)
                  ? g.matchedDropId
                  : undefined,
              searchQuery:
                typeof g.searchQuery === "string" && g.searchQuery.trim()
                  ? g.searchQuery.trim()
                  : `${g.skill} explained plain english`,
            }))
        : [],
      projectIdea: {
        title: parsed.projectIdea?.title?.trim() || "Weekend Proof Project",
        pitch: parsed.projectIdea?.pitch?.trim() || "",
        steps: Array.isArray(parsed.projectIdea?.steps)
          ? parsed.projectIdea.steps
              .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
              .slice(0, 4)
          : [],
      },
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({ ok: true, result });
  } catch (err) {
    console.error("JD gap route error:", err);
    return NextResponse.json(
      { error: "Couldn't analyze that JD. Please try again." },
      { status: 500 }
    );
  }
}
