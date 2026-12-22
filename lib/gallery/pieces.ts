import { DAILY_DROPS, type DailyDrop } from "@/lib/dailyDrops";
import { TYPE_LABEL } from "@/lib/labels";
import type {
  JdCoveredSkill,
  JdGapResult,
  JdGapSkill,
  LearningItem,
  ResourceType,
} from "@/lib/types";
import type { Piece } from "./engine";

/** What a piece on the wall stands for. */
export type Subject =
  | { kind: "add"; type?: ResourceType }
  | { kind: "drop"; drop: DailyDrop }
  | { kind: "item"; item: LearningItem }
  | { kind: "score" }
  | { kind: "covered"; skill: JdCoveredSkill; item?: LearningItem }
  | { kind: "gap"; gap: JdGapSkill; drop?: DailyDrop; item?: LearningItem }
  | { kind: "project" };

export interface Hung {
  piece: Piece;
  subject: Subject;
}

const GOLD_CANVAS = "#f4b860";

/** The link decides the painting, so a preview matches what ends up on the wall. */
export function seedOf(source: { url: string; id: string }): string {
  return source.url || source.id;
}

function artOf(source: { url: string; id: string; type: ResourceType }) {
  return { type: source.type, seed: seedOf(source) };
}

function hangItem(item: LearningItem): Hung {
  return {
    subject: { kind: "item", item },
    piece: {
      key: item.id,
      aria: `Open ${item.title}`,
      art: artOf(item),
      label: { title: item.title, sub: item.completed ? "Learned" : TYPE_LABEL[item.type] },
    },
  };
}

function hangDrop(drop: DailyDrop): Hung {
  return {
    subject: { kind: "drop", drop },
    piece: {
      key: "drop",
      aria: `Today’s drop: ${drop.title}`,
      art: artOf(drop),
      gold: true,
      label: { title: "Today’s 5-min drop", sub: drop.source, gold: true },
    },
  };
}

function hangAdd(label: string, type?: ResourceType): Hung {
  return {
    subject: { kind: "add", type },
    piece: {
      key: `add ${type ?? ""}`,
      aria: type ? `Add: ${label}` : label,
      blank: label,
      plus: true,
    },
  };
}

/** Where the drop hangs, which is where the library opens. */
export const EMPTY_LIBRARY_START = 2;
export const LIBRARY_START = 1;

export function libraryWall(
  items: LearningItem[],
  drop: DailyDrop,
  filtered: LearningItem[] | null
): Hung[] {
  if (items.length === 0) {
    const types: ResourceType[] = ["youtube", "short", "article", "reel", "x"];
    const wall = types.map((type) => hangAdd(TYPE_LABEL[type], type));
    wall.splice(EMPTY_LIBRARY_START, 0, hangDrop(drop));
    return wall;
  }
  if (filtered) return [hangAdd("Add a link"), ...filtered.map(hangItem)];
  return [hangAdd("Add a link"), hangDrop(drop), ...items.map(hangItem)];
}

export function archiveWall(items: LearningItem[]): Hung[] {
  return items.map(hangItem);
}

export function jobWall(check: JdGapResult, items: LearningItem[]): Hung[] {
  const inLibrary = (title: string) => ({ title, sub: "In your library" });

  return [
    {
      subject: { kind: "score" },
      piece: {
        key: `${check.id} score`,
        aria: `Readiness: ${check.readinessScore}%`,
        blank: `${check.readinessScore}%`,
        big: true,
        foot: "ready",
        canvas: GOLD_CANVAS,
        gold: true,
      },
    },
    ...check.covered.map((skill, i): Hung => {
      const item = items.find((it) => skill.matchedItemIds.includes(it.id));
      return {
        subject: { kind: "covered", skill, item },
        piece: {
          key: `${check.id} covered ${i}`,
          aria: `Covered: ${skill.skill}`,
          ...(item
            ? { art: artOf(item), label: inLibrary(skill.skill) }
            : { blank: skill.skill }),
        },
      };
    }),
    ...check.gaps.map((gap, i): Hung => {
      const drop = DAILY_DROPS.find((d) => d.id === gap.matchedDropId);
      const item = drop && items.find((it) => it.url === drop.url);
      const high = gap.priority === "high";
      return {
        subject: { kind: "gap", gap, drop, item },
        piece: {
          key: `${check.id} gap ${i}`,
          aria: `${item ? "Now covered" : "Gap"}: ${gap.skill}`,
          ...(item
            ? { art: artOf(item), label: inLibrary(gap.skill) }
            : {
                blank: gap.skill,
                plus: Boolean(drop),
                gold: high,
                glow: high ? 0.85 : 0.42,
              }),
        },
      };
    }),
    {
      subject: { kind: "project" },
      piece: {
        key: `${check.id} project`,
        aria: "Weekend project",
        blank: "Weekend project",
        foot: "Build it",
        canvas: GOLD_CANVAS,
        gold: true,
      },
    },
  ];
}
