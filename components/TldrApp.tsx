"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  AppData,
  JdGapResult,
  LearningItem,
  ResourceType,
  UserProfile,
} from "@/lib/types";
import { exportAppData, loadAppData, parseBackup, saveAppData } from "@/lib/storage";
import { DAILY_DROPS, getTodaysDropIndex, type DailyDrop } from "@/lib/dailyDrops";
import { cardBack } from "@/lib/gallery/paint";
import {
  EMPTY_LIBRARY_START,
  LIBRARY_START,
  archiveWall,
  jobWall,
  libraryWall,
  seedOf,
  type Hung,
} from "@/lib/gallery/pieces";
import type { RoomScene } from "@/lib/gallery/engine";
import { ROOMS } from "@/lib/gallery/rooms";
import { ROLE_AUDIENCE, TYPE_LABEL } from "@/lib/labels";
import { SAMPLE_JOB } from "@/lib/sampleJob";
import { newId, summarize } from "@/lib/summarize";
import { computeCurrentStreak, todayKey } from "@/lib/url";
import { AddLinkModal, type LinkDraft } from "./AddLinkModal";
import { Caption, type CaptionText, type FilterGroup } from "./Caption";
import { Foyer } from "./Foyer";
import { FocusDrawer } from "./FocusDrawer";
import { GalleryRoom, type RoomHandle } from "./GalleryRoom";
import { GoalOnboardingModal } from "./GoalOnboardingModal";
import { JdReport } from "./JdReport";
import { TodayPanel } from "./TodayPanel";
import { TopBar, type NavTab } from "./TopBar";
import { JobSheet, RecallCard } from "./WallSheets";
import { useLatest } from "./useLatest";

const noSubscription = () => () => {};

/** Everything is saved in the browser, so the server only sends the dark room. */
export function TldrApp() {
  const inBrowser = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  );
  return (
    <div className="relative h-dvh min-h-[620px] overflow-hidden bg-[var(--room)]">
      {inBrowser && <Gallery />}
    </div>
  );
}

type RecallSet = "review" | "mastered" | "all";

interface Toast {
  message: string;
  action?: { label: string; run: () => void };
}

const TYPE_FILTERS: Array<{ id: "all" | ResourceType; label: string }> = [
  { id: "all", label: "All" },
  { id: "article", label: "Articles" },
  { id: "youtube", label: "Videos" },
  { id: "short", label: "Shorts" },
  { id: "reel", label: "Reels" },
  { id: "x", label: "X posts" },
];

const RECALL_SETS: Array<{ id: RecallSet; label: string }> = [
  { id: "review", label: "To review" },
  { id: "mastered", label: "Mastered" },
  { id: "all", label: "All" },
];

const LINK_START: Record<ResourceType, string> = {
  youtube: "https://youtube.com/watch?v=",
  short: "https://youtube.com/shorts/",
  article: "https://",
  reel: "https://instagram.com/reel/",
  x: "https://x.com/",
};

const MIN_JOB_LENGTH = 40;
const VISITED = "tldr_ai_inside";

function withToday(dates: string[]): string[] {
  const today = todayKey();
  return dates.includes(today) ? dates : [...dates, today];
}

