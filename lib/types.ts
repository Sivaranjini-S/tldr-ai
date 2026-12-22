export type ResourceType = "youtube" | "short" | "article" | "x" | "reel";

export type LearnerRole = "builder" | "product" | "switcher" | "founder";
export type DailyPace = "2m" | "5m" | "10m";

export interface UserProfile {
  role: LearnerRole;
  pace: DailyPace;
  onboarded: boolean;
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
  status: "new" | "review" | "mastered";
}

export interface LearningItem {
  id: string;
  url: string;
  domain: string;
  type: ResourceType;
  title: string;
  topic: string;
  estimatedTime: string;
  tldr: string;
  bullets: string[];
  analogy: string;
  whyItMatters: string;
  tailoredFor?: LearnerRole;
  flashcards: Flashcard[];
  createdAt: string;
  completed: boolean;
  completedAt?: string;
  archived: boolean;
}

export interface GoalItem {
  id: string;
  text: string;
  done: boolean;
  dateKey: string; // YYYY-MM-DD
}

export interface JdCoveredSkill {
  skill: string;
  matchedItemIds: string[];
  note: string;
}

export interface JdGapSkill {
  skill: string;
  priority: "high" | "medium";
  whyNeeded: string;
  suggestedTopic: string;
  matchedDropId?: string;
  searchQuery: string;
}

export interface JdGapResult {
  id: string;
  roleTitle: string;
  jdSnippet: string;
  readinessScore: number;
  summary: string;
  covered: JdCoveredSkill[];
  gaps: JdGapSkill[];
  projectIdea: {
    title: string;
    pitch: string;
    steps: string[];
  };
  createdAt: string;
}

export interface AppData {
  items: LearningItem[];
  goals: GoalItem[];
  streakDates: string[]; // YYYY-MM-DD
  theme: "light" | "dark" | "system";
  profile: UserProfile;
  jdChecks?: JdGapResult[];
}

export interface SummarizeResponse {
  ok?: boolean;
  needsFallback?: boolean;
  missingApiKey?: boolean;
  reason?: string;
  type?: ResourceType;
  suggestedTitle?: string;
  domain?: string;
  item?: Omit<LearningItem, "id" | "createdAt" | "completed" | "archived">;
  error?: string;
}

export const ROLE_META: Record<
  LearnerRole,
  { label: string; shortLabel: string; description: string; lensHint: string }
> = {
  builder: {
    label: "Non-tech builder",
    shortLabel: "Builder",
    description: "Shipping your first AI app or automation without heavy coding.",
    lensHint: "Focus on the exact system-design decision before shipping.",
  },
  product: {
    label: "Product / Ops",
    shortLabel: "Product / Ops",
    description: "Managing AI workflows, teams, quality, and costs at work.",
    lensHint: "Focus on workflow impact, team handoffs, reliability, and cost.",
  },
  switcher: {
    label: "Career switcher",
    shortLabel: "Career",
    description: "Getting market-ready and speaking confidently in interviews.",
    lensHint: "Focus on how to explain this concept clearly in an interview.",
  },
  founder: {
    label: "Founder",
    shortLabel: "Founder",
    description: "Spotting high-leverage AI ideas, ROI, and what to prioritize.",
    lensHint: "Focus on strategic leverage, business value, and what to skip.",
  },
};

export const PACE_META: Record<
  DailyPace,
  { label: string; description: string; bulletInstruction: string }
> = {
  "2m": {
    label: "2 min skim",
    description: "Ultra-tight — 3 punchy bullets only.",
    bulletInstruction: "Provide exactly 3 ultra-short bullets (max 14 words each).",
  },
  "5m": {
    label: "5 min read",
    description: "Balanced — 4 to 5 crisp bullets.",
    bulletInstruction: "Provide 4 to 5 crisp, clear bullets (max 18 words each).",
  },
  "10m": {
    label: "10 min deep dive",
    description: "Thorough — 6 bullets with practical detail.",
    bulletInstruction:
      "Provide 6 clear bullets (max 24 words each), including concrete trade-offs or examples.",
  },
};
