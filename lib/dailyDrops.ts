import type { ResourceType } from "./types";

export interface DailyDrop {
  id: string;
  title: string;
  url: string;
  source: string;
  topic: string;
  type: ResourceType;
  hook: string;
}

/**
 * Vetted, high-signal, zero-hype resources from trusted builders.
 * Every URL here is a real, verified official resource or talk.
 */
export const DAILY_DROPS: DailyDrop[] = [
  {
    id: "anthropic-effective-agents",
    title: "Building Effective AI Agents",
    url: "https://www.anthropic.com/research/building-effective-ai-agents",
    source: "Anthropic",
    topic: "Agents",
    type: "article",
    hook: "The clearest starting point on when to use simple workflows vs. real AI agents.",
  },
  {
    id: "anthropic-context-engineering",
    title: "Effective Context Engineering for AI Agents",
    url: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
    source: "Anthropic",
    topic: "Context",
    type: "article",
    hook: "Why stuffing too much info into an AI actually makes it dumber—and how to fix it.",
  },
  {
    id: "barry-zhang-agents-talk",
    title: "How We Build Effective Agents (Barry Zhang)",
    url: "https://www.youtube.com/watch?v=D7_ipDqhtwk",
    source: "AI Engineer Summit",
    topic: "Agents",
    type: "youtube",
    hook: "Straight from Anthropic’s Applied AI team on keeping real-world agents simple.",
  },
  {
    id: "mcp-official-docs",
    title: "Model Context Protocol (MCP) Overview",
    url: "https://modelcontextprotocol.io",
    source: "MCP Official Docs",
    topic: "Tools",
    type: "article",
    hook: "Think of MCP as the USB-C port that lets any AI plug into any tool or database.",
  },
  {
    id: "whatsapp-pricing-docs",
    title: "WhatsApp Business Platform Pricing & Windows",
    url: "https://developers.facebook.com/docs/whatsapp/pricing",
    source: "Meta Docs",
    topic: "Delivery",
    type: "article",
    hook: "The 24-hour reply window, templates, and per-message billing before you ship a bot.",
  },
];

export function getTodaysDropIndex(date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  return dayOfYear % DAILY_DROPS.length;
}
