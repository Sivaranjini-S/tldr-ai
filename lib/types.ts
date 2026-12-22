export type ResourceType = "youtube" | "short" | "article" | "x" | "reel";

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

export interface AppData {
  items: LearningItem[];
  goals: GoalItem[];
  streakDates: string[]; // YYYY-MM-DD
  theme: "light" | "dark" | "system";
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