function Gallery() {
  const [room, setRoom] = useState<RoomHandle | null>(null);
  const [data, setData] = useState<AppData>(loadAppData);
  const [tab, setTab] = useState<NavTab>("library");
  // The museum opens in the foyer once per visit.
  const [outside, setOutside] = useState(() => !sessionStorage.getItem(VISITED));
  const [focus, setFocus] = useState(() =>
    data.items.some((i) => !i.archived) ? LIBRARY_START : EMPTY_LIBRARY_START
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<LinkDraft | null>(null);
  const [lensOpen, setLensOpen] = useState(false);
  const [todayOpen, setTodayOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  const [typeFilter, setTypeFilter] = useState<"all" | ResourceType>("all");
  const [topicFilter, setTopicFilter] = useState("all");

  const [dropIndex, setDropIndex] = useState(() => getTodaysDropIndex());
  const [busyDrop, setBusyDrop] = useState<string | null>(null);
  const [dropError, setDropError] = useState<{
    dropId: string;
    message: string;
    paste: boolean;
  } | null>(null);

  const [recallSet, setRecallSet] = useState<RecallSet>("review");
  const [recallIndex, setRecallIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [jobText, setJobText] = useState("");
  const [jobError, setJobError] = useState("");
  const [jobBusy, setJobBusy] = useState(false);
  const [writingJob, setWritingJob] = useState(false);
  const [checkId, setCheckId] = useState<string | null>(null);
  const [report, setReport] = useState<"all" | "project" | null>(null);

  const { items, profile } = data;
  const dark = data.theme === "dark";

  useEffect(() => saveAppData(data), [data]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Let people walk in before asking a newcomer how they want to learn.
  const welcome = useEffectEvent(() => {
    if (!profile.onboarded && !draft && !selectedId) {
      setTodayOpen(false);
      setLensOpen(true);
    }
  });
  useEffect(() => {
    if (outside) return;
    const timer = window.setTimeout(() => welcome(), 3600);
    return () => window.clearTimeout(timer);
  }, [outside]);

  // ---- What hangs on the wall ----

  const active = useMemo(() => items.filter((i) => !i.archived), [items]);
  const drop = DAILY_DROPS[dropIndex % DAILY_DROPS.length];
  const checks = data.jdChecks ?? [];
  const check = checks.find((c) => c.id === checkId) ?? checks[0];
  const jobSheet = tab === "jd" && (writingJob || !check);

  const recallCards = useMemo(
    () =>
      active
        .flatMap((item) => item.flashcards.map((card) => ({ card, item })))
        .filter(({ card }) =>
          recallSet === "all"
            ? true
            : recallSet === "mastered"
              ? card.status === "mastered"
              : card.status !== "mastered"
        ),
    [active, recallSet]
  );
  const recallAt = recallCards.length ? recallIndex % recallCards.length : 0;
  const recall = recallCards[recallAt];

  const wall = useMemo<Hung[]>(() => {
    if (tab === "revise" || jobSheet) return [];
    if (tab === "jd") return jobWall(check, items);
    if (tab === "archive") return archiveWall(items.filter((i) => i.archived));
    const filtering = typeFilter !== "all" || topicFilter !== "all";
    return libraryWall(
      active,
      drop,
      filtering
        ? active.filter(
            (i) =>
              (typeFilter === "all" || i.type === typeFilter) &&
              (topicFilter === "all" || i.topic === topicFilter)
          )
        : null
    );
  }, [tab, jobSheet, check, items, active, drop, typeFilter, topicFilter]);

  const at = Math.min(focus, Math.max(0, wall.length - 1));
  const hung = wall[at];
  const selected = items.find((i) => i.id === selectedId);
  const drawerOpen = Boolean(selected || report);
  const modalOpen = Boolean(draft || lensOpen);

  const sheetColor =
    tab === "jd"
      ? "#f3f1ec"
      : recall
        ? flipped
          ? cardBack(seedOf(recall.item))
          : "#f3f1ec"
        : null;
  const onSheet = tab === "revise" || jobSheet;
  const scene = useMemo<RoomScene>(
    () => ({
      room: tab,
      pieces: wall.map((h) => h.piece),
      sheet: onSheet ? { color: sheetColor } : null,
      light: !dark,
      dim: onSheet ? 0.72 : tab === "archive" ? 0.62 : 1,
      drawer: drawerOpen,
    }),
    [wall, onSheet, sheetColor, dark, tab, drawerOpen]
  );

  // ---- Moving around ----

  function stepInside() {
    sessionStorage.setItem(VISITED, "1");
    setOutside(false);
    room?.stepInside();
  }

  function enter(index: number) {
    setFocus(index);
    room?.enter(index);
  }

  /** Past the last piece, the archway leads into the next room. */
  function walk(step: number) {
    if (step > 0 && at >= wall.length - 1 && !onSheet) return openTab(ROOMS[tab].next);
    room?.walk(step);
  }

  function closePanels() {
    setSelectedId(null);
    setReport(null);
    setTodayOpen(false);
  }

  function openTab(next: NavTab) {
    closePanels();
    setTab(next);
    setRecallIndex(0);
    setFlipped(false);
    setDropError(null);
    if (next === "jd") setWritingJob(jobBusy || jobText.trim() !== "");
    enter(next === "library" ? (active.length ? LIBRARY_START : EMPTY_LIBRARY_START) : 0);
  }

  function openItem(id: string) {
    const index = wall.findIndex((h) => h.subject.kind === "item" && h.subject.item.id === id);
    if (index >= 0) room?.go(index);
    setReport(null);
    setTodayOpen(false);
    setSelectedId(id);
  }

  function openAdd(next: LinkDraft = {}) {
    closePanels();
    setDraft(next);
  }

  function openLens() {
    closePanels();
    setLensOpen(true);
  }

  const onArrow = useEffectEvent((e: KeyboardEvent) => {
    const arrow = e.key === "ArrowLeft" || e.key === "ArrowRight";
    if (!arrow && !(outside && e.key === "Enter")) return;
    if (e.metaKey || e.ctrlKey || e.altKey || modalOpen || drawerOpen) return;
    if (e.target instanceof Element && e.target.closest("input, textarea")) return;
    if (outside) {
      e.preventDefault();
      return stepInside();
    }
    walk(e.key === "ArrowRight" ? 1 : -1);
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onArrow(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  // Links and job checks take a while, and the reader may have moved on by the time they land.
  const whereabouts = useLatest({ tab, free: !modalOpen && !drawerOpen });

  // ---- Items ----

  const patchItem = (id: string, patch: (item: LearningItem) => LearningItem) =>
    setData((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === id ? patch(i) : i)),
    }));

  const addItem = (item: LearningItem) =>
    setData((prev) => ({ ...prev, items: [item, ...prev.items] }));

  /** Show a new item in its place, right after today's drop. */
  function presentInLibrary(item: LearningItem) {
    setTypeFilter("all");
    setTopicFilter("all");
    setTab("library");
    room?.aim(LIBRARY_START + 1);
    setSelectedId(item.id);
  }

  function toggleComplete(item: LearningItem) {
    const completed = !item.completed;
    setData((prev) => ({
      ...prev,
      streakDates: completed ? withToday(prev.streakDates) : prev.streakDates,
      items: prev.items.map((i) =>
        i.id === item.id
          ? {
              ...i,
              completed,
              completedAt: completed ? new Date().toISOString() : undefined,
            }
          : i
      ),
    }));
  }

  function toggleArchive(item: LearningItem) {
    const set = (archived: boolean) => patchItem(item.id, (i) => ({ ...i, archived }));
    set(!item.archived);
    setSelectedId(null);
    setToast({
      message: item.archived ? "Restored" : "Archived",
      action: { label: "Undo", run: () => set(item.archived) },
    });
  }

  function deleteItem(item: LearningItem) {
    const index = items.indexOf(item);
    setData((prev) => ({ ...prev, items: prev.items.filter((i) => i.id !== item.id) }));
    setSelectedId(null);
    setToast({
      message: "Deleted",
      action: {
        label: "Undo",
        run: () =>
          setData((prev) => ({ ...prev, items: prev.items.toSpliced(index, 0, item) })),
      },
    });
  }

  async function breakDown(target: DailyDrop) {
    if (busyDrop) return;
    const from = tab;
    setDropError(null);
    setBusyDrop(target.id);
    const result = await summarize(
      { url: target.url, topic: target.topic, customTitle: target.title },
      profile
    );
    setBusyDrop(null);

    const now = whereabouts();
    const stillHere = now.tab === from && now.free;
    if (result.kind === "item") {
      addItem(result.item);
      if (!stillHere) {
        setToast({
          message: "Your drop is ready",
          action: { label: "Open", run: () => openItem(result.item.id) },
        });
      } else if (from === "library") {
        presentInLibrary(result.item);
      } else {
        setSelectedId(result.item.id);
      }
      return;
    }
    const paste = result.kind === "paste";
    setDropError({
      dropId: target.id,
      message: paste ? result.reason : result.message,
      paste,
    });
    if (!stillHere) setToast({ message: "The drop didn’t load" });
  }

  function rate(status: "review" | "mastered") {
    if (!recall) return;
    const cardId = recall.card.id;
    setData((prev) => ({
      ...prev,
      streakDates: withToday(prev.streakDates),
      items: prev.items.map((i) =>
        i.id === recall.item.id
          ? {
              ...i,
              flashcards: i.flashcards.map((c) => (c.id === cardId ? { ...c, status } : c)),
            }
          : i
      ),
    }));
    setFlipped(false);
    // A card that leaves this set makes room for the next one.
    const leaves =
      (recallSet === "review" && status === "mastered") ||
      (recallSet === "mastered" && status === "review");
    setRecallIndex(leaves ? recallAt : recallAt + 1);
  }

  // ---- JD Check ----

  function showCheck(id: string) {
    setCheckId(id);
    setWritingJob(false);
    enter(0);
  }

  async function runCheck() {
    if (jobBusy) return;
    if (jobText.trim().length < MIN_JOB_LENGTH) {
      setJobError("Paste a few lines from the job description so we can spot real gaps.");
      return;
    }
    setJobError("");
    setJobBusy(true);
    setWritingJob(true);
    let error = "";
    try {
      const res = await fetch("/api/jd-gap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jdText: jobText.trim(),
          role: profile.role,
          libraryItems: active.map(({ id, title, topic, tldr, completed }) => ({
            id,
            title,
            topic,
            tldr,
            completed,
          })),
        }),
      });
      const json = (await res.json()) as { result?: JdGapResult; error?: string };
      const result = json.result;
      if (res.ok && result) {
        setData((prev) => ({ ...prev, jdChecks: [result, ...(prev.jdChecks ?? [])] }));
        setJobText("");
        if (whereabouts().tab === "jd") {
          showCheck(result.id);
        } else {
          setCheckId(result.id);
          setWritingJob(false);
          setToast({
            message: "Your JD Check is ready",
            action: {
              label: "Open",
              run: () => {
                closePanels();
                setTab("jd");
                showCheck(result.id);
              },
            },
          });
        }
      } else {
        error = json.error || "Couldn't analyze that JD. Try again.";
      }
    } catch {
      error = "Network error. Make sure your local server is running.";
    }
    setJobError(error);
    setJobBusy(false);
  }

  function deleteCheck(target: JdGapResult) {
    const index = checks.indexOf(target);
    setData((prev) => ({
      ...prev,
      jdChecks: (prev.jdChecks ?? []).filter((c) => c.id !== target.id),
    }));
    setReport(null);
    setCheckId(null);
    enter(0);
    setToast({
      message: "Check deleted",
      action: {
        label: "Undo",
        run: () =>
          setData((prev) => ({
            ...prev,
            jdChecks: (prev.jdChecks ?? []).toSpliced(index, 0, target),
          })),
      },
    });
  }

  // ---- Backup ----

  async function importBackup(file: File) {
    const restored = parseBackup(await file.text(), data);
    if (!restored) return setToast({ message: "That isn’t a tldr.ai backup" });
    setData(restored);
    setTypeFilter("all");
    setTopicFilter("all");
    setCheckId(null);
    setToast({
      message: "Backup restored",
      action: { label: "Undo", run: () => setData(data) },
    });
  }

  // ---- Words under the wall ----

  function dropAction(target: DailyDrop) {
    return {
      label: busyDrop === target.id ? "Breaking it down…" : "Break it down",
      primary: true,
      disabled: busyDrop !== null,
      onClick: () => breakDown(target),
    };
  }

  /** After a failed read, pasting the text is the way forward. */
  function dropRecovery(target: DailyDrop) {
    const failed = dropError?.dropId === target.id ? dropError : null;
    return {
      error: failed?.message,
      action: failed?.paste
        ? {
            label: "Paste the text",
            primary: true,
            onClick: () => {
              setDropError(null);
              openAdd({
                url: target.url,
                topic: target.topic,
                title: target.title,
                pasteReason: failed.message,
              });
            },
          }
        : dropAction(target),
    };
  }

  const openDigest = (item: LearningItem) => ({
    label: "Open digest",
    primary: true,
    onClick: () => openItem(item.id),
  });

  function describe(): CaptionText {
    if (tab === "revise") {
      if (recall) {
        return {
          eyebrow: `Card ${recallAt + 1} of ${recallCards.length}`,
          heading: recall.item.title,
          size: "small",
          actions: [
            { label: "Still shaky", onClick: () => rate("review") },
            { label: "Got it", primary: true, onClick: () => rate("mastered") },
          ],
        };
      }
      const hasCards = active.some((i) => i.flashcards.length > 0);
      return {
        eyebrow: "Revise",
        heading: !hasCards
          ? "No flip-cards yet"
          : recallSet === "mastered"
            ? "Nothing mastered yet"
            : "All caught up",
        size: "medium",
        actions: hasCards
          ? []
          : [{ label: "Add a link", primary: true, onClick: () => openAdd() }],
      };
    }

    if (jobSheet) {
      return {
        heading: "Find out what to learn next",
        size: "medium",
        hook: "See what you know, what’s missing and one project to prove it.",
        actions: [
          {
            label: jobBusy ? "Spotting gaps…" : "Run gap check",
            primary: true,
            disabled: jobBusy,
            onClick: runCheck,
          },
          jobText || !check
            ? {
                label: "Try a sample",
                disabled: jobBusy,
                onClick: () => {
                  setJobText(SAMPLE_JOB);
                  setJobError("");
                },
              }
            : { label: "Back to results", onClick: () => showCheck(check.id) },
        ],
      };
    }

    const subject = hung?.subject;
    switch (subject?.kind) {
      case "score":
        return {
          eyebrow: "JD Check",
          gold: true,
          heading: check.roleTitle,
          size: "medium",
          hook: check.summary,
          actions: [
            { label: "See full report", primary: true, onClick: () => setReport("all") },
            { label: "New check", onClick: () => setWritingJob(true) },
          ],
        };
      case "covered":
        return {
          eyebrow: "Already in your library",
          heading: subject.skill.skill,
          size: "medium",
          hook: subject.skill.note,
          actions: subject.item ? [openDigest(subject.item)] : [],
        };
      case "gap": {
        const { gap, item } = subject;
        const high = gap.priority === "high" && !item;
        const recovery = subject.drop && !item ? dropRecovery(subject.drop) : null;
        return {
          eyebrow: item
            ? "Now in your library"
            : high
              ? "Learn next, high priority"
              : "Learn next",
          gold: high,
          heading: gap.skill,
          size: "medium",
          hook: gap.whyNeeded,
          error: recovery?.error,
          actions: [
            ...(item ? [openDigest(item)] : []),
            ...(recovery ? [recovery.action] : []),
            {
              label: "Find a guide",
              href: `https://www.google.com/search?q=${encodeURIComponent(gap.searchQuery)}`,
            },
          ],
        };
      }
      case "project":
        return {
          eyebrow: "Weekend proof project",
          gold: true,
          heading: check.projectIdea.title,
          size: "medium",
          hook: check.projectIdea.pitch,
          actions: [
            { label: "See the steps", primary: true, onClick: () => setReport("project") },
          ],
        };
      case "drop": {
        const { drop } = subject;
        const saved = items.find((i) => i.url === drop.url);
        const recovery = dropRecovery(drop);
        return {
          eyebrow: `Today’s 5-min drop, from ${drop.source}`,
          eyebrowMore: `, for ${ROLE_AUDIENCE[profile.role]}`,
          gold: true,
          heading: drop.title,
          size: "medium",
          hook: drop.hook,
          error: saved ? undefined : recovery.error,
          actions: [
            saved ? openDigest(saved) : recovery.action,
            { label: "Open source", href: drop.url },
            {
              label: "Next drop",
              cycle: true,
              disabled: busyDrop !== null,
              onClick: () => {
                setDropError(null);
                setDropIndex((i) => (i + 1) % DAILY_DROPS.length);
              },
            },
          ],
        };
      }
      case "item": {
        const { item } = subject;
        const open = {
          label: "Open breakdown",
          primary: true,
          onClick: () => openItem(item.id),
        };
        return {
          eyebrow: item.archived
            ? "Archived"
            : [TYPE_LABEL[item.type], item.estimatedTime, item.topic]
                .filter(Boolean)
                .join(", "),
          heading: item.title,
          actions: item.archived
            ? [{ label: "Restore", onClick: () => toggleArchive(item) }, open]
            : [open],
        };
      }
      case "add":
        if (active.length === 0) {
          return {
            eyebrow: "Your walls are empty",
            heading: "Learn AI, minus the fluff",
            actions: [
              { label: "Hang your first link", primary: true, onClick: () => openAdd() },
            ],
          };
        }
        return {
          eyebrow: wall.length > 1 ? "Room for one more" : "Nothing matches that filter",
          heading: "Add a link",
          actions: [{ label: "Add a link", primary: true, onClick: () => openAdd() }],
        };
      default:
        return { eyebrow: "Archive", heading: "Nothing archived yet", actions: [] };
    }
  }

  function openPiece(index: number) {
    const subject = wall[index]?.subject;
    if (!subject) return;
    if (subject.kind === "add") {
      return openAdd({ placeholder: subject.type && LINK_START[subject.type] });
    }
    if (subject.kind === "item") return openItem(subject.item.id);
    // The rest explain themselves below the wall first, then act.
    if (index !== at) return room?.go(index);
    if (drawerOpen) return;
    if (subject.kind === "score") return setReport("all");
    if (subject.kind === "project") return setReport("project");
    const saved =
      subject.kind === "drop"
        ? items.find((i) => i.url === subject.drop.url)
        : subject.item;
    if (saved) return openItem(saved.id);
    if (subject.kind !== "covered" && subject.drop) breakDown(subject.drop);
  }

  // ---- Filters ----

  function filterFor(): { label: string; groups: FilterGroup[] } | undefined {
    if (tab === "jd") {
      if (checks.length === 0) return undefined;
      return {
        label: "Saved checks",
        groups: [
          {
            label: "Saved checks",
            options: [
              ...checks.map((c) => ({
                key: c.id,
                label: `${c.roleTitle}, ${c.readinessScore}%`,
                on: !jobSheet && c === check,
                pick: () => showCheck(c.id),
              })),
              {
                key: "new",
                label: "New check",
                on: jobSheet,
                pick: () => setWritingJob(true),
              },
            ],
          },
        ],
      };
    }
    if (tab === "revise") {
      if (!active.some((i) => i.flashcards.length > 0)) return undefined;
      return {
        label: RECALL_SETS.find((s) => s.id === recallSet)?.label ?? "",
        groups: [
          {
            label: "Cards",
            options: RECALL_SETS.map((s) => ({
              key: s.id,
              label: s.label,
              on: s.id === recallSet,
              pick: () => {
                setRecallSet(s.id);
                setRecallIndex(0);
                setFlipped(false);
              },
            })),
          },
        ],
      };
    }
    if (tab === "archive" || active.length < 2) return undefined;
    const topics = [...new Set(active.map((i) => i.topic).filter(Boolean))].sort();
    const chosen = [
      typeFilter !== "all" && TYPE_FILTERS.find((f) => f.id === typeFilter)?.label,
      topicFilter !== "all" && topicFilter,
    ].filter(Boolean);
    return {
      label: chosen.join(", ") || "Filter",
      groups: [
        {
          label: "Type",
          options: TYPE_FILTERS.map((f) => ({
            key: f.id,
            label: f.label,
            on: f.id === typeFilter,
            pick: () => {
              setTypeFilter(f.id);
              room?.aim(LIBRARY_START);
            },
          })),
        },
        {
          label: "Topic",
          options: ["all", ...topics].map((t) => ({
            key: t,
            label: t === "all" ? "All" : t,
            on: t === topicFilter,
            pick: () => {
              setTopicFilter(t);
              room?.aim(LIBRARY_START);
            },
          })),
        },
      ],
    };
  }

  const counted = wall.filter(({ subject }) =>
    ["item", "covered", "gap"].includes(subject.kind)
  );
  const place = hung ? counted.indexOf(hung) : -1;
  const streak = computeCurrentStreak(data.streakDates);
  const reviewCount = active.reduce(
    (sum, i) => sum + i.flashcards.filter((c) => c.status !== "mastered").length,
    0
  );
  const allTopics = [...new Set(items.map((i) => i.topic).filter(Boolean))].sort();
  const closeDrawer = useCallback(() => {
    setSelectedId(null);
    setReport(null);
  }, []);

  return (
    <>
      <div inert={modalOpen} className="absolute inset-0">
        <GalleryRoom
          ref={setRoom}
          scene={scene}
          focus={at}
          onFocus={setFocus}
          onOpen={openPiece}
          outside={outside}
          onBackdropTap={outside ? stepInside : closeDrawer}
          onNextRoom={() => openTab(ROOMS[tab].next)}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-[linear-gradient(transparent,var(--floor)_62%)]"
        />

        {tab === "revise" && recall && (
          <RecallCard
            key={recall.card.id}
            question={recall.card.question}
            answer={recall.card.answer}
            topic={recall.item.topic}
            back={cardBack(seedOf(recall.item))}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
          />
        )}
        {jobSheet && (
          <JobSheet
            text={jobText}
            onText={(text) => {
              setJobText(text);
              setJobError("");
            }}
            onSubmit={runCheck}
            busy={jobBusy}
            error={jobError}
            note={`Checked against ${active.length} saved ${
              active.length === 1 ? "digest" : "digests"
            }, for ${ROLE_AUDIENCE[profile.role]}`}
          />
        )}

        {outside && <Foyer onEnter={stepInside} />}

        {!outside && !drawerOpen && (
          <Caption
            key={tab}
            text={describe()}
            filter={filterFor()}
            counter={place >= 0 ? `${place + 1} of ${counted.length}` : undefined}
            walk={
              wall.length > 1
                ? {
                    atStart: at === 0,
                    onward: at === wall.length - 1 ? ROOMS[ROOMS[tab].next].name : undefined,
                    by: walk,
                  }
                : undefined
            }
          />
        )}

        {!outside && <TopBar
          tab={tab}
          onTab={openTab}
          reviewCount={reviewCount}
          profile={profile}
          onOpenLens={openLens}
          streak={streak}
          todayOpen={todayOpen}
          onToggleToday={() => {
            const next = !todayOpen;
            closePanels();
            setTodayOpen(next);
          }}
          dark={dark}
          onToggleTheme={() =>
            setData((prev) => ({ ...prev, theme: dark ? "light" : "dark" }))
          }
          onAdd={() => openAdd()}
        />}

        {todayOpen && (
          <TodayPanel
            streak={streak}
            streakDates={data.streakDates}
            goals={data.goals}
            profile={profile}
            onClose={() => setTodayOpen(false)}
            onAddGoal={(text) =>
              setData((prev) => ({
                ...prev,
                goals: [
                  ...prev.goals,
                  { id: newId(), text, done: false, dateKey: todayKey() },
                ],
              }))
            }
            onToggleGoal={(id) =>
              setData((prev) => ({
                ...prev,
                goals: prev.goals.map((g) => (g.id === id ? { ...g, done: !g.done } : g)),
              }))
            }
            onDeleteGoal={(id) =>
              setData((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }))
            }
            onOpenLens={openLens}
            onExport={() => exportAppData(data)}
            onImport={importBackup}
          />
        )}

        {selected ? (
          <FocusDrawer
            key={selected.id}
            item={selected}
            seed={seedOf(selected)}
            onClose={() => setSelectedId(null)}
            onToggleComplete={() => toggleComplete(selected)}
            onToggleArchive={() => toggleArchive(selected)}
            onDelete={() => deleteItem(selected)}
          />
        ) : (
          report &&
          check && (
            <JdReport
              check={check}
              items={items}
              part={report}
              onClose={() => setReport(null)}
              onGoToCovered={(i) => {
                setReport(null);
                room?.go(1 + i);
              }}
              onGoToGap={(i) => {
                setReport(null);
                room?.go(1 + check.covered.length + i);
              }}
              onOpenItem={openItem}
              onNewCheck={() => {
                setReport(null);
                setWritingJob(true);
              }}
              onDelete={() => deleteCheck(check)}
            />
          )
        )}
      </div>

      {draft && (
        <AddLinkModal
          draft={draft}
          topics={allTopics}
          profile={profile}
          onClose={() => setDraft(null)}
          onSaveItem={(item) => {
            addItem(item);
            setDraft(null);
            presentInLibrary(item);
          }}
        />
      )}
      {lensOpen && (
        <GoalOnboardingModal
          profile={profile}
          onClose={() => setLensOpen(false)}
          onSave={(next: UserProfile) => {
            setData((prev) => ({ ...prev, profile: next }));
            setLensOpen(false);
          }}
        />
      )}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-[84px] z-40 flex justify-center max-[900px]:top-[134px]">
          <div
            role="status"
            className="rise tone-main pointer-events-auto flex min-h-[52px] items-center gap-4 rounded-full px-[22px] text-[15px]"
          >
            {toast.message}
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  setToast(null);
                  toast.action?.run();
                }}
                className="-mr-3 h-11 px-3 font-semibold"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
